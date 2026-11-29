# IMAGE-PRODUCTION — בקשות הפקה ל־ChatGPT Image Generation

**פרויקט:** אלירן סמראי · שלב C · גרסה 1

## עיקרון: מינימום הכרחי

643 צילומי המקור נסקרו כולם (`research/catalog/`), וכל צילום מקור שיכול לשרת פריים קיבל עדיפות.
- **במהלך העבודה בוטלו 5 תמונות מחוללות** שתוכננו, כי נמצא להן צילום אמיתי:

| תוכנן | הוחלף בצילום מקור |
|---|---|
| מאקרו מלח | 528153 / 528241 |
| מאקרו רימון | 528042 / 528047 |
| צמרת אלון | — (בוטל) |
| צללית החצובה | 528219 |
| שולחן בדמדומים | 528579 |

- **נשארו 10 בקשות.** כל אחת סוגרת פער שאין לו פתרון בחומר המקורי.

| ID | סוג | פער שהיא סוגרת | סצנה |
|---|---|---|---|
| G01 | מחוללת | פריים פתיחה עם שטח ריק מוחלט | 00–01 |
| G02 | מחוללת (שכבה טכנית) | עשן נקי לשכבת מעבר | 01→02 ומעברים |
| G03-A | מחוללת (רצף) | מאקרו של עין דג: כניסה לעולם הים | 07·1 |
| G03-B | מחוללת (רצף) | פריים גשר בין המאקרו לצילום 528358 | 07·3 |
| G04 | מחוללת | **אין ים בצילומים** | 07·2 |
| G05 | מחוללת | **אין הקשר של "בבית שלכם"** | 06·2 |
| G06 | מחוללת | **אין שולחן סדנה ריק** | 09·3 |
| G07 | מחוללת (זוג ל־G01) | פריים סגירה שמהדהד את הפתיחה | 12·2 |
| X01–X04 | **לוחות רקע** | 88% מהצילומים אנכיים, ובדסקטופ חסר רוחב | 03, 05, 08, 09 |

### קווים אדומים
- **שום תמונה מחוללת לא מציגה את אלירן.**
- **שום תמונה מחוללת לא מציגה מנה מוגשת, אורחים או אירוע.** אין תיעוד מזויף.
- **בלוחות הרקע (X) אין אדם.** אני מניח עליהם את צילום המקור המקורי, ברזולוציה מלאה ועם מעבר רך. כך אף פיקסל של אלירן לא עובר דרך AI.
- **הטמעה:** כל תמונה מחוללת עוברת באתר את אותו LUT וגריין כמו המקור, כדי להתלכד איתו.

## הוראות עבודה ב־ChatGPT

1. **שיחה חדשה לכל תמונה.** חריגה: את G01 ואחריה G07 מבקשים באותה שיחה (G07 אומר במפורש להמשיך את G01). את G03-A ואחריה G03-B, גם הן באותה שיחה.
2. **צירוף רפרנסים:** לפני הדבקת הפרומפט, מצרפים את צילומי המקור שבשדה "רפרנסים" (גרירה לחלון ChatGPT). הפרומפטים כתובים כך שיעבדו גם בלי רפרנס, אבל עם רפרנס ההתאמה טובה בהרבה.
3. **יחס וגודל:** מבקשים את היחס שמצוין. 3:2 = ‏1536×1024, ‏2:3 = ‏1024×1536. אם יש אפשרות לאיכות או לרזולוציה גבוהה, בוחרים בה.
4. **וריאציות:** 3 וריאציות לכל תמונה. אני אבחר.
5. **בלי עריכה:** לא מעלים רזולוציה ולא עורכים. שולחים את הקבצים כמו שהם, PNG.
6. **שמות קבצים:** כמו בשדה "שם קובץ", עם סיומת `_v1` / `_v2` / `_v3`.
7. **מסירה:** תיקייה חדשה בדרייב בשם `AI-generated` בתוך "אלירן השף", או העלאה ישירה לשיחה הזו.
8. **אם ChatGPT מוסיף טקסט, לוגו, אדם או מנה:** מבקשים תיקון במשפט אחד, למשל: "Remove the [X]. Keep everything else identical."

---

## Continuity Bible

הטקסט הזה כבר משולב בכל פרומפט. מובא כאן לעיון בלבד.

