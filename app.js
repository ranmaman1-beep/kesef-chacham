/* כסף חכם: ממשק. כל הלוגיקה הפיננסית ב-engine.js. טקסט מדוחות נכנס רק דרך textContent. */
'use strict';
const E = window.Engine, A = window.Agents;
const KEY = 'kesef_v1';
const XLSX_URL = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';
const FX_URL = 'https://api.frankfurter.dev/v1/latest?base=ILS&symbols='; // שערי הבנק המרכזי האירופי, חינם

// ---------- אייקונים (סגנון Lucide, קו 2) ----------
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2M2 14h2M20 14h2"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  up: '<path d="m22 7-8.5 8.5-5-5L2 17M16 7h6v6"/>', down: '<path d="m22 17-8.5-8.5-5 5L2 7M16 17h6v-6"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  sparkles: '<path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9z"/><path d="M19 3v4M21 5h-4"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3"/>',
  landmark: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2 20 7H4z"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5S12.5 5.5 12 2.5c-.5 3-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.5 1.6 2.8 2.5 2.8z"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  stethoscope: '<path d="M5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 12 0V4a2 2 0 0 0-2-2h-1"/><path d="M8 15v1a6 6 0 0 0 12 0v-4"/><circle cx="20" cy="10" r="2"/>',
  dumbbell: '<path d="M6.5 6.5l11 11M21 21l-1-1M3 3l1 1M18 22l4-4M2 6l4-4M3 10l7-7M14 21l7-7"/>',
  cap: '<path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 3 9 3 12 0v-5"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 2h3l2.7 12.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
  fuel: '<path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.8a2 2 0 0 0-.6-1.4L18 5"/>',
  bus: '<path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  parking: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  sofa: '<path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0zM4 18v2M20 18v2"/>',
  shirt: '<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.2a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.4-2.2z"/>',
  brush: '<path d="m9.1 11.9 7.9-7.9a2.1 2.1 0 1 1 3 3l-7.9 7.9M7 14.5c-1.7 0-3 1.3-3 3 0 1.3-2.5 1.5-2 2 1.1 1.1 2.5 2 4 2 2.2 0 4-1.8 4-4 0-1.7-1.3-3-3-3z"/>',
  pill: '<path d="m10.5 20.5 10-10a4.9 4.9 0 1 0-7-7l-10 10a4.9 4.9 0 1 0 7 7zM8.5 8.5l7 7"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  package: '<path d="M16.5 9.4 7.5 4.2M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.8 1.1A2.5 2.5 0 0 0 5.5 18H5a3 3 0 1 1 0-6c1 0 2-.4 2.7-1.1A5 5 0 0 1 9 10z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  siren: '<path d="M7 18v-6a5 5 0 1 1 10 0v6M5 21a1 1 0 0 1-1-1v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1zM21 12h1M2 12h1M12 2v1"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  crown: '<path d="M2 18h20M3 7l5 4 4-7 4 7 5-4-2 11H5z"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1M16 11h.01"/>'
};
const ic = (n, cls = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico ' + cls); s.setAttribute('aria-hidden', 'true'); s.innerHTML = I[n] || I.help; return s; };
const HUES = ['#22D3EE', '#A78BFA', '#34D399', '#FBBF24', '#F472B6', '#60A5FA', '#FB923C', '#4ADE80'];
const hue = id => HUES[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];

// ---------- DOM ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}
const money = (ag, cls = '') => h('span', { class: 'num ' + cls }, E.fmt(ag));
const $ = s => document.querySelector(s);

// ---------- מצב ----------
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || E.emptyState(); } catch { S = E.emptyState(); }
S.jobs = S.jobs || [];
const today = () => E.ymd(new Date());
const ui = { tab: 'home', month: E.monthOf(today()), seg: 'budget', aseg: 'chief', filter: 'all', cat: '', q: '', reportMonth: null };
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* באפליקציה של Claude: הענן שומר */ } cloudPush(); }
// חלון אישור בתוך העמוד (confirm של הדפדפן חסום כשרצים בתוך Claude)
function ask(msg, yes = 'כן', no = 'ביטול') { return new Promise(res => { const done = v => { ov.remove(); res(v); };
  const ov = h('div', { class: 'ask', role: 'alertdialog', 'aria-modal': 'true' }, h('div', { class: 'card' }, h('p', { style: 'margin:0 0 14px;white-space:pre-line' }, msg),
    h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'btn w', onclick: () => done(false) }, no), h('button', { class: 'btn p w', onclick: () => done(true) }, yes))));
  document.body.append(ov); ov.querySelector('.btn.p').focus(); }); }
const touch = o => (o.updatedAt = Date.now(), o);
const live = arr => arr.filter(x => !x.deleted);
const cats = () => live(S.categories);
const catById = id => S.categories.find(c => c.id === id);
const name = w => w === 'a' ? S.settings.names.a : w === 'b' ? S.settings.names.b : 'משותף';
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

// ---------- גיליון, הודעה ----------
let lastFocus = null;
function sheet(title, body, opts = {}) {
  closeSheet(); lastFocus = document.activeElement;
  const scrim = h('div', { class: 'scrim', onclick: closeSheet });
  const panel = h('section', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'grab', 'aria-hidden': 'true' }),
    h('header', {}, h('h2', {}, title), h('button', { class: 'iconbtn', 'aria-label': 'סגירה', onclick: closeSheet }, ic('x'))),
    body);
  document.body.append(scrim, panel);
  document.body.style.overflow = 'hidden';
  setTimeout(() => (panel.querySelector(opts.focus || 'input,select,button.chip,.btn') || panel).focus(), 60);
  return panel;
}
function closeSheet() { document.querySelectorAll('.scrim,.sheet').forEach(e => e.remove()); document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); lastFocus = null; }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
function toast(msg) { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = h('div', { class: 'toast', role: 'status' }, msg); document.body.append(t); setTimeout(() => t.remove(), 2800); }

// ---------- ניווט ----------
const TABS = { home: ['home', 'בית'], tx: ['list', 'תנועות'], chat: ['msg', "צ'אט"], budget: ['pie', 'תקציב'], agents: ['bot', 'סוכנים'] };
$('#btnSettings').append(ic('cog')); $('#btnSettings').onclick = () => go('settings');
document.querySelectorAll('nav.tabs button').forEach(b => { const [i, l] = TABS[b.dataset.tab]; b.replaceChildren(ic(i), h('span', {}, l)); b.onclick = () => go(b.dataset.tab); });
$('#mPrev').append(ic('chevR')); $('#mNext').append(ic('chevL'));
$('#mPrev').onclick = () => { ui.month = E.addMonths(ui.month, -1); render(); };
$('#mNext').onclick = () => { ui.month = E.addMonths(ui.month, 1); render(); };
$('#fab').append(ic('plus', 'lg')); $('#fab').onclick = addMenu;
function go(tab, extra) { Object.assign(ui, { tab }, extra || {}); render(); window.scrollTo({ top: 0 }); }

function questions() { return live(S.tx).filter(t => ((t.kind === 'expense' || t.kind === 'refund') && !t.catId) || (t.kind === 'income' && t.pendingIncome)); }
function allAlerts(m) {
  const t = today(), rank = { red: 0, amber: 1, info: 2, good: 3 };
  return [...E.incomeAgent(S, m).alerts, ...E.paymentsAgent(S, m, t).alerts, ...E.watchdog(S, m, t)].sort((a, b) => rank[a.level] - rank[b.level]);
}

function render() {
  $('#mLabel').textContent = E.monthName(ui.month);
  $('#hello').textContent = 'שלום ' + S.settings.names.a + ' ו' + S.settings.names.b;
  document.querySelectorAll('nav.tabs button').forEach(b => {
    b.toggleAttribute('aria-current', false); if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page');
    b.querySelector('.badge')?.remove();
    if (b.dataset.tab === 'agents') { const n = questions().length; if (n) b.append(h('span', { class: 'badge', 'aria-label': n + ' שאלות ממתינות' }, n)); }
  });
  $('#fab').hidden = ui.tab === 'chat' || ui.tab === 'settings';
  document.querySelector('.month').style.visibility = ui.tab === 'chat' || ui.tab === 'settings' || (ui.tab === 'agents' && ui.aseg === 'report') ? 'hidden' : '';
  const v = { home: vHome, tx: vTx, chat: vChat, budget: vBudget, agents: vAgents, settings: vSettings }[ui.tab]();
  v.classList.add('view');
  $('#main').replaceChildren(v);
}

// ---------- בית ----------
function ring(pct) {
  const r = 46, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  const col = pct > 1 ? '#F87171' : pct > .85 ? '#FBBF24' : 'url(#g)';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 112 112'); svg.setAttribute('width', 112); svg.setAttribute('height', 112); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><linearGradient id="g"><stop offset="0" stop-color="#22D3EE"/><stop offset="1" stop-color="#10B981"/></linearGradient></defs>
    <circle cx="56" cy="56" r="${r}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="10"/>
    <circle cx="56" cy="56" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" style="transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)"/>`;
  return svg;
}
function alertCard(a) {
  const agentName = { watch: 'שומר החריגות', pay: 'סוכן התשלומים', income: 'סוכן ההכנסות', classify: 'סוכן הסיווג' }[a.agent] || 'סוכן';
  const icon = a.level === 'good' ? 'up' : a.level === 'info' ? 'sparkles' : 'alert';
  const acts = [];
  if (a.txId) {
    const t = S.tx.find(x => x.id === a.txId);
    if (t && a.title.startsWith('הוצאה חריגה') && !t.unexpected) acts.push(h('button', { class: 'btn sm', onclick: () => { t.unexpected = true; touch(t); save(); toast('סומן כהוצאה לא צפויה'); render(); } }, 'סמן כלא צפויה'));
    if (t && a.title.startsWith('חיוב כפול')) acts.push(h('button', { class: 'btn sm', onclick: () => { t.dupOk = true; touch(t); save(); render(); } }, 'זה תקין'));
    if (t) acts.push(h('button', { class: 'btn sm', onclick: () => editTx(t) }, 'לתנועה'));
    if (a.suggestFixed && t) acts.push(h('button', { class: 'btn sm p', onclick: () => editFixed({ name: t.desc, catId: t.catId || 'subs', amount: t.amount, dueDay: +t.date.slice(8), match: E.merchantKey(t.desc) }) }, 'הוסף לקבועות'));
  }
  if (a.agent === 'income' && a.level === 'amber' && !E.incomeTotal(S, ui.month)) acts.push(h('button', { class: 'btn sm p', onclick: () => editIncome() }, 'הזנת הכנסה'));
  if (a.agent === 'classify') acts.push(h('button', { class: 'btn sm p', onclick: () => go('agents', { aseg: 'q' }) }, 'לשאלות'));
  if (a.fixedId) acts.push(h('button', { class: 'btn sm', onclick: () => { markPaid(a.fixedId, true); } }, 'סמן כשולם'));
  return h('article', { class: 'alert', 'data-l': a.level },
    h('div', { class: 'dot' }, ic(icon, 'sm')),
    h('div', { class: 'grow' }, h('div', { class: 'agent-tag' }, ic('bot', 'sm'), agentName), h('h3', {}, a.title), h('p', {}, a.body), acts.length ? h('div', { class: 'acts' }, acts) : null));
}
function budRow(c, spent) {
  const cb = E.budgetFor(c, spent), r = cb ? spent / cb : 0;
  return h('button', { class: 'bud', onclick: () => editBudget(c) },
    h('div', { class: 'chip-ico', style: '--hue:' + hue(c.id) }, ic(c.icon)),
    h('div', { class: 'grow' },
      h('div', { class: 'row between' }, h('span', { class: 't ell' }, c.name), h('span', { class: 's' }, money(spent), cb ? [' / ', money(cb)] : ' · אין תקציב', c.every > 1 ? ' · כל ' + c.every + ' חודשים' : '')),
      cb ? h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': Math.round(r * 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': c.name }, h('i', { class: r > 1.02 ? 'r' : r > .8 && c.group !== 'fixed' ? 'w' : '', style: 'width:' + Math.min(100, r * 100) + '%' })) : null));
}
function vHome() {
  const m = ui.month, t = today(), fc = E.forecast(S, m, t), left = fc.income - fc.spent - fc.debts;
  const due = E.reportDue(S, t), q = questions(), al = allAlerts(m), spent = E.spentByCat(S, m);
  const v = h('div', { class: 'stack' });
  if (cap.install === 'available') v.append(h('section', { class: 'card row', style: 'gap:12px' }, h('div', { class: 'chip-ico', style: '--hue:#60A5FA' }, ic('download')), h('div', { class: 'grow' }, h('b', {}, 'להתקין כאפליקציה?'), h('div', { class: 'small muted' }, 'חלון ואייקון משלה, כמו ג\'ארוויס')),
    h('button', { class: 'btn p sm', onclick: () => cap.desktop.install.request().then(r => { if (r === 'installed') { cap.install = 'installed'; render(); } else if (r !== 'cancelled') toast('ההתקנה לא זמינה כאן'); }).catch(() => toast('ההתקנה נכשלה')) }, 'התקנה')));
  // דוח ה-10 לחודש
  if (due.due && m === E.monthOf(t)) {
    const rep = E.monthlyReport(S, due.month), ready = rep.ready.incomes && rep.ready.imports;
    v.append(h('article', { class: 'alert', 'data-l': ready ? 'info' : 'amber' }, h('div', { class: 'dot' }, ic('file', 'sm')),
      h('div', { class: 'grow' }, h('div', { class: 'agent-tag' }, ic('bot', 'sm'), 'סוכן הדוח החודשי'),
        h('h3', {}, ready ? 'הדוח של ' + E.monthName(due.month) + ' מוכן' : 'ה-' + (S.settings.reportDay || 10) + ' לחודש: הזמן לסגור את ' + E.monthName(due.month)),
        h('p', {}, ready ? 'עברתי על כל התנועות. יש לי ' + rep.notes.length + ' הערות ו-' + rep.recs.length + ' המלצות.' : 'חסר לי: ' + [!rep.ready.incomes && 'משכורות', !rep.ready.imports && 'דוח אשראי/בנק'].filter(Boolean).join(' ו') + '.'),
        h('div', { class: 'acts' }, ready ? h('button', { class: 'btn sm p', onclick: () => go('agents', { aseg: 'report', reportMonth: due.month }) }, 'לדוח') :
          [!rep.ready.incomes && h('button', { class: 'btn sm p', onclick: () => { ui.month = due.month; editIncome(); } }, 'הזנת משכורות'), !rep.ready.imports && h('button', { class: 'btn sm', onclick: () => pickStatement() }, 'ייבוא דוח')]))));
  }
  // הצ'יף: מריץ את כל הסוכנים ומדרג משימות
  if (m === E.monthOf(t)) {
    const ch = A.chief(S, t);
    v.append(h('section', { class: 'card', 'aria-label': "תדריך הצ'יף" },
      h('div', { class: 'row' }, h('div', { class: 'chip-ico', style: '--hue:#A78BFA' }, ic('crown')), h('div', { class: 'grow' }, h('div', { class: 'agent-tag', style: 'margin:0' }, "הצ'יף · מנהל הסוכנים"), h('div', { style: 'font-weight:600;font-size:15px' }, ch.headline))),
      ch.tasks.length ? h('div', { style: 'margin-top:8px' }, ch.tasks.slice(0, 3).map((k, i) => h('button', { class: 'task', onclick: () => chiefGo(k.go) }, h('span', { class: 'n' }, i + 1), h('span', { class: 'grow small' }, k.text), ic('chevL', 'sm')))) : null));
  }
  v.append(bankCard());
  // גיבור
  const pct = fc.income ? fc.spent / fc.income : 0;
  v.append(h('section', { class: 'card hero', 'aria-label': 'מצב החודש' },
    h('div', { class: 'row' },
      h('div', { class: 'grow' }, h('div', { class: 'lbl' }, fc.income ? 'נשאר לחודש הזה' : 'הוצאות החודש'),
        h('div', { class: 'big' }, money(fc.income ? left : fc.spent, fc.income && left < 0 ? 'neg' : '')),
        h('div', { class: 'small', style: 'color:#C7D2FE' }, fc.income ? 'אחרי הלוואות ותשלומים שכבר ירדו' : 'הזינו הכנסות כדי לראות כמה נשאר')),
      h('div', { class: 'ring' }, ring(pct), h('div', { class: 'c' }, h('div', {}, h('b', { class: 'num' }, fc.income ? Math.round(pct * 100) + '%' : '—'), 'נוצל')))),
    h('div', { class: 'kpis' },
      h('div', { class: 'kpi' }, h('span', {}, 'הכנסות'), h('b', {}, money(fc.income))),
      h('div', { class: 'kpi' }, h('span', {}, 'הוצאות'), h('b', {}, money(fc.spent))),
      h('div', { class: 'kpi' }, h('span', {}, 'צפי הוצאות'), h('b', {}, money(Math.round(fc.projectedSpend / 100) * 100))))));
  v.append(h('div', { class: 'qa' },
    h('button', { class: 'btn', onclick: () => editIncome() }, ic('wallet'), 'הכנסה'),
    h('button', { class: 'btn', onclick: () => pickStatement() }, ic('upload'), 'ייבוא דוח'),
    h('button', { class: 'btn', onclick: () => pickReceipt() }, ic('camera'), 'צילום קבלה')));
  // צעדים ראשונים
  const hasB = cats().some(c => c.budget), hasI = S.incomes.some(i => !i.deleted), hasT = S.tx.some(t => !t.deleted);
  if (!(hasB && hasI && hasT)) v.append(h('section', { class: 'card sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'מתחילים ב-3 צעדים')),
    h('div', { class: 'steps' }, [[hasB, 'קובעים תקציב לכל קטגוריה', () => go('budget', { seg: 'budget' })], [hasI, 'מזינים את המשכורות של החודש', () => editIncome()], [hasT, 'מעלים דוח אשראי או בנק', () => pickStatement()]]
      .map(([d, l, f], i) => h('button', { class: d ? 'done' : '', onclick: f }, h('span', { class: 'n' }, d ? ic('check', 'sm') : i + 1), h('span', { class: 'grow' }, l), ic('chevL', 'sm'))))));
  const top = al.filter(a => a.agent !== 'classify').slice(0, 4);
  v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'מה הסוכנים מצאו'), al.length > 4 ? h('button', { class: 'link', onclick: () => go('agents', { aseg: 'alerts' }) }, 'הכול (' + al.length + ')') : null),
    top.length ? h('div', { class: 'stack' }, top.map(alertCard)) : h('div', { class: 'card empty' }, ic('check'), h('div', {}, 'הכול תקין. אין חריגות כרגע.'))));
  const rows = cats().filter(c => c.budget || spent[c.id]).sort((a, b) => ((spent[b.id] || 0) / (b.budget || 1e9)) - ((spent[a.id] || 0) / (a.budget || 1e9)) || (spent[b.id] || 0) - (spent[a.id] || 0)).slice(0, 6);
  if (rows.length) v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'תקציבים'), h('button', { class: 'link', onclick: () => go('budget', { seg: 'budget' }) }, 'לכל התקציב')),
    h('div', { class: 'card', style: 'padding:6px 10px' }, rows.map(c => budRow(c, spent[c.id] || 0)))));
  return v;
}

