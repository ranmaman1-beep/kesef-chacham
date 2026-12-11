// בדיקה עצמית למנוע: node test.js
const E = require('./engine.js'), assert = require('assert');

// כסף ותאריכים
assert.strictEqual(E.toAg('1,234.50'), 123450);
assert.strictEqual(E.toAg('₪ 89.9-'), -8990);
assert.strictEqual(E.toAg('(12)'), -1200);
assert.strictEqual(E.toAg('abc'), null);
assert.strictEqual(E.parseDate('03/11/26'), '2026-11-03');
assert.strictEqual(E.parseDate('3.11.2026'), '2026-11-03');
assert.strictEqual(E.parseDate(46329), '2026-11-03'); // מספר סידורי של אקסל
assert.strictEqual(E.addMonths('2026-01', -1), '2025-12');

// סיווג: ההתאמה הארוכה מנצחת, דו-משמעי שואל, כלל נלמד גובר
assert.strictEqual(E.classify('שופרסל דיל 123').catId, 'grocery');
assert.strictEqual(E.classify('סופר-פארם רמת גן').catId, 'pharm');
assert.strictEqual(E.classify('רמי לוי תקשורת').catId, 'phone');
assert.strictEqual(E.classify('פז אקספרס').catId, 'fuel');
const w = E.classify('WOLT וולט תל אביב');
assert.strictEqual(w.catId, null); assert.ok(w.ask); assert.deepStrictEqual(w.options.slice(0, 2), ['eatout', 'grocery']);
const rules = { [E.merchantKey('שופרסל דיל 999')]: { catId: 'home' } };
assert.strictEqual(E.classify('שופרסל דיל 123', rules).catId, 'home');
assert.ok(E.classify('עסק לא מוכר בעמ').ask);
assert.strictEqual(E.classify('עסק לא מוכר', {}, 'מסעדות').catId, 'eatout');

// ייבוא דוח אשראי: שורות פתיחה, כותרת, תשלומים, כפילויות, שורת סה"כ
const credit = [
  ['פירוט עסקאות לכרטיס 1234'], [],
  ['תאריך עסקה', 'שם בית העסק', 'סכום עסקה', 'סכום חיוב', 'פירוט נוסף'],
  ['01/11/2026', 'שופרסל דיל', '250.00', '250.00', ''],
  ['02/11/2026', 'ארומה', '18', '18', ''],
  ['02/11/2026', 'ארומה', '18', '18', ''],
  ['15/08/2026', 'KSP מחשבים', '3,000', '250', 'תשלום 4 מתוך 12'],
  ['05/11/2026', 'וולט', '120', '120', ''],
  ['', 'סה"כ', '', '638', '']
];
const det = E.detectColumns(credit);
assert.ok(det); assert.strictEqual(det.headerRow, 2);
let r = E.rowsToTransactions(credit, Object.assign({ kind: 'credit', who: 'a', rules: {} }, det));
assert.strictEqual(r.txs.length, 5, 'two identical coffees both kept');
const ksp = r.txs.find(t => t.desc.includes('KSP'));
assert.strictEqual(ksp.amount, 25000); assert.strictEqual(ksp.month, '2026-11'); assert.deepStrictEqual(ksp.installment, { n: 4, of: 12 });
assert.strictEqual(r.txs.find(t => t.desc === 'וולט').catId, null);
const keys = new Set(r.txs.map(t => t.key));
assert.strictEqual(E.rowsToTransactions(credit, Object.assign({ kind: 'credit', existingKeys: keys }, det)).txs.length, 0, 're-import adds nothing');

