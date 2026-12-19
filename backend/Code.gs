/**
 * Secret Santa – RDA AIIMS Kalyani
 * Google Apps Script backend. Data lives in the Google Sheet this script is bound to.
 *
 * Setup (see README.md):
 *  1. Create a Google Sheet, open Extensions > Apps Script, paste this file.
 *  2. Project Settings > Script properties: add ADMIN_KEY = <a long secret>.
 *  3. Run setup() once from the editor and allow permissions.
 *  4. Deploy > New deployment > Web app: Execute as "Me", Access "Anyone".
 *  5. Copy the /exec URL into config.js in the website.
 */

const SHEET_P = 'Participants';
const SHEET_S = 'Settings';
const COLS = ['id', 'createdAt', 'name', 'gender', 'email', 'phone', 'hints', 'code', 'santaForId'];
const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const EVENT_NAME = 'Secret Santa – RDA AIIMS Kalyani';

/* ---------- entry points ---------- */

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'meta';
  if (action !== 'meta') return out_({ ok: false, error: 'Use POST.' });
  return out_(handle_({ action: 'meta' }));
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return out_({ ok: false, error: 'Bad request.' }); }
  return out_(handle_(body));
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(b) {
  try {
    const a = String(b.action || '');
    if (a.indexOf('admin_') === 0) {
      const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
      if (!key || String(b.key || '') !== key) return { ok: false, error: 'Wrong admin key.' };
    }
    switch (a) {
      case 'meta': return meta_();
      case 'register': return register_(b);
      case 'update': return update_(b);
      case 'reveal': return reveal_(b);
      case 'resendCode': return resendCode_(b);
      case 'admin_list': return adminList_();
      case 'admin_settings': return adminSettings_(b);
      case 'admin_status': return adminStatus_(b);
      case 'admin_draw': return adminDraw_();
      case 'admin_reset': return adminReset_();
      case 'admin_remove': return adminRemove_(b);
      case 'admin_emailAll': return adminEmailAll_();
      default: return { ok: false, error: 'Unknown action.' };
    }
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}

/* ---------- storage helpers ---------- */

function setup() {
  const ss = SpreadsheetApp.getActive();
  let p = ss.getSheetByName(SHEET_P);
  if (!p) p = ss.insertSheet(SHEET_P);
  if (p.getLastRow() === 0) p.appendRow(COLS);
  p.setFrozenRows(1);
  let s = ss.getSheetByName(SHEET_S);
  if (!s) s = ss.insertSheet(SHEET_S);
  if (s.getLastRow() === 0) {
    s.appendRow(['key', 'value']);
    [['status', 'open'], ['budget', ''], ['lastDate', ''], ['exchangeDate', '']].forEach(r => s.appendRow(r));
  }
}

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Run setup() first.');
  return sh;
}

function rows_() {
  const sh = sheet_(SHEET_P);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, COLS.length).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    COLS.forEach((c, j) => o[c] = r[j] === null ? '' : String(r[j]));
    return o;
  }).filter(o => o.id);
}

function writeRow_(o) {
  const vals = [COLS.map(c => o[c] === undefined ? '' : o[c])];
  const sh = sheet_(SHEET_P);
  if (o._row) sh.getRange(o._row, 1, 1, COLS.length).setValues(vals);
  else sh.appendRow(vals[0]);
}

function settings_() {
  const sh = sheet_(SHEET_S);
  const v = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 2).getValues();
  const o = {};
  v.forEach(r => { if (r[0]) o[r[0]] = String(r[1]); });
  o.status = o.status || 'open';
  return o;
}

function setSetting_(k, val) {
  const sh = sheet_(SHEET_S);
  const v = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === k) { sh.getRange(i + 1, 2).setValue(val); return; }
  sh.appendRow([k, val]);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ---------- validation ---------- */