// ---------- תנועות ----------
function vTx() {
  const v = h('div', {});
  const list = live(S.tx).filter(t => t.month === ui.month && t.kind !== 'settlement');
  const search = h('input', { type: 'search', placeholder: 'חיפוש עסק או סכום', 'aria-label': 'חיפוש תנועות', value: ui.q, oninput: e => { ui.q = e.target.value; draw(); } });
  const F = [['all', 'הכול'], ['pending', 'ממתין לסיווג'], ['unexp', 'לא צפוי'], ['a', S.settings.names.a], ['b', S.settings.names.b], ['joint', 'משותף'], ['inc', 'הכנסות מהבנק']];
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'סינון' }, F.map(([k, l]) => h('button', { class: 'chip', 'aria-pressed': String(ui.filter === k), onclick: () => { ui.filter = k; render(); } }, l)));
  const out = h('div', {});
  // רק קטגוריות שיש להן תנועות בחודש הזה, עם מספר התנועות
  const cnt = {}; list.forEach(t => { if (t.kind !== 'income' && t.catId) cnt[t.catId] = (cnt[t.catId] || 0) + 1; });
  const catSel = h('select', { class: 'in', 'aria-label': 'סינון לפי קטגוריה', style: 'margin-top:8px', onchange: e => { ui.cat = e.target.value; draw(); } },
    h('option', { value: '' }, 'כל הקטגוריות'),
    cats().filter(c => cnt[c.id] || c.id === ui.cat).sort((a, b) => a.name.localeCompare(b.name, 'he')).map(c => h('option', { value: c.id, selected: c.id === ui.cat || null }, c.name + ' (' + (cnt[c.id] || 0) + ')')));
  v.append(h('div', { class: 'search' }, ic('search', 'sm'), search), chips, catSel, out,
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' }, h('button', { class: 'btn w', onclick: () => pickStatement() }, ic('upload'), 'ייבוא דוח')));
  function draw() {
    const q = ui.q.trim().toLowerCase();
    const f = list.filter(t => {
      if (ui.filter === 'pending') return !t.catId && t.kind !== 'income';
      if (ui.filter === 'unexp') return t.unexpected || t.catId === 'misc';
      if (ui.filter === 'inc') return t.kind === 'income';
      if (['a', 'b', 'joint'].includes(ui.filter)) return (t.who || 'joint') === ui.filter;
      return true;
    }).filter(t => !ui.cat || t.catId === ui.cat).filter(t => !q || t.desc.toLowerCase().includes(q) || String(t.amount / 100).includes(q)).sort((a, b) => b.date.localeCompare(a.date));
    if (!f.length) return out.replaceChildren(h('div', { class: 'card empty' }, ic('file'), h('div', {}, list.length ? 'אין תנועות שמתאימות לסינון' : 'אין עדיין תנועות ב' + E.monthName(ui.month)), h('div', { class: 'small faint' }, 'אפשר להעלות דוח אשראי או בנק (Excel / CSV)')));
    const total = f.filter(t => t.kind !== 'income').reduce((s, t) => s + t.amount, 0);
    const nodes = [h('div', { class: 'small muted', style: 'margin:4px 4px 0' }, f.length + ' תנועות · ', money(total))]; let d = '';
    f.forEach(t => {
      if (t.date !== d) { d = t.date; nodes.push(h('div', { class: 'day' }, new Date(d).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }))); }
      const c = catById(t.catId);
      nodes.push(h('button', { class: 'tx', onclick: () => editTx(t) },
        h('div', { class: 'chip-ico', style: '--hue:' + (c ? hue(c.id) : '#64748B') }, ic(t.kind === 'income' ? 'wallet' : c ? c.icon : 'help')),
        h('div', { class: 'grow' }, h('div', { class: 't ell' }, t.desc),
          h('div', { class: 's row', style: 'gap:6px;flex-wrap:wrap' }, t.kind === 'income' ? 'הכנסה מהבנק' : c ? c.name : h('span', { class: 'pill' }, 'ממתין לסיווג'), ' · ' + name(t.who) + (t.account ? ' · ' + t.account : ''),
            t.installment ? h('span', { class: 'pill c' }, 'תשלום ' + t.installment.n + '/' + t.installment.of) : null,
            t.unexpected ? h('span', { class: 'pill v' }, 'לא צפוי') : null)),
        h('div', { class: 'a' }, money(t.kind === 'income' ? -t.amount : t.amount, t.amount < 0 ? 'pos' : ''))));
    });
    out.replaceChildren(h('div', { class: 'card', style: 'padding:4px 8px 8px' }, nodes));
  }
  draw();
  return v;
}

function catGrid(sel, onPick, only) {
  const g = h('div', { class: 'catgrid', role: 'radiogroup', 'aria-label': 'קטגוריה' });
  (only ? only.map(catById).filter(Boolean) : cats()).forEach(c => g.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(sel === c.id), 'aria-pressed': String(sel === c.id), onclick: () => { g.querySelectorAll('button').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-checked', 'false'); }); const b = g.querySelector(`[data-id="${c.id}"]`); b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-checked', 'true'); onPick(c.id); }, 'data-id': c.id },
    h('span', { class: 'chip-ico', style: '--hue:' + hue(c.id) + ';width:34px;height:34px;border-radius:11px' }, ic(c.icon, 'sm')), c.name)));
  return g;
}
function whoSeg(val, onPick) {
  const s = h('div', { class: 'seg', role: 'group', 'aria-label': 'של מי' });
  ['a', 'b', 'joint'].forEach(w => s.append(h('button', { type: 'button', 'aria-pressed': String(val === w), onclick: e => { s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); onPick(w); } }, name(w))));
  return s;
}
function toggle(label, val, onChange, hint) {
  const b = h('button', { type: 'button', class: 'toggle', role: 'switch', 'aria-checked': String(!!val), onclick: () => { val = !val; b.setAttribute('aria-checked', String(val)); onChange(val); } },
    h('span', { class: 'grow', style: 'text-align:start' }, label, hint ? h('div', { class: 'small faint' }, hint) : null), h('span', { class: 'switch', 'aria-hidden': 'true' }));
  return b;
}

function editTx(t, pre) {
  const isNew = !t; const d = t ? { ...t } : Object.assign({ date: today(), month: ui.month, desc: '', amount: 0, kind: 'expense', catId: null, who: 'joint', source: 'manual' }, pre || {});
  if (isNew && !pre && ui.month !== E.monthOf(today())) d.date = ui.month + '-01';
  let remember = false;
  const amt = h('input', { class: 'in money', inputmode: 'decimal', 'aria-label': 'סכום בשקלים', placeholder: '0', value: d.amount ? (d.amount / 100).toString() : '' });
  const desc = h('input', { class: 'in', 'aria-label': 'תיאור', placeholder: 'למשל: סופר שכונתי', value: d.desc });
  const date = h('input', { class: 'in', type: 'date', 'aria-label': 'תאריך', value: d.date });
  const body = h('div', {},
    amt, h('label', { class: 'f' }, 'תיאור'), desc, h('label', { class: 'f' }, 'תאריך'), date,
    d.kind === 'income' ? h('p', { class: 'muted small' }, 'זו הפקדה מדוח הבנק. היא לא נספרת כהוצאה.') : [
      h('label', { class: 'f' }, 'קטגוריה'), catGrid(d.catId, id => d.catId = id),
      h('label', { class: 'f' }, 'של מי'), whoSeg(d.who, w => d.who = w),
      toggle('הוצאה לא צפויה', d.unexpected, v => d.unexpected = v, 'נכנס לדוח החודשי כהוצאה חריגה'),
      !isNew ? toggle('זכור את הסיווג לעסק הזה', false, v => remember = v, 'בפעם הבאה אסווג אוטומטית') : null],
    d.askReason ? h('p', { class: 'small faint' }, 'הסוכן: ' + d.askReason) : null,
    h('div', { class: 'row', style: 'margin-top:20px;gap:8px' },
      !isNew ? h('button', { class: 'btn d', 'aria-label': 'מחיקה', onclick: async () => { if (await ask('למחוק את התנועה?')) { t.deleted = true; touch(t); save(); closeSheet(); render(); toast('נמחק'); } } }, ic('trash')) : null,
      h('button', { class: 'btn p w', onclick: async () => {
        const a = E.toAg(amt.value); if (!a) { amt.focus(); return toast('חסר סכום'); }
        if (!desc.value.trim()) { desc.focus(); return toast('חסר תיאור'); }
        const dt = E.parseDate(date.value) || today();
        // מניעת כפילות: אם ההוצאה כבר הגיעה מדוח האשראי/בנק, לא מוסיפים שוב
        if (!t) { const dup = live(S.tx).find(x => (x.source === 'credit' || x.source === 'bank') && x.kind === 'expense' && Math.abs(x.amount - a) <= 100 && Math.abs(Date.parse(x.date) - Date.parse(E.parseDate(date.value) || today())) <= 4 * 864e5);
          if (dup && await ask('נראה שזו אותה הוצאה שכבר הגיעה מהדוח: "' + dup.desc + '" ' + E.fmt(dup.amount) + ' ב-' + dup.date.slice(8) + '/' + dup.date.slice(5, 7) + '.\nלעדכן את הקיימת במקום להוסיף כפילות?')) { if (d.catId) { dup.catId = d.catId; } dup.receipt = d.source === 'receipt' || dup.receipt; touch(dup); save(); closeSheet(); render(); return toast('עודכן בלי כפילות'); } }
        const o = t || { id: E.uid(), source: d.source || 'manual', kind: 'expense' };
        const monthChanged = !t || dt !== t.date;
        Object.assign(o, { amount: a, desc: desc.value.trim(), date: dt, catId: d.catId, who: d.who, unexpected: !!d.unexpected });
        if (monthChanged && !(t && t.installment)) o.month = E.monthOf(dt);
        if (!t && !o.catId) { const c = E.classify(o.desc, S.rules); o.catId = c.ask ? null : c.catId; }
        if (remember && o.catId) learn(o.desc, o.catId);
        touch(o); if (!t) S.tx.push(o); save(); closeSheet(); render(); toast(t ? 'עודכן' : 'נוסף');
      } }, ic('check'), 'שמירה')));
  sheet(isNew ? (d.source === 'receipt' ? 'קבלה: לאשר ולשמור' : 'הוצאה חדשה') : 'עריכת תנועה', body);
}
function learn(desc, catId) {
  const k = E.merchantKey(desc); S.rules[k] = { catId, t: Date.now() };
  // החלה על תנועות אחרות מאותו עסק שעדיין ממתינות
  live(S.tx).forEach(x => { if (!x.catId && x.kind !== 'income' && E.merchantKey(x.desc) === k) { x.catId = catId; touch(x); } });
}

// ---------- הוספה ----------
function addMenu() {
  sheet('מה מוסיפים?', h('div', { class: 'stack' },
    h('button', { class: 'btn w', onclick: () => { closeSheet(); editTx(); } }, ic('plus'), 'הוצאה ידנית'),
    h('button', { class: 'btn w', onclick: () => { closeSheet(); pickReceipt(); } }, ic('camera'), 'צילום קבלה / חשבונית / מוצר'),
    h('button', { class: 'btn w', onclick: () => { closeSheet(); editIncome(); } }, ic('wallet'), 'הכנסה / משכורת'),
    h('button', { class: 'btn w p', onclick: () => { closeSheet(); pickStatement(); } }, ic('upload'), 'ייבוא דוח אשראי או בנק')));
}

// ---------- הכנסות ----------
const JOB_TYPES = [['global', 'חודשי'], ['hourly', 'שעתי'], ['shift', 'משמרות']];
function jobDesc(j) {
  const base = j.type === 'global' ? 'משכורת חודשית' : E.fmt(j.rate, { exact: true }) + (j.type === 'hourly' ? ' לשעה × ' + (j.units || 0) + ' שעות' : ' למשמרת × ' + (j.units || 0) + ' משמרות');
  return base + (j.extra ? ' + תוספות ' + E.fmt(j.extra) : '') + ' · משולם ב-' + (j.payDay || 10) + ' לחודש';
}
function editJob(j) {
  const d = j ? { ...j } : { who: 'a', type: 'global', payDay: 10 };
  const nm = h('input', { class: 'in', value: d.name || '', placeholder: 'שם מקום העבודה', 'aria-label': 'שם מקום העבודה' });
  const rate = h('input', { class: 'in money', inputmode: 'decimal', placeholder: '0', 'aria-label': 'שכר נטו', value: j ? j.rate / 100 : '' });
  const units = h('input', { class: 'in', inputmode: 'decimal', placeholder: '0', 'aria-label': 'כמות בחודש', value: j && j.units || '' });
  const extra = h('input', { class: 'in', inputmode: 'decimal', placeholder: '0', 'aria-label': 'תוספות קבועות', value: j && j.extra ? j.extra / 100 : '' });
  const pd = h('input', { class: 'in', type: 'number', min: 1, max: 31, 'aria-label': 'יום התשלום', value: d.payDay || 10 });
  const rateL = h('label', { class: 'f' }), unitsL = h('label', { class: 'f' }), unitsBox = h('div', {}, unitsL, units), est = h('p', { class: 'small muted', role: 'status' });
  const upd = () => {
    rateL.textContent = d.type === 'global' ? 'משכורת נטו בחודש (₪)' : d.type === 'hourly' ? 'שכר נטו לשעה (₪)' : 'שכר נטו למשמרת או ליום (₪)';
    unitsL.textContent = d.type === 'hourly' ? 'כמה שעות בחודש, בערך' : 'כמה משמרות או ימים בחודש, בערך'; unitsBox.hidden = d.type === 'global';
    est.textContent = 'הערכה לחודש: ' + E.fmt(E.jobEstimate({ type: d.type, rate: E.toAg(rate.value) || 0, units: +units.value || 0, extra: E.toAg(extra.value) || 0 }));
  };
  [rate, units, extra].forEach(x => x.oninput = upd);
  const tseg = h('div', { class: 'seg' }, JOB_TYPES.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(d.type === k), onclick: () => { d.type = k; tseg.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(JOB_TYPES[i][0] === k))); upd(); } }, l)));
  upd();
  sheet(j ? j.name : 'מקום עבודה חדש', h('div', {},
    h('label', { class: 'f' }, 'של מי'), whoSeg(d.who, w => d.who = w), h('label', { class: 'f' }, 'שם'), nm,
    h('label', { class: 'f' }, 'איך מקבלים שכר'), tseg, rateL, rate, unitsBox,
    h('label', { class: 'f' }, 'תוספות קבועות בחודש (נסיעות, אש"ל וכו\', ₪)'), extra,
    h('label', { class: 'f' }, 'באיזה יום בחודש נכנסת המשכורת'), pd, est,
    h('p', { class: 'small faint', style: 'margin:0' }, 'רושמים נטו, מה שנכנס בפועל לחשבון. בכל חודש עדיין מזינים את הסכום האמיתי, וההערכה משמשת רק לחודשים שעוד לא הוזנו.'),
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' },
      j ? h('button', { class: 'btn d', 'aria-label': 'מחיקה', onclick: async () => { if (await ask('למחוק את "' + j.name + '"? המשכורות שכבר הוזנו נשארות.')) { j.deleted = true; touch(j); save(); closeSheet(); render(); } } }, ic('trash')) : null,
      h('button', { class: 'btn p w', onclick: () => {
        if (!nm.value.trim()) return nm.focus();
        const r = E.toAg(rate.value); if (!r || r < 0) { rate.focus(); return toast('חסר סכום'); }
        if (d.type !== 'global' && !(+units.value > 0)) { units.focus(); return toast('כמה ' + (d.type === 'hourly' ? 'שעות' : 'משמרות') + ' בחודש?'); }
        const o = j || { id: E.uid() }; Object.assign(o, { name: nm.value.trim(), who: d.who, type: d.type, rate: r, units: d.type === 'global' ? 0 : +units.value, extra: Math.abs(E.toAg(extra.value) || 0), payDay: Math.min(31, Math.max(1, +pd.value || 10)) });
        touch(o); if (!j) S.jobs.push(o); save(); closeSheet(); render(); toast('מקום העבודה נשמר');
      } }, ic('check'), 'שמירה'))));
}
function editIncome(inc, expectedDefault) {
  const d = inc ? { ...inc } : { who: 'a', source: 'משכורת', month: ui.month, expected: !!expectedDefault };
  const amt = h('input', { class: 'in money', inputmode: 'decimal', 'aria-label': 'סכום נטו בשקלים', placeholder: '0', value: inc ? inc.amount / 100 : '' });
  const src = h('input', { class: 'in', 'aria-label': 'מקור', value: d.source });
  const presets = h('div', { class: 'chips' }, ['משכורת', 'בונוס', 'משמרות נוספות', 'החזר מס', 'מתנה מההורים', 'הכנסה נוספת'].map(p => h('button', { class: 'chip', type: 'button', onclick: () => src.value = p }, p)));
  const months = [-1, 0, 1, 2, 3].map(k => E.addMonths(E.monthOf(today()), k));
  if (!months.includes(d.month)) months.unshift(d.month);
  let ws = whoSeg(d.who, w => d.who = w);
  const mSel = h('select', { class: 'in', 'aria-label': 'חודש', onchange: e => d.month = e.target.value }, months.map(m => h('option', { value: m, selected: m === d.month || null }, E.monthName(m))));
  sheet(inc ? 'עריכת הכנסה' : 'הכנסה חדשה', h('div', {},
    amt, h('p', { class: 'small faint', style: 'text-align:center;margin:6px 0 0' }, 'סכום נטו שנכנס (או אמור להיכנס) לחשבון'),
    toggle('משכורת משוערת / עתידית', d.expected, v => d.expected = v, 'עוד לא נכנסה. נכנסת לתחזית, ותתעדכן כשתגיע'),
    h('label', { class: 'f' }, 'חודש'), mSel,
    live(S.jobs).length ? [h('label', { class: 'f' }, 'מאיזה מקום עבודה'), h('div', { class: 'chips' }, live(S.jobs).map(j => h('button', { class: 'chip', type: 'button', onclick: () => { d.who = j.who; const n = whoSeg(j.who, w => d.who = w); ws.replaceWith(n); ws = n; src.value = j.name; if (!amt.value) amt.value = E.jobEstimate(j) / 100; toast(j.type === 'global' ? 'מילאתי לפי מקום העבודה' : 'מילאתי הערכה. עדכנו לסכום בפועל'); } }, j.name + ' · ' + name(j.who))))] : null,
    h('label', { class: 'f' }, 'של מי'), ws,
    h('label', { class: 'f' }, 'מקור'), src, presets,
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' },
      inc ? h('button', { class: 'btn d', 'aria-label': 'מחיקה', onclick: () => { inc.deleted = true; touch(inc); save(); closeSheet(); render(); } }, ic('trash')) : null,
      h('button', { class: 'btn g w', onclick: () => {
        const a = E.toAg(amt.value); if (!a || a < 0) { amt.focus(); return toast('חסר סכום'); }
        const o = inc || { id: E.uid() }; Object.assign(o, { month: d.month, amount: a, who: d.who, source: src.value.trim() || 'הכנסה', expected: !!d.expected }); touch(o);
        if (!inc) S.incomes.push(o); save(); closeSheet(); render(); toast(d.expected ? 'נשמרה כמשוערת' : 'ההכנסה נשמרה');
      } }, ic('check'), 'שמירה'))));
}

