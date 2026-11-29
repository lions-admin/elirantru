# GEN-QA-2: בקרת איכות לסבב 2 (‏18 צילומיים + 19 טיוטות פחם)

**תאריך:** 29.11.2026 · **מקור:** Drive ‏`AI-generated-2` (`1F1DXmcRnaTGTmWM-MZlVtG-o2WOnNffx`) ותת־התיקייה `Charcoal drafts` (`1N6EeIMXgQl54xKaXU_ocoSTfvCaEEg0m`)
**עותקים מקומיים:** `media-src/gen2/<שם>.png`, ‏`media-src/gen2/charcoal/<שם>.png`. קומפוזיטים לבדיקה: `media-src/gen2/charcoal/_tests/` (כולם gitignored).
**שיטה:** כמו ב־GEN-QA-1. מדידה ב־Python/Pillow/NumPy/SciPy, בדיקה בעין עם הגדלה פי 3 וסרגל פיקסלים, והשוואה לסבב 1 (`media-src/gen/G01_ember_*`). את הפחם המרתי בפועל למסכת אלפא, צבעתי אותו והקטנתי לגדלי השימוש.

## בדיקות שעברו כל 37 הקבצים
- **הורדה:** 37/37. גודל הבתים זהה לרשימת Drive בכל הקבצים.
- **גודל:** צילומיים ‏1536×1024 / ‏1024×1536 (יחס 1.5000 / 0.6667). פחם 3:2 ‏1536×1024. הסמל ‏1254×1254 (לא פגם).
- **טקסט, לוגו, סימן מים, אנשים:** לא מצאתי באף קובץ.
- **גריין:** אין גריין אפוי. שארית התדר הגבוה באזורים שטוחים היא 0.29–0.45 בגחלת ובניצוצות. באפר המספר גבוה (13–18), אבל זה המרקם עצמו ולא רעש.
- **מטא־דאטה:** בכל 37 הקבצים יש C2PA (`caBX`). יוסר בהמרה.
- **פחם:** הרקע ‏#FEFEFE (חציון 254, מינימום 253) בכל 19 הקבצים. ‏p99.9 של הכרומה בדיו ≤13, כלומר אפור טהור. אין נייר, אין צל, ואין כתמים הרחק מהקווים (0 פיקסלים אחרי סף, חוץ מ־GR04 v3 שבו יש כתם אחד של 6px).
- **"7 ניסיונות התיקון" (retry4, retry5, retry-white-guide):** אלה לא עיצובים חדשים, אלא עיבוד מחדש של אותה תמונה. ההפרש הממוצע מהמקור הוא 1.2–3.7 רמות, ורק 0.8–3.3% מהפיקסלים שונים ביותר מ־40 רמות. הזוגות: GR01 v1↔retry4, ‏v3↔retry5, ‏v2↔retry-white-guide; ‏GR02 v1↔retry4; ‏GR03 v1↔retry4; ‏GR04 v2↔retry-white-guide, ‏v3↔retry4.

## 1. טבלת החלטות