function clean_(s, max) { return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max); }
function normEmail_(s) { return clean_(s, 120).toLowerCase(); }
function validEmail_(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s); }
function normPhone_(s) {
  let d = String(s || '').replace(/[^\d]/g, '');
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  if (d.length === 11 && d[0] === '0') d = d.slice(1);
  return d;
}
function newCode_() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let c = '';
  const bytes = Utilities.getUuid().replace(/-/g, '');
  for (let i = 0; i < 6; i++) c += A[parseInt(bytes.substr(i * 2, 2), 16) % A.length];
  return c;
}
function fields_(b) {
  const f = {
    name: clean_(b.name, 80),
    gender: clean_(b.gender, 30),
    email: normEmail_(b.email),
    phone: normPhone_(b.phone),
    hints: clean_(b.hints, 200)
  };
  if (f.name.length < 2) throw new Error('Please enter your full name.');
  if (GENDERS.indexOf(f.gender) < 0) throw new Error('Please select gender.');
  if (!validEmail_(f.email)) throw new Error('Please enter a valid email.');
  if (!/^[6-9]\d{9}$/.test(f.phone)) throw new Error('Please enter a valid 10-digit mobile number.');
  return f;
}
function find_(list, email, code) {
  const e = normEmail_(email), c = clean_(code, 10).toUpperCase();
  const p = list.filter(r => r.email === e)[0];
  if (!p || !c || p.code !== c) throw new Error('Email or code is incorrect.');
  return p;
}

/* ---------- public actions ---------- */

function meta_() {
  const s = settings_();
  return { ok: true, status: s.status, budget: s.budget || '', lastDate: s.lastDate || '', exchangeDate: s.exchangeDate || '', count: rows_().length };
}

function register_(b) {
  const f = fields_(b);
  return withLock_(() => {
    if (settings_().status !== 'open') throw new Error('Registration is closed.');
    const list = rows_();
    if (list.some(r => r.email === f.email)) throw new Error('This email is already registered. Use "Forgot code?" to get your code again.');
    if (list.some(r => r.phone === f.phone)) throw new Error('This phone number is already registered.');
    const o = Object.assign({ id: Utilities.getUuid(), createdAt: new Date().toISOString(), code: newCode_(), santaForId: '' }, f);
    writeRow_(o);
    mail_(o.email, 'Your Secret Santa code',
      'Hi ' + o.name + ',\n\nYou are registered for ' + EVENT_NAME + '.\n\nYour secret code: ' + o.code +
      '\n\nAfter the draw, open the Secret Santa page and enter your email and this code to see whom you are gifting.\n\nKeep it secret!\nRDA AIIMS Kalyani');
    return { ok: true, code: o.code, name: o.name };
  });
}

function update_(b) {
  const f = fields_(Object.assign({}, b, { email: b.email }));
  return withLock_(() => {
    if (settings_().status !== 'open') throw new Error('Registration is closed.');
    const list = rows_();
    const p = find_(list, b.email, b.code);
    if (list.some(r => r.id !== p.id && r.phone === f.phone)) throw new Error('This phone number is already registered.');
    p.name = f.name; p.gender = f.gender; p.phone = f.phone; p.hints = f.hints;
    writeRow_(p);
    return { ok: true };
  });
}

function reveal_(b) {
  const list = rows_();
  const p = find_(list, b.email, b.code);
  const s = settings_();
  const me = { name: p.name, gender: p.gender, phone: p.phone, hints: p.hints };
  if (s.status !== 'drawn' || !p.santaForId) return { ok: true, drawn: false, me: me, status: s.status };
  const r = list.filter(x => x.id === p.santaForId)[0];
  if (!r) return { ok: true, drawn: false, me: me, status: s.status };
  return { ok: true, drawn: true, me: me, match: { name: r.name, gender: r.gender, hints: r.hints } };
}

function resendCode_(b) {
  const e = normEmail_(b.email);
  const cache = CacheService.getScriptCache();
  if (cache.get('rc_' + e)) return { ok: true };
  cache.put('rc_' + e, '1', 300);
  const p = rows_().filter(r => r.email === e)[0];
  if (p) mail_(p.email, 'Your Secret Santa code', 'Hi ' + p.name + ',\n\nYour Secret Santa code is: ' + p.code + '\n\nRDA AIIMS Kalyani');
  return { ok: true }; // same answer whether or not the email exists
}