// דוח בנק: חובה/זכות, חיוב כרטיס = התחשבנות, משכורת = הכנסה
const bank = [
  ['תאריך', 'תיאור הפעולה', 'חובה', 'זכות', 'יתרה'],
  ['10/11/2026', 'ישראכרט', '4,200', '', ''],
  ['01/11/2026', 'משכורת', '', '9,500', ''],
  ['03/11/2026', 'עיריית תל אביב', '480', '', '']
];
const bd = E.detectColumns(bank);
r = E.rowsToTransactions(bank, Object.assign({ kind: 'bank', rules: {} }, bd));
assert.deepStrictEqual(r.txs.map(t => t.kind), ['settlement', 'income', 'expense']);
assert.strictEqual(r.txs[2].catId, 'arnona');
assert.strictEqual(r.balance, null, 'empty balance column gives no balance');

// דוח בנק עם יתרה, ממוין מהחדש לישן: היתרה העדכנית = השורה הראשונה של היום האחרון
const bank2 = [
  ['תאריך', 'תיאור הפעולה', 'חובה', 'זכות', 'יתרה בש"ח'],
  ['09/12/2026', 'העברה לדני', '300', '', '-1,840.00'],
  ['09/12/2026', 'מסעדה', '160', '', '-1,540.00'],
  ['01/12/2026', 'משכורת', '', '9,500', '1,200.00']
];
r = E.rowsToTransactions(bank2, Object.assign({ kind: 'bank', rules: {}, account: 'עו"ש' }, E.detectColumns(bank2)));
assert.deepStrictEqual(r.balance, { balance: -184000, asOf: '2026-12-09' });
assert.strictEqual(r.txs[0].account, 'עו"ש');
assert.strictEqual(r.txs[0].kind, 'expense', 'outgoing transfer is shown as an expense');

// דוח אשראי עם תאריך חיוב לפני תאריך עסקה: התאריך הוא של העסקה
const credit2 = [['תאריך חיוב', 'תאריך עסקה', 'שם בית העסק', 'סכום חיוב'], ['10/12/2026', '03/11/2026', 'ארומה', '18']];
const cd2 = E.detectColumns(credit2);
assert.strictEqual(E.rowsToTransactions(credit2, Object.assign({ kind: 'credit', rules: {} }, cd2)).txs[0].date, '2026-11-03');
const credit3 = [['תאריך חיוב', 'שם בית העסק', 'סכום חיוב'], ['10/12/2026', 'ארומה', '18']];
assert.strictEqual(E.detectColumns(credit3).map.date, 0, 'billing date is the fallback');
// פועלים: כמה טבלאות בגיליון אחד, הכותרת הנכונה היא זו שיש מתחתיה תנועות; טבלת דולר מדלגים
const poalim = [['שם כרטיס', 'חיוב קרוב', 'חיוב לתאריך'], ['8104', 100, 46365],
  ['שם כרטיס', 'חיוב לתאריך', 'תאריך', 'שם בית עסק', "סכום חיוב בש''ח"], ['8104', 46365, 46363, 'WOLT', 75.92], ['8104', 46365, 46360, 'פז גז', 24.08],
  ['שם כרטיס', 'חיוב לתאריך', 'תאריך', 'שם בית עסק', 'סכום קנייה', 'מטבע', 'סכום חיוב בדולר'], ['8104', 46365, 46361, 'AMAZON', 10, 'USD', 10],
  ['שם כרטיס', 'חיוב לתאריך', 'תאריך', 'שם בית עסק', 'סכום קנייה', 'מטבע', 'סכום חיוב ביורו']];