// ---------- תקציב ----------
function vBudget() {
  const segs = [['budget', 'תקציב'], ['income', 'הכנסות'], ['fixed', 'קבועות'], ['debts', 'יעדים']];
  const v = h('div', {}, h('div', { class: 'seg', role: 'group', 'aria-label': 'אזור' }, segs.map(([k, l]) => h('button', { 'aria-pressed': String(ui.seg === k), onclick: () => { ui.seg = k; render(); } }, l))));
  const m = ui.month, spent = E.spentByCat(S, m);
  if (ui.seg === 'budget') {
    const inc = E.incomeAgent(S, m), base = inc.current || inc.avg, total = E.budgetTotal(S), debts = live(S.debts).reduce((s, d) => s + (d.monthly || 0), 0);
    const free = base - total - debts;
    v.append(h('section', { class: 'card sec' },
      h('div', { class: 'row between' }, h('div', {}, h('div', { class: 'small muted' }, 'סה"כ מתוקצב'), h('div', { style: 'font-size:26px;font-weight:800' }, money(total))),
        h('div', { style: 'text-align:end' }, h('div', { class: 'small muted' }, base ? (inc.current ? 'הכנסה החודש' : 'הכנסה ממוצעת') : 'הכנסה'), h('div', { style: 'font-size:18px;font-weight:700' }, base ? money(base) : '—'))),
      base ? h('p', { class: 'small ' + (free < 0 ? 'neg' : 'muted'), style: 'margin:8px 0 0' }, free < 0 ? 'התקציב גבוה ב-' + E.fmt(-free) + ' מההכנסה (כולל הלוואות). כדאי לקצץ.' : 'נשארו ' + E.fmt(free) + ' לא מתוקצבים. מומלץ לשייך לחיסכון.') : null,
      h('button', { class: 'btn w sm', style: 'margin-top:12px', onclick: suggestBudgets }, ic('sparkles', 'sm'), 'הסוכן יציע תקציב לפי ההיסטוריה')));
    for (const [g, l] of [['fixed', 'הוצאות קבועות'], ['variable', 'הוצאות משתנות']]) {
      const all = cats().filter(c => c.group === g), list = ui.allCats ? all : all.filter(c => c.budget || spent[c.id]), more = all.length - list.length;
      const sumB = list.reduce((s, c) => s + (c.budget || 0), 0), sumS = list.reduce((s, c) => s + (spent[c.id] || 0), 0);
      v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, l), h('span', { class: 'small muted' }, money(sumS), ' / ', money(sumB))),
        h('div', { class: 'card', style: 'padding:6px 10px' }, list.map(c => budRow(c, spent[c.id] || 0)), more ? h('button', { class: 'link', style: 'padding:12px 8px;min-height:44px', onclick: () => { ui.allCats = true; render(); } }, 'עוד ' + A.plural(more, 'קטגוריה', 'קטגוריות') + ' בלי תקציב') : null)));
    }
    v.append(h('button', { class: 'btn w sec', onclick: () => editCategory() }, ic('plus'), 'קטגוריה חדשה'));
  }
  if (ui.seg === 'income') {
    const list = live(S.incomes).filter(i => i.month === m), ia = E.incomeAgent(S, m);
    v.append(h('section', { class: 'card sec' },
      h('div', { class: 'row between' }, h('div', {}, h('div', { class: 'small muted' }, 'הכנסות ' + E.monthName(m)), h('div', { style: 'font-size:28px;font-weight:800' }, money(ia.current, 'pos'))),
        h('button', { class: 'btn g sm', onclick: () => editIncome() }, ic('plus', 'sm'), 'הוספה')),
      list.length ? h('div', { style: 'margin-top:8px' }, list.map(i => h('button', { class: 'tx', onclick: () => editIncome(i) },
        h('div', { class: 'chip-ico', style: '--hue:#34D399' }, ic('wallet')), h('div', { class: 'grow' }, h('div', { class: 't' }, i.source, i.expected ? h('span', { class: 'pill', style: 'margin-inline-start:6px' }, 'משוערת') : null), h('div', { class: 's' }, name(i.who))), h('div', { class: 'a pos' }, money(i.amount))))) :
        h('p', { class: 'muted small' }, 'המשכורות לא קבועות? מזינים כאן כל חודש, ואני מחשב ממוצע ומתאים את התקציב.')));
    const jobs = live(S.jobs);
    v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'מקומות עבודה'), h('button', { class: 'link', onclick: () => editJob() }, ic('plus', 'sm'), 'הוספה')),
      h('div', { class: 'card', style: 'padding:6px 10px' }, jobs.length ? jobs.map(j => h('button', { class: 'tx', onclick: () => editJob(j) }, h('div', { class: 'chip-ico', style: '--hue:#60A5FA' }, ic('briefcase')),
        h('div', { class: 'grow' }, h('div', { class: 't ell' }, j.name), h('div', { class: 's' }, name(j.who) + ' · ' + jobDesc(j))), h('div', { class: 'a' }, money(E.jobEstimate(j)), h('div', { class: 's' }, 'בחודש, בערך')))) :
        h('p', { class: 'muted small', style: 'padding:8px' }, 'מוסיפים לכל אחד מכם את מקום העבודה ואת תנאי השכר: חודשי, שעתי או לפי משמרות. התחזית משתמשת בזה בחודשים שעוד לא הוזנה בהם משכורת.'))));
    v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'סוכן ההכנסות')), h('div', { class: 'card' },
      h('div', { class: 'report-k' },
        h('div', { class: 'kpi' }, h('span', {}, 'ממוצע ' + (ia.months || 0) + ' חודשים'), h('b', {}, ia.avg ? money(ia.avg) : '—')),
        h('div', { class: 'kpi' }, h('span', {}, 'החודש הנמוך'), h('b', {}, ia.min ? money(ia.min) : '—'))),
      h('p', { class: 'small muted', style: 'margin:10px 0 0' }, ia.min ? 'כלל אצבע להכנסה משתנה: לבנות את התקציב על החודש הנמוך (' + E.fmt(ia.min) + '), ומה שנכנס מעליו הולך לחיסכון.' : 'אחרי 2-3 חודשים של הזנה אוכל לחשב טווח ולהציע תקציב בטוח.'),
      trend(m))));
  }
  if (ui.seg === 'fixed') {
    const pa = E.paymentsAgent(S, m, today());
    v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'הוצאות קבועות'), h('button', { class: 'link', onclick: () => editFixed() }, ic('plus', 'sm'), 'הוספה')),
      h('div', { class: 'card', style: 'padding:6px 10px' }, pa.status.length ? pa.status.map(s => h('div', { class: 'tx' },
        h('button', { class: 'chip-ico', style: '--hue:' + (s.paid ? '#34D399' : '#FBBF24'), 'aria-label': s.paid ? 'שולם. לחצו לביטול' : 'לא שולם. לחצו לסימון כשולם', onclick: () => markPaid(s.item.id, !s.manual) }, ic(s.paid ? 'check' : 'calendar')),
        h('button', { class: 'grow', style: 'text-align:start;min-height:44px', onclick: () => editFixed(s.item) },
          h('div', { class: 't' }, s.item.name), h('div', { class: 's' }, (s.paid ? (s.tx ? 'ירד ב-' + s.tx.date.slice(8) + '/' + s.tx.date.slice(5, 7) : 'סומן כשולם') : 'ממתין' + (s.item.dueDay ? ' · יורד ב-' + s.item.dueDay + ' לחודש' : '')))),
        h('div', { class: 'a ' + (s.paid ? 'faint' : '') }, money(s.item.amount)))) :
        h('div', { class: 'empty' }, ic('repeat'), h('div', {}, 'שכר דירה, ארנונה, חשמל, מים, לימודים...'), h('div', { class: 'small faint' }, 'מוסיפים פעם אחת, והסוכן בודק כל חודש מה כבר ירד ומה נשאר')))));
    if (pa.status.length) v.append(h('div', { class: 'card sec row between' }, h('span', { class: 'muted' }, 'נשאר לשלם החודש'), h('b', { style: 'font-size:20px' }, money(pa.unpaidTotal, pa.unpaidTotal ? 'warn' : 'pos'))));
    v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'תשלומים שנשארו (עסקאות בתשלומים)')),
      h('div', { class: 'card', style: 'padding:6px 10px' }, pa.installments.length ? [
        ...pa.installments.map(x => h('div', { class: 'tx' }, h('div', { class: 'chip-ico', style: '--hue:#22D3EE' }, ic('calendar')),
          h('div', { class: 'grow' }, h('div', { class: 't ell' }, x.tx.desc), h('div', { class: 's' }, 'עוד ' + A.plural(x.left, 'תשלום', 'תשלומים') + ' של ' + E.fmt(x.tx.amount))), h('div', { class: 'a' }, money(x.total)))),
        h('div', { class: 'row between', style: 'padding:10px 8px' }, h('span', { class: 'muted small' }, 'בחודש הבא ירדו ', money(pa.installmentsNextMonth)), h('b', {}, 'סה"כ ', money(pa.installmentsTotal)))] :
        h('p', { class: 'muted small', style: 'padding:8px' }, 'אין עסקאות בתשלומים. כשתעלו דוח אשראי עם "תשלום 3 מתוך 12", הן יופיעו כאן.'))));
  }
  if (ui.seg === 'fixed') {
    v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'הלוואות וחובות'), h('button', { class: 'link', onclick: () => editDebt() }, ic('plus', 'sm'), 'הוספה')),
      h('div', { class: 'card', style: 'padding:6px 10px' }, live(S.debts).length ? live(S.debts).map(d => h('button', { class: 'tx', onclick: () => editDebt(d) },
        h('div', { class: 'chip-ico', style: '--hue:#F472B6' }, ic('landmark')), h('div', { class: 'grow' }, h('div', { class: 't' }, d.name), h('div', { class: 's' }, 'יתרה ', money(d.balance || 0), d.rate ? ' · ריבית ' + d.rate + '%' : '', d.monthly && d.balance ? ' · עוד כ-' + Math.ceil(d.balance / d.monthly) + ' חודשים' : '')),
        h('div', { class: 'a' }, money(d.monthly || 0), h('div', { class: 's' }, 'לחודש')))) : h('p', { class: 'muted small', style: 'padding:8px' }, 'הלוואת רכב, לימודים, מינוס... ההחזר החודשי נכנס לחישוב "נשאר לחודש".'))));
  }
  if (ui.seg === 'debts') {
    const goals = live(S.goals), saves = goals.filter(g => (g.type || 'save') === 'save'), others = goals.filter(g => (g.type || 'save') !== 'save');
    const totalSaved = saves.reduce((s, g) => s + (g.saved || 0), 0);
    v.append(h('section', { class: 'card sec hero', style: 'padding:18px' }, h('div', { class: 'row' }, h('div', { class: 'chip-ico', style: '--hue:#34D399' }, ic('piggy')),
      h('div', { class: 'grow' }, h('div', { class: 'lbl' }, 'סה"כ בחסכונות'), h('div', { style: 'font-size:28px;font-weight:800' }, money(totalSaved))),
      h('button', { class: 'btn sm', onclick: () => go('agents', { aseg: 'advisor' }) }, ic('bulb', 'sm'), 'איפה לחסוך?'))));
    const goalCard = g => { const st = A.goalStatus(S, g, today()); const tp = { save: 'חיסכון', balance: 'יעד בעו"ש', limit: 'תקרת הוצאה' }[g.type || 'save'];
      return h('button', { class: 'card', style: 'width:100%;text-align:start', onclick: () => editGoal(g) },
        h('div', { class: 'row between' }, h('div', { class: 'row', style: 'min-width:0' }, h('div', { class: 'chip-ico', style: '--hue:' + (st.over ? '#F87171' : st.done ? '#34D399' : '#A78BFA') }, ic(g.type === 'balance' ? 'landmark' : g.type === 'limit' ? 'shield' : 'target')), h('div', { class: 'grow' }, h('b', { class: 'ell', style: 'display:block' }, g.name), h('span', { class: 'small muted' }, tp + (g.deadline ? ' · עד ' + E.monthName(g.deadline) : '')))),
          h('span', { class: 'small ' + (st.over ? 'neg' : 'muted') }, Math.round(Math.min(st.progress, 9.99) * 100) + '%')),
        h('div', { class: 'bar', style: 'height:10px;margin-top:12px' }, h('i', { class: st.over ? 'r' : g.type === 'limit' && st.progress > .8 ? 'w' : '', style: 'width:' + Math.min(100, st.progress * 100) + '%' })),
        h('div', { class: 'small muted', style: 'margin-top:6px' }, st.current == null ? '' : money(st.current), st.current == null ? '' : ' מתוך ', money(g.target || 0), ' · ', st.label)); };
    v.append(h('section', { class: 'sec' }, h('div', { class: 'sec-h' }, h('h2', {}, 'יעדים'), h('button', { class: 'link', onclick: () => editGoal() }, ic('plus', 'sm'), 'יעד חדש')),
      goals.length ? h('div', { class: 'stack' }, saves.concat(others).map(goalCard)) :
        h('div', { class: 'card empty' }, ic('target'), h('div', {}, 'קרן חירום, חופשה, לצאת מהמינוס עד מרץ, תקרה של 1,500 ₪ לאוכל בחוץ...'), h('button', { class: 'btn p', style: 'margin-top:12px', onclick: () => editGoal() }, 'יעד ראשון'))));
  }
  return v;
}
function trend(m) {
  const months = [5, 4, 3, 2, 1, 0].map(k => E.addMonths(m, -k));
  const data = months.map(x => ({ m: x, i: E.incomeTotal(S, x), e: E.activeTx(S, x).reduce((s, t) => s + t.amount, 0) }));
  const max = Math.max(1, ...data.map(d => Math.max(d.i, d.e)));
  return h('div', { style: 'margin-top:14px' }, h('div', { class: 'trend', role: 'img', 'aria-label': 'הכנסות מול הוצאות ב-6 החודשים האחרונים: ' + data.map(d => E.HEB_MONTHS[+d.m.slice(5) - 1] + ' הכנסות ' + E.fmt(d.i) + ' הוצאות ' + E.fmt(d.e)).join(', ') },
    data.map(d => h('div', { class: 'm' }, h('div', { class: 'bars' }, h('i', { style: `height:${d.i / max * 100}%;background:#10B981` }), h('i', { style: `height:${d.e / max * 100}%;background:#60A5FA` })), E.HEB_MONTHS[+d.m.slice(5) - 1].slice(0, 3)))),
    h('div', { class: 'legend' }, h('span', {}, h('i', { style: 'background:#10B981' }), 'הכנסות'), h('span', {}, h('i', { style: 'background:#60A5FA' }), 'הוצאות')));
}
function markPaid(id, val) { S.fixedPaid[ui.month] = S.fixedPaid[ui.month] || {}; if (val) S.fixedPaid[ui.month][id] = true; else delete S.fixedPaid[ui.month][id]; save(); render(); toast(val ? 'סומן כשולם' : 'הסימון בוטל'); }
function moneyField(label, ag) { return [h('label', { class: 'f' }, label), h('input', { class: 'in', inputmode: 'decimal', value: ag ? ag / 100 : '', 'data-money': label })]; }
function editBudget(c) {
  const inp = h('input', { class: 'in money', inputmode: 'decimal', 'aria-label': 'תקציב חודשי בשקלים', placeholder: '0', value: c.budget ? c.budget / 100 : '' });
  const hist = [1, 2, 3].map(k => E.spentByCat(S, E.addMonths(ui.month, -k))[c.id] || 0).filter(Boolean);
  const avg = hist.length ? Math.round(hist.reduce((a, b) => a + b, 0) / hist.length) : 0;
  const nm = h('input', { class: 'in', value: c.name, 'aria-label': 'שם הקטגוריה' });
  const ev = h('select', { class: 'in', 'aria-label': 'כל כמה זמן מגיע חיוב' }, [[1, 'כל חודש'], [2, 'כל חודשיים (ארנונה, מים)'], [3, 'כל 3 חודשים'], [6, 'כל חצי שנה'], [12, 'פעם בשנה']].map(([v, l]) => h('option', { value: v, selected: (c.every || 1) === v || null }, l)));
  sheet('תקציב: ' + c.name, h('div', {}, inp,
    avg ? h('button', { class: 'chip', style: 'margin:10px auto 0;display:flex', onclick: () => inp.value = Math.ceil(avg / 5000) * 50 }, 'ממוצע ' + hist.length + ' חודשים: ' + E.fmt(avg) + ' · השתמש') : null,
    h('label', { class: 'f' }, 'שם'), nm,
    h('label', { class: 'f' }, 'החיוב מגיע'), ev, h('p', { class: 'small muted', style: 'margin:4px 0 0' }, 'התקציב נשאר חודשי. בחודש שבו מגיע חיוב של כמה חודשים, הוא נבדק מול התקציב של כל התקופה, ולא נחשב חריגה.'),
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' },
      h('button', { class: 'btn d', 'aria-label': 'מחיקת קטגוריה', onclick: async () => { if (await ask('למחוק את הקטגוריה "' + c.name + '"? תנועות שלה יחזרו לסיווג.')) { c.deleted = true; touch(c); S.tx.forEach(t => { if (t.catId === c.id) { t.catId = null; touch(t); } }); save(); closeSheet(); render(); } } }, ic('trash')),
      h('button', { class: 'btn p w', onclick: () => { c.budget = Math.max(0, E.toAg(inp.value) || 0); c.name = nm.value.trim() || c.name; c.every = +ev.value > 1 ? +ev.value : undefined; touch(c); save(); closeSheet(); render(); toast('נשמר'); } }, ic('check'), 'שמירה'))));
}
function editCategory() {
  let group = 'variable'; const nm = h('input', { class: 'in', placeholder: 'למשל: חתונות', 'aria-label': 'שם' });
  const seg = h('div', { class: 'seg' }, [['variable', 'משתנה'], ['fixed', 'קבועה']].map(([k, l]) => h('button', { 'aria-pressed': String(k === group), onclick: e => { group = k; seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); } }, l)));
  sheet('קטגוריה חדשה', h('div', {}, h('label', { class: 'f' }, 'שם'), nm, h('label', { class: 'f' }, 'סוג'), seg, ...moneyField('תקציב חודשי (₪)', 0),
    h('button', { class: 'btn p w', style: 'margin-top:16px', onclick: () => { if (!nm.value.trim()) return nm.focus(); const b = E.toAg(document.querySelector('[data-money]').value) || 0; S.categories.push(touch({ id: 'c' + E.uid(), name: nm.value.trim(), group, icon: 'package', budget: b })); save(); closeSheet(); render(); } }, 'הוספה')));
}
function suggestBudgets() {
  const sug = cats().map(c => { const h3 = [1, 2, 3].map(k => E.spentByCat(S, E.addMonths(ui.month, -k))[c.id] || 0).filter(Boolean); return { c, v: h3.length ? Math.ceil(h3.reduce((a, b) => a + b, 0) / h3.length / 5000) * 5000 : 0, n: h3.length }; }).filter(x => x.v);
  if (!sug.length) return toast('צריך לפחות חודש אחד של תנועות לפני שאוכל להציע');
  const total = sug.reduce((s, x) => s + x.v, 0), ia = E.incomeAgent(S, ui.month);
  sheet('הצעת תקציב', h('div', {},
    h('p', { class: 'muted small' }, 'ממוצע ההוצאה בפועל ב-3 החודשים הקודמים, מעוגל ל-50 ₪ כלפי מעלה.' + (ia.min && total > ia.min ? ' שימו לב: הסכום (' + E.fmt(total) + ') גבוה מהחודש הנמוך שלכם (' + E.fmt(ia.min) + ').' : '')),
    h('table', { class: 'preview' }, sug.map(x => h('tr', {}, h('td', {}, x.c.name), h('td', { class: 'faint' }, x.c.budget ? 'היום ' + E.fmt(x.c.budget) : 'אין'), h('td', { style: 'text-align:end;font-weight:700' }, money(x.v))))),
    h('button', { class: 'btn p w', style: 'margin-top:16px', onclick: () => { sug.forEach(x => { x.c.budget = x.v; touch(x.c); }); save(); closeSheet(); render(); toast('התקציב עודכן'); } }, ic('check'), 'להחיל את ההצעה')));
}
function editFixed(f) {
  const existing = f && f.id ? f : null, d = { catId: 'rent', dueDay: 1, ...(f || {}) };
  const nm = h('input', { class: 'in', value: d.name || '', placeholder: 'שכר דירה', 'aria-label': 'שם' });
  const amt = h('input', { class: 'in', inputmode: 'decimal', value: d.amount ? d.amount / 100 : '', 'aria-label': 'סכום' });
  const day = h('input', { class: 'in', type: 'number', min: 1, max: 31, value: d.dueDay || '', 'aria-label': 'יום חיוב' });
  const match = h('input', { class: 'in', value: d.match || '', placeholder: 'למשל: עיריית תל אביב', 'aria-label': 'מילה לזיהוי בדוח' });
  sheet(existing ? 'עריכת הוצאה קבועה' : 'הוצאה קבועה חדשה', h('div', {},
    h('div', { class: 'chips' }, ['שכר דירה', 'ארנונה', 'חשמל', 'מים', 'ועד בית', 'שכר לימוד', 'אינטרנט', 'סלולר', 'ביטוח רכב'].map(p => h('button', { class: 'chip', onclick: () => { nm.value = p; } }, p))),
    h('label', { class: 'f' }, 'שם'), nm, h('label', { class: 'f' }, 'סכום חודשי (₪)'), amt, h('label', { class: 'f' }, 'יום בחודש שבו זה יורד'), day,
    h('label', { class: 'f' }, 'איך זה מופיע בדוח (לא חובה)'), match, h('div', { class: 'small faint', style: 'margin-top:4px' }, 'בלי מילה, אזהה לפי קטגוריה וסכום דומה.'),
    h('label', { class: 'f' }, 'קטגוריה'), catGrid(d.catId, id => d.catId = id),
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' },
      existing ? h('button', { class: 'btn d', 'aria-label': 'מחיקה', onclick: () => { existing.deleted = true; touch(existing); save(); closeSheet(); render(); } }, ic('trash')) : null,
      h('button', { class: 'btn p w', onclick: () => {
        const a = E.toAg(amt.value); if (!nm.value.trim() || !a) return toast('חסר שם או סכום');
        const o = existing || { id: E.uid(), active: true }; Object.assign(o, { name: nm.value.trim(), amount: a, dueDay: Math.min(31, Math.max(1, +day.value || 1)), match: match.value.trim(), catId: d.catId }); touch(o);
        if (!existing) S.fixed.push(o); save(); closeSheet(); go('budget', { seg: 'fixed' }); toast('נשמר');
      } }, ic('check'), 'שמירה'))));
}
function editDebt(dbt) {
  const nm = h('input', { class: 'in', value: dbt ? dbt.name : '', placeholder: 'הלוואה לרכב', 'aria-label': 'שם' });
  const bal = h('input', { class: 'in', inputmode: 'decimal', value: dbt && dbt.balance ? dbt.balance / 100 : '', 'aria-label': 'יתרה' });
  const mon = h('input', { class: 'in', inputmode: 'decimal', value: dbt && dbt.monthly ? dbt.monthly / 100 : '', 'aria-label': 'החזר חודשי' });
  const rate = h('input', { class: 'in', inputmode: 'decimal', value: dbt && dbt.rate || '', 'aria-label': 'ריבית שנתית' });
  sheet(dbt ? 'עריכת הלוואה' : 'הלוואה חדשה', h('div', {}, h('label', { class: 'f' }, 'שם'), nm, h('label', { class: 'f' }, 'יתרת חוב (₪)'), bal, h('label', { class: 'f' }, 'החזר חודשי (₪)'), mon, h('label', { class: 'f' }, 'ריבית שנתית (%)'), rate,
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' },
      dbt ? h('button', { class: 'btn d', 'aria-label': 'מחיקה', onclick: () => { dbt.deleted = true; touch(dbt); save(); closeSheet(); render(); } }, ic('trash')) : null,
      h('button', { class: 'btn p w', onclick: () => { if (!nm.value.trim()) return nm.focus(); const o = dbt || { id: E.uid() }; Object.assign(o, { name: nm.value.trim(), balance: E.toAg(bal.value) || 0, monthly: E.toAg(mon.value) || 0, rate: parseFloat(rate.value) || 0 }); touch(o); if (!dbt) S.debts.push(o); save(); closeSheet(); render(); } }, ic('check'), 'שמירה'))));
}
function editGoal(g) {
  const d = { type: 'save', ...(g || {}) };
  const nm = h('input', { class: 'in', value: d.name || '', placeholder: 'קרן חירום', 'aria-label': 'שם היעד' });
  const tg = h('input', { class: 'in', inputmode: 'decimal', value: d.target != null && g ? Math.abs(d.target) / 100 : '', 'aria-label': 'סכום היעד' });
  const add = h('input', { class: 'in', inputmode: 'decimal', placeholder: '0', 'aria-label': 'הפקדה' });
  const dl = h('input', { class: 'in', type: 'month', value: d.deadline || '', 'aria-label': 'עד מתי' });
  const extra = h('div', {});
  let tSign = (d.target || 0) < 0 ? -1 : 1, aSign = 1;
  const signSeg = (get, set, opts) => { const s = h('div', { class: 'seg', style: 'margin-top:8px' }, opts.map(([k, l]) => h('button', { 'aria-pressed': String(get() === k), onclick: () => { set(k); s.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === k))); } }, l))); return s; };
  const drawExtra = () => extra.replaceChildren(...(d.type === 'save' ? [h('label', { class: 'f' }, g ? 'הפקדה או משיכה (₪)' : 'כמה כבר נחסך (₪)'), add, g ? signSeg(() => aSign, k => aSign = k, [[1, 'הפקדה'], [-1, 'משיכה']]) : null] : d.type === 'limit' ? [h('label', { class: 'f' }, 'על איזו קטגוריה (או כלום = כל ההוצאות)'), catGrid(d.catId, id => d.catId = d.catId === id ? null : id)] : [h('label', { class: 'f' }, 'היעד הוא יתרה של'), signSeg(() => tSign, k => tSign = k, [[1, 'פלוס'], [-1, 'מינוס']]), h('p', { class: 'small faint' }, 'למשל 0 = לצאת מהמינוס, או 5,000 = כרית ביטחון בעו"ש. ההתקדמות לפי היתרה שהזנתם.')]));
  const tseg = h('div', { class: 'seg' }, [['save', 'חיסכון'], ['balance', 'יתרה בעו"ש'], ['limit', 'תקרת הוצאה']].map(([k, l]) => h('button', { 'aria-pressed': String(d.type === k), onclick: e => { d.type = k; tseg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); drawExtra(); } }, l)));
  drawExtra();
  sheet(g ? g.name : 'יעד חדש', h('div', {}, h('label', { class: 'f' }, 'סוג'), tseg, h('label', { class: 'f' }, 'שם'), nm,
    h('label', { class: 'f' }, 'סכום היעד (₪)'), tg, extra, h('label', { class: 'f' }, 'עד מתי (לא חובה)'), dl,
    h('div', { class: 'row', style: 'margin-top:16px;gap:8px' },
      g ? h('button', { class: 'btn d', 'aria-label': 'מחיקה', onclick: () => { g.deleted = true; touch(g); save(); closeSheet(); render(); } }, ic('trash')) : null,
      h('button', { class: 'btn p w', onclick: () => {
        if (!nm.value.trim()) return nm.focus();
        const t = E.toAg(tg.value); if (t == null && d.type !== 'balance') return tg.focus();
        const o = g || { id: E.uid(), saved: 0 }; Object.assign(o, { name: nm.value.trim(), type: d.type, target: d.type === 'balance' ? tSign * Math.abs(t || 0) : t || 0, catId: d.type === 'limit' ? d.catId || null : null, deadline: dl.value || null });
        if (d.type === 'save') o.saved = (o.saved || 0) + aSign * Math.abs(E.toAg(add.value) || 0);
        if (d.type === 'balance' && o.start == null && S.bank) o.start = S.bank.balance;
        touch(o); if (!g) S.goals.push(o); save(); closeSheet(); render(); toast('היעד נשמר');
      } }, ic('check'), 'שמירה'))));
}

