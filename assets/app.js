(function () {
  const $ = (id) => document.getElementById(id);
  const say = (el, text, kind) => { el.textContent = text || ''; el.className = 'msg' + (kind ? ' ' + kind : ''); };
  let meta = { status: 'open' };

  if (window.SANTA_DEMO) $('demoBar').classList.remove('hide');

  // tabs
  function tab(which) {
    const reg = which === 'reg';
    $('tReg').setAttribute('aria-selected', reg);
    $('tRev').setAttribute('aria-selected', !reg);
    $('pReg').classList.toggle('hide', !reg);
    $('pRev').classList.toggle('hide', reg);
  }
  $('tReg').onclick = () => tab('reg');
  $('tRev').onclick = () => tab('rev');

  // event info
  async function loadMeta() {
    try {
      meta = await api('meta');
      const chips = $('chips');
      chips.textContent = '';
      [['Budget', meta.budget], ['Register by', meta.lastDate], ['Gift exchange', meta.exchangeDate]].forEach(([k, v]) => {
        if (!v) return;
        const s = document.createElement('span');
        const b = document.createElement('b'); b.textContent = k + ': ';
        s.append(b, document.createTextNode(v));
        chips.appendChild(s);
      });
      const pill = $('statusPill');
      const label = { open: 'Registration open', closed: 'Registration closed', drawn: 'Draw done – reveal your match!' }[meta.status] || meta.status;
      pill.textContent = label;
      pill.className = 'status ' + meta.status;
      $('countLine').textContent = meta.count + ' registered';
      const open = meta.status === 'open';
      $('reg').classList.toggle('hide', !open || !$('regDone').classList.contains('hide'));
      $('regClosed').classList.toggle('hide', open);
      if (meta.status === 'drawn' && !sessionStorage.getItem('santaTabSet')) { tab('rev'); }
    } catch (e) {
      $('statusPill').textContent = 'Could not reach the server';
      $('statusPill').className = 'status closed';
    }
  }

  // register
  $('reg').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const d = { name: $('name').value, gender: $('gender').value, phone: $('phone').value, email: $('email').value, hints: $('hints').value };
    if (!d.name.trim() || !d.gender || !d.phone.trim() || !d.email.trim()) return say($('regMsg'), 'Please fill all required fields.', 'err');
    $('regBtn').disabled = true; say($('regMsg'), 'Saving…');
    try {
      const r = await api('register', d);
      $('doneName').textContent = r.name.split(' ').slice(0, 2).join(' ');
      $('doneCode').textContent = r.code;
      $('rEmail').value = d.email.trim();
      $('rCode').value = r.code;
      $('reg').reset(); say($('regMsg'), '');
      $('reg').classList.add('hide');
      $('regDone').classList.remove('hide');
      loadMeta();
    } catch (e) { say($('regMsg'), e.message, 'err'); }
    $('regBtn').disabled = false;
  });
  $('regAnother').onclick = () => { $('regDone').classList.add('hide'); $('reg').classList.toggle('hide', meta.status !== 'open'); };
  $('copyCode').onclick = () => {
    navigator.clipboard.writeText($('doneCode').textContent).then(() => { $('copyCode').textContent = 'Copied'; }, () => {});
  };

  // reveal
  $('rev').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = $('rEmail').value.trim(), code = $('rCode').value.trim().toUpperCase();
    if (!email || !code) return say($('revMsg'), 'Enter your email and secret code.', 'err');
    $('revBtn').disabled = true; say($('revMsg'), 'Checking…');
    try {
      const r = await api('reveal', { email, code });
      say($('revMsg'), '');
      const out = $('revOut'); out.textContent = '';
      const card = document.createElement('div');
      if (r.drawn) {
        card.className = 'card reveal';
        card.innerHTML = '<h2>Hi ' + esc(r.me.name) + ', you are the Secret Santa for</h2>' +
          '<div class="who">' + esc(r.match.name) + '</div>' +
          (r.match.gender ? '<p>Gender: ' + esc(r.match.gender) + '</p>' : '') +
          '<p>' + (r.match.hints ? 'Gift hints: ' + esc(r.match.hints) : 'No gift hints given.') + '</p>' +
          (meta.budget ? '<p>Budget: ' + esc(meta.budget) + '</p>' : '') +
          '<p style="opacity:.85;font-size:14px">Keep it secret! Wrap the gift and label it with their name.</p>';
      } else {
        card.className = 'card tint';
        card.innerHTML = '<h2>You are registered, ' + esc(r.me.name) + '</h2><p>The draw hasn\'t happened yet. Check back after registration closes' +
          (meta.lastDate ? ' (' + esc(meta.lastDate) + ')' : '') + '.</p>';
      }
      out.appendChild(card);
      out.classList.remove('hide');
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { say($('revMsg'), e.message, 'err'); }
    $('revBtn').disabled = false;
  });
  $('forgot').onclick = async () => {
    const email = $('rEmail').value.trim();
    if (!email) return say($('revMsg'), 'Type your email first, then tap the link.', 'err');
    try { await api('resendCode', { email }); say($('revMsg'), 'If this email is registered, the code has been sent. Check inbox and spam.', 'ok'); }
    catch (e) { say($('revMsg'), e.message, 'err'); }
  };

  loadMeta();
})();