| נכס | נבחר | ציונים | נימוק |
|---|---|---|---|
| G01b_ember_3x2 | **אין (להפיק מחדש)**. גיבוי: `G01_ember_3x2_v2` מסבב 1 | v1 6 · v2 4 · v3 6 | הגוף אטום וסדוק, וזה שיפור אמיתי. אבל מצע האפר בכל השלוש הוא דפוס קשקשים/סריגה קבוע (סימן AI מובהק). הסביבה מורמת ובוצית (lum ‏39–49 מול 28 בסבב 1). ב־v2 הגחלת עצמה בקשקשי זוחל. אף אחת לא אותו אובייקט כמו 2x3 v1 |
| G01b_ember_2x3 | **v1** | **v1 7.5** · v2 6 · v3 5 | הגחלת הכי אמינה: גוש פחם אטום עם קרום אפר בהיר מלמעלה, סדקים לא סדירים, והאור בעיקר מלמטה. ממורכזת כמעט מושלם (‏−1, ‏+1 px). רוחבה 13.9% (היעד 12%). v3: גוש "לבנים" מרובע |
| G04_ash_3x2 | **v1** | **v1 7** · v2 6 · v3 6 | הכי אחיד (טווח בין תאי 4×4 הוא 5.2, ובתדר הנמוך 13). ב־v2 וב־v3 יש מיקרו־דפוס "ארוג" ושברי פחם גדולים |
| G04_ash_2x3 | **v1** | **v1 6.5** · v2 6 · v3 5.5 | הכי מעט דפוס ארוג. יש כמה פתיתים גדולים, ואחרי הגריידינג הם נעלמים. v3: אריגה ברורה בהגדלה 100% |
| G05_sparks_3x2 | **v2** | v1 6 · **v2 8.5** · v3 7 | הרקע הכי כהה ואחיד (חציון 4.3, טווח בין תאים 0.3), בלי זוהר בפינה. השובלים מעוקלים וטבעיים. ב־v1 וב־v3 יש זוהר בפינה הימנית התחתונה (‏+0.6 / ‏+1.4 lum) |
| G05_sparks_2x3 | **v2** | v1 7 · **v2 7.5** · v3 6.5 | הרקע אחיד (טווח 0.7) והשובלים יפים. v1: זוהר קל בתחתית וכתמי בוקה אדומים גדולים. v3: רקע קריר (B>R) ומוטה שמאלה |
| GR01_emblem | **אין (להפיק מחדש)**. גיבוי לשימוש ≥160px בלבד: v2 | v1 5 · **v2 6** · v3 5.5 · retry4 5 · retry5 5.5 · retry-white-guide 5.5 | הפחם אמיתי, אבל **ב־32px זה נכשל**: הקווים בעובי 1.1% מהפריים (≈0.4px אחרי הקטנה). הרגל המרכזית והשרשרת צמודות ברווח של 20px, ולכן מתמזגות. הנקודה נעלמת. כל 6 הקבצים הם אותו ציור |
| GR02_frames | **v1** | **v1 8** · v2 7 · v3 7.5 · retry4 8 (≈v1) | פחם משכנע, שלוש צורות נפרדות שהפיצול האוטומטי מזהה. העיגול נמוך ב־5% מהמשולש, וזה לא משנה כי כל צורה נחתכת ומוגדלת לבד |
| GR03_icons | **אין (להפיק מחדש)**. גיבוי: v3 | v1 5.5 · v2 6 · v3 6 · retry4 5.5 | התוכן והסדר נכונים, אבל זה סט אייקונים וקטורי (קו מתאר סגור בעובי אחיד ומרקם "מקווקו" חוזר), כלומר clip art. יש הרבה יותר מ־7 קווים (מסמרות בסכין, זימים). ב־48px הקו דק ואפור |
| GR04_strokes | **v2** | v1 7 · **v2 8.5** · v3 7.5 · retry4 7.5 (≈v3) · retry-white-guide 8 (≈v2) | חמש משיכות בדיוק, לא נוגעות זו בזו, ובאורכים 81.6% ו־41.7%. הגל לא סדיר (ב־v1 הוא סינוס מושלם). הדעיכה והמשיכה היבשה אמינות |

**להפקה מחדש:** ‏G01b_ember_3x2 (כעריכה של 2x3 v1), ‏GR01_emblem ו־GR03_icons. הפרומפטים בסעיף 3.

---

## 2. מדידות ותיקונים לכל נכס

### G01b: גחלת

רוחב הגחלת ומרכז הגוף נמדדו בעין על הגדלה ×3 עם סרגל (±5px). ה־centroid של האור הוא עבור L>130. ההיסט נמדד ממרכז הפריים, וחיובי פירושו ימינה / למטה.

