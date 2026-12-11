/* שכבת הסוכנים: צ'יף, יועץ חיסכון, משגיח, תחזית יתרה, יעדים, קבלות, מניעת כפילויות, ומוח הצ'אט.
   פונקציות טהורות מעל engine.js, נבדקות ב-test.js. סכומים באגורות. */
(function (root) {
  'use strict';
  var E = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Engine;
  var fmt = E.fmt, addMonths = E.addMonths, monthOf = E.monthOf;
  function live(a) { return (a || []).filter(function (x) { return !x.deleted; }); }
  function sum(a, f) { return a.reduce(function (s, x) { return s + (f ? f(x) : x); }, 0); }
  function mName(m, today) { return m.slice(0, 4) === today.slice(0, 4) ? E.HEB_MONTHS[+m.slice(5, 7) - 1] : E.monthName(m); } // בלי שנה כשהיא השנה הנוכחית
  function round50(ag) { return Math.round(ag / 5000) * 5000; }

  // ---------- יתרה ותחזית ----------
  /* state.bank = {balance, asOf}. הכנסות עם expected:true הן משוערות/עתידיות.
     מחזיר תחזית לסוף החודש הנוכחי ול-3 החודשים הבאים, עם פירוט שקוף לכל שורה. */
  function cashForecast(state, today) {
    var bank = state.bank, month = monthOf(today), day = +today.slice(8, 10);
    if (!bank || bank.balance == null) return null;
    var cardDay = (state.settings && state.settings.cardDay) || 10;
    var expectedNow = sum(live(state.incomes).filter(function (i) { return i.month === month && i.expected; }), function (i) { return i.amount; });
    var pay = E.paymentsAgent(state, month, today);
    var unpaidFixed = pay.unpaidTotal;
    var debts = sum(live(state.debts), function (d) { return (d.dueDay || 10) > day ? (d.monthly || 0) : 0; });
    /* חיוב האשראי של החודש הקודם יורד מהעו"ש ביום החיוב. מורידים אותו כל עוד היתרה הידועה היא מלפני יום החיוב
       (יתרה מדוח בנק של ה-9 עוד לא כוללת את החיוב של ה-10, גם אם היום כבר ה-10) */
    var chargeDate = month + '-' + (cardDay < 10 ? '0' : '') + cardDay;
    var monthEnd = month + '-31', known = bank.asOf || today;
    var prevCard = sum(live(state.tx).filter(function (t) {
      if (t.source !== 'credit' || t.paidBy || (t.kind !== 'expense' && t.kind !== 'refund')) return false; // paidBy: כבר ירד מהעו"ש (נמצא בדוח הבנק)
      if (t.billDate) return t.billDate > known && t.billDate <= monthEnd; // תאריך חיוב ידוע: יורד אם הוא אחרי היתרה הידועה ועד סוף החודש
      return t.month === addMonths(month, -1) && (bank.asOf ? bank.asOf < chargeDate : day < cardDay);
    }), function (t) { return t.amount; });
    // משכורת ממקום עבודה שעוד לא הוזנה החודש ויום התשלום שלה עוד לפנינו
    var jobs = live(state.jobs || []), amt = function (i) { return i.amount; };
    var jobNow = 0;
    ['a', 'b'].forEach(function (w) { if (live(state.incomes).some(function (i) { return i.month === month && i.who === w; })) return; jobNow += sum(jobs.filter(function (j) { return j.who === w && (j.payDay || 10) > day; }), E.jobEstimate); });
    var endNow = bank.balance + expectedNow + jobNow - unpaidFixed - debts - prevCard;
    var lines = [{ label: 'יתרה נוכחית', v: bank.balance }];
    if (expectedNow) lines.push({ label: 'משכורות צפויות', v: expectedNow });
    if (jobNow) lines.push({ label: 'משכורות לפי מקומות העבודה (עוד לא הוזנו)', v: jobNow });
    if (prevCard) lines.push({ label: 'חיובי אשראי שעוד לא ירדו', v: -prevCard });
    if (unpaidFixed) lines.push({ label: 'קבועות שעוד לא ירדו', v: -unpaidFixed });
    if (debts) lines.push({ label: 'החזרי הלוואות', v: -debts });
    var ia = E.incomeAgent(state, month), months = [{ month: month, end: endNow, lines: lines }];
    var bal = endNow, fixedTotal = sum(live(state.fixed).filter(function (f) { return f.active !== false; }), function (f) { return f.amount; });
    var varBudget = sum(live(state.categories).filter(function (c) { return c.group === 'variable'; }), function (c) { return c.budget || 0; });
    var thisCard = sum(E.activeTx(state, month).filter(function (t) { return t.source === 'credit'; }), function (t) { return t.amount; });
    for (var k = 1; k <= 3; k++) {
      var m = addMonths(month, k);
      var mInc = live(state.incomes).filter(function (i) { return i.month === m; }), usedJobs = false;
      var inc = sum(mInc.filter(function (i) { return i.who !== 'a' && i.who !== 'b'; }), amt);
      ['a', 'b'].forEach(function (w) { var pl = sum(mInc.filter(function (i) { return i.who === w; }), amt); if (pl) inc += pl; else { var je = sum(jobs.filter(function (j) { return j.who === w; }), E.jobEstimate); if (je) { inc += je; usedJobs = true; } } });
      var src = inc ? (usedJobs ? 'jobs' : 'planned') : 'history', planned = src === 'planned';
      if (!inc) inc = ia.safeBase || ia.avg || 0;
      var card = k === 1 ? Math.max(thisCard, 0) : 0; // אשראי של החודש הזה יורד בחודש הבא
      var out = fixedTotal + sum(live(state.debts), function (d) { return d.monthly || 0; }) + varBudget + (k === 1 ? Math.max(0, card - varBudget) : 0);
      bal = bal + inc - out;
      months.push({ month: m, end: bal, income: inc, incomeEstimated: !planned, incomeSource: src, out: out });
    }
    var firstNeg = months.find(function (x) { return x.end < 0; });
    return { months: months, firstNegative: firstNeg || null, asOf: bank.asOf, stale: bank.asOf && (Date.parse(today) - Date.parse(bank.asOf)) / 864e5 > 10 };
  }

  // ---------- יועץ החיסכון ----------
  function savingsAdvisor(state, month) {
    var months = [month, addMonths(month, -1), addMonths(month, -2)];
    var txs = []; months.forEach(function (m) { txs = txs.concat(E.activeTx(state, m)); });
    var n = months.filter(function (m) { return E.activeTx(state, m).length; }).length || 1;
    var byCat = {}; txs.forEach(function (t) { if (t.catId) byCat[t.catId] = (byCat[t.catId] || 0) + t.amount; });
    var avg = function (id) { return Math.round((byCat[id] || 0) / n); };
    var tips = [], cm = E.catMap(state);
    // 1. אוכל בחוץ ומשלוחים
    if (avg('eatout') > 40000) tips.push({ id: 'eatout', title: 'אוכל בחוץ ומשלוחים', body: 'ממוצע ' + fmt(avg('eatout')) + ' בחודש. החלפה של שתי ארוחות משלוח בשבוע בבישול חוסכת בערך שליש.', monthly: Math.round(avg('eatout') * 0.33) });
    // 2. קפה ונשנושים: הרבה קניות קטנות
    var small = txs.filter(function (t) { return t.catId === 'eatout' && t.amount > 0 && t.amount <= 4500; });
    if (small.length / n >= 8) { var sm = Math.round(sum(small, function (t) { return t.amount; }) / n); tips.push({ id: 'coffee', title: 'קניות קטנות שמצטברות', body: 'בערך ' + Math.round(small.length / n) + ' קפה/מאפה בחודש, ' + fmt(sm) + '. בשנה זה ' + fmt(sm * 12) + '.', monthly: Math.round(sm * 0.5) }); }
    // 3. מינויים
    var subs = {}; txs.filter(function (t) { return t.catId === 'subs'; }).forEach(function (t) { subs[E.merchantKey(t.desc)] = t.amount; });
    var subList = Object.keys(subs); if (subList.length >= 2) { var st = sum(subList, function (k) { return subs[k]; }); tips.push({ id: 'subs', title: subList.length + ' מינויים פעילים', body: fmt(st) + ' בחודש, ' + fmt(st * 12) + ' בשנה. עברו על הרשימה ובטלו את מה שלא נפתח בחודש האחרון.', monthly: Math.round(st * 0.3) }); }
    // 4. עמלות בנק
    if (avg('fees') > 1500) tips.push({ id: 'fees', title: 'עמלות וריביות', body: fmt(avg('fees')) + ' בחודש. אפשר לבקש מהבנק מסלול עמלות מוזל, ולהגיש בקשה דרך השוואת העמלות של בנק ישראל.', monthly: Math.round(avg('fees') * 0.6) });
    // 5. קטגוריות שחורגות שוב ושוב
    live(state.categories).forEach(function (c) {
      if (!c.budget) return;
      var over = months.filter(function (m) { var sm = E.spentByCat(state, m)[c.id] || 0; return sm > E.budgetFor(c, sm); }).length;
      if (over >= 2 && c.id !== 'eatout') tips.push({ id: 'over-' + c.id, title: c.name + ': חריגה חוזרת', body: 'חרגתם ב-' + over + ' מתוך 3 החודשים האחרונים (ממוצע ' + fmt(avg(c.id)) + ' מול תקציב ' + fmt(c.budget) + '). או שהתקציב לא מציאותי, או שכדאי לקבוע תקרה שבועית של ' + fmt(Math.round(c.budget / 4.3)) + '.', monthly: Math.max(0, avg(c.id) - c.budget) });
    });
    // 6. ביטוחים וסלולר: השוואת מחירים פעם בשנה
    var ins = avg('insurance') + avg('phone');
    if (ins > 40000) tips.push({ id: 'compare', title: 'ביטוחים ותקשורת', body: fmt(ins) + ' בחודש. השוואת מחירים שנתית (ביטוח רכב/דירה, חבילת סלולר) חוסכת בדרך כלל 10%-20%.', monthly: Math.round(ins * 0.15) });
    // 7. דלק
    if (avg('fuel') > 80000) tips.push({ id: 'fuel', title: 'דלק', body: 'ממוצע ' + fmt(avg('fuel')) + '. אפליקציות ההנחה של חברות הדלק ומילוי בשירות עצמי חוסכים כמה אגורות לליטר.', monthly: Math.round(avg('fuel') * 0.05) });
    // 8. קרן חירום לפי היתרה
    var exp = Math.round(sum(txs, function (t) { return t.amount; }) / n);
    if (state.bank && state.bank.balance != null && exp && state.bank.balance < exp) tips.push({ id: 'buffer', title: 'אין כרית ביטחון', body: 'היתרה (' + fmt(state.bank.balance) + ') נמוכה מהוצאה של חודש אחד (' + fmt(exp) + '). היעד הראשון: קרן חירום של 3 חודשי הוצאות.', monthly: 0, priority: 1 });
    // 9. חודש חזק בהכנסות
    var ia = E.incomeAgent(state, month);
    if (ia.current && ia.min && ia.current > ia.min) tips.push({ id: 'surplus', notSaving: true, title: 'להעביר את העודף לחיסכון', body: 'ההכנסה החודש גבוהה ב-' + fmt(ia.current - ia.min) + ' מהחודש הנמוך שלכם. אם התקציב בנוי על החודש הנמוך, את ההפרש אפשר להעביר ישר ליעד.', monthly: round50(ia.current - ia.min) });
    tips.forEach(function (x) { x.monthly = Math.round(x.monthly / 1000) * 1000; }); // סכומים עגולים של 10 ₪
    tips.sort(function (a, b) { return (b.priority || 0) - (a.priority || 0) || b.monthly - a.monthly; });
    return { tips: tips, total: sum(tips, function (t) { return t.notSaving ? 0 : t.monthly; }), basedOn: n };
  }

  // ---------- יעדים ----------
  /* סוגים: save (חיסכון: target, saved), balance (יתרה בעו"ש: target עד deadline), limit (תקרת הוצאה חודשית: target, catId|null=הכול) */
  function goalStatus(state, g, today) {
    var month = monthOf(today);
    if (g.type === 'balance') {
      var b = state.bank && state.bank.balance != null ? state.bank.balance : null;
      var start = g.start != null ? g.start : Math.min(b || 0, g.target - 1), p = b == null ? 0 : b >= g.target ? 1 : Math.max(0, (b - start) / ((g.target - start) || 1));
      return { progress: Math.min(1, p), current: b, label: b == null ? 'הזינו יתרה בעו"ש' : b >= g.target ? 'הושג' : 'חסרים ' + fmt(g.target - b) + ' ליעד', done: b != null && b >= g.target, balance: true };
    }
    if (g.type === 'limit') {
      var spent = g.catId ? (E.spentByCat(state, month)[g.catId] || 0) : sum(E.activeTx(state, month), function (t) { return t.amount; });
      return { progress: g.target ? spent / g.target : 0, current: spent, label: spent > g.target ? 'חריגה של ' + fmt(spent - g.target) : 'נשארו ' + fmt(g.target - spent), done: false, over: spent > g.target, limit: true };
    }
    var saved = g.saved || 0, left = Math.max(0, (g.target || 0) - saved), monthsLeft = g.deadline ? Math.max(1, (+g.deadline.slice(0, 4) - +today.slice(0, 4)) * 12 + (+g.deadline.slice(5, 7) - +today.slice(5, 7))) : 0;
    return { progress: g.target ? saved / g.target : 0, current: saved, label: left ? 'חסרים ' + fmt(left) + (monthsLeft ? ' · ' + fmt(Math.ceil(left / monthsLeft / 100) * 100) + ' בחודש' : '') : 'הושג', done: !left };
  }

  // ---------- קבלות ----------
  function parseReceipt(text) {
    var lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var num = /(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+\.\d{1,2}|\d{2,5})/g, amount = null, best = 0;
    lines.forEach(function (l) {
      if (/סה"?כ|סה״כ|לתשלום|total|סך הכל|סכום/i.test(l) && !/מע"?מ|מע״מ|vat|הנחה|עודף|שולם במזומן/i.test(l)) {
        var m = l.match(num); if (m) { var v = E.toAg(m[m.length - 1]); if (v > best) { best = v; amount = v; } }
      }
    });
    if (amount == null) { // גיבוי: המספר העשרוני הגדול ביותר
      lines.forEach(function (l) { (l.match(/\d+[.,]\d{2}(?!\d)/g) || []).forEach(function (s) { var v = E.toAg(s.replace(',', '.')); if (v > (amount || 0) && v < 5000000) amount = v; }); });
    }
    var date = null; lines.some(function (l) { var m = l.match(/(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})/); if (m) date = E.parseDate(m[1]); return !!date; });
    var merchant = (lines.find(function (l) { return /[֐-׿a-zA-Z]{3}/.test(l) && !/קבלה|חשבונית|עוסק|ח\.?פ|טל|תאריך|receipt|invoice/i.test(l); }) || '').replace(/[^֐-׿a-zA-Z0-9 &'".-]/g, '').trim().slice(0, 40);
    return { amount: amount, date: date, merchant: merchant };
  }

  // ---------- מניעת כפילויות בין קבלה/הזנה ידנית לבין דוח האשראי ----------
  /* תנועה מהדוח עם סכום זהה (עד ₪1) ותאריך בטווח 4 ימים מתנועה ידנית/קבלה שעוד לא הותאמה = אותה הוצאה */
  function reconcile(existing, incoming) {
    var used = {}, matches = [], toAdd = [];
    incoming.forEach(function (n) {
      if (n.kind !== 'expense') { toAdd.push(n); return; }
      var hit = live(existing).find(function (x) {
        if (used[x.id] || !(x.source === 'manual' || x.source === 'receipt' || x.source === 'chat') || x.matchedKey) return false;
        if (Math.abs(Date.parse(x.date) - Date.parse(n.date)) > 4 * 864e5) return false;
        var diff = Math.abs(x.amount - n.amount), nc = n.catId || E.classify(n.desc).catId;
        var sameWord = E.merchantKey(x.desc).split(' ').some(function (w) { return w.length >= 3 && E.merchantKey(n.desc).indexOf(w) !== -1; });
        if (nc && x.catId && nc !== x.catId && !sameWord) return false; // "קפה" ₪50 הוא לא "פז" ₪50
        return diff === 0 ? (sameWord || !nc || !x.catId || nc === x.catId) : diff <= 100 && (sameWord || nc === x.catId);
      });
      if (hit) { used[hit.id] = 1; matches.push({ existing: hit, incoming: n }); } else toAdd.push(n);
    });
    return { toAdd: toAdd, matches: matches };
  }

  // ---------- המשגיח: בדיקת תקינות ----------
  function qaCheck(state, today) {
    var issues = [], month = monthOf(today), add = function (l, t, b, fix) { issues.push({ level: l, title: t, body: b, fix: fix }); };
    live(state.tx).forEach(function (t) {
      if (typeof t.amount !== 'number' || !isFinite(t.amount)) add('red', 'סכום לא תקין', '"' + t.desc + '" עם סכום שאינו מספר.', { type: 'tx', id: t.id });
      else if (Math.abs(t.amount) >= 5000000) add('amber', 'סכום חריג מאוד', '"' + t.desc + '": ' + fmt(t.amount) + '. אולי נקודה עשרונית שזזה?', { type: 'tx', id: t.id });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date || '')) add('red', 'תאריך לא תקין', '"' + t.desc + '".', { type: 'tx', id: t.id });
      else if (t.date > E.ymd(new Date(Date.parse(today) + 3 * 864e5)) && t.source !== 'planned') add('amber', 'תנועה עם תאריך עתידי', '"' + t.desc + '" ב-' + t.date + '.', { type: 'tx', id: t.id });
      if (t.catId && !E.catMap(state)[t.catId]) add('amber', 'קטגוריה שנמחקה', '"' + t.desc + '" משויך לקטגוריה שכבר לא קיימת.', { type: 'tx', id: t.id });
    });
    live(state.incomes).forEach(function (i) {
      if (!(i.amount > 0)) add('red', 'הכנסה לא תקינה', i.source + ' ב-' + E.monthName(i.month) + '.', { type: 'income', id: i.id });
      else if (i.amount > 10000000) add('amber', 'הכנסה גבוהה מאוד', i.source + ': ' + fmt(i.amount) + '. לבדוק שאין אפס מיותר.', { type: 'income', id: i.id });
    });
    // כפילות הכנסה: אותו מקור, אותו אדם, אותו חודש, פעמיים
    var seen = {}; live(state.incomes).forEach(function (i) { var k = i.month + i.who + i.source + i.amount; if (seen[k]) add('amber', 'הכנסה כפולה?', i.source + ' של ' + fmt(i.amount) + ' מופיעה פעמיים ב-' + E.monthName(i.month) + '.', { type: 'income', id: i.id }); seen[k] = 1; });
    live(state.categories).forEach(function (c) { if (c.budget < 0 || (c.budget && !isFinite(c.budget))) add('red', 'תקציב לא תקין', c.name + '.', { type: 'cat', id: c.id }); });
    live(state.fixed).forEach(function (f) { if (!f.amount || f.amount <= 0) add('amber', 'הוצאה קבועה בלי סכום', f.name + '.', { type: 'fixed', id: f.id }); });
    if (state.bank && state.bank.asOf && (Date.parse(today) - Date.parse(state.bank.asOf)) / 864e5 > 10) add('info', 'היתרה בבנק לא עודכנה ' + Math.round((Date.parse(today) - Date.parse(state.bank.asOf)) / 864e5) + ' ימים', 'התחזית מדויקת רק כשהיתרה עדכנית.', { type: 'bank' });
    var inc = E.incomeTotal(state, month), bud = E.budgetTotal(state);
    if (inc && bud > inc * 1.05) add('amber', 'התקציב גבוה מההכנסה', 'מתוקצב ' + fmt(bud) + ' מול הכנסה של ' + fmt(inc) + '.', { type: 'budget' });
    var pending = live(state.tx).filter(function (t) { return (t.kind === 'expense' || t.kind === 'refund') && !t.catId; }).length;
    if (pending) add('info', plural(pending, 'תנועה אחת בלי קטגוריה', 'תנועות בלי קטגוריה'), 'הדוח החודשי מדויק רק אחרי שעונים עליהן.', { type: 'questions' });
    return issues;
  }

  // ---------- הצ'יף: מריץ את כל הסוכנים ומחלק משימות ----------
  function chief(state, today) {
    var month = monthOf(today), tasks = [];
    var q = live(state.tx).filter(function (t) { return ((t.kind === 'expense' || t.kind === 'refund') && !t.catId) || (t.kind === 'income' && t.pendingIncome); }).length;
    var watch = E.watchdog(state, month, today), pay = E.paymentsAgent(state, month, today), inc = E.incomeAgent(state, month);
    var qa = qaCheck(state, today), cf = cashForecast(state, today), due = E.reportDue(state, today), adv = savingsAdvisor(state, month);
    if (!inc.current) tasks.push({ agent: 'income', pr: 9, text: 'להזין את המשכורות של החודש (אפשר גם משוערת)', go: 'income' });
    if (cf && cf.firstNegative) tasks.push({ agent: 'forecast', pr: 10, text: 'צפוי מינוס של ' + fmt(-cf.firstNegative.end) + ' בעו"ש בסוף ' + mName(cf.firstNegative.month, today), go: 'forecast' });
    if (!state.bank || state.bank.balance == null) tasks.push({ agent: 'forecast', pr: 6, text: 'להזין את היתרה בעו"ש כדי שאוכל לחזות את סוף החודש', go: 'bank' });
    if (due.due) tasks.push({ agent: 'report', pr: 8, text: 'הדוח של ' + E.monthName(due.month) + ' מחכה', go: 'report' });
    if (q) tasks.push({ agent: 'classify', pr: 7, text: plural(q, 'תנועה אחת מחכה לתשובה שלכם', 'תנועות מחכות לתשובה שלכם'), go: 'q' });
    var reds = watch.filter(function (a) { return a.level === 'red'; });
    if (reds.length) tasks.push({ agent: 'watch', pr: 8, text: plural(reds.length, 'קטגוריה אחת בחריגה', 'קטגוריות בחריגה') + ': ' + reds.slice(0, 2).map(function (a) { return a.title.split(':')[0]; }).join(', '), go: 'alerts' });
    if (pay.alerts.length) tasks.push({ agent: 'pay', pr: 6, text: plural(pay.alerts.length, 'תשלום קבוע אחד עוד לא ירד', 'תשלומים קבועים עוד לא ירדו'), go: 'fixed' });
    var qaRed = qa.filter(function (i) { return i.level !== 'info'; });
    if (qaRed.length) tasks.push({ agent: 'qa', pr: 7, text: 'המשגיח מצא ' + plural(qaRed.length, 'דבר אחד לתקן', 'דברים לתקן'), go: 'qa' });
    if (adv.tips[0] && adv.tips[0].monthly) tasks.push({ agent: 'advisor', pr: 4, text: 'אפשר לחסוך כ-' + fmt(adv.total) + ' בחודש. ההצעה הראשונה: ' + adv.tips[0].title, go: 'advisor' });
    tasks.sort(function (a, b) { return b.pr - a.pr; });
    var fc = E.forecast(state, month, today), headline;
    if (cf && cf.firstNegative) headline = 'שימו לב: התחזית מראה מינוס בעו"ש ב' + mName(cf.firstNegative.month, today) + '.';
    else if (reds.length) headline = 'החודש יש חריגה ב' + (reds.length === 1 ? 'קטגוריה אחת' : '-' + reds.length + ' קטגוריות') + ', אבל אפשר עוד לאזן.';
    else if (fc.income && fc.projectedBalance > 0) headline = 'החודש בכיוון טוב: צפוי עודף של ' + fmt(fc.projectedBalance) + '.';
    else headline = tasks.length ? (tasks.length === 1 ? 'יש משימה אחת פתוחה.' : 'יש ' + tasks.length + ' משימות פתוחות. הנה הסדר שלי.') : 'הכול מסודר. אין משימות פתוחות.';
    return { headline: headline, tasks: tasks, counts: { classify: q, watch: watch.length, pay: pay.alerts.length, income: inc.alerts.length, qa: qa.length, advisor: adv.tips.length, report: due.due ? 1 : 0 } };
  }

  // ---------- מוח הצ'אט ----------
  function plural(n, one, many) { return n === 1 ? one : n + ' ' + many; }
  function findCategory(state, text) {
    var t = E.norm(text), best = null, bl = 0;
    var has = function (n) { return t.indexOf(' ' + n) !== -1 || /[והבלמש]/.test('') || ['ו', 'ה', 'ב', 'ל', 'מ', 'ש'].some(function (p) { return t.indexOf(' ' + p + n) !== -1; }); };
    live(state.categories).forEach(function (c) {
      var parts = [c.name].concat(c.name.split(/[\s/:,]+/).filter(function (w) { return w.length >= 3 && !/^ו/.test(w) && !/ציבורית|משכנתא/.test(w); }));
      parts.forEach(function (p) { var n = E.norm(p).trim(); if (n && has(n) && n.length > bl) { bl = n.length; best = c; } });
    });
    var syn = { 'אוכל בחוץ': 'eatout', 'מסעדה': 'eatout', 'מסעדות': 'eatout', 'משלוח': 'eatout', 'משלוחים': 'eatout', 'פיצה': 'eatout', 'פיצות': 'eatout', 'קפה': 'eatout', 'המבורגר': 'eatout', 'סושי': 'eatout', 'שווארמה': 'eatout', 'ארוחה': 'eatout', 'סופר': 'grocery', 'קניות לבית': 'grocery', 'מכולת': 'grocery', 'יציאות': 'fun', 'בילוי': 'fun', 'בילויים': 'fun', 'סרט': 'fun', 'דלק': 'fuel', 'שכירות': 'rent', 'שכר דירה': 'rent', 'לימודים': 'study', 'ביגוד': 'clothes', 'בגדים': 'clothes', 'נעליים': 'clothes', 'חשמל': 'electric', 'מים': 'water', 'ארנונה': 'arnona', 'טלפון': 'phone', 'סלולר': 'phone', 'אינטרנט': 'phone', 'מינוי': 'subs', 'מינויים': 'subs', 'חניה': 'parking', 'מונית': 'transport', 'מוניות': 'transport', 'אוטובוס': 'transport', 'רכבת': 'transport', 'רכב': 'car', 'טסט': 'car', 'מוסך': 'car', 'מתנה': 'gifts', 'מתנות': 'gifts', 'תרופות': 'health', 'רופא': 'health', 'בריאות': 'health', 'מקרר': 'home', 'רהיטים': 'home', 'ביטוח': 'insurance' };
    Object.keys(syn).forEach(function (k) { var n = E.norm(k).trim(); if (has(n) && n.length > bl) { bl = n.length; best = E.catMap(state)[syn[k]] || best; } });
    return best;
  }
  // סכום: הגדול בטקסט ("2 פיצות ב-90" = 90), מקף אחרי אות הוא לא מינוס ("ב-320"), "אלף" מכפיל
  function parseAmount(text) {
    var s = String(text).replace(/(\d),(\d{3})/g, '$1$2'), re = /(^|[\s(])?(-)?(\d+(?:\.\d+)?)\s*(אלף|k\b)?/gi, m, best = null;
    while ((m = re.exec(s))) {
      var v = parseFloat(m[3]) * (m[4] ? 1000 : 1);
      if (m[2] && m[1] !== undefined) v = -v; // מינוס רק בתחילת מילה
      if (best == null || Math.abs(v) > Math.abs(best)) best = v;
    }
    return best == null ? null : Math.round(best * 100);
  }
  function whoIn(state, text) {
    var n = state.settings.names, t = E.norm(text);
    if (n.b && n.b !== 'הודיה' ? t.indexOf(E.norm(n.b).trim()) !== -1 : / [ול]?הודיה /.test(t)) return 'b';
    if (n.a && n.a !== 'אני' && t.indexOf(E.norm(n.a).trim()) !== -1) return 'a';
    if (/ (הוציאה|שילמה|קנתה|קיבלה|שלה) /.test(t)) return 'b';
    if (/ (שלנו|משותף|הוצאנו|שילמנו|קנינו) /.test(t)) return 'joint';
    if (/ (שלי|הוצאתי|שילמתי|קניתי|קיבלתי) /.test(t)) return 'a';
    return null;
  }
  function whoName(state, w) { var n = state.settings.names; return w === 'b' ? n.b : w === 'a' ? (n.a === 'אני' ? 'לך' : n.a) : 'לשניכם'; }
  var VERB_SPEND = 'הוצאתי|הוצאנו|הוציאה|הוציא|שילמתי|שילמנו|שילמה|שילם|קניתי|קנינו|קנתה|קנה|עלה לי|עלתה לי|עלו לי|עלה לנו';
  function extractDesc(t) {
    return t.replace(new RegExp(' [ובהלשמכ]{0,2}(' + VERB_SPEND + ') ', 'g'), ' ')
      .replace(/[ובל]?-?\s*\d[\d.,]*\s*(אלף|k)?\s*(₪|ש"ח|שקלים|שקל)?/gi, ' ')
      .replace(/ (היום|אתמול|בערך|רק|סה"כ|סך הכל|של|ל?הודיה|שלי|שלנו) /g, ' ')
      .replace(/^\s*(על|ב|ל)\s+/, ' ').replace(/\s+(על|ב|ל)\s*$/, ' ').replace(/\s+/g, ' ').replace(/^(על|ב|ל) /, '').trim();
  }

  /* מחזיר {reply, actions:[...], suggestions:[...]}. הפעולות מבוצעות דרך applyAction (גם במצב ה-AI). */
  function chatLocal(state, text, today, ctx) {
    var raw = String(text || '').trim();
    var t = ' ' + raw.replace(/[?!؟]+/g, ' ').replace(/\.(\s|$)/g, ' ').replace(/[,]\s/g, ' ').trim() + ' ';
    var month = monthOf(today), amt = parseAmount(t), cat = findCategory(state, t), words = raw.split(/\s+/).length;
    var R = function (reply, actions, sug) { return { reply: reply, actions: actions || [], suggestions: sug || [] }; };
    var has = function (re) { return new RegExp(' [ובהלשמכ]{0,2}(' + re + ') ').test(t); };
    ctx = ctx || {};
    // תשובה לשאלת "לאיזו קטגוריה?": רק אם זו באמת תשובה קצרה, לא בקשה חדשה
    if (ctx.pendingTx && cat && amt == null && words <= 4 && !has('כמה|תקציב|מה')) return R('סגור, סיווגתי ל' + cat.name + '.', [{ type: 'categorize', txId: ctx.pendingTx, catId: cat.id }]);
    if (has('בטל|תבטל|תמחק את האחרון|טעיתי|אחורה') && words <= 4) return R('', [{ type: 'undo' }]);
    if (has('תזכור|תזכרי|זכור|תרשום לעצמך')) { var fact = raw.replace(/.*?(תזכור|תזכרי|זכור|תרשום לעצמך)\s*(ש|כי)?/, '').trim(); return fact ? R('רשמתי לעצמי: "' + fact + '".', [{ type: 'remember', text: fact }]) : R('מה לזכור?'); }
    if (has('מה אתה זוכר|מה את זוכרת|מה זכרת|מה אתה יודע עלינו')) { var mem = live(state.memory || []); return R(mem.length ? 'מה שאני זוכר:\n' + mem.map(function (m) { return '• ' + m.text; }).join('\n') : 'עוד לא ביקשתם ממני לזכור משהו. כתבו "תזכור ש..."'); }
    if (/^ספר לי עוד/.test(raw)) {
      var tip = savingsAdvisor(state, month).tips.find(function (x) { return raw.indexOf(x.title) !== -1; });
      return R(tip ? tip.body + (tip.monthly ? ' אם תיישמו, זה בערך ' + fmt(tip.monthly) + ' בחודש, ' + fmt(tip.monthly * 12) + ' בשנה.' : '') + ' רוצים שאפתח לזה יעד?' : 'על מה לפרט? נסו "איפה אפשר לחסוך".', [], ['יעד 5,000 לקרן חירום']);
    }
    // יתרה / מינוס בחשבון
    if (amt != null && (has('יתרה|עו"ש|עוש|מינוס|אוברדרפט') || / בחשבון /.test(t)) && !has(VERB_SPEND + '|יעד|קיבלתי|חיוב|חשבונית|חשבון חשמל|חשבון מים')) {
      var b = has('מינוס|אוברדרפט') ? -Math.abs(amt) : amt;
      return R('עדכנתי: ' + (b < 0 ? 'מינוס של ' + fmt(-b) : 'יתרה של ' + fmt(b)) + ' בעו"ש, נכון להיום.', [{ type: 'setBalance', balance: b, asOf: today }], ['מה צפוי בסוף החודש?']);
    }
    // הכנסה (גם משוערת/עתידית)
    if (amt && has('משכורת|קיבלתי|קיבלה|קיבלנו|נכנס|נכנסה|נכנסו|בונוס|הכנסה|החזר מס|תשלום מהעבודה') && !has(VERB_SPEND + '|חשבון|חיוב|קנס|דוח')) {
      var expected = has('צפויה|צפוי|משוערת|משוער|תיכנס|ייכנס|אמורה|אמור|עתידית|הבא|הבאה');
      var im = has('חודש הבא') ? addMonths(month, 1) : month;
      var w = whoIn(state, t) || 'a', src = has('בונוס') ? 'בונוס' : has('החזר') ? 'החזר' : has('משכורת') ? 'משכורת' : 'הכנסה';
      return R('רשמתי ' + whoName(state, w) + ' ' + src + (expected ? ' משוערת' : '') + ' של ' + fmt(amt) + ' ב' + E.monthName(im) + '.', [{ type: 'addIncome', amount: amt, who: w, month: im, source: src, expected: expected }], ['מה צפוי בסוף החודש?']);
    }
    // תקציב
    if (amt && has('תקציב') && cat) return R('התקציב של ' + cat.name + ' עודכן ל-' + fmt(amt) + ' בחודש.', [{ type: 'setBudget', catId: cat.id, amount: amt }]);
    // יעד
    if (amt && has('יעד|לחסוך|חוסכים|לחסוך ל')) {
      var gm = raw.match(/\d[\d,.]*\s*(?:אלף)?\s*(?:₪|ש"ח|שקל|שקלים)?\s*(?:ל|עבור)\s*-?\s*([\u0590-\u05FF][\u0590-\u05FF ]{1,24})/);
      var gname = gm ? gm[1].trim() : 'יעד חיסכון';
      return R('פתחתי יעד "' + gname + '" של ' + fmt(amt) + '. כשתפקידו, כתבו לי "הפקדתי 500 ל' + gname + '".', [{ type: 'addGoal', name: gname, target: amt, goalType: 'save' }]);
    }
    if (amt && has('הפקדתי|הפקדנו|העברתי לחיסכון|שמתי בצד|חסכתי')) {
      var gl = live(state.goals).filter(function (x) { return !x.type || x.type === 'save'; });
      var g = gl.find(function (x) { return t.indexOf(x.name) !== -1; }) || gl[0];
      return g ? R('הוספתי ' + fmt(amt) + ' ליעד "' + g.name + '".', [{ type: 'deposit', goalId: g.id, amount: amt }]) : R('עוד אין יעד חיסכון. כתבו למשל "יעד 10,000 לחופשה".');
    }
    // הוצאה
    if (amt && has(VERB_SPEND)) {
      if (amt < 0) amt = -amt;
      var desc = extractDesc(t) || (cat ? cat.name : 'הוצאה');
      if (/^[בל]\S{3,}$/.test(desc) && (E.classify(desc.slice(1), state.rules).catId || /וולט|wolt/i.test(desc))) desc = desc.slice(1); // "בסופר" ← "סופר"
      var cls = E.classify(desc, state.rules), cid = cat ? cat.id : (cls.ask ? null : cls.catId);
      if (cls.ask && /יכול להיות/.test(cls.reason || '')) cid = null; // וולט: שואלים גם אם נמצאה מילה
      var date = has('אתמול') ? E.ymd(new Date(Date.parse(today) - 864e5)) : today;
      var w2 = whoIn(state, t) || 'joint';
      if (!cid) return R('רשמתי ' + fmt(amt) + ' על "' + desc + '". לאיזו קטגוריה זה שייך?', [{ type: 'addTx', amount: amt, desc: desc, date: date, who: w2, catId: null, ask: true }], (cls.options.length ? cls.options : ['grocery', 'eatout', 'home', 'misc']).map(function (id) { var c = E.catMap(state)[id]; return c ? c.name : null; }).filter(Boolean));
      var c2 = E.catMap(state)[cid], spent = (E.spentByCat(state, month)[cid] || 0) + amt;
      return R('רשמתי ' + fmt(amt) + ' על "' + desc + '" ב' + c2.name + '.' + (c2.budget ? (spent > c2.budget ? ' שימו לב: עברתם את התקציב ב-' + fmt(spent - c2.budget) + '.' : ' נשארו ' + fmt(c2.budget - spent) + ' מתוך ' + fmt(c2.budget) + ' החודש.') : ''), [{ type: 'addTx', amount: amt, desc: desc, date: date, who: w2, catId: cid }]);
    }
    // שאלות
    if (has('כמה נשאר|כמה הוצאנו|כמה הוצאתי|כמה יצא|כמה שילמנו|כמה הלך') && cat) {
      var s = E.spentByCat(state, month)[cat.id] || 0, cbud = E.budgetFor(cat, s);
      return R(cat.name + ' ב' + E.monthName(month) + ': הוצאתם ' + fmt(s) + (cbud ? ' מתוך ' + fmt(cbud) + '. ' + (s > cbud ? 'חריגה של ' + fmt(s - cbud) + '.' : 'נשארו ' + fmt(cat.budget - s) + '.') : '. אין לקטגוריה הזו תקציב. רוצים לקבוע? כתבו "תקציב ' + cat.name + ' 500".'));
    }
    if (has('צפי|סוף החודש|תחזית|מה יהיה|יהיה בחשבון|מצב החשבון')) {
      var cf = cashForecast(state, today);
      if (!cf) return R('כדי לחזות אני צריך את היתרה בעו"ש. כתבו למשל "יש לנו 4,500 בחשבון" או "אנחנו במינוס 1,200".');
      return R('לפי היתרה (' + fmt(state.bank.balance) + ') והמשכורות הצפויות:\n' + cf.months.map(function (x) { return '• סוף ' + E.monthName(x.month) + ': ' + fmt(x.end) + (x.incomeEstimated ? ' (הכנסה לפי החודש הנמוך)' : ''); }).join('\n') + (cf.firstNegative ? '\nשימו לב למינוס ב' + E.monthName(cf.firstNegative.month) + '.' : ''));
    }
    if (has('לחסוך|חיסכון|לקצץ|איפה אפשר|טיפ|טיפים')) {
      var adv = savingsAdvisor(state, month);
      return R(adv.tips.length ? 'שלושת המקומות שהכי שווה לבדוק:\n' + adv.tips.slice(0, 3).map(function (x, i) { return (i + 1) + '. ' + x.title + ': ' + x.body; }).join('\n') + (adv.total ? '\nבסך הכול אפשר לחסוך כ-' + fmt(adv.total) + ' בחודש.' : '') : 'צריך לפחות חודש של תנועות כדי שאוכל להמליץ.');
    }
    if (has('מה המצב|סיכום|איך אנחנו|תמונת מצב|מה קורה|מה נשמע')) {
      var fc = E.forecast(state, month, today), ch = chief(state, today);
      return R(ch.headline + '\nהכנסות ' + fmt(fc.income) + ', הוצאות עד עכשיו ' + fmt(fc.spent) + '.' + (ch.tasks.length ? '\nהדבר הראשון לטפל בו: ' + ch.tasks[0].text + '.' : ''), [], ['איפה אפשר לחסוך?', 'מה צפוי בסוף החודש?']);
    }
    if (has('עזרה|מה אתה יודע|מה אפשר|מה אתה יכול')) return R('אני יודע:\n• לרשום הוצאה: "קניתי בסופר ב-320"\n• לרשום משכורת, גם משוערת: "המשכורת של הודיה בחודש הבא בערך 8,500"\n• לעדכן יתרה: "אנחנו במינוס 1,500"\n• לשנות תקציב: "תקציב דלק 600"\n• לפתוח יעד: "יעד 12,000 לחופשה"\n• לענות: "כמה נשאר לאוכל בחוץ?", "מה המצב?", "איפה אפשר לחסוך?"\n• לזכור: "תזכור שבינואר יש חתונה"\n• לבטל את הפעולה האחרונה: "בטל"');
    if (words <= 3 && /^(שלום|היי|הי|הלו|בוקר טוב|ערב טוב|צהריים טובים|אהלן)/.test(raw)) return R('היי! מה נעשה היום? אפשר לכתוב לי "הוצאתי 80 על פיצה", "המשכורת של הודיה 9,000", "אנחנו במינוס 2,000" או "איפה אפשר לחסוך?"', [], ['מה המצב החודש?', 'איפה אפשר לחסוך?', 'מה צפוי בסוף החודש?']);
    return R('לא בטוח שהבנתי. נסו "הוצאתי 50 על קפה", "מה המצב?" או "עזרה".' + (ctx.aiOff ? ' (בהגדרות אפשר לחבר מוח AI חינמי, ואז אבין כל ניסוח.)' : ''), [], ['עזרה', 'מה המצב?']);
  }

  /* מבצע פעולה על המצב ומחזיר {ok, text, undo}. undo = פונקציה שמחזירה את המצב הקודם. משותף לצ'אט המקומי ולמצב ה-AI. */
  function applyAction(state, a, today) {
    var now = Date.now(), touch = function (o) { o.updatedAt = now; return o; };
    switch (a.type) {
      case 'addTx': {
        var amount = Math.round(a.amount); if (!(amount > 0)) return { ok: false, text: 'סכום לא תקין' };
        var tx = touch({ id: E.uid(), date: E.parseDate(a.date) || today, desc: String(a.desc || 'הוצאה').slice(0, 60), amount: amount, kind: 'expense', who: a.who || 'joint', source: a.source || 'chat', catId: a.catId && E.catMap(state)[a.catId] ? a.catId : null, askReason: a.ask ? 'נרשם בצ\'אט' : '' });
        tx.month = monthOf(tx.date); state.tx.push(tx);
        return { ok: true, txId: tx.id, undo: function () { tx.deleted = true; touch(tx); } };
      }
      case 'categorize': { var t = state.tx.find(function (x) { return x.id === a.txId; }); if (!t || !E.catMap(state)[a.catId]) return { ok: false }; var prev = t.catId; t.catId = a.catId; t.askReason = ''; touch(t); return { ok: true, undo: function () { t.catId = prev; touch(t); } }; }
      case 'addIncome': { if (!(a.amount > 0)) return { ok: false, text: 'סכום לא תקין' }; var inc = touch({ id: E.uid(), month: a.month || monthOf(today), amount: Math.round(a.amount), who: a.who || 'a', source: a.source || 'משכורת', expected: !!a.expected }); state.incomes.push(inc); return { ok: true, undo: function () { inc.deleted = true; touch(inc); } }; }
      case 'setBalance': { var pb = state.bank ? Object.assign({}, state.bank) : null; state.bank = { balance: Math.round(a.balance), asOf: a.asOf || today, updatedAt: now }; return { ok: true, undo: function () { state.bank = pb; } }; }
      case 'setBudget': { var c = E.catMap(state)[a.catId]; if (!c || !(a.amount >= 0)) return { ok: false }; var pv = c.budget, pe = c.every; c.budget = Math.round(a.amount); if (a.every) c.every = a.every > 1 ? a.every : undefined; touch(c); return { ok: true, undo: function () { c.budget = pv; c.every = pe; touch(c); } }; }
      case 'addGoal': { var g = touch({ id: E.uid(), name: String(a.name || 'יעד').slice(0, 40), target: Math.round(a.target || 0), saved: Math.round(a.saved || 0), type: a.goalType || 'save', catId: a.catId || null, deadline: a.deadline || null }); state.goals.push(g); return { ok: true, undo: function () { g.deleted = true; touch(g); } }; }
      case 'deposit': { var gg = state.goals.find(function (x) { return x.id === a.goalId; }); if (!gg) return { ok: false }; gg.saved = (gg.saved || 0) + Math.round(a.amount); touch(gg); return { ok: true, undo: function () { gg.saved -= Math.round(a.amount); touch(gg); } }; }
      case 'remember': { state.memory = state.memory || []; var m = { id: E.uid(), text: String(a.text).slice(0, 200), t: now, updatedAt: now }; state.memory.push(m); return { ok: true, undo: function () { m.deleted = true; m.updatedAt = Date.now(); } }; }
      case 'forget': { var mm = live(state.memory || []).find(function (x) { return x.text.indexOf(a.text) !== -1; }); if (!mm) return { ok: false }; mm.deleted = true; mm.updatedAt = now; return { ok: true }; }
      case 'moveMonth': { // תיקון: כל מה שנרשם בחודש אחד עובר לחודש אחר (תנועות, הכנסות או שניהם)
        if (!/^\d{4}-\d{2}$/.test(a.from || '') || !/^\d{4}-\d{2}$/.test(a.to || '') || a.from === a.to) return { ok: false, text: 'חודש לא תקין' };
        var what = a.what || 'all', moved = [];
        if (what !== 'incomes') state.tx.forEach(function (t) { if (!t.deleted && t.month === a.from) moved.push(t); });
        if (what !== 'tx') state.incomes.forEach(function (i) { if (!i.deleted && i.month === a.from) moved.push(i); });
        if (!moved.length) return { ok: false, text: 'אין מה להעביר ב-' + E.monthName(a.from) };
        moved.forEach(function (o) { o.month = a.to; touch(o); });
        return { ok: true, count: moved.length, undo: function () { var t2 = Date.now(); moved.forEach(function (o) { o.month = a.from; o.updatedAt = t2; }); } };
      }
      case 'deleteTx': { var d = state.tx.find(function (x) { return x.id === a.txId; }); if (!d) return { ok: false }; d.deleted = true; touch(d); return { ok: true, undo: function () { d.deleted = false; touch(d); } }; }
    }
    return { ok: false, text: 'פעולה לא מוכרת' };
  }

  // סיכום מצב קומפקטי למוח ה-AI (בלי פרטים מזהים מעבר לשמות שהזנתם)
  function aiContext(state, today) {
    var month = monthOf(today), fc = E.forecast(state, month, today), spent = E.spentByCat(state, month), cf = cashForecast(state, today);
    return {
      today: today, names: state.settings.names, month: month,
      income: fc.income, spent: fc.spent, projectedEndOfMonth: fc.projectedBalance, bank: state.bank || null,
      forecast: cf ? cf.months.map(function (x) { return { month: x.month, end: x.end }; }) : null,
      categories: live(state.categories).map(function (c) { return { id: c.id, name: c.name, budget: E.budgetFor(c, spent[c.id] || 0), monthlyBudget: c.budget || 0, billedEveryMonths: c.every || 1, spent: spent[c.id] || 0 }; }),
      jobs: live(state.jobs || []).map(function (j) { return { who: j.who, name: j.name, type: j.type, rate: j.rate, units: j.units, extra: j.extra || 0, payDay: j.payDay, monthlyEstimate: E.jobEstimate(j) }; }),
      fixed: live(state.fixed).map(function (f) { return { name: f.name, amount: f.amount }; }),
      debts: live(state.debts).map(function (d) { return { name: d.name, balance: d.balance, monthly: d.monthly }; }),
      goals: live(state.goals).map(function (g) { return { id: g.id, name: g.name, type: g.type || 'save', target: g.target, saved: g.saved || 0 }; }),
      recentTx: E.activeTx(state, month).slice(-25).map(function (t) { return { id: t.id, date: t.date, desc: t.desc, amount: t.amount, catId: t.catId }; }),
      memory: live(state.memory || []).map(function (m) { return m.text; }),
      alerts: E.watchdog(state, month, today).slice(0, 6).map(function (a) { return a.title; }),
      savingTips: savingsAdvisor(state, month).tips.slice(0, 4).map(function (x) { return x.title + ': ' + x.body; })
    };
  }

  /* תחזית מול תקרת עוסק פטור, מועבר מ-scripts/threshold.py של הסקיל Shekel (MIT). בשקלים, לא באגורות.
     לכל חודש שנשאר: הגבוה מבין החוזה של אותו חודש לבין הקצב הרץ. התחזית קובעת, לא האחוז. */
  var PATUR_CEILING = { 2024: 120000, 2025: 120000, 2026: 122833 }; // knowledge/osek.md, טבלת figures
  function osekCeiling(o) {
    var year = o.year, ytd = +o.ytd || 0, month = +o.month, open = +o.openMonth || 1, past = +o.pastOneOffs || 0;
    var ceiling = PATUR_CEILING[year];
    if (!ceiling) return { error: 'אין תקרה לשנת ' + year + '. בדקו באתר רשות המסים.' };
    if (!(month >= 1 && month <= 12) || open < 1 || open > month) return { error: 'חודש לא תקין' };
    if (past > ytd) return { error: 'החד-פעמיים לא יכולים לעבור את ההכנסה עד היום' };
    var byMonth = {};
    (o.contracts || []).forEach(function (c) { if (c.month >= month && c.month <= 12) byMonth[c.month] = (byMonth[c.month] || 0) + (+c.amount || 0); });
    var rate = o.noMoreWork ? 0 : o.rate != null ? +o.rate : (ytd - past) / (month - open + 1);
    var total = ytd + (byMonth[month] || 0) + (o.oneOffs || []).reduce(function (a, b) { return a + (+b || 0); }, 0), crossing = total > ceiling ? month : null;
    for (var m = month + 1; m <= 12; m++) { total += Math.max(byMonth[m] || 0, rate); if (crossing == null && total > ceiling) crossing = m; }
    var r1 = function (x) { return Math.round(x * 10) / 10; };
    return { year: year, ceiling: ceiling, ytd: ytd, ytdPct: r1(ytd / ceiling * 100), runRate: Math.round(rate * 100) / 100, projection: Math.round(total * 100) / 100,
      projectionPct: r1(total / ceiling * 100), crossingMonth: crossing, dutyLive: total > ceiling, partialYear: open > 1,
      note: total > ceiling ? 'חובת ההודעה חלה כבר עכשיו: התחזית עוברת את התקרה, גם אם הכסף עוד לא הגיע. שינוי הסיווג לפני התשלום שחוצה.' : 'אין צורך בפעולה כרגע, רק מעקב.' };
  }

  var api = { osekCeiling: osekCeiling, plural: plural, cashForecast: cashForecast, savingsAdvisor: savingsAdvisor, goalStatus: goalStatus, parseReceipt: parseReceipt, reconcile: reconcile, qaCheck: qaCheck, chief: chief, chatLocal: chatLocal, applyAction: applyAction, aiContext: aiContext, findCategory: findCategory, parseAmount: parseAmount };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Agents = api;
})(this);
