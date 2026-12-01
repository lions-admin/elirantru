# IMAGE-PRODUCTION — בקשות הפקה ל־ChatGPT Image Generation

**פרויקט:** אלירן סמראי · שלב C · גרסה 2, אחרי ביקורת עצמאית

## עיקרון: אמיתי קודם

כל 643 צילומי המקור נסקרו (`research/catalog/`). כל פריים שצילום אמיתי יכול לשרת, צילום אמיתי משרת.

### מה בוטל
התוכנית התחילה ב־17 בקשות וירדה ל־**6**. 11 בקשות בוטלו, ולכל אחת נמצא פתרון אחר:

| בוטל | הוחלף ב־ | הסיבה |
|---|---|---|
| מאקרו מלח | 528241 / 528153 | צילום אמיתי קיים |
| מאקרו רימון | 528047 / 528042 | צילום אמיתי קיים |
| צמרת אלון | — | לא נדרש |
| צללית חצובה | 527839 / 528219 | צילום אמיתי קיים |
| שולחן בדמדומים | 527699 / 528579 | צילום אמיתי קיים |
| עין דג במאקרו + פריים גשר | 527903 | עין אמיתית בצילום. הרצף המחולל גם סתר את כיוון הדג ב־528358 |
| שולחן בבית | 527699 + 528098 | יצר הקשר שירות מומצא |
| שולחן סדנה | 528286 | יצר הקשר שירות מומצא |
| גחלת אחרונה (זוג לפתיחה) | G01 + דעיכה בקוד | אין צורך בקובץ נפרד |
| לוח רקע ל־528331 | 527839 (אופקי) | צילום אמיתי קיים |

### מה נשאר

| ID | סוג | למה אין לו תחליף אמיתי | סצנות |
|---|---|---|---|
| **G01** | גחלת אחת בחושך | אין בצילום פריים עם 95% חושך | 00, 01, 12 |
| **G02** | לוח עשן על רקע כהה | שכבה טכנית למעברים. עשן בצילום תמיד מעל רקע עמוס | 01→02, 05, 09 |
| **G03** | אופק ים בשחר | אין ים בצילומים | 07·2 |
| **X01** | לוח רקע ל־527930 | צילום אנכי, ובדסקטופ צריך רוחב | 03 |
| **X02** | לוח רקע ל־0941 | צילום אנכי, ובדסקטופ צריך רוחב | 05·3 |
| **X03** | לוח רקע ל־0898 | ⚠ מותנה באישור האורחת *(סטטוס: האישור התקבל, אך X03 נחתך בגל 3 ואינו באתר)* | 08·2 |

### קווים אדומים
- **שום תמונה מחוללת לא מציגה את אלירן, אורחים, מנות או אירוע.** אין תיעוד מזויף.
- **לוחות X הם רקע בלבד, בלי אדם.** את צילום המקור אני מניח עליהם ברזולוציה מלאה, כך שהפנים והידיים של אלירן נשארים צילום אמיתי ב־100%.
- **בלי גריין בתמונות.** גריין, LUT וויניטה מתווספים באתר באופן אחיד לכל התמונות, המקור והמחוללות. אם ChatGPT יוסיף גריין, הוא יוכפל.

## הוראות עבודה ב־ChatGPT
1. **שיחה חדשה לכל תמונה.**
2. **רפרנסים:** לפני הדבקת הפרומפט, מצרפים את צילומי המקור שבשדה "רפרנסים".
3. **יחס:** 3:2 (‏1536×1024) או 2:3 (‏1024×1536), לפי המצוין. אם יש אפשרות לאיכות גבוהה, בוחרים בה.
4. **וריאציות:** 3 לכל קובץ. אני אבחר.
5. **בלי עריכה:** לא מעלים רזולוציה ולא עורכים. שולחים PNG.
6. **שמות קבצים:** כמו בשדה "שם קובץ", עם `_v1` / `_v2` / `_v3`.
7. **מסירה:** תיקייה בשם `AI-generated` בתוך "אלירן השף" בדרייב, או העלאה ישירה לשיחה.
8. **תיקון:** אם הופיע טקסט, לוגו, אדם או חפץ מיותר: "Remove the [X]. Keep everything else identical."