| קובץ | רוחב הגחלת | מרכז הגוף (px / %) | centroid של האור | סביבה: RGB חציוני (15% חיצוניים) / std | תאי 3×3 (lum) |
|---|---|---|---|---|---|
| 3x2 v1 | ≈112px = **7.3%** | ‏−1, ‏−17 ‏(−0.1%, ‏−1.7%) | ‏−6, ‏+36 | ‏49,42,37 / 4.0 | 44–60 |
| 3x2 v2 | ≈160px = 10.4% | ‏−9, ‏−8 | ‏−10, ‏+60 | ‏39,30,28 / 3.6 | 32–64 |
| 3x2 v3 | ≈138px = 9.0% | ‏+4, ‏−18 | ‏0, ‏+50 | ‏38,32,29 / 4.2 | 33–61 |
| **2x3 v1** | ≈142px = 13.9% | **‏−1, ‏+1 (‏−0.1%, ‏+0.1%)** | ‏−1, ‏+24 | ‏39,30,29 / 5.5 | 31–58 |
| 2x3 v2 | ≈135px = 13.2% | ‏−1, ‏−11 | ‏+19, ‏+21 | ‏36,29,27 / 4.8 | 31–53 |
| 2x3 v3 | ≈125px = 12.2% | ‏+2, ‏−8 | ‏−15, ‏+41 | ‏37,27,23 / 4.6 | 29–53 |
| *סבב 1: ‏3x2 v2 (הנבחר)* | *≈11.5%* | | *‏−26, ‏+43* | *‏28,22,19 / 2.5* | *22–50* |

- **גחלת אחת, בלי להבה, עשן או גחלים נוספות:** כן, בכל השש.
- **אטימות:** שיפור ברור מסבב 1. אין יותר "ענבר מואר מבפנים", והאור יוצא רק מהסדקים ומהתחתית.
- **דפוס:** ב־3x2 v2 הגחלת מכוסה קשקשים משושים. ב־3x2 v1 הסדקים יוצרים "מרצפות". מצע האפר ב־3x2 (כל השלוש) וב־2x3 v3 הוא רשת קשקשים או תחרה קבועה, ובתוך העדשה זה בדיוק האזור שרואים.
- **החושך:** בכל השש הוא חום־אדמדם מורם (lum ‏31–49). הוא חם, אבל רחוק מ־‏#121110, וכהה פחות מסבב 1. אין פיקסלי 0.
- **אותו אובייקט?** לא. ‏2x3 v1 עגול ועם קרום אפר. ‏3x2 v1 זוויתי ובנוי מ"מרצפות". ‏3x2 v3 מוארך וסדקיו עבים.
- **השוואה כנה לסבב 1:** הגחלת עצמה טובה יותר (אטומה, ופחות AI). הפריים כולו לא טוב יותר ב־3x2: הסביבה בהירה ובוצית יותר, והמצע מדוגם. ב־2x3 יש שיפור ברור על הגיבוי של סבב 1.
- **תיקון בקוד ל־2x3 v1:**
  - נקודת מוקד (מרכז גוף הגחלת) ‎**(511, 769) px**‎ במקור. מרכז האור: ‎(511, 792)‎.
  - חיתוך 9:16 ‏(864×1536): ‏`x0 = 79`. אין צורך בחיתוך אנכי.
  - Levels או curves בצללים בלבד: R ‏−21, G ‏−13, B ‏−13, כדי שהסביבה ‏39,30,29 תגיע ל־‏18,17,16. אחר כך רוויה ‏−40% מתחת ל־lum 60, כדי שהחום־אדום לא יראה בוצי. ההייליטים של הגחלת לא משתנים.
  - הגחלת ברוחב 13.9% במקום 12%. מתקנים ב־zoom של העדשה (‏×0.86), לא בחיתוך.
- **3x2:** עד שתגיע הפקה חדשה, להשאיר את `media-src/gen/G01_ember_3x2_v2.png` מסבב 1 עם התיקונים שב־GEN-QA-1.

### G04: אפר

| קובץ | lum ממוצע / std | p5 / p50 / p95 | RMS contrast | RGB ממוצע | טווח תאי 4×4 / תדר נמוך (σ=W/20) | כתום (גחלים) | יחס ניגוד של ‏#EEE8DC על החציון / p95 **לפני** גריידינג |
|---|---|---|---|---|---|---|---|
| **3x2 v1** | ‏129 / 32 | ‏69 / 133 / 174 | 0.25 | ‏134,127,123 | **5.2 / 13.0** | 0 | ‏3.0 / 1.8 |
| 3x2 v2 | ‏128 / 30 | ‏74 / 132 / 172 | 0.24 | ‏133,126,123 | ‏11.2 / 17.3 | 0 | ‏3.1 / 1.9 |
| 3x2 v3 | ‏122 / 33 | ‏65 / 124 / 173 | 0.27 | ‏125,120,118 | ‏8.8 / 20.0 | 1px | ‏3.4 / 1.9 |
| **2x3 v1** | ‏134 / 30 | ‏79 / 137 / 176 | 0.22 | ‏138,132,127 | ‏12.1 / 26.7 | 0 | ‏2.9 / 1.8 |
| 2x3 v2 | ‏129 / 32 | ‏70 / 134 / 174 | 0.25 | ‏135,127,124 | ‏10.8 / 24.6 | 0 | ‏3.0 / 1.8 |
| 2x3 v3 | ‏124 / 30 | ‏69 / 128 / 166 | 0.24 | ‏129,122,117 | ‏12.8 / 30.6 | 0 | ‏3.3 / 2.0 |

