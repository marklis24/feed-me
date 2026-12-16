import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { isHandedIn } from './mood';
import { MoodleError } from './moodle';
import { rescheduleReminders } from './notifications';
import { clearAll, loadSettings, loadSnapshot, loadToken, saveSettings, saveToken } from './storage';
import { syncNow } from './sync';
import { DEFAULT_SETTINGS, type Settings, type Snapshot, type Task } from './types';

type SyncError = { kind: 'auth' | 'network' | 'other'; message: string };

interface AppStore {
  ready: boolean;
  hasToken: boolean;
  snapshot: Snapshot | null;
  settings: Settings;
  syncing: boolean;
  error: SyncError | null;
  /** Tasks that went from pending to handed in on the last sync: their babies get fed. */
  justFed: Task[];
  clearJustFed: () => void;
  login: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  sync: () => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
}

const Ctx = createContext<AppStore | null>(null);

function toSyncError(e: unknown): SyncError {
  if (e instanceof MoodleError) {
    if (e.isAuth) return { kind: 'auth', message: 'המפתח כבר לא תקף. צריך להדביק מפתח חדש.' };
    if (e.code === 'network') return { kind: 'network', message: 'אין חיבור ל-Moodle. מוצג המידע האחרון שנשמר.' };
    return { kind: 'other', message: e.message };
  }
  return { kind: 'other', message: 'משהו השתבש בסנכרון.' };
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<SyncError | null>(null);
  const [justFed, setJustFed] = useState<Task[]>([]);
  const snapRef = useRef<Snapshot | null>(null);
  snapRef.current = snapshot;

  const apply = useCallback((next: Snapshot) => {
    const before = new Map((snapRef.current?.tasks ?? []).map((t) => [t.key, t]));
    const fed = next.tasks.filter((t) => {
      const prev = before.get(t.key);
      return prev && !isHandedIn(prev) && isHandedIn(t);
    });
    if (fed.length) setJustFed(fed);
    setSnapshot(next);
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    try {
      apply(await syncNow());
      setError(null);
    } catch (e) {
      setError(toSyncError(e));
    } finally {
      setSyncing(false);
    }
  }, [apply]);

  useEffect(() => {
    (async () => {
      const [token, snap, s] = await Promise.all([loadToken(), loadSnapshot(), loadSettings()]);
      setSettings(s);
      setSnapshot(snap);
      setHasToken(!!token);
      setReady(true);
      if (token) sync();
    })();
  }, [sync]);

  // Coming back to the app is "opening" it: sync again.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && hasToken) sync();
    });
    return () => sub.remove();
  }, [hasToken, sync]);

  const login = useCallback(
    async (token: string) => {
      const snap = await syncNow(token); // throws MoodleError on a bad key, before anything is saved
      await saveToken(token);
      setHasToken(true);
      setError(null);
      setSnapshot(snap);
    },
    [],
  );

  const logout = useCallback(async () => {
    await clearAll();
    await rescheduleReminders([], { ...settings, remindersEnabled: false });
    setHasToken(false);
    setSnapshot(null);
    setError(null);
  }, [settings]);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      await saveSettings(next);
      await rescheduleReminders(snapRef.current?.tasks ?? [], next);
    },
    [settings],
  );

  const value = useMemo<AppStore>(
    () => ({
      ready,
      hasToken,
      snapshot,
      settings,
      syncing,
      error,
      justFed,
      clearJustFed: () => setJustFed([]),
      login,
      logout,
      sync,
      updateSettings,
    }),
    [ready, hasToken, snapshot, settings, syncing, error, justFed, login, logout, sync, updateSettings],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppStore outside AppStoreProvider');
  return v;
}

export { toSyncError };
