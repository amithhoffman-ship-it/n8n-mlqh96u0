# סוכן מעקב משלוחים (Google Apps Script)

סוכן שרץ פעם ביום בתוך חשבון ה-Google שלך: סורק את ה-Gmail לאיתור מיילים
עם עדכוני משלוח, מחלץ מהם את פרטי המשלוח (חברת שילוח + מספר מעקב) בעזרת
Claude, בודק את הסטטוס העדכני מול TrackingMore, שומר את כל המשלוחים
ב-Google Sheet ייעודי עד שהם נמסרים, ושולח מייל סיכום יומי בעברית.

## מבנה הקוד

| קובץ | תפקיד |
|---|---|
| `appsscript.json` | מניפסט הפרויקט (timezone, הרשאות/scopes) |
| `Config.gs` | קונפיגורציה משותפת וגישה ל-Script Properties |
| `Gmail.gs` | חיפוש מיילים רלוונטיים ושליחת מייל הסיכום |
| `Extract.gs` | חילוץ מובנה של פרטי משלוח מכל מייל, דרך Claude API |
| `Tracking.gs` | לקוח ל-TrackingMore API (זיהוי מוביל, רישום, שליפת סטטוס) |
| `State.gs` | ניהול ה-Google Sheet שמשמש כמסד הנתונים של המשלוחים |
| `Notify.gs` | בניית תוכן ה-HTML של מייל הסיכום היומי |
| `Code.gs` | `dailyShipmentCheck()` — פונקציית האורקסטרציה הראשית |
| `Setup.gs` | `checkSetup()` ו-`setupDailyTrigger()` — הרצה חד-פעמית |

## הקמה

### 1. התקנת clasp וחיבור לחשבון גוגל
```bash
npm install -g @google/clasp
clasp login
```
ולוודא ש-"Google Apps Script API" מופעל בהגדרות החשבון:
https://script.google.com/home/usersettings

### 2. יצירת פרויקט Apps Script וחיבורו לתיקייה הזו
מתוך תיקיית `apps-script/`:
```bash
clasp create --type standalone --title "סוכן מעקב משלוחים" --rootDir .
```
זה ייצור `.clasp.json` מקומי (לא נשמר בגיט — יש דוגמה ב-`.clasp.json.example`)
עם ה-`scriptId` של הפרויקט החדש. **שים לב:** הפקודה גם יוצרת קובץ
`appsscript.json` חדש — מומלץ למחוק אותו ולוודא שנשאר הקובץ הקיים בריפו
(עם ה-scopes המוגדרים), ואז להריץ `clasp push` שוב.

### 3. דחיפת הקוד לפרויקט
```bash
clasp push
```

### 4. הגדרת מפתחות API
בעורך הפרויקט (`clasp open`), לך ל-**Project Settings → Script Properties**
והוסף:

| מפתח | ערך |
|---|---|
| `ANTHROPIC_API_KEY` | מפתח API מ-console.anthropic.com |
| `TRACKINGMORE_API_KEY` | מפתח API מחשבון TrackingMore שלך (יש tier חינמי) |

### 5. בדיקת ההגדרה
בעורך הפרויקט, בחר את הפונקציה `checkSetup` מהתפריט הנפתח למעלה ולחץ **Run**.
בהרצה הראשונה תתבקש לאשר הרשאות (Gmail, Sheets, גישה חיצונית) — זה תקין
ונדרש פעם אחת. בדוק ב-**View → Logs** שאין שגיאות, ושנוצר קישור לגיליון
המשלוחים.

### 6. הרצת בדיקה ידנית
הרץ את `dailyShipmentCheck` פעם אחת ידנית מהעורך, ובדוק:
- שה-Log מציג כמה מיילים נסרקו וכמה משלוחים חדשים התגלו.
- שהגיליון (`מעקב משלוחים - Shipment Tracker`, שנוצר אוטומטית) מתעדכן.
- שהתקבל מייל סיכום בתיבה שהוגדרה ב-`CONFIG.notifyEmail` (בקובץ `Config.gs`).

### 7. התקנת הריצה היומית
לאחר שהכל עובד, הרץ פעם אחת את `setupDailyTrigger`. זה מתקין טריגר
מבוסס-זמן שמריץ את `dailyShipmentCheck` פעם ביום סביב 08:00 לפי שעון
ישראל. ניתן לוודא זאת ב-⏰ **Triggers** בתפריט הצד של עורך הפרויקט.

## עדכון הקוד בהמשך
כל שינוי בקבצי ה-`.gs`/`appsscript.json` בריפו הזה צריך להידחף מחדש כדי
להיכנס לתוקף:
```bash
cd apps-script
clasp push
```

## פרטים טכניים
- **מקור המידע לסטטוס:** TrackingMore v4 API. פרטי החיבור מבוססים על מבנה
  ה-API הידוע (`/v4/trackings/create`, `/v4/trackings/get`,
  `/v4/couriers/detect`) — מומלץ לבדוק פעם אחת בלוגים (`Tracking.gs` מדפיס
  תגובות גולמיות במקרה של שגיאה) שהשדות תואמים לחשבון שלך, ולעדכן את
  `parseTrackingResult_()` אם צריך.
- **זיהוי חברת שילוח:** אם Claude מחלץ שם חברה שלא ניתן להמיר אוטומטית
  לקוד מוביל של TrackingMore, השורה בגיליון תסומן "לא זוהה מוביל
  אוטומטית" — אפשר לערוך את עמודת `courierCode` ידנית בגיליון.
- **מניעת כפילויות:** מיילים שכבר עובדו נשמרים בגיליון `ProcessedEmails`
  (לא נשלחים שוב ל-Claude), ומשלוחים מזוהים ייחודית לפי `trackingNumber`.
