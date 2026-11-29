/** Site-level settings other modules may change. */
export const CONFIG = {
  /** Where "דלג לתוכן" lands: the end of a scene (before the next one starts). */
  skip: { scene: '03', at: 'end' as 'start' | 'end' },
  /** The persistent call to action. */
  cta: { href: '#contact', label: 'לתאם ערב' },
};