const pd = E.detectColumns(poalim);
assert.strictEqual(pd.headerRow, 2, 'header with the most rows');
assert.strictEqual(pd.map.date, 2, 'purchase date, not "חיוב לתאריך"');
const pr = E.rowsToTransactions(poalim, { kind: 'credit', map: pd.map, headerRow: pd.headerRow, rules: [] });
assert.deepStrictEqual(pr.txs.map(t => [t.date, t.amount, t.account]), [['2026-12-07', 7592, 'כרטיס 8104'], ['2026-12-04', 2408, 'כרטיס 8104']]);
assert.deepStrictEqual(pr.needRates, ['USD'], 'dollar table waits for a rate');
assert.ok(pr.txs.every(t => t.month === '2026-11'), 'billed 9/12 = November budget month');
const pr2 = E.rowsToTransactions(poalim, { kind: 'credit', map: pd.map, headerRow: pd.headerRow, rules: [], rates: { USD: 3.5 } });
assert.deepStrictEqual(pr2.txs.map(t => t.amount), [7592, 2408, 3500], 'USD 10 at 3.5 = 35 ILS');
assert.deepStrictEqual(pr2.txs[2].fx, { cur: 'USD', orig: 1000, rate: 3.5 });
// מקס: עמודת "מטבע חיוב" לכל שורה
const mx = [['תאריך עסקה', 'שם בית העסק', 'סכום חיוב', 'מטבע חיוב', 'תאריך חיוב'], ['05/11/2026', 'NETFLIX', '12.5', '$', '10/12/2026'], ['06/11/2026', 'שופרסל', '100', '₪', '10/12/2026']];
const md = E.detectColumns(mx);
assert.deepStrictEqual(E.rowsToTransactions(mx, { kind: 'credit', map: md.map, headerRow: md.headerRow, rules: [], rates: { USD: 3.3 } }).txs.map(t => [t.month, t.amount]), [['2026-11', 4125], ['2026-11', 10000]]);
// ישראכרט: "לחיוב ב-10.12" בראש הדוח, וטבלת "חיוב מחוץ למועד" עם תאריך חיוב לכל שורה
const isr = [['קורפוריט - 1735', '', '₪ 500'], ['על שם הודיה', '', 'לחיוב ב-10.12'], ['תאריך רכישה', 'שם בית עסק', 'סכום עסקה', 'מטבע עסקה', 'סכום חיוב', 'מטבע חיוב', 'פירוט נוסף'],
  ['08.12.26', 'קפה שלו', 14, '₪', 14, '₪', ''], ['19.11.26', 'רהיטים', 1425, '₪', 1425, '₪', 'תשלום 1 מתוך 4'],
  ['עסקאות בחיוב מחוץ למועד'], ['תאריך רכישה', 'שם בית עסק', 'סכום עסקה', 'מטבע עסקה', 'סכום חיוב', 'מטבע חיוב', 'פירוט נוסף', 'חיוב בחשבון הבנק'],
  ['09.10.26', 'REMA 1000', 129.7, 'kr', 59.51, '₪', 'בוצע בחו"ל', '02.12.26']];
const isd = E.detectColumns(isr), isres = E.rowsToTransactions(isr, { kind: 'credit', reportDay: 10, map: isd.map, headerRow: isd.headerRow, rules: [] });
assert.deepStrictEqual(isres.txs.map(t => [t.billDate, t.month, t.amount]), [['2026-12-10', '2026-11', 1400], ['2026-12-10', '2026-11', 142500], ['2026-12-02', '2026-11', 5951]]);
assert.deepStrictEqual(isres.txs[1].installment, { n: 1, of: 4 });
// PDF של עו"ש: פריטים לפי מיקום -> טבלה
const pdf = E.pdfRows([[{ x: 520, y: 600, w: 30, str: 'תאריך' }, { x: 460, y: 600, w: 30, str: 'פעולה' }, { x: 240, y: 600, w: 25, str: 'חובה' }, { x: 180, y: 600, w: 25, str: 'זכות' }, { x: 95, y: 600, w: 40, str: 'יתרה בש"ח' },
  { x: 528, y: 580, w: 45, str: '09/12/2026' }, { x: 460, y: 580, w: 30, str: 'משכורת' }, { x: 170, y: 580, w: 40, str: '5,900.00' }, { x: 100, y: 580, w: 50, str: '₪1,361.71' }, { x: 12, y: 575, w: 8, str: '##' },
  { x: 529, y: 560, w: 45, str: '07/12/2026' }, { x: 428, y: 560, w: 60, str: 'פלאפון תקשורת' }, { x: 247, y: 560, w: 25, str: '42.89' }, { x: 97, y: 560, w: 55, str: '₪-4,538.29' }]]);