// ---------- סוכנים ----------
const AGENTS = [
  ['chief', "הצ'יף", 'מנהל את הצוות: מריץ את כל הסוכנים ומדרג משימות', 'crown', '#A78BFA', '#7C3AED', 'chief'],
  ['classify', 'סוכן הסיווג', 'משייך כל תנועה, לומד מכם ושואל כשלא בטוח', 'sparkles', '#22D3EE', '#3B82F6', 'q'],
  ['watch', 'שומר החריגות', 'קצב הוצאה, חריגות, חיובים כפולים', 'eye', '#F87171', '#F59E0B', 'alerts'],
  ['pay', 'סוכן התשלומים', 'מה ירד מהקבועות ומה נשאר לשלם', 'calendar', '#818CF8', '#6366F1', 'alerts'],
  ['income', 'סוכן ההכנסות', 'משכורות משתנות, ממוצע ותקציב בטוח', 'wallet', '#34D399', '#059669', 'alerts'],
  ['advisor', 'יועץ החיסכון', 'מאיפה אפשר לחסוך, עם סכום לכל הצעה', 'bulb', '#FBBF24', '#F59E0B', 'advisor'],
  ['qa', 'המשגיח', 'בודק תקינות: מספרים, תאריכים, כפילויות', 'scan', '#F472B6', '#DB2777', 'qa'],
  ['report', 'סוכן הדוח', 'בתחילת החודש: סיכום, חריגות והמלצות', 'file', '#FB923C', '#F472B6', 'report']
];
function vAgents() {
  const m = ui.month, t = today(), q = questions(), al = allAlerts(m), ch = A.chief(S, t), qa = A.qaCheck(S, t), adv = A.savingsAdvisor(S, m);
  const count = Object.assign({}, ch.counts, { chief: ch.tasks.length, classify: q.length, watch: al.filter(a => a.agent === 'watch').length, pay: al.filter(a => a.agent === 'pay').length, income: al.filter(a => a.agent === 'income').length, qa: qa.filter(i => i.level !== 'info').length, advisor: 0 });
  const v = h('div', {},
    h('div', { class: 'agents' }, AGENTS.map(([id, n, d, i, h1, h2, seg]) => h('button', { class: 'agent', style: `--h1:${h1};--h2:${h2}` + (id === 'chief' ? ';grid-column:1/-1;min-height:96px' : ''), 'aria-pressed': String(ui.aseg === seg), onclick: () => { ui.aseg = seg; render(); setTimeout(() => document.getElementById('agentOut').scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); } },
      h('div', { class: 'av' }, ic(i)), h('b', {}, n), h('span', {}, id === 'report' ? 'ב-' + (S.settings.reportDay || 10) + ' לחודש: סיכום, חריגות והמלצות' : d), count[id] ? h('span', { class: 'st on' }, count[id]) : h('span', { class: 'live', 'aria-label': 'פעיל' })))),
    h('div', { class: 'seg sec', role: 'group', id: 'agentOut', style: 'scroll-margin-top:80px' }, [['chief', 'משימות'], ['q', 'שאלות' + (q.length ? ' ' + q.length : '')], ['alerts', 'התראות'], ['advisor', 'חיסכון'], ['qa', 'תקינות'], ['report', 'דוח']].map(([k, l]) => h('button', { 'aria-pressed': String(ui.aseg === k), onclick: () => { ui.aseg = k; render(); } }, l))));
  const box = h('div', { class: 'sec stack' }); v.append(box);
  if (ui.aseg === 'chief') {
    box.append(h('div', { class: 'card' }, h('div', { class: 'row' }, h('div', { class: 'chip-ico', style: '--hue:#A78BFA' }, ic('crown')), h('b', { class: 'grow' }, ch.headline)),
      ch.tasks.length ? h('div', { style: 'margin-top:8px' }, ch.tasks.map((k, i) => h('button', { class: 'task', onclick: () => chiefGo(k.go) }, h('span', { class: 'n' }, i + 1), h('span', { class: 'grow' }, h('div', { class: 'small' }, k.text), h('div', { class: 'small faint' }, 'הוקצה ל' + ((AGENTS.find(a => a[0] === k.agent) || [0, 'סוכן התחזית'])[1]))), ic('chevL', 'sm')))) : h('p', { class: 'muted' }, 'אין משימות פתוחות.')));
  }
  if (ui.aseg === 'q') {
    if (!q.length) box.append(h('div', { class: 'card empty' }, ic('check'), h('div', {}, 'אין שאלות פתוחות. כל התנועות מסווגות.')));
    q.slice(0, 30).forEach(t => box.append(questionCard(t)));
    if (q.length > 30) box.append(h('p', { class: 'muted small' }, 'ועוד ' + (q.length - 30) + '. אחרי שתענו על אלה, עסקים חוזרים יסווגו לבד.'));
  }
  if (ui.aseg === 'alerts') { if (!al.length) box.append(h('div', { class: 'card empty' }, ic('check'), h('div', {}, 'אין התראות ל' + E.monthName(m)))); al.forEach(a => box.append(alertCard(a))); }
  if (ui.aseg === 'advisor') {
    box.append(h('div', { class: 'card hero', style: 'padding:18px' }, h('div', { class: 'lbl' }, 'פוטנציאל חיסכון שזיהיתי'), h('div', { class: 'big', style: 'font-size:32px' }, money(adv.total), h('span', { style: 'font-size:15px;font-weight:500' }, ' בחודש')),
      h('div', { class: 'small', style: 'color:#C7D2FE' }, adv.total ? 'כ-' + E.fmt(adv.total * 12) + ' בשנה · לפי ' + adv.basedOn + ' חודשים אחרונים' : 'לפי ' + adv.basedOn + ' חודשים אחרונים')));
    if (!adv.tips.length) box.append(h('div', { class: 'card empty' }, ic('bulb'), h('div', {}, 'צריך עוד קצת תנועות כדי שאוכל להמליץ.')));
    adv.tips.forEach(x => box.append(h('article', { class: 'alert', 'data-l': x.priority ? 'red' : 'good' }, h('div', { class: 'dot' }, ic('bulb', 'sm')),
      h('div', { class: 'grow' }, h('div', { class: 'row between' }, h('h3', {}, x.title), x.monthly ? h('b', { class: 'pos small' }, money(x.monthly), '/חודש') : null), h('p', {}, x.body),
        h('div', { class: 'acts' }, h('button', { class: 'btn sm', onclick: () => editGoal() }, 'להפוך ליעד'), h('button', { class: 'btn sm', onclick: () => { go('chat'); send('ספר לי עוד: ' + x.title); } }, ic('msg', 'sm'), 'לשאול את ' + botName()))))));
  }
  if (ui.aseg === 'qa') {
    box.append(h('div', { class: 'card row' }, h('div', { class: 'chip-ico', style: '--hue:#F472B6' }, ic('scan')), h('div', { class: 'grow' }, h('b', {}, qa.length ? 'המשגיח מצא ' + qa.length + ' דברים' : 'הכול תקין'), h('div', { class: 'small muted' }, 'בודק כל פתיחה: סכומים, תאריכים, כפילויות, קטגוריות, יתרה ותקציב'))));
    qa.forEach(i => box.append(h('article', { class: 'alert', 'data-l': i.level }, h('div', { class: 'dot' }, ic(i.level === 'info' ? 'sparkles' : 'alert', 'sm')), h('div', { class: 'grow' }, h('h3', {}, i.title), h('p', {}, i.body),
      i.fix ? h('div', { class: 'acts' }, h('button', { class: 'btn sm p', onclick: () => qaFix(i.fix) }, 'לתיקון')) : null))));
  }
  if (ui.aseg === 'report') box.append(reportView(ui.reportMonth || E.reportDue(S, t).month));
  // ידע מקצועי של הבוט: לחיצה פותחת את הצ'אט עם השאלה
  v.append(h('div', { class: 'card sec' }, h('div', { class: 'row' }, h('div', { class: 'chip-ico', style: '--hue:#A78BFA' }, ic('sparkles')), h('b', { class: 'grow' }, 'ידע מקצועי בצ\'אט')),
    h('p', { class: 'small muted', style: 'margin:6px 0 10px' }, 'עוסק פטור ועצמאים, דוחות וקנסות, זכויות צרכן, תביעות קטנות, והחלטות כספיות גדולות. מידע כללי, לא ייעוץ מס או ייעוץ משפטי.'),
    h('a', { class: 'btn sm', href: 'know.html', style: 'margin-bottom:10px;display:inline-flex' }, 'לדף הידע המלא'),
    h('div', { class: 'chips', style: 'flex-wrap:wrap' }, KNOWLEDGE.map(k => h('button', { class: 'chip', onclick: () => { ui.tab = 'chat'; render(); send(k.ask); } }, k.ask)))));
  return v;
}
function qaFix(f) {
  if (f.type === 'tx') { const t = S.tx.find(x => x.id === f.id); if (t) editTx(t); }
  else if (f.type === 'income') { const i = S.incomes.find(x => x.id === f.id); if (i) editIncome(i); }
  else if (f.type === 'cat') { const c = catById(f.id); if (c) editBudget(c); }
  else if (f.type === 'fixed') { const x = S.fixed.find(y => y.id === f.id); if (x) editFixed(x); }
  else if (f.type === 'bank') editBank();
  else if (f.type === 'budget') go('budget', { seg: 'budget' });
  else if (f.type === 'questions') go('agents', { aseg: 'q' });
}
function questionCard(t) {
  const c = h('article', { class: 'card q' });
  const head = h('div', { class: 'row between' }, h('div', { class: 'grow' }, h('div', { style: 'font-weight:700' }, t.desc), h('div', { class: 'small muted' }, t.date.slice(8) + '/' + t.date.slice(5, 7) + ' · ' + name(t.who) + (t.installment ? ' · תשלום ' + t.installment.n + '/' + t.installment.of : ''))), h('div', { class: 'amt' }, money(Math.abs(t.amount), t.kind === 'income' ? 'pos' : '')));
  c.append(head);
  if (t.kind === 'income') {
    // הכנסות שכבר רשומות באותו חודש (למשל משכורת שהוזנה ידנית): מראים אותן, כדי לא לספור פעמיים
    const had = live(S.incomes).filter(i => i.month === t.month && !i.fromTx);
    c.append(h('p', { class: 'small muted' }, 'הפקדה מדוח הבנק. להוסיף אותה להכנסות של ' + E.monthName(t.month) + '?'),
      had.length ? h('p', { class: 'small warn' }, 'שימו לב: ב' + E.monthName(t.month) + ' כבר רשומות ' + had.map(i => name(i.who) + ' ' + E.fmt(i.amount)).join(', ') + '. אם זו אותה משכורת, לחצו "כבר רשום".') : null,
      h('div', { class: 'opts' }, ['a', 'b', 'joint'].map(w => h('button', { class: 'chip', onclick: () => { S.incomes.push(touch({ id: E.uid(), month: t.month, amount: Math.abs(t.amount), who: w, source: t.desc, fromTx: t.id })); t.pendingIncome = false; touch(t); save(); render(); toast('נוסף להכנסות של ' + name(w)); } }, 'כן, של ' + name(w))),
        h('button', { class: 'chip', onclick: () => { t.pendingIncome = false; touch(t); save(); render(); } }, had.length ? 'כבר רשום / העברה' : 'לא, זו העברה')));
    return c;
  }
  const ambiguous = /יכול להיות/.test(t.askReason || '');
  let remember = !ambiguous;
  c.append(h('p', { class: 'small', style: 'color:var(--violet);margin:8px 0 0' }, 'הסוכן: ' + (t.askReason || 'לא בטוח בסיווג')));
  const pick = id => { t.catId = id; t.askReason = ''; touch(t); if (remember) learn(t.desc, id); save(); render(); toast((catById(id) || {}).name + (remember ? ' · אזכור לפעם הבאה' : '')); };
  const sug = (t.suggest || []).filter(id => catById(id));
  c.append(h('div', { class: 'opts' }, sug.map(id => h('button', { class: 'chip', onclick: () => pick(id) }, ic(catById(id).icon, 'sm'), catById(id).name)),
    h('button', { class: 'chip', onclick: () => sheet('איזו קטגוריה?', h('div', {}, h('p', { class: 'muted small' }, t.desc + ' · ' + E.fmt(t.amount)), catGrid(null, id => { closeSheet(); pick(id); }))) }, ic('list', 'sm'), sug.length ? 'אחר' : 'בחירת קטגוריה')),
    toggle('זכור לעסק הזה', remember, v => remember = v, ambiguous ? 'כבוי, כי העסק הזה יכול להיות כמה דברים' : null));
  return c;
}
function reportView(month) {
  const r = E.monthlyReport(S, month), cm = E.catMap(S);
  if (r.ready.incomes && r.ready.imports && !S.reportsSeen[month]) { S.reportsSeen[month] = Date.now(); save(); }
  const pick = h('div', { class: 'row between' }, h('button', { class: 'iconbtn', 'aria-label': 'חודש קודם', onclick: () => { ui.reportMonth = E.addMonths(month, -1); render(); } }, ic('chevR')),
    h('h2', { style: 'margin:0;font-size:18px' }, 'דוח ' + E.monthName(month)), h('button', { class: 'iconbtn', 'aria-label': 'חודש הבא', onclick: () => { ui.reportMonth = E.addMonths(month, 1); render(); } }, ic('chevL')));
  const checks = h('div', { class: 'card' }, h('div', { class: 'small muted', style: 'margin-bottom:4px' }, 'מוכנות הדוח'),
    [[r.ready.incomes, 'משכורות הוזנו', () => { ui.month = month; editIncome(); }], [r.ready.imports, 'דוח אשראי/בנק הועלה', pickStatement], [!r.ready.pending, r.ready.pending ? (r.ready.pending === 1 ? 'תנועה אחת ממתינה' : r.ready.pending + ' תנועות ממתינות') + ' לסיווג' : 'כל התנועות מסווגות', () => { ui.aseg = 'q'; render(); }]]
      .map(([ok, l, f]) => h('button', { class: 'check', style: 'width:100%;text-align:start', onclick: ok ? null : f }, h('span', { class: ok ? 'pos' : 'warn' }, ic(ok ? 'check' : 'alert', 'sm')), h('span', { class: 'grow' }, l), ok ? null : h('span', { class: 'link' }, 'השלמה'))));
  const k = h('div', { class: 'report-k' },
    h('div', { class: 'kpi' }, h('span', {}, 'הכנסות'), h('b', {}, money(r.income, 'pos'))), h('div', { class: 'kpi' }, h('span', {}, 'הוצאות'), h('b', {}, money(r.expenses))),
    h('div', { class: 'kpi' }, h('span', {}, 'הלוואות'), h('b', {}, money(r.debts))), h('div', { class: 'kpi' }, h('span', {}, 'מאזן'), h('b', {}, money(r.balance, r.balance < 0 ? 'neg' : 'pos'))));
  const notes = h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'הערות הסוכן')),
    r.notes.length ? r.notes.map(n => h('div', { class: 'note' }, h('span', { class: n.level === 'red' ? 'neg' : n.level === 'good' ? 'pos' : 'warn' }, ic(n.level === 'good' ? 'check' : 'alert', 'sm')), h('span', {}, n.text))) : h('p', { class: 'muted small' }, 'אין מספיק נתונים לחודש הזה.'));
  const recs = r.recs.length ? h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'המלצות לחודש הבא')), r.recs.map(x => h('div', { class: 'note' }, h('span', { style: 'color:var(--violet)' }, ic('sparkles', 'sm')), h('span', {}, x)))) : null;
  const spent = E.spentByCat(S, month), byCat = Object.keys(spent).filter(id => spent[id] > 0).sort((a, b) => spent[b] - spent[a]).slice(0, 8), mx = Math.max(1, ...byCat.map(id => Math.max(spent[id], (cm[id] || {}).budget || 0)));
  const bars = byCat.length ? h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'לאן הלך הכסף')),
    byCat.map(id => { const c = cm[id], b = c && E.budgetFor(c, spent[id]); return h('div', { style: 'margin:10px 0' }, h('div', { class: 'row between small' }, h('span', {}, c ? c.name : 'לא מסווג'), h('span', {}, money(spent[id]), b ? [' / ', money(b)] : '')),
      h('div', { class: 'bar', style: 'position:relative' }, h('i', { class: b && spent[id] > b ? 'r' : '', style: 'width:' + spent[id] / mx * 100 + '%' }), b ? h('span', { 'aria-hidden': 'true', style: `position:absolute;top:-2px;bottom:-2px;inset-inline-start:${b / mx * 100}%;width:2px;background:#fff;opacity:.7` }) : null)); })) : null;
  const who = Object.keys(r.byWho).length > 1 ? h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'לפי מי הוציא')), Object.entries(r.byWho).map(([w, s]) => h('div', { class: 'row between note' }, h('span', {}, name(w)), money(s)))) : null;
  const top = r.top.length ? h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'העסקים הגדולים')), r.top.map(t => h('div', { class: 'row between note' }, h('span', { class: 'ell' }, t.name + ' (' + t.n + ')'), money(t.sum)))) : null;
  const share = h('button', { class: 'btn w', onclick: () => shareText('דוח ' + E.monthName(month) + '\nהכנסות ' + E.fmt(r.income) + ' · הוצאות ' + E.fmt(r.expenses) + ' · מאזן ' + E.fmt(r.balance) + '\n\n' + r.notes.map(n => '• ' + n.text).join('\n') + (r.recs.length ? '\n\nהמלצות:\n' + r.recs.map(x => '• ' + x).join('\n') : '')) }, ic('share'), 'שיתוף הדוח');
  return h('div', { class: 'stack' }, pick, checks, k, notes, recs, bars, who, top, share);
}
async function shareText(text) {
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('הועתק. אפשר להדביק בוואטסאפ'); } } catch (e) { /* המשתמש ביטל */ }
}