/* ---------- admin actions ---------- */

function adminList_() {
  const list = rows_();
  const byId = {};
  list.forEach(r => byId[r.id] = r);
  return {
    ok: true,
    settings: settings_(),
    rows: list.map(r => ({ id: r.id, createdAt: r.createdAt, name: r.name, gender: r.gender, email: r.email, phone: r.phone, hints: r.hints, code: r.code, giftsTo: r.santaForId && byId[r.santaForId] ? byId[r.santaForId].name : '' }))
  };
}

function adminSettings_(b) {
  setSetting_('budget', clean_(b.budget, 60));
  setSetting_('lastDate', clean_(b.lastDate, 60));
  setSetting_('exchangeDate', clean_(b.exchangeDate, 60));
  return { ok: true };
}

function adminStatus_(b) {
  const st = String(b.status || '');
  if (['open', 'closed'].indexOf(st) < 0) throw new Error('Bad status.');
  return withLock_(() => {
    if (settings_().status === 'drawn') throw new Error('Reset the draw first.');
    setSetting_('status', st);
    return { ok: true };
  });
}

function adminDraw_() {
  return withLock_(() => {
    const list = rows_();
    if (list.length < 3) throw new Error('Need at least 3 participants.');
    // Random order, then each person gifts the next: one loop, nobody gets themselves, no simple swaps.
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    a.forEach((p, i) => { p.santaForId = a[(i + 1) % a.length].id; });
    const sh = sheet_(SHEET_P);
    const col = COLS.indexOf('santaForId') + 1;
    a.forEach(p => sh.getRange(p._row, col).setValue(p.santaForId));
    setSetting_('status', 'drawn');
    setSetting_('drawnAt', new Date().toISOString());
    return { ok: true, count: a.length };
  });
}

function adminReset_() {
  return withLock_(() => {
    const sh = sheet_(SHEET_P);
    const n = sh.getLastRow() - 1;
    if (n > 0) sh.getRange(2, COLS.indexOf('santaForId') + 1, n, 1).clearContent();
    setSetting_('status', 'closed');
    return { ok: true };
  });
}

function adminRemove_(b) {
  return withLock_(() => {
    if (settings_().status === 'drawn') throw new Error('Reset the draw before removing someone.');
    const p = rows_().filter(r => r.id === String(b.id))[0];
    if (!p) throw new Error('Not found.');
    sheet_(SHEET_P).deleteRow(p._row);
    return { ok: true };
  });
}

function adminEmailAll_() {
  if (settings_().status !== 'drawn') throw new Error('Run the draw first.');
  const list = rows_();
  const byId = {};
  list.forEach(r => byId[r.id] = r);
  const s = settings_();
  let sent = 0, failed = [];
  list.forEach(p => {
    const r = byId[p.santaForId];
    if (!r) return;
    const ok = mail_(p.email, 'Your Secret Santa match 🎁',
      'Hi ' + p.name + ',\n\nThe draw is done! You are the Secret Santa for:\n\n    ' + r.name +
      (r.hints ? '\n\nGift hints: ' + r.hints : '') +
      (s.budget ? '\n\nBudget: ' + s.budget : '') +
      (s.exchangeDate ? '\nGift exchange: ' + s.exchangeDate : '') +
      '\n\nWrap your gift and label it with their name. Keep it secret!\nRDA AIIMS Kalyani');
    if (ok) sent++; else failed.push(p.email);
  });
  return { ok: true, sent: sent, failed: failed, quotaLeft: MailApp.getRemainingDailyQuota() };
}

function mail_(to, subject, body) {
  try { MailApp.sendEmail({ to: to, subject: subject, body: body, name: 'RDA AIIMS Kalyani' }); return true; }
  catch (err) { console.warn('Mail failed for ' + to + ': ' + err); return false; }
}
