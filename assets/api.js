// Talks to the Apps Script backend. If config.js has no URL, a demo backend in localStorage is used.
(function () {
  const URL_ = (window.SANTA_API_URL || '').trim();
  const LIVE = /^https:\/\/script\.google\.com\//.test(URL_);
  window.SANTA_DEMO = !LIVE;

  async function live(action, data) {
    const res = await fetch(URL_, {
      method: 'POST',
      // text/plain keeps this a "simple" request, so Apps Script needs no CORS preflight.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, data || {}))
    });
    if (!res.ok) throw new Error('Server error ' + res.status);
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
  }

  /* ---------- demo backend (mirrors backend/Code.gs) ---------- */
  const KEY = 'santa_demo_v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  let mem = null;
  function db() {
    if (!mem) mem = load() || { settings: { status: 'open', budget: '₹300–500', lastDate: '26 Dec', exchangeDate: '31 Dec, 8 PM' }, rows: [] };
    return mem;
  }
  const commit = () => save(mem);
  const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
  const normEmail = (s) => clean(s, 120).toLowerCase();
  const normPhone = (s) => { let d = String(s || '').replace(/\D/g, ''); if (d.length === 12 && d.startsWith('91')) d = d.slice(2); if (d.length === 11 && d[0] === '0') d = d.slice(1); return d; };
  const code = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; const r = new Uint32Array(6); crypto.getRandomValues(r); return [...r].map(x => A[x % A.length]).join(''); };
  function fields(b) {
    const f = { name: clean(b.name, 80), gender: clean(b.gender, 30), email: normEmail(b.email), phone: normPhone(b.phone), hints: clean(b.hints, 200) };
    if (f.name.length < 2) throw new Error('Please enter your full name.');
    if (!GENDERS.includes(f.gender)) throw new Error('Please select gender.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) throw new Error('Please enter a valid email.');
    if (!/^[6-9]\d{9}$/.test(f.phone)) throw new Error('Please enter a valid 10-digit mobile number.');
    return f;
  }
  function find(email, c) {
    const p = db().rows.find(r => r.email === normEmail(email));
    if (!p || !c || p.code !== clean(c, 10).toUpperCase()) throw new Error('Email or code is incorrect.');
    return p;
  }
  const byId = (id) => db().rows.find(r => r.id === id);
  async function demo(action, b) {
    b = b || {};
    await new Promise(r => setTimeout(r, 250));
    const d = db(), s = d.settings;
    if (action.startsWith('admin_') && b.key !== 'demo') throw new Error('Wrong admin key. (Demo key: demo)');
    switch (action) {
      case 'meta': return { ok: true, status: s.status, budget: s.budget, lastDate: s.lastDate, exchangeDate: s.exchangeDate, count: d.rows.length };
      case 'register': {
        const f = fields(b);
        if (s.status !== 'open') throw new Error('Registration is closed.');
        if (d.rows.some(r => r.email === f.email)) throw new Error('This email is already registered. Use "Forgot code?" to get your code again.');
        if (d.rows.some(r => r.phone === f.phone)) throw new Error('This phone number is already registered.');
        const o = Object.assign({ id: crypto.randomUUID(), createdAt: new Date().toISOString(), code: code(), santaForId: '' }, f);
        d.rows.push(o); commit();
        return { ok: true, code: o.code, name: o.name };
      }
      case 'update': {
        const f = fields(b);
        if (s.status !== 'open') throw new Error('Registration is closed.');
        const p = find(b.email, b.code);
        if (d.rows.some(r => r.id !== p.id && r.phone === f.phone)) throw new Error('This phone number is already registered.');
        Object.assign(p, { name: f.name, gender: f.gender, phone: f.phone, hints: f.hints }); commit();
        return { ok: true };
      }
      case 'reveal': {
        const p = find(b.email, b.code);
        const me = { name: p.name, gender: p.gender, phone: p.phone, hints: p.hints };
        const r = byId(p.santaForId);
        if (s.status !== 'drawn' || !r) return { ok: true, drawn: false, me, status: s.status };
        return { ok: true, drawn: true, me, match: { name: r.name, gender: r.gender, hints: r.hints } };
      }
      case 'resendCode': return { ok: true };
      case 'admin_list': return { ok: true, settings: Object.assign({}, s), rows: d.rows.map(r => ({ id: r.id, createdAt: r.createdAt, name: r.name, gender: r.gender, email: r.email, phone: r.phone, hints: r.hints, code: r.code, giftsTo: (byId(r.santaForId) || {}).name || '' })) };
      case 'admin_settings': s.budget = clean(b.budget, 60); s.lastDate = clean(b.lastDate, 60); s.exchangeDate = clean(b.exchangeDate, 60); commit(); return { ok: true };
      case 'admin_status':
        if (s.status === 'drawn') throw new Error('Reset the draw first.');
        if (!['open', 'closed'].includes(b.status)) throw new Error('Bad status.');
        s.status = b.status; commit(); return { ok: true };
      case 'admin_draw': {
        if (d.rows.length < 3) throw new Error('Need at least 3 participants.');
        const a = d.rows.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        a.forEach((p, i) => p.santaForId = a[(i + 1) % a.length].id);
        s.status = 'drawn'; commit(); return { ok: true, count: a.length };
      }
      case 'admin_reset': d.rows.forEach(r => r.santaForId = ''); s.status = 'closed'; commit(); return { ok: true };
      case 'admin_remove':
        if (s.status === 'drawn') throw new Error('Reset the draw before removing someone.');
        d.rows = d.rows.filter(r => r.id !== b.id); commit(); return { ok: true };
      case 'admin_emailAll':
        if (s.status !== 'drawn') throw new Error('Run the draw first.');
        return { ok: true, sent: 0, failed: [], quotaLeft: 0, demo: true };
      default: throw new Error('Unknown action.');
    }
  }

  window.api = (action, data) => (LIVE ? live(action, data) : demo(action, data));
  window.esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})();