- **מה טוב:** אין גחלים, אין נקודת מוקד, והגוון אפר חם כמעט מונוכרומטי (כרומה ≈11).
- **מה לא תואם את הבריף:** כל הקבצים אפורים בינוניים (lum ≈130), ולא "slightly dark". הניגוד לא נמוך (RMS ‏0.22–0.27), כי שברי הפחם כהים וחדים. בהגדלה של 100% רואים מיקרו־דפוס ארוג באלכסון, הכי חזק ב־v2/v3.
- **קריאות כמו שהם:** טקסט שמנת על האפר **לא קריא** (יחס ניגוד 1.8–3.4, מתחת ל־4.5).
- **תיקון בקוד (חובה):**
  - `out = (in − 133) × 0.35 + (40, 37, 34)` לכל ערוץ. זה שווה ערך ל־Levels עם ניגוד 35% ומרכז ‏#282522.
  - אחר כך Gaussian blur ‏0.6px, שמעלים את האריגה.
  - נבדק: הממוצע יוצא ‏40,35,30, ‏p5/p95 ‏15/51. יחס הניגוד של ‏#EEE8DC הוא **12.5 על החציון ו־10.2 על p95**. טקסט של 16px נקרא היטב (נבדק בעין על קומפוזיט).
- **קבצים:** אין צורך בחיתוך מיוחד. ‏3x2 v1 בדסקטופ, ‏2x3 v1 במובייל.

### G05: ניצוצות

| קובץ | רקע: חציון / RGB | חציון בתא הכהה ביותר (4×4) / טווח בין תאים | lum רקע: למעלה / פינה שמאלית תחתונה / פינה ימנית תחתונה / מרכז תחתון | ניצוצות (רכיבים L>45, ≥3px) / בוקה גדולה | מרכז הכובד / ברבע התחתון / בחצי הימני |
|---|---|---|---|---|---|
| 3x2 v1 | ‏7.3 / ‏8,7,7 | ‏7.3 / 0.6 | ‏7.3 / 7.3 / **7.9** / 7.3 | 68 / 11 | ‏(74%, 76%) / 60% / 85% |
| **3x2 v2** | **‏4.3 / ‏5,4,4** | **‏4.0 / 0.3** | ‏4.3 / 4.3 / 4.0 / 4.3 | 49 / 7 | ‏(72%, 72%) / 55% / 86% |
| 3x2 v3 | ‏11.6 / ‏12,12,11 | ‏11.4 / 1.2 | ‏11.4 / 11.6 / **12.8** / 11.7 | 51 / 13 | ‏(77%, 75%) / 59% / 86% |
| 2x3 v1 | ‏6.9 / ‏7,7,6 | ‏6.6 / 0.6 | ‏6.9 / 6.9 / 6.9 / **7.6** | 51 / 7 | ‏(47%, 85%) / 75% / 39% |
| **2x3 v2** | ‏11.6 / ‏12,12,11 | ‏11.3 / 0.7 | ‏11.4 / 11.9 / 11.9 / 12.0 | 48 / 9 | ‏(45%, 86%) / 79% / 40% |
| 2x3 v3 | ‏8.9 / ‏8,9,11 (קריר) | ‏8.8 / 0.6 | ‏8.9 / 8.9 / 8.9 / 9.2 | 45 / 8 | ‏(43%, 85%) / 78% / 27% |

