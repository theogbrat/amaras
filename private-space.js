/* =====================================================================
   MY SPACE — the private, non-Hogwarts half of the Command Centre
   Settings, logins, security, backups, calendar, to-dos, search, the
   home "Needs you" panel, and the personal sections (journal, notes,
   goals & habits, lists, links, mood board), plus Amara's RP timeline.
   Every table used here is owner-only in the database.
===================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const todayIso = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  const addMonths = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setMonth(d.getMonth() + n); return iso(d); };
  const niceDate = (s) => { if (!s) return ''; const d = new Date(String(s).length <= 10 ? s + 'T12:00:00' : s); return isNaN(d) ? String(s) : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
  const niceDT = (s) => { if (!s) return ''; const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  const AUTOLOCK_KEY = 'cc-autolock';

  let C = null; // context from app.js
  const esc = (s) => C.esc(s);
  const q = (p) => C.q(p);
  const sb = () => C.sb;

  /* ------------------------------ small dialog ------------------------------ */
  function dialog(title, body, okText, onOk, o) {
    o = o || {};
    const old = $('#psDlg'); if (old) old.remove();
    document.body.insertAdjacentHTML('beforeend', '<div class="ps-dlgback" id="psDlg"><form class="ps-dlg" role="dialog" aria-modal="true" aria-labelledby="psDlgT"><h2 id="psDlgT">' + title + '</h2><div class="ps-dlgbody">' + body + '</div><div class="ps-dlgbar">' + (o.extra || '') + '<span class="ps-sp"></span><button type="button" class="btn ghost" data-dlg="no">Cancel</button><button type="submit" class="btn' + (o.danger ? ' danger' : '') + '">' + esc(okText) + '</button></div></form></div>');
    const box = $('#psDlg'), form = $('form', box), prev = document.activeElement;
    const close = () => { box.remove(); if (prev && prev.focus) prev.focus(); };
    box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-dlg=no]')) close(); });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('[type=submit]', form); b.disabled = true;
      try { const keep = await onOk(form); if (keep !== true) close(); else b.disabled = false; } catch (er) { C.toast(C.errMsg(er)); b.disabled = false; }
    });
    if (o.after) o.after(form, close);
    const f = $('input:not([type=hidden]), textarea, select', form); if (f) f.focus();
    return { form, close };
  }
  const field = (label, html, hint) => '<label class="ps-f"><span>' + label + '</span>' + html + (hint ? '<small>' + hint + '</small>' : '') + '</label>';
  const inp = (name, val, o) => { o = o || {}; return '<input name="' + name + '" type="' + (o.type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (o.req ? ' required' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + '>'; };
  const ta = (name, val, rows, ph) => '<textarea name="' + name + '" rows="' + (rows || 4) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + esc(val || '') + '</textarea>';
  const sel = (name, opts, val) => '<select name="' + name + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val == null ? '' : val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  const head = (icon, title, sub, actions) => '<header class="ps-head"><div><p class="ps-kick">My space</p><h1><span aria-hidden="true">' + icon + '</span> ' + title + '</h1>' + (sub ? '<p class="ps-sub">' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="ps-actions">' + actions + '</div>' : '') + '</header>';
  const empty = (t) => '<p class="ps-empty">' + t + '</p>';
  const twoStep = (btn, label, fn) => btn.addEventListener('click', async () => { if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.dataset.orig = btn.textContent; btn.textContent = label || 'Click again to confirm'; setTimeout(() => { if (btn.isConnected && btn.dataset.sure === '1') { btn.dataset.sure = ''; btn.textContent = btn.dataset.orig; } }, 4000); return; } btn.disabled = true; try { await fn(); } catch (e) { C.toast(C.errMsg(e)); btn.disabled = false; } });

  /* =================================================================
     SETTINGS
  ================================================================= */
  const TABS = [['account', 'Account'], ['appearance', 'Appearance'], ['logins', 'Who can sign in'], ['security', 'Security'], ['data', 'Your data']];
  const ACCESS = (p) => p.is_owner ? 'Owner: everything' : (p.pages || []).indexOf('apprentice_view') >= 0 ? 'Apprentice portal' : (p.pages || []).indexOf('apothecary_view') >= 0 ? 'Apothecary guest (read-only)' : (p.pages || []).length ? 'Pages: ' + p.pages.join(', ') : 'No access';
  async function settings(tab) {
    tab = TABS.some((t) => t[0] === tab) ? tab : 'account';
    const nav = '<nav class="ps-tabs" aria-label="Settings">' + TABS.map((t) => '<a href="#/settings/' + t[0] + '"' + (t[0] === tab ? ' class="on" aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav>';
    let body = '', after = null;
    const me = C.me;
    if (tab === 'account') {
      body = '<section class="ps-card"><h2>Your account</h2><div class="ps-acct">' + C.avatar(me, 'xl') + '<div><p class="ps-muted">Signs in as <b>' + esc(me.username) + '</b>.</p><p><label class="btn ghost small">Change photo<input type="file" id="psPic" accept="image/*" hidden></label></p></div></div>' +
        '<form id="psName" class="ps-form">' + field('Name shown in the Command Centre', inp('display_name', me.display_name, { max: 60, req: true })) + '<button class="btn" type="submit">Save name</button></form></section>' +
        '<section class="ps-card" id="password"><h2>Change password</h2><form id="psPw" class="ps-form">' + field('New password', inp('pw', '', { type: 'password', req: true }), 'At least 8 characters.') + field('Type it again', inp('pw2', '', { type: 'password', req: true })) + '<button class="btn" type="submit">Change password</button></form></section>';
      after = () => {
        $('#psName').addEventListener('submit', async (e) => { e.preventDefault(); const n = e.target.display_name.value.trim(); if (!n) return; try { await q(sb().from('profiles').update({ display_name: n }).eq('id', me.id)); me.display_name = n; C.renderHeader(); C.toast('Saved ✓'); } catch (er) { C.toast(C.errMsg(er)); } });
        $('#psPw').addEventListener('submit', async (e) => { e.preventDefault(); const a = e.target.pw.value, b = e.target.pw2.value; if (a.length < 8) { C.toast('The password needs at least 8 characters.'); return; } if (a !== b) { C.toast('The two passwords do not match.'); return; } const r = await sb().auth.updateUser({ password: a }); if (r.error) C.toast(C.errMsg(r.error)); else { e.target.reset(); C.toast('Password changed ✓'); } });
        $('#psPic').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const blob = await C.openCropper(f); if (!blob) return; await C.uploadAvatar(blob); C.renderHeader(); C.toast('Photo changed ✓'); C.route(); } catch (er) { C.toast(C.errMsg(er)); } });
      };
    } else if (tab === 'appearance') {
      const P = C.prefs;
      body = '<section class="ps-card"><h2>Appearance and sound</h2><form id="psAp" class="ps-form">' +
        '<label class="ps-check"><input type="checkbox" name="sound"' + (P.sound.get() ? ' checked' : '') + '> Paper sounds when pages turn</label>' +
        '<label class="ps-check"><input type="checkbox" name="loadfx"' + (P.loadfx.get() ? ' checked' : '') + '> Loading magic (the little animations while pages load)</label>' +
        field('Seasonal decorations', sel('season', P.season.options.map((s) => [s, s === 'auto' ? 'Automatic, by date' : s === 'off' ? 'Off' : s[0].toUpperCase() + s.slice(1)]), P.season.get())) +
        '<p class="ps-muted">These are saved on this device.</p></form></section>';
      after = () => { $('#psAp').addEventListener('change', (e) => { const n = e.target.name; if (n === 'sound') P.sound.set(e.target.checked); if (n === 'loadfx') P.loadfx.set(e.target.checked); if (n === 'season') P.season.set(e.target.value); C.toast('Saved ✓'); C.renderHeader(); }); };
    } else if (tab === 'logins') {
      const [L, I] = await Promise.all([q(sb().rpc('owner_logins')), q(sb().from('invites').select('*').order('created_at', { ascending: false })).catch(() => [])]);
      const open = I.filter((i) => !i.used_by);
      body = '<section class="ps-card"><h2>Every login</h2><p class="ps-muted">Everyone who can sign in to any part of the site. Passwords are never shown. Blocking stops a login at once and can be undone; nothing they wrote is removed.</p><div class="ps-table"><table><thead><tr><th>Name</th><th>Login name</th><th>Access</th><th>Created</th><th>Last signed in</th><th>Status</th><th></th></tr></thead><tbody>' +
        L.map((p) => '<tr><td><b>' + esc(p.display_name || p.username) + '</b>' + (p.id === me.id ? ' <span class="ps-pill">you</span>' : '') + '</td><td>' + esc(p.username) + '</td><td>' + esc(ACCESS(p)) + (p.appr_status && p.appr_status !== 'active' && (p.pages || []).indexOf('apprentice_view') >= 0 ? ' · ' + esc(p.appr_status) : '') + '</td><td>' + esc(niceDate(p.created_at)) + '</td><td>' + esc(p.last_sign_in_at ? niceDT(p.last_sign_in_at) : 'Never') + '</td><td>' + (p.blocked ? '<span class="ps-pill bad">Blocked</span>' : '<span class="ps-pill ok">Can sign in</span>') + '</td><td class="ps-nowrap">' + (p.id === me.id ? '' : ((p.pages || []).indexOf('apprentice_view') >= 0 ? '<a class="btn tiny ghost" href="#/apprentices/manage/a/' + p.id + '/account">Manage</a> ' : '') + '<button type="button" class="btn tiny ' + (p.blocked ? '' : 'danger') + '" data-block="' + p.id + '" data-on="' + (p.blocked ? '0' : '1') + '" data-n="' + esc(p.display_name || p.username) + '">' + (p.blocked ? 'Unblock' : 'Block') + '</button>') + '</td></tr>').join('') + '</tbody></table></div></section>' +
        '<section class="ps-card"><h2>Unused invite codes</h2>' + (open.length ? '<p class="ps-muted">Anyone holding one of these can still create a login. Withdraw any you no longer need.</p><ul class="ps-list">' + open.map((i) => '<li><code>' + esc(i.code) + '</code> · ' + esc((i.pages || []).join(', ') || 'no pages') + (i.note ? ' · ' + esc(i.note) : '') + ' <button type="button" class="btn tiny danger" data-inv="' + esc(i.code) + '">Withdraw</button></li>').join('') + '</ul>' : empty('No unused invite codes. New apprentice logins are made in The Master’s Office.')) + '</section>';
      after = () => {
        $$('[data-block]').forEach((b) => twoStep(b, (b.dataset.on === '1' ? 'Block ' : 'Unblock ') + b.dataset.n + '?', async () => { await q(sb().rpc('owner_block_login', { target: b.dataset.block, block: b.dataset.on === '1' })); C.toast(b.dataset.on === '1' ? 'Blocked ✓ They can no longer sign in.' : 'Unblocked ✓'); C.route(); }));
        $$('[data-inv]').forEach((b) => twoStep(b, 'Withdraw this code?', async () => { await q(sb().from('invites').delete().eq('code', b.dataset.inv)); C.toast('Invite withdrawn ✓'); C.route(); }));
      };
    } else if (tab === 'security') {
      const L = await q(sb().rpc('owner_logins')).catch(() => []);
      const mine = L.find((p) => p.id === me.id) || {};
      const cur = String(localStorage.getItem(AUTOLOCK_KEY) || '0');
      body = '<section class="ps-card"><h2>Sign-in</h2><p>Last signed in: <b>' + esc(mine.last_sign_in_at ? niceDT(mine.last_sign_in_at) : 'unknown') + '</b>.</p>' +
        '<p><button type="button" class="btn danger" id="psOutAll">Sign out everywhere</button></p><p class="ps-muted">Ends every session on every device, including this one. Use it if you signed in on a shared or lost device.</p></section>' +
        '<section class="ps-card"><h2>Lock when idle</h2><form id="psLock" class="ps-form">' + field('On this device, sign out after', sel('mins', [['0', 'Never'], ['15', '15 minutes without activity'], ['30', '30 minutes'], ['60', '1 hour'], ['120', '2 hours']], cur), 'Saved on this device only, so a shared computer can lock sooner than your own.') + '</form></section>';
      after = () => {
        twoStep($('#psOutAll'), 'Sign out on every device?', async () => { await sb().auth.signOut({ scope: 'global' }); });
        $('#psLock').addEventListener('change', (e) => { try { localStorage.setItem(AUTOLOCK_KEY, e.target.value); } catch (er) { /* ignore */ } startAutoLock(); C.toast(e.target.value === '0' ? 'Idle lock off' : 'Idle lock on ✓'); });
      };
    } else {
      body = '<section class="ps-card"><h2>Download a full backup</h2><p>Everything you have written, as one file you can keep: diary, dossier, bonds, grimoire, potions and ingredients, teaching plans, library, the apprenticeship, research, your personal sections, to-dos and settings.</p><p><button type="button" class="btn" id="psBackup">Download backup (.json)</button> <button type="button" class="btn ghost" id="psWriting">Download diary &amp; journal as text (.md)</button></p><p class="ps-muted" id="psBkMsg">Nothing leaves your browser except the download itself.</p></section>' +
        '<section class="ps-card"><h2>Retired systems</h2><p>Parts of the old shared site (Owl Post, houses and Serpents, quests, members, the map, the common room, badges) are switched off and no longer appear anywhere. Their old records are kept in the database and are included in the backup above.</p></section>';
      after = () => {
        $('#psBackup').addEventListener('click', async (e) => { e.target.disabled = true; $('#psBkMsg').textContent = 'Gathering…'; try { const data = await backup(); download('command-centre-backup-' + todayIso() + '.json', JSON.stringify(data, null, 1), 'application/json'); const n = Object.values(data.tables).reduce((a, b) => a + (b ? b.length : 0), 0); $('#psBkMsg').textContent = 'Downloaded ✓ ' + n + ' records from ' + Object.keys(data.tables).length + ' tables.'; } catch (er) { C.toast(C.errMsg(er)); } e.target.disabled = false; });
        $('#psWriting').addEventListener('click', async () => { try { const [D, J] = await Promise.all([q(sb().from('diary_entries').select('*').order('created_at')), q(sb().from('personal_items').select('*').eq('kind', 'journal').order('on_date'))]); const md = '# Amara’s diary\n\n' + D.map((d) => '## ' + (d.title || 'Untitled') + '\n*' + (d.entry_date || niceDate(d.created_at)) + (d.published ? ' · published' : ' · draft') + '*\n\n' + (d.body || '')).join('\n\n---\n\n') + '\n\n\n# My journal\n\n' + J.map((j) => '## ' + (j.title || niceDate(j.on_date || j.created_at)) + '\n*' + niceDate(j.on_date || j.created_at) + '*\n\n' + (j.body || '')).join('\n\n---\n\n'); download('diary-and-journal-' + todayIso() + '.md', md, 'text/markdown'); } catch (er) { C.toast(C.errMsg(er)); } });
      };
    }
    return { html: head('⚙️', 'Settings', 'Your account, who can sign in, security and your data.') + nav + '<div class="ps-col">' + body + '</div>', after };
  }
  const BACKUP_TABLES = ['profiles', 'characters', 'char_records', 'diary_entries', 'diary_likes', 'diary_comments', 'bond_people', 'bond_links', 'spells', 'spell_mastery', 'spell_revisions', 'ingredients', 'potion_ingredients', 'potion_access', 'potion_marginalia', 'potion_relations', 'hist_reviews', 'lessons', 'lesson_versions', 'library', 'lexicon', 'apprentice_lessons', 'apprentice_progress', 'apprentice_reveals', 'apprentice_notebook', 'apprentice_reading', 'apprentice_competency', 'apprentice_seals', 'assignments', 'assignment_work', 'research_entries', 'brew_ledger', 'letters', 'grade_history', 'research_projects', 'formula_versions', 'lab_experiments', 'research_notes', 'personal_items', 'todos', 'my_quotes', 'owner_settings', 'office_settings', 'public_settings', 'owl_post', 'quests', 'serpent_roster', 'serpent_ranks', 'house_posts', 'badges', 'relationships'];
  async function backup() {
    const out = { made: new Date().toISOString(), site: location.origin, tables: {} };
    for (const t of BACKUP_TABLES) { try { out.tables[t] = await q(sb().from(t).select('*').limit(10000)); } catch (e) { out.tables[t] = null; } }
    return out;
  }
  function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* idle lock */
  let lockTimer = null, lockBound = false;
  function startAutoLock() {
    const mins = Number(localStorage.getItem(AUTOLOCK_KEY) || 0);
    clearTimeout(lockTimer);
    if (!mins || !C || !C.me) return;
    const arm = () => { clearTimeout(lockTimer); lockTimer = setTimeout(async () => { try { await sb().auth.signOut(); } catch (e) { /* ignore */ } C.toast('Signed out after ' + mins + ' minutes without activity.'); }, mins * 60000); };
    if (!lockBound) { lockBound = true; ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => { if (Number(localStorage.getItem(AUTOLOCK_KEY) || 0)) arm(); }, { passive: true })); }
    arm();
  }

  /* =================================================================
     TO-DOS (with lists, due dates and repeats) and CALENDAR
  ================================================================= */
  const REPEAT = [['', 'Does not repeat'], ['daily', 'Every day'], ['weekdays', 'Every weekday'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']];
  const nextDue = (s, rep) => { s = s || todayIso(); if (rep === 'daily') return addDays(s, 1); if (rep === 'weekdays') { let n = addDays(s, 1); while ([0, 6].indexOf(new Date(n + 'T12:00:00').getDay()) >= 0) n = addDays(n, 1); return n; } if (rep === 'weekly') return addDays(s, 7); if (rep === 'monthly') return addMonths(s, 1); if (rep === 'yearly') return addMonths(s, 12); return null; };
  /* Ticking a repeating to-do completes it and schedules the next one */
  async function tickTodo(t, done) {
    await q(sb().from('todos').update({ done, done_at: done ? new Date().toISOString() : null }).eq('id', t.id));
    t.done = done;
    if (done && t.repeat) { const n = nextDue(t.due_on, t.repeat); const row = await q(sb().from('todos').insert({ text: t.text, list: t.list || 'Today', due_on: n, repeat: t.repeat }).select().single()); return row; }
    return null;
  }
  function todoDialog(t, lists, after) {
    t = t || { text: '', list: 'Today', due_on: '', repeat: '' };
    dialog(t.id ? 'Edit to-do' : 'New to-do', field('To do', inp('text', t.text, { req: true, max: 300 })) + '<div class="ps-cols">' + field('List', '<input name="list" list="psLists" value="' + esc(t.list || 'Today') + '" maxlength="40"><datalist id="psLists">' + lists.map((l) => '<option value="' + esc(l) + '">').join('') + '</datalist>') + field('Due', inp('due_on', t.due_on || '', { type: 'date' })) + field('Repeat', sel('repeat', REPEAT, t.repeat || '')) + '</div>', 'Save', async (f) => {
      const row = { text: f.text.value.trim(), list: f.list.value.trim() || 'Today', due_on: f.due_on.value || null, repeat: f.repeat.value };
      if (!row.text) return true;
      if (row.repeat && !row.due_on) row.due_on = todayIso();
      if (t.id) await q(sb().from('todos').update(row).eq('id', t.id)); else await q(sb().from('todos').insert(row));
      C.toast('Saved ✓'); if (after) after();
    }, t.id ? { extra: '<button type="button" class="btn ghost danger" id="psTdDel">Remove</button>', after: (f, close) => twoStep($('#psTdDel'), 'Remove this to-do?', async () => { await q(sb().from('todos').delete().eq('id', t.id)); close(); C.toast('Removed'); if (after) after(); }) } : {});
  }
  async function todos() {
    const T = await q(sb().from('todos').select('*').order('created_at'));
    const lists = Array.from(new Set(['Today'].concat(T.map((t) => t.list || 'Today'))));
    const td = todayIso();
    const groups = [['Overdue', (t) => !t.done && t.due_on && t.due_on < td], ['Today', (t) => !t.done && (t.due_on === td || (!t.due_on && (t.list || 'Today') === 'Today'))], ['Coming up', (t) => !t.done && t.due_on && t.due_on > td], ['No date', (t) => !t.done && !t.due_on && (t.list || 'Today') !== 'Today'], ['Done', (t) => t.done]];
    const row = (t) => '<li class="ps-todo' + (t.done ? ' done' : '') + '"><label><input type="checkbox" data-t="' + t.id + '"' + (t.done ? ' checked' : '') + '> <span>' + esc(t.text) + '</span></label><span class="ps-tmeta">' + ((t.list || 'Today') !== 'Today' ? '<span class="ps-pill">' + esc(t.list) + '</span>' : '') + (t.due_on ? '<span class="ps-pill' + (!t.done && t.due_on < td ? ' bad' : '') + '">' + esc(niceDate(t.due_on)) + '</span>' : '') + (t.repeat ? '<span class="ps-pill" title="Repeats">↻ ' + esc((REPEAT.find((r) => r[0] === t.repeat) || ['', ''])[1]) + '</span>' : '') + '<button type="button" class="ps-link" data-e="' + t.id + '">Edit</button></span></li>';
    return { html: head('✅', 'To-dos', 'Everything to do, by when. Items you do not finish stay until you do; repeating ones come back on their own.', '<button class="btn" id="psTdNew">＋ New to-do</button>') +
      '<div class="ps-filter"><label>List <select id="psTdList"><option value="">Every list</option>' + lists.map((l) => '<option>' + esc(l) + '</option>').join('') + '</select></label></div>' +
      groups.map((g) => { const items = T.filter(g[1]); return items.length || g[0] === 'Today' ? '<section class="ps-card"><h2>' + g[0] + ' <small>' + items.length + '</small></h2>' + (items.length ? '<ul class="ps-todos" data-g="' + g[0] + '">' + items.map(row).join('') + '</ul>' : empty('Nothing for today.')) + (g[0] === 'Done' && items.length ? '<p><button type="button" class="btn tiny ghost" id="psTdClear">Clear done items</button></p>' : '') + '</section>' : ''; }).join(''),
      after() {
        const redo = () => C.route();
        $('#psTdNew').addEventListener('click', () => todoDialog(null, lists, redo));
        document.addEventListener('change', async function h(e) { if (!$('#psTdNew')) { document.removeEventListener('change', h); return; } const c = e.target.closest('input[data-t]'); if (!c) return; const t = T.find((x) => String(x.id) === c.dataset.t); try { const n = await tickTodo(t, c.checked); if (n) C.toast('Done ✓ Next one due ' + niceDate(n.due_on) + '.'); redo(); } catch (er) { C.toast(C.errMsg(er)); } });
        $$('[data-e]').forEach((b) => b.addEventListener('click', () => todoDialog(T.find((x) => String(x.id) === b.dataset.e), lists, redo)));
        $('#psTdList').addEventListener('change', (e) => { const v = e.target.value; $$('.ps-todo').forEach((li) => { const id = $('input', li).dataset.t; const t = T.find((x) => String(x.id) === id); li.hidden = !!v && (t.list || 'Today') !== v; }); });
        const cl = $('#psTdClear'); if (cl) twoStep(cl, 'Remove every done item?', async () => { await q(sb().from('todos').delete().eq('done', true)); redo(); });
      } };
  }
  /* events expand repeats within a range */
  function occurrences(ev, from, to) {
    const out = []; if (!ev.on_date) return out;
    const rep = (ev.data || {}).repeat || '';
    let d = ev.on_date, guard = 0;
    while (d <= to && guard++ < 800) { if (d >= from) out.push(d); if (!rep) break; d = nextDue(d, rep); }
    return out;
  }
  function eventDialog(ev, day, after) {
    ev = ev || { title: '', on_date: day || todayIso(), at_time: '', body: '', data: {} };
    dialog(ev.id ? 'Edit plan' : 'New plan', field('What', inp('title', ev.title, { req: true, max: 160 })) + '<div class="ps-cols">' + field('Date', inp('on_date', ev.on_date, { type: 'date', req: true })) + field('Time (optional)', inp('at_time', ev.at_time, { type: 'time' })) + field('Repeat', sel('repeat', REPEAT, (ev.data || {}).repeat || '')) + '</div>' + field('Notes', ta('body', ev.body, 3)), 'Save', async (f) => {
      const row = { kind: 'event', title: f.title.value.trim(), on_date: f.on_date.value, at_time: f.at_time.value, body: f.body.value, data: Object.assign({}, ev.data || {}, { repeat: f.repeat.value }), updated_at: new Date().toISOString() };
      if (ev.id) await q(sb().from('personal_items').update(row).eq('id', ev.id)); else await q(sb().from('personal_items').insert(row));
      C.toast('Saved ✓'); if (after) after();
    }, ev.id ? { extra: '<button type="button" class="btn ghost danger" id="psEvDel">Remove</button>', after: (f, close) => twoStep($('#psEvDel'), 'Remove this plan?', async () => { await q(sb().from('personal_items').delete().eq('id', ev.id)); close(); C.toast('Removed'); if (after) after(); }) } : {});
  }
  async function calendar(parts) {
    const ym = /^\d{4}-\d{2}$/.test(parts[1] || '') ? parts[1] : todayIso().slice(0, 7);
    const first = ym + '-01', start = (() => { const d = new Date(first + 'T12:00:00'); const dow = (d.getDay() + 6) % 7; return addDays(first, -dow); })();
    const end = addDays(start, 41);
    const [E, T] = await Promise.all([q(sb().from('personal_items').select('*').eq('kind', 'event')), q(sb().from('todos').select('*').not('due_on', 'is', null))]);
    const byDay = {};
    E.forEach((ev) => occurrences(ev, start, end).forEach((d) => { (byDay[d] = byDay[d] || []).push({ ev, kind: 'event' }); }));
    T.forEach((t) => { if (t.due_on >= start && t.due_on <= end) (byDay[t.due_on] = byDay[t.due_on] || []).push({ t, kind: 'todo' }); });
    Object.values(byDay).forEach((l) => l.sort((a, b) => String(a.ev ? a.ev.at_time : '~').localeCompare(String(b.ev ? b.ev.at_time : '~'))));
    const label = new Date(first + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const prevM = addMonths(first, -1).slice(0, 7), nextM = addMonths(first, 1).slice(0, 7), td = todayIso();
    let cells = '';
    for (let i = 0; i < 42; i++) { const d = addDays(start, i); const items = byDay[d] || []; cells += '<div class="ps-day' + (d.slice(0, 7) !== ym ? ' other' : '') + (d === td ? ' today' : '') + '" data-day="' + d + '"><button type="button" class="ps-dnum" data-new="' + d + '" aria-label="Add a plan on ' + esc(niceDate(d)) + '">' + Number(d.slice(8)) + '</button>' + items.slice(0, 4).map((x) => x.kind === 'event' ? '<button type="button" class="ps-ev" data-ev="' + x.ev.id + '">' + (x.ev.at_time ? '<b>' + esc(x.ev.at_time) + '</b> ' : '') + esc(x.ev.title) + ((x.ev.data || {}).repeat ? ' ↻' : '') + '</button>' : '<a class="ps-ev todo' + (x.t.done ? ' done' : '') + '" href="#/todos">☐ ' + esc(x.t.text) + '</a>').join('') + (items.length > 4 ? '<span class="ps-more">+' + (items.length - 4) + ' more</span>' : '') + '</div>'; }
    const upcoming = [];
    for (let i = 0; i < 30; i++) { const d = addDays(td, i); (byDay[d] || []).forEach((x) => upcoming.push([d, x])); }
    E.forEach((ev) => { if (!byDay[ev.on_date]) occurrences(ev, td, addDays(td, 29)).forEach((d) => { if (!upcoming.some((u) => u[0] === d && u[1].ev === ev)) upcoming.push([d, { ev, kind: 'event' }]); }); });
    return { html: head('📅', 'Calendar', 'Your plans and dated to-dos. Click a day’s number to add a plan.', '<button class="btn" id="psEvNew">＋ New plan</button>') +
      '<div class="ps-calbar"><a class="btn ghost small" href="#/calendar/' + prevM + '">← ' + esc(new Date(prevM + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'short' })) + '</a><h2>' + esc(label) + '</h2><a class="btn ghost small" href="#/calendar/' + nextM + '">' + esc(new Date(nextM + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'short' })) + ' →</a>' + (ym !== td.slice(0, 7) ? '<a class="btn ghost small" href="#/calendar">Today</a>' : '') + '</div>' +
      '<div class="ps-cal" role="grid"><div class="ps-dow">Mon</div><div class="ps-dow">Tue</div><div class="ps-dow">Wed</div><div class="ps-dow">Thu</div><div class="ps-dow">Fri</div><div class="ps-dow">Sat</div><div class="ps-dow">Sun</div>' + cells + '</div>' +
      '<section class="ps-card"><h2>The next 30 days</h2>' + (upcoming.length ? '<ul class="ps-agenda">' + upcoming.sort((a, b) => a[0].localeCompare(b[0])).map((u) => '<li><time>' + esc(niceDate(u[0])) + '</time>' + (u[1].kind === 'event' ? '<button type="button" class="ps-link" data-ev="' + u[1].ev.id + '">' + (u[1].ev.at_time ? esc(u[1].ev.at_time) + ' · ' : '') + esc(u[1].ev.title) + '</button>' : '<a href="#/todos">☐ ' + esc(u[1].t.text) + '</a>') + '</li>').join('') + '</ul>' : empty('Nothing planned in the next 30 days.')) + '</section>',
      after() {
        const redo = () => C.route();
        $('#psEvNew').addEventListener('click', () => eventDialog(null, null, redo));
        document.querySelector('#app').addEventListener('click', function h(e) { if (!$('#psEvNew')) { this.removeEventListener('click', h); return; } const n = e.target.closest('[data-new]'); if (n) { eventDialog(null, n.dataset.new, redo); return; } const b = e.target.closest('[data-ev]'); if (b) eventDialog(E.find((x) => x.id === b.dataset.ev), null, redo); });
      } };
  }

  /* =================================================================
     SEARCH (everything)
  ================================================================= */
  const SEARCH = [
    ['Diary', 'diary_entries', 'id,title,body,entry_date,created_at', ['title', 'body'], (r) => '#/diary/' + r.id, (r) => r.title || 'Untitled entry', (r) => r.entry_date || ''],
    ['Journal & notes', 'personal_items', 'id,kind,title,body,url,updated_at', ['title', 'body', 'url'], (r) => '#/' + ({ journal: 'journal', note: 'notes', goal: 'goals', habit: 'goals', list: 'lists', link: 'links', board: 'board', event: 'calendar', rp_event: 'timeline' }[r.kind] || 'notes') + '?open=' + r.id, (r) => r.title || r.url || 'Untitled', (r) => ({ journal: 'Journal', note: 'Note', goal: 'Goal', habit: 'Habit', list: 'List', link: 'Link', board: 'Mood board', event: 'Plan', rp_event: 'RP timeline' }[r.kind])],
    ['To-dos', 'todos', 'id,text,due_on,list', ['text'], () => '#/todos', (r) => r.text, (r) => (r.list || '') + (r.due_on ? ' · ' + niceDate(r.due_on) : '')],
    ['Grimoire & Apothecary', 'spells', 'id,kind,name,effect,description', ['name', 'effect', 'description'], (r) => r.kind === 'Potion' ? '#/apothecary/potion/' + r.id : '#/grimoire/' + r.id, (r) => r.name, (r) => r.kind === 'Potion' ? 'Potion' : 'Spell'],
    ['Teaching plans', 'lessons', 'id,title,subject,body', ['title', 'body'], (r) => '#/lessons/' + r.id, (r) => r.title, (r) => r.subject || ''],
    ['Apprenticeship', 'apprentice_lessons', 'id,code,title,objectives', ['title', 'objectives', 'code'], (r) => '#/apprentices/' + r.id, (r) => r.code + ' · ' + r.title, () => 'Curriculum'],
    ['Library', 'library', 'id,title,category,body', ['title', 'body'], (r) => '#/library/' + r.id, (r) => r.title, (r) => r.category || ''],
    ['Lexicon', 'lexicon', 'id,term,definition', ['term', 'definition'], (r) => '#/apprentices/manage/term/' + r.id, (r) => r.term, () => 'Lexicon'],
    ['Research', 'research_projects', 'id,title,question,hypothesis', ['title', 'question', 'hypothesis'], (r) => '#/apprentices/manage/project/' + r.id, (r) => r.title || 'Untitled project', () => 'Research project'],
    ['Research notebook', 'research_notes', 'id,title,body', ['title', 'body'], (r) => '#/apprentices/manage/rnote/' + r.id, (r) => r.title || 'Untitled note', () => 'Notebook'],
    ['Bonds', 'bond_people', 'id,name,description', ['name', 'description'], () => '#/relations', (r) => r.name, (r) => (r.description || '').slice(0, 60)],
    ['Ingredients', 'ingredients', 'id,name,description,properties', ['name', 'description', 'properties'], (r) => '#/apothecary/ingredient/' + r.id, (r) => r.name, () => 'Ingredient']
  ];
  const clean = (s) => String(s || '').replace(/[%,()]/g, ' ').trim();
  async function search(parts) {
    const term = decodeURIComponent((location.hash.split('?q=')[1] || '').split('&')[0] || '').trim();
    let results = '';
    if (term.length >= 2) {
      const t = clean(term);
      const found = await Promise.all(SEARCH.map((s) => q(sb().from(s[1]).select(s[2]).or(s[3].map((c) => c + '.ilike.%' + t + '%').join(',')).limit(25)).catch(() => [])));
      const snip = (r) => { const txt = String(r.body || r.description || r.definition || r.objectives || r.question || r.effect || '').replace(/[#*_>`\[\]]/g, ''); const i = txt.toLowerCase().indexOf(term.toLowerCase()); if (i < 0) return esc(txt.slice(0, 140)); const a = Math.max(0, i - 60); return (a ? '…' : '') + esc(txt.slice(a, i)) + '<mark>' + esc(txt.slice(i, i + term.length)) + '</mark>' + esc(txt.slice(i + term.length, i + term.length + 90)) + '…'; };
      const total = found.reduce((a, b) => a + b.length, 0);
      results = '<p class="ps-muted">' + total + ' result' + (total === 1 ? '' : 's') + ' for “' + esc(term) + '”.</p>' + SEARCH.map((s, i) => found[i].length ? '<section class="ps-card"><h2>' + s[0] + ' <small>' + found[i].length + '</small></h2><ul class="ps-results">' + found[i].map((r) => '<li><a href="' + s[4](r) + '"><b>' + esc(s[5](r)) + '</b>' + (s[6](r) ? ' <span class="ps-pill">' + esc(s[6](r)) + '</span>' : '') + '</a><p>' + snip(r) + '</p></li>').join('') + '</ul></section>' : '').join('') + (total ? '' : empty('Nothing found. Try a shorter word.'));
    }
    return { html: head('🔎', 'Search everything', 'Diary, journal, notes, to-dos, spells, potions, teaching plans, the apprenticeship, library, Lexicon, research and bonds.') +
      '<form id="psSearch" class="ps-searchbar" role="search"><input name="q" type="search" value="' + esc(term) + '" placeholder="Search everything…" aria-label="Search everything" autofocus><button class="btn" type="submit">Search</button></form>' + results,
      after() { $('#psSearch').addEventListener('submit', (e) => { e.preventDefault(); const v = e.target.q.value.trim(); location.hash = '#/search?q=' + encodeURIComponent(v); }); const i = $('#psSearch input'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } };
  }

  /* =================================================================
     PERSONAL SECTIONS
  ================================================================= */
  const SECTIONS = {
    journal: { kind: 'journal', icon: '📓', title: 'Journal', sub: 'Your own journal: not Amara’s diary, and never on the public page.', noun: 'entry', newLabel: '＋ New entry' },
    notes: { kind: 'note', icon: '🗒️', title: 'Notes & ideas', sub: 'Thoughts, ideas and anything worth keeping. Pin the ones you need often.', noun: 'note', newLabel: '＋ New note' },
    goals: { kind: 'goal', icon: '🎯', title: 'Goals & habits', sub: 'Goals broken into steps, and habits you tick off day by day.', noun: 'goal', newLabel: '＋ New goal' },
    lists: { kind: 'list', icon: '📋', title: 'Lists', sub: 'Reading, watching, wishlists, packing: any list you keep.', noun: 'list', newLabel: '＋ New list' },
    links: { kind: 'link', icon: '🔗', title: 'Saved links', sub: 'Pages and resources worth coming back to.', noun: 'link', newLabel: '＋ Save a link' },
    board: { kind: 'board', icon: '🖼️', title: 'Mood board', sub: 'Pictures that inspire you. Stored privately: only you can see them.', noun: 'picture', newLabel: '＋ Add pictures' }
  };
  const LIST_KINDS = [['', 'General'], ['reading', 'Reading'], ['watching', 'Watching'], ['wishlist', 'Wishlist'], ['ideas', 'Ideas'], ['places', 'Places']];
  async function personal(sec, parts) {
    const S = SECTIONS[sec];
    const kinds = sec === 'goals' ? ['goal', 'habit'] : [S.kind];
    const rows = await q(sb().from('personal_items').select('*').in('kind', kinds).order('pinned', { ascending: false }).order('updated_at', { ascending: false }));
    const openId = (location.hash.split('?open=')[1] || '').split('&')[0];
    const md = (t) => C.md(t || '');
    let body = '';
    const tags = Array.from(new Set(rows.reduce((a, r) => a.concat(r.tags || []), []))).sort();
    const tools = '<div class="ps-filter"><input type="search" id="psQ" placeholder="Search ' + esc(S.title.toLowerCase()) + '" aria-label="Search">' + (tags.length ? '<select id="psTag" aria-label="Tag"><option value="">Every tag</option>' + tags.map((t) => '<option>' + esc(t) + '</option>').join('') + '</select>' : '') + '</div>';
    const dataS = (r) => ' data-s="' + esc((r.title + ' ' + r.body + ' ' + r.url + ' ' + (r.tags || []).join(' ')).toLowerCase()) + '" data-tags="' + esc((r.tags || []).join('|')) + '"';
    const tagPills = (r) => (r.tags || []).map((t) => '<span class="ps-pill">' + esc(t) + '</span>').join('');
    if (sec === 'journal') {
      body = tools + (rows.length ? '<div class="ps-journal">' + rows.sort((a, b) => String(b.on_date || b.created_at).localeCompare(String(a.on_date || a.created_at))).map((r) => '<article class="ps-entry" data-id="' + r.id + '"' + dataS(r) + '><header><time>' + esc(niceDate(r.on_date || r.created_at)) + '</time>' + (r.title ? '<h2>' + esc(r.title) + '</h2>' : '') + (r.data && r.data.mood ? '<span class="ps-mood" title="Mood">' + esc(r.data.mood) + '</span>' : '') + tagPills(r) + '<button type="button" class="ps-link" data-edit="' + r.id + '">Edit</button></header><div class="ps-entrybody">' + md(r.body) + '</div></article>').join('') + '</div>' : empty('No entries yet. Write the first one; it stays private to you.'));
    } else if (sec === 'notes' || sec === 'links') {
      body = tools + (rows.length ? '<div class="ps-cards">' + rows.map((r) => '<article class="ps-note' + (r.pinned ? ' pinned' : '') + '" data-id="' + r.id + '"' + dataS(r) + '>' + (r.pinned ? '<span class="ps-pin" title="Pinned">📌</span>' : '') + (sec === 'links' ? '<h2><a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.title || r.url) + ' ↗</a></h2><p class="ps-url">' + esc(r.url.replace(/^https?:\/\//, '').slice(0, 70)) + '</p>' : (r.title ? '<h2>' + esc(r.title) + '</h2>' : '')) + '<div class="ps-notebody">' + md(r.body) + '</div><footer>' + tagPills(r) + '<span class="ps-sp"></span><time>' + esc(niceDate(r.updated_at)) + '</time><button type="button" class="ps-link" data-edit="' + r.id + '">Edit</button></footer></article>').join('') + '</div>' : empty(sec === 'links' ? 'No saved links yet.' : 'No notes yet.'));
    } else if (sec === 'lists') {
      body = tools + (rows.length ? '<div class="ps-cards">' + rows.map((r) => { const items = (r.data && r.data.items) || []; const left = items.filter((i) => !i.done).length; return '<article class="ps-note" data-id="' + r.id + '"' + dataS(r) + '><h2>' + esc(r.title || 'Untitled list') + ' <small>' + left + ' of ' + items.length + ' left</small></h2>' + (r.data && r.data.type ? '<p class="ps-muted">' + esc((LIST_KINDS.find((k) => k[0] === r.data.type) || ['', ''])[1]) + '</p>' : '') + '<ul class="ps-check-list">' + items.map((i, n) => '<li><label class="' + (i.done ? 'done' : '') + '"><input type="checkbox" data-li="' + r.id + '" data-n="' + n + '"' + (i.done ? ' checked' : '') + '> ' + esc(i.t) + '</label></li>').join('') + '</ul><form class="ps-addli" data-li-add="' + r.id + '"><input name="t" placeholder="Add to this list" aria-label="Add to ' + esc(r.title) + '" maxlength="200"><button class="btn tiny" type="submit">Add</button></form><footer>' + tagPills(r) + '<span class="ps-sp"></span><button type="button" class="ps-link" data-edit="' + r.id + '">Edit</button></footer></article>'; }).join('') + '</div>' : empty('No lists yet.'));
    } else if (sec === 'goals') {
      const goals = rows.filter((r) => r.kind === 'goal'), habits = rows.filter((r) => r.kind === 'habit');
      const days = []; for (let i = 13; i >= 0; i--) days.push(addDays(todayIso(), -i));
      const streak = (checks) => { let s = 0, d = todayIso(); if (checks.indexOf(d) < 0) d = addDays(d, -1); while (checks.indexOf(d) >= 0) { s++; d = addDays(d, -1); } return s; };
      body = '<section class="ps-card"><h2>Habits <button type="button" class="btn tiny ghost" id="psNewHabit">＋ New habit</button></h2>' + (habits.length ? '<div class="ps-table"><table class="ps-habits"><thead><tr><th>Habit</th>' + days.map((d) => '<th title="' + esc(niceDate(d)) + '">' + esc(new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'narrow' })) + '<br>' + Number(d.slice(8)) + '</th>').join('') + '<th>Streak</th><th></th></tr></thead><tbody>' + habits.map((h) => { const ch = (h.data && h.data.checks) || []; return '<tr><td><b>' + esc(h.title) + '</b></td>' + days.map((d) => '<td><button type="button" class="ps-hb' + (ch.indexOf(d) >= 0 ? ' on' : '') + '" data-hb="' + h.id + '" data-d="' + d + '" aria-pressed="' + (ch.indexOf(d) >= 0) + '" aria-label="' + esc(h.title) + ' on ' + esc(niceDate(d)) + '">' + (ch.indexOf(d) >= 0 ? '✓' : '') + '</button></td>').join('') + '<td><b>' + streak(ch) + '</b> day' + (streak(ch) === 1 ? '' : 's') + '</td><td><button type="button" class="ps-link" data-edit="' + h.id + '">Edit</button></td></tr>'; }).join('') + '</tbody></table></div>' : empty('No habits yet. Add one and tick it off each day.')) + '</section>' +
        '<section class="ps-card"><h2>Goals</h2>' + (goals.length ? '<div class="ps-cards">' + goals.map((g) => { const st = (g.data && g.data.steps) || []; const dn = st.filter((s) => s.done).length; const pct = st.length ? Math.round(dn / st.length * 100) : (g.status === 'done' ? 100 : 0); return '<article class="ps-note goal-' + esc(g.status) + '" data-id="' + g.id + '"><h2>' + esc(g.title) + '</h2><p class="ps-muted">' + esc({ open: 'In progress', done: 'Achieved', paused: 'Paused' }[g.status] || g.status) + (g.on_date ? ' · by ' + esc(niceDate(g.on_date)) : '') + '</p><div class="ps-bar" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div>' + (g.body ? '<div class="ps-notebody">' + md(g.body) + '</div>' : '') + (st.length ? '<ul class="ps-check-list">' + st.map((s, n) => '<li><label class="' + (s.done ? 'done' : '') + '"><input type="checkbox" data-gs="' + g.id + '" data-n="' + n + '"' + (s.done ? ' checked' : '') + '> ' + esc(s.t) + '</label></li>').join('') + '</ul>' : '') + '<footer><span class="ps-sp"></span><button type="button" class="ps-link" data-edit="' + g.id + '">Edit</button></footer></article>'; }).join('') + '</div>' : empty('No goals yet.')) + '</section>';
    } else if (sec === 'board') {
      const paths = rows.map((r) => r.url).filter(Boolean);
      let signed = {};
      if (paths.length) { const s = await sb().storage.from('personal').createSignedUrls(paths, 3600); (s.data || []).forEach((x) => { if (x.signedUrl) signed[x.path] = x.signedUrl; }); }
      body = (rows.length ? '<div class="ps-board">' + rows.map((r) => '<figure class="ps-pic" data-id="' + r.id + '"><img src="' + esc(signed[r.url] || '') + '" alt="' + esc(r.title || 'Mood board picture') + '" loading="lazy">' + (r.title || r.body ? '<figcaption>' + esc(r.title || '') + (r.body ? '<small>' + esc(r.body) + '</small>' : '') + '</figcaption>' : '') + '<button type="button" class="ps-picedit" data-edit="' + r.id + '" aria-label="Edit this picture">✎</button></figure>').join('') + '</div>' : empty('No pictures yet. Add some; they are stored privately and only you can see them.')) + '<input type="file" id="psPics" accept="image/*" multiple hidden>';
    }
    return { html: head(S.icon, S.title, S.sub, '<button class="btn" id="psNew">' + S.newLabel + '</button>') + body,
      after() {
        const redo = () => C.route();
        const byId = (id) => rows.find((r) => r.id === id);
        const filt = () => { const v = ($('#psQ') || { value: '' }).value.trim().toLowerCase(), t = ($('#psTag') || { value: '' }).value; $$('[data-s]').forEach((el) => { el.hidden = !!((v && el.dataset.s.indexOf(v) < 0) || (t && el.dataset.tags.split('|').indexOf(t) < 0)); }); };
        if ($('#psQ')) $('#psQ').addEventListener('input', filt); if ($('#psTag')) $('#psTag').addEventListener('change', filt);
        const open = (r, kind) => editItem(sec, r, kind, redo);
        $('#psNew').addEventListener('click', () => { if (sec === 'board') $('#psPics').click(); else open(null, S.kind); });
        const nh = $('#psNewHabit'); if (nh) nh.addEventListener('click', () => open(null, 'habit'));
        $$('[data-edit]').forEach((b) => b.addEventListener('click', () => { const r = byId(b.dataset.edit); open(r, r.kind); }));
        if (openId && byId(openId)) { const el = $('[data-id="' + openId + '"]'); if (el) { el.classList.add('flash'); el.scrollIntoView({ block: 'center' }); } }
        const app = $('#app');
        app.addEventListener('change', async function h(e) {
          if (!$('#psNew')) { app.removeEventListener('change', h); return; }
          const li = e.target.closest('[data-li]'), gs = e.target.closest('[data-gs]');
          const id = (li || gs || {}).dataset ? (li || gs).dataset[li ? 'li' : 'gs'] : null; if (!li && !gs) return;
          const r = byId(id); const key = li ? 'items' : 'steps'; const arr = ((r.data || {})[key] || []).slice(); arr[Number(e.target.dataset.n)].done = e.target.checked;
          await q(sb().from('personal_items').update({ data: Object.assign({}, r.data, { [key]: arr }), updated_at: new Date().toISOString() }).eq('id', id));
          r.data = Object.assign({}, r.data, { [key]: arr }); e.target.closest('label').classList.toggle('done', e.target.checked);
        });
        $$('[data-li-add]').forEach((f) => f.addEventListener('submit', async (e) => { e.preventDefault(); const t = f.t.value.trim(); if (!t) return; const r = byId(f.dataset.liAdd); const items = ((r.data || {}).items || []).concat([{ t, done: false }]); await q(sb().from('personal_items').update({ data: Object.assign({}, r.data, { items }), updated_at: new Date().toISOString() }).eq('id', r.id)); redo(); }));
        $$('[data-hb]').forEach((b) => b.addEventListener('click', async () => { const r = byId(b.dataset.hb); const ch = ((r.data || {}).checks || []).slice(); const i = ch.indexOf(b.dataset.d); if (i >= 0) ch.splice(i, 1); else ch.push(b.dataset.d); await q(sb().from('personal_items').update({ data: Object.assign({}, r.data, { checks: ch }), updated_at: new Date().toISOString() }).eq('id', r.id)); redo(); }));
        const pics = $('#psPics');
        if (pics) pics.addEventListener('change', async (e) => {
          const files = Array.from(e.target.files || []); e.target.value = ''; if (!files.length) return;
          let n = 0;
          for (const f of files) { if (!/^image\//.test(f.type) || f.size > 8 * 1024 * 1024) { C.toast(f.name + ': pictures must be under 8 MB.'); continue; } const path = C.me.id + '/' + Date.now() + '-' + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-'); const up = await sb().storage.from('personal').upload(path, f, { contentType: f.type }); if (up.error) { C.toast(C.errMsg(up.error)); continue; } await q(sb().from('personal_items').insert({ kind: 'board', url: path, title: '' })); n++; }
          if (n) { C.toast(n + ' picture' + (n === 1 ? '' : 's') + ' added ✓'); redo(); }
        });
      } };
  }
  function editItem(sec, r, kind, after) {
    const isNew = !r; r = r || { title: '', body: '', url: '', tags: [], status: 'open', on_date: kind === 'journal' ? todayIso() : null, data: {}, pinned: false, kind };
    let fields = '';
    if (kind === 'journal') fields = '<div class="ps-cols">' + field('Date', inp('on_date', r.on_date || todayIso(), { type: 'date' })) + field('Title (optional)', inp('title', r.title, { max: 160 })) + field('Mood (optional)', inp('mood', (r.data || {}).mood || '', { max: 30, ph: 'e.g. calm, tired, hopeful' })) + '</div>' + field('Entry', ta('body', r.body, 12, 'Write freely. Markdown works.'));
    else if (kind === 'note') fields = field('Title (optional)', inp('title', r.title, { max: 160 })) + field('Note', ta('body', r.body, 10, 'Markdown works.')) + '<label class="ps-check"><input type="checkbox" name="pinned"' + (r.pinned ? ' checked' : '') + '> Pin to the top</label>';
    else if (kind === 'link') fields = field('Address', inp('url', r.url, { req: true, type: 'url', ph: 'https://…' })) + field('Title', inp('title', r.title, { max: 160 })) + field('Why it is worth keeping (optional)', ta('body', r.body, 3)) + '<label class="ps-check"><input type="checkbox" name="pinned"' + (r.pinned ? ' checked' : '') + '> Pin to the top</label>';
    else if (kind === 'list') fields = '<div class="ps-cols">' + field('Name', inp('title', r.title, { req: true, max: 120 })) + field('Kind of list', sel('ltype', LIST_KINDS, (r.data || {}).type || '')) + '</div>' + field('Items', ta('items', ((r.data || {}).items || []).map((i) => (i.done ? '[x] ' : '') + i.t).join('\n'), 8), 'One per line. Start a line with [x] to mark it done.');
    else if (kind === 'goal') fields = field('Goal', inp('title', r.title, { req: true, max: 160 })) + '<div class="ps-cols">' + field('By (optional)', inp('on_date', r.on_date || '', { type: 'date' })) + field('Status', sel('status', [['open', 'In progress'], ['done', 'Achieved'], ['paused', 'Paused']], r.status)) + '</div>' + field('Why it matters (optional)', ta('body', r.body, 3)) + field('Steps', ta('steps', ((r.data || {}).steps || []).map((i) => (i.done ? '[x] ' : '') + i.t).join('\n'), 6), 'One per line. Start a line with [x] when it is done.');
    else if (kind === 'habit') fields = field('Habit', inp('title', r.title, { req: true, max: 120, ph: 'e.g. Read for 20 minutes' })) + field('Notes (optional)', ta('body', r.body, 2));
    else if (kind === 'board') fields = field('Caption (optional)', inp('title', r.title, { max: 160 })) + field('Note (optional)', ta('body', r.body, 2));
    if (['journal', 'note', 'link', 'list'].indexOf(kind) >= 0) fields += field('Tags (optional)', inp('tags', (r.tags || []).join(', ')), 'Comma separated.');
    const parseLines = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => ({ t: l.replace(/^\[x\]\s*/i, ''), done: /^\[x\]/i.test(l) }));
    dialog((isNew ? 'New ' : 'Edit ') + ({ journal: 'journal entry', note: 'note', link: 'link', list: 'list', goal: 'goal', habit: 'habit', board: 'picture' }[kind]), fields, 'Save', async (f) => {
      const g = (n) => f.elements[n] ? f.elements[n].value : '';
      const row = { kind, title: g('title').trim(), body: g('body'), updated_at: new Date().toISOString(), data: Object.assign({}, r.data || {}) };
      if (f.elements.url) row.url = g('url').trim();
      if (f.elements.on_date) row.on_date = g('on_date') || null;
      if (f.elements.status) row.status = g('status');
      if (f.elements.pinned) row.pinned = f.elements.pinned.checked;
      if (f.elements.tags) row.tags = g('tags').split(',').map((t) => t.trim()).filter(Boolean);
      if (f.elements.mood) row.data.mood = g('mood').trim();
      if (f.elements.ltype) row.data.type = g('ltype');
      if (f.elements.items) row.data.items = parseLines(g('items'));
      if (f.elements.steps) row.data.steps = parseLines(g('steps'));
      if (isNew) await q(sb().from('personal_items').insert(row)); else await q(sb().from('personal_items').update(row).eq('id', r.id));
      C.toast('Saved ✓'); after();
    }, isNew ? {} : { extra: '<button type="button" class="btn ghost danger" id="psItDel">Remove</button>', after: (f, close) => twoStep($('#psItDel'), 'Remove for good?', async () => { if (kind === 'board' && r.url) await sb().storage.from('personal').remove([r.url]); await q(sb().from('personal_items').delete().eq('id', r.id)); close(); C.toast('Removed'); after(); }) });
  }

  /* =================================================================
     AMARA'S RP TIMELINE (1890–91)
  ================================================================= */
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function rpKey(text) {
    const s = String(text || '').toLowerCase();
    const y = (s.match(/\b(1[89]\d\d)\b/) || [])[1]; if (!y) return null;
    const mi = MONTHS.findIndex((m) => s.indexOf(m) >= 0 || s.indexOf(m.slice(0, 3) + ' ') >= 0);
    const d = (s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b(?!\d)/) || [])[1];
    return y + '-' + pad(mi >= 0 ? mi + 1 : 1) + '-' + pad(d && Number(d) <= 31 ? Number(d) : 1) + (mi < 0 ? '~' : '');
  }
  async function timeline() {
    const [D, E, X] = await Promise.all([q(sb().from('diary_entries').select('id,title,entry_date,entry_no,published,created_at').order('created_at')).catch(() => []), q(sb().from('personal_items').select('*').eq('kind', 'rp_event')), q(sb().from('lab_experiments').select('id,title,outcome,experiment_date,diary_id')).catch(() => [])]);
    const items = [];
    D.forEach((d) => items.push({ key: rpKey(d.entry_date), when: d.entry_date, kind: 'Diary', title: (d.entry_no ? 'Entry ' + pad(d.entry_no).padStart(3, '0') + ' · ' : '') + (d.title || 'Untitled'), href: '#/diary/' + d.id, extra: d.published ? 'published' : 'draft' }));
    E.forEach((e) => items.push({ key: rpKey(e.rp_date), when: e.rp_date, kind: 'Event', title: e.title, body: e.body, id: e.id }));
    X.forEach((x) => { const dd = x.diary_id ? D.find((d) => d.id === x.diary_id) : null; if (dd) items.push({ key: rpKey(dd.entry_date), when: dd.entry_date, kind: 'Experiment', title: x.title || 'Experiment', href: '#/apprentices/manage/experiment/' + x.id, extra: x.outcome }); });
    const dated = items.filter((i) => i.key).sort((a, b) => a.key.localeCompare(b.key)), undated = items.filter((i) => !i.key);
    let lastM = '';
    const li = (i) => { const m = i.key ? i.key.slice(0, 7) : ''; const hdr = m && m !== lastM ? '<li class="ps-tlm"><h2>' + esc(new Date(m + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })) + '</h2></li>' : ''; lastM = m || lastM; return hdr + '<li class="ps-tli k-' + i.kind.toLowerCase() + '"><span class="ps-tlk">' + esc(i.kind) + '</span><time>' + esc(i.when || 'Undated') + '</time><div>' + (i.href ? '<a href="' + i.href + '"><b>' + esc(i.title) + '</b></a>' : '<b>' + esc(i.title) + '</b>') + (i.extra ? ' <span class="ps-pill">' + esc(i.extra) + '</span>' : '') + (i.body ? '<p>' + esc(i.body) + '</p>' : '') + (i.id ? ' <button type="button" class="ps-link" data-rpe="' + i.id + '">Edit</button>' : '') + '</div></li>'; };
    return { html: head('🕰️', 'Amara’s timeline, 1890–91', 'Her year in order: diary entries by their in-story date, events you record, and experiments linked to diary scenes.', '<button class="btn" id="psRpNew">＋ Add an event</button>').replace('My space', 'Hogwarts RP') +
      (dated.length ? '<ol class="ps-tl">' + dated.map(li).join('') + '</ol>' : empty('Nothing dated yet. Diary entries appear here once they have an in-story date.')) +
      (undated.length ? '<section class="ps-card"><h2>Not yet dated <small>' + undated.length + '</small></h2><p class="ps-muted">Give these an in-story date (for example “11th November 1890”) and they take their place above.</p><ol class="ps-tl">' + undated.map(li).join('') + '</ol></section>' : ''),
      after() {
        const ed = (ev) => { ev = ev || { title: '', rp_date: '', body: '' }; dialog(ev.id ? 'Edit event' : 'New event in Amara’s year', field('What happened', inp('title', ev.title, { req: true, max: 160 })) + field('In-story date', inp('rp_date', ev.rp_date, { req: true, ph: 'e.g. 3rd December 1890' }), 'Day, month and year, as you would write them in the diary.') + field('Details (optional)', ta('body', ev.body, 3)), 'Save', async (f) => { const row = { kind: 'rp_event', title: f.title.value.trim(), rp_date: f.rp_date.value.trim(), body: f.body.value, updated_at: new Date().toISOString() }; if (ev.id) await q(sb().from('personal_items').update(row).eq('id', ev.id)); else await q(sb().from('personal_items').insert(row)); C.toast(rpKey(row.rp_date) ? 'Saved ✓' : 'Saved, but that date could not be read, so it is listed under “Not yet dated”.'); C.route(); }, ev.id ? { extra: '<button type="button" class="btn ghost danger" id="psRpDel">Remove</button>', after: (f, close) => twoStep($('#psRpDel'), 'Remove this event?', async () => { await q(sb().from('personal_items').delete().eq('id', ev.id)); close(); C.route(); }) } : {}); };
        $('#psRpNew').addEventListener('click', () => ed(null));
        $$('[data-rpe]').forEach((b) => b.addEventListener('click', () => ed(E.find((e) => e.id === b.dataset.rpe))));
      } };
  }

  /* =================================================================
     HOME: Needs you, coming up, recent, week strip, quick capture
  ================================================================= */
  async function homeData() {
    const td = todayIso(), wkStart = (() => { const d = new Date(); const dow = (d.getDay() + 6) % 7; return addDays(td, -dow); })(), wkEnd = addDays(wkStart, 6);
    const safe = (p) => q(p).catch(() => []);
    const [diary, hw, work, res, led, lets, ready, pots, mq, todosAll, events, recentP, recentD, recentS, recentR, recentN, recentL] = await Promise.all([
      safe(sb().from('diary_entries').select('id,published')),
      safe(sb().from('apprentice_notebook').select('id').eq('kind', 'homework').in('status', ['handed_in', 'under_review'])),
      safe(sb().from('assignment_work').select('id').in('status', ['submitted', 'under_review'])),
      safe(sb().from('research_entries').select('id').in('status', ['submitted', 'under_review'])),
      safe(sb().from('brew_ledger').select('id').eq('status', 'submitted')),
      safe(sb().from('letters').select('id').eq('from_owner', false).is('read_at', null)),
      safe(sb().from('apprentice_lessons').select('id').eq('lesson_status', 'ready')),
      safe(sb().from('spells').select('id,tier,hist_reviewed').eq('kind', 'Potion')),
      safe(sb().from('potion_marginalia').select('id').eq('kind', 'question').in('status', ['open', 'investigating', 'unresolved'])),
      safe(sb().from('todos').select('*')),
      safe(sb().from('personal_items').select('*').eq('kind', 'event')),
      safe(sb().from('personal_items').select('id,kind,title,url,updated_at').order('updated_at', { ascending: false }).limit(6)),
      safe(sb().from('diary_entries').select('id,title,created_at').order('created_at', { ascending: false }).limit(4)),
      safe(sb().from('spells').select('id,kind,name,updated_at').order('updated_at', { ascending: false }).limit(4)),
      safe(sb().from('research_projects').select('id,title,updated_at').order('updated_at', { ascending: false }).limit(3)),
      safe(sb().from('research_notes').select('id,title,updated_at').order('updated_at', { ascending: false }).limit(3)),
      safe(sb().from('lessons').select('id,title,updated_at').order('updated_at', { ascending: false }).limit(3))
    ]);
    const drafts = diary.filter((d) => !d.published).length;
    const reviews = pots.filter((p) => !p.hist_reviewed && p.tier !== 'Confirmed').length;
    const overdue = todosAll.filter((t) => !t.done && t.due_on && t.due_on < td);
    const needs = [
      [overdue.length, overdue.length === 1 ? 'overdue to-do' : 'overdue to-dos', '#/todos', '⏰'],
      [hw.length + work.length, 'piece' + (hw.length + work.length === 1 ? '' : 's') + ' of apprentice work to mark', '#/apprentices/manage/reviews', '✎'],
      [lets.length, 'unread letter' + (lets.length === 1 ? '' : 's') + ' from your apprentice', '#/apprentices/manage/letters', '✉'],
      [res.length + led.length, 'research report' + (res.length + led.length === 1 ? '' : 's') + ' or brew records to review', '#/apprentices/manage/reviews', '⚗'],
      [ready.length, 'lesson' + (ready.length === 1 ? '' : 's') + ' ready to release', '#/apprentices/manage/release', '⚷'],
      [drafts, 'diary draft' + (drafts === 1 ? '' : 's') + ' not yet published', '#/diaries', '📔'],
      [reviews, 'potion' + (reviews === 1 ? '' : 's') + ' awaiting historical review', '#/apprentices/manage/history', '◷'],
      [mq.length, 'open research question' + (mq.length === 1 ? '' : 's') + ' in your marginalia', '#/apprentices/manage/lab', '?']
    ].filter((n) => n[0] > 0);
    const week = {};
    events.forEach((ev) => occurrences(ev, wkStart, wkEnd).forEach((d) => { (week[d] = week[d] || []).push({ t: (ev.at_time ? ev.at_time + ' ' : '') + ev.title, id: ev.id }); }));
    todosAll.filter((t) => !t.done && t.due_on >= wkStart && t.due_on <= wkEnd).forEach((t) => { (week[t.due_on] = week[t.due_on] || []).push({ t: '☐ ' + t.text, todo: true }); });
    const SEC = { journal: ['Journal', '#/journal'], note: ['Note', '#/notes'], goal: ['Goal', '#/goals'], habit: ['Habit', '#/goals'], list: ['List', '#/lists'], link: ['Link', '#/links'], board: ['Mood board', '#/board'], event: ['Plan', '#/calendar'], rp_event: ['RP timeline', '#/timeline'] };
    const recent = [].concat(
      recentP.map((r) => [r.updated_at, SEC[r.kind][0], r.title || r.url || 'Untitled', SEC[r.kind][1] + '?open=' + r.id]),
      recentD.map((r) => [r.created_at, 'Diary', r.title || 'Untitled entry', '#/diary/' + r.id]),
      recentS.map((r) => [r.updated_at, r.kind === 'Potion' ? 'Potion' : 'Spell', r.name, r.kind === 'Potion' ? '#/apothecary/potion/' + r.id : '#/grimoire/' + r.id]),
      recentR.map((r) => [r.updated_at, 'Research project', r.title || 'Untitled', '#/apprentices/manage/project/' + r.id]),
      recentN.map((r) => [r.updated_at, 'Research note', r.title || 'Untitled', '#/apprentices/manage/rnote/' + r.id]),
      recentL.map((r) => [r.updated_at, 'Teaching plan', r.title || 'Untitled', '#/lessons/' + r.id])
    ).filter((x) => x[0]).sort((a, b) => String(b[0]).localeCompare(String(a[0]))).slice(0, 8);
    const coming = [];
    for (let i = 0; i < 7; i++) { const d = addDays(td, i); events.forEach((ev) => { if (occurrences(ev, d, d).length) coming.push([d, (ev.at_time ? ev.at_time + ' · ' : '') + ev.title]); }); todosAll.filter((t) => !t.done && t.due_on === d).forEach((t) => coming.push([d, '☐ ' + t.text])); }
    return { needs, week, wkStart, recent, coming };
  }
  function homeExtrasHtml(h) {
    return '<section class="cc-card ps-needs"><h2>Needs you</h2>' + (h.needs.length ? '<ul class="ps-needlist">' + h.needs.map((n) => '<li><a href="' + n[2] + '"><span class="ps-nico" aria-hidden="true">' + n[3] + '</span><b>' + n[0] + '</b> ' + esc(n[1]) + ' <span aria-hidden="true">→</span></a></li>').join('') + '</ul>' : '<p class="ps-allclear">All clear. Nothing is waiting for you. ✦</p>') + '</section>' +
      '<div class="ps-homegrid"><section class="cc-card"><h2>Coming up <a class="ps-more" href="#/calendar">Calendar →</a></h2>' + (h.coming.length ? '<ul class="ps-agenda">' + h.coming.slice(0, 7).map((c) => '<li><time>' + esc(c[0] === todayIso() ? 'Today' : niceDate(c[0])) + '</time><span>' + esc(c[1]) + '</span></li>').join('') + '</ul>' : '<p class="ps-muted">Nothing planned this week. <button type="button" class="ps-link" data-qc="event">Add a plan</button></p>') + '</section>' +
      '<section class="cc-card"><h2>Continue where you left off</h2>' + (h.recent.length ? '<ul class="ps-recent">' + h.recent.map((r) => '<li><a href="' + r[3] + '"><span class="ps-pill">' + esc(r[1]) + '</span> ' + esc(r[2]) + '</a><time>' + esc(niceDate(r[0])) + '</time></li>').join('') + '</ul>' : '<p class="ps-muted">Nothing edited yet.</p>') + '</section></div>';
  }
  function weekCells(h) {
    let s = '';
    for (let i = 0; i < 7; i++) { const d = addDays(h.wkStart, i); const items = h.week[d] || []; s += '<a class="wk-day' + (d === todayIso() ? ' today' : '') + '" href="#/calendar/' + d.slice(0, 7) + '"><small>' + esc(new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' })) + '</small><b>' + Number(d.slice(8)) + '</b>' + (items.length ? '<span class="wk-items">' + items.slice(0, 2).map((x) => '<span>' + esc(x.t) + '</span>').join('') + (items.length > 2 ? '<span>+' + (items.length - 2) + '</span>' : '') + '</span>' : '') + '</a>'; }
    return s;
  }
  /* Quick capture: a note, to-do, plan, journal entry or diary entry from anywhere */
  function quickCapture(kind) {
    dialog('Quick capture', field('What is it?', sel('kind', [['todo', 'To-do'], ['note', 'Note'], ['event', 'Plan in the calendar'], ['journal', 'Journal entry'], ['diary', 'Amara’s diary (draft)']], kind || 'todo')) + field('Write it', ta('text', '', 4, 'Type and press Save. You can add detail later.')) + '<div class="ps-cols" id="qcWhen">' + field('Date', inp('date', todayIso(), { type: 'date' })) + field('Time (optional)', inp('time', '', { type: 'time' })) + '</div>', 'Save', async (f) => {
      const k = f.kind.value, text = f.text.value.trim(); if (!text) return true;
      const first = text.split('\n')[0].slice(0, 160), rest = text.split('\n').slice(1).join('\n').trim();
      if (k === 'todo') await q(sb().from('todos').insert({ text: first, due_on: f.date.value && f.date.value !== todayIso() ? f.date.value : null, list: 'Today' }));
      else if (k === 'note') await q(sb().from('personal_items').insert({ kind: 'note', title: rest ? first : '', body: rest || text }));
      else if (k === 'journal') await q(sb().from('personal_items').insert({ kind: 'journal', on_date: f.date.value || todayIso(), body: text }));
      else if (k === 'event') await q(sb().from('personal_items').insert({ kind: 'event', title: first, body: rest, on_date: f.date.value || todayIso(), at_time: f.time.value }));
      else if (k === 'diary') { const ex = await q(sb().from('diary_entries').select('entry_no,character_id')); const ch = await q(sb().from('characters').select('id').order('id').limit(1)).catch(() => []); await q(sb().from('diary_entries').insert({ title: rest ? first : 'Untitled entry', body: rest || text, published: false, entry_date: '', images: [], entry_no: Math.max(13, ...ex.map((x) => x.entry_no || 0)) + 1, character_id: ch[0] ? ch[0].id : null })); }
      C.toast('Saved ✓ ' + ({ todo: 'Added to your to-dos.', note: 'In your notes.', journal: 'In your journal.', event: 'In your calendar.', diary: 'Saved as a diary draft.' }[k]));
      if (/^#\/(home)?$/.test(location.hash) || location.hash === '') C.route();
    }, { after: (f) => { const upd = () => { const k = f.kind.value; $('#qcWhen').hidden = ['note', 'diary'].indexOf(k) >= 0; f.time.closest('label').hidden = k !== 'event'; }; f.kind.addEventListener('change', upd); upd(); } });
  }
  let keysBound = false;
  function bindKeys() {
    if (keysBound) return; keysBound = true;
    document.addEventListener('keydown', (e) => {
      if (!C || !C.me || !C.me.is_owner) return;
      const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); location.hash = '#/search'; }
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); quickCapture(); }
    });
  }

  /* ------------------------------ My space hub ------------------------------ */
  const HUB = [['todos', '✅', 'To-dos', 'What to do, by when'], ['calendar', '📅', 'Calendar', 'Plans by day and month'], ['journal', '📓', 'Journal', 'Your own, never public'], ['notes', '🗒️', 'Notes & ideas', 'Thoughts worth keeping'], ['goals', '🎯', 'Goals & habits', 'Steps and daily ticks'], ['lists', '📋', 'Lists', 'Reading, watching, wishlists'], ['links', '🔗', 'Saved links', 'Pages to come back to'], ['board', '🖼️', 'Mood board', 'Private pictures'], ['search', '🔎', 'Search', 'Across everything you keep'], ['settings', '⚙️', 'Settings', 'Account, logins, security, backup']];
  async function hubView() {
    const [P, T] = await Promise.all([q(sb().from('personal_items').select('kind')).catch(() => []), q(sb().from('todos').select('done')).catch(() => [])]);
    const n = (k) => P.filter((x) => x.kind === k).length;
    const counts = { todos: T.filter((t) => !t.done).length + ' to do', calendar: n('event') + ' plan' + (n('event') === 1 ? '' : 's'), journal: n('journal') + ' entr' + (n('journal') === 1 ? 'y' : 'ies'), notes: n('note') + ' note' + (n('note') === 1 ? '' : 's'), goals: n('goal') + ' goal' + (n('goal') === 1 ? '' : 's') + ', ' + n('habit') + ' habit' + (n('habit') === 1 ? '' : 's'), lists: n('list') + ' list' + (n('list') === 1 ? '' : 's'), links: n('link') + ' link' + (n('link') === 1 ? '' : 's'), board: n('board') + ' picture' + (n('board') === 1 ? '' : 's') };
    return { html: head('🌸', 'My space', 'Everything of yours that is not Hogwarts. Private to you. Press <kbd>N</kbd> anywhere to capture something, <kbd>/</kbd> to search.') + '<div class="ps-hub">' + HUB.map((h) => '<a class="ps-hubcard" href="#/' + h[0] + '"><span class="ps-hubico" aria-hidden="true">' + h[1] + '</span><b>' + h[2] + '</b><small>' + esc(h[3]) + '</small>' + (counts[h[0]] ? '<span class="ps-pill">' + esc(counts[h[0]]) + '</span>' : '') + '</a>').join('') + '</div>' };
  }

  /* ------------------------------ router ------------------------------ */
  async function view(r, parts, ctx) {
    C = ctx; bindKeys();
    if (r === 'me') return hubView();
    if (r === 'settings') return settings(parts[1]);
    if (r === 'todos') return todos();
    if (r === 'calendar') return calendar(parts);
    if (r === 'search') return search(parts);
    if (r === 'timeline') return timeline();
    if (SECTIONS[r]) return personal(r, parts);
    return null;
  }
  async function home(ctx) {
    C = ctx; bindKeys();
    const h = await homeData();
    return { needsHtml: homeExtrasHtml(h), weekHtml: weekCells(h) };
  }
  const ROUTES = ['me', 'settings', 'todos', 'calendar', 'search', 'timeline'].concat(Object.keys(SECTIONS));
  window.PrivateSpace = { view, home, quickCapture, tickTodo: (t, d) => tickTodo(t, d), startAutoLock: (ctx) => { C = ctx; startAutoLock(); }, ROUTES, SECTIONS, rpKey, setCtx: (ctx) => { C = ctx; } };
})();
