# המשך הפקת נכסי האתר של אלירן סמראי

יעד המסירה הוא 30 קובצי PNG. יש כבר 18 קובצי צילום מאומתים בתיקיית Google Drive `אלירן השף / AI-generated-2`. נותר להפיק ולהעלות 12 קובצי פחם. קישור לתיקיית המסירה נמסר בהודעת ההמשך.

## מה כבר הועלה

| נכס | שמות הקבצים |
| --- | --- |
| גחלת לרוחב | `G01b_ember_3x2_v1.png`, `G01b_ember_3x2_v2.png`, `G01b_ember_3x2_v3.png` |
| גחלת לאורך | `G01b_ember_2x3_v1.png`, `G01b_ember_2x3_v2.png`, `G01b_ember_2x3_v3.png` |
| אפר לרוחב | `G04_ash_3x2_v1.png`, `G04_ash_3x2_v2.png`, `G04_ash_3x2_v3.png` |
| אפר לאורך | `G04_ash_2x3_v1.png`, `G04_ash_2x3_v2.png`, `G04_ash_2x3_v3.png` |
| ניצוצות לרוחב | `G05_sparks_3x2_v1.png`, `G05_sparks_3x2_v2.png`, `G05_sparks_3x2_v3.png` |
| ניצוצות לאורך | `G05_sparks_2x3_v1.png`, `G05_sparks_2x3_v2.png`, `G05_sparks_2x3_v3.png` |

קובצי הצילום הועלו כפי שיצאו מהמחולל. רשימת הדרייב, מידות הקבצים המקומיים, סוגי הקבצים וגודל הקבצים בבתים נבדקו. אין צורך להפיק אותם שוב.

## מה נותר להפיק

לכל שורה דרושות שלוש וריאציות. הוסף לשם הבסיס את `_v1.png`, `_v2.png` ו־`_v3.png`.

| שם בסיס | מידות בפיקסלים | מקור הפרומפט והרפרנסים | סיבת הפסילה |
| --- | --- | --- | --- |
| `GR01_emblem_1x1` | 1024×1024 | [GR01_emblem](https://github.com/lions-admin/elirantru/tree/b4199fd66d37848949aba6c265b9c1012d2957df/image-production/round-3-graphics/GR01_emblem), שני רפרנסים | המחולל המובנה החזיר 1254×1254. הרקע גם לא היה `#FFFFFF` אחיד. |
| `GR02_frames_3x2` | 1536×1024 | [GR02_frames](https://github.com/lions-admin/elirantru/tree/b4199fd66d37848949aba6c265b9c1012d2957df/image-production/round-3-graphics/GR02_frames), ללא רפרנסים | הרקע לא היה `#FFFFFF` אחיד. |
| `GR03_icons_3x2` | 1536×1024 | [GR03_icons](https://github.com/lions-admin/elirantru/tree/b4199fd66d37848949aba6c265b9c1012d2957df/image-production/round-3-graphics/GR03_icons), רפרנס אחד | הרקע לא היה `#FFFFFF` אחיד. |
| `GR04_strokes_3x2` | 1536×1024 | [GR04_strokes](https://github.com/lions-admin/elirantru/tree/b4199fd66d37848949aba6c265b9c1012d2957df/image-production/round-3-graphics/GR04_strokes), ללא רפרנסים | הרקע לא היה `#FFFFFF` אחיד. |

בדגימות מתוך האזורים הריקים הערך השכיח היה `#FEFEFE`, גם אחרי ניסיונות תיקון ל־`#FFFFFF`. אף אחד מקובצי הפחם שנפסלו לא הועלה.

## המשך העבודה עם OpenAI Image API

1. השתמש ב־`OPENAI_API_KEY` שמוגדר בסביבה של הסשן שלך. שמור את המפתח מחוץ לריפו ולהודעות.
2. פתח את `PROMPT.md` בכל תיקייה והעבר את בלוק הפרומפט באנגלית כלשונו. עבור `GR01` ו־`GR03` צרף את כל הרפרנסים שב־`refs/`. הגדר את מידות הפלט במפורש, פורמט PNG ואיכות גבוהה אם נתמכת.
3. בדוק כל תמונה. הרקע צריך להיות `#FFFFFF` אחיד באזורים הריקים. הקווים צריכים להיראות כמו פחם טבעי, ללא צבע, הצללה או מרקם נייר. ודא שהצורות הנפרדות אינן נוגעות ושמספר הצורות וסידורן תואמים לפרומפט. אם פרט אחד שגוי, נסה תיקון באותה שיחה בנוסח `Remove the [X]. Keep everything else identical.`
4. שמור את קובץ ה־PNG כפי שהמחולל החזיר אותו, ללא שינוי גודל, הלבנה, גריין, פילטר או עריכה ידנית.
5. העלה רק את 12 הקבצים שעברו בדיקה לתיקיית המסירה הקיימת. אמת שבדרייב יש 30 שמות צפויים ללא כפילויות. דווח אילו קבצים הועלו וציין את הסיבה עבור כל קובץ שנשאר חסר.

המשימות `X04`, `X05`, `X06`, `X07` ו־`G06` בוטלו. [המפרט המקורי](https://github.com/lions-admin/elirantru/blob/b4199fd66d37848949aba6c265b9c1012d2957df/image-production/CHATGPT-TASK.md).