- **כיוון:** ב־3x2 כולם נכנסים מימין למטה ונעים למעלה־שמאלה ✔. ב־2x3 כולם עולים ישר מהתחתית ✔.
- **בלי להבה ובלי עשן:** ✔ בכולם.
- **ספירה:** 45–68 רכיבים, כלומר מעט מעל 30–40. חלק מהרכיבים הם שברי שובל או בוקה. עבור overlay זה מקובל.
- **מגוון:** נקודות חדות, בוקה רכה ושובלים מעוקלים בכולם.
- **תיקון בקוד:**
  - Levels, ‏input black: ‏**6** ל־3x2 v2 ו־**14** ל־2x3 v2, כדי שהרקע יהיה 0 ב־screen.
  - חיתוך 16:9 של 3x2 v2: ‏`y0 = 160`, כדי לשמור את מקור הניצוצות בפינה.
  - חיתוך 9:16 של 2x3 v2: ‏`x0 = 80`.

### פחם: הגדרות המרה משותפות (נבדק בפועל)

- **אלפא:** `alpha = clamp((225 − L) / (225 − 60), 0, 1)`. ‏L ≥ 225 שקוף, ‏L ≤ 60 אטום. הרקע הוא 253–254, ולכן אין רעש שנשאר אחרי הסף.
- **רכיבים זעירים:** רכיבים מתחת ל־20px הם האבק בשולי הקו. הם חלק מהמראה, ולא מוחקים אותם.
- **פיצול לצורות:** dilation של 12px על `alpha > 0.15`, ‏connected components, ומשאירים קבוצות מעל 2000px. קבוצה שה־bbox שלה מוכל בקבוצה אחרת מתמזגת לתוכה (העיגול הפנימי של הצלחת).
- **הקבצים ב־`_tests/`:**
  - `<name>_alpha.png`, `_cream-on-charcoal`, `_charcoal-on-cream` בגודל מלא.
  - GR01: ‏16/32/160px.
  - GR03: ‏`icon1..8_48px`.
  - GR02: ‏`shape1..3` בגובה 600px.
  - GR04: ‏`shape1..5` ברוחב 800px.
- **רוחב קו חציוני (distance transform):** בכל הקבצים 2–4.5px, ‏p90 ‏6–11px.

**GR01 (אין בחירה):**
- **תוכן:** תואם את הבריף: שתי רגליים חיצוניות, רגל מרכזית שנעצרת ב־≈66% מהגובה, שרשרת ונקודה אחת, והרגליים מצטלבות למעלה.
- **הבעיה:** הבריף שם גם את הרגל המרכזית וגם את השרשרת "במרכז". המודל צייר אותן צמודות זו לזו: הרגל ב־x≈605–622 והשרשרת ב־x≈636–647, ברווח של ≈20px.
- **העובי:** הרגליים בעובי 14–20px, השרשרת 5–6px והנקודה ≈25px, בפריים של 1254px. ב־32px כל זה הופך ל־0.4–0.6px.
- **מה רואים בפועל ב־32px:** "A" אפור דהוי. הרגל והשרשרת הן פס אחד, והנקודה לא נראית. ב־160px זה עובד היטב ונראה כמו פחם אמיתי.
- **bbox של v2:** ‏x267–982, ‏y197–1067 (קבוצה אחת).

**GR02 v1 (נבחר). צורות ב־bbox, בפיקסלים של המקור:**
- עיגול: ‏x48–550, ‏y244–779 ‏(502×535). השוליים משמאל רק 48px, ועדיין לא חתוך.
- משולש: ‏x668–1085, ‏y230–793 ‏(417×563).
- קו: ‏x1336–1369, ‏y221–794 ‏(33×573).
- אין נגיעות. 148 רכיבים, מהם 140 גרגרי אבק.
- ב־600px מוצג נראה כמו פחם אמיתי, משני צדי הניגוד (קרם על פחם ופחם על קרם).