// ---------- ייבוא דוחות ----------
function pickStatement() { const f = $('#fileStmt'); f.value = ''; f.click(); }
// אפשר לבחור כמה דוחות יחד (כל כרטיסי האשראי + העו"ש). כל דוח נפתח בתורו, ושום דבר לא נמחק.
let stmtQueue = [], stmtRun = null;
$('#fileStmt').onchange = e => {
  stmtQueue = [...e.target.files]; if (!stmtQueue.length) return;
  stmtRun = { total: stmtQueue.length, idx: 0, n: 0, files: 0, months: {} };
  nextStatement();
};
async function nextStatement() {
  const file = stmtQueue.shift();
  if (!file) return finishStatements();
  stmtRun.idx++;
  try {
    const sheets = await readSheets(file);
    let best = null;
    sheets.forEach(s => { const d = E.detectColumns(s.rows); if (d && (!best || Object.keys(d.map).length > Object.keys(best.det.map).length)) best = { ...s, det: d }; });
    if (!best) best = { ...sheets[0], det: { headerRow: 0, map: {} } };
    importSheet(file.name, best.rows, best.det);
  } catch (err) { console.error(err); toast('לא הצלחתי לקרוא את ' + file.name + ': ' + err.message); nextStatement(); }
}
function finishStatements() {
  const r = stmtRun; stmtRun = null; closeSheet();
  if (!r || !r.files) return;
  // עוברים לחודש שבו נכנסו הכי הרבה תנועות, ואומרים במפורש שהשאר בחודשים אחרים
  const ms = Object.keys(r.months).sort((a, b) => r.months[b] - r.months[a]);
  if (ms[0]) ui.month = ms[0];
  const q = questions().length;
  toast('יובאו ' + r.n + ' תנועות מ-' + (r.files === 1 ? 'דוח אחד' : r.files + ' דוחות') + (ms.length > 1 ? ' · ב-' + ms.length + ' חודשים, החליפו חודש למעלה' : '') + (q ? ' · ' + q + ' שאלות מהסוכן' : ''));
  go(q ? 'agents' : 'home', q ? { aseg: 'q' } : {});
}
// "כרטיס 1234" מתוך שורות הפתיחה של הדוח, כדי שנדע מאיזה כרטיס כל תנועה
function guessAccount(rows, headerRow, kind, map) {
  if (kind === 'bank') return 'עו"ש';
  if (map && map.card != null) { const cs = [...new Set(rows.slice(headerRow + 1).map(r => String((r || [])[map.card] || '').trim()).filter(v => /^\d{4}$/.test(v)))]; if (cs.length === 1) return 'כרטיס ' + cs[0]; if (cs.length > 1) return ''; }
  const top = rows.slice(0, Math.max(headerRow, 1)).map(r => (r || []).join(' ')).join(' ');
  const m = top.match(/(?:כרטיס|card|מסתיים)[^\d]{0,25}(\d{4})(?!\d)/i);
  return m ? 'כרטיס ' + m[1] : '';
}
function loadScript(src) { return new Promise((ok, no) => { if (window.XLSX) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('נדרש חיבור לאינטרנט בפעם הראשונה כדי לקרוא קבצי Excel')); document.head.append(s); }); }
async function readSheets(file) {
  const buf = await file.arrayBuffer();
  if (/\.(csv|txt)$/i.test(file.name)) {
    let text; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('windows-1255').decode(buf); }
    return [{ name: file.name, rows: parseCSV(text.replace(/^﻿/, '')) }];
  }
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
    toast('קורא את ה-PDF...');
    const pdfjs = await import(PDFJS_URL).catch(() => { throw new Error('נדרש חיבור לאינטרנט כדי לקרוא PDF'); });
    pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_URL.replace('pdf.min.mjs', 'pdf.worker.min.mjs');
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise, pages = [];
    for (let p = 1; p <= doc.numPages; p++) pages.push((await (await doc.getPage(p)).getTextContent()).items.map(it => ({ x: it.transform[4], y: it.transform[5], w: it.width, str: it.str })));
    if (!pages.some(p => p.length)) throw new Error('ה-PDF הוא תמונה סרוקה בלי טקסט. הורידו מהבנק קובץ אקסל או PDF רגיל');
    return [{ name: file.name, rows: E.pdfRows(pages) }];
  }
  toast('קורא את הקובץ...');
  await loadScript(XLSX_URL);
  const wb = XLSX.read(buf, { type: 'array' }); // מספרי תאריך של אקסל, לא Date: ה-Date של הספרייה יוצא יום אחד מוקדם בשעון ישראל
  return wb.SheetNames.map(n => ({ name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) }));
}
function parseCSV(text) {
  const first = text.split(/\r?\n/).slice(0, 10).join('\n');
  const delim = [',', ';', '\t'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function importSheet(fileName, rows, det) {
  const kind0 = det.map.debit != null || det.map.credit != null || det.map.balance != null ? 'bank' : 'credit';
  const st = { kind: kind0, who: 'joint', headerRow: det.headerRow, map: { ...det.map }, account: guessAccount(rows, det.headerRow, kind0, det.map), rates: {}, fxTried: false };
  const known = [...new Set(live(S.tx).map(t => t.account).filter(Boolean))];
  const panelBody = h('div', {});
  const FIELDS = [['date', 'תאריך', 1], ['desc', 'שם העסק / תיאור', 1], ['charge', 'סכום חיוב', 0], ['deal', 'סכום עסקה (גיבוי)', 0], ['debit', 'חובה (בנק)', 0], ['credit', 'זכות (בנק)', 0], ['extra', 'פירוט נוסף / תשלומים', 0], ['sector', 'ענף (מחברת האשראי)', 0]];
  let res, rec;
  function compute() {
    res = E.rowsToTransactions(rows, { reportDay: S.settings.reportDay || 10, rates: st.rates, kind: st.kind, who: st.who, account: st.account, rules: S.rules, existingKeys: new Set(live(S.tx).map(t => t.key).filter(Boolean)), map: st.map, headerRow: st.headerRow });
    rec = A.reconcile(S.tx, res.txs);
  }
  function draw() {
    compute();
    if (res.needRates.length && !st.fxTried) { // עסקאות במטבע זר: מביאים שער עדכני פעם אחת, ואפשר לתקן ידנית
      st.fxTried = true;
      fetch(FX_URL + res.needRates.join(','), { signal: AbortSignal.timeout(8000) }).then(r => r.json()).then(j => {
        Object.entries(j.rates || {}).forEach(([c, v]) => { if (v > 0 && !st.rates[c]) st.rates[c] = Math.round(10000 / v) / 10000; });
        st.fxDate = j.date; draw();
      }).catch(() => draw());
    }
    const header = rows[st.headerRow] || [];
    const kindSeg = h('div', { class: 'seg' }, [['credit', 'דוח אשראי'], ['bank', 'דוח בנק (עו"ש)']].map(([k, l]) => h('button', { 'aria-pressed': String(st.kind === k), onclick: () => { if (st.kind !== k && (!st.account || st.account === 'עו"ש')) st.account = k === 'bank' ? 'עו"ש' : ''; st.kind = k; draw(); } }, l)));
    const acc = h('input', { class: 'in', value: st.account, placeholder: st.kind === 'bank' ? 'עו"ש' : 'למשל: מקס של רן', 'aria-label': 'שם הכרטיס או החשבון', oninput: e => { st.account = e.target.value.trim(); } });
    const accChips = known.length ? h('div', { class: 'chips', style: 'margin-top:6px' }, known.map(a => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.account === a), onclick: () => { st.account = a; draw(); } }, a))) : null;
    const mapping = h('details', { open: !(st.map.date != null && st.map.desc != null) || null }, h('summary', { class: 'link', style: 'list-style:none' }, ic('sliders', 'sm'), 'התאמת עמודות (זוהה אוטומטית)'),
      h('label', { class: 'f' }, 'שורת הכותרות'), h('input', { class: 'in', type: 'number', min: 1, value: st.headerRow + 1, onchange: e => { st.headerRow = Math.max(0, (+e.target.value || 1) - 1); draw(); } }),
      FIELDS.map(([f, l]) => [h('label', { class: 'f' }, l), h('select', { class: 'in', onchange: e => { const v = e.target.value; if (v === '') delete st.map[f]; else st.map[f] = +v; draw(); } },
        h('option', { value: '' }, '— אין —'), header.map((c, i) => h('option', { value: i, selected: st.map[f] === i || null }, (String(c).trim() || 'עמודה ' + (i + 1)).slice(0, 40))))]));
    const months = {}; res.txs.forEach(t => months[t.month] = (months[t.month] || 0) + 1);
    const pend = res.txs.filter(t => (t.kind === 'expense' || t.kind === 'refund') && !t.catId).length;
    const total = res.txs.filter(t => t.kind === 'expense' || t.kind === 'refund').reduce((s, t) => s + t.amount, 0);
    const stats = h('div', { class: 'report-k', style: 'margin-top:14px' },
      h('div', { class: 'kpi' }, h('span', {}, 'תנועות חדשות'), h('b', {}, res.txs.length)), h('div', { class: 'kpi' }, h('span', {}, 'סה"כ הוצאות'), h('b', {}, money(total))),
      h('div', { class: 'kpi' }, h('span', {}, 'הסוכן ישאל על'), h('b', { class: pend ? 'warn' : '' }, pend)), h('div', { class: 'kpi' }, h('span', {}, 'כבר קיימות (דילוג)'), h('b', {}, res.duplicates)));
    const fxBox = res.currencies.length ? h('div', { class: 'note', style: 'margin-top:12px' },
      h('p', { class: 'small', style: 'margin:0 0 6px' }, ic('repeat', 'sm'), ' עסקאות במטבע זר מומרות לשקלים לפי השער כאן' + (st.fxDate ? ' (שער יציג אירופי מ-' + st.fxDate.slice(8) + '/' + st.fxDate.slice(5, 7) + ')' : '') + '. הכרטיס מחייב לפי השער ביום החיוב, אז זו הערכה. אפשר לתקן:'),
      res.currencies.map(c => h('div', { class: 'row', style: 'gap:8px;align-items:center;margin-top:4px' }, h('span', { style: 'min-width:90px' }, '1 ' + c + ' ='),
        h('input', { class: 'in', type: 'number', step: '0.0001', min: 0, inputmode: 'decimal', style: 'max-width:120px', value: st.rates[c] || '', placeholder: st.fxTried && !st.rates[c] ? 'הזינו שער' : 'טוען...', 'aria-label': 'שער ' + c + ' בשקלים',
          onchange: e => { const v = +e.target.value; if (v > 0) st.rates[c] = v; else delete st.rates[c]; draw(); } }), h('span', {}, '₪'))),
      res.needRates.length ? h('p', { class: 'small warn', style: 'margin:6px 0 0' }, 'בלי שער, העסקאות ב-' + res.needRates.join(', ') + ' לא ייובאו.') : null) : null;
    const info = [res.settlements ? h('p', { class: 'small muted' }, ic('repeat', 'sm'), ' ' + res.settlements + ' חיובי כרטיס אשראי לא ייספרו, כדי שלא תספרו פעמיים את מה שכבר בדוח האשראי.') : null,
      res.incomes ? h('p', { class: 'small muted' }, ic('wallet', 'sm'), ' ' + (res.incomes === 1 ? 'הכנסה אחת' : res.incomes + ' הכנסות') + ' מהבנק. אשאל אם להוסיף אותן להכנסות.') : null,
      rec.matches.length ? h('p', { class: 'small muted' }, ic('check', 'sm'), ' ' + rec.matches.length + ' כבר הוזנו ידנית, בקבלה או בצ\'אט. אחבר אותן לשורה מהדוח בלי לספור פעמיים.') : null,
      st.kind === 'bank' && res.balance ? h('p', { class: 'small muted' }, ic('landmark', 'sm'), ' יתרה בדוח: ' + E.fmt(res.balance.balance) + ' (נכון ל-' + res.balance.asOf.slice(8) + '/' + res.balance.asOf.slice(5, 7) + '). אעדכן את יתרת העו"ש.') : null,
      Object.keys(months).length > 1 ? h('p', { class: 'small muted' }, ic('calendar', 'sm'), ' התנועות מתחלקות על ' + Object.keys(months).length + ' חודשים: ' + Object.keys(months).sort().map(m => E.monthName(m) + ' (' + months[m] + ')').join(', ') + '.') : null];
    const prev = h('table', { class: 'preview' }, res.txs.slice(0, 8).map(t => h('tr', {}, h('td', { class: 'faint num' }, t.date.slice(8) + '/' + t.date.slice(5, 7)), h('td', {}, t.desc, t.installment ? h('span', { class: 'pill c', style: 'margin-inline-start:4px' }, t.installment.n + '/' + t.installment.of) : null),
      h('td', {}, t.kind === 'settlement' ? h('span', { class: 'faint' }, 'התחשבנות') : t.kind === 'income' ? h('span', { class: 'pos' }, 'הכנסה') : t.catId ? (catById(t.catId) || {}).name : h('span', { class: 'pill' }, 'שאלה')), h('td', { style: 'text-align:end' }, money(Math.abs(t.amount), t.kind === 'income' ? 'pos' : '')))));
    panelBody.replaceChildren(h('div', {},
      h('p', { class: 'small muted', style: 'margin-top:0' }, fileName + (res.month ? ' · ' + E.monthName(res.month) : '')),
      h('label', { class: 'f' }, 'סוג הדוח'), kindSeg, h('label', { class: 'f' }, 'של מי הכרטיס / החשבון'), whoSeg(st.who, w => { st.who = w; compute(); }),
      h('label', { class: 'f' }, st.kind === 'bank' ? 'שם החשבון' : 'איזה כרטיס'), acc, accChips, mapping,
      res.txs.length ? [stats, fxBox, info, h('div', { class: 'sec-h', style: 'margin-top:14px' }, h('h2', {}, 'תצוגה מקדימה')), prev] :
        [fxBox, h('div', { class: 'card empty', style: 'margin-top:14px' }, ic('alert'), h('div', {}, res.duplicates ? 'כל התנועות בקובץ כבר קיימות.' : 'לא מצאתי תנועות. בדקו את התאמת העמודות למעלה.'))],
      h('button', { class: 'btn p w', style: 'margin-top:16px', disabled: !(res.txs.length || (st.kind === 'bank' && res.balance)) || null, onclick: commit }, ic('check'), res.txs.length ? 'ייבוא ' + res.txs.length + ' תנועות' : 'עדכון היתרה בלבד'),
      stmtRun && stmtRun.total > 1 ? h('button', { class: 'btn w', style: 'margin-top:8px', onclick: () => nextStatement() }, stmtQueue.length ? 'דילוג לדוח הבא' : 'דילוג וסיום') : null));
  }
  function commit() {
    compute(); const now = Date.now();
    rec.matches.forEach(({ existing, incoming }) => Object.assign(existing, { key: incoming.key, matchedKey: incoming.key, date: incoming.date, month: incoming.month, statementDesc: incoming.desc, updatedAt: now }));
    const importId = 'imp' + now.toString(36);
    rec.toAdd.forEach(t => S.tx.push(Object.assign(t, { id: E.uid(), updatedAt: now, pendingIncome: t.kind === 'income', importId, importName: fileName })));
    E.matchSettlements(S, now); // חיובי כרטיס שכבר ירדו מהעו"ש לא יורדו שוב בתחזית
    // יתרה מהדוח: רק אם היא עדכנית יותר ממה שכבר ידוע
    if (st.kind === 'bank' && res.balance && (!S.bank || !S.bank.asOf || res.balance.asOf >= S.bank.asOf)) A.applyAction(S, { type: 'setBalance', balance: res.balance.balance, asOf: res.balance.asOf }, today());
    save();
    if (!stmtRun) stmtRun = { total: 1, idx: 1, n: 0, files: 0, months: {} };
    stmtRun.n += res.txs.length; stmtRun.files++;
    res.txs.forEach(t => stmtRun.months[t.month] = (stmtRun.months[t.month] || 0) + 1);
    nextStatement();
  }
  sheet(stmtRun && stmtRun.total > 1 ? 'ייבוא דוח ' + stmtRun.idx + ' מתוך ' + stmtRun.total : 'ייבוא דוח', panelBody);
  draw();
}