---

## G01 — גחלת אחת בחושך

1. **ID:** G01
2. **שם קובץ:** `G01_ember_3x2.png`, ‏`G01_ember_2x3.png`
3. **מטרה אמנותית:** הפריים הראשון והאחרון של האתר. נקודת אור אחת שהופכת לנקודה בסוף המשפט "קודם, האש.", אחר כך לעדשה עגולה, ובסוף, כשהיא דועכת, לכפתור "לתאם ערב".
4. **מיקום:**
   - 00·1–01·1: עדשה נפתחת סביב הגחלת.
   - 12·2: העדשה נסגרת, והזוהר דועך ב־WebGL.
5. **רפרנסים:** `moshiks-527879.jpg`, ‏`moshiks-527841.jpg` (גוון הגחלים והאפר).
6. **פרומפט (3:2):**
```
Extreme macro photograph of a single glowing hardwood ember resting on a bed of soft pale-grey wood ash, in almost total darkness. The ember is small — about 8% of the frame width — and placed exactly at the horizontal and vertical center of the frame. It glows deep warm orange with a brighter yellow-orange core and fine black cracks across its surface. Its glow lights only a small halo of ash around it, then falls off quickly into a deep, soft charcoal darkness. The rest of the frame is calm, empty negative space; only the faintest ash texture is visible near the ember. No flames, no sparks, no smoke, no other glowing embers.

Camera: 100mm macro lens, looking down at a slight angle, very shallow depth of field — the ember pin-sharp, the ash dissolving into soft blur.

Style: photographic realism, never illustration or 3D render. Natural light only; the ember is the only light source. Muted, desaturated colour: the darkness is a deep warm charcoal, never pure digital black; only the ember keeps its warm orange. Clean image with no film grain and no noise.

No text, letters, logos, watermarks or signatures. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** אותו פרומפט. מחליפים את "about 8% of the frame width" ב־"about 12% of the frame width", ואת השורה האחרונה ב־"Portrait 2:3 aspect ratio."
7. **קומפוזיציה:** הגחלת במרכז המדויק. זה קריטי, כי העדשה ממורכזת עליה.
8. **תאורה:** הגחלת היא מקור האור היחיד. האור נופל מהר.
9. **מצלמה ועדשה:** מאקרו 100mm, כמעט מלמעלה.
10. **צבע ואווירה:** פחם חם, והכתום הוא הצבע היחיד.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** חיתוך 16:9 מתוך 3:2, וחיתוך 9:16 מתוך 2:3. בשניהם הגחלת נשארת במרכז.
13. **שטח ריק:** כ־95%. הטקסט "קודם, האש." יושב מעל הגחלת.
14. **אנימציה/מעבר:**
    - הבהירות "נושמת" ב־WebGL.
    - עדשה עגולה נפתחת מ־0 ל־14%, ואחריה radial zoom cut אל 527836.
    - בסגירה: dim בשיידר. הזוהר דועך, והצבע הופך אפור.
15. **המשכיות:** אותו קובץ משמש לפתיחה ולסגירה, כך שההדהוד מושלם.
16. **להימנע:** להבות, ניצוצות, עשן, כמה גחלים, כדורי בוקה, שחור דיגיטלי טהור, רוויית יתר, מראה של רינדור.

---

## G02 — לוח עשן על רקע כהה

1. **ID:** G02
2. **שם קובץ:** `G02_smoke_3x2.png`, ‏`G02_smoke_2x3.png`
3. **מטרה אמנותית:** שכבת מעבר שעוברת על המסך במצב screen blend ומסתירה חיתוכים. כך האש ממשיכה לחיות בין סצנות, בלי וידאו.
4. **מיקום:** המעבר 01→02, הכניסה לסצנה 05, והכניסה לסצנה 09.
5. **רפרנסים:** `moshiks-0934.jpg`, ‏`moshiks-528350.jpg` (גוון ומרקם העשן האמיתי).
6. **פרומפט (3:2):**
```
Photograph of thick, slow wood-fire smoke drifting horizontally from the right edge of the frame toward the left, isolated against a completely dark, uniform charcoal background. The smoke is soft, layered and volumetric, with natural curling wisps and varying density: dense and milky near the right edge, thinning into delicate, transparent tendrils toward the left. Neutral grey-white smoke with the faintest warm tint, softly lit from the upper right so its edges glow slightly. No fire, no embers, no objects, no ground, no people anywhere in the frame.