**GR03 (גיבוי v3). bbox לפי הסדר: להבה, דג, סכין, כוס / עלה, צלחת, שולחן, שרשרת:**
- שורה עליונה: ‏(99,163,302,435) ‏(403,226,726,400) ‏(803,277,1145,358) ‏(1272,170,1420,437)
- שורה תחתונה: ‏(85,617,305,911) ‏(418,624,691,894) ‏(780,684,1164,840) ‏(1310,599,1389,917)
- שמונה בדיוק, ברשת 4×2, בסדר הנכון ולא נוגעים.
- **גודל לא אחיד:** הסכין 342×81 והשרשרת 79×318. בהתאמה לריבוע של 48px עובי הקו בסכין נהיה חצי מזה של הלהבה.
- **ב־48px:** הכול מזוהה, אבל הסכין והשולחן זעירים. בכל הגרסאות הצלחות "מרחפות" מעל השולחן.
- **המראה:** קו מתאר וקטורי עם מברשת מרקם, כלומר בדיוק "digital brush / clip art" שהבריף פוסל.

**GR04 v2 (נבחר). bbox מלמעלה למטה:**
1. ‏x141–1395, ‏y124–143: קו ישר, 81.6% מהרוחב.
2. ‏x141–1392, ‏y302–347: גל.
3. ‏x140–1374, ‏y493–549: דעיכה.
4. ‏x128–1412, ‏y681–772: משיכת צד, ‏8.9% מהגובה (היעד 6%; מקובל).
5. ‏x444–1085, ‏y899–940: קו כפול, 41.7%. **שני הקווים נשארים קבוצה אחת** במכוון (רווח של ≈15px). אם רוצים אותם בנפרד: dilation של 4px.

---

## 3. פרומפטים לתיקון (אנגלית, להדבקה ב־ChatGPT)

### G01b_ember_3x2: חובה. עריכה, עם `G01b_ember_2x3_v1.png` מצורף
```
The attached image is the approved portrait frame. Create the landscape version of exactly this shot: the same single charcoal ember — same shape, same pale ash crust on its top, same irregular glowing cracks, same glow mainly on its underside — resting on the same fine, soft, powdery ash. The ember is about 8% of the frame width and its centre sits exactly at the horizontal and vertical centre of the frame. To the left and right extend only calm, out-of-focus, deep warm-charcoal darkness; the ash bed is fine and smooth like flour and sand, never a regular pattern of scales, tiles, lace or knitting. No flakes, stones or debris anywhere. No flames, no sparks, no smoke, no other glowing embers.

Camera: 100mm macro lens, looking down at a slight angle, very shallow depth of field — the ember pin-sharp, the ash dissolving into soft blur within a few millimetres.

Style: photographic realism, never illustration or 3D render. The ember is the only light source. Muted colour: the darkness is a deep, almost neutral warm charcoal (close to #121110), darker than the attached frame and never brown or reddish mud; only the ember keeps its orange. Clean image with no film grain and no noise.

No text, letters, logos, watermarks or signatures. Landscape 3:2 aspect ratio.
```

### GR01_emblem: חובה. החלפה מלאה (שיחה חדשה, עם הרפרנסים של החצובה)
```
A bold, minimal hand-drawn emblem that must stay readable as a 32-pixel favicon, centred in the frame with wide empty margins: an iron cooking tripod seen straight from the front. Two thick outer legs meet at the top to make a tall, narrow triangle and cross slightly above the meeting point, like tied poles. A third, shorter leg starts at the same top point and leans slightly to the LEFT of centre, stopping two thirds of the way down. A single chain hangs from the top point EXACTLY on the vertical centre line, clearly separated from the third leg by an open gap at least three stroke-widths wide, and ends in one large solid round dot (an ember), its diameter about three times the stroke width, a little above where the outer legs end. Every stroke is thick: about 5% of the emblem's height. Only these five strokes and one dot; no ground line, no fire, no food, no details. The emblem takes about 60% of the frame height.

Medium: real natural willow charcoal on smooth paper, pressed hard — dense black strokes with slightly grainy, dusty edges and a few small breaks; clearly drawn by a human hand, confident and quick. Pure black charcoal only, on a perfectly clean, pure white (#FFFFFF) background with no paper texture, no shading, no shadows, no smudges away from the strokes, no border, no frame.

Not a vector logo, not a digital brush, not clip art, no gradients, no colour. No text, letters, numbers, signatures or watermarks. Square 1:1 aspect ratio.
```

