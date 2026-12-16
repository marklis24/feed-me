/** The Moodle site the app talks to. Kept here so another institution only changes this file. */
export const MOODLE_URL = 'https://moodle.tau.ac.il';

/** Where the student copies their web service key from. */
export const TOKEN_PAGE_URL = `${MOODLE_URL}/user/managetoken.php`;

/** GitHub repository, used to check for a newer Android release. */
export const GITHUB_REPO = 'marklis24/feed-me';

/** How far back finished or missed assignments stay on the list. */
export const HISTORY_DAYS = 21;