const pdd = E.detectColumns(pdf), pres = E.rowsToTransactions(pdf, { kind: 'bank', reportDay: 10, map: pdd.map, headerRow: pdd.headerRow, rules: [] });
assert.deepStrictEqual(pres.txs.map(t => t.month), ['2026-11', '2026-11'], 'bank month runs 10th to 9th: 9/12 and 7/12 are November');
assert.deepStrictEqual(pres.txs.map(t => [t.kind, t.amount]), [['income', -590000], ['expense', 4289]]);
assert.deepStrictEqual(pres.balance, { balance: 136171, asOf: '2026-12-09' });

// סוכנים
const s = E.emptyState();
s.categories.find(c => c.id === 'eatout').budget = 100000;
s.incomes.push({ id: 'i1', month: '2026-11', amount: 1000000 });
s.fixed.push({ id: 'f1', name: 'שכר דירה', catId: 'rent', amount: 500000, dueDay: 1, match: 'בעל הבית' });
s.tx.push({ id: 't1', month: '2026-11', date: '2026-11-04', desc: 'מסעדה', amount: 130000, kind: 'expense', catId: 'eatout' });
s.tx.push({ id: 't2', month: '2026-11', date: '2026-11-05', desc: 'קפה', amount: 2000, kind: 'expense', catId: 'eatout' });
s.tx.push({ id: 't3', month: '2026-11', date: '2026-11-06', desc: 'קפה', amount: 2000, kind: 'expense', catId: 'eatout' });
const al = E.watchdog(s, '2026-11', '2026-11-30');
assert.ok(al.some(a => a.level === 'red' && a.catId === 'eatout'), 'over budget');
assert.ok(!al.some(a => a.title.startsWith('חיוב כפול')), 'small duplicate under ₪20 ignored');
const pay = E.paymentsAgent(s, '2026-11', '2026-11-20');
assert.strictEqual(pay.unpaidTotal, 500000); assert.ok(pay.alerts.length === 1);
const rep = E.monthlyReport(s, '2026-11');
assert.strictEqual(rep.balance, 1000000 - 134000);
assert.ok(rep.notes.some(n => n.level === 'red'));
assert.deepStrictEqual(E.reportDue(s, '2026-12-10'), { due: true, month: '2026-11' });
assert.strictEqual(E.reportDue(s, '2026-12-09').due, false);

// מיזוג בין טלפונים
const a = E.emptyState(), b = E.emptyState();
a.tx.push({ id: 'x', desc: 'ישן', updatedAt: 1 }); b.tx.push({ id: 'x', desc: 'חדש', updatedAt: 2 }, { id: 'y', desc: 'רק אצלה', updatedAt: 1 });
const m = E.merge(a, b).state;
assert.strictEqual(m.tx.length, 2); assert.strictEqual(m.tx.find(t => t.id === 'x').desc, 'חדש');

{ const s = E.emptyState(); const ar = s.categories.find(c => c.id === 'arnona'); ar.budget = 35500; ar.every = 2;
  s.tx.push({ id: 'ar1', month: '2026-11', date: '2026-11-17', amount: 70990, kind: 'expense', catId: 'arnona' });
  assert.ok(!E.watchdog(s, '2026-11', '2026-12-10').some(a => a.catId === 'arnona'), 'bi-monthly 709.90 is within 2 x 355');
  ar.every = undefined; assert.ok(E.watchdog(s, '2026-11', '2026-12-10').some(a => a.catId === 'arnona' && a.level === 'red'), 'monthly: overrun'); }
console.log('engine OK');

