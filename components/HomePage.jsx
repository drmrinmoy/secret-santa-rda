'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { TopBar, GiftArt } from './Header.jsx';
import Msg from './Msg.jsx';

const EMPTY = { name: '', gender: '', phone: '', email: '', hints: '' };
const STATUS_LABEL = { open: 'Registration open', closed: 'Registration closed', drawn: 'Draw done – reveal your match!' };

export default function HomePage() {
  const [meta, setMeta] = useState(null);
  const [metaErr, setMetaErr] = useState(false);
  const [tab, setTab] = useState('reg');

  const loadMeta = async () => {
    try {
      const m = await api('meta');
      setMeta(m);
      setMetaErr(false);
      return m;
    } catch {
      setMetaErr(true);
    }
  };

  useEffect(() => {
    loadMeta().then((m) => { if (m?.status === 'drawn') setTab('rev'); });
  }, []);

  // details shared between the two tabs, so a new registrant lands in Reveal pre-filled
  const [revEmail, setRevEmail] = useState('');
  const [revCode, setRevCode] = useState('');

  const chips = meta ? [['Budget', meta.budget], ['Register by', meta.lastDate], ['Gift exchange', meta.exchangeDate]].filter((c) => c[1]) : [];

  return (
    <>
      <header className="band">
        <div className="wrap">
          <TopBar title="Resident Doctors' Association" subtitle="AIIMS Kalyani" link={{ href: '/admin/', label: 'Organiser' }} />
          <div className="hero">
            <div>
              <h1>Secret Santa 2026</h1>
              <p>Register below. After registration closes, the draw gives every resident one colleague to surprise with a gift. Only you will know whom you got.</p>
              <div className="chips">
                {chips.map(([k, v]) => <span key={k}><b>{k}: </b>{v}</span>)}
              </div>
            </div>
            <GiftArt />
          </div>
        </div>
      </header>

      <main className="wrap">
        <div className="grid">
          <section className="card">
            <div className="tabs" role="tablist">
              <button type="button" role="tab" aria-selected={tab === 'reg'} onClick={() => setTab('reg')}>Register</button>
              <button type="button" role="tab" aria-selected={tab === 'rev'} onClick={() => setTab('rev')}>Reveal my match</button>
            </div>
            {tab === 'reg'
              ? <Register meta={meta} onDone={(email, code) => { setRevEmail(email); setRevCode(code); loadMeta(); }} />
              : <Reveal meta={meta} email={revEmail} setEmail={setRevEmail} code={revCode} setCode={setRevCode} />}
          </section>

          <aside className="card tint">
            <h2>How it works</h2>
            <ol className="steps">
              <li>Register with your name, gender, email and mobile number. You get a secret code.</li>
              <li>The RDA closes registration and runs the draw.</li>
              <li>Open <b>Reveal my match</b>, enter your email and code, and see whom you are gifting. You'll also get it by email.</li>
              <li>Buy a gift within the budget, wrap it, label it with your match's name, and bring it on exchange day.</li>
            </ol>
            <p>
              {metaErr
                ? <span className="status closed">Could not reach the server</span>
                : <span className={'status ' + (meta?.status || '')}>{meta ? STATUS_LABEL[meta.status] || meta.status : 'Loading…'}</span>}
              {' '}
              {meta && <span className="muted">{meta.count} registered</span>}
            </p>
          </aside>
        </div>
      </main>
    </>
  );
}

