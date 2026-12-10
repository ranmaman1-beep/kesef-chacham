/* מנוע הסוכנים: פונקציות טהורות בלי DOM, נבדקות ב-node (test.js). כל הסכומים באגורות (מספר שלם). */
(function (root) {
  'use strict';

  // ---------- כסף ותאריכים ----------
  function toAg(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? Math.round(v * 100) : null;
    var s = String(v).replace(/[₪\s‎‏]|NIS|ש"ח|ש״ח/g, '');
    var neg = /^\(.*\)$/.test(s) || /-$/.test(s) || /^-/.test(s);
    s = s.replace(/[()\-]/g, '').replace(/,/g, '');
    if (!/^\d*\.?\d+$/.test(s)) return null;
    var n = Math.round(parseFloat(s) * 100);
    return neg ? -n : n;
  }
  function fmt(ag, opts) {
    var n = (ag || 0) / 100, abs = Math.abs(n);
    var d = opts && (opts.cents || (opts.exact && abs % 1)) ? 2 : 0; // שקלים שלמים בטקסט; אגורות רק בשורות תנועה
    var s = (d ? abs : Math.round(abs)).toLocaleString('he-IL', { minimumFractionDigits: d, maximumFractionDigits: d });
    return '⁦' + (n < 0 ? '-' : '') + '₪' + s + '⁩'; // בידוד LTR: ₪ ומינוס במקום גם בתוך משפט עברי
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function monthOf(dateStr) { return dateStr.slice(0, 7); }
  function addMonths(month, k) {
    var y = +month.slice(0, 4), m = +month.slice(5, 7) - 1 + k;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + pad(m + 1);
  }
  function daysInMonth(month) { return new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate(); }
  var HEB_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  function monthName(month) { return HEB_MONTHS[+month.slice(5, 7) - 1] + ' ' + month.slice(0, 4); }

  function validYmd(y, mm, dd) { // דוחה תאריכים שלא קיימים (31/02, חודש 13)
    if (mm < 1 || mm > 12 || dd < 1 || dd > daysInMonth(y + '-' + pad(mm))) return null;
    return y + '-' + pad(mm) + '-' + pad(dd);
  }
  function parseDate(v) {
    if (v == null || v === '') return null;
    if (v instanceof Date && !isNaN(v)) return ymd(v);
    if (typeof v === 'number') { // מספר סידורי של אקסל
      if (v < 20000 || v > 80000) return null;
      var d = new Date(Math.round((v - 25569) * 86400000));
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    }
    var s = String(v).trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return validYmd(+m[1], +m[2], +m[3]);
    if ((m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/))) {
      var y = +m[3]; if (y < 100) y += 2000;
      var dd = +m[1], mm = +m[2];
      return validYmd(y, mm, dd);
    }
    return null;
  }

  // ---------- קטגוריות ברירת מחדל (מהאקסל + הרחבות) ----------
  var DEFAULT_CATEGORIES = [
    // קבועות
    ['rent', 'שכר דירה / משכנתא', 'fixed', 'home'], ['arnona', 'ארנונה', 'fixed', 'landmark'], ['electric', 'חשמל', 'fixed', 'zap'],
    ['water', 'מים וביוב', 'fixed', 'droplet'], ['gas', 'גז', 'fixed', 'flame'], ['vaad', 'ועד בית', 'fixed', 'building'],
    ['phone', 'טלפון ואינטרנט', 'fixed', 'phone'], ['subs', 'מינויים וסטרימינג', 'fixed', 'tv'],
    ['insurance', 'ביטוחים', 'fixed', 'shield'], ['health_fund', 'קופת חולים', 'fixed', 'stethoscope'],
    ['gym', 'מכון כושר', 'fixed', 'dumbbell'], ['study', 'לימודים', 'fixed', 'cap'],
    // משתנות
    ['grocery', 'סופר ומכולת', 'variable', 'cart'], ['eatout', 'אוכל בחוץ ומשלוחים', 'variable', 'utensils'],
    ['fun', 'יציאות ובילויים', 'variable', 'sparkles'], ['fuel', 'דלק', 'variable', 'fuel'],
    ['transport', 'תחבורה ציבורית ומוניות', 'variable', 'bus'], ['parking', 'חניה', 'variable', 'parking'],
    ['car', 'רכב: טיפולים ורישוי', 'variable', 'wrench'], ['home', 'מוצרים לבית', 'variable', 'sofa'],
    ['clothes', 'ביגוד והנעלה', 'variable', 'shirt'], ['pharm', 'פארם וטיפוח', 'variable', 'brush'],
    ['health', 'בריאות ותרופות', 'variable', 'pill'], ['gifts', 'מתנות ואירועים', 'variable', 'gift'],
    ['online', 'קניות אונליין', 'variable', 'package'], ['pets', 'חיות מחמד', 'variable', 'paw'],
    ['cash', 'משיכת מזומן', 'variable', 'banknote'], ['fees', 'עמלות וריביות', 'variable', 'percent'],
    ['fines', 'דוחות וקנסות', 'variable', 'siren'], ['misc', 'שונות / לא צפוי', 'variable', 'help']
  ];

  // מילות מפתח: ההתאמה הארוכה ביותר מנצחת ("סופר פארם" לפני "סופר", "רמי לוי תקשורת" לפני "רמי לוי")
  var KEYWORDS = {
    grocery: ['שופרסל', 'shufersal', 'רמי לוי', 'rami levy', 'ויקטורי', 'victory', 'יוחננוף', 'אושר עד', 'osher ad', 'יינות ביתן', 'מגה בעיר', 'טיב טעם', 'חצי חינם', 'קרפור', 'carrefour', 'am:pm', 'ampm', 'סופר', 'מכולת', 'יש חסד', 'פרש מרקט', 'קשת טעמים', 'נתיב החסד', 'מחסני השוק', 'ירקן', 'קצביה', 'מאפיית', 'מאפייה', 'סופרמרקט', 'זול ובגדול', 'סטופ מרקט', 'good market', 'גוד מרקט', 'מעדניית', 'פירות וירקות', 'שוק '],
    eatout: ['תן ביס', '10bis', 'tenbis', 'סיבוס', 'cibus', 'פלוקסי', 'מקדונלד', 'mcdonald', 'בורגר', 'burger', 'פיצה', 'pizza', 'דומינו', 'domino', 'קפה', 'cafe', 'coffee', 'ארומה', 'aroma', 'קופיקס', 'cofix', 'גרג', 'לנדוור', 'מסעדת', 'מסעדה', 'restaurant', 'שווארמה', 'פלאפל', 'סושי', 'sushi', 'ג\'פניקה', 'japanika', 'kfc', 'מוזס', 'אגאדיר', 'בנדיקט', 'רולדין', 'גלידה', 'גלידריה', 'בר ', 'פאב', 'pub', 'בייקרי', 'bakery', 'חומוס', 'שניצל', 'מזנון', 'starbucks', 'wolt drive'],
    fuel: ['פז ', 'paz', 'דלק ', 'delek', 'סונול', 'sonol', 'דור אלון', 'dor alon', 'אלון', 'ten ', 'טן ', 'yellow', 'יילו', 'תחנת דלק', 'סד"ש', 'מנטה'],
    electric: ['חברת החשמל', 'חשמל לישראל', 'חח"י', 'iec', 'electric', 'סלקום אנרגיה', 'פזגז חשמל', 'אמישראגז חשמל'],
    water: ['מים וביוב', 'תאגיד מים', 'מי אביבים', 'הגיחון', 'מי שבע', 'מי רעננה', 'מי כרמל', 'מי נתניה', 'מי עדן', 'מיתב', 'פלגי מוצקין', 'מי ', 'water'],
    gas: ['אמישראגז', 'פזגז', 'סופרגז', 'supergas', 'דורגז', 'גז '],
    arnona: ['ארנונה', 'עיריית', 'עירית', 'מועצה מקומית', 'מועצה אזורית', 'municipality'],
    rent: ['שכר דירה', 'שכ"ד', 'שכד', 'rent', 'משכנתא', 'משכנתה'],
    vaad: ['ועד בית', 'vaad'],
    phone: ['פרטנר', 'partner', 'סלקום', 'cellcom', 'פלאפון', 'pelephone', 'הוט', 'hot ', 'hotmobile', 'גולן טלקום', 'golan', 'בזק', 'bezeq', 'רמי לוי תקשורת', 'we4g', 'וויקום', 'xfone', 'אקספון', '012', '019', 'yes', 'סטינג', 'sting', 'אינטרנט'],
    subs: ['netflix', 'נטפליקס', 'spotify', 'ספוטיפיי', 'apple.com', 'itunes', 'icloud', 'google', 'youtube', 'disney', 'prime video', 'openai', 'chatgpt', 'anthropic', 'claude.ai', 'canva', 'adobe', 'microsoft', 'dropbox', 'patreon', 'playstation', 'xbox', 'steam'],
    insurance: ['ביטוח', 'הראל', 'מגדל', 'כלל ', 'הפניקס', 'מנורה', 'איילון', 'aig', 'ליברה', 'libra', 'wesure', '9 מיליון', 'שירביט', 'הכשרה'],
    health_fund: ['מכבי', 'maccabi', 'כללית', 'clalit', 'מאוחדת', 'meuhedet', 'לאומית שירותי'],
    gym: ['הולמס', 'holmes', 'גו אקטיב', 'go active', 'מכון כושר', 'gym', 'פילאטיס', 'pilates', 'יוגה', 'yoga', 'קרוספיט', 'crossfit', 'סטודיו'],
    study: ['אוניברסיט', 'university', 'מכללה', 'מכללת', 'college', 'האוניברסיטה הפתוחה', 'שכר לימוד', 'אגודת הסטודנטים', 'udemy', 'coursera', 'סמינר', 'הטכניון', 'technion', 'קורס', 'לימודים', 'פסיכומטרי'],
    transport: ['רב קו', 'רב-קו', 'ravkav', 'rav kav', 'מוביט', 'moovit', 'רכבת ישראל', 'israel railways', 'אגד', 'egged', 'דן ', 'מטרופולין', 'אפיקים', 'gett', 'גט ', 'יאנגו', 'yango', 'uber', 'מונית', 'taxi', 'בירד', 'bird', 'lime'],
    parking: ['פנגו', 'pango', 'סלופארק', 'cellopark', 'אחוזות החוף', 'חניון', 'parking', 'חניה', 'easypark', 'איזי פארק'],
    car: ['מוסך', 'צמיג', 'טסט', 'רישוי', 'משרד התחבורה', 'שלמה סיקסט', 'קרסו', 'שטיפת רכב', 'כביש 6', 'כביש6', 'דרך ארץ', 'מנהרות הכרמל', 'נתיב מהיר', 'ליסינג'],
    home: ['איקאה', 'ikea', 'אייס', 'ace', 'הום סנטר', 'home center', 'מקס סטוק', 'max stock', 'טמבור', 'כלי בית', 'ניקיון', 'פוקס הום', 'fox home', 'עמנואל', 'נעמן', 'גוד פארם הום', 'דליה', 'טוטאל', 'אלקטרה', 'מחסני חשמל', 'ksp', 'באג', 'bug'],
    clothes: ['זארה', 'zara', 'h&m', 'קסטרו', 'castro', 'פוקס', 'fox', 'טרמינל איקס', 'terminal x', 'שיין', 'shein', 'אדידס', 'adidas', 'נייקי', 'nike', 'גולף', 'golf', 'רנואר', 'renuar', 'אמריקן איגל', 'american eagle', 'נעלי', 'הודיס', 'hoodies', 'טוונטי פור סבן', '24/7', 'מנגו', 'mango', 'פול אנד בר', 'pull&bear', 'ברשקה', 'bershka', 'טרקלין', 'סקצ\'רס', 'אופטיקה', 'גלי'],
    pharm: ['סופר פארם', 'super-pharm', 'superpharm', 'סופר-פארם', 'גוד פארם', 'good pharm', 'ניו פארם', 'new pharm', 'be ', 'מספרה', 'ספר ', 'קוסמטיק', 'ציפורניים', 'מניקור', 'לק ג\'ל', 'שיער', 'בושם', 'מק ', 'sephora', 'ספורה'],
    health: ['בית מרקחת', 'מרקחת', 'מרפאה', 'רופא', 'שיניים', 'dental', 'אופטיק', 'פיזיותרפ', 'פסיכולוג', 'בית חולים', 'מעבדה', 'רפואה'],
    gifts: ['מתנה', 'מתנות', 'gift', 'buyme', 'ביימי', 'תו הזהב', 'תו פלוס', 'פרחים', 'זר '],
    online: ['aliexpress', 'עליאקספרס', 'עלי אקספרס', 'amazon', 'אמזון', 'ebay', 'איביי', 'temu', 'טמו', 'iherb', 'asos', 'next.co'],
    fun: ['סינמה', 'cinema', 'יס פלאנט', 'yes planet', 'קולנוע', 'רב חן', 'הופעה', 'eventim', 'איוונטים', 'לאן', 'זאפה', 'כרטיסים', 'tickets', 'הבימה', 'הקאמרי', 'תיאטרון', 'מוזיאון', 'לונה פארק', 'באולינג', 'אסקייפ', 'escape', 'קיאקים', 'מלון', 'hotel', 'booking', 'airbnb', 'צימר', 'אל על', 'elal', 'ryanair', 'wizz'],
    pets: ['חיות', 'pet', 'וטרינר', 'אניפט', 'zoo', 'פט שופ', 'מזון לכלבים'],
    cash: ['משיכת מזומן', 'כספומט', 'atm', 'משיכה מבנקט', 'בנקט'],
    fees: ['עמלה', 'עמלת', 'דמי כרטיס', 'דמי ניהול', 'ריבית חובה', 'ריבית', 'דמי חבר כרטיס'],
    fines: ['דוח חניה', 'קנס', 'אגרה', 'הוצאה לפועל', 'רשות האכיפה']
  };
  // עסקים שיכולים להיות כמה דברים: הסוכן תמיד שואל (אלא אם ביקשתם לזכור)
  var AMBIGUOUS = {
    'וולט': ['eatout', 'grocery', 'home', 'pharm'], 'wolt': ['eatout', 'grocery', 'home', 'pharm'],
    'ביט': null, 'bit': null, 'פייבוקס': null, 'paybox': null, 'פפאיי': null, 'pepper pay': null,
    'העברה': null, 'העברת': null, 'paypal': ['online', 'subs', 'misc'], 'פייפאל': ['online', 'subs', 'misc'],
    'שפע שוק': ['grocery', 'eatout'], 'תן ביס שוק': ['grocery', 'eatout'], 'cibus market': ['grocery', 'eatout'],
    'מקס סטוק': ['home', 'gifts', 'pharm'], 'yango deli': ['grocery', 'eatout'], 'יאנגו דלי': ['grocery', 'eatout']
  };
  // בדוח בנק: חיובי כרטיסי אשראי שכבר נספרו בדוח האשראי
  var SETTLEMENT = ['ישראכרט', 'isracard', 'כאל', 'כרטיסי אשראי', 'cal ', 'מקס איט', 'max it', 'לאומי קארד', 'אמריקן אקספרס', 'american express', 'דיינרס', 'diners', 'ויזה', 'visa', 'מאסטרקארד', 'mastercard', 'חיוב כרטיס', 'כ.א.', 'כרטיס אשראי'];
  var INCOME_HINTS = ['משכורת', 'שכר', 'salary', 'ביטוח לאומי', 'קצבת', 'החזר מס', 'מענק', 'דמי אבטלה', 'פנסיה'];
  // ענפים שחברות האשראי מצרפות לדוח: רמז נוסף לסיווג
  var ISSUER_SECTORS = {
    'מזון וצריכה': 'grocery', 'סופרמרקט': 'grocery', 'מזון': 'grocery', 'מסעדות': 'eatout', 'מזון מהיר': 'eatout', 'בתי קפה': 'eatout',
    'דלק': 'fuel', 'תחנות דלק': 'fuel', 'אופנה': 'clothes', 'הלבשה': 'clothes', 'ביגוד': 'clothes', 'פארם': 'pharm',
    'קוסמטיקה': 'pharm', 'רפואה': 'health', 'בריאות': 'health', 'תקשורת': 'phone', 'ביטוח': 'insurance', 'פנאי': 'fun',
    'בידור': 'fun', 'תיירות': 'fun', 'תעופה': 'fun', 'ריהוט': 'home', 'בית וגן': 'home', 'חשמל ומחשבים': 'home',
    'מוסדות': 'arnona', 'עירייה': 'arnona', 'תחבורה': 'transport', 'רכב': 'car', 'חינוך': 'study', 'ספרים': 'study',
    'חיות': 'pets', 'מתנות': 'gifts', 'שירותי רכב': 'car'
  };

  function norm(s) {
    return (' ' + String(s || '').toLowerCase().replace(/[״"']/g, '"').replace(/[‎‏]/g, '').replace(/[\s\-_*|]+/g, ' ').trim() + ' ');
  }
  // מפתח עסק: בלי מספרי סניפים/אסמכתאות כדי ש"שופרסל דיל 123" ו"שופרסל דיל 456" יהיו אותו כלל
  function merchantKey(desc) {
    return norm(desc).replace(/\d{2,}/g, ' ').replace(/[^֐-׿a-z&.\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function longestMatch(text, list) {
    var best = null;
    // מילה חייבת להתחיל בתחילת מילה ("ספר" לא יתפוס את "אקספרס"); מילה שמסתיימת ברווח חייבת גם להיגמר במילה שלמה
    for (var i = 0; i < list.length; i++) {
      var k = norm(list[i]).trim(), end = /\s$/.test(list[i]) ? ' ' : '';
      if (k && [' ', ' ה', ' ב', ' ו', ' ל', ' מ'].some(function (p) { return text.indexOf(p + k + end) !== -1; }) && (!best || k.length > best.length)) best = k;
    }
    return best;
  }

  /* סוכן הסיווג. מחזיר {catId|null, confidence:'rule'|'keyword'|'sector'|'none', ask:bool, options:[catIds], reason}
     סדר: כלל שלמדתם > עסק דו-משמעי (שואל) > מילת מפתח > ענף מחברת האשראי > שואל */
  function classify(desc, rules, sectorHint) {
    var text = norm(desc), key = merchantKey(desc);
    rules = rules || {};
    if (rules[key] && rules[key].catId && !rules[key].alwaysAsk) return { catId: rules[key].catId, confidence: 'rule', ask: false, options: [], reason: 'למדתי מכם' };
    var amb = longestMatch(text, Object.keys(AMBIGUOUS));
    var bestCat = null, bestLen = 0;
    for (var cat in KEYWORDS) {
      var m = longestMatch(text, KEYWORDS[cat]);
      if (m && m.length > bestLen) { bestLen = m.length; bestCat = cat; }
    }
    if (amb && amb.length >= bestLen) {
      var opts = AMBIGUOUS[amb] || [];
      if (rules[key] && rules[key].catId) opts = [rules[key].catId].concat(opts.filter(function (o) { return o !== rules[key].catId; }));
      return { catId: null, confidence: 'none', ask: true, options: opts, reason: amb.trim() + ' יכול להיות כמה דברים' };
    }
    if (bestCat) return { catId: bestCat, confidence: 'keyword', ask: false, options: [], reason: 'זוהה לפי שם העסק' };
    if (sectorHint) {
      var sec = longestMatch(norm(sectorHint), Object.keys(ISSUER_SECTORS));
      if (sec) {
        var id = ISSUER_SECTORS[Object.keys(ISSUER_SECTORS).find(function (k) { return norm(k).trim() === sec; })];
        return { catId: id, confidence: 'sector', ask: true, options: [id], reason: 'לפי ענף "' + String(sectorHint).trim() + '" — כדאי לאשר' };
      }
    }
    return { catId: null, confidence: 'none', ask: true, options: [], reason: 'עסק חדש שלא הכרתי' };
  }

  // ---------- ייבוא דוחות ----------
  var HEADER_ALIASES = {
    date: ['תאריך עסקה', 'תאריך רכישה', 'תאריך ערך', 'תאריך', 'date', 'transaction date'],
    desc: ['פעולה', 'שם בית העסק', 'שם בית עסק', 'בית עסק', 'בית העסק', 'תיאור הפעולה', 'תיאור', 'תאור', 'פרטים', 'הפעולה', 'סוג פעולה', 'description', 'merchant', 'אסמכתא ותיאור'],
    charge: ['סכום חיוב', 'סכום החיוב', 'סכום לחיוב', 'חיוב בש"ח', 'סכום בש"ח', 'סכום', 'amount', 'charged amount'],
    deal: ['סכום עסקה', 'סכום העסקה', 'סכום מקורי', 'סכום קנייה', 'סכום רכישה'],
    debit: ['חובה', 'בחובה', 'debit'],
    credit: ['זכות', 'בזכות', 'credit'],
    extra: ['פירוט נוסף', 'הערות', 'סוג עסקה', 'פרטים נוספים', 'אופן תשלום', 'תשלומים'],
    sector: ['ענף', 'קטגוריה', 'category', 'תחום'],
    // תאריך החיוב זהה לכל השורות: משמש רק אם אין תאריך עסקה
    billDate: ['תאריך חיוב', 'מועד חיוב', 'חיוב לתאריך', 'חיוב בחשבון הבנק', 'billing date'],
    discount: ['סכום הנחה'],
    chargeCur: ['מטבע חיוב', 'מטבע החיוב'],
    card: ['שם כרטיס', 'מספר כרטיס', '4 ספרות אחרונות'],
    balance: ['יתרה', 'יתרה בש"ח', 'יתרה משוערכת', 'יתרת עו"ש', 'balance']
  };
  function headerField(cell) {
    var c = norm(cell).trim(); if (!c || c.length > 40) return null;
    var best = null, bl = 0;
    for (var f in HEADER_ALIASES) HEADER_ALIASES[f].forEach(function (a) {
      var n = norm(a).trim();
      if ((c === n || c.indexOf(n) === 0 || (n.length >= 4 && c.indexOf(n) !== -1)) && n.length > bl) { bl = n.length; best = f; }
    });
    return best;
  }
  // קוד מטבע מתוך תא: '$' / 'USD' / 'דולר' -> 'USD'. שקל או ריק -> null
  function curCode(v) {
    var t = String(v == null ? '' : v).toLowerCase();
    if (!t.trim() || /₪|ש"ח|ש״ח|שקל|ils|nis/.test(t)) return null;
    if (/\$|usd|דולר/.test(t)) return 'USD';
    if (/€|eur|יורו|אירו/.test(t)) return 'EUR';
    if (/£|gbp|ליש"ט|לירה|פאונד/.test(t)) return 'GBP';
    var m = t.trim().match(/^[a-z]{3}$/); return m ? m[0].toUpperCase() : null;
  }
  function rowMap(row) {
    var map = {}, score = 0, foreign = null;
    (row || []).forEach(function (cell, ci) {
      if (typeof cell !== 'string') return;
      var f = headerField(cell);
      if (f && map[f] == null) { map[f] = ci; score++; }
      if (f === 'charge' && map.charge === ci) foreign = curCode(cell.replace(/^.*?(?:חיוב|סכום)/, '')); // "סכום חיוב בדולר" = טבלה בדולר
    });
    if (map.date == null && map.billDate != null) map.date = map.billDate;
    var ok = map.date != null && map.desc != null && (map.charge != null || map.debit != null || map.deal != null);
    return ok ? { map: map, score: score + 2, foreign: foreign } : null;
  }
  /* מוצא את שורת הכותרת ומחזיר מיפוי עמודות. rows = מערך של מערכים.
     בדוח עם כמה טבלאות (פועלים: בארץ / חו"ל / דולר / יורו) כולן נקראות, כל אחת בעמודות שלה */
  function detectColumns(rows) {
    var cands = [];
    for (var r = 0; r < Math.min(rows.length, 200); r++) { var m = rowMap(rows[r]); if (m) { m.row = r; cands.push(m); } }
    if (!cands.length) return null;
    cands.forEach(function (c, i) {
      var end = i + 1 < cands.length ? cands[i + 1].row : rows.length; c.n = 0;
      for (var r = c.row + 1; r < end; r++) { var row = rows[r] || []; if (parseDate(row[c.map.date]) && String(row[c.map.desc] || '').trim()) c.n++; }
    });
    // מתחילים מהטבלה הראשונה שיש בה תנועות; הייבוא ממשיך דרך כל הטבלאות שאחריה וממפה כל אחת מחדש
    var best = cands.filter(function (c) { return c.n > 0; })[0] || cands.reduce(function (b, c) { return c.score > b.score ? c : b; });
    return { headerRow: best.row, map: best.map };
  }

  /* PDF -> שורות טבלה. pages = [[{x, y, w, str}]] (כמו ש-pdf.js נותן). מקבצים פריטים לשורות לפי גובה,
     מוצאים את שורת הכותרות ומשייכים כל פריט לעמודה הקרובה אליו. עמוד בלי כותרת משתמש בעמודות של הקודם */
  function pdfRows(pages) {
    var out = [], cols = null;
    pages.forEach(function (items) {
      var lines = [];
      items.filter(function (it) { return String(it.str).trim(); }).sort(function (a, b) { return b.y - a.y; }).forEach(function (it) {
        var l = lines[lines.length - 1];
        if (l && Math.abs(l.y - it.y) <= 3) l.items.push(it); else lines.push({ y: it.y, items: [it] });
      });
      var cells = function (l) { return l.items.map(function (it) { return String(it.str).trim(); }); };
      lines.forEach(function (l) {
        var hm = rowMap(cells(l));
        if (hm) cols = l.items.map(function (it) { return { c: it.x + (it.w || 0) / 2, t: String(it.str).trim() }; }).sort(function (a, b) { return b.c - a.c; });
        if (!cols) { out.push(cells(l)); return; }
        var row = cols.map(function () { return ''; });
        l.items.forEach(function (it) {
          var c = it.x + (it.w || 0) / 2, bi = -1, bd = 1e9;
          cols.forEach(function (k, i) { var d = Math.abs(k.c - c); if (d < bd) { bd = d; bi = i; } });
          if (bd > 90) return; // רעש בשוליים (מספרי עמוד, סימונים)
          row[bi] = row[bi] ? row[bi] + ' ' + String(it.str).trim() : String(it.str).trim();
        });
        out.push(hm ? cols.map(function (k) { return k.t; }) : row);
      });
    });
    return out;
  }

  /* חיובי כרטיס שכבר ירדו: כל חיוב של חברת אשראי בדוח העו"ש (settlement) מחפש קבוצת תנועות אשראי שסכומה שווה לו
     (עד שקל הפרש): קודם לפי כרטיס + תאריך חיוב, ואם אין תאריך חיוב, לפי כרטיס + חודש. התנועות מסומנות paidBy, והתחזית לא מורידה אותן שוב.
     מחזיר את מספר התנועות שסומנו */
  function matchSettlements(state, now) {
    now = now || Date.now();
    var all = state.tx.filter(function (t) { return !t.deleted; });
    var setts = all.filter(function (t) { return t.kind === 'settlement' && !t.matched; });
    if (!setts.length) return 0;
    var groups = {};
    all.forEach(function (t) {
      if (t.source !== 'credit' || t.paidBy || (t.kind !== 'expense' && t.kind !== 'refund')) return;
      var k = (t.account || '') + '|' + (t.billDate || 'm' + t.month);
      var g = groups[k] = groups[k] || { sum: 0, txs: [], bill: t.billDate || null };
      g.sum += t.amount; g.txs.push(t);
    });
    var marked = 0;
    setts.forEach(function (s) {
      var best = null;
      Object.keys(groups).forEach(function (k) {
        var g = groups[k]; if (g.used || Math.abs(g.sum - s.amount) > 100) return;
        // חיוב בבנק לא יכול להיות לפני הקנייה, ותאריך החיוב (אם ידוע) קרוב לתאריך בבנק
        if (g.bill && Math.abs(Date.parse(g.bill) - Date.parse(s.date)) > 10 * 864e5) return;
        if (g.txs.some(function (t) { return t.date > s.date; })) return;
        if (!best || Math.abs(g.sum - s.amount) < Math.abs(best.sum - s.amount)) best = g;
      });
      if (!best) return;
      best.used = true; s.matched = true; s.updatedAt = now;
      best.txs.forEach(function (t) { t.paidBy = s.id; t.paidOn = s.date; t.updatedAt = now; marked++; });
    });
    return marked;
  }
  /* חודש התקציב של חיוב כרטיס: היום שלפני החיוב, לפי מחזור של יום הדוח (10 עד 9).
     חיוב ב-10/12 -> 9/12 -> נובמבר. חיוב מיידי ב-12/11 -> 11/11 -> נובמבר. חיוב ב-2/12 -> 1/12 -> נובמבר */
  function billMonth(bd, reportDay) {
    if (!reportDay) return addMonths(monthOf(bd), -1);
    var d = new Date(Date.parse(bd) - 864e5), s = d.toISOString().slice(0, 10);
    return +s.slice(8, 10) < reportDay ? addMonths(monthOf(s), -1) : monthOf(s);
  }
  function topMonth(txs) { var c = {}; txs.forEach(function (t) { c[t.month] = (c[t.month] || 0) + 1; }); return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0]; }
  function hashStr(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  /* הופך שורות לתנועות. opts: {kind:'credit'|'bank', who, rules, existingKeys:Set, map, headerRow}
     מחזיר {txs, skipped, duplicates, settlements, incomes} */
  function rowsToTransactions(rows, opts) {
    // ישראכרט: "לחיוב ב-10.12" בראש הדוח = תאריך החיוב של הטבלה הראשית (שאין בה עמודת תאריך חיוב)
    var stmtBill = null;
    for (var sr = 0; sr < opts.headerRow && !stmtBill; sr++) (rows[sr] || []).forEach(function (cell) {
      var bm = String(cell).match(/לחיוב\s*ב-?\s*(\d{1,2})[.\/](\d{1,2})/); if (bm && !stmtBill) stmtBill = { d: +bm[1], m: +bm[2] };
    });
    var map = opts.map, secCur = (rowMap(rows[opts.headerRow]) || {}).foreign || null, rates = opts.rates || {}, need = {}, curs = {}, fxN = 0, out = [], skipped = 0, dup = 0, seen = {}, existing = opts.existingKeys || new Set();
    var monthsCount = {};
    var parsed = [];
    for (var r = opts.headerRow + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      // כותרת של טבלה נוספת באותו דוח (בארץ / חו"ל / דולר / יורו): ממפים מחדש ושומרים את מטבע הטבלה
      var hm = rowMap(row);
      if (hm && r > opts.headerRow) { map = hm.map; secCur = hm.foreign; continue; }
      var date = parseDate(row[map.date]);
      var desc = String(row[map.desc] == null ? '' : row[map.desc]).trim();
      if (!date || !desc || /סה"?כ|סה״כ|total/i.test(desc)) { skipped++; continue; }
      var amt = null;
      if (map.charge != null) amt = toAg(row[map.charge]);
      if ((amt == null || amt === 0) && map.deal != null) { amt = toAg(row[map.deal]); if (map.discount != null && amt && (toAg(row[map.discount]) || 0) >= amt) amt = 0; } // הנחה מלאה (דמי כרטיס בחינם): אין חיוב
      var signedFromDC = false;
      if (map.debit != null || map.credit != null) {
        var d = toAg(row[map.debit]) || 0, c = toAg(row[map.credit]) || 0;
        if (d || c) { amt = Math.abs(d) - Math.abs(c); signedFromDC = true; }
      }
      if (amt == null || amt === 0) { skipped++; continue; }
      // מטבע זר: ממירים לשקלים לפי השער שהאפליקציה הביאה (או שהוזן ידנית). בלי שער: מדלגים ומבקשים אותו
      var cur = (map.chargeCur != null && curCode(row[map.chargeCur])) || secCur, fx = null;
      if (cur) {
        curs[cur] = 1;
        if (!(rates[cur] > 0)) { need[cur] = 1; skipped++; continue; }
        fx = { cur: cur, orig: amt, rate: rates[cur] }; amt = Math.round(amt * rates[cur]); fxN++;
      }
      // בדוח בנק עם עמודת סכום אחת: שלילי = הוצאה. נהפוך לסימון אחיד: חיובי = הוצאה
      if (opts.kind === 'bank' && !signedFromDC && map.charge != null) amt = -amt;
      var extra = map.extra != null ? String(row[map.extra] || '') : '';
      var inst = null, im = (extra + ' ' + desc).match(/תשלום\s*(\d+)\s*(?:מתוך|מ-|מ\s|\/|out of)\s*(\d+)/i);
      if (im && +im[2] > 1) inst = { n: +im[1], of: +im[2] };
      var sector = map.sector != null ? row[map.sector] : null;
      var card = map.card != null && /^\d{4}$/.test(String(row[map.card]).trim()) ? 'כרטיס ' + String(row[map.card]).trim() : null;
      var bd = map.billDate != null && map.billDate !== map.date ? parseDate(row[map.billDate]) : null;
      if (!bd && stmtBill && map.billDate == null) { // השנה: הראשונה שבה תאריך החיוב לא לפני הקנייה
        var by = +date.slice(0, 4), bs = function (y) { return y + '-' + pad(stmtBill.m) + '-' + pad(stmtBill.d); };
        bd = bs(by) < date ? bs(by + 1) : bs(by);
      }
      parsed.push({ fx: fx, bd: bd, card: card, date: date, desc: desc, amt: amt, inst: inst, sector: sector, bal: map.balance != null ? toAg(row[map.balance]) : null });
      if (!inst || inst.n === 1) monthsCount[monthOf(date)] = (monthsCount[monthOf(date)] || 0) + 1;
    }
    // היתרה העדכנית: השורה האחרונה בתאריך המאוחר ביותר, לפי כיוון המיון של הדוח
    var lastBalance = null, withBal = parsed.filter(function (p) { return p.bal != null; });
    if (withBal.length) {
      var newestFirst = withBal[0].date > withBal[withBal.length - 1].date, maxD = withBal.reduce(function (m, p) { return p.date > m ? p.date : m; }, '');
      var onMax = withBal.filter(function (p) { return p.date === maxD; }), pick = newestFirst ? onMax[0] : onMax[onMax.length - 1];
      lastBalance = { balance: pick.bal, asOf: pick.date };
    }
    var domMonth = Object.keys(monthsCount).sort(function (a, b) { return monthsCount[b] - monthsCount[a]; })[0];
    var settlements = 0, incomes = 0;
    parsed.forEach(function (p) {
      var base = p.date + '|' + p.amt + '|' + merchantKey(p.desc);
      seen[base] = (seen[base] || 0) + 1;
      var key = hashStr(base) + '#' + seen[base]; // מופע שני של אותו קפה באותו יום נשמר, ייבוא חוזר לא
      if (existing.has(key)) { dup++; return; }
      var text = norm(p.desc), kind = 'expense', cls;
      if (opts.kind === 'bank' && p.amt > 0 && longestMatch(text, SETTLEMENT)) { kind = 'settlement'; settlements++; }
      else if (p.amt < 0 && opts.kind === 'bank' && (longestMatch(text, INCOME_HINTS) || Math.abs(p.amt) >= 200000)) { kind = 'income'; incomes++; }
      else if (p.amt < 0) kind = 'refund';
      cls = (kind === 'expense' || kind === 'refund') ? classify(p.desc, opts.rules, p.sector) : { catId: null, ask: false, options: [], reason: '' };
      // תשלומים: החיוב שייך לחודש הדוח, לא לתאריך הרכישה המקורי
      /* חודש התקציב: חיוב הכרטיס ב-10/12 הוא ההוצאות של נובמבר (גם קנייה בחו"ל שירדה מאוחר), ולכן חודש החיוב פחות אחד.
         בלי תאריך חיוב: תשלומים לחודש הדוח, השאר לפי תאריך הקנייה.
         עו"ש: חודש תקציבי מיום הדוח עד יום הדוח (10/11 עד 9/12 = נובמבר), כך שמשכורת ב-9/12 שייכת לנובמבר */
      var month = p.bd ? billMonth(p.bd, opts.reportDay) : (p.inst && p.inst.n > 1 && domMonth) ? domMonth : monthOf(p.date);
      if (opts.kind === 'bank' && opts.reportDay && +p.date.slice(8, 10) < opts.reportDay) month = addMonths(monthOf(p.date), -1);
      out.push({
        key: key, date: p.date, month: month, desc: p.desc, amount: p.amt, kind: kind, who: opts.who || 'joint',
        catId: cls.ask ? null : cls.catId, suggest: cls.options.length ? cls.options : (cls.catId ? [cls.catId] : []),
        askReason: cls.ask ? cls.reason : '', confidence: cls.confidence, installment: p.inst, source: opts.kind, account: opts.account || p.card || undefined, fx: p.fx || undefined, billDate: p.bd || undefined
      });
    });
    return { txs: out, skipped: skipped, duplicates: dup, settlements: settlements, incomes: incomes, month: topMonth(out) || domMonth, balance: lastBalance, currencies: Object.keys(curs), needRates: Object.keys(need), fxCount: fxN };
  }

  // ---------- חישובי חודש ----------
  function activeTx(state, month) {
    return state.tx.filter(function (t) { return !t.deleted && t.month === month && (t.kind === 'expense' || t.kind === 'refund'); });
  }
  function incomeTotal(state, month) {
    return state.incomes.filter(function (i) { return !i.deleted && i.month === month; }).reduce(function (s, i) { return s + i.amount; }, 0);
  }
  function spentByCat(state, month) {
    var m = {};
    activeTx(state, month).forEach(function (t) { var c = t.catId || '_unsorted'; m[c] = (m[c] || 0) + t.amount; });
    return m;
  }
  function median(a) { if (!a.length) return 0; var s = a.slice().sort(function (x, y) { return x - y; }), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }

  function fixedStatus(state, month) {
    var txs = activeTx(state, month);
    return state.fixed.filter(function (f) { return !f.deleted && f.active !== false; }).map(function (f) {
      var manual = state.fixedPaid && state.fixedPaid[month] && state.fixedPaid[month][f.id];
      var kw = f.match ? norm(f.match).trim() : '';
      var hit = txs.find(function (t) { return (kw && norm(t.desc).indexOf(kw) !== -1) || (!kw && t.catId === f.catId && Math.abs(t.amount - f.amount) <= Math.max(5000, f.amount * 0.25)); });
      return { item: f, paid: !!(manual || hit), tx: hit || null, manual: !!manual };
    });
  }
  function futureInstallments(state, month) {
    var list = [];
    state.tx.forEach(function (t) {
      if (t.deleted || !t.installment || t.month > month) return;
      var left = t.installment.of - t.installment.n - monthsBetween(t.month, month);
      if (left > 0) list.push({ tx: t, left: left, total: left * t.amount });
    });
    // רק הרשומה האחרונה לכל עסקה (אותו עסק+סכום+מספר תשלומים)
    var byKey = {};
    list.forEach(function (x) { var k = merchantKey(x.tx.desc) + x.tx.amount + x.tx.installment.of; if (!byKey[k] || byKey[k].tx.month < x.tx.month) byKey[k] = x; });
    return Object.keys(byKey).map(function (k) { return byKey[k]; });
  }
  function monthsBetween(a, b) { return (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7)); }

  // ---------- הסוכנים ----------
  /* תקציב לחודש מסוים. קטגוריה שמחויבת כל כמה חודשים (ארנונה כל חודשיים): בחודש שיש בו חיוב, התקציב הוא של כל התקופה */
  function budgetFor(c, spent) { return c && c.budget && c.every > 1 && spent > 0 ? c.budget * c.every : (c && c.budget) || 0; }
  /* שומר החריגות: מחזיר רשימת התראות {level:'red'|'amber'|'info'|'good', agent, title, body, catId?, txId?} */
  function watchdog(state, month, today) {
    var alerts = [], spent = spentByCat(state, month), cats = catMap(state);
    var dim = daysInMonth(month), isCurrent = today && monthOf(today) === month;
    var day = isCurrent ? +today.slice(8, 10) : dim, pace = day / dim;
    state.categories.forEach(function (c) {
      if (c.deleted || !c.budget) return;
      var s = spent[c.id] || 0, cb = budgetFor(c, s), r = s / cb;
      if (r > (c.group === 'fixed' ? 1.02 : 1)) alerts.push({ level: 'red', agent: 'watch', catId: c.id, title: c.name + ': חריגה של ' + fmt(s - cb), body: 'הוצאתם ' + fmt(s) + ' מתוך ' + fmt(cb) + ' (' + Math.round(r * 100) + '%).' });
      else if (isCurrent && c.group !== 'fixed' && r > pace + 0.2 && r > 0.5) alerts.push({ level: 'amber', agent: 'watch', catId: c.id, title: c.name + ': קצב מהיר', body: Math.round(r * 100) + '% מהתקציב נוצל, ועברו רק ' + Math.round(pace * 100) + '% מהחודש. בקצב הזה תגיעו לכ-' + fmt(Math.round(s / pace)) + ' עד סוף החודש.' });
      else if (r >= 0.8 && c.group !== 'fixed') alerts.push({ level: 'amber', agent: 'watch', catId: c.id, title: c.name + ': נשארו ' + fmt(cb - s), body: Math.round(r * 100) + '% מהתקציב כבר נוצל.' });
    });
    // הוצאה חריגה: גבוהה פי 3 מהחציון של הקטגוריה ב-3 החודשים הקודמים
    var hist = {};
    for (var k = 1; k <= 3; k++) activeTx(state, addMonths(month, -k)).forEach(function (t) { if (t.catId && t.amount > 0) (hist[t.catId] = hist[t.catId] || []).push(t.amount); });
    var txs = activeTx(state, month);
    txs.forEach(function (t) {
      if (t.amount <= 0 || !t.catId) return;
      var h = hist[t.catId] || [], med = median(h);
      if ((h.length >= 3 && t.amount > med * 3 && t.amount > 30000) || (t.amount >= 150000 && cats[t.catId] && cats[t.catId].group === 'variable')) {
        alerts.push({ level: 'amber', agent: 'watch', txId: t.id, title: 'הוצאה חריגה: ' + t.desc, body: fmt(t.amount) + (med ? ', פי ' + (t.amount / med).toFixed(1).replace(/\.0$/, '') + ' מהרגיל ב' + cats[t.catId].name : ' בקטגוריה ' + cats[t.catId].name) + '. לסמן כהוצאה לא צפויה?' });
      }
    });
    // חיוב כפול: אותו עסק ואותו סכום בתוך 3 ימים
    var sorted = txs.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    for (var i = 0; i < sorted.length; i++) for (var j = i + 1; j < sorted.length; j++) {
      var a = sorted[i], b = sorted[j];
      if ((Date.parse(b.date) - Date.parse(a.date)) / 864e5 > 3) break;
      if (a.amount === b.amount && a.amount > 2000 && merchantKey(a.desc) === merchantKey(b.desc) && !(b.dupOk || a.dupOk))
        alerts.push({ level: 'amber', agent: 'watch', txId: b.id, title: 'חיוב כפול? ' + b.desc, body: 'פעמיים ' + fmt(b.amount) + ' ב-' + a.date.slice(8) + '/' + a.date.slice(5, 7) + ' וב-' + b.date.slice(8) + '/' + b.date.slice(5, 7) + '. שווה לבדוק מול חברת האשראי.' });
    }
    // מנוי חדש: אותו עסק עם סכום דומה 3 חודשים ברצף ולא ברשימת הקבועות
    var fixedKw = state.fixed.filter(function (f) { return !f.deleted; }).map(function (f) { return norm(f.match || f.name).trim(); });
    var prev1 = activeTx(state, addMonths(month, -1)), prev2 = activeTx(state, addMonths(month, -2)), done = {};
    txs.forEach(function (t) {
      var mk = merchantKey(t.desc); if (done[mk] || t.amount <= 0 || t.installment) return;
      var near = function (x) { return merchantKey(x.desc) === mk && Math.abs(x.amount - t.amount) <= t.amount * 0.1; };
      if (prev1.some(near) && prev2.some(near) && !fixedKw.some(function (k) { return k && norm(t.desc).indexOf(k) !== -1; })) {
        done[mk] = 1;
        alerts.push({ level: 'info', agent: 'pay', txId: t.id, suggestFixed: true, title: 'נראה כמו חיוב קבוע: ' + t.desc, body: fmt(t.amount) + ' כל חודש כבר 3 חודשים. להוסיף לרשימת הקבועות כדי לעקוב?' });
      }
    });
    if ((spent._unsorted || 0) !== 0) alerts.push({ level: 'info', agent: 'classify', title: 'יש תנועות שמחכות לסיווג', body: 'סכום של ' + fmt(spent._unsorted) + ' עוד לא משויך לקטגוריה.' });
    return alerts;
  }

  /* סוכן התשלומים: קבועות שעוד לא ירדו + תשלומים שנשארו */
  function paymentsAgent(state, month, today) {
    var st = fixedStatus(state, month), alerts = [], day = today && monthOf(today) === month ? +today.slice(8, 10) : 99;
    var unpaid = st.filter(function (s) { return !s.paid; });
    unpaid.forEach(function (s) {
      if (s.item.dueDay && day > s.item.dueDay + 3) alerts.push({ level: 'amber', agent: 'pay', fixedId: s.item.id, title: s.item.name + ': עוד לא ירד', body: 'היה אמור לרדת ב-' + s.item.dueDay + ' לחודש (' + fmt(s.item.amount) + '). אולי שולם ממקור אחר? אפשר לסמן ידנית.' });
    });
    var inst = futureInstallments(state, month);
    return {
      alerts: alerts, status: st, unpaidTotal: unpaid.reduce(function (s, x) { return s + x.item.amount; }, 0),
      installments: inst, installmentsTotal: inst.reduce(function (s, x) { return s + x.total; }, 0),
      installmentsNextMonth: inst.reduce(function (s, x) { return s + x.tx.amount; }, 0)
    };
  }

  /* סוכן ההכנסות: משכורות לא קבועות → ממוצע, טווח ותקציב בטוח */
  function incomeAgent(state, month) {
    var hist = [];
    for (var k = 1; k <= 6; k++) { var m = addMonths(month, -k), v = incomeTotal(state, m); if (v > 0) hist.push(v); }
    var cur = incomeTotal(state, month), avg = hist.length ? Math.round(hist.reduce(function (a, b) { return a + b; }, 0) / hist.length) : 0;
    var min = hist.length ? Math.min.apply(null, hist) : 0, alerts = [];
    if (!cur) alerts.push({ level: 'amber', agent: 'income', title: 'עוד לא הזנתם הכנסות ל' + monthName(month), body: 'בלי הכנסות אין לי מול מה למדוד. לוקח 20 שניות.' });
    else if (avg && cur < avg * 0.85) alerts.push({ level: 'amber', agent: 'income', title: 'חודש חלש בהכנסות', body: 'נכנסו ' + fmt(cur) + ', ' + Math.round((1 - cur / avg) * 100) + '% פחות מהממוצע (' + fmt(avg) + '). כדאי להדק את המשתנות החודש.' });
    else if (avg && cur > avg * 1.15) alerts.push({ level: 'good', agent: 'income', title: 'חודש חזק בהכנסות', body: 'נכנסו ' + fmt(cur) + ', ' + Math.round((cur / avg - 1) * 100) + '% מעל הממוצע. הצעה: להעביר את ההפרש (' + fmt(cur - avg) + ') לחיסכון.' });
    return { current: cur, avg: avg, min: min, months: hist.length, safeBase: min || cur, alerts: alerts };
  }

  function catMap(state) { var m = {}; state.categories.forEach(function (c) { m[c.id] = c; }); return m; }
  function budgetTotal(state) { return state.categories.filter(function (c) { return !c.deleted; }).reduce(function (s, c) { return s + (c.budget || 0); }, 0); }

  function forecast(state, month, today) {
    var inc = incomeTotal(state, month), spent = activeTx(state, month).reduce(function (s, t) { return s + t.amount; }, 0);
    var pay = paymentsAgent(state, month, today), cats = catMap(state);
    var isCurrent = today && monthOf(today) === month, dim = daysInMonth(month), day = isCurrent ? +today.slice(8, 10) : dim;
    var variable = activeTx(state, month).filter(function (t) { return !cats[t.catId] || cats[t.catId].group !== 'fixed'; }).reduce(function (s, t) { return s + t.amount; }, 0);
    var projVar = isCurrent && day > 3 ? Math.round(variable / day * dim) : variable;
    var projected = spent - variable + projVar + pay.unpaidTotal;
    var debts = state.debts.filter(function (d) { return !d.deleted; }).reduce(function (s, d) { return s + (d.monthly || 0); }, 0);
    return { income: inc, spent: spent, projectedSpend: projected + debts, debts: debts, projectedBalance: inc - projected - debts, unpaidFixed: pay.unpaidTotal };
  }

  /* סוכן הדוח החודשי (ב-10 לחודש על החודש הקודם) */
  function monthlyReport(state, month) {
    var cats = catMap(state), spent = spentByCat(state, month), inc = incomeTotal(state, month);
    var txs = activeTx(state, month), total = txs.reduce(function (s, t) { return s + t.amount; }, 0);
    var debts = state.debts.filter(function (d) { return !d.deleted; }).reduce(function (s, d) { return s + (d.monthly || 0); }, 0);
    var notes = [], over = [], under = [];
    var ready = { incomes: inc > 0, imports: state.tx.some(function (t) { return !t.deleted && t.month === month && t.source !== 'manual'; }), pending: txs.filter(function (t) { return !t.catId; }).length };
    state.categories.forEach(function (c) {
      if (c.deleted) return; var s = spent[c.id] || 0, cb = budgetFor(c, s);
      if (c.every > 1 && !s) return; // חודש בלי חיוב של קטגוריה דו-חודשית: לא "חיסכון"
      if (cb && s > cb) over.push({ cat: c, spent: s, over: s - cb, budget: cb });
      else if (cb && s < cb * 0.7) under.push({ cat: c, spent: s, saved: cb - s });
    });
    over.sort(function (a, b) { return b.over - a.over; });
    over.forEach(function (o) {
      var big = txs.filter(function (t) { return t.catId === o.cat.id; }).sort(function (a, b) { return b.amount - a.amount; })[0];
      notes.push({ level: 'red', text: o.cat.name + ': חריגה של ' + fmt(o.over) + ' (' + fmt(o.spent) + ' מול ' + fmt(o.budget) + ')' + (big ? '. ההוצאה הגדולה: ' + big.desc + ' ' + fmt(big.amount) + ' ב-' + big.date.slice(8) + '/' + big.date.slice(5, 7) : '') });
    });
    var unexpected = txs.filter(function (t) { return t.unexpected || t.catId === 'misc'; });
    if (unexpected.length) notes.push({ level: 'amber', text: (unexpected.length === 1 ? 'הוצאה לא צפויה אחת' : unexpected.length + ' הוצאות לא צפויות') + ' בסך ' + fmt(unexpected.reduce(function (s, t) { return s + t.amount; }, 0)) + ' (' + unexpected.slice(0, 3).map(function (t) { return t.desc; }).join(', ') + ')' });
    var fx = fixedStatus(state, month).filter(function (s) { return !s.paid; });
    if (fx.length) notes.push({ level: 'amber', text: 'קבועות שלא זוהו בדוחות: ' + fx.map(function (s) { return s.item.name; }).join(', ') + '. שולמו ממקום אחר או שפוספסו?' });
    // השוואה לממוצע 3 חודשים קודמים
    var prev = [1, 2, 3].map(function (k) { return activeTx(state, addMonths(month, -k)).reduce(function (s, t) { return s + t.amount; }, 0); }).filter(Boolean);
    var prevAvg = prev.length ? Math.round(prev.reduce(function (a, b) { return a + b; }, 0) / prev.length) : 0;
    var pct = Math.round((total / (prevAvg || 1) - 1) * 100), prevTxt = prev.length === 1 ? 'החודש הקודם' : prev.length + ' החודשים הקודמים';
    if (prevAvg) notes.push({ level: pct > 10 ? 'amber' : 'good', text: pct === 0 ? 'סך ההוצאות דומה לממוצע של ' + prevTxt + ' (' + fmt(prevAvg) + ').' : 'סך ההוצאות ' + (pct > 0 ? 'גבוה' : 'נמוך') + ' ב-' + Math.abs(pct) + '% מהממוצע של ' + prevTxt + ' (' + fmt(prevAvg) + ').' });
    var balance = inc - total - debts, rate = inc ? balance / inc : 0;
    if (inc) notes.push({ level: balance < 0 ? 'red' : rate >= 0.1 ? 'good' : 'amber', text: balance < 0 ? 'החודש נסגר במינוס של ' + fmt(-balance) + '. ההוצאות עברו את ההכנסות.' : 'נשארו ' + fmt(balance) + ' (' + Math.round(rate * 100) + '% מההכנסות). ' + (rate >= 0.1 ? 'יפה, מעל יעד 10% חיסכון.' : 'היעד המומלץ הוא לפחות 10%.') });
    under.slice(0, 2).forEach(function (u) { notes.push({ level: 'good', text: u.cat.name + ': נשארו ' + fmt(u.saved) + ' מהתקציב.' }); });
    // המלצות
    var recs = [];
    if (over[0]) recs.push('להגדיל את תקציב ' + over[0].cat.name + ' ל-' + fmt(Math.ceil(over[0].spent / 10000) * 10000) + ' או לקבוע תקרה שבועית של ' + fmt(Math.round(over[0].cat.budget / 4.3 / 1000) * 1000) + '.');
    var eat = spent.eatout || 0, gro = spent.grocery || 0;
    if (eat > gro * 0.6 && eat > 50000) recs.push('אוכל בחוץ ומשלוחים הגיעו ל-' + fmt(eat) + '. 2 ערבי בישול בשבוע חוסכים בערך ' + fmt(Math.round(eat * 0.3 / 1000) * 1000) + ' בחודש.');
    if (balance > 0 && inc) recs.push('להעביר ' + fmt(Math.round(balance * 0.5 / 10000) * 10000) + ' (חצי מהעודף) ליעד חיסכון.');
    var subs = txs.filter(function (t) { return t.catId === 'subs'; });
    if (subs.length >= 4) recs.push('יש ' + subs.length + ' חיובי מינויים (' + fmt(subs.reduce(function (s, t) { return s + t.amount; }, 0)) + '). שווה לעבור ולבטל מה שלא בשימוש.');
    var top = {}; txs.forEach(function (t) { if (t.amount > 0) { var k = merchantKey(t.desc); top[k] = top[k] || { name: t.desc, sum: 0, n: 0 }; top[k].sum += t.amount; top[k].n++; } });
    var topList = Object.keys(top).map(function (k) { return top[k]; }).sort(function (a, b) { return b.sum - a.sum; }).slice(0, 5);
    var byWho = {}; txs.forEach(function (t) { byWho[t.who || 'joint'] = (byWho[t.who || 'joint'] || 0) + t.amount; });
    return { month: month, income: inc, expenses: total, debts: debts, balance: balance, over: over, notes: notes, recs: recs, top: topList, byWho: byWho, ready: ready, prevAvg: prevAvg };
  }

  function reportDue(state, today) {
    var day = +today.slice(8, 10), target = addMonths(monthOf(today), -1);
    return { due: day >= (state.settings.reportDay || 10) && !(state.reportsSeen || {})[target], month: target };
  }

  // ---------- סנכרון בין הטלפונים: מיזוג לפי id, הגרסה המעודכנת מנצחת ----------
  var COLLECTIONS = ['categories', 'incomes', 'tx', 'fixed', 'debts', 'goals', 'memory', 'jobs'];
  // הכנסה חודשית משוערת ממקום עבודה: חודשי = סכום קבוע, שעתי/משמרות = תעריף × כמות, ועוד תוספות קבועות
  function jobEstimate(j) { return (j.type === 'global' ? (j.rate || 0) : Math.round((j.rate || 0) * (+j.units || 0))) + (j.extra || 0); }
  function merge(local, remote) {
    var out = JSON.parse(JSON.stringify(local)), stats = { added: 0, updated: 0 };
    COLLECTIONS.forEach(function (c) {
      var idx = {}; (out[c] = out[c] || []).forEach(function (x, i) { idx[x.id] = i; });
      (remote[c] || []).forEach(function (r) {
        if (idx[r.id] == null) { out[c].push(r); stats.added++; }
        else if ((r.updatedAt || 0) > (out[c][idx[r.id]].updatedAt || 0)) { out[c][idx[r.id]] = r; stats.updated++; }
      });
    });
    out.rules = Object.assign({}, remote.rules || {}, local.rules || {});
    Object.keys(remote.rules || {}).forEach(function (k) { if (!(local.rules || {})[k] || (remote.rules[k].t || 0) > (local.rules[k].t || 0)) out.rules[k] = remote.rules[k]; });
    out.fixedPaid = out.fixedPaid || {};
    Object.keys(remote.fixedPaid || {}).forEach(function (m) { out.fixedPaid[m] = Object.assign({}, remote.fixedPaid[m], out.fixedPaid[m]); });
    out.reportsSeen = Object.assign({}, remote.reportsSeen, out.reportsSeen);
    if (remote.bank && (!out.bank || (remote.bank.updatedAt || 0) > (out.bank.updatedAt || 0))) out.bank = remote.bank;
    return { state: out, stats: stats };
  }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function emptyState() {
    var now = Date.now();
    return {
      v: 1, settings: { names: { a: 'רן', b: 'הודיה' }, reportDay: 10, cardDay: 10, ai: { key: '', model: 'gemini-flash-latest' } },
      categories: DEFAULT_CATEGORIES.map(function (c) { return { id: c[0], name: c[1], group: c[2], icon: c[3], budget: 0, updatedAt: now }; }),
      incomes: [], jobs: [], tx: [], fixed: [], debts: [], goals: [], memory: [], chat: [], bank: null, rules: {}, fixedPaid: {}, reportsSeen: {}
    };
  }

  var api = {
    toAg: toAg, fmt: fmt, parseDate: parseDate, monthOf: monthOf, addMonths: addMonths, monthName: monthName, daysInMonth: daysInMonth, ymd: ymd,
    norm: norm, merchantKey: merchantKey, classify: classify, detectColumns: detectColumns, rowsToTransactions: rowsToTransactions, matchSettlements: matchSettlements, pdfRows: pdfRows, curCode: curCode,
    HEADER_ALIASES: HEADER_ALIASES, spentByCat: spentByCat, incomeTotal: incomeTotal, activeTx: activeTx, fixedStatus: fixedStatus,
    watchdog: watchdog, paymentsAgent: paymentsAgent, incomeAgent: incomeAgent, forecast: forecast, monthlyReport: monthlyReport,
    reportDue: reportDue, merge: merge, uid: uid, emptyState: emptyState, catMap: catMap, budgetFor: budgetFor, budgetTotal: budgetTotal, HEB_MONTHS: HEB_MONTHS, jobEstimate: jobEstimate
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);