> Photographic realism, never illustration or CGI. Shot on a full-frame digital cinema camera with a vintage spherical prime lens, natural light only.
>
> Color grade: muted, desaturated earthy palette — olive green, dry-grass beige, warm ash grey, charcoal. Lifted blacks (deep charcoal around #161514, never pure digital black). Soft highlight roll-off with a faint amber tint, shadows with a slight blue-grey bias. Low overall saturation; only fire and embers keep a warm orange.
>
> Fine 35mm film grain. Location language: a Mediterranean oak grove (Tabor oak) in northern Israel, early autumn, pale dusty soil, dry golden grass, grey limestone stones.
>
> Absolutely no text, letters, logos, watermarks, signatures or UI elements.

---

## G01 — גחלת אחת בחושך (פתיחה)

1. **ID:** G01
2. **שם קובץ:** `G01_ember-open_3x2.png`, ‏`G01_ember-open_2x3.png`
3. **מטרה אמנותית:** הפריים הראשון של האתר. נקודת אור אחת בחושך, הדבר הראשון שהגולש רואה. הנקודה הופכת לנקודה שבסוף המשפט "קודם, האש.", ואחר כך לעדשה עגולה.
4. **מיקום:** סצנות 00·1–01·1. רקע מלא בשחור. מסכת עיגול נפתחת סביב הגחלת.
5. **רפרנסים:** `moshiks-527879.jpg`, ‏`moshiks-527810.jpg`, ‏`moshiks-528364.jpg` (גוון הגחלים והאפר).
6. **פרומפט (3:2):**
```
Extreme macro photograph of a single glowing hardwood ember resting on a bed of soft pale-grey wood ash, in almost total darkness. The ember is small, about 8% of the frame width, placed exactly at the horizontal and vertical center of the frame. It glows a deep warm orange with a brighter yellow-orange core and fine black cracks across its surface; the glow lights only a tiny halo of ash around it, falling off quickly into deep charcoal darkness. Everything else in the frame is dark, calm, empty negative space with only the faintest texture of ash visible near the ember. No flames, no sparks, no smoke, no other embers glowing.

Camera: top-down at a slight 15-degree angle, 100mm macro lens, very shallow depth of field, the ember pin-sharp, the ash dissolving into soft blur.

Photographic realism, never illustration or CGI. Shot on a full-frame digital cinema camera, natural light only (the ember is the only light source). Color grade: muted, desaturated; lifted blacks in deep charcoal around #161514, never pure digital black; shadows with a slight blue-grey bias; only the ember keeps warm orange saturation. Fine 35mm film grain.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** אותו פרומפט, עם "Portrait 2:3 aspect ratio" במקום השורה האחרונה. הגחלת בגודל 12% מרוחב הפריים, באמצע המדויק.
7. **קומפוזיציה:** הגחלת במרכז המדויק (50%/50%). זה קריטי, כי המסכה העגולה ממורכזת עליה.
8. **תאורה:** הגחלת היא מקור האור היחיד. נפילת אור מהירה.
9. **מצלמה ועדשה:** מאקרו 100mm, כמעט מלמעלה, עומק שדה רדוד מאוד.
10. **צבע ואווירה:** פחם מורם, וכתום הגחלת הוא הצבע היחיד.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** בדסקטופ חיתוך 16:9 ממורכז. במובייל 9:16 מתוך ה־2:3. הגחלת חייבת להישאר במרכז אחרי החיתוך.
13. **שטח ריק:** כ־95% מהפריים. הטקסט "קודם, האש." יושב מעל הגחלת.
14. **אנימציה/מעבר:**
    - "נשימה": בהירות הגחלת מוגברת ומוחלשת ב־WebGL.
    - המסכה העגולה נפתחת מ־0% ל־14%, ואז radial zoom cut אל `527879`.
15. **המשכיות:** **זוג עם G07.** G07 חייב להיות באותה זווית, אותה עדשה ואותו מיקום של הגחלת. מבקשים אותו מיד אחרי G01, באותה שיחה.
16. **להימנע:** להבות, ניצוצות, עשן, כמה גחלים זוהרות, כדורי בוקה, שחור דיגיטלי טהור, רוויית יתר, מראה של רינדור.

---

## G07 — הגחלת האחרונה (סגירה)

1. **ID:** G07
2. **שם קובץ:** `G07_ember-close_3x2.png`, ‏`G07_ember-close_2x3.png`
3. **מטרה אמנותית:** המראה של G01: הגחלת דועכת. סוגר את הסרט באותה תמונה שבה התחיל. אחריה הנקודה הופכת לכפתור "לתאם ערב".
4. **מיקום:** סצנה 12·2. עדשה עגולה שנסגרת, ואז שחור ו־CTA.
5. **רפרנסים:** ‏G01 (התמונה שנבחרה), ‏`moshiks-527879.jpg`.
6. **פרומפט:** קודם כותבים בשיחה של G01: "Now create the closing frame of the same sequence:". אחר כך מדביקים:
```
Extreme macro photograph of a single dying hardwood ember resting on a bed of soft pale-grey wood ash, in almost total darkness — the same ember, same camera position, same lens and same framing as the previous image. The ember is placed exactly at the center of the frame and is about 8% of the frame width. It has cooled: only a thin line of deep red-orange glow remains along its cracks, most of its surface is now grey-white ash, and one single thin wisp of pale smoke rises straight up from it and fades out within the upper third of the frame. Everything else is calm, dark, empty negative space.

Camera: top-down at a slight 15-degree angle, 100mm macro lens, very shallow depth of field.

Photographic realism, never illustration or CGI. Natural light only — the faint ember glow is the only light source. Color grade: muted and desaturated; lifted blacks in deep charcoal around #161514, never pure digital black; only the remaining glow keeps a dim warm red-orange. Fine 35mm film grain.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** כמו ב־G01.
7. **קומפוזיציה:** זהה ל־G01, באותו מרכז מדויק.
8. **תאורה:** חלשה מ־G01 בכ־2 סטופים.
9. **מצלמה ועדשה:** זהה ל־G01.
10. **צבע ואווירה:** כמעט מונוכרום. אדום־כתום עמום בסדקים.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** כמו G01.
13. **שטח ריק:** כ־95%.
14. **אנימציה/מעבר:**
    - העדשה נסגרת עליה מ־40% ל־12%.
    - הזוהר דועך עד כבייה.
    - הנקודה נשארת ונעשית לכפתור.
15. **המשכיות:** חובה שיהיה זהה ל־G01 בכל דבר מלבד מצב הגחלת. אם ChatGPT הזיז את המצלמה, מבקשים: "Match the exact framing of the previous image."
16. **להימנע:** להבה, יותר מפס עשן אחד, שינוי זווית, שינוי גודל הגחלת.

---

## G02 — לוח עשן על שחור (שכבת מעבר)

1. **ID:** G02
2. **שם קובץ:** `G02_smoke-plate_3x2.png`, ‏`G02_smoke-plate_2x3.png`
3. **מטרה אמנותית:** שכבה טכנית. עשן נקי שעובר על המסך במצב screen blend ומסתיר חיתוכים. בזכותו "האש" ממשיכה לחיות בין סצנות, בלי וידאו.
4. **מיקום:**
    - מעבר 01→02 (תחילת המונטאז')
    - כניסה לסצנה 05 (החצובה)
    - מעבר ל־09 (סדנה)
5. **רפרנסים:** `moshiks-0934.jpg`, ‏`moshiks-528350.jpg` (מרקם וגוון העשן האמיתי).
6. **פרומפט (3:2):**
```
Photograph of thick, slow wood-fire smoke drifting horizontally from the right edge of the frame toward the left, isolated against a completely dark charcoal background. The smoke is soft, layered and volumetric, with natural curling wisps and varying density — dense and milky near the right edge, thinning into delicate transparent tendrils toward the left. Neutral grey-white smoke with the faintest warm tint; no fire, no embers, no objects, no ground, no people visible anywhere. The smoke is lit softly from the upper right by a warm low sun so its edges glow slightly.

Camera: 50mm lens, eye level, medium depth of field so the smoke has both sharp wisps and soft areas.

Photographic realism, never illustration or CGI. Color grade: muted and desaturated; background is deep charcoal around #121110, uniform and clean so the image can be used as a screen-blend overlay. Fine 35mm film grain.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** אותו פרומפט, אבל העשן עולה מלמטה למעלה ולא מימין לשמאל, ובסוף "Portrait 2:3 aspect ratio".
7. **קומפוזיציה:** העשן צפוף בקצה הימני (או התחתון) ומתדלדל לכיוון ההפוך.
8. **תאורה:** תאורת קצה חמה מימין־למעלה.
9. **מצלמה ועדשה:** 50mm, עומק שדה בינוני.
10. **צבע ואווירה:** אפור־לבן ניטרלי על פחם אחיד.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** בדסקטופ השכבה זזה אופקית. במובייל אנכית.
13. **שטח ריק:** הרקע כולו, וחייב להיות אחיד לגמרי.
14. **אנימציה/מעבר:** translateX מ־110% ל־‎−40% לאורך 1.6 שניות, ב־screen blend.
15. **המשכיות:** גוון העשן חייב להתאים לעשן ב־0934.
16. **להימנע:** אש, גחלים, צבעוניות (כחול או סגול), רקע עם פרטים, עשן "מצויר" או CGI.

---

## G03-A ו־G03-B — רצף: מעין הדג אל השרשרת

רצף של שני פריימים, שמתחבר לצילום המקור `moshiks-528358.jpg`. זה הפריים השלישי, והוא **לא מחולל**.

| מצב | פריים | מה רואים | מרחק מצלמה |
|---|---|---|---|
| התחלה | G03-A | עין הדג בלבד, ממלאת את מרכז הפריים | ‏ECU, ‏≈8 ס"מ |
| ביניים | G03-B | ראש הדג וחלקו העליון תלויים על שרשרת פלדה | ‏CU, ‏≈60 ס"מ |
| סוף | 528358 (מקור) | הדג הפרוס כולו בין שרשראות, על רקע בז' | ‏MCU |

**קבועים לכל הרצף:**
- **ציר המצלמה:** אותו ציר בכל השלבים, אופקי, בגובה העין של הדג. רק המרחק משתנה.
- **מיקום העין:** תמיד באמצע הרוחב.
- **רקע:** בז' בהיר מטושטש של עשב יבש.
- **אור:** טבעי רך מצד שמאל.
- **הדג:** אותו דג. לפני הצילום יש להסתכל ב־528358 כדי לראות את הכיוון שלו על השרשרת.

### G03-A — עין הדג

1. **ID:** G03-A
2. **שם קובץ:** `G03A_fish-eye_3x2.png`, ‏`G03A_fish-eye_2x3.png`
3. **מטרה אמנותית:** הכניסה לעולם הים. העין העגולה היא העדשה (porthole). עיגול אמיתי בטבע שמחליף את המסכה הגרפית.
4. **מיקום:** סצנה 07·1. עדשה עגולה, ואז radial zoom מהאישון אל G04 (הים).
5. **רפרנסים:** `moshiks-528358.jpg`, ‏`moshiks-0662.jpg`, ‏`moshiks-0957.jpg`. חובה לצרף לפחות את 528358.
6. **פרומפט (3:2):**
```
Extreme macro photograph of the eye of a fresh whole Mediterranean sea bream (gilt-head bream) hanging vertically outdoors. The round eye is centered exactly in the frame and fills about 30% of the frame height: a clear glossy black pupil ringed by a thin silver-gold iris, with a subtle natural reflection of a soft sky highlight. Around it, sharp silver and pale-gold scales with fine texture and a few droplets of water. The scales fall gradually out of focus toward the frame edges. Behind the fish, out of focus, a soft beige background of dry golden grass in late-afternoon light, matching the attached reference photo.

Camera: 100mm macro lens, eye-level, perfectly side-on to the fish, very shallow depth of field; soft natural daylight coming from the left.

Photographic realism, never illustration or CGI. Shot on a full-frame digital cinema camera, natural light only. Color grade: muted, desaturated earthy palette — silver, pale gold, dry-grass beige, warm ash grey; lifted blacks around #161514; faint amber in highlights, slight blue-grey in shadows. Fine 35mm film grain.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** האישון במרכז המדויק (50%/50%).
8. **תאורה:** אור יום רך משמאל, עם השתקפות עדינה בעין.
9. **מצלמה ועדשה:** מאקרו 100mm, ניצב לצד הדג.
10. **צבע ואווירה:** כסף, זהב חיוור ובז'.
11. **יחס:** 3:2 וגם 2:3, עם האישון במרכז בשתיהן.
12. **דסקטופ/מובייל:** חיתוך ממורכז על האישון.
13. **שטח ריק:** אין. השטח הריק נוצר מהמסכה העגולה.
14. **אנימציה/מעבר:** עיגול שנפתח על העין. בשיא, radial zoom דרך האישון השחור אל G04.
15. **המשכיות:** האישון השחור הופך לשמש החיוורת ב־G04, באותו מיקום ובגודל דומה.
16. **להימנע:** עין מעוותת או "מפחידה", דם, דג אקזוטי או צבעוני, רקע כחול, פרספקטיבה לא ניצבת.

### G03-B — ראש הדג על השרשרת

1. **ID:** G03-B
2. **שם קובץ:** `G03B_fish-chain_3x2.png`, ‏`G03B_fish-chain_2x3.png`
3. **מטרה אמנותית:** גשר תנועה. "המצלמה" נסוגה מהעין אל הצילום האמיתי, כך שהמעבר ל־528358 מרגיש כמו תנועת מצלמה אחת רציפה.
4. **מיקום:** סצנה 07·3, ובאה מיד לפני 07·4 (‏528358).
5. **רפרנסים:** `moshiks-528358.jpg` (חובה), ‏G03-A שנבחרה.
6. **פרומפט:** כותבים באותה שיחה אחרי G03-A, "Now pull the camera back:", ומדביקים:
```
Close-up photograph of the same fresh Mediterranean sea bream, now seen from about 60 cm away: the head and upper third of the fish hanging vertically from a galvanized steel chain, exactly matching the way the fish hangs in the attached reference photo. The eye is in the same position horizontally — centered in the frame — and now small, about 4% of frame height. Two or three vertical galvanized steel chains hang in the foreground and background, slightly out of focus, like in the reference. Background: soft out-of-focus beige dry grass and pale dusty ground in late-afternoon light, matching the reference exactly.

Camera: 85mm lens, eye-level, perfectly side-on, same camera axis as the macro shot, medium-shallow depth of field; soft natural daylight from the left.

Photographic realism, never illustration or CGI. Color grade: muted, desaturated earthy palette — silver, pale pink flesh, dry-grass beige, steel grey; lifted blacks around #161514; faint amber highlights. Fine 35mm film grain. It must look like a frame from the same photo shoot as the reference image.

Absolutely no text, letters, logos, watermarks, signatures, people or hands. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** העין במרכז האופקי, והשרשראות אנכיות.
8. **תאורה:** זהה לרפרנס.
9. **מצלמה ועדשה:** 85mm, אותו ציר כמו ב־G03-A.
10. **צבע ואווירה:** זהה ל־528358.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** במובייל 9:16, והשרשראות ממלאות את הגובה.
13. **שטח ריק:** צד ימין או שמאל, בבז' מטושטש.
14. **אנימציה/מעבר:** zoom-out רציף ב־scale, מ־1.6 ל־1.0. אחר כך cross-dissolve של 6 פריימים ל־528358 עם קנה מידה תואם.
15. **המשכיות:** **הקריטריון החשוב ביותר במסמך.** אם הדג או השרשרת לא תואמים לרפרנס, עדיף לוותר על G03-B ולעבור ישירות מ־G03-A ל־528358 ב־radial zoom.
16. **להימנע:** ידיים, וו מסוג אחר, רקע ירוק, דג במצב אחר מהרפרנס (שלם מול פרוס).

---

## G04 — אופק ים, שחר

1. **ID:** G04
2. **שם קובץ:** `G04_sea-dawn_3x2.png`, ‏`G04_sea-dawn_2x3.png`
3. **מטרה אמנותית:** **בצילומים אין ים**, ופרק הדגים ופירות הים צריך מקור. זו תמונת אווירה בלבד: בלי סירה, בלי דייג ובלי טענה עובדתית. השמש החיוורת מחליפה את אישון הדג (match cut של עיגול).
4. **מיקום:** סצנה 07·2. מסך מלא, והמילה "ים." במרכז.
5. **רפרנסים:** פלטה מתוך `moshiks-528358.jpg` ו־`moshiks-528575.jpg`.
6. **פרומפט (3:2):**
```
Photograph of a calm Mediterranean sea at dawn seen from a low rocky shore, almost abstract. A perfectly straight, soft horizon line sits slightly below the vertical center of the frame (at 55% height). A small, pale, diffused sun disc sits exactly at the horizontal center of the frame, just above the horizon, veiled by thin morning haze so it reads as a soft cream circle rather than a bright star. The sky is a smooth gradient from warm cream near the horizon to soft ash grey at the top. The sea is muted slate-olive grey with gentle, barely visible ripples and a faint pale reflection under the sun. Huge calm negative space. No boats, no birds, no people, no buildings, no rocks in frame.

Camera: 70mm lens, eye level, deep depth of field, very still.

Photographic realism, never illustration or CGI. Shot on a full-frame digital cinema camera, natural light only. Color grade: muted, desaturated earthy palette — cream, ash grey, slate-olive; lifted blacks around #161514; soft highlight roll-off with a faint amber tint; low saturation. Fine 35mm film grain.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** אופק בגובה 55%, ושמש במרכז האופקי המדויק.
8. **תאורה:** שחר מעורפל, רך ובלי קונטרסט.
9. **מצלמה ועדשה:** 70mm, בגובה העין.
10. **צבע ואווירה:** שמנת, אפר וצפחה־זית. לא כחול תיירותי.
11. **יחס:** 3:2 וגם 2:3, עם השמש במרכז בשתיהן.
12. **דסקטופ/מובייל:** חיתוך ממורכז על השמש.
13. **שטח ריק:** כ־80%.
14. **אנימציה/מעבר:**
    - כניסה: radial zoom מאישון G03-A, והשמש "נולדת" מהאישון.
    - push-in איטי מאוד, 1.00 ל־1.04.
    - שכבת גלים עדינה ב־WebGL displacement.
15. **המשכיות:** השמש באותו מיקום כמו האישון. הגוון תואם לרקע הבז' של 528358.
16. **להימנע:** כחול טורקיז, שקיעה כתומה דרמטית, קרני אור, מראה של גלויה, ציפורים, סירות.

---

## G05 — שולחן אינטימי בבית, ערב

1. **ID:** G05
2. **שם קובץ:** `G05_home-table_3x2.png`, ‏`G05_home-table_2x3.png`
3. **מטרה אמנותית:** כל הצילומים צולמו בחוץ, אבל "ארוחה פרטית" מתקיימת בבית הלקוח. התמונה מציגה **את ההקשר**: שולחן מוכן בבית לפני שהאורחים מגיעים. אין בה אנשים, ואין מנה שמוצגת כמנה של אלירן.
4. **מיקום:** סצנה 06·2. מסך מלא, והכותרת "ארוחה פרטית" מימין.
5. **רפרנסים:** `moshiks-528461.jpg`, ‏`moshiks-528322.jpg` (סגנון השולחן: מפה לבנה, צלחות לבנות, בקבוקים בגוון ענבר, אצטרובלים).
6. **פרומפט (3:2):**
```
Photograph of an intimate dining table set for eight inside a warm Mediterranean stone house in the early evening, moments before guests arrive. Long rustic wooden table with a plain white linen runner, simple matte white ceramic plates (empty), stemmed wine glasses, a few amber glass bottles, small pine cones and sprigs of olive branches scattered as decoration, several unlit-to-lit simple white candles in plain holders. Behind, softly out of focus: a thick limestone wall with a deep window through which the last blue-grey daylight comes in from the left. The only other light is the warm candlelight on the table. No people, no food on the plates, no chandeliers, no luxury hotel styling — it should feel like a real family home with taste.

Composition: the table runs diagonally from the lower left toward the middle distance; the right 45% of the frame is calm and dark (soft shadowed wall) to leave space for large typography.

Camera: 35mm lens at seated eye level, shallow depth of field, focus on the nearest plates and glasses.

Photographic realism, never illustration or CGI. Shot on a full-frame digital cinema camera, natural and candle light only. Color grade: muted, desaturated earthy palette — warm limestone beige, olive, ash grey, charcoal; lifted blacks around #161514; candle highlights with a faint amber tint, shadows with a slight blue-grey bias. Fine 35mm film grain.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
   **גרסת 2:3:** השולחן נמשך מהחזית אל עומק הפריים. השליש העליון הוא קיר כהה ושקט. בסוף: "Portrait 2:3 aspect ratio".
7. **קומפוזיציה:** שולחן באלכסון, ו־45% ימניים ריקים לטיפוגרפיה (RTL).
8. **תאורה:** אור כחלחל של חלון משמאל, ונרות חמים.
9. **מצלמה ועדשה:** 35mm, בגובה ישיבה.
10. **צבע ואווירה:** אבן חמה, נרות ושעה כחולה. אינטימי, לא יוקרתי־ראוותני.
11. **יחס:** 3:2 וגם 2:3.
12. **דסקטופ/מובייל:** בדסקטופ הטקסט מימין. במובייל הטקסט למטה.
13. **שטח ריק:** 45% ימין (דסקטופ), שליש עליון (מובייל).
14. **אנימציה/מעבר:**
    - כניסה ב־radial zoom מהעדשה של 528047.
    - פרלקסה עדינה בין השולחן לקיר, בשתי שכבות. אם יידרש, אחלץ מפת עומק.
15. **המשכיות:** מפה לבנה, צלחות לבנות ובקבוקי ענבר, כמו בשולחן בחורשה. אותו "סגנון בית" של אלירן.
16. **להימנע:** אוכל, אנשים, נברשות, זהב, קטיפה, פרחים ורודים, מראה של מגזין עיצוב, טלוויזיה, חפצים מודרניים.

---

## G06 — שולחן הסדנה בחורשה

1. **ID:** G06
2. **שם קובץ:** `G06_workshop-table_3x2.png`, ‏`G06_workshop-table_2x3.png`
3. **מטרה אמנותית:** בצילומים אין סדנה עם משתתפים. במקום להמציא משתתפים, נראה **את המקום שמחכה להם**: עמדות עבודה מוכנות בחורשה. זו הזמנה, לא תיעוד.
4. **מיקום:** סצנה 09·3. מסך מלא, סוף פרק הסדנה.
5. **רפרנסים:** `moshiks-0763.jpg` (קרש וסכין), ‏`moshiks-528058.jpg` (סכין דמשק, הדר), ‏`moshiks-527697.jpg` (שולחן תחת אלון), ‏`moshiks-0669.jpg` (מפת משבצות).
6. **פרומפט (3:2):**
```
Photograph of a long outdoor workshop table prepared for a cooking class in a Mediterranean oak grove in late afternoon, before anyone has arrived. The table is covered with a black-and-white small gingham tablecloth. Along it, evenly spaced, six individual work stations, each with: a worn olive-wood cutting board, a hand-forged chef's knife with a dark wooden handle, a small bunch of fresh herbs (parsley, za'atar, chives), half a lemon, and a small ceramic bowl of coarse sea salt. In the center of the table, a large galvanized steel tray with a few whole raw sea bream on crushed ice. Behind the table, softly out of focus: twisted trunks of Tabor oak trees, dry golden grass, and in the far background a black iron tripod over a stone fire pit with a thin line of smoke. Warm low sunlight from the left rakes across the table, leaves dappling light on the cloth. No people, no hands.

Composition: three-quarter high angle looking down the length of the table from its right end, so the stations recede diagonally toward the upper left; the upper-right corner is calm, soft oak foliage for typography.

Camera: 35mm lens, about 1.6 m height, medium depth of field with the nearest station sharp.

Photographic realism, never illustration or CGI. Shot on a full-frame digital cinema camera, natural light only. Color grade: muted, desaturated earthy palette — olive green, dry-grass beige, warm ash grey, charcoal; lifted blacks around #161514; faint amber highlights; slight blue-grey shadows. Fine 35mm film grain. It should look like it belongs to the same photo shoot as the attached references.

Absolutely no text, letters, logos, watermarks, signatures or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** אלכסון של עמדות מימין־למטה לשמאל־למעלה. ימין־למעלה שקט.
8. **תאורה:** שמש נמוכה משמאל, ואור מנומר של עלים.
9. **מצלמה ועדשה:** 35mm, זווית גבוהה של שלושה רבעים.
10. **צבע ואווירה:** זהה לצילום המקור.
11. **יחס:** 3:2 וגם 2:3. בגרסת 2:3 השולחן נמשך מלמטה למעלה.
12. **דסקטופ/מובייל:** שתי הגרסאות.
13. **שטח ריק:** פינה ימנית־עליונה.
14. **אנימציה/מעבר:** כניסה ב־radial zoom מהגריל של 528502. ב־hover על אחת העמדות, פוקוס סלקטיבי בשיידר blur.
15. **המשכיות:** מפת המשבצות, החצובה ברקע והאלונים יוצרים קשר ישיר לצילומים האמיתיים.
16. **להימנע:** אנשים, ידיים, ציוד פלסטיק, צנצנות ממותגות, שלטים, מראה של סטודיו מבושל.

---

## לוחות רקע X01–X04 — הרחבת צילומים אנכיים לדסקטופ

**למה:** 564 מתוך 643 צילומים אנכיים. בדסקטופ אני לא חותך את הצילום ולא מעוות אותו. אני מניח את **צילום המקור כפי שהוא** בצד שמאל של מסך 16:9, וממלא את שאר המסך **בלוח רקע**: אותו נוף מטושטש, בלי אדם. המעבר בין הצילום ללוח הוא gradient רך ברוחב 8–10%, ומעליו גריין אחיד.

**חשוב:** ChatGPT **לא** מתבקש לשחזר את אלירן. הוא מייצר רק רקע בוקה תואם. כך הפנים והידיים של אלירן נשארים 100% צילום מקור.

לכל לוח:
- **יחס:** 3:2 (‏1536×1024).
- **בסגנון:** כמו כל השאר.
- **מסירה:** 3 וריאציות.

### X01 — רקע לצילום 527930 (השם)

1. **ID:** X01
2. **שם קובץ:** `X01_plate-527930_3x2.png`
3. **מטרה אמנותית:** הרקע לסצנת השם "אלירן סמראי" בדסקטופ.
4. **מיקום:** 03·1–03·2. הצילום משמאל ברוחב 37.5%, והלוח בשאר המסך, ועליו השם.
5. **רפרנסים:** `moshiks-527930.jpg` (חובה), ‏`moshiks-527926.jpg`.
6. **פרומפט:**
```
Background plate photograph, with no people: the out-of-focus background of the attached reference photo, continued and widened into a landscape frame. A Mediterranean Tabor oak grove in late afternoon: a large dark twisting oak trunk and branches on the left third, soft bright dappled foliage and pale hazy sky filling the middle and right, and a hint of a white table edge with a black-and-white gingham cloth along the very bottom-left. Everything is softly out of focus as if shot at f/1.8 with focus on a subject 1.5 m away that is not there — creamy bokeh, no sharp details anywhere. The right half of the frame is the calmest area: soft pale olive and cream bokeh, ideal for large typography.

Lighting and tones must match the reference exactly: soft natural late-afternoon backlight, gentle haze, pale sky.

Photographic realism, never illustration or CGI. Color grade: muted, desaturated earthy palette — olive green, dry-grass beige, warm ash grey, charcoal; lifted blacks around #161514; faint amber highlights; slight blue-grey shadows. Fine 35mm film grain.

Absolutely no people, no hands, no faces, no text, letters, logos, watermarks or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** הגזע בשליש השמאלי ממשיך את הגזע שבצילום. החצי הימני שקט.
8. **תאורה:** תאורה אחורית רכה, זהה לרפרנס.
9. **מצלמה ועדשה:** בוקה של f/1.8, בלי שום פרט חד.
10. **צבע ואווירה:** זהה לרפרנס.
11. **יחס:** 3:2. ייחתך ל־16:9.
12. **דסקטופ/מובייל:** דסקטופ בלבד. במובייל משתמשים בצילום המקור עצמו.
13. **שטח ריק:** החצי הימני.
14. **אנימציה/מעבר:** פרלקסה. הלוח זז ב־40% מהמהירות של הצילום, וכך נוצרת תחושת עומק.
15. **המשכיות:** הגוון והבהירות בקצה השמאלי של הלוח חייבים להתאים לקצה הימני של 527930.
16. **להימנע:** אנשים, פרטים חדים, צבע שונה מהרפרנס, שמיים כחולים.

### X02 — רקע לצילום 0941 (מבט ישיר עם התמנון)

1. **ID:** X02
2. **שם קובץ:** `X02_plate-0941_3x2.png`
3. **מטרה אמנותית:** הרקע לסצנה 05·3, ועליו הטקסט "כל צלחת מתחילה…".
4. **מיקום:** 05·3. הצילום משמאל, והלוח בשאר המסך.
5. **רפרנסים:** `moshiks-0941.jpg` (חובה), ‏`moshiks-0934.jpg`.
6. **פרומפט:**
```
Background plate photograph, with no people: the out-of-focus background of the attached reference photo, continued and widened into a landscape frame. A Mediterranean oak grove in late afternoon, seen through drifting pale wood smoke: soft dark oak branches across the top, the blurred black legs of an iron tripod rising diagonally on the far left edge, hanging galvanized steel chains as soft vertical blurs on the left, and layers of soft grey-white smoke drifting across the middle and right of the frame over dry golden grass. Everything softly out of focus (f/1.8 look), no sharp details. The right half is calm smoke and pale foliage, ideal for large typography.

Lighting and tones must match the reference exactly.

Photographic realism, never illustration or CGI. Color grade: muted, desaturated earthy palette — olive green, dry-grass beige, warm ash grey, charcoal; lifted blacks around #161514; faint amber highlights. Fine 35mm film grain.

Absolutely no people, no hands, no faces, no food, no text, letters, logos, watermarks or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** רגל החצובה ושרשראות בקצה השמאלי. מימין עשן שקט.
8. **תאורה:** תאורה אחורית רכה שמסתננת דרך העשן.
9. **מצלמה ועדשה:** בוקה של f/1.8, בלי שום פרט חד.
10. **צבע ואווירה:** זהה לרפרנס.
11. **יחס:** 3:2.
12. **דסקטופ/מובייל:** דסקטופ בלבד.
13. **שטח ריק:** החצי הימני.
14. **אנימציה/מעבר:** מסכת המשולש נפתחת עד שחושפת את הצילום ואת הלוח יחד. G02 עובר מעליהם.
15. **המשכיות:** העשן ממשיך את העשן שבצילום.
16. **להימנע:** כמו X01.

### X03 — רקע לצילום 0898 (צחוק עם תירס)

> ⚠ **מותנה באישור** של האורחת לשימוש בפניה. אם אין אישור, מוותרים על X03, והפריים 08·2 עובר לצילום 528104 (הגשה לשולחן).

1. **ID:** X03
2. **שם קובץ:** `X03_plate-0898_3x2.png`
3. **מטרה אמנותית:** רגע רגשי בפרק "אירוע אישי".
4. **מיקום:** 08·2.
5. **רפרנסים:** `moshiks-0898.jpg`.
6. **פרומפט:**
```
Background plate photograph, with no people: the out-of-focus background of the attached reference photo, continued and widened into a landscape frame. A deeply shaded corner of a Mediterranean oak grove: very dark, soft olive-green and charcoal foliage bokeh with a few small warm points of late-afternoon light filtering through leaves on the far right. Everything softly out of focus (f/1.4 look), no sharp details, overall dark and calm so a bright portrait placed on the left will glow against it.

Lighting and tones must match the reference exactly.

Photographic realism, never illustration or CGI. Color grade: muted, desaturated earthy palette — deep olive, charcoal; lifted blacks around #161514; faint amber highlights. Fine 35mm film grain.

Absolutely no people, no faces, no text, letters, logos, watermarks or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** אחידה וכהה, עם נקודות אור עדינות מימין.
8. **תאורה:** צל עמוק, וכמה נקודות אור חמות.
9. **מצלמה ועדשה:** בוקה של f/1.4, בלי שום פרט חד.
10. **צבע ואווירה:** זהה לרפרנס.
11. **יחס:** 3:2.
12. **דסקטופ/מובייל:** דסקטופ בלבד.
13. **שטח ריק:** כל הלוח.
14. **אנימציה/מעבר:** פרלקסה.
15. **המשכיות:** הכהות חייבת להתאים לרקע של 0898.
16. **להימנע:** כמו X01.

### X04 — רקע לצילום 528331 (השף בתוך משולש החצובה)

1. **ID:** X04
2. **שם קובץ:** `X04_plate-528331_3x2.png`
3. **מטרה אמנותית:** הפתיחה של פרק הסדנה ("ד׳") בדסקטופ.
4. **מיקום:** 09·1.
5. **רפרנסים:** `moshiks-528331.jpg` (חובה), ‏`moshiks-527839.jpg`.
6. **פרומפט:**
```
Background plate photograph, with no people: the background of the attached reference photo, continued and widened into a landscape frame. A Mediterranean oak grove in late afternoon: pale dusty ground with dry golden grass and scattered grey limestone stones in the lower half, soft green-grey oak trees and bushes across the background, pale hazy sky at the top, a faint line of wood smoke drifting from the left. The image is in soft focus (f/2.8 look): recognisable but with no crisp details, and calm, open ground on the right half for typography. No tripod, no fire, no food in the plate itself.

Lighting and tones must match the reference exactly: soft late-afternoon light, gentle haze.

Photographic realism, never illustration or CGI. Color grade: muted, desaturated earthy palette — olive green, dry-grass beige, warm ash grey, charcoal; lifted blacks around #161514; faint amber highlights. Fine 35mm film grain.

Absolutely no people, no hands, no text, letters, logos, watermarks or UI elements. Landscape 3:2 aspect ratio.
```
7. **קומפוזיציה:** אופק הקרקע בגובה של כ־45%, באותו גובה כמו בצילום.
8. **תאורה:** זהה לרפרנס.
9. **מצלמה ועדשה:** פוקוס רך (f/2.8): ניתן לזיהוי, בלי פרטים חדים.
10. **צבע ואווירה:** זהה לרפרנס.
11. **יחס:** 3:2.
12. **דסקטופ/מובייל:** במובייל משתמשים בצילום המקור עם מסכת משולש.
13. **שטח ריק:** החצי הימני.
14. **אנימציה/מעבר:** מסכת משולש שנפתחת מהקודקוד של החצובה.
15. **המשכיות:** קו הקרקע וגוון העשב חייבים להתאים לצילום.
16. **להימנע:** חצובה נוספת, אש, אנשים.

---

## סיכום למסירה

| # | ID | שם קובץ | יחס | רפרנסים לצרף |
|---|---|---|---|---|
| 1 | G01 | `G01_ember-open` | 3:2 + 2:3 | 527879, 527810 |
| 2 | G07 | `G07_ember-close` | 3:2 + 2:3 | G01 (באותה שיחה) |
| 3 | G02 | `G02_smoke-plate` | 3:2 + 2:3 | 0934, 528350 |
| 4 | G03-A | `G03A_fish-eye` | 3:2 + 2:3 | **528358**, 0662, 0957 |
| 5 | G03-B | `G03B_fish-chain` | 3:2 + 2:3 | **528358** + G03-A (באותה שיחה) |
| 6 | G04 | `G04_sea-dawn` | 3:2 + 2:3 | 528358, 528575 |
| 7 | G05 | `G05_home-table` | 3:2 + 2:3 | 528461, 528322 |
| 8 | G06 | `G06_workshop-table` | 3:2 + 2:3 | 0763, 528058, 527697, 0669 |
| 9 | X01 | `X01_plate-527930` | 3:2 | **527930**, 527926 |
| 10 | X02 | `X02_plate-0941` | 3:2 | **0941**, 0934 |
| 11 | X03 | `X03_plate-0898` ⚠ | 3:2 | **0898** |
| 12 | X04 | `X04_plate-528331` | 3:2 | **528331**, 527839 |

**סך הכול:** 8 תמונות מחוללות בשתי גרסאות ו־4 לוחות רקע. בסך הכול 20 קבצים, ובכל אחד 3 וריאציות.