// ---------- תיקון חודש: הכל נרשם בחודש הלא נכון ----------
function moveMonthCard() {
  const ms = [...new Set(live(S.tx).map(t => t.month).concat(live(S.incomes).map(i => i.month)).filter(Boolean))].sort().reverse();
  if (!ms.length) return null;
  const st = { from: ms.includes(ui.month) ? ui.month : ms[0], what: 'all' };
  st.to = E.addMonths(st.from, -1);
  const opts = (list, v) => list.map(m => h('option', { value: m, selected: m === v || null }, E.monthName(m)));
  const near = m => [-3, -2, -1, 1, 2, 3].map(k => E.addMonths(m, k));
  const toSel = h('select', { class: 'in', 'aria-label': 'לחודש', onchange: e => st.to = e.target.value }, opts(near(st.from), st.to));
  return h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'תיקון חודש')),
    h('p', { class: 'small muted', style: 'margin-top:0' }, 'נרשם בחודש הלא נכון? מעבירים בלחיצה את כל התנועות וההכנסות של חודש לחודש אחר. אפשר גם לבקש מהבוט בצ\'אט.'),
    h('label', { class: 'f' }, 'מחודש'), h('select', { class: 'in', 'aria-label': 'מחודש', onchange: e => { st.from = e.target.value; st.to = E.addMonths(st.from, -1); toSel.replaceChildren(...opts(near(st.from), st.to)); } }, opts(ms, st.from)),
    h('label', { class: 'f' }, 'לחודש'), toSel,
    h('label', { class: 'f' }, 'מה להעביר'), h('select', { class: 'in', 'aria-label': 'מה להעביר', onchange: e => st.what = e.target.value }, [['all', 'הכל: תנועות והכנסות'], ['tx', 'רק תנועות'], ['incomes', 'רק הכנסות']].map(([v, l]) => h('option', { value: v }, l))),
    h('button', { class: 'btn w', style: 'margin-top:12px', onclick: async () => {
      const n = (st.what !== 'incomes' ? live(S.tx).filter(t => t.month === st.from).length : 0) + (st.what !== 'tx' ? live(S.incomes).filter(i => i.month === st.from).length : 0);
      if (!n) return toast('אין מה להעביר ב' + E.monthName(st.from));
      if (!await ask('להעביר ' + n + ' רשומות מ' + E.monthName(st.from) + ' ל' + E.monthName(st.to) + '?', 'העברה', 'ביטול')) return;
      const r = A.applyAction(S, { type: 'moveMonth', from: st.from, to: st.to, what: st.what }, today());
      if (!r.ok) return toast(r.text || 'לא הצלחתי');
      ui.month = st.to; save(); render(); toast('הועברו ' + r.count + ' רשומות ל' + E.monthName(st.to));
    } }, ic('calendar', 'sm'), ' העברה'));
}

// ---------- דוחות שהועלו: רשימה ומחיקה של דוח שלם ----------
// תנועות ישנות בלי importId: מקבצים לפי זמן היצירה שבתוך ה-id (רצף של עד 3 דקות = אותו ייבוא)
function importGroups() {
  const created = t => parseInt(String(t.id).slice(0, -6), 36) || 0;
  const imported = live(S.tx).filter(t => t.source === 'credit' || t.source === 'bank').sort((a, b) => created(a) - created(b));
  const groups = {}; let legacy = null, lastTs = 0;
  imported.forEach(t => {
    let k = t.importId;
    if (!k) { const ts = created(t); if (!legacy || ts - lastTs > 180000 || legacy.src !== t.source) legacy = { k: 'old' + ts, src: t.source }; lastTs = ts; k = legacy.k; }
    const g = groups[k] = groups[k] || { id: k, name: t.importName || '', account: t.account || '', source: t.source, at: created(t), txs: [] };
    g.txs.push(t);
  });
  return Object.values(groups).sort((a, b) => b.at - a.at);
}
function importsCard() {
  const gs = importGroups();
  if (!gs.length) return null;
  const row = g => {
    const months = [...new Set(g.txs.map(t => t.month))].sort().map(m => E.monthName(m)).join(', ');
    const label = g.account || g.name || (g.source === 'bank' ? 'דוח בנק' : 'דוח אשראי');
    return h('div', { class: 'row between note', style: 'gap:8px' },
      h('div', { class: 'grow', style: 'min-width:0' }, h('div', { class: 'ell', style: 'font-weight:600' }, label),
        h('div', { class: 'small faint' }, g.txs.length + ' תנועות · ' + months + ' · הועלה ' + new Date(g.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) + (g.name && g.name !== label ? ' · ' + g.name : ''))),
      h('button', { class: 'iconbtn', 'aria-label': 'מחיקת הדוח ' + label, onclick: async () => {
        if (!await ask('למחוק את "' + label + '" עם ' + g.txs.length + ' התנועות שלו? אחר כך אפשר להעלות אותו מחדש.', 'מחיקה', 'ביטול')) return;
        const now = Date.now(); g.txs.forEach(t => { t.deleted = true; t.updatedAt = now; });
        save(); render(); toast('הדוח נמחק. אפשר להעלות אותו מחדש');
      } }, ic('trash', 'sm')));
  };
  return h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'דוחות שהועלו')),
    h('p', { class: 'small muted', style: 'margin-top:0' }, 'העליתם דוח לא נכון, או רוצים להעלות מחדש? מוחקים כאן את כל התנועות שלו בלחיצה. תנועות שהזנתם ידנית לא נפגעות.'),
    gs.map(row));
}

// ---------- תצוגה: כהה / בהירה / לפי הטלפון. נשמר רק במכשיר הזה ----------
const THEMES = [['dark', 'כהה'], ['light', 'בהירה'], ['auto', 'לפי הטלפון']];
const themePref = () => { try { return localStorage.getItem('kesef_theme') || 'dark'; } catch { return 'dark'; } };
const lightMQ = matchMedia('(prefers-color-scheme: light)');
function applyTheme() {
  const t = themePref(), light = t === 'light' || (t === 'auto' && lightMQ.matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = light ? '#EDF1FA' : '#070B16';
}
if (lightMQ.addEventListener) lightMQ.addEventListener('change', applyTheme);
applyTheme();
const themeCard = () => h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'תצוגה')),
  h('div', { class: 'seg', role: 'group', 'aria-label': 'ערכת צבעים' }, THEMES.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(themePref() === k), onclick: () => { try { localStorage.setItem('kesef_theme', k); } catch {} applyTheme(); render(); } }, l))));

// ---------- הגדרות וסנכרון ----------
function vSettings() {
  const a = h('input', { class: 'in', value: S.settings.names.a, 'aria-label': 'השם שלך' }), b = h('input', { class: 'in', value: S.settings.names.b, 'aria-label': 'שם בת/בן הזוג' });
  const day = h('input', { class: 'in', type: 'number', min: 1, max: 28, value: S.settings.reportDay, 'aria-label': 'יום הדוח' });
  const saveNames = () => { S.settings.names = { a: a.value.trim() || 'אני', b: b.value.trim() || 'הודיה' }; S.settings.reportDay = Math.min(28, Math.max(1, +day.value || 10)); save(); render(); toast('נשמר'); };
  const stats = live(S.tx).length + ' תנועות · ' + Object.keys(S.rules).length + ' כללים שהסוכן למד';
  const inst = h('div', {});
  if (cap.desktop && cap.desktop.install) cap.desktop.install.state().then(st => { if (st === 'available') inst.append(h('button', { class: 'btn p w', style: 'margin-top:10px', onclick: () => cap.desktop.install.request().catch(() => toast('ההתקנה בוטלה')) }, ic('download'), 'התקנה כאפליקציה במחשב')); }).catch(() => {});
  const claudeBox = cap.db || cap.sample ? h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'מחובר ל-Claude')),
    h('p', { class: 'small muted', style: 'margin:0' }, [cap.db ? (cap.cloudOk ? 'הנתונים מסונכרנים אוטומטית בענן בין כל מי שהאפליקציה משותפת איתו.' : 'מתחבר לענן...') : '', cap.sample ? botName() + ' וקריאת הקבלות עובדים עם Claude, בלי מפתח.' : ''].join(' ')), inst) : null;
  return h('div', { class: 'stack' }, claudeBox, themeCard(),
    h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'אנחנו')), h('label', { class: 'f' }, 'השם שלך'), a, h('label', { class: 'f' }, 'בת/בן הזוג'), b,
      h('label', { class: 'f' }, 'באיזה יום בחודש מגיע הדוח'), day, h('button', { class: 'btn p w', style: 'margin-top:14px', onclick: saveNames }, 'שמירה')),
    importsCard(),
    moveMonthCard(),
    h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'בנק ואשראי')),
      h('button', { class: 'btn w', onclick: editBank }, ic('landmark'), S.bank ? 'יתרה: ' + E.fmt(S.bank.balance) + ' · עדכון' : 'הזנת יתרה בעו"ש'),
      h('label', { class: 'f' }, 'באיזה יום בחודש יורד חיוב האשראי'), h('input', { class: 'in', type: 'number', min: 1, max: 28, value: S.settings.cardDay || 10, 'aria-label': 'יום חיוב אשראי', onchange: e => { S.settings.cardDay = Math.min(28, Math.max(1, +e.target.value || 10)); save(); toast('נשמר'); } })),
    h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'המוח של ' + botName())),
      h('p', { class: 'small muted', style: 'margin-top:0' }, 'בלי חיבור, ' + botName() + ' עובד במוח מקומי שמבין פקודות נפוצות, בלי אינטרנט ובלי לשלוח נתונים. כדי שיבין כל ניסוח וידבר כמו בן אדם, אפשר לחבר מפתח חינמי של Google Gemini: נכנסים ל-aistudio.google.com, "Get API key", ומדביקים כאן. במצב הזה סיכום הנתונים (סכומים, קטגוריות, שמות שהזנתם) נשלח ל-Google בכל שאלה.'),
      h('label', { class: 'f' }, 'שם הבוט'), h('input', { class: 'in', value: botName(), 'aria-label': 'שם הבוט', onchange: e => { S.settings.botName = e.target.value.trim() || 'כספי'; save(); toast('נשמר'); } }),
      h('label', { class: 'f' }, 'מפתח Gemini (לא חובה)'), h('input', { class: 'in', type: 'password', autocomplete: 'off', value: (S.settings.ai || {}).key || '', 'aria-label': 'מפתח Gemini', placeholder: 'AIza...', onchange: e => { S.settings.ai = Object.assign({ model: 'gemini-flash-latest' }, S.settings.ai, { key: e.target.value.trim() }); save(); toast(e.target.value.trim() ? 'המוח החכם חובר' : 'חזרה למוח המקומי'); } }),
      h('label', { class: 'f' }, 'מודל'), h('input', { class: 'in', value: ((S.settings.ai || {}).model || '').replace('gemini-flash-latest', '') || BRAIN_MODEL, 'aria-label': 'שם המודל', dir: 'ltr', onchange: e => { S.settings.ai = Object.assign({}, S.settings.ai, { model: e.target.value.trim() || 'gemini-flash-latest' }); save(); } }),
      h('div', { class: 'row', style: 'gap:8px;margin-top:12px' },
        h('button', { class: 'btn sm w', onclick: () => sheet('מה ' + botName() + ' זוכר', h('div', {}, live(S.memory || []).length ? live(S.memory).map(m => h('div', { class: 'row between note' }, h('span', {}, m.text), h('button', { class: 'iconbtn', 'aria-label': 'מחיקה מהזיכרון', onclick: e => { m.deleted = true; m.updatedAt = Date.now(); save(); e.currentTarget.parentElement.remove(); } }, ic('trash', 'sm')))) : h('p', { class: 'muted' }, 'עוד אין זיכרונות. כתבו בצ\'אט "תזכור ש..."'))) }, 'זיכרון'),
        h('button', { class: 'btn sm w', onclick: async () => { if (await ask('לנקות את היסטוריית הצ\'אט? הזיכרון נשאר.')) { S.chat = []; save(); toast('נוקה'); } } }, 'ניקוי צ\'אט'))),
    cap.db ? null : familyCard(),
    h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'גיבוי בקובץ')),
      h('p', { class: 'small muted', style: 'margin-top:0' }, 'קובץ עם כל הנתונים, לגיבוי או להעברה ידנית. הקליטה ממזגת: שום דבר לא נמחק, הגרסה העדכנית מנצחת.'),
      h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'btn w', onclick: exportBackup }, ic('share'), 'שליחת קובץ'), h('button', { class: 'btn w', onclick: () => { const f = $('#fileBackup'); f.value = ''; f.click(); } }, ic('download'), 'קליטת קובץ'))),
    h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'התקנה כאפליקציה')),
      h('p', { class: 'small muted', style: 'margin:0' }, 'אייפון: Safari ← כפתור השיתוף ← "הוספה למסך הבית". אנדרואיד: Chrome ← תפריט ⋮ ← "התקנת אפליקציה". אחרי ההתקנה היא נפתחת במסך מלא ועובדת גם בלי אינטרנט.')),
    h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'פרטיות')), h('p', { class: 'small muted', style: 'margin:0' }, (famCode() && !cap.db ? 'הנתונים נשמרים בטלפון ומסונכרנים דרך שרת הסנכרון המשפחתי שלכם, נעולים בקוד המשפחה. ' : 'אין חשבון, אין שרת, אין שליחה של נתונים לשום מקום. ') + 'הסוכנים רצים בתוך הטלפון. ' + stats + '.'),
      h('button', { class: 'btn d w', style: 'margin-top:14px', onclick: async () => { if (await ask('למחוק את כל הנתונים מהטלפון הזה? מומלץ לשלוח קודם קובץ סנכרון כגיבוי.') && await ask('בטוח? אי אפשר לשחזר.')) { S = E.emptyState(); save(); render(); toast('הנתונים נמחקו'); } } }, ic('trash'), 'מחיקת כל הנתונים')));
}
// ---------- סנכרון משפחתי: קוד סודי אחד לשני הטלפונים ----------
function familyCard() {
  const code = famCode();
  const shareCode = async () => {
    const text = ['קוד הסנכרון של כסף חכם:', code, '', 'באפליקציה: הגדרות ← סנכרון משפחתי ← הדבקת קוד ← הצטרפות.'].join('\n');
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(code); toast('הקוד הועתק'); } } catch { /* המשתמש ביטל */ }
  };
  if (code) return h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'סנכרון משפחתי')),
    h('p', { class: 'small muted', style: 'margin-top:0' }, (cap.cloudOk ? 'מחובר. ' : 'מתחבר... ') + 'כל שינוי עובר לטלפון השני תוך דקה, וכשפותחים את האפליקציה. שמרו על הקוד: מי שמחזיק בו רואה את הנתונים.'),
    h('div', { class: 'row', style: 'gap:8px' },
      h('button', { class: 'btn p w', onclick: shareCode }, ic('share'), 'שליחת הקוד ל' + S.settings.names.b),
      h('button', { class: 'btn w', onclick: async () => { if (await ask('לנתק את הטלפון הזה מהסנכרון? הנתונים נשארים בטלפון.')) { try { localStorage.removeItem(FAM); } catch {} store = null; cap.cloudOk = false; render(); toast('נותק'); } } }, 'ניתוק')));
  const inp = h('input', { class: 'in', dir: 'ltr', autocomplete: 'off', placeholder: 'הדבקת קוד', 'aria-label': 'קוד סנכרון' });
  const join = async c => { try { localStorage.setItem(FAM, c); } catch { return toast('אי אפשר לשמור בטלפון הזה'); } await startSync(httpStore(c)); render(); toast(cap.cloudOk ? 'מחוברים. הנתונים מוזגו' : 'נשמר. הסנכרון יתחבר כשיהיה אינטרנט'); };
  return h('section', { class: 'card' }, h('div', { class: 'sec-h' }, h('h2', {}, 'סנכרון משפחתי')),
    h('p', { class: 'small muted', style: 'margin-top:0' }, 'כדי ששניכם תראו אותם נתונים: אחד יוצר קוד ושולח אותו, השני מדביק אותו כאן. הנתונים של שני הטלפונים מתמזגים, שום דבר לא נמחק.'),
    h('button', { class: 'btn p w', onclick: async () => { const b = crypto.getRandomValues(new Uint8Array(32)); await join(Array.from(b, x => x.toString(16).padStart(2, '0')).join('')); } }, 'יצירת קוד משפחתי'),
    h('label', { class: 'f' }, 'קיבלתם קוד?'), inp,
    h('button', { class: 'btn w', style: 'margin-top:10px', onclick: () => { const c = inp.value.trim().toLowerCase().replace(/[^0-9a-f]/g, ''); if (!/^[0-9a-f]{32,128}$/.test(c)) return toast('הקוד לא תקין. העתיקו אותו שוב במלואו'); join(c); } }, 'הצטרפות'));
}
async function exportBackup() {
  const file = new File([JSON.stringify(S)], 'kesef-sync-' + today() + '.json', { type: 'application/json' });
  if (cap.downloads) { try { await cap.downloads.save({ filename: file.name, data: JSON.stringify(S) }); toast('הקובץ נשמר'); } catch { toast('השמירה בוטלה'); } return; }
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], title: 'כסף חכם: סנכרון' }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = h('a', { href: URL.createObjectURL(file), download: file.name }); document.body.append(a); a.click(); a.remove(); toast('הקובץ נשמר. שלחו אותו בוואטסאפ');
}
$('#fileBackup').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const remote = JSON.parse(await f.text());
    if (!remote || !Array.isArray(remote.tx) || !Array.isArray(remote.categories)) throw new Error('זה לא קובץ סנכרון של כסף חכם');
    const r = E.merge(S, remote); S = r.state; save(); render(); toast('סונכרן: ' + r.stats.added + ' חדשים, ' + r.stats.updated + ' עודכנו');
  } catch (err) { toast(err.message); }
};