Camera: 50mm lens, eye level, medium depth of field, so the smoke has both crisp wisps and soft areas.

Style: photographic realism, never illustration or 3D render. Muted, desaturated colour. The background must be one even, clean, very dark charcoal with no texture or gradient, so the image can be used as a screen-blend overlay. Clean image with no film grain and no noise.

No text, letters, logos, watermarks or signatures. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** אותו פרומפט, אבל העשן "rising from the bottom edge of the frame toward the top" במקום מימין לשמאל, ובסוף "Portrait 2:3 aspect ratio."
7. **קומפוזיציה:** העשן צפוף בקצה אחד ומתדלדל לכיוון השני.
8. **תאורה:** קצה חם מימין־למעלה.
9. **מצלמה ועדשה:** 50mm.
10. **צבע ואווירה:** אפור־לבן על פחם אחיד.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** בדסקטופ השכבה זזה אופקית. במובייל אנכית.
13. **שטח ריק:** כל הרקע, והוא חייב להיות אחיד.
14. **אנימציה/מעבר:** translateX מ־110% ל־‎−40% לאורך 1.6 שניות, ב־screen blend.
15. **המשכיות:** גוון העשן תואם ל־0934.
16. **להימנע:** אש, גחלים, צבעוניות (כחול או סגול), רקע עם פרטים או gradient, עשן שנראה כמו CGI.

---

## G03 — אופק ים בשחר

