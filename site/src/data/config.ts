/** Site-level settings other modules may change. */
export const CONFIG = {
  /** Where "דלג לתוכן" lands: the start or the end of a scene. Scene 11 is the readable "how it works". */
  skip: { scene: '11', at: 'start' as 'start' | 'end' },
  /** The persistent call to action. */
  cta: { href: '#contact', label: 'לתאם ערב' },
  /** Contact details supplied by the client. */
  contact: {
    email: 'Eliransamorai@gmail.com',
    whatsapp: '972542457300',
    phoneDisplay: '054-2457300',
    instagram: 'https://www.instagram.com/eliran_samorai/',
    facebook: 'https://www.facebook.com/share/1ETwi7ecuH/',
    tiktok: 'https://www.tiktok.com/@eliransamorai',
  },
};
