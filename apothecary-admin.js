/* =====================================================================
   The Bellamy Apothecary — owner management, inside the Command Centre.
   Route: #/apprentices/manage/...   (owner only; the database refuses
   every write here to anyone who is not the owner.)
===================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const LSTAT = [['not_taught', 'Released'], ['taught', 'Taught'], ['confirmed', 'Completed']];
  const WSTAT = [['not_started', 'Not Started'], ['in_progress', 'In Progress'], ['submitted', 'Submitted'], ['under_review', 'Under Review'], ['revision_required', 'Revision Required'], ['completed', 'Completed']];
  const RSTAT = [['draft', 'Draft (returned to them)'], ['submitted', 'Submitted'], ['under_review', 'Under Review'], ['revision_required', 'Revision Required'], ['reviewed', 'Reviewed']];
  const ROUT = [['pending', 'Pending'], ['supported', 'Hypothesis supported'], ['not_supported', 'Hypothesis not supported'], ['inconclusive', 'Inconclusive']];
  const BSTAT = [['draft', 'Draft (returned to them)'], ['submitted', 'Submitted'], ['reviewed', 'Reviewed']];
  const BOUT = [['unknown', 'Not yet known'], ['success', 'Successful'], ['partial', 'Partly successful'], ['failed', 'Failed']];
  const LEVELS = [['not_assessed', 'Not yet assessed'], ['emerging', 'Emerging'], ['developing', 'Developing'], ['secure', 'Secure'], ['accomplished', 'Accomplished']];
  const ASTATUS = [['active', 'Active'], ['suspended', 'Suspended'], ['archived', 'Archived (former apprentice)']];
  const DESIG = ['Canon', 'Theory', 'Original'];
  const VIS = [['released', 'Opens when a linked lesson is taught'], ['all', 'Open to every apprentice'], ['restricted', 'Restricted: only those you grant'], ['hidden', 'Hidden from all apprentices']];

  function view(parts, c) {
    const { sb, q, esc, toast, errMsg, route, fmtDate, AP_GRADES } = c;
    const grades = AP_GRADES.map((g) => [g[0], g[0] + ' · ' + g[1]]);
    const opt = (list, v, blank) => (blank ? '<option value="">' + esc(blank) + '</option>' : '') + list.map((o) => '<option value="' + esc(o[0]) + '"' + (String(v == null ? '' : v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
    const label = (list, v) => (list.find((o) => o[0] === v) || [v, v || '—'])[1];
    const nameOf = (a) => a ? (a.display_name || a.username) : '—';
    const pill = (t, cls) => '<span class="pill' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>';
    const stPill = (s) => pill(label(ASTATUS, s).replace(' (former apprentice)', ''), s === 'active' ? 'gold' : '');
    const csv = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
    const sub = parts[0] || '';
    const tabs = '<nav class="apo-tabs adm-tabs" aria-label="Apothecary management">' + [['', 'Overview'], ['release', 'Release lessons'], ['assignments', 'Assignments'], ['lexicon', 'Lexicon'], ['potions', 'Potions'], ['lessons', 'Lesson views'], ['new', '＋ Apprentice']].map((t) => '<a href="#/apprentices/manage' + (t[0] ? '/' + t[0] : '') + '"' + (t[0] === sub || (t[0] === 'assignments' && sub === 'work') ? ' class="on" aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav>';
    const page = (crumb, title, inner, lede) => '<p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/apprentices">Apprentices</a> › ' + (crumb ? '<a href="#/apprentices/manage">The Apothecary</a> › ' + crumb : 'The Apothecary') + '</p>' + c.apTabs('manage') +
      '<div class="paper adm-head"><h1>⚗ ' + title + '</h1>' + (lede ? '<p class="muted">' + lede + '</p>' : '') + tabs + '</div>' + inner;
    const apprentices = () => q(sb.from('profiles').select('*').contains('pages', ['apprentice_view']).eq('is_owner', false).order('created_at'));
    const lessons = () => q(sb.from('apprentice_lessons').select('id,seq,code,unit,title').neq('code', 'GUIDE').order('seq'));
    const previewLink = (a) => '<a class="btn ghost small" href="apothecary/#/study" data-preview="' + a.id + '">Preview their portal</a>';
    const wirePreview = () => $$('[data-preview]').forEach((x) => x.addEventListener('click', () => { try { localStorage.setItem(c.AP_SEL_KEY, x.dataset.preview); } catch (e) { /* ignore */ } }));
    const twoStep = (btn, fn) => btn && btn.addEventListener('click', async () => { if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Click again to confirm'; return; } btn.disabled = true; try { await fn(); } catch (e) { toast(errMsg(e)); btn.disabled = false; } });
    const genPass = () => { const w = ['amber', 'ashwinder', 'bezoar', 'cauldron', 'dittany', 'ember', 'fluxweed', 'gilly', 'horklump', 'knotgrass', 'moonstone', 'murtlap', 'nettle', 'scarab', 'silver', 'valerian', 'wormwood']; const r = (n) => Math.floor(Math.random() * n); return w[r(w.length)] + '-' + w[r(w.length)] + '-' + (100 + r(900)); };

    /* ------------------------------ overview ------------------------------ */
    async function overview() {
      const [A, ls, pr, rv, res, led, work, hw, lets] = await Promise.all([
        apprentices(), lessons(),
        q(sb.from('apprentice_progress').select('apprentice_id,status')),
        q(sb.from('apprentice_reveals').select('apprentice_id')),
        q(sb.from('research_entries').select('id,apprentice_id,title,status,submitted_at').in('status', ['submitted', 'under_review'])),
        q(sb.from('brew_ledger').select('id,apprentice_id,potion,status,brewed_on').eq('status', 'submitted')),
        q(sb.from('assignment_work').select('id,apprentice_id,status,submitted_at,assignments(title)').in('status', ['submitted', 'under_review'])),
        q(sb.from('apprentice_notebook').select('id,apprentice_id,lesson_id,status').eq('kind', 'homework').in('status', ['handed_in', 'under_review'])),
        q(sb.from('letters').select('id,apprentice_id,subject,created_at').eq('from_owner', false).is('read_at', null))
      ]);
      const by = {}; A.forEach((a) => { by[a.id] = a; });
      const lById = {}; ls.forEach((l) => { lById[l.id] = l; });
      const queue = [].concat(
        res.map((r) => [r.submitted_at, by[r.apprentice_id], 'Research', r.title || 'Untitled investigation', '#/apprentices/manage/research/' + r.id]),
        led.map((r) => [r.brewed_on, by[r.apprentice_id], 'Brewing Ledger', r.potion || 'A brew', '#/apprentices/manage/ledger/' + r.id]),
        work.map((r) => [r.submitted_at, by[r.apprentice_id], 'Assignment', (r.assignments && r.assignments.title) || 'Assignment', '#/apprentices/manage/work/' + r.id]),
        hw.map((r) => [null, by[r.apprentice_id], 'Homework', lById[r.lesson_id] ? lById[r.lesson_id].code + ' · ' + lById[r.lesson_id].title : 'Homework', '#/apprentices/notebook/' + r.id]),
        lets.map((r) => [r.created_at, by[r.apprentice_id], 'Letter', r.subject || 'A letter', '#/apprentices/manage/a/' + r.apprentice_id + '#letters']));
      const count = (arr, id, f) => arr.filter((x) => x.apprentice_id === id && (!f || f(x))).length;
      return {
        html: page('', 'The Bellamy Apothecary', '<section class="paper"><h2>📥 Waiting for you</h2>' + (queue.length ? '<div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Apprentice</th><th>What</th><th>Title</th><th></th></tr></thead><tbody>' +
          queue.map((x) => '<tr><td>' + esc(nameOf(x[1])) + '</td><td>' + esc(x[2]) + '</td><td>' + esc(x[3]) + (x[0] ? ' <span class="muted small">' + esc(fmtDate(x[0])) + '</span>' : '') + '</td><td><a class="btn small" href="' + x[4] + '">Open</a></td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Nothing waiting. Every submission has been seen.</p>') + '</section>' +
          '<section class="paper"><h2>🧪 Apprentices</h2>' + (A.length ? '<div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Apprentice</th><th>Login</th><th>Level</th><th>Standing</th><th>Since</th><th>Released</th><th>Taught</th><th></th></tr></thead><tbody>' +
            A.map((a) => '<tr><td><a href="#/apprentices/manage/a/' + a.id + '"><b>' + esc(nameOf(a)) + '</b></a></td><td>' + esc(a.username) + '</td><td>' + esc(a.appr_level || 'Apprentice') + '</td><td>' + stPill(a.appr_status) + '</td><td>' + (a.appr_since ? esc(fmtDate(a.appr_since)) : '—') + '</td><td>' + count(rv, a.id) + '</td><td>' + count(pr, a.id, (p) => p.status !== 'not_taught') + '</td><td><a class="btn small" href="#/apprentices/manage/a/' + a.id + '">Full profile</a></td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">No apprentices yet.</p>') +
          '<div class="dialog-actions"><a class="btn" href="#/apprentices/manage/new">＋ Create an apprentice</a>' + (A[0] ? previewLink(A[0]) : '') + '<a class="btn ghost small" href="apothecary/" target="_blank" rel="noopener">See the public entrance</a></div></section>',
        'Your apprentices’ private institution. Everything here is yours alone; apprentices see only their own records, in <a href="apothecary/">their portal</a>.'),
        after: wirePreview
      };
    }

    /* --------------------------- create apprentice --------------------------- */
    function create() {
      const pw = genPass();
      return {
        html: page('Create an apprentice', 'Create an apprentice', '<form class="paper narrow" id="admNew">' +
          '<label class="field"><span>Display name</span><input name="dname" maxlength="60" required placeholder="e.g. Mr Thorne"></label>' +
          '<label class="field"><span>Username (their login)</span><input name="u" required maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="3 to 20 letters, numbers or _" autocapitalize="off"></label>' +
          '<label class="field"><span>Temporary password</span><input name="pw" required minlength="8" value="' + esc(pw) + '"><small class="muted">Give this to them privately. They can change it in their Settings.</small></label>' +
          '<label class="field"><span>Level</span><input name="lvl" value="Apprentice" maxlength="60" list="admLevels"><datalist id="admLevels"><option>Apprentice</option><option>Senior Apprentice</option><option>Journeyman Potioneer</option></datalist></label>' +
          '<label class="field"><span>Apprentice since</span><input name="since" type="date" value="' + new Date().toISOString().slice(0, 10) + '"></label>' +
          '<label class="check"><input type="checkbox" name="rel1" checked> Release lesson I.1 to them now (not yet taught)</label>' +
          '<p id="admNewMsg" class="form-msg" role="alert"></p><div class="dialog-actions"><a class="btn ghost" href="#/apprentices/manage">Cancel</a><button class="btn" type="submit">Create the apprentice</button></div></form><div id="admNewDone"></div>',
        'Only you can create apprentices. The Apothecary has no public registration.'),
        after() {
          $('#admNew').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const f = ev.target, fd = new FormData(f), btn = $('[type=submit]', f);
            const u = String(fd.get('u') || '').trim(), pass = String(fd.get('pw') || ''), dname = String(fd.get('dname') || '').trim() || u;
            try {
              if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) throw new Error('Username: 3 to 20 letters, numbers or underscores.');
              if (pass.length < 8) throw new Error('The password needs at least 8 characters.');
              btn.disabled = true;
              const code = c.genCode();
              await q(sb.from('invites').insert({ code, pages: ['apprentice_view'], note: 'Apothecary apprentice ' + u }));
              const temp = window.supabase.createClient(c.CFG.SUPABASE_URL, c.CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'apothecary-create' } });
              const res = await temp.auth.signUp({ email: c.toEmail(u), password: pass, options: { data: { username: u, invite_code: code } } });
              if (res.error || !res.data || !res.data.user) { await sb.from('invites').delete().eq('code', code); throw new Error(res.error && /registered|exists/i.test(res.error.message || '') ? 'That username is already taken.' : 'Could not create the account.'); }
              const nid = res.data.user.id;
              await q(sb.from('profiles').update({ display_name: dname, appr_level: String(fd.get('lvl') || 'Apprentice').trim() || 'Apprentice', appr_since: fd.get('since') || null, appr_status: 'active' }).eq('id', nid));
              if (fd.get('rel1')) { const l1 = await q(sb.from('apprentice_lessons').select('id').eq('code', 'I.1').maybeSingle()); if (l1) await q(sb.from('apprentice_reveals').upsert({ apprentice_id: nid, lesson_id: l1.id }, { onConflict: 'apprentice_id,lesson_id' })); }
              try { localStorage.setItem(c.AP_SEL_KEY, nid); } catch (e) { /* ignore */ }
              f.hidden = true;
              $('#admNewDone').innerHTML = '<section class="paper narrow"><h2>✓ ' + esc(dname) + ' has been admitted</h2><p>Give them these details privately:</p><p><b>Entrance:</b> amarahogwarts.com/apothecary/<br><b>Username:</b> ' + esc(u) + '<br><b>Temporary password:</b> ' + esc(pass) + '</p><div class="dialog-actions"><a class="btn" href="#/apprentices/manage/a/' + nid + '">Open their profile</a></div></section>';
              toast('Apprentice created ✓');
            } catch (e) { $('#admNewMsg').textContent = errMsg(e); btn.disabled = false; }
          });
        }
      };
    }

    /* ------------------------------ apprentice profile ------------------------------ */
    async function profile(id) {
      const [a, ls, rv, pr, reading, cdefs, comps, sdefs, seals, lets, res, led, work, hw, pots, pacc, lexr, lacc] = await Promise.all([
        q(sb.from('profiles').select('*').eq('id', id).maybeSingle()), lessons(),
        q(sb.from('apprentice_reveals').select('lesson_id,created_at').eq('apprentice_id', id)),
        q(sb.from('apprentice_progress').select('lesson_id,status,grade').eq('apprentice_id', id)),
        q(sb.from('apprentice_reading').select('*').eq('apprentice_id', id).order('created_at', { ascending: false })),
        q(sb.from('comp_defs').select('*').order('sort')), q(sb.from('apprentice_competency').select('*').eq('apprentice_id', id)),
        q(sb.from('seal_defs').select('*').order('sort')), q(sb.from('apprentice_seals').select('*').eq('apprentice_id', id)),
        q(sb.from('letters').select('*').eq('apprentice_id', id).order('created_at')),
        q(sb.from('research_entries').select('id,title,status,outcome,grade,updated_at').eq('apprentice_id', id).neq('status', 'draft').order('updated_at', { ascending: false })),
        q(sb.from('brew_ledger').select('id,potion,status,outcome,brewed_on').eq('apprentice_id', id).neq('status', 'draft').order('brewed_on', { ascending: false })),
        q(sb.from('assignment_work').select('id,status,grade,assignments(title,due_on)').eq('apprentice_id', id)),
        q(sb.from('apprentice_notebook').select('id,lesson_id,status,grade').eq('apprentice_id', id).eq('kind', 'homework').neq('status', 'draft')),
        q(sb.from('spells').select('id,name,restricted').eq('kind', 'Potion').eq('restricted', true).order('name')),
        q(sb.from('potion_access').select('spell_id').eq('apprentice_id', id)),
        q(sb.from('lexicon').select('id,term').eq('visibility', 'restricted').order('term')),
        q(sb.from('lexicon_access').select('lexicon_id').eq('apprentice_id', id))
      ]);
      if (!a || (a.pages || []).indexOf('apprentice_view') < 0) return { html: page('Not found', 'Not found', '<div class="paper"><p>That apprentice could not be found.</p></div>') };
      const rvSet = new Set(rv.map((r) => r.lesson_id));
      const pBy = {}; pr.forEach((p) => { pBy[p.lesson_id] = p; });
      const cBy = {}; comps.forEach((x) => { cBy[x.comp_key] = x; });
      const sBy = {}; seals.forEach((x) => { sBy[x.seal_key] = x; });
      const lBy = {}; ls.forEach((l) => { lBy[l.id] = l; });
      const pSet = new Set(pacc.map((x) => String(x.spell_id))), xSet = new Set(lacc.map((x) => x.lexicon_id));
      const unread = lets.filter((l) => !l.from_owner && !l.read_at).length;
      const sec = (key, title, inner, open) => '<details class="paper adm-sec" id="' + key + '"' + (open ? ' open' : '') + '><summary><h2>' + title + '</h2></summary>' + inner + '</details>';
      const html = page(esc(nameOf(a)), esc(nameOf(a)),
        sec('account', '🪪 Account', '<form id="admAcct"><div class="adm-grid"><label class="field"><span>Display name</span><input name="display_name" value="' + esc(a.display_name || '') + '" maxlength="60"></label>' +
          '<label class="field"><span>Username</span><input value="' + esc(a.username) + '" disabled></label>' +
          '<label class="field"><span>Level</span><input name="appr_level" value="' + esc(a.appr_level || 'Apprentice') + '" list="admLevels2" maxlength="60"><datalist id="admLevels2"><option>Apprentice</option><option>Senior Apprentice</option><option>Journeyman Potioneer</option></datalist></label>' +
          '<label class="field"><span>Standing</span><select name="appr_status">' + opt(ASTATUS, a.appr_status) + '</select></label>' +
          '<label class="field"><span>Apprentice since</span><input type="date" name="appr_since" value="' + esc(a.appr_since || '') + '"></label></div>' +
          '<p class="muted small">Suspended and archived apprentices are locked out of the portal by the database, and keep all their records.</p><p id="acctMsg" class="form-msg" role="alert"></p><div class="dialog-actions">' + previewLink(a) + '<button class="btn" type="submit">Save account</button></div></form>' +
          '<form id="admPw" class="adm-inline"><label class="field"><span>Reset their password</span><input name="pw" minlength="8" value="' + esc(genPass()) + '"></label><button class="btn ghost" type="submit">Set this password</button></form>', true) +

        sec('lessons', '📜 Lessons', '<p class="muted small">Tick to release a lesson. Nothing opens on its own. Set Taught when you have taught it (they then see the summary, full lesson and revision); Completed marks it finished; set it back to Taught to reopen it for revision. Notes and feedback are on each lesson’s page.</p>' +
          '<div class="table-wrap"><table class="calc adm-table" id="admLessons"><thead><tr><th>Lesson</th><th>Released</th><th>Status</th><th>Grade</th><th></th></tr></thead><tbody>' +
          ls.map((l) => { const p = pBy[l.id] || {}; return '<tr data-l="' + l.id + '"><td><b>' + esc(l.code) + '</b> ' + esc(l.title) + '</td><td><input type="checkbox" data-k="rel"' + (rvSet.has(l.id) ? ' checked' : '') + ' aria-label="Released"></td><td><select data-k="status">' + opt(LSTAT, p.status || 'not_taught') + '</select></td><td><select data-k="grade">' + opt(grades, p.grade, '—') + '</select></td><td><a href="#/apprentices/' + l.id + '" data-preview-sel="' + id + '">Notes &amp; feedback</a></td></tr>'; }).join('') + '</tbody></table></div>') +

        sec('reading', '📚 Required reading and extra material', (reading.length ? '<ul class="adm-list">' + reading.map((r) => '<li><b>' + esc(r.title) + '</b>' + (r.before_next ? ' ' + pill('Before next lesson') : '') + (r.lesson_id && lBy[r.lesson_id] ? ' ' + pill(lBy[r.lesson_id].code) : '') + '<br><span class="small">' + esc(r.body) + '</span> <button class="btn tiny danger" data-delread="' + r.id + '" type="button">Remove</button></li>').join('') + '</ul>' : '<p class="muted">None set.</p>') +
          '<form id="admRead"><div class="adm-grid"><label class="field"><span>Title</span><input name="title" required maxlength="200"></label><label class="field"><span>Linked lesson</span><select name="lesson_id">' + opt(ls.map((l) => [l.id, l.code + ' · ' + l.title]), '', '— None —') + '</select></label></div><label class="field"><span>Details</span><textarea name="body" rows="2"></textarea></label><label class="check"><input type="checkbox" name="before_next" checked> Show under “Before Your Next Lesson”</label><div class="dialog-actions"><button class="btn" type="submit">Assign reading</button></div></form>') +

        sec('competencies', '⚖️ Competencies', '<p class="muted small">Nothing is awarded automatically. Only what you record here appears on their progress page.</p><form id="admComp"><div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Competency</th><th>Level</th><th>Grade</th><th>Note (they see this)</th></tr></thead><tbody>' +
          cdefs.map((d) => { const x = cBy[d.key] || {}; return '<tr data-c="' + d.key + '"><td><b>' + esc(d.name) + '</b></td><td><select data-k="level">' + opt(LEVELS, x.level || 'not_assessed') + '</select></td><td><select data-k="grade">' + opt(grades, x.grade, '—') + '</select></td><td><input data-k="note" value="' + esc(x.note || '') + '" maxlength="300"></td></tr>'; }).join('') + '</tbody></table></div><div class="dialog-actions"><button class="btn" type="submit">Save competencies</button></div></form>') +

        sec('seals', '🔴 Seals', '<form id="admSeals"><div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Seal</th><th>Awarded</th><th>Note</th></tr></thead><tbody>' +
          sdefs.map((d) => { const x = sBy[d.key]; return '<tr data-s="' + d.key + '"><td><b>' + esc(d.name) + '</b><br><span class="small muted">' + esc(d.description) + '</span></td><td><input type="checkbox" data-k="on"' + (x ? ' checked' : '') + ' aria-label="Awarded">' + (x ? ' <span class="small muted">' + esc(fmtDate(x.awarded_at)) + '</span>' : '') + '</td><td><input data-k="note" value="' + esc(x ? x.note : '') + '" maxlength="200"></td></tr>'; }).join('') + '</tbody></table></div><div class="dialog-actions"><button class="btn" type="submit">Save seals</button></div></form>') +

        sec('letters', '✉️ Correspondence' + (unread ? ' <span class="pill gold">' + unread + ' new</span>' : ''), '<div class="adm-thread">' + (lets.length ? lets.map((l) => '<div class="adm-letter ' + (l.from_owner ? 'mine' : 'theirs') + '"><p class="small muted">' + (l.from_owner ? 'You' : esc(nameOf(a))) + ' · ' + esc(fmtDate(l.created_at)) + (l.from_owner ? (l.read_at ? ' · read' : ' · not yet read') : '') + '</p>' + (l.subject ? '<p><b>' + esc(l.subject) + '</b></p>' : '') + c.md(l.body) + '</div>').join('') : '<p class="muted">No letters yet.</p>') + '</div>' +
          '<form id="admLetter"><label class="field"><span>Subject</span><input name="subject" maxlength="200"></label><label class="field"><span>Letter</span><textarea name="body" rows="5" required></textarea></label><div class="dialog-actions"><button class="btn" type="submit">Send to ' + esc(nameOf(a)) + '</button></div></form>', !!unread || location.hash.indexOf('#letters') > 0) +

        sec('work', '🧾 Submitted work', '<h3>Research Journal</h3>' + (res.length ? '<ul class="adm-list">' + res.map((r) => '<li><a href="#/apprentices/manage/research/' + r.id + '">' + esc(r.title || 'Untitled') + '</a> ' + pill(label(RSTAT, r.status)) + (r.grade ? pill(r.grade, 'gold') : '') + '</li>').join('') + '</ul>' : '<p class="muted">Nothing submitted.</p>') +
          '<h3>Brewing Ledger</h3>' + (led.length ? '<ul class="adm-list">' + led.map((r) => '<li><a href="#/apprentices/manage/ledger/' + r.id + '">' + esc(r.potion || 'A brew') + '</a> ' + esc(fmtDate(r.brewed_on)) + ' ' + pill(label(BOUT, r.outcome)) + pill(label(BSTAT, r.status)) + '</li>').join('') + '</ul>' : '<p class="muted">Nothing submitted.</p>') +
          '<h3>Assignments</h3>' + (work.length ? '<ul class="adm-list">' + work.map((w) => '<li><a href="#/apprentices/manage/work/' + w.id + '">' + esc((w.assignments && w.assignments.title) || 'Assignment') + '</a> ' + pill(label(WSTAT, w.status)) + (w.grade ? pill(w.grade, 'gold') : '') + '</li>').join('') + '</ul>' : '<p class="muted">None set.</p>') +
          '<h3>Homework</h3>' + (hw.length ? '<ul class="adm-list">' + hw.map((n) => '<li><a href="#/apprentices/notebook/' + n.id + '" data-preview-sel="' + id + '">' + esc(lBy[n.lesson_id] ? lBy[n.lesson_id].code + ' · ' + lBy[n.lesson_id].title : 'Homework') + '</a> ' + pill(n.status.replace('_', ' ')) + (n.grade ? pill(n.grade, 'gold') : '') + '</li>').join('') + '</ul>' : '<p class="muted">Nothing handed in.</p>') +
          '<p><a href="#/apprentices/notebook" data-preview-sel="' + id + '">Open their notebook →</a></p>') +

        sec('access', '🔐 Restricted material', '<p class="muted small">Restricted formulations and Lexicon entries are hidden from every apprentice unless you grant them here.</p><form id="admAccess"><h3>Restricted formulations</h3>' + (pots.length ? pots.map((p) => '<label class="check"><input type="checkbox" data-pot="' + p.id + '"' + (pSet.has(String(p.id)) ? ' checked' : '') + '> ' + esc(p.name) + '</label>').join('') : '<p class="muted">No restricted formulations.</p>') +
          '<h3>Restricted Lexicon entries</h3>' + (lexr.length ? lexr.map((x) => '<label class="check"><input type="checkbox" data-lex="' + x.id + '"' + (xSet.has(x.id) ? ' checked' : '') + '> ' + esc(x.term) + '</label>').join('') : '<p class="muted">No restricted entries.</p>') +
          '<div class="dialog-actions"><button class="btn" type="submit">Save access</button></div></form>'),
        'Full profile. ' + stPill(a.appr_status) + ' ' + esc(a.appr_level || 'Apprentice'));

      return {
        html, after() {
          wirePreview();
          $$('[data-preview-sel]').forEach((x) => x.addEventListener('click', () => { try { localStorage.setItem(c.AP_SEL_KEY, x.dataset.previewSel); } catch (e) { /* ignore */ } }));
          $('#admAcct').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target);
            try { await q(sb.from('profiles').update({ display_name: String(fd.get('display_name') || '').trim() || a.username, appr_level: String(fd.get('appr_level') || '').trim() || 'Apprentice', appr_status: fd.get('appr_status'), appr_since: fd.get('appr_since') || null }).eq('id', id)); toast('Saved ✓'); route(); }
            catch (e) { $('#acctMsg').textContent = errMsg(e); }
          });
          $('#admPw').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const pw = String(new FormData(ev.target).get('pw') || '');
            if (pw.length < 8) { toast('At least 8 characters.'); return; }
            try { await q(sb.rpc('owner_set_password', { target: id, new_password: pw })); toast('Password set ✓ Give it to them privately.'); } catch (e) { toast(errMsg(e)); }
          });
          $('#admLessons').addEventListener('change', async (ev) => {
            const tr = ev.target.closest('tr'); const lid = tr.dataset.l; const k = ev.target.dataset.k;
            try {
              if (k === 'rel') {
                if (ev.target.checked) await q(sb.from('apprentice_reveals').upsert({ apprentice_id: id, lesson_id: lid }, { onConflict: 'apprentice_id,lesson_id' }));
                else await q(sb.from('apprentice_reveals').delete().eq('apprentice_id', id).eq('lesson_id', lid));
                toast(ev.target.checked ? 'Released ✓' : 'Withdrawn ✓');
              } else {
                const row = { apprentice_id: id, lesson_id: lid, updated_at: new Date().toISOString() }; row[k] = ev.target.value || null;
                if (k === 'status' && !row.status) row.status = 'not_taught';
                await q(sb.from('apprentice_progress').upsert(row, { onConflict: 'apprentice_id,lesson_id' }));
                if (k === 'status' && row.status !== 'not_taught' && !$('[data-k=rel]', tr).checked) { await q(sb.from('apprentice_reveals').upsert({ apprentice_id: id, lesson_id: lid }, { onConflict: 'apprentice_id,lesson_id' })); $('[data-k=rel]', tr).checked = true; }
                toast('Saved ✓');
              }
            } catch (e) { toast(errMsg(e)); }
          });
          $('#admRead').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target);
            try { await q(sb.from('apprentice_reading').insert({ apprentice_id: id, title: String(fd.get('title')).trim(), body: String(fd.get('body') || ''), lesson_id: fd.get('lesson_id') || null, before_next: !!fd.get('before_next') })); toast('Assigned ✓'); route(); } catch (e) { toast(errMsg(e)); }
          });
          $$('[data-delread]').forEach((b) => twoStep(b, async () => { await q(sb.from('apprentice_reading').delete().eq('id', b.dataset.delread)); route(); }));
          $('#admComp').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const rows = $$('tr[data-c]', ev.target).map((tr) => ({ apprentice_id: id, comp_key: tr.dataset.c, level: $('[data-k=level]', tr).value, grade: $('[data-k=grade]', tr).value || null, note: $('[data-k=note]', tr).value, updated_at: new Date().toISOString() }));
            try { await q(sb.from('apprentice_competency').upsert(rows, { onConflict: 'apprentice_id,comp_key' })); toast('Competencies saved ✓'); } catch (e) { toast(errMsg(e)); }
          });
          $('#admSeals').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            try {
              for (const tr of $$('tr[data-s]', ev.target)) {
                const on = $('[data-k=on]', tr).checked, note = $('[data-k=note]', tr).value, key = tr.dataset.s;
                if (on && !sBy[key]) await q(sb.from('apprentice_seals').insert({ apprentice_id: id, seal_key: key, note }));
                else if (on) await q(sb.from('apprentice_seals').update({ note }).eq('apprentice_id', id).eq('seal_key', key));
                else if (sBy[key]) await q(sb.from('apprentice_seals').delete().eq('apprentice_id', id).eq('seal_key', key));
              }
              toast('Seals saved ✓'); route();
            } catch (e) { toast(errMsg(e)); }
          });
          if (unread) q(sb.from('letters').update({ read_at: new Date().toISOString() }).eq('apprentice_id', id).eq('from_owner', false).is('read_at', null)).catch(() => {});
          $('#admLetter').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target); const body = String(fd.get('body') || '').trim(); if (!body) return;
            try { await q(sb.from('letters').insert({ apprentice_id: id, from_owner: true, subject: String(fd.get('subject') || '').trim(), body })); toast('Sent ✓'); location.hash = '#/apprentices/manage/a/' + id + '#letters'; route(); } catch (e) { toast(errMsg(e)); }
          });
          $('#admAccess').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            try {
              for (const b of $$('[data-pot]', ev.target)) {
                const had = pSet.has(b.dataset.pot);
                if (b.checked && !had) await q(sb.from('potion_access').insert({ apprentice_id: id, spell_id: Number(b.dataset.pot) }));
                if (!b.checked && had) await q(sb.from('potion_access').delete().eq('apprentice_id', id).eq('spell_id', Number(b.dataset.pot)));
              }
              for (const b of $$('[data-lex]', ev.target)) {
                const had = xSet.has(b.dataset.lex);
                if (b.checked && !had) await q(sb.from('lexicon_access').insert({ apprentice_id: id, lexicon_id: b.dataset.lex }));
                if (!b.checked && had) await q(sb.from('lexicon_access').delete().eq('apprentice_id', id).eq('lexicon_id', b.dataset.lex));
              }
              toast('Access saved ✓'); route();
            } catch (e) { toast(errMsg(e)); }
          });
        }
      };
    }

    /* ------------------------------ bulk release ------------------------------ */
    async function release() {
      const [A, ls] = await Promise.all([apprentices(), lessons()]);
      let lid = null; try { lid = sessionStorage.getItem('admRelLesson'); } catch (e) { /* ignore */ }
      const L = ls.find((l) => l.id === lid) || ls[0];
      const [rv, pr] = L ? await Promise.all([q(sb.from('apprentice_reveals').select('apprentice_id').eq('lesson_id', L.id)), q(sb.from('apprentice_progress').select('apprentice_id,status,grade').eq('lesson_id', L.id))]) : [[], []];
      const rvSet = new Set(rv.map((r) => r.apprentice_id)); const pBy = {}; pr.forEach((p) => { pBy[p.apprentice_id] = p; });
      const active = A.filter((a) => a.appr_status === 'active');
      return {
        html: page('Release lessons', 'Release lessons', '<section class="paper"><label class="field"><span>Lesson</span><select id="relL">' + opt(ls.map((l) => [l.id, l.code + ' · ' + l.title]), L && L.id) + '</select></label>' +
          (A.length ? '<div class="table-wrap"><table class="calc adm-table" id="relT"><thead><tr><th>Apprentice</th><th>Standing</th><th>Released</th><th>Status</th><th>Grade</th></tr></thead><tbody>' +
            A.map((a) => { const p = pBy[a.id] || {}; return '<tr data-a="' + a.id + '"><td><a href="#/apprentices/manage/a/' + a.id + '">' + esc(nameOf(a)) + '</a></td><td>' + stPill(a.appr_status) + '</td><td><input type="checkbox" data-k="rel"' + (rvSet.has(a.id) ? ' checked' : '') + ' aria-label="Released"></td><td><select data-k="status">' + opt(LSTAT, p.status || 'not_taught') + '</select></td><td><select data-k="grade">' + opt(grades, p.grade, '—') + '</select></td></tr>'; }).join('') + '</tbody></table></div>' +
            '<div class="dialog-actions"><button class="btn ghost" id="relNone" type="button">Withdraw from everyone</button><button class="btn" id="relAll" type="button">Release to all ' + active.length + ' active apprentice' + (active.length === 1 ? '' : 's') + '</button></div>' : '<p class="muted">No apprentices yet.</p>') + '</section>',
        'Release one lesson to one, some or all apprentices. Lessons never open on their own.'),
        after() {
          $('#relL').addEventListener('change', (e) => { try { sessionStorage.setItem('admRelLesson', e.target.value); } catch (er) { /* ignore */ } route(); });
          const T = $('#relT'); if (!T || !L) return;
          T.addEventListener('change', async (ev) => {
            const aid = ev.target.closest('tr').dataset.a, k = ev.target.dataset.k;
            try {
              if (k === 'rel') { if (ev.target.checked) await q(sb.from('apprentice_reveals').upsert({ apprentice_id: aid, lesson_id: L.id }, { onConflict: 'apprentice_id,lesson_id' })); else await q(sb.from('apprentice_reveals').delete().eq('apprentice_id', aid).eq('lesson_id', L.id)); }
              else { const row = { apprentice_id: aid, lesson_id: L.id, updated_at: new Date().toISOString() }; row[k] = ev.target.value || null; if (k === 'status' && !row.status) row.status = 'not_taught'; await q(sb.from('apprentice_progress').upsert(row, { onConflict: 'apprentice_id,lesson_id' })); }
              toast('Saved ✓');
            } catch (e) { toast(errMsg(e)); }
          });
          $('#relAll').addEventListener('click', async () => { try { if (active.length) await q(sb.from('apprentice_reveals').upsert(active.map((a) => ({ apprentice_id: a.id, lesson_id: L.id })), { onConflict: 'apprentice_id,lesson_id' })); toast('Released ✓'); route(); } catch (e) { toast(errMsg(e)); } });
          twoStep($('#relNone'), async () => { await q(sb.from('apprentice_reveals').delete().eq('lesson_id', L.id)); toast('Withdrawn ✓'); route(); });
        }
      };
    }

    /* ------------------------------ assignments ------------------------------ */
    async function assignments() {
      const [AS, W, A, ls] = await Promise.all([q(sb.from('assignments').select('*').order('created_at', { ascending: false })), q(sb.from('assignment_work').select('assignment_id,status')), apprentices(), lessons()]);
      const act = A.filter((a) => a.appr_status === 'active');
      return {
        html: page('Assignments', 'Assignments', '<section class="paper">' + (AS.length ? '<div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Assignment</th><th>Due</th><th>Set to</th><th>Waiting</th><th>Completed</th></tr></thead><tbody>' +
          AS.map((x) => { const w = W.filter((y) => y.assignment_id === x.id); return '<tr><td><a href="#/apprentices/manage/assignments/' + x.id + '"><b>' + esc(x.title) + '</b></a></td><td>' + esc(fmtDate(x.due_on)) + '</td><td>' + w.length + '</td><td>' + w.filter((y) => ['submitted', 'under_review'].indexOf(y.status) >= 0).length + '</td><td>' + w.filter((y) => y.status === 'completed').length + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">No assignments yet.</p>') + '</section>' +
          '<form class="paper" id="asNew"><h2>＋ Set a new assignment</h2><label class="field"><span>Title</span><input name="title" required maxlength="200"></label><label class="field"><span>Brief (they see this)</span><textarea name="brief" rows="7" required></textarea></label>' +
          '<div class="adm-grid"><label class="field"><span>Linked lesson</span><select name="lesson_id">' + opt(ls.map((l) => [l.id, l.code + ' · ' + l.title]), '', '— None —') + '</select></label><label class="field"><span>Due</span><input type="date" name="due_on"></label></div>' +
          '<fieldset class="adm-who"><legend>Set to</legend>' + (act.length ? act.map((a) => '<label class="check"><input type="checkbox" name="who" value="' + a.id + '"> ' + esc(nameOf(a)) + '</label>').join('') : '<p class="muted">No active apprentices.</p>') + '</fieldset>' +
          '<p id="asMsg" class="form-msg" role="alert"></p><div class="dialog-actions"><button class="btn" type="submit">Set the assignment</button></div></form>', 'Set work to one apprentice or several. Each apprentice’s answer is private to them and you.'),
        after() {
          $('#asNew').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target); const who = fd.getAll('who');
            if (!who.length) { $('#asMsg').textContent = 'Choose at least one apprentice.'; return; }
            try {
              const x = await q(sb.from('assignments').insert({ title: String(fd.get('title')).trim(), brief: String(fd.get('brief') || ''), lesson_id: fd.get('lesson_id') || null, due_on: fd.get('due_on') || null }).select('id').single());
              await q(sb.from('assignment_work').insert(who.map((w) => ({ assignment_id: x.id, apprentice_id: w }))));
              toast('Assignment set ✓'); location.hash = '#/apprentices/manage/assignments/' + x.id;
            } catch (e) { $('#asMsg').textContent = errMsg(e); }
          });
        }
      };
    }
    async function assignment(aid) {
      const [x, W, A] = await Promise.all([q(sb.from('assignments').select('*').eq('id', aid).maybeSingle()), q(sb.from('assignment_work').select('*').eq('assignment_id', aid)), apprentices()]);
      if (!x) return { html: page('Not found', 'Not found', '<div class="paper"><p>No such assignment.</p></div>') };
      const by = {}; A.forEach((a) => { by[a.id] = a; });
      const set = new Set(W.map((w) => w.apprentice_id));
      const others = A.filter((a) => a.appr_status === 'active' && !set.has(a.id));
      return {
        html: page('<a href="#/apprentices/manage/assignments">Assignments</a> › ' + esc(x.title), esc(x.title), '<section class="paper"><h2>Answers</h2>' + (W.length ? '<div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Apprentice</th><th>Status</th><th>Grade</th><th>Revisions</th><th></th></tr></thead><tbody>' +
          W.map((w) => '<tr><td>' + esc(nameOf(by[w.apprentice_id])) + '</td><td>' + pill(label(WSTAT, w.status)) + '</td><td>' + (w.grade ? pill(w.grade, 'gold') : '—') + '</td><td>' + w.revisions + '</td><td><a class="btn small" href="#/apprentices/manage/work/' + w.id + '">Review</a></td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Not set to anyone.</p>') +
          (others.length ? '<form id="asAdd" class="adm-inline"><label class="field"><span>Also set to</span><select name="who">' + opt(others.map((a) => [a.id, nameOf(a)])) + '</select></label><button class="btn ghost" type="submit">Add</button></form>' : '') + '</section>' +
          '<form class="paper" id="asEdit"><h2>Edit the assignment</h2><label class="field"><span>Title</span><input name="title" value="' + esc(x.title) + '" required maxlength="200"></label><label class="field"><span>Brief</span><textarea name="brief" rows="7">' + esc(x.brief) + '</textarea></label><label class="field"><span>Due</span><input type="date" name="due_on" value="' + esc(x.due_on || '') + '"></label>' +
          '<div class="dialog-actions"><button class="btn danger" type="button" id="asDel">Delete assignment and all answers</button><button class="btn" type="submit">Save</button></div></form>'),
        after() {
          const add = $('#asAdd'); if (add) add.addEventListener('submit', async (ev) => { ev.preventDefault(); try { await q(sb.from('assignment_work').insert({ assignment_id: aid, apprentice_id: new FormData(ev.target).get('who') })); toast('Added ✓'); route(); } catch (e) { toast(errMsg(e)); } });
          $('#asEdit').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('assignments').update({ title: String(fd.get('title')).trim(), brief: String(fd.get('brief') || ''), due_on: fd.get('due_on') || null, updated_at: new Date().toISOString() }).eq('id', aid)); toast('Saved ✓'); route(); } catch (e) { toast(errMsg(e)); } });
          twoStep($('#asDel'), async () => { await q(sb.from('assignments').delete().eq('id', aid)); toast('Deleted'); location.hash = '#/apprentices/manage/assignments'; });
        }
      };
    }
    async function work(wid) {
      const w = await q(sb.from('assignment_work').select('*, assignments(*)').eq('id', wid).maybeSingle());
      if (!w) return { html: page('Not found', 'Not found', '<div class="paper"><p>Not found.</p></div>') };
      const a = await q(sb.from('profiles').select('id,username,display_name').eq('id', w.apprentice_id).maybeSingle());
      const x = w.assignments || {};
      return {
        html: page('<a href="#/apprentices/manage/assignments/' + x.id + '">' + esc(x.title) + '</a> › ' + esc(nameOf(a)), esc(x.title) + ' · ' + esc(nameOf(a)),
          '<section class="paper"><h2>The brief</h2>' + c.md(x.brief || '') + '</section><section class="paper"><h2>Their answer ' + pill(label(WSTAT, w.status)) + (w.revisions ? ' ' + pill('revised ' + w.revisions + '×') : '') + '</h2>' + (w.answer ? c.md(w.answer) : '<p class="muted">Nothing written yet.</p>') + (w.submitted_at ? '<p class="muted small">Submitted ' + esc(fmtDate(w.submitted_at)) + '</p>' : '') + '</section>' +
          '<form class="paper" id="wkForm"><h2>🖋 Your review</h2><div class="adm-grid"><label class="field"><span>Status</span><select name="status">' + opt(WSTAT, w.status) + '</select></label><label class="field"><span>Grade</span><select name="grade">' + opt(grades, w.grade, '—') + '</select></label></div>' +
          '<label class="field"><span>Feedback and corrections (they see this)</span><textarea name="feedback" rows="7">' + esc(w.feedback) + '</textarea></label><p class="muted small">Choose Revision Required to let them revise and resubmit.</p><div class="dialog-actions"><button class="btn" type="submit">Save review</button></div></form>'),
        after() { $('#wkForm').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('assignment_work').update({ status: fd.get('status'), grade: fd.get('grade') || null, feedback: String(fd.get('feedback') || ''), reviewed_at: new Date().toISOString() }).eq('id', wid)); toast('Saved ✓'); route(); } catch (e) { toast(errMsg(e)); } }); }
      };
    }

    /* ------------------------------ research & ledger review ------------------------------ */
    const RF = [['question', 'Research question'], ['hypothesis', 'Hypothesis'], ['materials', 'Ingredients and equipment'], ['method', 'Method'], ['observations', 'Observations'], ['results', 'Results'], ['analysis', 'Analysis'], ['conclusion', 'Conclusion'], ['further_questions', 'Further questions']];
    async function research(rid) {
      const r = await q(sb.from('research_entries').select('*').eq('id', rid).maybeSingle());
      if (!r) return { html: page('Not found', 'Not found', '<div class="paper"><p>Not found.</p></div>') };
      const a = await q(sb.from('profiles').select('id,username,display_name').eq('id', r.apprentice_id).maybeSingle());
      return {
        html: page('<a href="#/apprentices/manage/a/' + r.apprentice_id + '">' + esc(nameOf(a)) + '</a> › Research', esc(r.title || 'Untitled investigation'),
          '<section class="paper">' + RF.map((f) => '<h3>' + f[1] + '</h3>' + (r[f[0]] ? c.md(r[f[0]]) : '<p class="muted">Not recorded.</p>')).join('') + '</section>' +
          '<form class="paper" id="rvForm"><h2>🖋 Your review</h2><div class="adm-grid"><label class="field"><span>Status</span><select name="status">' + opt(RSTAT, r.status) + '</select></label><label class="field"><span>Outcome</span><select name="outcome">' + opt(ROUT, r.outcome) + '</select></label><label class="field"><span>Grade</span><select name="grade">' + opt(grades, r.grade, '—') + '</select></label></div>' +
          '<label class="check"><input type="checkbox" name="approved"' + (r.approved ? ' checked' : '') + '> Approved</label><label class="field"><span>Annotation (they see this)</span><textarea name="annotation" rows="7">' + esc(r.annotation) + '</textarea></label><div class="dialog-actions"><button class="btn" type="submit">Save review</button></div></form>', 'By ' + esc(nameOf(a)) + (r.submitted_at ? ' · submitted ' + esc(fmtDate(r.submitted_at)) : '')),
        after() { $('#rvForm').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('research_entries').update({ status: fd.get('status'), outcome: fd.get('outcome'), grade: fd.get('grade') || null, approved: !!fd.get('approved'), annotation: String(fd.get('annotation') || ''), reviewed_at: new Date().toISOString() }).eq('id', rid)); toast('Saved ✓'); route(); } catch (e) { toast(errMsg(e)); } }); }
      };
    }
    const BF = [['ingredients', 'Ingredients used'], ['preparation', 'Preparation'], ['stirring', 'Stirring'], ['heat', 'Heat'], ['reactions', 'Reactions observed'], ['appearance', 'Colour and consistency'], ['mistakes', 'Mistakes'], ['explanation', 'Their explanation']];
    async function ledger(bid) {
      const b = await q(sb.from('brew_ledger').select('*').eq('id', bid).maybeSingle());
      if (!b) return { html: page('Not found', 'Not found', '<div class="paper"><p>Not found.</p></div>') };
      const a = await q(sb.from('profiles').select('id,username,display_name').eq('id', b.apprentice_id).maybeSingle());
      return {
        html: page('<a href="#/apprentices/manage/a/' + b.apprentice_id + '">' + esc(nameOf(a)) + '</a> › Brewing Ledger', esc(b.potion || 'A brew'),
          '<section class="paper"><p>' + pill(label(BOUT, b.outcome)) + ' ' + esc(fmtDate(b.brewed_on)) + '</p>' + BF.map((f) => '<h3>' + f[1] + '</h3>' + (b[f[0]] ? c.md(b[f[0]]) : '<p class="muted">Not recorded.</p>')).join('') + '</section>' +
          '<form class="paper" id="bvForm"><h2>🖋 Your feedback</h2><div class="adm-grid"><label class="field"><span>Status</span><select name="status">' + opt(BSTAT, b.status) + '</select></label><label class="field"><span>Outcome</span><select name="outcome">' + opt(BOUT, b.outcome) + '</select></label></div>' +
          '<label class="field"><span>Feedback (they see this)</span><textarea name="feedback" rows="6">' + esc(b.feedback) + '</textarea></label><div class="dialog-actions"><button class="btn" type="submit">Save</button></div></form>', 'By ' + esc(nameOf(a))),
        after() { $('#bvForm').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('brew_ledger').update({ status: fd.get('status'), outcome: fd.get('outcome'), feedback: String(fd.get('feedback') || '') }).eq('id', bid)); toast('Saved ✓'); route(); } catch (e) { toast(errMsg(e)); } }); }
      };
    }

    /* ------------------------------ Lexicon ------------------------------ */
    async function lexiconList() {
      const L = await q(sb.from('lexicon').select('id,term,category,designation,visibility,lesson_codes').order('term'));
      return {
        html: page('Lexicon', 'The Alchemical Lexicon', '<section class="paper"><div class="adm-inline"><input id="lxF" type="search" placeholder="Filter ' + L.length + ' entries" aria-label="Filter entries"><a class="btn" href="#/apprentices/manage/lexicon/new">＋ New entry</a></div><div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Term</th><th>Category</th><th>Designation</th><th>Visibility</th><th>Lessons</th></tr></thead><tbody>' +
          L.map((x) => '<tr data-s="' + esc((x.term + ' ' + x.category).toLowerCase()) + '"><td><a href="#/apprentices/manage/lexicon/' + x.id + '">' + esc(x.term) + '</a></td><td>' + esc(x.category) + '</td><td>' + esc(x.designation) + '</td><td>' + esc(label(VIS, x.visibility).split(':')[0]) + '</td><td class="small">' + esc((x.lesson_codes || []).join(', ')) + '</td></tr>').join('') + '</tbody></table></div></section>',
        'Entries open to each apprentice as linked lessons are taught. Restricted entries open only to those you grant.'),
        after() { const f = $('#lxF'); f.addEventListener('input', () => { const v = f.value.trim().toLowerCase(); $$('tr[data-s]').forEach((t) => { t.hidden = !!v && t.dataset.s.indexOf(v) < 0; }); }); }
      };
    }
    async function lexiconEdit(xid) {
      const [x, A, acc, cats] = await Promise.all([
        xid === 'new' ? Promise.resolve({ term: '', definition: '', category: 'General', designation: 'Original', visibility: 'released', related_terms: [], lesson_codes: [], ingredients: [], potions: [], illustration_url: '' }) : q(sb.from('lexicon').select('*').eq('id', xid).maybeSingle()),
        apprentices(), xid === 'new' ? Promise.resolve([]) : q(sb.from('lexicon_access').select('apprentice_id').eq('lexicon_id', xid)),
        q(sb.from('lexicon').select('category'))
      ]);
      if (!x) return { html: page('Not found', 'Not found', '<div class="paper"><p>Not found.</p></div>') };
      const has = new Set(acc.map((y) => y.apprentice_id));
      const catList = Array.from(new Set(cats.map((y) => y.category))).sort();
      return {
        html: page('<a href="#/apprentices/manage/lexicon">Lexicon</a> › ' + esc(x.term || 'New entry'), esc(x.term || 'New entry'), '<form class="paper" id="lxForm"><div class="adm-grid"><label class="field"><span>Term</span><input name="term" value="' + esc(x.term) + '" required maxlength="120"></label>' +
          '<label class="field"><span>Category</span><input name="category" value="' + esc(x.category) + '" list="lxCats" maxlength="80"><datalist id="lxCats">' + catList.map((y) => '<option>' + esc(y) + '</option>').join('') + '</datalist></label>' +
          '<label class="field"><span>Designation</span><select name="designation">' + opt(DESIG.map((d) => [d, d]), x.designation) + '</select></label><label class="field"><span>Visibility</span><select name="visibility">' + opt(VIS, x.visibility) + '</select></label></div>' +
          '<label class="field"><span>Definition</span><textarea name="definition" rows="4" required>' + esc(x.definition) + '</textarea></label>' +
          '<div class="adm-grid"><label class="field"><span>Related terms (comma separated)</span><input name="related_terms" value="' + esc((x.related_terms || []).join(', ')) + '"></label><label class="field"><span>Lessons (codes, e.g. I.1, II.3)</span><input name="lesson_codes" value="' + esc((x.lesson_codes || []).join(', ')) + '"></label>' +
          '<label class="field"><span>Ingredients</span><input name="ingredients" value="' + esc((x.ingredients || []).join(', ')) + '"></label><label class="field"><span>Potions</span><input name="potions" value="' + esc((x.potions || []).join(', ')) + '"></label></div>' +
          '<label class="field"><span>Illustration (https link to an image, optional)</span><input name="illustration_url" value="' + esc(x.illustration_url || '') + '" pattern="https://.*"></label>' +
          '<fieldset class="adm-who"><legend>Granted to (for restricted entries)</legend>' + A.map((a) => '<label class="check"><input type="checkbox" name="grant" value="' + a.id + '"' + (has.has(a.id) ? ' checked' : '') + '> ' + esc(nameOf(a)) + '</label>').join('') + '</fieldset>' +
          '<p id="lxMsg" class="form-msg" role="alert"></p><div class="dialog-actions">' + (xid !== 'new' ? '<button class="btn danger" type="button" id="lxDel">Delete entry</button>' : '') + '<a class="btn ghost" href="#/apprentices/manage/lexicon">Back</a><button class="btn" type="submit">Save</button></div></form>'),
        after() {
          $('#lxForm').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target);
            const row = { term: String(fd.get('term')).trim(), category: String(fd.get('category') || 'General').trim() || 'General', designation: fd.get('designation'), visibility: fd.get('visibility'), definition: String(fd.get('definition') || '').trim(), related_terms: csv(fd.get('related_terms')), lesson_codes: csv(fd.get('lesson_codes')), ingredients: csv(fd.get('ingredients')), potions: csv(fd.get('potions')), illustration_url: String(fd.get('illustration_url') || '').trim(), updated_at: new Date().toISOString() };
            try {
              let id2 = xid;
              if (xid === 'new') id2 = (await q(sb.from('lexicon').insert(row).select('id').single())).id; else await q(sb.from('lexicon').update(row).eq('id', xid));
              const want = new Set(fd.getAll('grant'));
              for (const a of A) { if (want.has(a.id) && !has.has(a.id)) await q(sb.from('lexicon_access').insert({ apprentice_id: a.id, lexicon_id: id2 })); if (!want.has(a.id) && has.has(a.id)) await q(sb.from('lexicon_access').delete().eq('apprentice_id', a.id).eq('lexicon_id', id2)); }
              toast('Saved ✓'); location.hash = '#/apprentices/manage/lexicon/' + id2; if (xid !== 'new') route();
            } catch (e) { $('#lxMsg').textContent = errMsg(e); }
          });
          twoStep($('#lxDel'), async () => { await q(sb.from('lexicon').delete().eq('id', xid)); toast('Deleted'); location.hash = '#/apprentices/manage/lexicon'; });
        }
      };
    }

    /* ------------------------------ Potions ------------------------------ */
    async function potionsList() {
      const P = await q(sb.from('spells').select('id,name,category,designation,restricted').eq('kind', 'Potion').order('name'));
      return {
        html: page('Potions', 'Apothecary access', '<section class="paper"><div class="table-wrap"><table class="calc adm-table" id="potT"><thead><tr><th>Formulation</th><th>Classification</th><th>Designation</th><th>Restricted</th><th></th></tr></thead><tbody>' +
          P.map((p) => '<tr data-p="' + p.id + '"><td>' + esc(p.name) + '</td><td>' + esc(p.category || '') + '</td><td><select data-k="designation">' + opt(DESIG.map((d) => [d, d]), p.designation) + '</select></td><td><input type="checkbox" data-k="restricted"' + (p.restricted ? ' checked' : '') + ' aria-label="Restricted"></td><td><a href="#/apprentices/manage/potions/' + p.id + '">Notes &amp; grants</a></td></tr>').join('') + '</tbody></table></div></section>',
        'Apprentices see these through their own Apothecary, without your private notes. A restricted formulation is hidden from every apprentice you have not granted it to. Edit the recipes themselves in the main <a href="#/apothecary">Apothecary</a>.'),
        after() {
          $('#potT').addEventListener('change', async (ev) => {
            const id = Number(ev.target.closest('tr').dataset.p), k = ev.target.dataset.k; const row = {}; row[k] = k === 'restricted' ? ev.target.checked : ev.target.value;
            try { await q(sb.from('spells').update(row).eq('id', id)); toast('Saved ✓'); } catch (e) { toast(errMsg(e)); }
          });
        }
      };
    }
    async function potionEdit(pid) {
      const [p, A, acc] = await Promise.all([q(sb.from('spells').select('id,name,designation,restricted,research_notes,related_lessons').eq('id', pid).maybeSingle()), apprentices(), q(sb.from('potion_access').select('apprentice_id').eq('spell_id', pid))]);
      if (!p) return { html: page('Not found', 'Not found', '<div class="paper"><p>Not found.</p></div>') };
      const has = new Set(acc.map((y) => y.apprentice_id));
      return {
        html: page('<a href="#/apprentices/manage/potions">Potions</a> › ' + esc(p.name), esc(p.name), '<form class="paper" id="ptForm"><div class="adm-grid"><label class="field"><span>Designation</span><select name="designation">' + opt(DESIG.map((d) => [d, d]), p.designation) + '</select></label><label class="check"><input type="checkbox" name="restricted"' + (p.restricted ? ' checked' : '') + '> Restricted formulation</label></div>' +
          '<label class="field"><span>Research notes for apprentices (they see this; your private notes stay private)</span><textarea name="research_notes" rows="6">' + esc(p.research_notes) + '</textarea></label>' +
          '<label class="field"><span>Related lessons (codes, comma separated)</span><input name="related_lessons" value="' + esc((p.related_lessons || []).join(', ')) + '"></label>' +
          '<fieldset class="adm-who"><legend>Granted to (when restricted)</legend>' + A.map((a) => '<label class="check"><input type="checkbox" name="grant" value="' + a.id + '"' + (has.has(a.id) ? ' checked' : '') + '> ' + esc(nameOf(a)) + '</label>').join('') + '</fieldset>' +
          '<div class="dialog-actions"><a class="btn ghost" href="#/apprentices/manage/potions">Back</a><button class="btn" type="submit">Save</button></div></form>'),
        after() {
          $('#ptForm').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target);
            try {
              await q(sb.from('spells').update({ designation: fd.get('designation'), restricted: !!fd.get('restricted'), research_notes: String(fd.get('research_notes') || ''), related_lessons: csv(fd.get('related_lessons')) }).eq('id', pid));
              const want = new Set(fd.getAll('grant'));
              for (const a of A) { if (want.has(a.id) && !has.has(a.id)) await q(sb.from('potion_access').insert({ apprentice_id: a.id, spell_id: Number(pid) })); if (!want.has(a.id) && has.has(a.id)) await q(sb.from('potion_access').delete().eq('apprentice_id', a.id).eq('spell_id', Number(pid))); }
              toast('Saved ✓'); route();
            } catch (e) { toast(errMsg(e)); }
          });
        }
      };
    }

    /* ------------------------------ lesson views ------------------------------ */
    async function lessonList() {
      const ls = await q(sb.from('apprentice_lessons').select('id,code,title,preparation,student_body,revision').neq('code', 'GUIDE').order('seq'));
      return {
        html: page('Lesson views', 'What apprentices read', '<section class="paper"><div class="table-wrap"><table class="calc adm-table"><thead><tr><th>Lesson</th><th>Full lesson</th><th>Revision</th><th>Preparation</th></tr></thead><tbody>' +
          ls.map((l) => '<tr><td><a href="#/apprentices/manage/lessons/' + l.id + '"><b>' + esc(l.code) + '</b> ' + esc(l.title) + '</a></td><td>' + (l.student_body ? '✓' : '—') + '</td><td>' + (l.revision ? '✓' : '—') + '</td><td>' + (l.preparation ? '✓' : '—') + '</td></tr>').join('') + '</tbody></table></div></section>',
        'Each lesson’s apprentice-facing text, kept separate from your script, answer keys, assessment and private notes. Summary, objectives, key terms and homework are edited on the lesson’s own page.'),
        after: null
      };
    }
    async function lessonEdit(lid) {
      const l = await q(sb.from('apprentice_lessons').select('id,code,title,preparation,student_body,revision').eq('id', lid).maybeSingle());
      if (!l) return { html: page('Not found', 'Not found', '<div class="paper"><p>Not found.</p></div>') };
      return {
        html: page('<a href="#/apprentices/manage/lessons">Lesson views</a> › ' + esc(l.code), esc(l.code) + ' · ' + esc(l.title), '<form class="paper" id="lvForm">' +
          '<label class="field"><span>Preparation (shown once released, before it is taught)</span><textarea name="preparation" rows="4">' + esc(l.preparation) + '</textarea></label>' +
          '<label class="field"><span>Full Lesson (shown once taught)</span><textarea name="student_body" rows="22">' + esc(l.student_body) + '</textarea></label>' +
          '<label class="field"><span>Revision questions, without answers (shown once taught)</span><textarea name="revision" rows="10">' + esc(l.revision) + '</textarea></label>' +
          '<div class="dialog-actions"><a class="btn ghost" href="#/apprentices/' + l.id + '">Your full script</a><button class="btn" type="submit">Save</button></div></form>', 'Apprentices see only these. Your script, answer keys and private notes are never sent to them.'),
        after() { $('#lvForm').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('apprentice_lessons').update({ preparation: String(fd.get('preparation') || ''), student_body: String(fd.get('student_body') || ''), revision: String(fd.get('revision') || ''), updated_at: new Date().toISOString() }).eq('id', lid)); toast('Saved ✓'); } catch (e) { toast(errMsg(e)); } }); }
      };
    }

    if (sub === '') return overview();
    if (sub === 'new') return Promise.resolve(create());
    if (sub === 'a' && parts[1]) return profile(parts[1].split('#')[0]);
    if (sub === 'release') return release();
    if (sub === 'assignments' && parts[1]) return assignment(parts[1]);
    if (sub === 'assignments') return assignments();
    if (sub === 'work' && parts[1]) return work(parts[1]);
    if (sub === 'research' && parts[1]) return research(parts[1]);
    if (sub === 'ledger' && parts[1]) return ledger(parts[1]);
    if (sub === 'lexicon' && parts[1]) return lexiconEdit(parts[1]);
    if (sub === 'lexicon') return lexiconList();
    if (sub === 'potions' && parts[1]) return potionEdit(parts[1]);
    if (sub === 'potions') return potionsList();
    if (sub === 'lessons' && parts[1]) return lessonEdit(parts[1]);
    if (sub === 'lessons') return lessonList();
    return overview();
  }

  window.ApothecaryAdmin = { view };
})();