function Register({ meta, onDone }) {
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(null); // { name, code }
  const [copied, setCopied] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim() || !f.gender || !f.phone.trim() || !f.email.trim()) {
      return setMsg({ text: 'Please fill all required fields.', kind: 'err' });
    }
    setBusy(true);
    setMsg({ text: 'Saving…' });
    try {
      const r = await api('register', f);
      setDone({ name: r.name.split(' ').slice(0, 2).join(' '), code: r.code });
      onDone(f.email.trim(), r.code);
      setF(EMPTY);
      setMsg(null);
    } catch (err) {
      setMsg({ text: err.message, kind: 'err' });
    }
    setBusy(false);
  };

  if (done) {
    return (
      <div>
        <h2>You're in, {done.name}!</h2>
        <div className="codebox">
          <div className="muted">Your secret code</div>
          <div className="code">{done.code}</div>
          <button type="button" className="ghost"
            onClick={() => navigator.clipboard.writeText(done.code).then(() => setCopied(true), () => {})}>
            {copied ? 'Copied' : 'Copy code'}
          </button>
        </div>
        <p className="muted">Save this code (take a screenshot). We've also emailed it to you. You need your email and this code to see your match after the draw.</p>
        <button type="button" className="ghost" onClick={() => { setDone(null); setCopied(false); }}>Register someone else</button>
      </div>
    );
  }

  if (meta && meta.status !== 'open') {
    return <p><span className="status closed">Registration closed</span> If you registered, use <b>Reveal my match</b>.</p>;
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2>Register</h2>
      <label>Full name<input id="name" value={f.name} onChange={set('name')} autoComplete="name" placeholder="Dr. First Last" /></label>
      <div className="row2">
        <label>Gender
          <select id="gender" value={f.gender} onChange={set('gender')}>
            <option value="">Select</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option>
          </select>
        </label>
        <label>Mobile number<input id="phone" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="98XXXXXXXX" /></label>
      </div>
      <label>Email ID<input id="email" type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" /></label>
      <label>Gift hints <span className="muted">(optional, shown to your Santa)</span>
        <textarea id="hints" maxLength={200} value={f.hints} onChange={set('hints')} placeholder="Loves coffee and books, no chocolates" />
      </label>
      <button id="regBtn" disabled={busy}>Join Secret Santa</button>
      <Msg msg={msg} />
      <p className="muted">Your email and phone are seen only by the RDA organisers.</p>
    </form>
  );
}

function Reveal({ meta, email, setEmail, code, setCode }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [res, setRes] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !code.trim()) return setMsg({ text: 'Enter your email and secret code.', kind: 'err' });
    setBusy(true);
    setMsg({ text: 'Checking…' });
    try {
      setRes(await api('reveal', { email: email.trim(), code: code.trim().toUpperCase() }));
      setMsg(null);
    } catch (err) {
      setRes(null);
      setMsg({ text: err.message, kind: 'err' });
    }
    setBusy(false);
  };

  const forgot = async () => {
    if (!email.trim()) return setMsg({ text: 'Type your email first, then tap the link.', kind: 'err' });
    try {
      await api('resendCode', { email: email.trim() });
      setMsg({ text: 'If this email is registered, the code has been sent. Check inbox and spam.', kind: 'ok' });
    } catch (err) {
      setMsg({ text: err.message, kind: 'err' });
    }
  };

  return (
    <>
      <form onSubmit={submit} noValidate>
        <h2>Reveal my match</h2>
        <label>Email ID<input id="rEmail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        <label>Secret code
          <input id="rCode" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" maxLength={6}
            style={{ textTransform: 'uppercase', letterSpacing: '.15em' }} placeholder="ABC123" />
        </label>
        <button id="revBtn" disabled={busy}>Show my match</button>
        <Msg msg={msg} />
        <p className="muted">Forgot your code? <button type="button" className="linkbtn" onClick={forgot}>Email it to me again</button></p>
      </form>

      {res && (res.drawn ? (
        <div className="card reveal" id="revOut">
          <h2>Hi {res.me.name}, you are the Secret Santa for</h2>
          <div className="who">{res.match.name}</div>
          {res.match.gender && <p>Gender: {res.match.gender}</p>}
          <p>{res.match.hints ? `Gift hints: ${res.match.hints}` : 'No gift hints given.'}</p>
          {meta?.budget && <p>Budget: {meta.budget}</p>}
          <p style={{ opacity: 0.85, fontSize: 14 }}>Keep it secret! Wrap the gift and label it with their name.</p>
        </div>
      ) : (
        <div className="card tint" id="revOut">
          <h2>You are registered, {res.me.name}</h2>
          <p>The draw hasn't happened yet. Check back after registration closes{meta?.lastDate ? ` (${meta.lastDate})` : ''}.</p>
        </div>
      ))}
    </>
  );
}
