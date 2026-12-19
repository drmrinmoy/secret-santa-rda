(function () {
  const $ = (id) => document.getElementById(id);
  const say = (el, text, kind) => { el.textContent = text || ''; el.className = 'msg' + (kind ? ' ' + kind : ''); };
  let key = '';
  let data = { settings: {}, rows: [] };
  let showPairs = false;

  if (window.SANTA_DEMO) $('demoBar').classList.remove('hide');
  try { key = sessionStorage.getItem('santaAdminKey') || ''; } catch (e) {}

  const call = (action, extra) => api(action, Object.assign({ key }, extra || {}));

  async function load(quiet) {
    if (!quiet) say($('aMsg'), 'Loading…');
    data = await call('admin_list');
    render();
    if (!quiet) say($('aMsg'), '');
  }

  // two-tap confirm instead of confirm(), which some browsers block
  const armed = {};
  function confirmTap(id, text) {
    if (armed[id]) { delete armed[id]; return true; }
    armed[id] = true;
    say($('aMsg'), text, 'err');
    setTimeout(() => { delete armed[id]; }, 6000);
    return false;
  }

  function render() {
    const s = data.settings || {}, rows = data.rows || [];
    const st = s.status || 'open';
    const pill = $('statusPill');
    pill.textContent = { open: 'Registration open', closed: 'Registration closed', drawn: 'Draw done' }[st] || st;
    pill.className = 'status ' + st;
    $('stepHint').textContent = {
      open: 'Step 1: let residents register. When the last date passes, close registration.',
      closed: 'Step 2: check the list below, remove duplicates if any, then run the draw.',
      drawn: 'Step 3: residents can now reveal their match. Use "Email everyone" to send each person their match.'
    }[st] || '';
    $('bClose').classList.toggle('hide', st !== 'open');
    $('bOpen').classList.toggle('hide', st !== 'closed');
    $('bDraw').classList.toggle('hide', st === 'drawn');
    $('bEmail').classList.toggle('hide', st !== 'drawn');
    $('bReset').classList.toggle('hide', st !== 'drawn');
    $('bShowPairs').classList.toggle('hide', st !== 'drawn');
    $('bShowPairs').textContent = showPairs ? 'Hide pairs' : 'Show pairs';

    for (const k of ['budget', 'lastDate', 'exchangeDate']) if (document.activeElement !== $(k)) $(k).value = s[k] || '';

    const g = (x) => rows.filter(r => r.gender === x).length;
    $('sTotal').textContent = rows.length;
    $('sMale').textContent = g('Male');
    $('sFemale').textContent = g('Female');
    $('sOther').textContent = rows.length - g('Male') - g('Female');

    const q = $('search').value.trim().toLowerCase();
    const list = rows.filter(r => !q || [r.name, r.email, r.phone].join(' ').toLowerCase().includes(q));
    const heads = ['#', 'Name', 'Gender', 'Email', 'Mobile', 'Code', 'Gifts to'];
    $('rows').innerHTML = list.map((r, i) => {
      const cells = [i + 1, r.name, r.gender, r.email, r.phone, r.code, st === 'drawn' ? (showPairs ? r.giftsTo : '••••') : ''];
      return '<tr>' + cells.map((c, j) => '<td data-l="' + heads[j] + '">' + esc(c) + '</td>').join('') +
        '<td>' + (st !== 'drawn' ? '<button type="button" class="ghost" data-rm="' + esc(r.id) + '">Remove</button>' : '') + '</td></tr>';
    }).join('');
    $('empty').classList.toggle('hide', rows.length > 0);
  }

  async function act(btn, fn) {
    btn.disabled = true;
    try { await fn(); } catch (e) { say($('aMsg'), e.message, 'err'); }
    btn.disabled = false;
  }

  // sign-in
  $('loginForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    key = $('key').value;
    say($('loginMsg'), 'Checking…');
    try {
      await load(true);
      try { sessionStorage.setItem('santaAdminKey', key); } catch (e) {}
      $('login').classList.add('hide');
      $('panel').classList.remove('hide');
      say($('loginMsg'), '');
    } catch (e) { say($('loginMsg'), e.message, 'err'); }
  });

  $('bClose').onclick = () => act($('bClose'), async () => { await call('admin_status', { status: 'closed' }); await load(true); say($('aMsg'), 'Registration closed.', 'ok'); });
  $('bOpen').onclick = () => act($('bOpen'), async () => { await call('admin_status', { status: 'open' }); await load(true); say($('aMsg'), 'Registration reopened.', 'ok'); });
  $('bDraw').onclick = () => act($('bDraw'), async () => {
    if (!confirmTap('draw', 'Tap "Run the draw" again to confirm. This closes registration and assigns everyone a match.')) return;
    const r = await call('admin_draw'); await load(true);
    say($('aMsg'), 'Draw complete for ' + r.count + ' participants. Residents can now reveal their match.', 'ok');
  });
  $('bReset').onclick = () => act($('bReset'), async () => {
    if (!confirmTap('reset', 'Tap "Undo draw" again to clear all matches. Anyone who already saw their match will get a new one after you redraw.')) return;
    await call('admin_reset'); showPairs = false; await load(true); say($('aMsg'), 'Matches cleared. Registration is closed; reopen it or draw again.', 'ok');
  });
  $('bEmail').onclick = () => act($('bEmail'), async () => {
    if (!confirmTap('email', 'Tap "Email everyone their match" again to send ' + data.rows.length + ' emails.')) return;
    say($('aMsg'), 'Sending emails… this can take a minute.');
    const r = await call('admin_emailAll');
    if (r.demo) return say($('aMsg'), 'Demo mode: no emails sent. On the live version each participant gets their match by email.', 'ok');
    say($('aMsg'), 'Sent ' + r.sent + ' emails.' + (r.failed.length ? ' Failed: ' + r.failed.join(', ') + '.' : '') + ' Daily email quota left: ' + r.quotaLeft + '.', r.failed.length ? 'err' : 'ok');
  });
  $('bRefresh').onclick = () => act($('bRefresh'), () => load());
  $('bShowPairs').onclick = () => { showPairs = !showPairs; render(); };
  $('search').addEventListener('input', render);

  $('rows').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-rm]');
    if (!b) return;
    const id = b.dataset.rm;
    const r = data.rows.find(x => x.id === id);
    act(b, async () => {
      if (!confirmTap('rm' + id, 'Tap Remove again to delete ' + (r ? r.name : 'this entry') + '.')) return;
      await call('admin_remove', { id }); await load(true); say($('aMsg'), 'Removed.', 'ok');
    });
  });

  $('setForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    say($('setMsg'), 'Saving…');
    try {
      await call('admin_settings', { budget: $('budget').value, lastDate: $('lastDate').value, exchangeDate: $('exchangeDate').value });
      await load(true);
      say($('setMsg'), 'Saved. Residents now see these on the main page.', 'ok');
    } catch (e) { say($('setMsg'), e.message, 'err'); }
  });

  $('bCsv').onclick = () => {
    const q = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
    const drawn = (data.settings || {}).status === 'drawn';
    const head = ['Name', 'Gender', 'Email', 'Mobile', 'Gift hints', 'Code', 'Registered at'].concat(drawn ? ['Gifts to'] : []);
    const lines = [head.map(q).join(',')].concat(data.rows.map(r =>
      [r.name, r.gender, r.email, r.phone, r.hints, r.code, r.createdAt].concat(drawn ? [r.giftsTo] : []).map(q).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'secret-santa-participants.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  // auto sign-in if this tab already has the key
  if (key) {
    $('key').value = key;
    load(true).then(() => { $('login').classList.add('hide'); $('panel').classList.remove('hide'); }).catch(() => { key = ''; });
  }
})();