### GR03_icons: חובה. החלפה מלאה (שיחה חדשה, עם 527903)
```
A sheet of eight small hand-drawn sketches arranged in a regular grid of four columns and two rows, with wide equal empty space between them; none of them touch. Each sketch is made of only three to six quick, loose charcoal strokes — open lines that do not close neatly, overlap a little at the ends and vary in pressure — never a clean closed outline. All eight fill the same square area (about 18% of the frame height each way) and use the same thick stroke, about 1/15 of the sketch's height, so they stay readable at 48 pixels. Top row, left to right: a single flame; a fish seen from the side with one dot for the eye; a chef's knife lying slightly diagonally (so it fills its square); a wine glass. Bottom row, left to right: an oak leaf with one acorn; a round plate seen from above (two concentric circles); a long table seen from the side with five small plates resting directly on its top; three links of a chain hanging vertically. No rivets, scales, gills or other small details.

Medium: real natural willow charcoal on smooth paper — grainy strokes with soft dusty edges and small breaks where the charcoal skips; clearly drawn by a human hand, confident and quick, not neat. Pure black charcoal only, on a perfectly clean, pure white (#FFFFFF) background with no paper texture, no shading, no shadows, no smudges away from the strokes, no border, no frame.

Not icons from an icon set, not a vector logo, not a digital brush, not clip art, no gradients, no colour. No text, letters, numbers, signatures or watermarks. Landscape 3:2 aspect ratio.
```
**הערה ל־GR01:** אם גם הסבב הבא לא יחזיק ב־16–32px, כדאי לצייר ידנית favicon מפושט (משולש ונקודה) מתוך אותה מסכה, ולהשאיר את הסמל המלא לגדלים של 48px ומעלה.

## מה לא אומת
- רוחב הגחלת ומרכז הגוף נמדדו בעין (±5px). סף אוטומטי מערבב את הגחלת עם האפר המואר.
- איך הגחלת נראית בתוך העדשה העגולה בגודל האמיתי, והאם ה־LUT האחיד מעלים את הגוון האדמדם של הסביבה. שניהם דורשים בדיקה בדפדפן.
- קריאות טקסט על האפר נבדקה עם DejaVu Sans באנגלית ולא עם Noto Sans Hebrew. יחסי הניגוד לא תלויים בפונט.
- הבדיקה של 48px / 32px היא resample של Pillow (Lanczos). הדפדפן מקטין קצת אחרת.

## החלטות סופיות ושילוב (אחרי הפקה חוזרת ב־API)

שלושת הנכסים שנפסלו הופקו מחדש ב־OpenAI Images API ‏(`gpt-image-2`), 12 תמונות בסך הכול. המקור נשמר ב־`media-src/gen3/` (מחוץ ל־git).

| נכס | קובץ שנבחר | הערה |
|---|---|---|
| גחלת 3x2 | `G01c_ember_3x2_v2` | רקע פחם ניטרלי, גחלת אטומה, מרכז גוף (769, 552) |
| גחלת 2x3 | `G01c_ember_2x3_v1` | הופקה כעריכה של ה־3x2, אותה גחלת, מרכז גוף (512, 740) |
| סמל | `GR01b_emblem_1x1_v1` | קווים עבים, קריא ב־32px. משמש גם כ־favicon |
| אייקונים | `GR03b_icons_3x2_v1` | קווים פתוחים ורופפים במקום קווי מתאר סגורים |
| אפר | `G04_ash_3x2_v1`, ‏`G04_ash_2x3_v1` | דורש הכהיה בקוד לפני טקסט (ראו למעלה) |
| ניצוצות | `G05_sparks_3x2_v2`, ‏`G05_sparks_2x3_v2` | |
| מסגרות | `GR02_frames_3x2_v1` | |
| משיכות | `GR04_strokes_3x2_v2` | |

- צילומים: הומרו ל־`site/public/img/` בשמות `G01-*`, ‏`G04-*`, ‏`G05-*`.
- פחם: הומר למסכות שקופות ב־`site/public/gfx/` עם `site/scripts/charcoal-to-alpha.py` (21 צורות נפרדות).
- הגחלת נבדקה בתוך העדשה בדפדפן, ב־1440×900 וב־390×844.
