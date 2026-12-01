/**
 * Internal review notes for privacy.html: the draft notice and the owner's open points. DEV ONLY.
 *
 * privacy.ts imports this module behind `import.meta.env.DEV`, so `vite build` drops it (and every word below)
 * from the production bundle; nothing here is in privacy.html itself. In `vite` dev the notes are shown by
 * default; `?draft=0` previews the page as it ships.
 *
 * LEGAL WORDING IS STILL PENDING: the privacy text has not had its legal review yet. Before launch, resolve each
 * open point below with the owner and counsel, edit privacy.html accordingly, then delete the matching note here.
 */

/** [section heading id, owner's open point] */
const OPEN_POINTS: [string, string][] = [
  ['p-who', 'האם לציין שם עסק רשמי, מספר עוסק וכתובת למכתבים, ואת מי מהם. לא מולא כאן דבר שלא נמסר.'],
  [
    'p-chat',
    'לבדוק ולהשלים: כמה זמן Anthropic, Resend וספקית האחסון של האתר (Vercel) שומרות מידע ורשומות שרת, היכן הן מעבדות אותו (העברה אל מחוץ לישראל), וכמה זמן אלירן שומר את הפניות שמגיעות אליו בדוא״ל. לא נכתב כאן משך שמירה שלא אומת.',
  ],
  ['p-rights', 'לאשר עם יועץ משפטי את נוסח הזכויות לפי הדין החל, ואת הנוהל: מי עונה לבקשות ותוך כמה זמן.'],
];

export function showDraftNotes() {
  if (new URLSearchParams(location.search).get('draft') === '0') return;
  const col = document.querySelector('.privacy');
  if (!col) return;

  const notice = document.createElement('p');
  notice.className = 'notice notice--warn privacy__draft';
  notice.innerHTML = '<strong>טיוטה: הנוסח טעון בדיקה משפטית לפני השקה.</strong>';
  col.prepend(notice);

  for (const [id, text] of OPEN_POINTS) {
    const section = document.getElementById(id)?.closest('section');
    if (!section) continue;
    const note = document.createElement('div');
    note.className = 'open-point';
    note.setAttribute('role', 'note');
    const flag = document.createElement('span');
    flag.className = 'flag';
    flag.textContent = 'נקודה פתוחה לבעלים';
    const p = document.createElement('p');
    p.textContent = text;
    note.append(flag, p);
    section.append(note);
  }
}