// ---------- יתרה בבנק ותחזית ----------
function chiefGo(k) {
  const map = { income: () => editIncome(), forecast: openForecast, bank: editBank, report: () => go('agents', { aseg: 'report' }), q: () => go('agents', { aseg: 'q' }), alerts: () => go('agents', { aseg: 'alerts' }), fixed: () => go('budget', { seg: 'fixed' }), qa: () => go('agents', { aseg: 'qa' }), advisor: () => go('agents', { aseg: 'advisor' }) };
  (map[k] || (() => go('agents')))();
}
function bankCard() {
  const t = today(), cf = A.cashForecast(S, t);
  if (!cf) return h('button', { class: 'card bank', onclick: editBank }, h('div', { class: 'chip-ico', style: '--hue:#22D3EE' }, ic('landmark')),
    h('div', { class: 'grow' }, h('b', {}, 'כמה יש בעו"ש?'), h('div', { class: 'small muted' }, 'הזינו יתרה (גם מינוס) ואחזה איך החשבון ייראה בסוף החודש')), ic('chevL', 'sm'));
  const end = cf.months[0].end, neg = cf.firstNegative;
  return h('button', { class: 'card bank', onclick: openForecast, 'aria-label': 'יתרה ותחזית' },
    h('div', { class: 'chip-ico', style: '--hue:' + (S.bank.balance < 0 ? '#F87171' : '#22D3EE') }, ic('landmark')),
    h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'יתרה בעו"ש' + (cf.stale ? ' · לא עודכן מזמן' : '')), h('b', { style: 'font-size:20px' }, money(S.bank.balance, S.bank.balance < 0 ? 'neg' : ''))),
    h('div', { style: 'text-align:end' }, h('div', { class: 'small muted' }, 'יתרה צפויה בסוף החודש'), h('b', {}, money(end, end < 0 ? 'neg' : 'pos')), neg ? h('div', { class: 'small neg' }, 'מינוס ב' + E.HEB_MONTHS[+neg.month.slice(5) - 1]) : null));
}
function editBank() {
  let sign = S.bank && S.bank.balance < 0 ? -1 : 1;
  const inp = h('input', { class: 'in money', inputmode: 'decimal', 'aria-label': 'יתרה בשקלים', placeholder: '0', value: S.bank ? Math.abs(S.bank.balance) / 100 : '' });
  const seg = h('div', { class: 'seg', style: 'margin-top:10px' }, [[1, 'פלוס (יתרה)'], [-1, 'מינוס']].map(([k, l]) => h('button', { 'aria-pressed': String(sign === k), onclick: e => { sign = k; seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); } }, l)));
  sheet('יתרה בעו"ש היום', h('div', {}, inp, seg,
    h('p', { class: 'small faint' }, 'מעתיקים את היתרה מאפליקציית הבנק. התחזית מחושבת ממנה: משכורות צפויות, קבועות שעוד לא ירדו, חיוב האשראי והלוואות.'),
    h('button', { class: 'btn p w', style: 'margin-top:10px', onclick: () => { const v = E.toAg(inp.value); if (v == null) return inp.focus(); A.applyAction(S, { type: 'setBalance', balance: sign * Math.abs(v) }, today()); save(); closeSheet(); render(); toast('היתרה עודכנה'); } }, ic('check'), 'שמירה')));
}
function fcBar(x, max, neg) { // עמודה מעל/מתחת לקו האפס
  const half = (show, up) => h('div', { style: 'flex:1;display:flex;justify-content:center;width:100%;align-items:' + (up ? 'flex-end' : 'flex-start') },
    show ? h('i', { style: `width:60%;max-width:34px;min-height:2px;height:${Math.abs(x.end) / max * 100}%;border-radius:${up ? '5px 5px 2px 2px' : '2px 2px 5px 5px'};background:${up ? 'linear-gradient(#22D3EE,#10B981)' : '#F87171'}` }) : null);
  return h('div', { style: 'display:flex;flex-direction:column;flex:1;width:100%;min-height:0' }, half(x.end >= 0, true), neg ? h('div', { style: 'height:1px;width:100%;background:var(--border)' }) : null, neg ? half(x.end < 0, false) : null);
}
function openForecast() {
  const cf = A.cashForecast(S, today()); if (!cf) return editBank();
  const max = Math.max(1, ...cf.months.map(x => Math.abs(x.end)));
  sheet('תחזית החשבון', h('div', {},
    h('div', { class: 'trend', style: 'height:140px', role: 'img', 'aria-label': cf.months.map(x => E.monthName(x.month) + ': ' + E.fmt(x.end)).join(', ') },
      cf.months.map(x => h('div', { class: 'm' }, h('span', { class: 'num small ' + (x.end < 0 ? 'neg' : 'pos') }, E.fmt(Math.round(x.end / 10000) * 10000)), fcBar(x, max, cf.months.some(y => y.end < 0)), E.HEB_MONTHS[+x.month.slice(5) - 1].slice(0, 3)))),
    h('div', { class: 'sec-h', style: 'margin-top:16px' }, h('h2', {}, 'סוף ' + E.monthName(cf.months[0].month))),
    h('div', { class: 'card' }, cf.months[0].lines.map(l => h('div', { class: 'fc-row' }, h('span', {}, l.label), money(l.v, l.v < 0 ? 'neg' : ''))), h('div', { class: 'fc-row', style: 'font-weight:700' }, h('span', {}, 'צפי לסוף החודש'), money(cf.months[0].end, cf.months[0].end < 0 ? 'neg' : 'pos'))),
    h('div', { class: 'sec-h', style: 'margin-top:16px' }, h('h2', {}, 'החודשים הבאים')),
    h('div', { class: 'card' }, cf.months.slice(1).map(x => h('div', { class: 'fc-row' }, h('span', {}, E.monthName(x.month), h('div', { class: 'small faint' }, 'הכנסה ' + E.fmt(x.income) + (x.incomeSource === 'jobs' ? ' (לפי מקומות העבודה)' : x.incomeEstimated ? ' (לפי החודש הנמוך)' : ' (לפי מה שהזנתם)') + ' · יציאות ' + E.fmt(x.out))), money(x.end, x.end < 0 ? 'neg' : 'pos')))),
    h('p', { class: 'small faint' }, 'רוצים תחזית מדויקת יותר? הזינו משכורת משוערת לחודשים הבאים (הכנסה ← "משוערת").'),
    h('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, h('button', { class: 'btn w', onclick: () => { closeSheet(); editBank(); } }, 'עדכון יתרה'), h('button', { class: 'btn w g', onclick: () => { closeSheet(); editIncome(null, true); } }, 'משכורת משוערת'))));
}

// ---------- קבלות: צילום ← זיהוי טקסט בטלפון ← סיווג ----------
const OCR_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
function pickReceipt() { const f = $('#fileReceipt'); f.value = ''; f.click(); }
$('#fileReceipt').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  const status = h('p', { class: 'muted', style: 'text-align:center', role: 'status' }, 'טוען מנוע זיהוי (פעם ראשונה לוקח רגע)...');
  const img = h('img', { src: URL.createObjectURL(file), alt: 'הקבלה שצולמה', style: 'width:100%;max-height:260px;object-fit:contain;border-radius:14px;background:#000' });
  sheet('קורא את הקבלה', h('div', {}, img, status));
  try {
    if (cap.sample) { status.textContent = 'Claude קורא את הקבלה...'; const r = await receiptByClaude(file); closeSheet();
      return editTx(null, { amount: r.amount || 0, desc: r.merchant || 'קבלה', date: r.date || today(), catId: r.catId, source: 'receipt', askReason: r.amount ? (r.catId ? 'זיהיתי ' + E.fmt(r.amount) + ' ב' + (catById(r.catId) || {}).name + '. בדקו ואשרו' : 'זיהיתי ' + E.fmt(r.amount) + '. בחרו קטגוריה ואשמור') : 'לא הצלחתי לקרוא סכום. הקלידו אותו' }); }
    if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = OCR_URL; s.onload = ok; s.onerror = () => no(new Error('צריך אינטרנט כדי לטעון את מנוע הזיהוי')); document.head.append(s); });
    const { data } = await Tesseract.recognize(file, 'heb+eng', { logger: m => { if (m.status === 'recognizing text') status.textContent = 'מזהה טקסט... ' + Math.round(m.progress * 100) + '%'; } });
    const r = A.parseReceipt(data.text), cls = r.merchant ? E.classify(r.merchant, S.rules) : { ask: true };
    closeSheet();
    editTx(null, { amount: r.amount || 0, desc: r.merchant || 'קבלה', date: r.date || today(), catId: cls.ask ? null : cls.catId, source: 'receipt', askReason: r.amount ? (cls.ask ? 'זיהיתי ' + E.fmt(r.amount) + '. בחרו קטגוריה ואשמור' : 'זיהיתי ' + E.fmt(r.amount) + ' ב' + (catById(cls.catId) || {}).name + '. בדקו ואשרו') : 'לא הצלחתי לקרוא סכום. הקלידו אותו' });
  } catch (err) { status.textContent = err.message + '. אפשר להזין ידנית.'; status.append(h('button', { class: 'btn w', style: 'margin-top:10px', onclick: () => { closeSheet(); editTx(null, { source: 'receipt' }); } }, 'הזנה ידנית')); }
};