// ---------- שכבת הסוכנים ----------
const A = require('./agents.js');
const T = '2026-12-08';
const s2 = E.emptyState(); s2.settings.names = { a: 'רן', b: 'הודיה' };
// צ'אט: הוצאה, הכנסה משוערת, יתרה במינוס, תקציב, יעד, ביטול
let r2 = A.chatLocal(s2, 'הוצאתי 80 על פיצה', T);
assert.strictEqual(r2.actions[0].type, 'addTx'); assert.strictEqual(r2.actions[0].amount, 8000); assert.strictEqual(r2.actions[0].catId, 'eatout');
r2 = A.chatLocal(s2, 'המשכורת של הודיה בחודש הבא בערך 8,500', T);
assert.deepStrictEqual([r2.actions[0].type, r2.actions[0].who, r2.actions[0].amount, r2.actions[0].expected, r2.actions[0].month], ['addIncome', 'b', 850000, true, '2027-01']);
r2 = A.chatLocal(s2, 'יש לנו מינוס 1,500 בחשבון', T);
assert.strictEqual(r2.actions[0].balance, -150000);
r2 = A.chatLocal(s2, 'תקציב דלק 600', T); assert.deepStrictEqual([r2.actions[0].catId, r2.actions[0].amount], ['fuel', 60000]);
r2 = A.chatLocal(s2, 'יעד 12,000 לחופשה', T); assert.strictEqual(r2.actions[0].target, 1200000);
r2 = A.chatLocal(s2, 'קניתי בוולט ב-120', T); assert.strictEqual(r2.actions[0].catId, null, 'wolt asks');
assert.strictEqual(A.chatLocal(s2, 'בטל', T).actions[0].type, 'undo');
// applyAction + undo
const res2 = A.applyAction(s2, { type: 'addTx', amount: 5000, desc: 'קפה', catId: 'eatout' }, T);
assert.ok(res2.ok); assert.strictEqual(E.activeTx(s2, '2026-12').length, 1); res2.undo(); assert.strictEqual(E.activeTx(s2, '2026-12').length, 0);
A.applyAction(s2, { type: 'setBalance', balance: -150000 }, T);
// תחזית: יתרה + משכורת צפויה - קבועה שלא ירדה
s2.incomes.push({ id: 'e1', month: '2026-12', amount: 900000, who: 'a', expected: true });
s2.fixed.push({ id: 'r', name: 'שכר דירה', catId: 'rent', amount: 500000, dueDay: 1, match: 'בעל הבית' });
const cf = A.cashForecast(s2, T);
assert.strictEqual(cf.months[0].end, -150000 + 900000 - 500000);
assert.strictEqual(cf.months.length, 4);
// קבלה
const rc = A.parseReceipt('סופר השכונה בע"מ\nח.פ 51234567\n12/12/2026\nחלב 6.90\nלחם 12.50\nמע"מ 3.30\nסה"כ לתשלום 19.40');
assert.deepStrictEqual(rc, { amount: 1940, date: '2026-12-12', merchant: 'סופר השכונה בע"מ' });
// מניעת כפילויות: קבלה + שורת אשראי של אותה קנייה
const ex = [{ id: 'm1', source: 'receipt', amount: 1940, date: '2026-12-12', kind: 'expense' }];
const rec = A.reconcile(ex, [{ kind: 'expense', amount: 1940, date: '2026-12-13', desc: 'סופר השכונה' }, { kind: 'expense', amount: 5000, date: '2026-12-13', desc: 'אחר' }]);
assert.strictEqual(rec.matches.length, 1); assert.strictEqual(rec.toAdd.length, 1);
// משגיח + צ'יף + יועץ
s2.tx.push({ id: 'bad', desc: 'שגוי', amount: NaN, date: '2026-12-01', month: '2026-12', kind: 'expense' });
assert.ok(A.qaCheck(s2, T).some(i => i.title === 'סכום לא תקין'));
const ch = A.chief(s2, T); assert.ok(ch.tasks.length && ch.headline);
assert.ok(Array.isArray(A.savingsAdvisor(s2, '2026-12').tips));
// יעד יתרה
assert.strictEqual(A.goalStatus(s2, { type: 'balance', target: 0 }, T).done, false);
// מקומות עבודה: הערכה חודשית ושימוש בתחזית
assert.strictEqual(E.jobEstimate({ type: 'hourly', rate: 5000, units: 160, extra: 30000 }), 830000);
assert.strictEqual(E.jobEstimate({ type: 'global', rate: 900000 }), 900000);
const s3 = E.emptyState(); s3.bank = { balance: 0, asOf: T };
s3.jobs.push({ id: 'j1', who: 'a', type: 'global', rate: 900000, payDay: 20 }, { id: 'j2', who: 'b', type: 'shift', rate: 40000, units: 10, payDay: 5 });
const cf3 = A.cashForecast(s3, T);
assert.strictEqual(cf3.months[0].end, 900000, 'only the job paid later this month counts now');
assert.strictEqual(cf3.months[1].income, 1300000); assert.strictEqual(cf3.months[1].incomeSource, 'jobs');
s3.incomes.push({ id: 'i9', who: 'b', month: '2027-01', amount: 500000 });
assert.strictEqual(A.cashForecast(s3, T).months[1].income, 1400000, 'entered income replaces that person job estimate');
{ const s = E.emptyState(); s.tx.push({ id: 't', month: '2026-12' }); s.incomes.push({ id: 'i', month: '2026-12' });
  const r = A.applyAction(s, { type: 'moveMonth', from: '2026-12', to: '2026-11' }, '2026-12-10');
  assert.ok(r.ok && r.count === 2 && s.tx[0].month === '2026-11' && s.incomes[0].month === '2026-11'); r.undo(); assert.strictEqual(s.tx[0].month, '2026-12'); }
{ const s = E.emptyState(); s.bank = { balance: 140478, asOf: '2026-12-09' }; s.tx.push({ id: 'c', month: '2026-11', source: 'credit', kind: 'expense', amount: 1153522 });
  assert.strictEqual(A.cashForecast(s, '2026-12-10').months[0].end, 140478 - 1153522, 'balance from 9/12 does not include the card charge of 10/12');
  s.bank.asOf = '2026-12-10'; assert.strictEqual(A.cashForecast(s, '2026-12-10').months[0].end, 140478, 'balance from the 10th already includes it'); }
{ // חיוב של 1,221.80 ב-2/12 בעו"ש = הקניות של אוקטובר פחות החזר; לא מורידים אותן שוב בתחזית
  const s = E.emptyState(); s.bank = { balance: 140478, asOf: '2026-12-09' };
  s.tx.push({ id: 'a1', month: '2026-11', date: '2026-10-05', source: 'credit', kind: 'expense', amount: 123033, account: 'מצר' },
    { id: 'a2', month: '2026-11', date: '2026-11-24', source: 'credit', kind: 'refund', amount: -853, account: 'מצר' },
    { id: 'b1', month: '2026-11', date: '2026-11-20', source: 'credit', kind: 'expense', amount: 500000, account: 'רן', billDate: '2026-12-10' },
    { id: 's1', month: '2026-11', date: '2026-12-02', source: 'bank', kind: 'settlement', amount: 122180 });
  assert.strictEqual(E.matchSettlements(s), 2, 'two card tx paid by the 2/12 charge');
  assert.ok(s.tx[0].paidBy === 's1' && !s.tx[2].paidBy);
  assert.strictEqual(A.cashForecast(s, '2026-12-10').months[0].end, 140478 - 500000, 'only the unpaid statement (billed 10/12) comes off'); }
{ // אותם מספרים כמו python3 shekel/scripts/threshold.py
  const r = A.osekCeiling({ year: 2026, ytd: 95000, month: 7, rate: 14000 });
  assert.strictEqual(r.projection, 165000); assert.strictEqual(r.crossingMonth, 9); assert.strictEqual(r.dutyLive, true);
  const r2 = A.osekCeiling({ year: 2026, ytd: 60000, month: 6 });
  assert.strictEqual(r2.runRate, 10000); assert.strictEqual(r2.projection, 120000); assert.strictEqual(r2.dutyLive, false);
  assert.ok(A.osekCeiling({ year: 2030, ytd: 1, month: 1 }).error); }
console.log('agents OK');
