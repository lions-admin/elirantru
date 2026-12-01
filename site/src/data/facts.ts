/**
 * Fact sheet for the AI chat. TEMPORARY: only what is certain today.
 * The assistant may state nothing about the business beyond this file; anything else is
 * answered with "אלירן יחזור אליכם עם תשובה". Replace with the client-approved sheet before launch.
 */
export const FACTS = {
  approved: false,
  name: 'אלירן סמראי',
  role: 'שף פרטי',
  cooking: 'בישול על אש חיה: חצובת ברזל, שרשראות וגחלים. דגים ופירות ים, בשר וירקות על האש.',
  services: [
    'ארוחה פרטית לאורחים שלכם',
    'אירוע אישי: יום הולדת, ערב משפחתי, חגיגה קטנה',
    'סדנת בישול בטבע, על חצובה וגחלים',
  ],
  price: 'לא נוקבים במחיר בצ׳ט. המחיר תלוי בתאריך, במספר האורחים, במקום ובתפריט, ואלירן חוזר עם הצעה.',
  unknown: [
    'אזורי שירות', 'מספר אורחים מינימלי ומקסימלי', 'כשרות', 'התאמות לצמחונים, טבעונים ואלרגיות',
    'מה המארח צריך לספק', 'כמה זמן מראש מזמינים', 'מה קורה בגשם או כשאסור להדליק אש',
  ],
  contact: { whatsapp: '972542457300', phone: '054-2457300', email: 'Eliransamorai@gmail.com' },
} as const;