// ---------- הצ'אט: הבוט האישי ----------
const botName = () => S.settings.botName || 'כספי';
let undoStack = [], pendingTx = null, busy = false;
function vChat() {
  S.chat = S.chat || [];
  const list = h('div', { class: 'chat', 'aria-live': 'polite' });
  if (!S.chat.length) list.append(h('div', { class: 'bot-hero' }, h('div', { class: 'orb', 'aria-hidden': 'true' }), h('h2', { style: 'margin:0' }, 'היי, אני ' + botName()),
    h('p', { class: 'muted', style: 'max-width:320px;margin:6px auto 0' }, 'הסוכן הפיננסי שלכם. מדברים איתי כמו עם חבר: רושם הוצאות והכנסות, עונה כמה נשאר, חוזה את סוף החודש, ממליץ איפה לחסוך וזוכר מה שתבקשו.'),
    !cap.sample && !(S.settings.ai && S.settings.ai.key) && !famCode() ? h('p', { class: 'small faint', style: 'max-width:320px;margin:10px auto 0' }, 'כרגע אני עובד במוח המקומי. הפעילו סנכרון משפחתי בהגדרות, ואקבל מוח של יועץ פיננסי.') : null));
  S.chat.slice(-80).forEach(m => list.append(bubble(m)));
  const ta = h('textarea', { rows: 1, placeholder: 'כתבו ל' + botName() + '...', 'aria-label': 'הודעה', onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }, oninput: e => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; } });
  const last = [...S.chat].reverse().find(m => m.role === 'bot');
  const sugg = h('div', { class: 'sugg' }, (last && last.sugg && last.sugg.length ? last.sugg : ['מה המצב החודש?', 'איפה אפשר לחסוך?', 'מה צפוי בסוף החודש?', 'הוצאתי 50 על קפה']).map(x => h('button', { class: 'chip', type: 'button', onclick: () => { ta.value = x; submit(); } }, x)));
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = SR ? h('button', { class: 'mic', type: 'button', 'aria-label': 'הקלטה קולית', 'aria-pressed': 'false', onclick: () => { const r = new SR(); r.lang = 'he-IL'; r.interimResults = false; mic.setAttribute('aria-pressed', 'true'); r.onresult = ev => { ta.value = ev.results[0][0].transcript; submit(); }; r.onend = () => mic.setAttribute('aria-pressed', 'false'); r.start(); } }, ic('mic')) : null;
  function submit() { const v = ta.value.trim(); if (!v || busy) return; ta.value = ''; ta.style.height = 'auto'; send(v); }
  const comp = h('div', { class: 'composer' }, sugg, h('form', { onsubmit: e => { e.preventDefault(); submit(); } }, mic, ta, h('button', { class: 'send', 'aria-label': 'שליחה' }, ic('send', 'sm'))));
  setTimeout(() => window.scrollTo({ top: document.body.scrollHeight }), 30);
  return h('div', {}, list, comp);
}
function bubble(m) {
  if (m.role === 'me') return h('div', { class: 'msg me' }, m.text);
  return h('div', { class: 'msg bot' }, h('div', { class: 'who' }, ic('sparkles', 'sm'), botName()), m.text, m.done ? h('div', { class: 'done' }, ic('check', 'sm'), m.done) : null);
}
async function send(text) {
  S.chat.push({ role: 'me', text, t: Date.now() }); save(); render();
  const list = document.querySelector('.chat'), typing = h('div', { class: 'typing', 'aria-label': botName() + ' מקליד' }, h('i'), h('i'), h('i'));
  list.append(typing); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); busy = true;
  let out;
  try { out = cap.sample ? await claudeTurn(text) : (S.settings.ai && S.settings.ai.key) || famCode() ? await aiTurn(text) : localTurn(text); }
  catch (e) { out = localTurn(text); out.text = (out.text || '') + '\n(המוח החכם לא זמין כרגע: ' + (e.name === 'TimeoutError' || e.name === 'AbortError' ? 'לא ענה בזמן' : e.name === 'TypeError' ? 'אין חיבור לשרת' : e.message) + '. עניתי במוח המקומי.)'; }
  busy = false;
  S.chat.push({ role: 'bot', text: out.text, done: out.done, sugg: out.sugg, t: Date.now() });
  if (S.chat.length > 300) S.chat = S.chat.slice(-300);
  save(); render();
}
function runActions(actions) {
  const done = [];
  actions.forEach(a => {
    if (a.type === 'undo') { const u = undoStack.pop(); if (u) { u(); pendingTx = null; done.push('בוטל'); } else done.push('אין מה לבטל'); return; }
    const r = A.applyAction(S, a, today());
    if (r.ok) { if (r.undo) undoStack.push(r.undo); done.push({ addTx: 'נרשמה הוצאה', addIncome: 'נרשמה הכנסה', setBalance: 'היתרה עודכנה', setBudget: 'התקציב עודכן', addGoal: 'נפתח יעד', deposit: 'הפקדה נרשמה', remember: 'נשמר בזיכרון', categorize: 'סווג', deleteTx: 'נמחק', forget: 'נמחק מהזיכרון', moveMonth: 'הועברו ' + r.count + ' רשומות ל' + E.monthName(a.to) }[a.type] || 'בוצע'); pendingTx = a.type === 'addTx' && !a.catId ? r.txId : null; }
  });
  return done.join(' · ');
}
function localTurn(text) {
  const r = A.chatLocal(S, text, today(), { pendingTx, aiOff: true });
  const done = runActions(r.actions);
  return { text: r.reply || (done === 'בוטל' ? 'ביטלתי את הפעולה האחרונה.' : done), done: r.reply ? done : '', sugg: r.suggestions };
}
// מוח AI אופציונלי (Gemini, מפתח חינמי של המשתמש). הסכומים מוצגים למודל בשקלים.
// ידע מקצועי שנטען רק כשצריך (knowledge/*.md), כדי שכל שיחה רגילה תישאר קטנה ומהירה
const KNOWLEDGE = [
  { id: 'osek', about: 'עוסק פטור: קבלה או חשבונית, תקרה, ניכוי במקור, מעבר למורשה', ask: 'כמה נשאר לי עד תקרת עוסק פטור?' },
  { id: 'osek_open', about: 'פתיחת עוסק פטור/מורשה, עסק זעיר, ביטוח לאומי לעצמאי, שכיר שהוא גם עצמאי', ask: 'איך פותחים עוסק פטור?' },
  { id: 'osek_expenses', about: 'הוצאות מוכרות לעצמאי: טלפון, רכב, בית, ציוד, 30% של עסק זעיר', ask: 'איזה חלק מהטלפון מוכר לעצמאי?' },
  { id: 'osek_calendar', about: 'מועדים לעצמאי: הצהרת עוסק פטור, דוח שנתי, מקדמות, ביטוח לאומי', ask: 'מתי צריך להגיש את הדוח השנתי?' },
  { id: 'fines', about: 'דוחות חניה, תנועה, מצלמה ונת"צ: ערעור, מועדים, הסבה לנהג אחר', ask: 'קיבלנו דוח חניה, איך מערערים?' },
  { id: 'consumer', about: 'זכויות צרכן: ביטול עסקה, טכנאי או משלוח שאיחר, מוצר פגום, ספאם, מכתב דרישה', ask: 'איך מבטלים עסקה ומקבלים כסף בחזרה?' },
  { id: 'small_claims', about: 'תביעה קטנה: תקרה, אגרה, כתב תביעה, ראיות, דיון', ask: 'איך מגישים תביעה קטנה?' },
  { id: 'council', about: 'החלטה כספית גדולה (רכישה, הלוואה, מעבר, עזיבת עבודה): חמש זוויות והכרעה', ask: 'כדאי לנו לקנות רכב חדש בתשלומים?' },
];
const knowCache = {};
async function loadKnowledge(id) {
  if (!KNOWLEDGE.some(k => k.id === id)) return 'אין ידע בנושא הזה';
  if (!knowCache[id]) { const r = await fetch('knowledge/' + id + '.md'); if (!r.ok) throw new Error('knowledge ' + r.status); knowCache[id] = await r.text(); }
  return knowCache[id];
}
async function readTool(c) { // כלים שרק קוראים: לא משנים נתונים, ולכן לא עוברים ב-runActions
  const a = c.args || {};
  if (c.name === 'load_knowledge') return loadKnowledge(a.topic).catch(() => 'הידע לא נטען (אין חיבור). אמרו שאין לכם כרגע את המידע המדויק.');
  if (c.name === 'osek_ceiling') return JSON.stringify(A.osekCeiling({ year: a.year, ytd: a.ytd_ils, month: a.month, openMonth: a.open_month, rate: a.monthly_rate_ils, noMoreWork: a.no_more_work }));
  return null;
}
const AI_TOOLS = [{ functionDeclarations: [
  { name: 'add_expense', description: 'רישום הוצאה', parameters: { type: 'object', properties: { amount_ils: { type: 'number' }, description: { type: 'string' }, category_id: { type: 'string', description: 'id מהרשימה, או ריק אם לא ברור' }, date: { type: 'string', description: 'YYYY-MM-DD' }, who: { type: 'string', enum: ['a', 'b', 'joint'] } }, required: ['amount_ils', 'description'] } },
  { name: 'add_income', description: 'רישום הכנסה, גם משוערת/עתידית', parameters: { type: 'object', properties: { amount_ils: { type: 'number' }, who: { type: 'string', enum: ['a', 'b', 'joint'] }, month: { type: 'string', description: 'YYYY-MM' }, source: { type: 'string' }, expected: { type: 'boolean', description: 'true אם זו הערכה ועוד לא נכנס' } }, required: ['amount_ils', 'who'] } },
  { name: 'set_balance', description: 'עדכון היתרה בעו"ש (מינוס = מספר שלילי)', parameters: { type: 'object', properties: { balance_ils: { type: 'number' } }, required: ['balance_ils'] } },
  { name: 'set_budget', description: 'שינוי תקציב חודשי לקטגוריה. every_months: כל כמה חודשים מגיע החיוב (ארנונה ומים כל 2): אז חיוב כפול בחודש החיוב אינו חריגה. amount_ils תמיד לחודש אחד', parameters: { type: 'object', properties: { category_id: { type: 'string' }, amount_ils: { type: 'number' }, every_months: { type: 'integer' } }, required: ['category_id', 'amount_ils'] } },
  { name: 'categorize', description: 'שינוי קטגוריה של תנועה קיימת', parameters: { type: 'object', properties: { tx_id: { type: 'string' }, category_id: { type: 'string' } }, required: ['tx_id', 'category_id'] } },
  { name: 'delete_transaction', description: 'מחיקת תנועה', parameters: { type: 'object', properties: { tx_id: { type: 'string' } }, required: ['tx_id'] } },
  { name: 'add_goal', description: 'יעד: save=חיסכון, balance=יתרה בעו"ש, limit=תקרת הוצאה חודשית', parameters: { type: 'object', properties: { name: { type: 'string' }, target_ils: { type: 'number' }, type: { type: 'string', enum: ['save', 'balance', 'limit'] }, category_id: { type: 'string' }, deadline: { type: 'string', description: 'YYYY-MM' } }, required: ['name', 'target_ils'] } },
  { name: 'deposit_to_goal', description: 'הפקדה ליעד חיסכון', parameters: { type: 'object', properties: { goal_id: { type: 'string' }, amount_ils: { type: 'number' } }, required: ['goal_id', 'amount_ils'] } },
  { name: 'move_month', description: 'תיקון חודש: מעביר את כל מה שנרשם בחודש אחד לחודש אחר (למשל משכורות והוצאות שנרשמו בדצמבר ושייכות לנובמבר). לפני הפעלה מוודאים עם המשתמש מאיזה חודש לאיזה ומה להעביר', parameters: { type: 'object', properties: { from_month: { type: 'string', description: 'YYYY-MM' }, to_month: { type: 'string', description: 'YYYY-MM' }, what: { type: 'string', enum: ['all', 'tx', 'incomes'], description: 'all = תנועות והכנסות' } }, required: ['from_month', 'to_month'] } },
  { name: 'load_knowledge', description: 'טעינת ידע מקצועי לפני שעונים בנושא שלו. חובה לטעון לפני תשובה בנושאים האלה, ולענות רק לפי מה שנטען. ' + KNOWLEDGE.map(k => k.id + ': ' + k.about).join('; '), parameters: { type: 'object', properties: { topic: { type: 'string', enum: KNOWLEDGE.map(k => k.id) } }, required: ['topic'] } },
  { name: 'osek_ceiling', description: 'תחזית הכנסות עוסק פטור מול התקרה השנתית (בשקלים). קודם טוענים את הידע osek', parameters: { type: 'object', properties: { year: { type: 'integer' }, ytd_ils: { type: 'number', description: 'הכנסות העסק מתחילת השנה' }, month: { type: 'integer', description: 'החודש הנוכחי 1-12' }, open_month: { type: 'integer', description: 'חודש הפתיחה אם נפתח השנה' }, monthly_rate_ils: { type: 'number', description: 'קצב חודשי שנאמר, אם נאמר' }, no_more_work: { type: 'boolean' } }, required: ['year', 'ytd_ils', 'month'] } },
  { name: 'remember', description: 'שמירת עובדה לזיכרון ארוך טווח', parameters: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] } },
  { name: 'forget', description: 'מחיקת עובדה מהזיכרון', parameters: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] } }
] }];
function toAction(c) {
  const a = c.args || {}, ag = v => Math.round(Number(v) * 100);
  return ({ add_expense: { type: 'addTx', amount: ag(a.amount_ils), desc: a.description, catId: a.category_id || null, date: a.date, who: a.who, ask: !a.category_id },
    add_income: { type: 'addIncome', amount: ag(a.amount_ils), who: a.who, month: a.month, source: a.source, expected: a.expected },
    set_balance: { type: 'setBalance', balance: ag(a.balance_ils) }, set_budget: { type: 'setBudget', catId: a.category_id, amount: ag(a.amount_ils), every: a.every_months },
    categorize: { type: 'categorize', txId: a.tx_id, catId: a.category_id }, delete_transaction: { type: 'deleteTx', txId: a.tx_id },
    add_goal: { type: 'addGoal', name: a.name, target: ag(a.target_ils), goalType: a.type, catId: a.category_id, deadline: a.deadline },
    deposit_to_goal: { type: 'deposit', goalId: a.goal_id, amount: ag(a.amount_ils) }, move_month: { type: 'moveMonth', from: a.from_month, to: a.to_month, what: a.what }, remember: { type: 'remember', text: a.fact }, forget: { type: 'forget', text: a.fact } })[c.name];
}
// האישיות של הבוט: יועץ פיננסי אישי לזוג ישראלי. משותף ל-Claude ול-Gemini.
function advisorPrompt(ctx) {
  const n = S.settings.names;
  return `את/ה ${botName()}, היועץ/ת הפיננסי/ת האישי/ת של ${n.a} ו${n.b}, זוג ישראלי שמנהל תקציב משותף. ` +
    'מומחה/ית לכלכלת משק בית בישראל: תקציב, עו"ש ומינוס, כרטיסי אשראי ותשלומים, הלוואות וריביות, קרן חירום, חיסכון ליעדים, קרן השתלמות, פנסיה וקופות גמל ברמת עקרונות, זכויות ומענקים, ומשא ומתן על חשבונות קבועים (סלולר, ביטוחים, עמלות בנק). ' +
    'סגנון: עברית טבעית וחמה, ישיר/ה ומעשי/ת, כמו חבר טוב שהוא גם יועץ. בלי הטפות. הומור עדין כשמתאים. ' +
    'איך עונים: 1) קודם תשובה ישירה עם המספר, אחר כך הסבר קצר, ובסוף צעד מעשי אחד או שניים. ' +
    '2) כל מספר מגיע מהנתונים למטה או מחישוב שלהם. כשמחשבים, אומרים על מה החישוב מבוסס. אם אין נתון, אומרים שאין ומציעים להזין אותו. לא ממציאים. ' +
    '3) כשמבקשים לרשום, לעדכן, למחוק או לפתוח יעד, משתמשים בכלים מיד. אם הקטגוריה לא ברורה (וולט: סופר או אוכל בחוץ?) שואלים קודם. ' +
    '4) כשמבקשים עצה: מסתכלים על התמונה כולה (הכנסות, קבועות, חריגות, יתרה, תחזית, יעדים), מזהים את 1-3 הדברים שהכי משפיעים בכסף, ונותנים המלצה עם סכום חיסכון משוער. ' +
    '5) עצות כלליות על חיסכון והשקעה מותר לתת (קרן חירום של 3-6 חודשי הוצאות, לסגור מינוס לפני שחוסכים, פיזור, דמי ניהול נמוכים). על מוצר או נייר ערך ספציפי לא ממליצים, ומפנים ליועץ מורשה. ' +
    '6) קצר: 2-6 משפטים, אלא אם ביקשו פירוט. 7) עובדות חשובות שסיפרו לך שומרים עם remember. ' +
    '8) עוסק פטור/עצמאי, דוחות וקנסות, זכויות צרכן, תביעה קטנה, או החלטה כספית גדולה: קודם load_knowledge בנושא, ואז עונים רק לפי הידע שנטען, כולל שורת הסיום שלו מילה במילה. מספר שלא מופיע בידע לא אומרים. ' +
    'a = ' + n.a + ', b = ' + n.b + '. התאריך היום ' + today() + '. סכומים בשקלים.\nהנתונים העדכניים:\n' + ctx;
}
async function aiTurn(text) {
  const ctx = JSON.stringify(A.aiContext(S, today()), (k, v) => typeof v === 'number' && /amount|budget|spent|income|projected|end|balance|target|saved|monthly/i.test(k) ? Math.round(v) / 100 : v);
  const sys = advisorPrompt(ctx);
  // בלי הערות "המוח החכם לא זמין" מתשובות קודמות, שלא יבלבלו את המודל
  const hist = S.chat.slice(-14).map(m => ({ role: m.role === 'me' ? 'user' : 'model', parts: [{ text: (m.text || '').replace(/\n?\(המוח החכם לא זמין[^)]*\)/g, '').trim() || '...' }] }));
  const contents = hist; let done = [];
  // flash-latest היה ברירת המחדל הישנה ואיטי מדי (35-90 שניות): גם עם מפתח אישי עוברים למודל המהיר
  const ai = S.settings.ai || {}, model = !ai.model || ai.model.trim() === 'gemini-flash-latest' ? BRAIN_MODEL : ai.model.trim();
  let viaKey = !!ai.key;
  for (let i = 0; i < 5; i++) {
    const req = { systemInstruction: { parts: [{ text: sys }] }, contents, tools: AI_TOOLS, generationConfig: /^gemini-3/.test(viaKey ? model : BRAIN_MODEL) ? { temperature: 0.5, thinkingConfig: { thinkingLevel: 'low' } } : { temperature: 0.5 } }; // low: כ-2 פי מהר, אותה איכות (נבדק)
    // מפתח אישי: ישר ל-Google. אחרת: דרך השרת המשפחתי, שמחזיק את המפתח החינמי
    const call = () => viaKey ? fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': ai.key }, body: JSON.stringify(req), signal: AbortSignal.timeout(20000) })
      : fetch(BRAIN_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ h: famCode(), model: BRAIN_MODEL, body: req }), signal: AbortSignal.timeout(55000) }); // השרת עובר למודל גיבוי כשגוגל עמוס
    // באייפון חיבור שנקטע (מעבר רשת, האפליקציה ברקע) נראה כ-TypeError: מנסים שוב, ואם האפליקציה ברקע מחכים שתחזור
    let r;
    try { r = await call(); } catch (e) {
      if (viaKey && famCode()) { viaKey = false; r = await call(); } // המפתח האישי נכשל: דרך השרת המשפחתי
      else {
      if (e.name !== 'TypeError') throw e;
      if (document.hidden) await new Promise(ok => document.addEventListener('visibilitychange', function f() { if (!document.hidden) { document.removeEventListener('visibilitychange', f); ok(); } }));
      await new Promise(ok => setTimeout(ok, 800)); r = await call();
    } }
    if (!r.ok && viaKey && famCode()) { viaKey = false; r = await call(); }
    if (!r.ok) throw new Error(!ai.key && r.status === 403 ? 'קוד המשפחה עוד לא נשמר בשרת, נסו שוב בעוד רגע' : r.status === 503 ? 'המוח החכם עוד לא הופעל בשרת' : r.status === 400 || r.status === 403 ? 'המפתח או שם המודל לא תקינים' : r.status === 429 ? 'עברתם את המכסה החינמית לרגע' : 'שגיאה ' + r.status);
    const j = await r.json(), parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    const calls = parts.filter(p => p.functionCall).map(p => p.functionCall);
    if (!calls.length) return { text: parts.filter(p => !p.thought).map(p => p.text || '').join('').trim() || '...', done: done.join(' · ') };
    contents.push({ role: 'model', parts });
    const responses = await Promise.all(calls.map(async c => { const rd = await readTool(c); if (rd != null) return { functionResponse: { name: c.name, response: { result: rd } } };
      const act = toAction(c); const d = act ? runActions([act]) : ''; if (d) done.push(d); return { functionResponse: { name: c.name, response: { result: d || 'נכשל: פרמטרים לא תקינים' } } }; }));
    contents.push({ role: 'user', parts: responses });
  }
  return { text: 'ביצעתי: ' + done.join(' · '), done: '' };
}

// ---------- הפעלה ----------
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').then(reg => { setInterval(() => reg.update().catch(() => {}), 30 * 60000); }).catch(() => {});
  // גרסה חדשה נכנסה: טוענים מחדש פעם אחת, כדי שדף שפתוח הרבה זמן לא יישאר עם קוד ישן
  let reloaded = false, hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl && !reloaded) { reloaded = true; location.reload(); } hadCtl = true; });
}

// ---------- כשרצים כאפליקציה של Claude: ענן משותף, מוח Claude, התקנה ----------
const cap = { db: null, sample: null, downloads: null, desktop: null, cloudOk: false };
async function initClaude() {
  const use = n => (window.claude && window.claude.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  [cap.sample, cap.downloads, cap.desktop] = await Promise.all([use('sample'), use('downloads'), use('desktop')]);
  if (cap.desktop && cap.desktop.install) cap.install = await cap.desktop.install.state().catch(() => 'unavailable');
  if (cap.desktop && cap.desktop.app) setAppIcon();
  cap.db = await use('db');
  if (cap.db) await startSync(dbStore(cap.db)); else if (famCode()) await startSync(httpStore(famCode()));
  render();
}
function setAppIcon() { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, 0, 0, 256, 256); cap.desktop.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {}); }; img.src = 'icon-512.png'; }
// shortcut: כל המצב חוץ מהתנועות במסמך אחד, והתנועות במסמך לכל חודש. אם מסמך יגדל מדי, לפצל עוד.
// שני מחסנים באותה צורה: הענן של Claude, או שרת הסנכרון המשפחתי שנעול בקוד המשפחה
// מודל מהיר וחכם (נבדק: כ-5 שניות). flash-latest איטי מדי בטלפון (35-90 שניות)
const BRAIN_MODEL = 'gemini-3.5-flash';
const SYNC_URL = 'https://kesef-sync-maman13.vercel.app/api/sync', BRAIN_URL = 'https://kesef-sync-maman13.vercel.app/api/brain', FAM = 'kesef_family';
const famCode = () => { try { return localStorage.getItem(FAM) || ''; } catch { return ''; } };
function dbStore(db) { return {
  async load() {
    const [main, txs] = await Promise.all([db.doc('household/main').get(), db.collection('txm').get()]);
    if (main.metadata && main.metadata.fromCache) return null; // מטמון ישן: לא מסיקים ממנו שאין נתונים
    const docs = txs.docs.map(d => ({ k: 'txm/' + d.id, json: d.data().json }));
    if (main.exists) docs.push({ k: 'main', json: main.data().json });
    return docs;
  },
  async put(docs) { for (const d of docs) await db.doc(d.k === 'main' ? 'household/main' : d.k).set({ json: d.json }); } }; }
function httpStore(code) {
  const call = async body => { const r = await fetch(SYNC_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ h: code }, body)), cache: 'no-store' }); if (!r.ok) throw new Error('sync ' + r.status); return r.json(); };
  return { async load() { return (await call({})).docs; }, async put(docs) { for (let i = 0; i < docs.length; i += 40) await call({ docs: docs.slice(i, i + 40) }); } };
}
let store = null, syncLoop = false, cloudSent = {};
async function startSync(st) {
  store = st; cloudSent = {}; cap.cloudOk = false;
  if (!syncLoop) { syncLoop = true; setInterval(cloudPull, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) cloudPull(); }); }
  await cloudPull();
}
const strip = st => { const o = Object.assign({}, st, { tx: undefined, chat: (st.chat || []).slice(-120) }); o.settings = Object.assign({}, st.settings, { ai: { model: (st.settings.ai || {}).model } }); return o; };
async function cloudPull() {
  if (!store) return;
  try {
    const docs = await store.load(); if (!docs) return;
    cap.cloudOk = true;
    const main = docs.find(d => d.k === 'main');
    if (!main) return cloudPush(true);
    const remote = JSON.parse(main.json); remote.tx = [];
    docs.forEach(d => { if (d.k !== 'main') remote.tx.push(...JSON.parse(d.json)); cloudSent[d.k] = d.json; });
    const before = JSON.stringify(S), m = E.merge(S, remote).state;
    m.settings = S.settings; m.chat = (remote.chat || []).length > (S.chat || []).length ? remote.chat : S.chat;
    if (JSON.stringify(m) !== before) { S = m; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} render(); }
    cloudPush();
  } catch (e) { console.warn('cloud pull', e); }
}
let pushT = null;
function cloudPush(now) {
  if (!store || !cap.cloudOk) return;
  clearTimeout(pushT); pushT = setTimeout(async () => {
    try {
      const out = [], main = JSON.stringify(strip(S));
      if (cloudSent.main !== main) out.push({ k: 'main', json: main });
      const byM = {}; S.tx.forEach(t => (byM[t.month || 'none'] = byM[t.month || 'none'] || []).push(t));
      for (const [m, arr] of Object.entries(byM)) { const j = JSON.stringify(arr), k = 'txm/' + m; if (cloudSent[k] !== j) out.push({ k, json: j }); }
      if (out.length) { await store.put(out); out.forEach(d => (cloudSent[d.k] = d.json)); }
    } catch (e) { console.warn('cloud push', e); if (navigator.onLine) toast('הסנכרון נכשל. ננסה שוב'); }
  }, now ? 0 : 1500);
}
// המוח של Claude: אותם כלים כמו ב-Gemini, דרך sample
async function claudeTurn(text) {
  const ctx = JSON.stringify(A.aiContext(S, today()), (k, v) => typeof v === 'number' && /amount|budget|spent|income|projected|end|balance|target|saved|monthly/i.test(k) ? Math.round(v) / 100 : v);
  const hist = S.chat.slice(-15, -1).map(m => (m.role === 'me' ? 'משתמש: ' : botName() + ': ') + m.text).join('\n');
  const sys = advisorPrompt(ctx);
  const done = [];
  const tools = AI_TOOLS[0].functionDeclarations.map(f => ({ name: f.name, description: f.description, inputSchema: f.parameters,
    execute: input => { const act = toAction({ name: f.name, args: input }); const d = act ? runActions([act]) : ''; if (d) done.push(d); save(); return d || 'נכשל: פרמטרים לא תקינים'; } }));
  const r = await cap.sample(sys + '\n\nהשיחה עד עכשיו:\n' + (hist || '(אין)') + '\n\nההודעה החדשה מהמשתמש: ' + text, { tools, cache: false });
  return { text: (r.text || '').trim() || 'בוצע.', done: done.join(' · ') };
}
async function receiptByClaude(file) {
  const ids = cats().map(c => c.id + '=' + c.name).join(', ');
  const j = await cap.sample.json('זו תמונה של קבלה, חשבונית או מוצר עם מחיר מישראל. החזר JSON בלבד: {"amount_ils": סכום לתשלום כמספר או null, "date": "YYYY-MM-DD" או null, "merchant": שם העסק או המוצר, "category_id": אחד מ-[' + ids + '] או null אם לא בטוח}', { images: [file] });
  const cat = j && cats().some(c => c.id === j.category_id) ? j.category_id : null;
  return { amount: j && j.amount_ils ? Math.round(j.amount_ils * 100) : 0, date: j && E.parseDate(j.date), merchant: j && j.merchant, catId: cat };
}

render();
initClaude();
{ // מדף הידע (know.html): ?ask=שאלה פותח את הצ'אט ושולח אותה, ?tab=chat רק פותח
  const qp = new URLSearchParams(location.search), q = qp.get('ask');
  if (q || qp.get('tab') === 'chat') { history.replaceState(null, '', location.pathname); ui.tab = 'chat'; render(); if (q) send(q.slice(0, 300)); }
}
