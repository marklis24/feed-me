# תאכיל אותי 🍼

לוח משימות לסטודנטים שמסונכרן עם Moodle של אוניברסיטת תל אביב. כל מטלה היא תינוק: ככל שהמועד מתקרב והמטלה לא הוגשה הוא רעב ועצבני יותר, וכשמגישים הוא שותה בקבוק ונרדם שבע.

- **בלי שרת ובלי איסוף נתונים.** האפליקציה פונה רק ל-Moodle, ישירות מהמכשיר.
- **בלי סיסמה.** מתחברים עם המפתח מעמוד "מפתחות אבטחה" ב-Moodle, והוא נשמר רק במכשיר.
- **Android:** קובץ APK ב-[Releases](https://github.com/marklis24/feed-me/releases), עם תזכורות לפני הגשה.
- **iPhone ומחשב:** https://feed-me-hw.vercel.app (באייפון: שיתוף ← הוספה למסך הבית).

מסמך ההחלטות המלא: [docs/DESIGN.md](docs/DESIGN.md).

## פיתוח

```bash
npm install
npm run web        # גרסת האתר בדפדפן
npm start          # Expo, לטלפון
npm test           # בדיקות
npm run typecheck
```

- `src/lib/moodle.ts`: קריאות ל-Moodle והמרה למשימות
- `src/lib/mood.ts`: מצב התינוק וקיבוץ המשימות לפי זמן
- `src/components/Baby.tsx`: התינוקות (SVG)
- `src/app/`: המסכים (Expo Router)

### בניית APK

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile apk
```

### אתר

Vercel בונה אוטומטית מ-`main` לפי `vercel.json`.

רישיון MIT.