1. **ID:** G03
2. **שם קובץ:** `G03_sea_3x2.png`, ‏`G03_sea_2x3.png`
3. **מטרה אמנותית:** בצילומים אין ים, ופרק הדגים ופירות הים צריך מקור. זו תמונת אווירה בלבד: בלי סירה, בלי דייג ובלי טענה. השמש החיוורת ממשיכה את אישון הדג האמיתי מ־527903, ב־match cut של עיגול.
4. **מיקום:** 07·2. מסך מלא, והמילה "ים." במרכז.
5. **רפרנסים:** `moshiks-527903.jpg` (העין), ‏`moshiks-528358.jpg` (גוון בז'־כסף).
6. **פרומפט (3:2):**
```
Photograph of a calm Mediterranean sea at dawn, seen from a low rocky shore, almost abstract. A perfectly straight, soft horizon line sits slightly below the middle of the frame, at about 55% of the height. A small, pale, diffused sun disc sits exactly at the horizontal center of the frame, just above the horizon, veiled by thin morning haze so that it reads as a soft cream-coloured circle rather than a bright star. The sky is a smooth gradient from warm cream near the horizon to soft ash grey at the top. The sea is a muted slate-olive grey with gentle, barely visible ripples and a faint pale reflection under the sun. Huge, calm negative space. No boats, no birds, no people, no buildings, no rocks in frame.

Camera: 70mm lens, eye level, deep depth of field, very still.

Style: photographic realism, never illustration or 3D render. Natural light only. Muted, desaturated, earthy colour — cream, ash grey, slate-olive; soft highlights with a faint amber warmth; no saturated blue anywhere. Clean image with no film grain and no noise.

No text, letters, logos, watermarks or signatures. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** אותו פרומפט, ובסוף "Portrait 2:3 aspect ratio." השמש עדיין במרכז האופקי.
7. **קומפוזיציה:** אופק בגובה 55%, ושמש במרכז האופקי המדויק.
8. **תאורה:** שחר מעורפל, רך מאוד.
9. **מצלמה ועדשה:** 70mm.
10. **צבע ואווירה:** שמנת, אפר וצפחה־זית. לא כחול תיירותי.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** חיתוך ממורכז על השמש.
13. **שטח ריק:** כ־80%.
14. **אנימציה/מעבר:**
    - radial zoom מאישון הדג (527903) אל השמש.
    - push-in איטי, 1.00 ל־1.04.
    - גלים עדינים ב־WebGL displacement.
15. **המשכיות:** השמש יושבת בדיוק במקום שבו האישון היה בפריים הקודם.
16. **להימנע:** טורקיז, שקיעה כתומה דרמטית, קרני אור, מראה של גלויה, ציפורים, סירות.

---

## לוחות רקע X01–X03

**הבעיה:** 564 מתוך 643 צילומים (88%) אנכיים.

**הפתרון:** בדסקטופ צילום המקור מונח **כמו שהוא** בצד שמאל של מסך 16:9, ברוחב 37.5%. את שאר המסך ממלא לוח רקע בלי אדם: אותו נוף, בפוקוס רך. המעבר בין הצילום ללוח הוא gradient רך ברוחב 10–15%.

**התאמת הקצוות:** לא נדרשת התאמה של פיקסל לפיקסל, כי ה־gradient מכסה את התפר. נדרשים רק גוון, בהירות ורמת טשטוש דומים. אם הגוון לא מושלם, אתאים אותו בקוד (curves).

**במובייל:** משתמשים בצילום המקור לבד, בלי לוח.

### X01 — לוח רקע ל־527930 (השם)

1. **ID:** X01
2. **שם קובץ:** `X01_plate-527930_3x2.png`
3. **מטרה אמנותית:** הרקע לסצנת השם "אלירן סמראי" בדסקטופ.
4. **מיקום:** 03·1–03·2. הצילום משמאל, והשם על הלוח מימין.
5. **רפרנסים:** `moshiks-527930.jpg` (חובה), ‏`moshiks-527926.jpg`.
6. **פרומפט:**
```
Background plate photograph with no people in it: a landscape-format continuation of the soft, out-of-focus background of the attached reference photo. A Mediterranean oak grove in late afternoon: on the left third, a large dark twisting oak trunk and branches, matching the trunk visible behind the man in the reference; the middle and right are filled with soft, bright, dappled oak foliage and a pale hazy sky. Along the very bottom left, a hint of a white table edge with a black-and-white gingham cloth, as in the reference. Everything is softly out of focus, as if shot at f/1.8 with focus on a subject 1.5 metres away that is not there: creamy bokeh, no sharp detail anywhere. The right half of the frame is the calmest area — soft pale olive and cream — for large typography.

The light, colour and brightness of the left edge must match the reference photo: soft natural late-afternoon backlight, gentle haze, pale sky.

Style: photographic realism, never illustration or 3D render. Muted, desaturated earthy colour — olive green, dry-grass beige, warm ash grey, charcoal; shadows never pure black. Clean image with no film grain and no noise.

No people, no hands, no faces, no text, letters, logos or watermarks. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** הגזע בשליש השמאלי. החצי הימני שקט.
8. **תאורה:** תאורה אחורית רכה, כמו ברפרנס.
9. **מצלמה ועדשה:** בוקה של f/1.8, בלי שום פרט חד.
10. **צבע ואווירה:** כמו ברפרנס.
11. **יחס:** 3:2, וייחתך ל־16:9.
12. **דסקטופ/מובייל:** דסקטופ בלבד.
13. **שטח ריק:** החצי הימני.
14. **אנימציה/מעבר:** פרלקסה. הלוח זז ב־40% מהמהירות של הצילום.
15. **המשכיות:** הגוון בשליש השמאלי תואם לקצה הימני של 527930.
16. **להימנע:** אנשים, פרטים חדים, שמיים כחולים, גוון ירוק רווי.

### X02 — לוח רקע ל־0941 (מבט ישיר)

1. **ID:** X02
2. **שם קובץ:** `X02_plate-0941_3x2.png`
3. **מטרה אמנותית:** הרקע לרגע השקט בסוף סצנה 05, בלי טקסט.
4. **מיקום:** 05·3.
5. **רפרנסים:** `moshiks-0941.jpg` (חובה), ‏`moshiks-0934.jpg`.
6. **פרומפט:**
```
Background plate photograph with no people in it: a landscape-format continuation of the soft, out-of-focus background of the attached reference photo. A Mediterranean oak grove in late afternoon, seen through drifting pale wood smoke: soft dark oak branches across the top; on the far left edge, the blurred black leg of an iron tripod rising diagonally and a few galvanized steel chains hanging as soft vertical blurs; layers of soft grey-white smoke drifting across the middle and right over dry golden grass. Everything softly out of focus (f/1.8 look), no sharp detail. The right half is calm smoke and pale foliage.

The light, colour and brightness of the left edge must match the reference photo.

Style: photographic realism, never illustration or 3D render. Muted, desaturated earthy colour — olive green, dry-grass beige, warm ash grey, charcoal; shadows never pure black. Clean image with no film grain and no noise.

No people, no hands, no faces, no food, no text, letters, logos or watermarks. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** רגל החצובה בקצה השמאלי, ועשן שקט מימין.
8. **תאורה:** תאורה אחורית רכה שמסתננת דרך העשן.
9. **מצלמה ועדשה:** בוקה של f/1.8, בלי שום פרט חד.
10. **צבע ואווירה:** כמו ברפרנס.
11. **יחס:** 3:2.
12. **דסקטופ/מובייל:** דסקטופ בלבד.
13. **שטח ריק:** החצי הימני. בסצנה הזו אין טקסט, והשטח נשאר ריק בכוונה.
14. **אנימציה/מעבר:** מסכת המשולש נפתחת ומגלה את הצילום ואת הלוח יחד. G02 עובר מעליהם.
15. **המשכיות:** העשן ממשיך את העשן שבצילום.
16. **להימנע:** כמו X01.

### X03 — לוח רקע ל־0898 ⚠ מותנה

> **סטטוס:** האישור התקבל, אבל X03 נחתך בגל 3 (WAVE3-BRIEF) ואינו משמש באתר.

> ✅ **אושר:** האורחת שבצילום 0898 אישרה שימוש בפניה (29.11.2026). X03 מופק.

1. **ID:** X03
2. **שם קובץ:** `X03_plate-0898_3x2.png`
3. **מטרה אמנותית:** רגע רגשי בפרק "אירוע אישי".
4. **מיקום:** 08·2.
5. **רפרנסים:** `moshiks-0898.jpg`.
6. **פרומפט:**
```
Background plate photograph with no people in it: a landscape-format continuation of the dark, out-of-focus background of the attached reference photo. A deeply shaded corner of a Mediterranean oak grove: very dark, soft olive-green and charcoal foliage bokeh, with a few small warm points of late-afternoon light filtering through the leaves on the far right. Everything softly out of focus (f/1.4 look), no sharp detail; overall dark and calm, so a brightly lit portrait placed on the left will glow against it.

The colour and brightness of the left edge must match the reference photo.

Style: photographic realism, never illustration or 3D render. Muted, desaturated colour; shadows deep but never pure black. Clean image with no film grain and no noise.

No people, no faces, no text, letters, logos or watermarks. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** אחידה וכהה.
8. **תאורה:** צל עמוק, עם כמה נקודות אור חמות.
9. **מצלמה ועדשה:** בוקה של f/1.4.
10. **צבע ואווירה:** כמו ברפרנס.
11. **יחס:** 3:2.
12. **דסקטופ/מובייל:** דסקטופ בלבד.
13. **שטח ריק:** כל הלוח.
14. **אנימציה/מעבר:** פרלקסה.
15. **המשכיות:** הכהות תואמת לרקע של 0898.
16. **להימנע:** כמו X01.

---

## סיכום למסירה

| # | ID | שם קובץ | יחס | רפרנסים לצרף |
|---|---|---|---|---|
| 1 | G01 | `G01_ember` | 3:2 + 2:3 | 527879, 527841 |
| 2 | G02 | `G02_smoke` | 3:2 + 2:3 | 0934, 528350 |
| 3 | G03 | `G03_sea` | 3:2 + 2:3 | 527903, 528358 |
| 4 | X01 | `X01_plate-527930` | 3:2 | **527930**, 527926 |
| 5 | X02 | `X02_plate-0941` | 3:2 | **0941**, 0934 |
| 6 | X03 ⚠ *(נחתך, ראו סטטוס למעלה)* | `X03_plate-0898` | 3:2 | **0898**: רק אחרי אישור |

**סך הכול:** 9 קבצים (3 בשתי גרסאות ו־3 לוחות), בכל אחד 3 וריאציות.
