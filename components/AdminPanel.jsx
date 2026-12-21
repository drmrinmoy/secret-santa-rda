'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { TopBar } from './Header.jsx';
import Msg from './Msg.jsx';

const KEY_STORE = 'santaAdminKey';
const STATUS_LABEL = { open: 'Registration open', closed: 'Registration closed', drawn: 'Draw done' };
const STEP_HINT = {
  open: 'Step 1: let residents register. When the last date passes, close registration.',
  closed: 'Step 2: check the list below, remove duplicates if any, then run the draw.',
  drawn: 'Step 3: residents can now reveal their match. Use "Email everyone" to send each person their match.',
};

export default function AdminPanel() {
  const [key, setKey] = useState('');
  const [authed, setAuthed] = useState(false);
  const [loginMsg, setLoginMsg] = useState(null);
  const [data, setData] = useState({ settings: {}, rows: [] });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState('');
  const [showPairs, setShowPairs] = useState(false);
  const [q, setQ] = useState('');
  const [details, setDetails] = useState({ budget: '', lastDate: '', exchangeDate: '' });
  const [setMsgState, setSetMsg] = useState(null);
  const armed = useRef({});

  const call = (action, extra, k = key) => api(action, { key: k, ...(extra || {}) });

  const load = async (k = key) => {
    const d = await call('admin_list', null, k);
    setData(d);
    setDetails({ budget: d.settings.budget || '', lastDate: d.settings.lastDate || '', exchangeDate: d.settings.exchangeDate || '' });
    return d;
  };

  // reopen the panel if this tab already signed in
  useEffect(() => {
    let saved = '';
    try { saved = sessionStorage.getItem(KEY_STORE) || ''; } catch {}
    if (!saved) return;
    setKey(saved);
    load(saved).then(() => setAuthed(true)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (e) => {
    e.preventDefault();
    setLoginMsg({ text: 'Checking…' });
    try {
      await load(key);
      try { sessionStorage.setItem(KEY_STORE, key); } catch {}
      setAuthed(true);
      setLoginMsg(null);
    } catch (err) {
      setLoginMsg({ text: err.message, kind: 'err' });
    }
  };

  // two taps instead of confirm(), which some browsers block
  const confirmTap = (id, text) => {
    if (armed.current[id]) { delete armed.current[id]; return true; }
    armed.current[id] = true;
    setMsg({ text, kind: 'err' });
    setTimeout(() => { delete armed.current[id]; }, 6000);
    return false;
  };

  const act = async (id, fn) => {
    setBusy(id);
    try { await fn(); } catch (err) { setMsg({ text: err.message, kind: 'err' }); }
    setBusy('');
  };

  const s = data.settings || {};
  const rows = data.rows || [];
  const st = s.status || 'open';
  const g = (x) => rows.filter((r) => r.gender === x).length;
  const list = rows.filter((r) => !q.trim() || [r.name, r.email, r.phone].join(' ').toLowerCase().includes(q.trim().toLowerCase()));

  const closeReg = () => act('close', async () => { await call('admin_status', { status: 'closed' }); await load(); setMsg({ text: 'Registration closed.', kind: 'ok' }); });
  const openReg = () => act('open', async () => { await call('admin_status', { status: 'open' }); await load(); setMsg({ text: 'Registration reopened.', kind: 'ok' }); });
  const draw = () => act('draw', async () => {
    if (!confirmTap('draw', 'Tap "Run the draw" again to confirm. This closes registration and assigns everyone a match.')) return;
    const r = await call('admin_draw');
    await load();
    setMsg({ text: `Draw complete for ${r.count} participants. Residents can now reveal their match.`, kind: 'ok' });
  });
  const reset = () => act('reset', async () => {
    if (!confirmTap('reset', 'Tap "Undo draw" again to clear all matches. Anyone who already saw their match will get a new one after you redraw.')) return;
    await call('admin_reset');
    setShowPairs(false);
    await load();
    setMsg({ text: 'Matches cleared. Registration is closed; reopen it or draw again.', kind: 'ok' });
  });
  const emailAll = () => act('email', async () => {
    if (!confirmTap('email', `Tap "Email everyone their match" again to send ${rows.length} emails.`)) return;
    setMsg({ text: 'Sending emails… this can take a minute.' });
    const r = await call('admin_emailAll');
    if (r.demo) return setMsg({ text: 'Demo mode: no emails sent. On the live version each participant gets their match by email.', kind: 'ok' });
    setMsg({
      text: `Sent ${r.sent} emails.${r.failed.length ? ' Failed: ' + r.failed.join(', ') + '.' : ''} Daily email quota left: ${r.quotaLeft}.`,
      kind: r.failed.length ? 'err' : 'ok',
    });
  });
  const remove = (r) => act('rm' + r.id, async () => {
    if (!confirmTap('rm' + r.id, `Tap Remove again to delete ${r.name}.`)) return;
    await call('admin_remove', { id: r.id });
    await load();
    setMsg({ text: 'Removed.', kind: 'ok' });
  });
  const saveDetails = async (e) => {
    e.preventDefault();
    setSetMsg({ text: 'Saving…' });
    try {
      await call('admin_settings', details);
      await load();
      setSetMsg({ text: 'Saved. Residents now see these on the main page.', kind: 'ok' });
    } catch (err) {
      setSetMsg({ text: err.message, kind: 'err' });
    }
  };
  const downloadCsv = () => {
    const qq = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const drawn = st === 'drawn';
    const head = ['Name', 'Gender', 'Email', 'Mobile', 'Gift hints', 'Code', 'Registered at'].concat(drawn ? ['Gifts to'] : []);
    const lines = [head.map(qq).join(',')].concat(rows.map((r) =>
      [r.name, r.gender, r.email, r.phone, r.hints, r.code, r.createdAt].concat(drawn ? [r.giftsTo] : []).map(qq).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'secret-santa-participants.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const heads = ['#', 'Name', 'Gender', 'Email', 'Mobile', 'Code', 'Gifts to'];

  return (
    <>
      <header className="band">
        <div className="wrap">
          <TopBar title="Secret Santa · Organiser panel" subtitle="Resident Doctors' Association, AIIMS Kalyani" link={{ href: '/', label: 'Resident page' }} />
        </div>
      </header>

      <main className="wrap">
        {!authed ? (
          <section className="card" style={{ maxWidth: 440, margin: '0 auto' }}>
            <h2>Organiser sign-in</h2>
            <form onSubmit={login}>
              <label>Admin key<input id="key" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="current-password" /></label>
              <button id="loginBtn">Open panel</button>
              <Msg msg={loginMsg} />
            </form>
            <p className="muted">The admin key is set in the Apps Script project (Script property ADMIN_KEY). It stays in this tab only.</p>
          </section>
        ) : (
          <>
            <div className="stats">
              <div><b>{rows.length}</b><span>Registered</span></div>
              <div><b>{g('Male')}</b><span>Male</span></div>
              <div><b>{g('Female')}</b><span>Female</span></div>
              <div><b>{rows.length - g('Male') - g('Female')}</b><span>Other / not said</span></div>
            </div>

            <section className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ margin: 0 }}>Draw</h2>
                <span className={'status ' + st}>{STATUS_LABEL[st] || st}</span>
              </div>
              <p className="muted">{STEP_HINT[st]}</p>
              <div className="btns">
                {st === 'open' && <button type="button" className="ghost" id="bClose" disabled={!!busy} onClick={closeReg}>Close registration</button>}
                {st === 'closed' && <button type="button" className="ghost" disabled={!!busy} onClick={openReg}>Reopen registration</button>}
                {st !== 'drawn' && <button type="button" className="gold" id="bDraw" disabled={!!busy} onClick={draw}>Run the draw</button>}
                {st === 'drawn' && <button type="button" disabled={!!busy} onClick={emailAll}>Email everyone their match</button>}
                {st === 'drawn' && <button type="button" className="danger" disabled={!!busy} onClick={reset}>Undo draw</button>}
                <button type="button" className="ghost" disabled={!!busy} onClick={() => act('refresh', async () => { await load(); setMsg(null); })}>Refresh</button>
              </div>
              <Msg msg={msg} style={{ marginTop: 12 }} />
            </section>

            <section className="card" style={{ marginBottom: 20 }}>
              <h2>Event details</h2>
              <form onSubmit={saveDetails}>
                <div className="meta3">
                  <label>Gift budget<input id="budget" value={details.budget} onChange={(e) => setDetails({ ...details, budget: e.target.value })} placeholder="₹300–500" /></label>
                  <label>Last date to register<input id="lastDate" value={details.lastDate} onChange={(e) => setDetails({ ...details, lastDate: e.target.value })} placeholder="26 Dec" /></label>
                  <label>Gift exchange<input id="exchangeDate" value={details.exchangeDate} onChange={(e) => setDetails({ ...details, exchangeDate: e.target.value })} placeholder="31 Dec, 8 PM, Parking Ground" /></label>
                </div>
                <div className="btns"><button id="saveDetails">Save details</button></div>
                <Msg msg={setMsgState} />
              </form>
            </section>

            <section className="card">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h2 style={{ margin: 0 }}>Participants</h2>
                <div className="btns">
                  <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone" style={{ width: 240 }} />
                  <button type="button" className="ghost" onClick={downloadCsv}>Download CSV</button>
                  {st === 'drawn' && <button type="button" className="ghost" id="bPairs" onClick={() => setShowPairs(!showPairs)}>{showPairs ? 'Hide pairs' : 'Show pairs'}</button>}
                </div>
              </div>
              <div className="scroll">
                <table className="stack">
                  <thead><tr>{heads.map((h) => <th key={h}>{h}</th>)}<th /></tr></thead>
                  <tbody>
                    {list.map((r, i) => {
                      const cells = [i + 1, r.name, r.gender, r.email, r.phone, r.code, st === 'drawn' ? (showPairs ? r.giftsTo : '••••') : ''];
                      return (
                        <tr key={r.id}>
                          {cells.map((c, j) => <td key={j} data-l={heads[j]}>{c}</td>)}
                          <td>{st !== 'drawn' && <button type="button" className="ghost" disabled={!!busy} onClick={() => remove(r)}>Remove</button>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {rows.length === 0 && <p className="muted">No registrations yet.</p>}
            </section>
          </>
        )}
      </main>
    </>
  );
}
