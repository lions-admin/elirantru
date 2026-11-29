/**
 * Scene 11 · client facts. EMPTY ON PURPOSE.
 *
 * Nothing below is invented. Every array is rendered by a component in `src/ui/s11.ts`
 * and an empty array renders nothing at all (no heading, no placeholder). Drop the
 * client's approved facts in here and the blocks appear; no other file needs to change.
 *
 * Shapes
 * ------
 * facts        The facts strip: 2–4 cells in a row (two columns on mobile).
 *              { label: 'אורחים', value: '8–30' }
 *              label  short noun, shown small
 *              value  the fact itself, shown large (a number, a range, a short phrase)
 *
 * testimonials 2–3 short quotes. A quote is shown with a photo ONLY if the person quoted
 *              is the one in the photo; otherwise leave `photo` out (text only).
 *              { quote: 'ה…', name: 'דנה', occasion: 'יום הולדת', when: 'ספטמבר 2025', photo?: '528475' }
 *              name      first name
 *              occasion  kind of event
 *              when      month and year (optional)
 *              photo     manifest id of a photo of that same person (optional)
 *
 * faq          Open questions people ask before booking. Each is a disclosure (details/summary).
 *              { q: 'מה קורה בגשם?', a: '…' }
 */
export interface S11Fact { label: string; value: string }
export interface S11Testimonial { quote: string; name: string; occasion: string; when?: string; photo?: string }
export interface S11Faq { q: string; a: string }

export const S11_FACTS: S11Fact[] = [];
export const S11_TESTIMONIALS: S11Testimonial[] = [];
export const S11_FAQ: S11Faq[] = [];
