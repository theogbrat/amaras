/* =====================================================================
   THE MASTER'S OFFICE — The Bellamy Apothecary: Administration & Research
   Owner-only, inside the Command Centre (#/apprentices/...).
   Every read and write here is checked by the database: apprentices and
   other logins are refused by row-level security, whatever this page shows.
===================================================================== */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const BASE = '#/apprentices/manage';

  /* ------------------------------ vocabulary ------------------------------ */
  const UNITS = ['', 'The Foundations of Potioneering', 'Magical Ingredient Theory', 'Chromatic Alchemy', 'The Mechanics of Brewing', 'Potion Analysis and Troubleshooting', 'Applied Potion Studies', 'Advanced Experimental Alchemy', 'The Final Examination'];
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const GRADES = [['O', 'Outstanding'], ['E', 'Exceeds Expectations'], ['A', 'Acceptable'], ['P', 'Poor'], ['D', 'Dreadful'], ['T', 'Troll']];
  const LESSON_STATUS = [['planned', 'Planned'], ['draft', 'Draft'], ['ready', 'Ready'], ['released', 'Released'], ['archived', 'Archived']];
  const REL = [['locked', 'Locked'], ['available', 'Released'], ['taught', 'Taught'], ['completed', 'Completed']];
  const TEACH = [['locked', 'Locked · not released'], ['released', 'Released · not yet taught'], ['taught', 'Taught'], ['completed', 'Completed']];
  const ASTAT = [['not_assessed', 'Not Assessed'], ['awaiting_submission', 'Awaiting Submission'], ['awaiting_review', 'Awaiting Review'], ['revision_required', 'Revision Required'], ['assessed', 'Assessed']];
  const COMPS = [['theory', 'Theoretical Understanding'], ['ingredients', 'Ingredient Knowledge'], ['observation', 'Observation'], ['practical', 'Practical Technique'], ['reasoning', 'Reasoning & Analysis'], ['safety', 'Safety & Professional Conduct']];
  const STANDING = [['active', 'Active'], ['suspended', 'Suspended'], ['archived', 'Archived']];
  const WSTAT = [['not_started', 'Not Started'], ['in_progress', 'In Progress'], ['submitted', 'Submitted'], ['under_review', 'Under Review'], ['revision_required', 'Revision Required'], ['completed', 'Completed']];
  const NSTAT = [['draft', 'Draft'], ['handed_in', 'Handed in'], ['under_review', 'Under Review'], ['revision_required', 'Revision Required'], ['marked', 'Marked']];
  const RSTAT = [['draft', 'Draft (returned to them)'], ['submitted', 'Submitted'], ['under_review', 'Under Review'], ['revision_required', 'Revision Required'], ['reviewed', 'Reviewed']];
  const ROUT = [['pending', 'Pending'], ['supported', 'Hypothesis supported'], ['not_supported', 'Hypothesis not supported'], ['inconclusive', 'Inconclusive']];
  const BSTAT = [['draft', 'Draft (returned to them)'], ['submitted', 'Submitted'], ['reviewed', 'Reviewed']];
  const BOUT = [['unknown', 'Not yet known'], ['success', 'Successful'], ['partial', 'Partly successful'], ['failed', 'Failed']];
  const LEVELS = [['not_assessed', 'Not yet assessed'], ['emerging', 'Emerging'], ['developing', 'Developing'], ['secure', 'Secure'], ['accomplished', 'Accomplished']];
  const CLASSES = ['Draught', 'Elixir', 'Antidote', 'Poison', 'Philtre', 'Salve', 'Tonic', 'Other'];
  const CLASS_NOTE = { Draught: 'A liquid preparation meant to be swallowed. Describes how it is taken, not what it does.', Elixir: 'By tradition, a preparation of extraordinary property. Treat the word as the brewer’s claim.', Antidote: 'Works against a particular poison or harm already present.', Poison: 'Meant to harm, or harms in ordinary use. Kept apart.', Philtre: 'Acts on feeling: affection, attraction, desire. Kept beside the poisons.', Salve: 'For outward use: laid on skin or a wound, never swallowed.', Tonic: 'Has no enemy; supports or restores the one who takes it.', Other: 'Fits none of the seven, is not meant for people, or is not yet identified.' };
  const DESIG = ['Canon', 'Theory', 'Original'];
  const HISTO = [['Confirmed', 'Confirmed by 1890'], ['Lore-compatible', 'Plausible in 1890 (lore-compatible)'], ['Uncertain', 'Uncertain'], ['Post-1890', 'Known after 1890'], ['Optional', 'Later lore · optional'], ['', 'Not yet determined']];
  const EVID = [['', 'Not yet assessed'], ['canon', 'Established canon'], ['historical', 'Historical evidence'], ['mixed', 'Canon with RP additions'], ['theory', 'Theoretical interpretation'], ['original', 'Original RP research'], ['unverified', 'Unverified observation']];
  const EPARTS = [['existence', 'The potion itself'], ['ingredients', 'Ingredients'], ['method', 'Brewing method'], ['explanation', 'Alchemical explanation'], ['history', 'Historical record']];
  const PUB = [['draft', 'Draft'], ['under_research', 'Under Research'], ['ready', 'Ready for Review'], ['published', 'Published'], ['archived', 'Archived']];
  const VISI = [['public', 'Public (every login that may read the Apothecary)'], ['apprentices', 'All apprentices'], ['selected', 'Selected apprentices'], ['owner', 'Owner only']];
  const RES = [['established', 'Established'], ['theoretical', 'Theoretical'], ['under_research', 'Under research'], ['experimental', 'Experimental']];
  const LEXVIS = [['released', 'Opens when a linked lesson is taught'], ['all', 'All apprentices'], ['restricted', 'Selected apprentices only'], ['hidden', 'Owner only']];
  const LEXSTAT = [['draft', 'Draft'], ['published', 'Published'], ['archived', 'Archived']];
  const PSTAT = [['proposed', 'Proposed'], ['researching', 'Researching'], ['experimenting', 'Experimenting'], ['inconclusive', 'Inconclusive'], ['successful', 'Successful'], ['failed', 'Failed'], ['archived', 'Archived'], ['published', 'Published']];
  const VSTAT = [['draft', 'Draft'], ['testing', 'Testing'], ['approved', 'Approved'], ['superseded', 'Superseded'], ['rejected', 'Rejected']];
  const XOUT = [['not_recorded', 'Not yet recorded'], ['successful', 'Successful'], ['partial', 'Partly successful'], ['failed', 'Failed'], ['inconclusive', 'Inconclusive']];

  /* ------------------------------ navigation ------------------------------ */
  const NAV = [
    ['Overview', [['dashboard', 'Dashboard', '☉'], ['reviews', 'Pending Reviews', '✎'], ['activity', 'Recent Activity', '⧗'], ['activity?who=*', 'Apprentice activity', '☽']]],
    ['Apprenticeship', [['apprentices', 'My Apprentices', '☽'], ['curriculum', 'Curriculum & Lessons', '☿'], ['release', 'Release Manager', '⚷'], ['assessments', 'Assignments & Assessments', '♄'], ['progress', 'Academic Progress', '♂'], ['letters', 'Correspondence', '✉']]],
    ['The Apothecary', [['potions', 'Potion table', '⚗'], ['potion/new', 'Create Potion', '+'], ['history', 'Historical Review Desk', '◷'], ['ingredients', 'Ingredient Knowledge', '❦'], ['lexicon', 'Classifications & Lexicon', '♃'], ['publication', 'Publication & Access', '⚑']]],
    ['The Research Laboratory', [['lab', 'Research Projects', '⚛'], ['rnotes', 'Research Notebook', '✎'], ['formulas', 'Experimental Formulations', '♀'], ['experiments', 'Brewing Observations', '◉'], ['archive', 'Research Archive', '❖']]],
    ['Administration', [['accounts', 'Apprentice Accounts', '⚿'], ['access', 'Access & Permissions', '⛨'], ['settings', 'Settings', '⚙'], ['audit', 'Audit History', '☰']]]
  ];
  const NAV_KEY = { a: 'apprentices', assess: 'apprentices', new: 'apprentices', lesson: 'curriculum', assignment: 'assessments', work: 'reviews', homework: 'reviews', research: 'reviews', ledger: 'reviews', potion: 'potions', ingredient: 'ingredients', term: 'lexicon', project: 'lab', formula: 'formulas', experiment: 'experiments', compare: 'formulas', rnote: 'rnotes' };
  const EMBLEM = '<svg class="mo-emblem" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width=".5" stroke-dasharray="1.5 2.5"/><path d="M27 14h10M29 14v10l-9 16a5 5 0 0 0 4.4 7.6h15.2A5 5 0 0 0 44 40l-9-16V14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M23.5 37h17l3 5.5a3 3 0 0 1-2.6 4.5H23a3 3 0 0 1-2.6-4.5z" fill="currentColor" opacity=".35"/></svg>';
  const navHtml = (key, badges) => NAV.map((g) => '<details class="mo-navg"' + (g[1].some((i) => i[0] === key) || (key === 'dashboard' && g[0] === 'Overview') ? ' open' : '') + '><summary>' + g[0] + '</summary><ul>' + g[1].map((i) => '<li><a href="' + BASE + '/' + i[0] + '"' + (i[0] === key ? ' class="on" aria-current="page"' : '') + '><span aria-hidden="true">' + i[2] + '︎</span>' + i[1].replace('&', '&amp;') + (badges && badges[i[0]] ? '<b>' + badges[i[0]] + '</b>' : '') + '</a></li>').join('') + '</ul></details>').join('');
  const sideHtml = (key, badges) => '<aside class="mo-side"><a class="mo-back" href="#/home">← Command Centre</a><a class="mo-brand" href="' + BASE + '/dashboard">' + EMBLEM + '<span><strong>The Master’s Office</strong><small>The Bellamy Apothecary — Administration &amp; Research</small></span></a>' +
    '<select class="mo-jump" aria-label="Go to">' + NAV.map((g) => '<optgroup label="' + g[0] + '">' + g[1].map((i) => '<option value="' + i[0] + '"' + (i[0] === key ? ' selected' : '') + '>' + i[1].replace('&', '&amp;') + '</option>').join('') + '</optgroup>').join('') + '</select>' +
    '<nav class="mo-nav" aria-label="The Master’s Office">' + navHtml(key, badges) + '</nav></aside>';
  const wireJump = () => { const j = $('.mo-jump'); if (j) j.addEventListener('change', () => { location.hash = BASE + '/' + j.value; }); };

  /* ------------------------------ unsaved-change guard ------------------------------ */
  let dirty = false, autosaveTimer = null, badgeCache = null;
  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  document.addEventListener('click', (e) => {
    if (!dirty) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('data-nodirty')) return;
    if (!window.confirm('You have unsaved changes. Leave this page without saving them?')) { e.preventDefault(); e.stopPropagation(); }
    else dirty = false;
  }, true);

  async function view(parts, c) {
    dirty = false; clearTimeout(autosaveTimer);
    const { sb, q, esc, toast, errMsg, route } = c;
    const md = (t) => c.md(t || '');
    const fmtD = (d) => d ? c.fmtDate(d) : '—';
    const fmtDT = (d) => { if (!d) return '—'; const x = new Date(d); return isNaN(x) ? '—' : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + x.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
    const opt = (list, v, blank) => (blank != null ? '<option value="">' + esc(blank) + '</option>' : '') + list.map((o) => '<option value="' + esc(o[0]) + '"' + (String(v == null ? '' : v) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
    const label = (list, v) => (list.find((o) => o[0] === v) || [v, v || '—'])[1];
    const pill = (t, cls) => '<span class="mo-pill' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>';
    const gpill = (g) => g ? '<span class="mo-pill gold" title="' + esc(label(GRADES, g)) + '">' + esc(g) + '</span>' : '';
    const nameOf = (a) => a ? (a.display_name || a.username) : '—';
    const csv = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
    const today = () => new Date().toISOString().slice(0, 10);
    const go = (h) => { dirty = false; location.hash = h; };
    const audit = (action, target_type, target_id, apprentice_id, details) => q(sb.from('audit_log').insert({ action, target_type, target_id: String(target_id || ''), apprentice_id: apprentice_id || null, details: details || {} })).catch(() => {});
    const sub = (parts[0] || 'dashboard').split('?')[0];
    const navKey = sub === 'potion' && (parts[1] || '').split('?')[0] === 'new' ? 'potion/new' : (NAV_KEY[sub] || sub);
    const selKey = (id) => { try { localStorage.setItem(c.AP_SEL_KEY, id); } catch (e) { /* ignore */ } };
    const wireSel = () => $$('[data-sel]').forEach((x) => x.addEventListener('click', () => selKey(x.dataset.sel)));

    /* ---------- badges for the office navigation (cached briefly) ---------- */
    async function badges() {
      if (badgeCache && Date.now() - badgeCache.t < 20000) return badgeCache.v;
      try {
        const [hw, work, res, led, lets] = await Promise.all([
          q(sb.from('apprentice_notebook').select('id').eq('kind', 'homework').in('status', ['handed_in', 'under_review'])),
          q(sb.from('assignment_work').select('id').in('status', ['submitted', 'under_review'])),
          q(sb.from('research_entries').select('id').in('status', ['submitted', 'under_review'])),
          q(sb.from('brew_ledger').select('id').eq('status', 'submitted')),
          q(sb.from('letters').select('id').eq('from_owner', false).is('read_at', null))
        ]);
        badgeCache = { t: Date.now(), v: { reviews: hw.length + work.length + res.length + led.length, letters: lets.length } };
      } catch (e) { badgeCache = { t: Date.now(), v: {} }; }
      return badgeCache.v;
    }
    const B = await badges();

    /* ---------- layout ---------- */
    function shell(o) {
      const crumbs = '<nav class="mo-crumbs" aria-label="Breadcrumb"><a href="#/home">Command Centre</a> › <a href="' + BASE + '/dashboard">The Master’s Office</a>' + (o.crumbs || []).map((x) => ' › ' + (x[1] ? '<a href="' + x[1] + '">' + esc(x[0]) + '</a>' : '<span>' + esc(x[0]) + '</span>')).join('') + '</nav>';
      return '<div class="mo' + (['lab', 'formulas', 'experiments', 'archive', 'rnotes'].indexOf(navKey) >= 0 ? ' mo-lab' : '') + '">' + sideHtml(navKey, B) + '<section class="mo-main">' + crumbs + '<header class="mo-head"><div><h1>' + o.title + '</h1>' + (o.sub ? '<p>' + o.sub + '</p>' : '') + '</div>' + (o.actions ? '<div class="mo-actions">' + o.actions + '</div>' : '') + '</header>' + o.body + '</section></div>';
    }
    const page = (o, after) => ({ html: shell(o), after() { wireJump(); if (after) after(); } });
    const panel = (title, inner, cls) => '<section class="mo-panel' + (cls ? ' ' + cls : '') + '">' + (title ? '<h2>' + title + '</h2>' : '') + inner + '</section>';
    const notFound = (what) => page({ title: 'Not found', body: panel('', '<p>' + esc(what || 'That record') + ' could not be found.</p>') });
    const empty = (t) => '<p class="mo-empty">' + esc(t) + '</p>';
    const tag = (o) => (o.priv ? ' <i class="mo-lock" title="Owner only">owner only</i>' : '') + (o.appr ? ' <i class="mo-appr" title="Apprentices see this">apprentice-facing</i>' : '');
    const fieldT = (lab, name, val, o) => { o = o || {}; return '<label class="mo-f' + (o.wide ? ' wide' : '') + '"><span>' + lab + tag(o) + '</span><textarea name="' + name + '" rows="' + (o.rows || 4) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(val == null ? '' : val) + '</textarea>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>'; };
    const fieldI = (lab, name, val, o) => { o = o || {}; return '<label class="mo-f' + (o.wide ? ' wide' : '') + '"><span>' + lab + tag(o) + '</span><input name="' + name + '" type="' + (o.type || 'text') + '" value="' + esc(val == null ? '' : val) + '"' + (o.req ? ' required' : '') + (o.list ? ' list="' + o.list + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + '>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>'; };
    const fieldS = (lab, name, list, val, o) => { o = o || {}; return '<label class="mo-f' + (o.wide ? ' wide' : '') + '"><span>' + lab + '</span><select name="' + name + '">' + opt(list, val, o.blank) + '</select>' + (o.hint ? '<small>' + o.hint + '</small>' : '') + '</label>'; };
    const twoStep = (btn, fn) => btn && btn.addEventListener('click', async () => { if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.dataset.orig = btn.textContent; btn.textContent = 'Click again to confirm'; setTimeout(() => { if (btn.dataset.sure === '1') { btn.dataset.sure = ''; btn.textContent = btn.dataset.orig; } }, 4000); return; } btn.disabled = true; try { await fn(); } catch (e) { toast(errMsg(e)); btn.disabled = false; } });
    const savedNote = (t) => { const s = $('.mo-saved'); if (s) s.textContent = t; };
    const markDirty = (form, onIdle) => { form.addEventListener('input', () => { dirty = true; savedNote('Unsaved changes'); if (onIdle) { clearTimeout(autosaveTimer); autosaveTimer = setTimeout(onIdle, 2500); } }); };
    const hhmm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    /* ---------- shared loaders ---------- */
    const apprentices = () => q(sb.from('profiles').select('*').contains('pages', ['apprentice_view']).eq('is_owner', false).order('created_at'));
    const lessonList = () => q(sb.from('apprentice_lessons').select('id,seq,code,unit,title,lesson_status,difficulty,rp_duration,homework').neq('code', 'GUIDE').order('seq'));
    const potionList = () => q(sb.from('spells').select('id,name,category,secondary_classes,designation,effect,difficulty,research_status,pub_status,visibility,updated_at,ingredients,ingredient_lines,alt_names,tier,hist_reviewed').eq('kind', 'Potion').order('name'));
    function relOf(revealed, p, hwStatus) {
      if (!revealed) return 'locked';
      const st = p ? p.status : 'not_taught';
      if (st === 'confirmed') return 'completed';
      if (st === 'taught') return (hwStatus === 'handed_in' || hwStatus === 'under_review') ? 'awaiting' : 'taught';
      return 'available';
    }
    const REL_LABEL = { locked: ['Locked', ''], available: ['Released', 'plum'], taught: ['Taught', 'ok'], awaiting: ['Awaiting Assessment', 'warn'], completed: ['Completed', 'gold'] };
    const relPill = (r) => pill(REL_LABEL[r][0], REL_LABEL[r][1]);

    /* =================================================================
       OVERVIEW
    ================================================================= */
    async function dashboard() {
      const [A, L, rv, pr, hw, work, res, led, lets, pots, projects, versions, acts] = await Promise.all([
        apprentices(), lessonList(),
        q(sb.from('apprentice_reveals').select('apprentice_id,lesson_id,created_at')),
        q(sb.from('apprentice_progress').select('apprentice_id,lesson_id,status,updated_at')),
        q(sb.from('apprentice_notebook').select('id,apprentice_id,lesson_id,status,handed_in_at').eq('kind', 'homework').in('status', ['handed_in', 'under_review'])),
        q(sb.from('assignment_work').select('id,apprentice_id,status,submitted_at,assignments(title,due_on)').in('status', ['submitted', 'under_review'])),
        q(sb.from('research_entries').select('id,apprentice_id,title,status,submitted_at').in('status', ['submitted', 'under_review'])),
        q(sb.from('brew_ledger').select('id,apprentice_id,potion,status,updated_at').eq('status', 'submitted')),
        q(sb.from('letters').select('id,apprentice_id,subject,created_at').eq('from_owner', false).is('read_at', null)),
        potionList(),
        q(sb.from('research_projects').select('id,title,status,updated_at')),
        q(sb.from('formula_versions').select('id,potion_name,version,status,updated_at')),
        activity(8)
      ]);
      const by = {}; A.forEach((a) => { by[a.id] = a; });
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; });
      const active = A.filter((a) => a.appr_status === 'active');
      const prKey = {}; pr.forEach((p) => { prKey[p.apprentice_id + p.lesson_id] = p; });
      const awaitingDelivery = rv.filter((r) => { const p = prKey[r.apprentice_id + r.lesson_id]; return (!p || p.status === 'not_taught') && by[r.apprentice_id] && by[r.apprentice_id].appr_status === 'active'; });
      const activeExp = projects.filter((p) => p.status === 'researching' || p.status === 'experimenting');
      const draftForms = versions.filter((v) => v.status === 'draft' || v.status === 'testing');
      const unpub = pots.filter((p) => p.pub_status !== 'published' && p.pub_status !== 'archived');
      const ready = [];
      active.forEach((a) => {
        const mine = rv.filter((r) => r.apprentice_id === a.id).map((r) => lBy[r.lesson_id]).filter(Boolean).sort((x, y) => x.seq - y.seq);
        const last = mine[mine.length - 1];
        const next = L.find((l) => (!last || l.seq > last.seq) && l.lesson_status !== 'archived');
        const lastTaught = !last || (prKey[a.id + last.id] && prKey[a.id + last.id].status !== 'not_taught');
        if (next && (next.lesson_status === 'ready' || next.lesson_status === 'released') && lastTaught) ready.push([a, next]);
      });
      const att = [].concat(
        hw.map((x) => ['Homework handed in', nameOf(by[x.apprentice_id]), lBy[x.lesson_id] ? lBy[x.lesson_id].code + ' · ' + lBy[x.lesson_id].title : 'Homework', x.handed_in_at, BASE + '/homework/' + x.id]),
        work.map((x) => ['Assignment submitted', nameOf(by[x.apprentice_id]), (x.assignments && x.assignments.title) || 'Assignment', x.submitted_at, BASE + '/work/' + x.id]),
        res.map((x) => ['Research report to review', nameOf(by[x.apprentice_id]), x.title || 'Untitled', x.submitted_at, BASE + '/research/' + x.id]),
        led.map((x) => ['Brewing entry to assess', nameOf(by[x.apprentice_id]), x.potion || 'A brew', x.updated_at, BASE + '/ledger/' + x.id]),
        lets.map((x) => ['Letter received', nameOf(by[x.apprentice_id]), x.subject || 'A letter', x.created_at, BASE + '/letters/' + x.apprentice_id]),
        ready.map((x) => ['Lesson ready for release', nameOf(x[0]), x[1].code + ' · ' + x[1].title, null, BASE + '/release?lesson=' + x[1].id + '&to=' + x[0].id]),
        pots.filter((p) => p.pub_status === 'ready').map((p) => ['Entry ready for review and publication', '—', p.name, p.updated_at, BASE + '/potion/' + p.id]));
      const stat = (n, lab, href) => '<a class="mo-stat" href="' + href + '"><b>' + n + '</b><span>' + lab + '</span></a>';
      const quick = [['new', 'Add Apprentice'], ['lesson/new', 'Create Lesson'], ['release', 'Release Lesson'], ['reviews', 'Review Submissions'], ['potion/new', 'Add Potion'], ['experiment/new', 'Record Experiment'], ['project/new', 'Create Research Entry'], ['letters', 'Open Correspondence']];
      return page({
        title: 'The Master’s Office', sub: 'Administration, Research &amp; Apprenticeship Oversight',
        body: '<div class="mo-stats">' + stat(active.length, 'Active apprentices', BASE + '/apprentices') + stat(A.length, 'Total apprentices', BASE + '/apprentices') + stat(awaitingDelivery.length, 'Lessons awaiting delivery', BASE + '/progress') +
          stat(hw.length + work.length, 'Work awaiting assessment', BASE + '/reviews') + stat(res.length, 'Research awaiting review', BASE + '/reviews?type=research') + stat(lets.length, 'Unread letters', BASE + '/letters') +
          stat(activeExp.length, 'Active investigations', BASE + '/lab') + stat(draftForms.length, 'Draft formulations', BASE + '/formulas') + stat(unpub.length, 'Unpublished entries', BASE + '/publication') + '</div>' +
          '<div class="mo-grid2"><div>' + panel('Requires your attention', att.length ? '<ul class="mo-att">' + att.map((x) => '<li><a href="' + x[4] + '"><span class="k">' + esc(x[0]) + '</span><span class="t">' + esc(x[2]) + '</span><span class="m">' + esc(x[1]) + (x[3] ? ' · ' + esc(fmtDT(x[3])) : '') + '</span></a></li>').join('') + '</ul>' : empty('Nothing needs you just now.')) + '</div><div>' +
          panel('Quick actions', '<div class="mo-quick">' + quick.map((x) => '<a class="btn ghost small" href="' + BASE + '/' + x[0] + '">' + esc(x[1]) + '</a>').join('') + '</div>') +
          panel('Recent activity', actList(acts) + '<p><a href="' + BASE + '/activity">All activity →</a></p>') + '</div></div>'
      });
    }

    async function activity(limit) {
      const lim = limit || 60;
      const [A, au, sh, lets, pots, projs, vers, exps, res, led, gh, nb, seen] = await Promise.all([
        apprentices(),
        q(sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(lim)),
        q(sb.from('submission_history').select('apprentice_id,kind,event,ref_id,created_at').order('created_at', { ascending: false }).limit(lim)),
        q(sb.from('letters').select('apprentice_id,from_owner,subject,created_at').order('created_at', { ascending: false }).limit(lim)),
        q(sb.from('spells').select('id,name,updated_at').eq('kind', 'Potion').order('updated_at', { ascending: false }).limit(lim)),
        q(sb.from('research_projects').select('id,title,updated_at').order('updated_at', { ascending: false }).limit(lim)),
        q(sb.from('formula_versions').select('id,potion_name,version,updated_at').order('updated_at', { ascending: false }).limit(lim)),
        q(sb.from('lab_experiments').select('id,title,updated_at').order('updated_at', { ascending: false }).limit(lim)),
        q(sb.from('research_entries').select('id,apprentice_id,title,status,updated_at').neq('status', 'draft').order('updated_at', { ascending: false }).limit(lim)),
        q(sb.from('brew_ledger').select('id,apprentice_id,potion,status,updated_at').neq('status', 'draft').order('updated_at', { ascending: false }).limit(lim)),
        q(sb.from('grade_history').select('*').order('created_at', { ascending: false }).limit(lim)),
        q(sb.from('apprentice_notebook').select('id,apprentice_id,kind,title,lesson_id,updated_at').eq('kind', 'note').order('updated_at', { ascending: false }).limit(lim)).catch(() => []),
        q(sb.from('profiles').select('id,portal_seen_at').not('portal_seen_at', 'is', null)).catch(() => [])
      ]);
      const by = {}; A.forEach((a) => { by[a.id] = a; });
      // potions whose last edit was the bulk set-up of this system are not "activity"
      const setup = pots.length > 5 && pots.slice(0, 6).every((p) => String(p.updated_at).slice(0, 16) === String(pots[0].updated_at).slice(0, 16));
      const rows = [].concat(
        au.map((x) => [x.created_at, 'Administration', auditText(x, by), x.apprentice_id ? BASE + '/a/' + x.apprentice_id + '/account' : x.target_type === 'potion' ? BASE + '/potion/' + x.target_id : '']),
        sh.map((x) => [x.created_at, x.kind === 'assignment' ? 'Assignment' : 'Homework', nameOf(by[x.apprentice_id]) + (x.event === 'submitted' ? ' submitted work' : ' — work reviewed'), BASE + '/' + (x.kind === 'assignment' ? 'work/' : 'homework/') + x.ref_id, x.event === 'submitted' ? x.apprentice_id : null]),
        lets.map((x) => [x.created_at, 'Correspondence', (x.from_owner ? 'You wrote to ' : 'Letter from ') + nameOf(by[x.apprentice_id]) + (x.subject ? ': ' + x.subject : ''), BASE + '/letters/' + x.apprentice_id, x.from_owner ? null : x.apprentice_id]),
        nb.filter((x) => by[x.apprentice_id]).map((x) => [x.updated_at, 'Notebook', nameOf(by[x.apprentice_id]) + ' wrote in their notebook: ' + (x.title || 'Untitled note'), '#/apprentices/notebook/' + x.id, x.apprentice_id]),
        seen.filter((x) => by[x.id]).map((x) => [x.portal_seen_at, 'Portal', nameOf(by[x.id]) + ' last opened their Study', BASE + '/a/' + x.id, x.id]),
        (setup ? [] : pots).map((p) => [p.updated_at, 'Apothecary', 'Entry updated: ' + p.name, BASE + '/potion/' + p.id]),
        projs.map((p) => [p.updated_at, 'Research', 'Project updated: ' + (p.title || 'Untitled'), BASE + '/project/' + p.id]),
        vers.map((p) => [p.updated_at, 'Formulation', p.potion_name + ' ' + p.version + ' updated', BASE + '/formula/' + p.id]),
        exps.map((p) => [p.updated_at, 'Experiment', 'Experiment recorded: ' + (p.title || 'Untitled'), BASE + '/experiment/' + p.id]),
        res.map((p) => [p.updated_at, 'Apprentice research', nameOf(by[p.apprentice_id]) + ': ' + (p.title || 'Untitled') + ' (' + label(RSTAT, p.status) + ')', BASE + '/research/' + p.id, p.apprentice_id]),
        led.map((p) => [p.updated_at, 'Brewing Ledger', nameOf(by[p.apprentice_id]) + ': ' + (p.potion || 'A brew') + ' (' + label(BSTAT, p.status) + ')', BASE + '/ledger/' + p.id, p.apprentice_id]),
        gh.map((g) => [g.created_at, 'Grade', nameOf(by[g.apprentice_id]) + ' — ' + (g.label || g.kind) + ': ' + (g.previous_grade ? g.previous_grade + ' → ' : '') + (g.grade || 'cleared'), BASE + '/a/' + g.apprentice_id + '/record']))
        .filter((r) => r[0]).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, lim);
      return rows;
    }
    function auditText(x, by) {
      const d = x.details || {}; const who = by[x.apprentice_id] ? nameOf(by[x.apprentice_id]) : '';
      if (x.action === 'account.changed') return who + ': ' + Object.keys(d).map((k) => k.replace('_', ' ') + ' ' + (d[k][0] || '—') + ' → ' + (d[k][1] || '—')).join('; ');
      if (x.action === 'potion.publication') return (d.name || 'Potion') + ': ' + (d.status ? label(PUB, d.status[0]) + ' → ' + label(PUB, d.status[1]) : '') + (d.visibility && d.visibility[0] !== d.visibility[1] ? '; visibility ' + d.visibility[0] + ' → ' + d.visibility[1] : '');
      if (x.action === 'lesson.released') return 'Released ' + (d.code || 'a lesson') + ' to ' + (d.names || who);
      if (x.action === 'lesson.withdrawn') return 'Withdrew ' + (d.code || 'a lesson') + ' from ' + (d.names || who);
      if (x.action === 'password.reset') return 'Password reset for ' + who;
      if (x.action === 'account.created') return 'Created apprentice ' + (d.name || who);
      if (x.action === 'access.changed') return 'Restricted-material access changed for ' + who;
      if (x.action === 'formula.promoted') return 'Copied ' + (d.from || 'a formulation') + ' into a private draft Apothecary entry';
      return x.action.replace('.', ' ') + (who ? ' — ' + who : '');
    }
    const actList = (rows) => rows.length ? '<ul class="mo-act">' + rows.map((r) => '<li' + (r[4] ? ' data-a="' + r[4] + '"' : '') + '><time>' + esc(fmtDT(r[0])) + '</time>' + pill(r[1]) + (r[3] ? '<a href="' + r[3] + '">' + esc(r[2]) + '</a>' : '<span>' + esc(r[2]) + '</span>') + '</li>').join('') + '</ul>' : empty('No activity recorded yet.');
    async function activityPage() {
      const [rows, A] = await Promise.all([activity(100), apprentices()]);
      const types = Array.from(new Set(rows.map((r) => r[1])));
      const who0 = new URLSearchParams(location.hash.split('?')[1] || '').get('who') || '';
      return page({ title: 'Recent Activity', sub: 'Drawn from actual records only. Choose “Apprentices only” to see what they have been doing.', crumbs: [['Recent Activity']], body: panel('', '<div class="mo-tools"><select id="actW" aria-label="Whose activity"><option value="">Everything</option><option value="*"' + (who0 === '*' ? ' selected' : '') + '>Apprentices only</option>' + A.map((a) => '<option value="' + a.id + '"' + (who0 === a.id ? ' selected' : '') + '>' + esc(nameOf(a)) + ' only</option>').join('') + '</select><select id="actT" aria-label="Type"><option value="">All types</option>' + types.map((t) => '<option>' + esc(t) + '</option>').join('') + '</select></div>' + actList(rows) + '<p class="mo-small" id="actNone" hidden>Nothing matches.</p>') },
        () => { const f = () => { const v = $('#actT').value, w = $('#actW').value; let n = 0; $$('.mo-act li').forEach((li) => { const a = li.dataset.a || ''; li.hidden = !!((v && $('.mo-pill', li).textContent !== v) || (w === '*' && !a) || (w && w !== '*' && a !== w)); if (!li.hidden) n++; }); $('#actNone').hidden = n > 0; }; $('#actT').addEventListener('change', f); $('#actW').addEventListener('change', f); f(); });
    }

    async function reviews() {
      const prm = new URLSearchParams(location.hash.split('?')[1] || '');
      const [A, L, hw, work, res, led] = await Promise.all([
        apprentices(), lessonList(),
        q(sb.from('apprentice_notebook').select('id,apprentice_id,lesson_id,status,handed_in_at,updated_at').eq('kind', 'homework').in('status', ['handed_in', 'under_review'])),
        q(sb.from('assignment_work').select('id,apprentice_id,status,submitted_at,revisions,assignments(title,due_on,lesson_id)').in('status', ['submitted', 'under_review'])),
        q(sb.from('research_entries').select('id,apprentice_id,title,status,submitted_at,lesson_id').in('status', ['submitted', 'under_review'])),
        q(sb.from('brew_ledger').select('id,apprentice_id,potion,status,brewed_on,updated_at').eq('status', 'submitted'))
      ]);
      const by = {}; A.forEach((a) => { by[a.id] = a; });
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; });
      const late = (d) => d && d < today();
      const rows = [].concat(
        hw.map((x) => ['homework', 'Homework', by[x.apprentice_id], lBy[x.lesson_id] ? 'Homework for ' + lBy[x.lesson_id].code : 'Homework', lBy[x.lesson_id], x.handed_in_at, x.status, '', BASE + '/homework/' + x.id]),
        work.map((x) => ['assignment', 'Assignment', by[x.apprentice_id], (x.assignments && x.assignments.title) || 'Assignment', x.assignments && lBy[x.assignments.lesson_id], x.submitted_at, x.status, [x.assignments && late(x.assignments.due_on) ? 'Late' : '', x.revisions ? 'Resubmission' : ''].filter(Boolean).join(', '), BASE + '/work/' + x.id]),
        res.map((x) => ['research', 'Research report', by[x.apprentice_id], x.title || 'Untitled', lBy[x.lesson_id], x.submitted_at, x.status, '', BASE + '/research/' + x.id]),
        led.map((x) => ['ledger', 'Brewing Ledger', by[x.apprentice_id], x.potion || 'A brew', null, x.updated_at, x.status, '', BASE + '/ledger/' + x.id]))
        .sort((x, y) => (String(x[5] || '') < String(y[5] || '') ? -1 : 1));
      const t = prm.get('type') || '';
      return page({
        title: 'Pending Reviews', sub: 'Every apprentice’s submitted work, oldest first.', crumbs: [['Pending Reviews']],
        body: panel('', '<div class="mo-tools"><select id="rvT" aria-label="Type"><option value="">All submissions</option>' + [['homework', 'Homework'], ['assignment', 'Assignments'], ['research', 'Research reports'], ['ledger', 'Brewing Ledger']].map((o) => '<option value="' + o[0] + '"' + (o[0] === t ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select><select id="rvA" aria-label="Apprentice"><option value="">All apprentices</option>' + A.map((a) => '<option value="' + a.id + '">' + esc(nameOf(a)) + '</option>').join('') + '</select></div>' +
          (rows.length ? '<div class="mo-table"><table><thead><tr><th>Apprentice</th><th>Type</th><th>Work</th><th>Lesson</th><th>Submitted</th><th>Status</th><th>Priority</th><th></th></tr></thead><tbody>' +
            rows.map((r) => '<tr data-t="' + r[0] + '" data-a="' + (r[2] ? r[2].id : '') + '"' + (t && r[0] !== t ? ' hidden' : '') + '><td>' + esc(nameOf(r[2])) + '</td><td>' + esc(r[1]) + '</td><td><a href="' + r[8] + '">' + esc(r[3]) + '</a></td><td>' + esc(r[4] ? r[4].code : '—') + '</td><td>' + esc(fmtDT(r[5])) + '</td><td>' + pill(label(NSTAT.concat(WSTAT, RSTAT, BSTAT), r[6]), 'warn') + '</td><td>' + (r[7] ? pill(r[7], 'bad') : '') + '</td><td><a class="btn small" href="' + r[8] + '">Review</a></td></tr>').join('') + '</tbody></table></div>' : empty('Nothing is waiting for review.')))
      }, () => {
        const apply = () => { const tv = $('#rvT').value, av = $('#rvA').value; $$('tr[data-t]').forEach((tr) => { tr.hidden = !!((tv && tr.dataset.t !== tv) || (av && tr.dataset.a !== av)); }); };
        $('#rvT').addEventListener('change', apply); $('#rvA').addEventListener('change', apply);
      });
    }

    /* =================================================================
       APPRENTICESHIP
    ================================================================= */
    async function academicIndex() {
      const [A, L, rv, pr, work, hw, res, led, notes] = await Promise.all([
        apprentices(), lessonList(),
        q(sb.from('apprentice_reveals').select('apprentice_id,lesson_id,created_at')),
        q(sb.from('apprentice_progress').select('apprentice_id,lesson_id,status,grade,updated_at')),
        q(sb.from('assignment_work').select('apprentice_id,status,updated_at')),
        q(sb.from('apprentice_notebook').select('apprentice_id,lesson_id,kind,status,updated_at')),
        q(sb.from('research_entries').select('apprentice_id,status,updated_at')),
        q(sb.from('brew_ledger').select('apprentice_id,status,outcome,updated_at')),
        q(sb.from('letters').select('apprentice_id,from_owner,created_at').eq('from_owner', false))
      ]);
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; });
      const info = {};
      A.forEach((a) => {
        const mine = rv.filter((r) => r.apprentice_id === a.id).map((r) => lBy[r.lesson_id]).filter(Boolean).sort((x, y) => x.seq - y.seq);
        const prog = pr.filter((p) => p.apprentice_id === a.id);
        const taught = prog.filter((p) => p.status !== 'not_taught').map((p) => lBy[p.lesson_id]).filter(Boolean).sort((x, y) => x.seq - y.seq);
        const stamps = [].concat(work, hw, res, led, notes).filter((x) => x.apprentice_id === a.id).map((x) => x.updated_at || x.created_at).filter(Boolean).sort();
        const hwOpen = mine.filter((l) => { const p = prog.find((x) => x.lesson_id === l.id); return p && p.status !== 'not_taught' && l.homework && l.homework.trim() && !hw.find((n) => n.apprentice_id === a.id && n.lesson_id === l.id && n.kind === 'homework' && n.status !== 'draft'); }).length;
        info[a.id] = {
          available: mine.length, taught: taught.length, completed: prog.filter((p) => p.status === 'confirmed').length,
          unit: mine.length ? mine[mine.length - 1].unit : 0, lastTaught: taught[taught.length - 1],
          outstanding: work.filter((w) => w.apprentice_id === a.id && ['not_started', 'in_progress', 'revision_required'].indexOf(w.status) >= 0).length + hwOpen,
          submitted: work.filter((w) => w.apprentice_id === a.id && ['submitted', 'under_review', 'completed', 'revision_required'].indexOf(w.status) >= 0).length + hw.filter((n) => n.apprentice_id === a.id && n.kind === 'homework' && n.status !== 'draft').length,
          assessed: work.filter((w) => w.apprentice_id === a.id && w.status === 'completed').length + hw.filter((n) => n.apprentice_id === a.id && n.kind === 'homework' && n.status === 'marked').length,
          research: res.filter((r) => r.apprentice_id === a.id && r.status === 'reviewed').length,
          last: stamps[stamps.length - 1] || null
        };
      });
      return { A, L, info };
    }

    async function directory() {
      const { A, info } = await academicIndex();
      return page({
        title: 'My Apprentices', sub: A.length + ' apprentice' + (A.length === 1 ? '' : 's') + ' on the register.', crumbs: [['My Apprentices']],
        actions: '<a class="btn" href="' + BASE + '/new">＋ Add apprentice</a>',
        body: panel('', '<div class="mo-tools"><input type="search" id="dirQ" placeholder="Search by name or username" aria-label="Search apprentices"><select id="dirS" aria-label="Standing"><option value="">Any standing</option>' + opt(STANDING, '') + '</select><select id="dirU" aria-label="Current unit"><option value="">Any unit</option>' + [1, 2, 3, 4, 5, 6, 7, 8].map((u) => '<option value="' + u + '">Unit ' + ROMAN[u] + '</option>').join('') + '</select><select id="dirP" aria-label="Progress"><option value="">Any progress</option><option value="none">Nothing taught yet</option><option value="some">Lessons taught</option><option value="out">Outstanding work</option></select></div>' +
          (A.length ? '<div class="mo-table"><table><thead><tr><th>Apprentice</th><th>Username</th><th>Standing</th><th>Level</th><th>Current unit</th><th>Latest taught</th><th>Completed</th><th>Outstanding</th><th>Last activity</th><th>Enrolled</th></tr></thead><tbody>' +
            A.map((a) => { const i = info[a.id]; return '<tr data-s="' + esc((nameOf(a) + ' ' + a.username).toLowerCase()) + '" data-st="' + a.appr_status + '" data-u="' + i.unit + '" data-p="' + (i.taught ? 'some' : 'none') + (i.outstanding ? ' out' : '') + '"><td><a href="' + BASE + '/a/' + a.id + '"><b>' + esc(nameOf(a)) + '</b></a></td><td>' + esc(a.username) + '</td><td>' + pill(label(STANDING, a.appr_status), a.appr_status === 'active' ? 'ok' : a.appr_status === 'suspended' ? 'bad' : '') + '</td><td>' + esc(a.appr_level || 'Apprentice') + '</td><td>' + (i.unit ? 'Unit ' + ROMAN[i.unit] : '—') + '</td><td>' + (i.lastTaught ? esc(i.lastTaught.code) : '—') + '</td><td>' + i.completed + '</td><td>' + (i.outstanding ? pill(String(i.outstanding), 'warn') : '0') + '</td><td>' + esc(i.last ? fmtD(i.last) : '—') + '</td><td>' + esc(a.appr_since ? fmtD(a.appr_since) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="mo-empty" id="dirNone" hidden>No apprentice matches.</p>' : empty('No apprentices yet.')))
      }, () => {
        const f = () => { const v = $('#dirQ').value.trim().toLowerCase(), s = $('#dirS').value, u = $('#dirU').value, p = $('#dirP').value; let any = false; $$('tr[data-s]').forEach((tr) => { const ok = (!v || tr.dataset.s.indexOf(v) >= 0) && (!s || tr.dataset.st === s) && (!u || tr.dataset.u === u) && (!p || tr.dataset.p.split(' ').indexOf(p) >= 0); tr.hidden = !ok; any = any || ok; }); const n = $('#dirNone'); if (n) n.hidden = any; };
        ['#dirQ', '#dirS', '#dirU', '#dirP'].forEach((s) => { const el = $(s); if (el) el.addEventListener('input', f); });
      });
    }

    function createApprentice() {
      const w = ['amber', 'ashwinder', 'bezoar', 'cauldron', 'dittany', 'ember', 'fluxweed', 'horklump', 'knotgrass', 'moonstone', 'murtlap', 'nettle', 'silver', 'valerian', 'wormwood']; const r = (n) => Math.floor(Math.random() * n);
      const pw = w[r(w.length)] + '-' + w[r(w.length)] + '-' + (100 + r(900));
      return page({
        title: 'Add Apprentice', sub: 'Only you can admit apprentices. There is no public registration.', crumbs: [['My Apprentices', BASE + '/apprentices'], ['Add Apprentice']],
        body: panel('', '<form id="newA" class="mo-form"><div class="mo-cols">' + fieldI('Character display name', 'dname', '', { req: true, max: 60, ph: 'e.g. Riven Lockwood' }) + fieldI('Login username', 'u', '', { req: true, max: 20, ph: '3 to 20 letters, numbers or _', hint: 'Kept separate from the character name.' }) +
          fieldI('Temporary password', 'pw', pw, { hint: 'Give it to them privately. They can change it in their Settings.' }) + fieldI('Level', 'lvl', 'Apprentice', { list: 'moLevels' }) + fieldI('In-character enrolment date (optional)', 'since', '', { type: 'date' }) + '</div><datalist id="moLevels"><option>Apprentice</option><option>Senior Apprentice</option><option>Journeyman Potioneer</option></datalist>' +
          '<p class="mo-msg" id="newMsg" role="alert"></p><div class="mo-bar"><a class="btn ghost" href="' + BASE + '/apprentices">Cancel</a><button class="btn" type="submit">Create apprentice</button></div></form><div id="newDone"></div>')
      }, () => {
        $('#newA').addEventListener('submit', async (ev) => {
          ev.preventDefault(); const f = ev.target, fd = new FormData(f), btn = $('[type=submit]', f);
          const u = String(fd.get('u') || '').trim(), pass = String(fd.get('pw') || ''), dname = String(fd.get('dname') || '').trim() || u;
          try {
            if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) throw new Error('Username: 3 to 20 letters, numbers or underscores.');
            if (pass.length < 8) throw new Error('The password needs at least 8 characters.');
            btn.disabled = true;
            const code = c.genCode();
            await q(sb.from('invites').insert({ code, pages: ['apprentice_view'], note: 'Apothecary apprentice ' + u }));
            const temp = window.supabase.createClient(c.CFG.SUPABASE_URL, c.CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'office-create' } });
            const res = await temp.auth.signUp({ email: c.toEmail(u), password: pass, options: { data: { username: u, invite_code: code } } });
            if (res.error || !res.data || !res.data.user) { await sb.from('invites').delete().eq('code', code); throw new Error(res.error && /registered|exists/i.test(res.error.message || '') ? 'That username is already taken.' : 'Could not create the account.'); }
            const nid = res.data.user.id;
            await q(sb.from('profiles').update({ display_name: dname, appr_level: String(fd.get('lvl') || '').trim() || 'Apprentice', appr_since: fd.get('since') || null, appr_status: 'active' }).eq('id', nid));
            await audit('account.created', 'apprentice', nid, nid, { name: dname, username: u });
            f.hidden = true;
            $('#newDone').innerHTML = '<div class="mo-note ok"><h3>' + esc(dname) + ' has been admitted.</h3><p>Give them these details privately:<br><b>Entrance:</b> amarahogwarts.com/apothecary/<br><b>Username:</b> ' + esc(u) + '<br><b>Temporary password:</b> ' + esc(pass) + '</p><p>No lessons have been released yet. <a href="' + BASE + '/a/' + nid + '/lessons">Open their lessons</a> or use the <a href="' + BASE + '/release">Release Manager</a>.</p></div>';
            toast('Apprentice created ✓');
          } catch (e) { $('#newMsg').textContent = errMsg(e); btn.disabled = false; }
        });
      });
    }

    /* ---------- individual apprentice ---------- */
    const PTABS = [['overview', 'Overview'], ['record', 'Academic Record'], ['lessons', 'Lessons'], ['assignments', 'Assignments'], ['research', 'Research'], ['brewing', 'Brewing'], ['notebook', 'Notebook'], ['letters', 'Correspondence'], ['account', 'Account']];
    async function profile(id, tab) {
      tab = tab || 'overview';
      const a = await q(sb.from('profiles').select('*').eq('id', id).maybeSingle());
      if (!a || (a.pages || []).indexOf('apprentice_view') < 0 || a.is_owner) return notFound('That apprentice');
      const tabs = '<nav class="mo-tabs" aria-label="Apprentice sections">' + PTABS.map((t) => '<a href="' + BASE + '/a/' + id + '/' + t[0] + '"' + (t[0] === tab ? ' class="on" aria-current="page"' : '') + '>' + t[1] + '</a>').join('') + '</nav>';
      const fn = { overview: pOverview, record: pRecord, lessons: pLessons, assignments: pAssignments, research: pResearch, brewing: pBrewing, notebook: pNotebook, letters: pLetters, account: pAccount }[tab] || pOverview;
      const r = await fn(a);
      return page({
        title: esc(nameOf(a)), sub: esc(a.appr_level || 'Apprentice') + ' · ' + esc(label(STANDING, a.appr_status)) + (a.appr_since ? ' · enrolled ' + esc(fmtD(a.appr_since)) : ''),
        crumbs: [['My Apprentices', BASE + '/apprentices'], [nameOf(a), BASE + '/a/' + id], [label(PTABS, tab)]],
        actions: '<a class="btn ghost small" href="apothecary/#/study" data-sel="' + id + '" target="_blank" rel="noopener">Preview their portal (read-only)</a>',
        body: tabs + r.body
      }, () => { wireSel(); if (r.after) r.after(); });
    }
    async function lessonsFor(id) {
      const [L, rv, pr, hw] = await Promise.all([lessonList(), q(sb.from('apprentice_reveals').select('lesson_id,created_at').eq('apprentice_id', id)), q(sb.from('apprentice_progress').select('*').eq('apprentice_id', id)), q(sb.from('apprentice_notebook').select('id,lesson_id,status,grade').eq('apprentice_id', id).eq('kind', 'homework'))]);
      const rvBy = {}; rv.forEach((r) => { rvBy[r.lesson_id] = r; }); const pBy = {}; pr.forEach((p) => { pBy[p.lesson_id] = p; }); const hBy = {}; hw.forEach((n) => { hBy[n.lesson_id] = n; });
      return { L, rvBy, pBy, hBy };
    }
    async function pOverview(a) {
      const [d, idx, gh, sh, led, res, seals, sdefs, lets] = await Promise.all([
        lessonsFor(a.id), academicIndex(),
        q(sb.from('grade_history').select('*').eq('apprentice_id', a.id).order('created_at')),
        q(sb.from('submission_history').select('*').eq('apprentice_id', a.id).eq('event', 'submitted').order('created_at')),
        q(sb.from('brew_ledger').select('id,potion,outcome,created_at,status').eq('apprentice_id', a.id).neq('status', 'draft').order('created_at')),
        q(sb.from('research_entries').select('id,title,status,reviewed_at,submitted_at').eq('apprentice_id', a.id).order('created_at')),
        q(sb.from('apprentice_seals').select('*').eq('apprentice_id', a.id)), q(sb.from('seal_defs').select('*')),
        q(sb.from('letters').select('*').eq('apprentice_id', a.id).order('created_at', { ascending: false }).limit(1))
      ]);
      const i = idx.info[a.id];
      const sN = {}; sdefs.forEach((s) => { sN[s.key] = s.name; });
      const tl = [];
      if (a.appr_since) tl.push([a.appr_since, 'Enrolled', '']);
      const firstTaught = Object.values(d.pBy).filter((p) => p.status !== 'not_taught').sort((x, y) => (x.updated_at < y.updated_at ? -1 : 1))[0];
      if (firstTaught) { const l = d.L.find((x) => x.id === firstTaught.lesson_id); tl.push([firstTaught.updated_at, 'First lesson taught (as recorded)', l ? l.code + ' · ' + l.title : '']); }
      if (sh[0]) tl.push([sh[0].created_at, 'First work submitted', sh[0].kind === 'assignment' ? 'Assignment' : 'Homework']);
      if (led[0]) tl.push([led[0].created_at, 'First brew recorded', led[0].potion]);
      const goodBrew = led.find((b) => b.outcome === 'success' && b.status === 'reviewed'); if (goodBrew) tl.push([goodBrew.created_at, 'First successful brew, reviewed by you', goodBrew.potion]);
      const doneRes = res.find((r) => r.status === 'reviewed'); if (doneRes) tl.push([doneRes.reviewed_at || doneRes.submitted_at, 'First research report reviewed', doneRes.title]);
      seals.forEach((s) => tl.push([s.awarded_at, 'Seal awarded', sN[s.seal_key] || s.seal_key]));
      gh.filter((g) => g.kind === 'competency').forEach((g) => tl.push([g.created_at, 'Competency graded', g.label + ': ' + g.grade]));
      tl.sort((x, y) => (String(x[0]) < String(y[0]) ? -1 : 1));
      const cur = d.L.filter((l) => d.rvBy[l.id] && (!d.pBy[l.id] || d.pBy[l.id].status === 'not_taught'));
      return {
        body: '<div class="mo-stats">' + [[i.available, 'Lessons available'], [i.taught, 'Taught'], [i.completed, 'Completed'], [i.submitted, 'Work submitted'], [i.assessed, 'Work assessed'], [i.outstanding, 'Outstanding'], [i.research, 'Research reviewed'], [seals.length, 'Seals']].map((s) => '<div class="mo-stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>').join('') + '</div>' +
          '<div class="mo-grid2"><div>' + panel('Current objectives', cur.length ? '<ul class="mo-list">' + cur.map((l) => '<li><b>' + esc(l.code) + '</b> ' + esc(l.title) + ' ' + pill('Available, not yet taught', 'plum') + '</li>').join('') + '</ul>' : empty('No lesson is waiting to be taught.')) +
          panel('Latest correspondence', lets[0] ? '<div class="mo-letter ' + (lets[0].from_owner ? 'mine' : 'theirs') + '"><p class="mo-meta">' + (lets[0].from_owner ? 'You' : esc(nameOf(a))) + ' · ' + esc(fmtDT(lets[0].created_at)) + '</p>' + (lets[0].subject ? '<p><b>' + esc(lets[0].subject) + '</b></p>' : '') + md(lets[0].body) + '</div><p><a href="' + BASE + '/a/' + a.id + '/letters">Open conversation →</a></p>' : empty('No letters yet.')) + '</div><div>' +
          panel('Development timeline', tl.length ? '<ol class="mo-tl">' + tl.map((t) => '<li><time>' + esc(fmtD(t[0])) + '</time><b>' + esc(t[1]) + '</b>' + (t[2] ? '<span>' + esc(t[2]) + '</span>' : '') + '</li>').join('') + '</ol><p class="mo-small">Built from actual records only.</p>' : empty('No milestones recorded yet.')) + '</div></div>'
      };
    }
    async function pRecord(a) {
      const [d, gh, cdefs, comps, sdefs, seals] = await Promise.all([lessonsFor(a.id), q(sb.from('grade_history').select('*').eq('apprentice_id', a.id).order('created_at', { ascending: false })), q(sb.from('comp_defs').select('*').order('sort')), q(sb.from('apprentice_competency').select('*').eq('apprentice_id', a.id)), q(sb.from('seal_defs').select('*').order('sort')), q(sb.from('apprentice_seals').select('*').eq('apprentice_id', a.id))]);
      const cBy = {}; comps.forEach((x) => { cBy[x.comp_key] = x; }); const sBy = {}; seals.forEach((x) => { sBy[x.seal_key] = x; });
      const chist = await q(sb.from('competency_history').select('comp_key,level,previous_level,changed_at,baseline').eq('apprentice_id', a.id).eq('baseline', false).order('changed_at', { ascending: false }).limit(20)).catch(() => []);
      const cName = {}; cdefs.forEach((c) => { cName[c.key] = c.name; });
      const chistHtml = panel('Competency changes', chist.length ? '<ul class="mo-act">' + chist.map((h) => '<li><time>' + esc(fmtDT(h.changed_at)) + '</time><span>' + esc(cName[h.comp_key] || h.comp_key) + ': ' + esc((h.previous_level || 'not assessed').replace('_', ' ')) + ' → ' + esc((h.level || 'not assessed').replace('_', ' ')) + '</span></li>').join('') + '</ul>' : '<p class="mo-small">No changes since the record began. Each level you save is logged here and shown to them as growth on their Progress page.</p>');
      const hist = d.L.filter((l) => d.rvBy[l.id]);
      const gOpts = GRADES.map((g) => [g[0], g[0] + ' · ' + g[1]]);
      return {
        body: panel('Lesson history', hist.length ? '<div class="mo-table"><table><thead><tr><th>Lesson</th><th>Released</th><th>Standing</th><th>Grade</th><th>Feedback</th><th></th></tr></thead><tbody>' + hist.map((l) => { const p = d.pBy[l.id], h = d.hBy[l.id]; return '<tr><td><b>' + esc(l.code) + '</b> ' + esc(l.title) + '</td><td>' + esc(fmtD(d.rvBy[l.id].created_at)) + '</td><td>' + relPill(relOf(true, p, h && h.status)) + '</td><td>' + gpill(p && p.grade) + '</td><td class="mo-small">' + esc(p && p.feedback ? p.feedback.slice(0, 120) : '') + '</td><td><a href="#/apprentices/' + l.id + '" data-sel="' + a.id + '">Teaching view</a></td></tr>'; }).join('') + '</tbody></table></div>' : empty('No lessons released yet.')) +
          panel('Assessment history', gh.length ? '<div class="mo-table"><table><thead><tr><th>Date</th><th>Assessment</th><th>Grade</th><th>Previous</th><th>Explanation</th></tr></thead><tbody>' + gh.map((g) => '<tr><td>' + esc(fmtDT(g.created_at)) + '</td><td>' + esc(g.kind) + ': ' + esc(g.label) + '</td><td>' + (g.grade ? gpill(g.grade) : 'cleared') + '</td><td>' + esc(g.previous_grade || '—') + '</td><td class="mo-small">' + esc(g.explanation) + '</td></tr>').join('') + '</tbody></table></div><p class="mo-small">Every grade change is recorded automatically, with the time and instructor.</p>' : empty('No grades recorded yet.')) +
          chistHtml + panel('Competencies', '<p class="mo-small">Only you approve mastery. Nothing is awarded because a lesson was opened.</p><form id="compF"><div class="mo-table"><table><thead><tr><th>Competency</th><th>Level</th><th>Grade</th><th>Note (they see this)</th></tr></thead><tbody>' + cdefs.map((dd) => { const x = cBy[dd.key] || {}; return '<tr data-c="' + dd.key + '"><td><b>' + esc(dd.name) + '</b></td><td><select data-k="level" aria-label="Level">' + opt(LEVELS, x.level || 'not_assessed') + '</select></td><td><select data-k="grade" aria-label="Grade">' + opt(gOpts, x.grade, '—') + '</select></td><td><input data-k="note" value="' + esc(x.note || '') + '" maxlength="300" aria-label="Note"></td></tr>'; }).join('') + '</tbody></table></div><div class="mo-bar"><button class="btn" type="submit">Save competencies</button></div></form>') +
          panel('Seals', '<form id="sealF"><div class="mo-table"><table><thead><tr><th>Seal</th><th>Awarded</th><th>Note</th></tr></thead><tbody>' + sdefs.map((dd) => { const x = sBy[dd.key]; return '<tr data-s="' + dd.key + '"><td><b>' + esc(dd.name) + '</b><br><span class="mo-small">' + esc(dd.description) + '</span></td><td><input type="checkbox" data-k="on"' + (x ? ' checked' : '') + ' aria-label="Awarded"> ' + (x ? '<span class="mo-small">' + esc(fmtD(x.awarded_at)) + '</span>' : '') + '</td><td><input data-k="note" value="' + esc(x ? x.note : '') + '" maxlength="200" aria-label="Note"></td></tr>'; }).join('') + '</tbody></table></div><div class="mo-bar"><button class="btn" type="submit">Save seals</button></div></form>'),
        after() {
          wireSel();
          $('#compF').addEventListener('submit', async (ev) => { ev.preventDefault(); const rows = $$('tr[data-c]', ev.target).map((tr) => ({ apprentice_id: a.id, comp_key: tr.dataset.c, level: $('[data-k=level]', tr).value, grade: $('[data-k=grade]', tr).value || null, note: $('[data-k=note]', tr).value, updated_at: new Date().toISOString() })); try { await q(sb.from('apprentice_competency').upsert(rows, { onConflict: 'apprentice_id,comp_key' })); toast('Competencies saved ✓'); route(); } catch (e) { toast(errMsg(e)); } });
          $('#sealF').addEventListener('submit', async (ev) => { ev.preventDefault(); try { for (const tr of $$('tr[data-s]', ev.target)) { const on = $('[data-k=on]', tr).checked, note = $('[data-k=note]', tr).value, key = tr.dataset.s; if (on && !sBy[key]) await q(sb.from('apprentice_seals').insert({ apprentice_id: a.id, seal_key: key, note })); else if (on) await q(sb.from('apprentice_seals').update({ note }).eq('apprentice_id', a.id).eq('seal_key', key)); else if (sBy[key]) await q(sb.from('apprentice_seals').delete().eq('apprentice_id', a.id).eq('seal_key', key)); } toast('Seals saved ✓'); route(); } catch (e) { toast(errMsg(e)); } });
        }
      };
    }
    async function setRelation(aId, lesson, want, names, opts) {
      opts = opts || {};
      const lid = lesson.id;
      if (want === 'locked') { await q(sb.from('apprentice_reveals').delete().eq('apprentice_id', aId).eq('lesson_id', lid)); await audit('lesson.withdrawn', 'lesson', lid, aId, { code: lesson.code, names }); return; }
      if (['planned', 'draft', 'archived'].indexOf(lesson.lesson_status) >= 0) throw new Error(lesson.code + ' is ' + label(LESSON_STATUS, lesson.lesson_status) + '. Mark its content Ready in the lesson editor before releasing it.');
      const had = await q(sb.from('apprentice_reveals').select('lesson_id').eq('apprentice_id', aId).eq('lesson_id', lid).maybeSingle());
      const rvRow = { apprentice_id: aId, lesson_id: lid }; if (opts.at) rvRow.release_at = opts.at; else if (opts.now) rvRow.release_at = new Date().toISOString();
      await q(sb.from('apprentice_reveals').upsert(rvRow, { onConflict: 'apprentice_id,lesson_id' }));
      if (!had || opts.at) await audit(opts.at ? 'lesson.scheduled' : 'lesson.released', 'lesson', lid, aId, { code: lesson.code, names, release_at: opts.at || null });
      if (opts.due !== undefined) await q(sb.from('apprentice_progress').upsert({ apprentice_id: aId, lesson_id: lid, homework_due: opts.due || null, updated_at: new Date().toISOString() }, { onConflict: 'apprentice_id,lesson_id' }));
      if (lesson.lesson_status === 'ready') { await q(sb.from('apprentice_lessons').update({ lesson_status: 'released' }).eq('id', lid)); lesson.lesson_status = 'released'; }
      const st = { available: 'not_taught', taught: 'taught', completed: 'confirmed' }[want];
      const ex = await q(sb.from('apprentice_progress').select('status').eq('apprentice_id', aId).eq('lesson_id', lid).maybeSingle());
      if (ex ? ex.status !== st : st !== 'not_taught') await q(sb.from('apprentice_progress').upsert({ apprentice_id: aId, lesson_id: lid, status: st, updated_at: new Date().toISOString() }, { onConflict: 'apprentice_id,lesson_id' }));
    }
    async function pLessons(a) {
      const d = await lessonsFor(a.id);
      const gOpts = GRADES.map((g) => [g[0], g[0] + ' · ' + g[1]]);
      return {
        body: panel('Lesson access and teaching', '<p class="mo-small"><b>Locked</b>: not released. <b>Released</b>: title and objectives visible, not yet taught. <b>Taught</b>: delivered. <b>Completed</b>: confirmed finished by you. Teaching status never publishes anything: the full lesson, summary, homework, grade and feedback each stay private until you release them in the lesson’s <b>Assessment Ledger</b>. <b>Awaiting Assessment</b> appears by itself when homework is handed in.</p>' +
          '<div class="mo-tools"><select id="lsU" aria-label="Unit"><option value="">All units</option>' + [1, 2, 3, 4, 5, 6, 7, 8].map((u) => '<option value="' + u + '">Unit ' + ROMAN[u] + '</option>').join('') + '</select></div>' +
          '<div class="mo-table"><table id="lsT"><thead><tr><th>Lesson</th><th>Content</th><th>Standing</th><th>Set to</th><th>Grade</th><th></th></tr></thead><tbody>' +
          d.L.map((l) => { const p = d.pBy[l.id], h = d.hBy[l.id]; const r = relOf(!!d.rvBy[l.id], p, h && h.status); const setv = r === 'awaiting' ? 'taught' : r; return '<tr data-l="' + l.id + '" data-u="' + l.unit + '"><td><b>' + esc(l.code) + '</b> ' + esc(l.title) + '</td><td>' + pill(label(LESSON_STATUS, l.lesson_status), l.lesson_status === 'ready' || l.lesson_status === 'released' ? '' : 'warn') + '</td><td>' + relPill(r) + '</td><td><select data-k="rel" aria-label="Set ' + esc(l.code) + '">' + opt(REL, setv) + '</select></td><td>' + (p && p.grade ? gpill(p.grade) + ' ' + (p.grade_published ? pill('Published', 'ok') : pill('Private')) : '<span class="mo-small">Not yet graded</span>') + (p && p.assessment_status && p.assessment_status !== 'not_assessed' ? '<br><span class="mo-small">' + esc(label(ASTAT, p.assessment_status)) + '</span>' : '') + '</td><td class="mo-nowrap"><a class="btn small" href="' + BASE + '/assess/' + a.id + '/' + l.id + '">Assess</a> <a href="#/apprentices/' + l.id + '" data-sel="' + a.id + '">Teach</a></td></tr>'; }).join('') + '</tbody></table></div>'),
        after() {
          wireSel();
          $('#lsU').addEventListener('change', (e) => { $$('#lsT tr[data-l]').forEach((tr) => { tr.hidden = !!e.target.value && tr.dataset.u !== e.target.value; }); });
          $('#lsT').addEventListener('change', async (ev) => {
            const tr = ev.target.closest('tr'), l = d.L.find((x) => x.id === tr.dataset.l), k = ev.target.dataset.k;
            try {
              if (k === 'rel') { await setRelation(a.id, l, ev.target.value, nameOf(a)); toast('Saved ✓'); route(); }
              
            } catch (e) { toast(errMsg(e)); route(); }
          });
        }
      };
    }
    async function pAssignments(a) {
      const [W, d] = await Promise.all([q(sb.from('assignment_work').select('*, assignments(title,due_on)').eq('apprentice_id', a.id).order('created_at', { ascending: false })), lessonsFor(a.id)]);
      const hw = Object.values(d.hBy).filter((n) => n.status !== 'draft');
      const lBy = {}; d.L.forEach((l) => { lBy[l.id] = l; });
      return {
        body: panel('Assignments', W.length ? '<div class="mo-table"><table><thead><tr><th>Assignment</th><th>Due</th><th>Status</th><th>Grade</th><th>Revisions</th><th></th></tr></thead><tbody>' + W.map((w) => '<tr><td>' + esc((w.assignments && w.assignments.title) || 'Assignment') + '</td><td>' + esc(w.assignments && w.assignments.due_on ? fmtD(w.assignments.due_on) : '—') + '</td><td>' + pill(label(WSTAT, w.status)) + '</td><td>' + gpill(w.grade) + '</td><td>' + w.revisions + '</td><td><a class="btn small" href="' + BASE + '/work/' + w.id + '">Open</a></td></tr>').join('') + '</tbody></table></div>' : empty('No assignments set.')) +
          panel('Lesson homework', hw.length ? '<div class="mo-table"><table><thead><tr><th>Lesson</th><th>Status</th><th>Grade</th><th></th></tr></thead><tbody>' + hw.map((n) => '<tr><td>' + esc(lBy[n.lesson_id] ? lBy[n.lesson_id].code + ' · ' + lBy[n.lesson_id].title : 'Homework') + '</td><td>' + pill(label(NSTAT, n.status)) + '</td><td>' + gpill(n.grade) + '</td><td><a class="btn small" href="' + BASE + '/homework/' + n.id + '">Open</a></td></tr>').join('') + '</tbody></table></div>' : empty('Nothing handed in.')) +
          '<p><a href="' + BASE + '/assessments">Set a new assignment →</a></p>'
      };
    }
    async function pResearch(a) {
      const R = await q(sb.from('research_entries').select('id,title,status,outcome,grade,approved,updated_at').eq('apprentice_id', a.id).order('updated_at', { ascending: false }));
      const sub2 = R.filter((r) => r.status !== 'draft');
      return { body: panel('Research Journal', '<p class="mo-small">Drafts stay private to the apprentice until they submit them. ' + (R.length - sub2.length) + ' draft(s) not yet submitted.</p>' + (sub2.length ? '<div class="mo-table"><table><thead><tr><th>Investigation</th><th>Status</th><th>Outcome</th><th>Grade</th><th>Updated</th><th></th></tr></thead><tbody>' + sub2.map((r) => '<tr><td>' + esc(r.title || 'Untitled') + '</td><td>' + pill(label(RSTAT, r.status)) + '</td><td>' + esc(label(ROUT, r.outcome)) + '</td><td>' + gpill(r.grade) + (r.approved ? pill('Approved', 'ok') : '') + '</td><td>' + esc(fmtD(r.updated_at)) + '</td><td><a class="btn small" href="' + BASE + '/research/' + r.id + '">Review</a></td></tr>').join('') + '</tbody></table></div>' : empty('Nothing submitted yet.'))) };
    }
    async function pBrewing(a) {
      const Bk = await q(sb.from('brew_ledger').select('id,potion,brewed_on,outcome,status').eq('apprentice_id', a.id).order('brewed_on', { ascending: false }));
      const vis = Bk.filter((b) => b.status !== 'draft');
      return { body: panel('Brewing Ledger', '<p class="mo-small">A written record of their brewing in roleplay. ' + (Bk.length - vis.length) + ' draft(s) not yet submitted.</p>' + (vis.length ? '<div class="mo-table"><table><thead><tr><th>Brew</th><th>Date</th><th>Outcome</th><th>Status</th><th></th></tr></thead><tbody>' + vis.map((b) => '<tr><td>' + esc(b.potion) + '</td><td>' + esc(fmtD(b.brewed_on)) + '</td><td>' + esc(label(BOUT, b.outcome)) + '</td><td>' + pill(label(BSTAT, b.status)) + '</td><td><a class="btn small" href="' + BASE + '/ledger/' + b.id + '">Open</a></td></tr>').join('') + '</tbody></table></div>' : empty('No submitted brews.'))) };
    }
    async function pNotebook(a) {
      const [N, L] = await Promise.all([q(sb.from('apprentice_notebook').select('id,kind,lesson_id,title,subject,status,updated_at,body').eq('apprentice_id', a.id).eq('kind', 'note').order('updated_at', { ascending: false })), lessonList()]);
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; });
      return { body: panel('Notebook', '<p class="mo-small">Their notes are private to them and you. Homework appears under Assignments once handed in.</p>' + (N.length ? '<div class="mo-table"><table><thead><tr><th>Note</th><th>Subject</th><th>Lesson</th><th>Updated</th><th></th></tr></thead><tbody>' + N.map((n) => '<tr><td>' + esc(n.title || 'Untitled') + '<br><span class="mo-small">' + esc(String(n.body || '').slice(0, 120)) + '</span></td><td>' + esc(n.subject || '—') + '</td><td>' + esc(lBy[n.lesson_id] ? lBy[n.lesson_id].code : '—') + '</td><td>' + esc(fmtD(n.updated_at)) + '</td><td><a href="#/apprentices/notebook/' + n.id + '" data-sel="' + a.id + '">Read and reply</a></td></tr>').join('') + '</tbody></table></div>' : empty('No notes yet.'))), after: wireSel };
    }
    const pLetters = (a) => letterThread(a, /archived=1/.test(location.hash));
    async function letterThread(a, showArchived) {
      const [lets, L, OS] = await Promise.all([q(sb.from('letters').select('*').eq('apprentice_id', a.id).order('created_at')), lessonList(), q(sb.from('office_settings').select('key,value').in('key', ['letter_templates', 'letter_signature'])).catch(() => [])]);
      const osv = (k, d) => { const r = OS.find((x) => x.key === k); return r && r.value != null ? r.value : d; };
      const TPL = Array.isArray(osv('letter_templates', [])) ? osv('letter_templates', []) : [], SIG = String(osv('letter_signature', '— A. B.') || '');
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; });
      const shown = lets.filter((l) => showArchived || !l.archived);
      const here = location.hash.split('?')[0];
      return {
        body: panel('Correspondence with ' + esc(nameOf(a)), '<div class="mo-thread">' + (shown.length ? shown.map((l) => '<article class="mo-letter ' + (l.from_owner ? 'mine' : 'theirs') + (l.archived ? ' arch' : '') + '"><p class="mo-meta">' + (l.from_owner ? 'You' : esc(nameOf(a))) + ' · ' + esc(fmtDT(l.created_at)) + (l.from_owner ? (l.read_at ? ' · read' : ' · not yet read') : (l.read_at ? '' : ' · <b>new</b>')) + (l.lesson_id && lBy[l.lesson_id] ? ' · ' + esc(lBy[l.lesson_id].code) : '') + (l.archived ? ' · archived' : '') + '</p>' + (l.subject ? '<h3>' + esc(l.subject) + '</h3>' : '') + (l.reply_to ? (() => { const o = lets.find((x) => x.id === l.reply_to); return o ? '<p class="mo-small"><i>In reply to: ' + esc(o.subject || fmtDT(o.created_at)) + '</i></p>' : ''; })() : '') + md(l.body) + '<button class="btn tiny ghost" type="button" data-arch="' + l.id + '" data-v="' + (l.archived ? '0' : '1') + '">' + (l.archived ? 'Restore' : 'Archive') + '</button></article>').join('') : empty('No letters in this conversation.')) + '</div>' +
          '<form id="letF" class="mo-form"><h3>Write to ' + esc(nameOf(a)) + '</h3><div class="mo-tools"><label class="mo-small">Start from <select id="letTpl"><option value="">A blank page</option>' + TPL.map((t, i) => '<option value="' + i + '">' + esc(t.name) + '</option>').join('') + '</select></label><button type="button" class="btn tiny ghost" id="letSaveTpl">Save this as a template</button>' + (TPL.length ? '<button type="button" class="btn tiny ghost" id="letDelTpl" hidden>Remove this template</button>' : '') + '</div><div class="mo-cols">' + fieldI('Subject', 'subject', '', { max: 200 }) + fieldS('About a lesson (optional)', 'lesson_id', L.map((l) => [l.id, l.code + ' · ' + l.title]), '', { blank: '— None —' }) + '</div>' + fieldT('Letter', 'body', '', { rows: 6, wide: true }) + '<div class="mo-cols"><label class="mo-check"><input type="checkbox" name="sign"' + (SIG ? ' checked' : '') + '> Sign it</label>' + fieldI('Signature', 'sig', SIG, { max: 120 }) + '</div><div class="mo-bar"><a href="' + here + (showArchived ? '' : '?archived=1') + '">' + (showArchived ? 'Hide archived letters' : 'Show archived letters') + '</a><button class="btn" type="submit">Send</button></div></form>'),
        after() {
          if (lets.some((l) => !l.from_owner && !l.read_at)) { badgeCache = null; q(sb.from('letters').update({ read_at: new Date().toISOString() }).eq('apprentice_id', a.id).eq('from_owner', false).is('read_at', null)).catch(() => {}); }
          $$('[data-arch]').forEach((b) => b.addEventListener('click', async () => { try { await q(sb.from('letters').update({ archived: b.dataset.v === '1' }).eq('id', b.dataset.arch)); route(); } catch (e) { toast(errMsg(e)); } }));
          $('#letF').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); let body = String(fd.get('body') || '').trim(); const sig = String(fd.get('sig') || '').trim(); if (body && fd.get('sign') && sig && body.slice(-sig.length) !== sig) body += '\n\n' + sig; if (sig !== SIG) q(sb.from('office_settings').upsert({ key: 'letter_signature', value: sig, updated_at: new Date().toISOString() }, { onConflict: 'key' })).catch(() => {}); if (!body) return; try { await q(sb.from('letters').insert({ apprentice_id: a.id, from_owner: true, subject: String(fd.get('subject') || '').trim(), body, lesson_id: fd.get('lesson_id') || null })); toast('🦉 Owl dispatched ✓ They will see a banner the next time they open the portal.'); route(); } catch (e) { toast(errMsg(e)); } });
          { const tsel = $('#letTpl'), f = $('#letF'), del = $('#letDelTpl');
            const saveT = async (list) => q(sb.from('office_settings').upsert({ key: 'letter_templates', value: list, updated_at: new Date().toISOString() }, { onConflict: 'key' }));
            tsel.addEventListener('change', () => { const t = TPL[Number(tsel.value)]; if (del) del.hidden = !t; if (!t) return; if ((f.body.value.trim() || f.subject.value.trim()) && !confirm('Replace what you have written with this template?')) { tsel.value = ''; return; } f.subject.value = (t.subject || '').replace(/\{name\}/g, nameOf(a)); f.body.value = (t.body || '').replace(/\{name\}/g, nameOf(a)); });
            $('#letSaveTpl').addEventListener('click', async () => { const name = prompt('Name this template (for example “Lesson reminder”). Write {name} in the letter where the apprentice’s name should go.'); if (!name) return; try { await saveT(TPL.concat([{ name: name.trim().slice(0, 60), subject: f.subject.value, body: f.body.value }])); toast('Template saved ✓'); route(); } catch (e) { toast(errMsg(e)); } });
            if (del) twoStep(del, async () => { const i = Number(tsel.value); await saveT(TPL.filter((x, k) => k !== i)); toast('Template removed'); route(); }); }
        }
      };
    }
    async function pAccount(a) {
      const [reading, L, pots, pacc, lexr, lacc, au] = await Promise.all([
        q(sb.from('apprentice_reading').select('*').eq('apprentice_id', a.id).order('created_at', { ascending: false })), lessonList(),
        q(sb.from('spells').select('id,name,visibility,pub_status').eq('kind', 'Potion').eq('visibility', 'selected').order('name')), q(sb.from('potion_access').select('spell_id').eq('apprentice_id', a.id)),
        q(sb.from('lexicon').select('id,term').eq('visibility', 'restricted').order('term')), q(sb.from('lexicon_access').select('lexicon_id').eq('apprentice_id', a.id)),
        q(sb.from('audit_log').select('*').eq('apprentice_id', a.id).order('created_at', { ascending: false }).limit(30))
      ]);
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; });
      const pSet = new Set(pacc.map((x) => String(x.spell_id))), xSet = new Set(lacc.map((x) => x.lexicon_id));
      const byMe = {}; byMe[a.id] = a;
      return {
        body: '<div class="mo-grid2"><div>' + panel('Account', '<form id="accF" class="mo-form"><div class="mo-cols">' + fieldI('Character display name', 'display_name', a.display_name || '', { max: 60 }) + fieldI('Level', 'appr_level', a.appr_level || 'Apprentice', { list: 'moLv', max: 60 }) + fieldS('Standing', 'appr_status', STANDING, a.appr_status, { hint: 'Suspended and archived accounts lose access at once; their records are kept. Set Active to restore.' }) + fieldI('In-character enrolment date', 'appr_since', a.appr_since || '', { type: 'date' }) + '</div><datalist id="moLv"><option>Apprentice</option><option>Senior Apprentice</option><option>Journeyman Potioneer</option></datalist><div class="mo-bar"><button class="btn" type="submit">Save account</button></div></form>') +
          panel('Login', '<form id="unF" class="mo-inline">' + fieldI('Login username', 'u', a.username, { max: 20, hint: 'Their account, records and history stay exactly the same.' }) + '<button class="btn ghost" type="submit">Change username</button></form><form id="pwF" class="mo-inline">' + fieldI('New password', 'pw', '', { ph: 'at least 8 characters', hint: 'Passwords are never shown. Set a new one and give it to them privately.' }) + '<button class="btn ghost" type="submit">Reset password</button></form>') +
          panel('Required reading', (reading.length ? '<ul class="mo-list">' + reading.map((r) => '<li><b>' + esc(r.title) + '</b>' + (r.before_next ? ' ' + pill('Before next lesson') : '') + (lBy[r.lesson_id] ? ' ' + pill(lBy[r.lesson_id].code) : '') + '<br><span class="mo-small">' + esc(r.body) + '</span> <button class="btn tiny danger" type="button" data-delread="' + r.id + '">Remove</button></li>').join('') + '</ul>' : empty('None set.')) +
            '<form id="rdF" class="mo-form"><div class="mo-cols">' + fieldI('Title', 'title', '', { req: true, max: 200 }) + fieldS('Linked lesson', 'lesson_id', L.map((l) => [l.id, l.code + ' · ' + l.title]), '', { blank: '— None —' }) + '</div>' + fieldT('Details', 'body', '', { rows: 2, wide: true }) + '<label class="mo-check"><input type="checkbox" name="before_next" checked> Show under “Before Your Next Lesson”</label><div class="mo-bar"><button class="btn" type="submit">Assign reading</button></div></form>') + '</div><div>' +
          panel('Restricted material', '<form id="axF"><h3>Potions shared with selected apprentices</h3>' + (pots.length ? pots.map((p) => '<label class="mo-check"><input type="checkbox" data-pot="' + p.id + '"' + (pSet.has(String(p.id)) ? ' checked' : '') + '> ' + esc(p.name) + (p.pub_status !== 'published' ? ' <span class="mo-small">(' + esc(label(PUB, p.pub_status)) + ': not visible until published)</span>' : '') + '</label>').join('') : empty('No potion is set to “Selected apprentices”.')) +
            '<h3>Restricted Lexicon entries</h3>' + (lexr.length ? lexr.map((x) => '<label class="mo-check"><input type="checkbox" data-lex="' + x.id + '"' + (xSet.has(x.id) ? ' checked' : '') + '> ' + esc(x.term) + '</label>').join('') : empty('No restricted entries.')) + '<div class="mo-bar"><button class="btn" type="submit">Save access</button></div></form>') +
          panel('Administrative history', au.length ? '<ul class="mo-act">' + au.map((x) => '<li><time>' + esc(fmtDT(x.created_at)) + '</time><span>' + esc(auditText(x, byMe)) + '</span></li>').join('') + '</ul>' : empty('Nothing recorded yet.')) + '</div></div>',
        after() {
          $('#accF').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('profiles').update({ display_name: String(fd.get('display_name') || '').trim() || a.username, appr_level: String(fd.get('appr_level') || '').trim() || 'Apprentice', appr_status: fd.get('appr_status'), appr_since: fd.get('appr_since') || null }).eq('id', a.id)); toast('Saved ✓'); route(); } catch (e) { toast(errMsg(e)); } });
          $('#unF').addEventListener('submit', async (ev) => { ev.preventDefault(); const u = String(new FormData(ev.target).get('u') || '').trim(); if (u === a.username) return; try { await q(sb.rpc('owner_set_username', { target: a.id, new_username: u })); toast('Username changed ✓ Tell them their new login.'); route(); } catch (e) { toast(errMsg(e)); } });
          $('#pwF').addEventListener('submit', async (ev) => { ev.preventDefault(); const f = ev.target, pw = String(new FormData(f).get('pw') || ''); if (pw.length < 8) { toast('At least 8 characters.'); return; } try { await q(sb.rpc('owner_set_password', { target: a.id, new_password: pw })); await audit('password.reset', 'apprentice', a.id, a.id, {}); f.reset(); toast('Password set ✓ Give it to them privately.'); } catch (e) { toast(errMsg(e)); } });
          $('#rdF').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('apprentice_reading').insert({ apprentice_id: a.id, title: String(fd.get('title')).trim(), body: String(fd.get('body') || ''), lesson_id: fd.get('lesson_id') || null, before_next: !!fd.get('before_next') })); toast('Assigned ✓'); route(); } catch (e) { toast(errMsg(e)); } });
          $$('[data-delread]').forEach((b) => twoStep(b, async () => { await q(sb.from('apprentice_reading').delete().eq('id', b.dataset.delread)); route(); }));
          $('#axF').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            try {
              for (const b of $$('[data-pot]', ev.target)) { const had = pSet.has(b.dataset.pot); if (b.checked && !had) await q(sb.from('potion_access').insert({ apprentice_id: a.id, spell_id: Number(b.dataset.pot) })); if (!b.checked && had) await q(sb.from('potion_access').delete().eq('apprentice_id', a.id).eq('spell_id', Number(b.dataset.pot))); }
              for (const b of $$('[data-lex]', ev.target)) { const had = xSet.has(b.dataset.lex); if (b.checked && !had) await q(sb.from('lexicon_access').insert({ apprentice_id: a.id, lexicon_id: b.dataset.lex })); if (!b.checked && had) await q(sb.from('lexicon_access').delete().eq('apprentice_id', a.id).eq('lexicon_id', b.dataset.lex)); }
              await audit('access.changed', 'apprentice', a.id, a.id, {}); toast('Access saved ✓'); route();
            } catch (e) { toast(errMsg(e)); }
          });
        }
      };
    }

    /* ---------- curriculum ---------- */
    async function curriculum() {
      const [L, rv, pr, A] = await Promise.all([lessonList(), q(sb.from('apprentice_reveals').select('apprentice_id,lesson_id')), q(sb.from('apprentice_progress').select('apprentice_id,lesson_id,status')), apprentices()]);
      const act = new Set(A.map((a) => a.id));
      const cnt = (lid, f) => f === 'access' ? rv.filter((r) => r.lesson_id === lid && act.has(r.apprentice_id)).length : pr.filter((p) => p.lesson_id === lid && act.has(p.apprentice_id) && (f === 'taught' ? p.status !== 'not_taught' : p.status === 'confirmed')).length;
      let body = '<div class="mo-tools mo-tools-top"><input type="search" id="cuQ" placeholder="Search lessons" aria-label="Search lessons"><select id="cuS" aria-label="Content status"><option value="">Any content status</option>' + opt(LESSON_STATUS, '') + '</select></div>';
      for (let u = 1; u <= 8; u++) {
        const ls = L.filter((l) => l.unit === u);
        body += panel('Unit ' + ROMAN[u] + ' · ' + esc(UNITS[u]) + ' <span class="mo-small">(' + ls.length + ' lessons)</span>', ls.length ? '<div class="mo-table"><table><thead><tr><th>#</th><th>Lesson</th><th>Difficulty</th><th>RP duration</th><th>Content</th><th>Access</th><th>Taught</th><th>Completed</th><th></th></tr></thead><tbody>' +
          ls.map((l) => '<tr data-s="' + esc((l.code + ' ' + l.title).toLowerCase()) + '" data-st="' + l.lesson_status + '"><td>' + esc(l.code) + '</td><td><a href="' + BASE + '/lesson/' + l.id + '">' + esc(l.title) + '</a></td><td class="mo-small">' + esc(l.difficulty || '—') + '</td><td class="mo-small">' + esc(l.rp_duration || '—') + '</td><td>' + pill(label(LESSON_STATUS, l.lesson_status), l.lesson_status === 'released' ? 'ok' : l.lesson_status === 'ready' ? '' : 'warn') + '</td><td>' + cnt(l.id, 'access') + '</td><td>' + cnt(l.id, 'taught') + '</td><td>' + cnt(l.id, 'done') + '</td><td class="mo-nowrap"><a href="' + BASE + '/lesson/' + l.id + '">Edit</a> · <a href="#/apprentices/' + l.id + '">Teach</a> · <a href="' + BASE + '/release?lesson=' + l.id + '">Release</a></td></tr>').join('') + '</tbody></table></div>' : empty('No lessons in this unit yet.'), 'mo-unit');
      }
      return page({ title: 'Curriculum &amp; Lessons', sub: '8 units · ' + L.length + ' lessons. Content status is global; each apprentice’s standing is kept separately.', crumbs: [['Curriculum & Lessons']], actions: '<a class="btn" href="' + BASE + '/lesson/new">＋ Create lesson</a><a class="btn ghost" href="#/apprentices/guide">Curriculum guide</a>', body },
        () => { const f = () => { const v = $('#cuQ').value.trim().toLowerCase(), s = $('#cuS').value; $$('tr[data-s]').forEach((tr) => { tr.hidden = !!((v && tr.dataset.s.indexOf(v) < 0) || (s && tr.dataset.st !== s)); }); }; $('#cuQ').addEventListener('input', f); $('#cuS').addEventListener('change', f); });
    }
    const LESSON_FIELDS = [
      ['Planning', [['objectives', 'Learning objectives', 5, 'appr'], ['equipment', 'Required equipment', 3, 'priv'], ['req_ingredients', 'Required ingredients', 3, 'priv'], ['preparation', 'Preparation instructions', 3, 'appr', 'Shown to the apprentice once the lesson is released, before it is taught.']]],
      ['Teaching — instructor only', [['opening', 'Opening dialogue', 6, 'priv'], ['body', 'Instructor teaching script', 22, 'priv', 'Your full script. Never sent to apprentices.'], ['practical', 'Practical exercises', 5, 'priv'], ['expected_observations', 'Expected observations', 4, 'priv'], ['discussion', 'Guided discussion', 8, 'priv']]],
      ['What the apprentice reads', [['summary', 'Apprentice-facing summary', 8, 'appr'], ['student_body', 'Apprentice-facing full lesson', 16, 'appr'], ['revision', 'Revision questions (no answers)', 6, 'appr'], ['homework', 'Homework', 6, 'appr'], ['terms', 'Key terms (one per line: - **Term** — definition)', 6, 'appr']]],
      ['Assessment — instructor only', [['suggested_answers', 'Suggested answers', 8, 'priv'], ['rubric', 'Grading rubric', 6, 'priv'], ['private_notes', 'Private instructor notes', 8, 'priv']]]
    ];
    async function lessonEditor(id) {
      const [l, L, settings] = await Promise.all([id === 'new' ? Promise.resolve(null) : q(sb.from('apprentice_lessons').select('*').eq('id', id).maybeSingle()), lessonList(), q(sb.from('office_settings').select('*'))]);
      const S = {}; settings.forEach((s) => { S[s.key] = s.value; });
      if (id !== 'new' && !l) return notFound('That lesson');
      const isNew = id === 'new';
      const x = l || { title: '', unit: 1, code: '', seq: (L.length ? L[L.length - 1].seq + 1 : 1), lesson_status: S.new_lesson_status || 'draft', difficulty: '', rp_duration: '', related_terms: [], related_potions: [] };
      const sections = LESSON_FIELDS.map((sec, si) => '<details class="mo-sec"' + (si === 0 || si === 2 ? ' open' : '') + '><summary>' + esc(sec[0]) + '</summary>' + sec[1].map((f) => fieldT(f[1], f[0], x[f[0]], { rows: f[2], priv: f[3] === 'priv', appr: f[3] === 'appr', wide: true, hint: f[4] })).join('') + '</details>').join('');
      return page({
        title: isNew ? 'Create Lesson' : esc(x.code) + ' · ' + esc(x.title), sub: isNew ? 'A new lesson starts as a draft. Nothing reaches an apprentice until it is Ready and you release it.' : 'Fields marked apprentice-facing are what apprentices read once taught; everything else stays in owner-only columns.', crumbs: [['Curriculum & Lessons', BASE + '/curriculum'], [isNew ? 'Create Lesson' : x.code]],
        actions: isNew ? '' : '<a class="btn ghost small" href="#/apprentices/' + x.id + '">Teaching view</a><a class="btn ghost small" href="' + BASE + '/release?lesson=' + x.id + '">Release…</a>',
        body: '<form id="lsF" class="mo-edit"><div class="mo-edit-main">' + panel('', '<div class="mo-cols">' + fieldI('Lesson title', 'title', x.title, { req: true, wide: true }) + fieldS('Unit', 'unit', [1, 2, 3, 4, 5, 6, 7, 8].map((u) => [u, 'Unit ' + ROMAN[u] + ' · ' + UNITS[u]]), x.unit) + fieldI('Lesson number', 'code', x.code, { req: true, ph: 'e.g. IV.8', max: 12 }) + fieldI('Order', 'seq', x.seq, { type: 'number' }) + fieldI('Difficulty', 'difficulty', x.difficulty) + fieldI('Estimated RP duration', 'rp_duration', x.rp_duration) + '</div>') + sections + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Status', fieldS('Content status', 'lesson_status', LESSON_STATUS, x.lesson_status, { hint: 'Planned and Draft lessons cannot be released. Archived lessons disappear from every apprentice’s syllabus.' }) + '<p class="mo-saved mo-small">' + (isNew ? 'Not yet saved' : 'Saved ' + esc(fmtDT(x.updated_at))) + '</p><div class="mo-bar col"><button class="btn" type="submit">Save lesson</button>' + (isNew ? '' : '<button class="btn danger" type="button" id="lsArch">' + (x.lesson_status === 'archived' ? 'Restore as Draft' : 'Archive lesson') + '</button>') + '</div>' + (!isNew && S.autosave !== false && ['planned', 'draft'].indexOf(x.lesson_status) >= 0 ? '<p class="mo-small">Autosave is on for this draft.</p>' : '')) +
          panel('Links', fieldI('Related glossary terms', 'related_terms', (x.related_terms || []).join(', '), { hint: 'Comma separated.' }) + fieldI('Related potion entries', 'related_potions', (x.related_potions || []).join(', '), { hint: 'Comma separated potion names.' })) + '</div></aside></form>'
      }, () => {
        const f = $('#lsF');
        const collect = () => { const fd = new FormData(f); const row = { title: String(fd.get('title') || '').trim(), unit: Number(fd.get('unit')), code: String(fd.get('code') || '').trim(), seq: Number(fd.get('seq') || 0), difficulty: String(fd.get('difficulty') || ''), rp_duration: String(fd.get('rp_duration') || ''), lesson_status: fd.get('lesson_status'), related_terms: csv(fd.get('related_terms')), related_potions: csv(fd.get('related_potions')), updated_at: new Date().toISOString() }; LESSON_FIELDS.forEach((s) => s[1].forEach((ff) => { row[ff[0]] = String(fd.get(ff[0]) || ''); })); return row; };
        const save = async (auto) => {
          const row = collect();
          if (!row.title || !row.code) { if (!auto) toast('A lesson needs a title and a number.'); return; }
          try {
            if (isNew) { const n = await q(sb.from('apprentice_lessons').insert(row).select('id').single()); toast('Lesson created ✓'); go(BASE + '/lesson/' + n.id); return; }
            await q(sb.from('apprentice_lessons').update(row).eq('id', id)); dirty = false; savedNote((auto ? 'Autosaved ' : 'Saved ') + hhmm()); if (!auto) toast('Saved ✓');
          } catch (e) { toast(/duplicate|unique/i.test(errMsg(e)) ? 'Another lesson already uses that number.' : errMsg(e)); }
        };
        markDirty(f, (!isNew && S.autosave !== false && ['planned', 'draft'].indexOf(x.lesson_status) >= 0) ? () => save(true) : null);
        f.addEventListener('submit', (ev) => { ev.preventDefault(); save(false); });
        twoStep($('#lsArch'), async () => { await q(sb.from('apprentice_lessons').update({ lesson_status: x.lesson_status === 'archived' ? 'draft' : 'archived' }).eq('id', id)); dirty = false; route(); });
      });
    }

    /* ---------- release manager ---------- */
    async function releaseManager() {
      const prm = new URLSearchParams(location.hash.split('?')[1] || '');
      const [L, A] = await Promise.all([lessonList(), apprentices()]);
      const lid = prm.get('lesson') || (L.find((l) => l.lesson_status === 'ready') || L[0] || {}).id;
      const l = L.find((x) => x.id === lid) || L[0];
      const [rv, pr] = l ? await Promise.all([q(sb.from('apprentice_reveals').select('apprentice_id,created_at,release_at').eq('lesson_id', l.id)), q(sb.from('apprentice_progress').select('apprentice_id,status,homework_due').eq('lesson_id', l.id))]) : [[], []];
      const has = {}; rv.forEach((r) => { has[r.apprentice_id] = r; }); const pBy = {}; pr.forEach((p) => { pBy[p.apprentice_id] = p; });
      const pre = prm.get('to');
      const releasable = l && ['ready', 'released'].indexOf(l.lesson_status) >= 0;
      return page({
        title: 'Release Manager', sub: 'Release one lesson to one, some or all apprentices. You see exactly who receives it before anything changes.', crumbs: [['Curriculum & Lessons', BASE + '/curriculum'], ['Release Manager']],
        body: !l ? empty('No lessons.') : panel('', fieldS('Lesson', 'lesson', L.map((x) => [x.id, x.code + ' · ' + x.title + ' (' + label(LESSON_STATUS, x.lesson_status) + ')']), l.id, { wide: true }) +
          (releasable ? '' : '<div class="mo-note warn">This lesson’s content is <b>' + esc(label(LESSON_STATUS, l.lesson_status)) + '</b>. Mark it Ready in the <a href="' + BASE + '/lesson/' + l.id + '">lesson editor</a> before it can be released.</div>') +
          '<div class="mo-table"><table id="rmT"><thead><tr><th><input type="checkbox" id="rmAll" aria-label="Select every active apprentice"></th><th>Apprentice</th><th>Standing</th><th>Current</th></tr></thead><tbody>' +
          A.map((a) => { const r = relOf(!!has[a.id], pBy[a.id], null); return '<tr><td>' + (has[a.id] ? '' : '<input type="checkbox" value="' + a.id + '" data-n="' + esc(nameOf(a)) + '"' + (a.appr_status !== 'active' ? ' disabled' : '') + (pre === a.id ? ' checked' : '') + ' aria-label="Release to ' + esc(nameOf(a)) + '">') + '</td><td>' + esc(nameOf(a)) + '</td><td>' + pill(label(STANDING, a.appr_status)) + '</td><td>' + (has[a.id] && has[a.id].release_at && new Date(has[a.id].release_at) > new Date() ? pill('Scheduled · ' + fmtDT(has[a.id].release_at), 'gold') : relPill(r)) + (pBy[a.id] && pBy[a.id].homework_due ? ' <span class="mo-small">Homework due ' + esc(fmtD(pBy[a.id].homework_due)) + '</span>' : '') + (has[a.id] ? ' <button class="btn tiny ghost" type="button" data-wd="' + a.id + '" data-n="' + esc(nameOf(a)) + '">Withdraw</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          '<div id="rmConfirm"></div><div class="mo-bar"><button class="btn" id="rmGo" type="button"' + (releasable ? '' : ' disabled') + '>Review release…</button></div>')
      }, () => {
        if (!l) return;
        $('select[name=lesson]').addEventListener('change', (e) => { location.hash = BASE + '/release?lesson=' + e.target.value; });
        const all = $('#rmAll'); if (all) all.addEventListener('change', () => $$('#rmT input[value]:not([disabled])').forEach((b) => { b.checked = all.checked; }));
        $('#rmGo').addEventListener('click', () => {
          const sel = $$('#rmT input[value]:checked');
          if (!sel.length) { $('#rmConfirm').innerHTML = '<div class="mo-note warn">Choose at least one apprentice.</div>'; return; }
          $('#rmConfirm').innerHTML = '<div class="mo-note"><p><b>' + esc(l.code + ' · ' + l.title) + '</b> will be released to <b>' + sel.length + '</b> apprentice' + (sel.length === 1 ? '' : 's') + ':</p><ul>' + sel.map((b) => '<li>' + esc(b.dataset.n) + '</li>').join('') + '</ul><p class="mo-small">They will see it as Available. It will not be marked Taught or Completed. No one else is affected.</p><div class="mo-cols"><label class="mo-f"><span>When</span><select id="rmWhen"><option value="now">Release now</option><option value="later">Schedule for a date and time</option></select></label><label class="mo-f" id="rmAtW" hidden><span>Opens to them on</span><input type="datetime-local" id="rmAt"></label><label class="mo-f"><span>Homework due (optional)</span><input type="date" id="rmDue"></label></div><div class="mo-bar"><button class="btn ghost" type="button" id="rmNo">Cancel</button><button class="btn" type="button" id="rmYes">Confirm release</button></div></div>';
          $('#rmWhen').addEventListener('change', (e) => { $('#rmAtW').hidden = e.target.value !== 'later'; $('#rmYes').textContent = e.target.value === 'later' ? 'Confirm schedule' : 'Confirm release'; });
          $('#rmNo').addEventListener('click', () => { $('#rmConfirm').innerHTML = ''; });
          $('#rmYes').addEventListener('click', async (e) => {
            e.target.disabled = true;
            const later = $('#rmWhen').value === 'later', atV = $('#rmAt').value, due = $('#rmDue').value;
            if (later && (!atV || new Date(atV) <= new Date())) { toast('Choose a date and time in the future.'); e.target.disabled = false; return; }
            const o = later ? { at: new Date(atV).toISOString() } : { now: true }; if (due) o.due = due;
            try { for (const b of sel) await setRelation(b.value, l, 'available', b.dataset.n, o); toast(later ? 'Scheduled ✓ It opens to them on ' + fmtDT(o.at) + '.' : 'Released to ' + sel.length + ' ✓'); route(); } catch (er) { toast(errMsg(er)); route(); }
          });
        });
        $$('[data-wd]').forEach((b) => twoStep(b, async () => { await setRelation(b.dataset.wd, l, 'locked', b.dataset.n); toast('Withdrawn ✓'); route(); }));
      });
    }

    /* ---------- assignments & assessments ---------- */
    async function assessments() {
      const [AS, W, A, L, gh] = await Promise.all([q(sb.from('assignments').select('*').order('created_at', { ascending: false })), q(sb.from('assignment_work').select('assignment_id,status')), apprentices(), lessonList(), q(sb.from('grade_history').select('*').order('created_at', { ascending: false }).limit(25))]);
      const lBy = {}; L.forEach((l) => { lBy[l.id] = l; }); const by = {}; A.forEach((a) => { by[a.id] = a; });
      const act = A.filter((a) => a.appr_status === 'active');
      return page({
        title: 'Assignments &amp; Assessments', sub: 'Set work here and review it in <a href="' + BASE + '/reviews">Pending Reviews</a>. Grades use O · E · A · P · D · T and are never awarded automatically.', crumbs: [['Assignments & Assessments']],
        body: '<div class="mo-grid2"><div>' + panel('Assignments', AS.length ? '<div class="mo-table"><table><thead><tr><th>Assignment</th><th>Lesson</th><th>Due</th><th>Set to</th><th>Waiting</th><th>Done</th></tr></thead><tbody>' + AS.map((x) => { const w = W.filter((y) => y.assignment_id === x.id); return '<tr><td><a href="' + BASE + '/assignment/' + x.id + '">' + esc(x.title) + '</a></td><td>' + esc(lBy[x.lesson_id] ? lBy[x.lesson_id].code : '—') + '</td><td>' + esc(x.due_on ? fmtD(x.due_on) : '—') + '</td><td>' + w.length + '</td><td>' + w.filter((y) => ['submitted', 'under_review'].indexOf(y.status) >= 0).length + '</td><td>' + w.filter((y) => y.status === 'completed').length + '</td></tr>'; }).join('') + '</tbody></table></div>' : empty('No assignments yet.')) +
          panel('Recent grades', gh.length ? '<ul class="mo-act">' + gh.map((g) => '<li><time>' + esc(fmtDT(g.created_at)) + '</time><a href="' + BASE + '/a/' + g.apprentice_id + '/record">' + esc(nameOf(by[g.apprentice_id])) + ' — ' + esc(g.label || g.kind) + ': ' + esc((g.previous_grade ? g.previous_grade + ' → ' : '') + (g.grade || 'cleared')) + '</a></li>').join('') + '</ul>' : empty('No grades recorded yet.')) + '</div><div>' +
          panel('Set a new assignment', '<form id="asF" class="mo-form">' + fieldI('Title', 'title', '', { req: true, max: 200, wide: true }) + fieldT('Brief (they see this)', 'brief', '', { rows: 7, wide: true }) + '<div class="mo-cols">' + fieldS('Related lesson', 'lesson_id', L.map((l) => [l.id, l.code + ' · ' + l.title]), '', { blank: '— None —' }) + fieldI('Due', 'due_on', '', { type: 'date' }) + '</div><fieldset class="mo-who"><legend>Set to</legend>' + (act.length ? act.map((a) => '<label class="mo-check"><input type="checkbox" name="who" value="' + a.id + '"> ' + esc(nameOf(a)) + '</label>').join('') : empty('No active apprentices.')) + '</fieldset><p class="mo-msg" id="asMsg"></p><div class="mo-bar"><button class="btn" type="submit">Set assignment</button></div></form>') + '</div></div>'
      }, () => {
        $('#asF').addEventListener('submit', async (ev) => {
          ev.preventDefault(); const fd = new FormData(ev.target); const who = fd.getAll('who');
          if (!who.length) { $('#asMsg').textContent = 'Choose at least one apprentice.'; return; }
          try { const x = await q(sb.from('assignments').insert({ title: String(fd.get('title')).trim(), brief: String(fd.get('brief') || ''), lesson_id: fd.get('lesson_id') || null, due_on: fd.get('due_on') || null }).select('id').single()); await q(sb.from('assignment_work').insert(who.map((w) => ({ assignment_id: x.id, apprentice_id: w })))); toast('Assignment set ✓'); go(BASE + '/assignment/' + x.id); } catch (e) { $('#asMsg').textContent = errMsg(e); }
        });
      });
    }
    async function assignment(aid) {
      const [x, W, A, L] = await Promise.all([q(sb.from('assignments').select('*').eq('id', aid).maybeSingle()), q(sb.from('assignment_work').select('*').eq('assignment_id', aid)), apprentices(), lessonList()]);
      if (!x) return notFound('That assignment');
      const by = {}; A.forEach((a) => { by[a.id] = a; }); const set = new Set(W.map((w) => w.apprentice_id));
      const others = A.filter((a) => a.appr_status === 'active' && !set.has(a.id));
      return page({
        title: esc(x.title), sub: (x.due_on ? 'Due ' + esc(fmtD(x.due_on)) : 'No due date'), crumbs: [['Assignments & Assessments', BASE + '/assessments'], [x.title]],
        body: '<div class="mo-grid2"><div>' + panel('Answers', W.length ? '<div class="mo-table"><table><thead><tr><th>Apprentice</th><th>Status</th><th>Grade</th><th>Revisions</th><th></th></tr></thead><tbody>' + W.map((w) => '<tr><td>' + esc(nameOf(by[w.apprentice_id])) + '</td><td>' + pill(label(WSTAT, w.status)) + '</td><td>' + gpill(w.grade) + '</td><td>' + w.revisions + '</td><td><a class="btn small" href="' + BASE + '/work/' + w.id + '">Review</a></td></tr>').join('') + '</tbody></table></div>' : empty('Not set to anyone.')) +
          (others.length ? panel('Also set to', '<form id="adF" class="mo-inline">' + fieldS('Apprentice', 'who', others.map((a) => [a.id, nameOf(a)]), '') + '<button class="btn ghost" type="submit">Add</button></form>') : '') + '</div><div>' +
          panel('Edit', '<form id="aeF" class="mo-form">' + fieldI('Title', 'title', x.title, { req: true, wide: true }) + fieldT('Brief', 'brief', x.brief, { rows: 8, wide: true }) + '<div class="mo-cols">' + fieldS('Related lesson', 'lesson_id', L.map((l) => [l.id, l.code + ' · ' + l.title]), x.lesson_id, { blank: '— None —' }) + fieldI('Due', 'due_on', x.due_on || '', { type: 'date' }) + '</div><div class="mo-bar"><button class="btn danger" type="button" id="aeDel">Delete assignment and answers</button><button class="btn" type="submit">Save</button></div></form>') + '</div></div>'
      }, () => {
        const ad = $('#adF'); if (ad) ad.addEventListener('submit', async (ev) => { ev.preventDefault(); try { await q(sb.from('assignment_work').insert({ assignment_id: aid, apprentice_id: new FormData(ev.target).get('who') })); toast('Added ✓'); route(); } catch (e) { toast(errMsg(e)); } });
        $('#aeF').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('assignments').update({ title: String(fd.get('title')).trim(), brief: String(fd.get('brief') || ''), lesson_id: fd.get('lesson_id') || null, due_on: fd.get('due_on') || null, updated_at: new Date().toISOString() }).eq('id', aid)); toast('Saved ✓'); route(); } catch (e) { toast(errMsg(e)); } });
        twoStep($('#aeDel'), async () => { await q(sb.from('assignments').delete().eq('id', aid)); toast('Deleted'); go(BASE + '/assessments'); });
      });
    }

    async function reviewPage(o) {
      const [A, hist, cdefs] = await Promise.all([q(sb.from('profiles').select('id,username,display_name').eq('id', o.apprenticeId).maybeSingle()), o.histKind ? q(sb.from('submission_history').select('*').eq('ref_id', o.id).order('created_at')) : Promise.resolve([]), q(sb.from('comp_defs').select('*').order('sort'))]);
      const subs = hist.filter((h) => h.event === 'submitted'); const prev = subs.slice(0, -1);
      const fb = hist.filter((h) => h.event === 'reviewed' && h.feedback);
      return page({
        title: o.title, sub: esc(nameOf(A)) + (o.when ? ' · ' + esc(fmtDT(o.when)) : ''), crumbs: [['Pending Reviews', BASE + '/reviews'], [nameOf(A), BASE + '/a/' + o.apprenticeId], [o.crumb]],
        body: '<div class="mo-edit"><div class="mo-edit-main">' + (o.brief ? panel('The task', md(o.brief)) : '') + panel('Submission', o.content) +
          (prev.length ? panel('Previous submissions (' + prev.length + ')', prev.slice().reverse().map((h) => '<details class="mo-sec"><summary>Submitted ' + esc(fmtDT(h.created_at)) + '</summary>' + md(h.answer) + '</details>').join('')) : '') +
          (fb.length ? panel('Earlier feedback', fb.slice().reverse().map((h) => '<div class="mo-letter mine"><p class="mo-meta">' + esc(fmtDT(h.created_at)) + ' · ' + esc(label(NSTAT.concat(WSTAT), h.status)) + (h.grade ? ' · ' + esc(h.grade) : '') + '</p>' + md(h.feedback) + '</div>').join('')) : '') + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Your review', '<form id="rvF" class="mo-form">' + o.fields + fieldT(o.fbLabel || 'Feedback (they see this)', 'feedback', o.feedback, { rows: 7, wide: true, hint: 'Earlier feedback is kept when they resubmit.' }) +
            (o.grade !== undefined ? fieldS('Grade', 'grade', GRADES.map((g) => [g[0], g[0] + ' · ' + g[1]]), o.grade, { blank: '— Not graded —' }) + fieldI('Reason for the grade (kept in the grade history)', 'why', '', {}) : '') +
            '<details class="mo-sec"><summary>Link to a competency (optional)</summary>' + fieldS('Competency', 'comp', cdefs.map((d) => [d.key, d.name]), '', { blank: '— None —' }) + fieldS('Level demonstrated', 'lvl', LEVELS.slice(1), 'developing') + '</details>' +
            '<div class="mo-bar col"><button class="btn" type="submit">Save review</button></div></form>') + '</div></aside></div>'
      }, () => {
        $('#rvF').addEventListener('submit', async (ev) => {
          ev.preventDefault(); const fd = new FormData(ev.target);
          try {
            await o.save(fd); badgeCache = null;
            if (fd.get('why') && o.grade !== undefined) { const g = await q(sb.from('grade_history').select('id').eq('ref_id', String(o.id)).order('created_at', { ascending: false }).limit(1)); if (g[0]) await q(sb.from('grade_history').update({ explanation: String(fd.get('why')) }).eq('id', g[0].id)); }
            if (fd.get('comp')) await q(sb.from('apprentice_competency').upsert({ apprentice_id: o.apprenticeId, comp_key: fd.get('comp'), level: fd.get('lvl'), updated_at: new Date().toISOString() }, { onConflict: 'apprentice_id,comp_key' }));
            toast('Review saved ✓ They can see your feedback.'); route();
          } catch (e) { toast(errMsg(e)); }
        });
      });
    }
    async function reviewWork(id) {
      const w = await q(sb.from('assignment_work').select('*, assignments(*)').eq('id', id).maybeSingle());
      if (!w) return notFound('That submission');
      const x = w.assignments || {};
      return reviewPage({ id, apprenticeId: w.apprentice_id, histKind: true, title: esc(x.title || 'Assignment'), crumb: x.title || 'Assignment', when: w.submitted_at, brief: x.brief,
        content: '<p>' + pill(label(WSTAT, w.status)) + (w.revisions ? ' ' + pill('Revised ' + w.revisions + '×') : '') + '</p>' + (w.answer ? md(w.answer) : empty('Nothing written yet.')),
        fields: fieldS('Status', 'status', WSTAT, w.status, { hint: 'Revision Required lets them revise and resubmit; earlier answers are kept.' }), feedback: w.feedback, grade: w.grade,
        save: (fd) => q(sb.from('assignment_work').update({ status: fd.get('status'), grade: fd.get('grade') || null, feedback: String(fd.get('feedback') || ''), reviewed_at: new Date().toISOString() }).eq('id', id)) });
    }
    async function reviewHomework(id) {
      const n = await q(sb.from('apprentice_notebook').select('*').eq('id', id).maybeSingle());
      if (!n || n.kind !== 'homework') return notFound('That homework');
      const l = await q(sb.from('apprentice_lessons').select('code,title,homework').eq('id', n.lesson_id).maybeSingle());
      return reviewPage({ id, apprenticeId: n.apprentice_id, histKind: true, title: 'Homework · ' + esc(l ? l.code + ' ' + l.title : ''), crumb: 'Homework ' + (l ? l.code : ''), when: n.handed_in_at, brief: l && l.homework,
        content: '<p>' + pill(label(NSTAT, n.status)) + '</p>' + (n.body ? md(n.body) : empty('Nothing written.')),
        fields: fieldS('Status', 'status', NSTAT.slice(1), n.status === 'draft' ? 'handed_in' : n.status), feedback: n.reply, fbLabel: 'Reply (they see this)', grade: n.grade,
        save: (fd) => q(sb.from('apprentice_notebook').update({ status: fd.get('status'), grade: fd.get('grade') || null, reply: String(fd.get('feedback') || ''), replied_at: new Date().toISOString() }).eq('id', id)) });
    }
    const RF = [['question', 'Research question'], ['hypothesis', 'Hypothesis'], ['materials', 'Ingredients and equipment'], ['method', 'Method'], ['observations', 'Observations'], ['results', 'Results'], ['analysis', 'Analysis'], ['conclusion', 'Conclusion'], ['further_questions', 'Further questions']];
    async function reviewResearch(id) {
      const r = await q(sb.from('research_entries').select('*').eq('id', id).maybeSingle());
      if (!r) return notFound('That research report');
      return reviewPage({ id, apprenticeId: r.apprentice_id, title: esc(r.title || 'Untitled investigation'), crumb: 'Research report', when: r.submitted_at,
        content: RF.map((f) => '<h3>' + f[1] + '</h3>' + (r[f[0]] ? md(r[f[0]]) : '<p class="mo-small">Not recorded.</p>')).join(''),
        fields: fieldS('Status', 'status', RSTAT, r.status) + fieldS('Outcome (your judgement)', 'outcome', ROUT, r.outcome) + '<label class="mo-check"><input type="checkbox" name="approved"' + (r.approved ? ' checked' : '') + '> Approved</label>', feedback: r.annotation, fbLabel: 'Annotation (they see this)', grade: r.grade,
        save: (fd) => q(sb.from('research_entries').update({ status: fd.get('status'), outcome: fd.get('outcome'), approved: !!fd.get('approved'), grade: fd.get('grade') || null, annotation: String(fd.get('feedback') || ''), reviewed_at: new Date().toISOString() }).eq('id', id)) });
    }
    const BF = [['ingredients', 'Ingredients used'], ['preparation', 'Preparation'], ['stirring', 'Stirring'], ['heat', 'Heat'], ['reactions', 'What happened during the brewing'], ['appearance', 'What they observed: colour and consistency'], ['mistakes', 'What went wrong or right'], ['explanation', 'Their explanation of the outcome'], ['differently', 'What they would do differently']];
    async function reviewLedger(id) {
      const b = await q(sb.from('brew_ledger').select('*').eq('id', id).maybeSingle());
      if (!b) return notFound('That ledger entry');
      return reviewPage({ id, apprenticeId: b.apprentice_id, title: esc(b.potion || 'A brew'), crumb: 'Brewing Ledger', when: b.brewed_on,
        content: '<p>' + pill('Their outcome: ' + label(BOUT, b.outcome)) + ' ' + esc(fmtD(b.brewed_on)) + '</p>' + BF.map((f) => '<h3>' + f[1] + '</h3>' + (b[f[0]] ? md(b[f[0]]) : '<p class="mo-small">Not recorded.</p>')).join(''),
        fields: fieldS('Status', 'status', BSTAT, b.status) + fieldS('Outcome (correct it if needed)', 'outcome', BOUT, b.outcome), feedback: b.feedback,
        save: (fd) => q(sb.from('brew_ledger').update({ status: fd.get('status'), outcome: fd.get('outcome'), feedback: String(fd.get('feedback') || '') }).eq('id', id)) });
    }

    async function progress() {
      const [{ A, info }, comps, seals] = await Promise.all([academicIndex(), q(sb.from('apprentice_competency').select('apprentice_id,level')), q(sb.from('apprentice_seals').select('apprentice_id'))]);
      return page({
        title: 'Academic Progress', sub: 'Across the whole apprenticeship. Open an apprentice for their full record.', crumbs: [['Academic Progress']],
        body: panel('', A.length ? '<div class="mo-table"><table><thead><tr><th>Apprentice</th><th>Available</th><th>Taught</th><th>Completed</th><th>Submitted</th><th>Assessed</th><th>Competencies shown</th><th>Research milestones</th><th>Seals</th><th></th></tr></thead><tbody>' +
          A.map((a) => { const i = info[a.id]; return '<tr><td><b>' + esc(nameOf(a)) + '</b><br><span class="mo-small">' + esc(label(STANDING, a.appr_status)) + '</span></td><td>' + i.available + '</td><td>' + i.taught + '</td><td>' + i.completed + '</td><td>' + i.submitted + '</td><td>' + i.assessed + '</td><td>' + comps.filter((x) => x.apprentice_id === a.id && x.level !== 'not_assessed').length + ' / 10</td><td>' + i.research + '</td><td>' + seals.filter((x) => x.apprentice_id === a.id).length + '</td><td><a class="btn small" href="' + BASE + '/a/' + a.id + '/record">Record</a></td></tr>'; }).join('') + '</tbody></table></div>' : empty('No apprentices yet.'))
      });
    }

    async function letters(aid) {
      const showArch = /archived=1/.test(location.hash);
      const [A, lets] = await Promise.all([apprentices(), q(sb.from('letters').select('apprentice_id,from_owner,read_at,created_at,subject,archived').order('created_at', { ascending: false }))]);
      const conv = A.map((a) => { const mine = lets.filter((l) => l.apprentice_id === a.id && (showArch || !l.archived)); return { a, last: mine[0], unread: mine.filter((l) => !l.from_owner && !l.read_at).length }; }).sort((x, y) => (y.unread - x.unread) || String(y.last ? y.last.created_at : '').localeCompare(String(x.last ? x.last.created_at : '')));
      const selA = A.find((a) => a.id === aid);
      const thread = selA ? await letterThread(selA, showArch) : null;
      return page({
        title: 'Correspondence', sub: 'Each conversation is private to its apprentice.', crumbs: [['Correspondence', BASE + '/letters']].concat(selA ? [[nameOf(selA)]] : []),
        body: '<div class="mo-desk"><aside class="mo-convs"><div class="mo-tools"><select id="cvF" aria-label="Filter"><option value="">All conversations</option><option value="unread">Unread only</option></select></div><ul>' + conv.map((x) => '<li data-u="' + (x.unread ? 1 : 0) + '"><a href="' + BASE + '/letters/' + x.a.id + (showArch ? '?archived=1' : '') + '"' + (selA && selA.id === x.a.id ? ' class="on"' : '') + '><b>' + esc(nameOf(x.a)) + '</b>' + (x.unread ? '<i>' + x.unread + '</i>' : '') + '<span>' + (x.last ? esc((x.last.from_owner ? 'You: ' : '') + (x.last.subject || 'A letter')) + ' · ' + esc(fmtD(x.last.created_at)) : 'No letters yet') + '</span></a></li>').join('') + '</ul></aside><div class="mo-convmain">' + (thread ? thread.body : empty('Choose a conversation.')) + '</div></div>'
      }, () => { $('#cvF').addEventListener('change', (e) => { $$('.mo-convs li').forEach((li) => { li.hidden = e.target.value === 'unread' && li.dataset.u !== '1'; }); }); if (thread && thread.after) thread.after(); });
    }

    /* =================================================================
       THE APOTHECARY
    ================================================================= */
    const pubPill = (s) => pill(label(PUB, s), s === 'published' ? 'ok' : s === 'archived' ? '' : 'warn');
    const visShort = { public: 'Public', apprentices: 'All apprentices', selected: 'Selected', owner: 'Owner only' };
    async function compendium() {
      const P = await potionList();
      const recent = P.slice().sort((x, y) => (x.updated_at < y.updated_at ? 1 : -1)).slice(0, 5);
      return page({
        title: 'Potion table', sub: P.length + ' entries, as a table. This is the same list as <a href="#/apothecary">the Apothecary</a>, which shows them as cards.', crumbs: [['The Apothecary', '#/apothecary'], ['Table view']],
        actions: '<a class="btn" href="' + BASE + '/potion/new">＋ Create potion</a>',
        body: panel('', '<div class="mo-tools"><input type="search" id="pcQ" placeholder="Search names, effects, ingredients" aria-label="Search potions"><select id="pcC" aria-label="Classification"><option value="">Any classification</option>' + CLASSES.map((x) => '<option>' + x + '</option>').join('') + '</select><select id="pcR" aria-label="Research status"><option value="">Any research status</option>' + opt(RES, '') + '</select><select id="pcP" aria-label="Publication"><option value="">Any publication status</option>' + opt(PUB, '') + '</select><select id="pcH" aria-label="Historical status"><option value="">Any historical status</option>' + opt(HISTO.map((h) => [h[0] || '__none', h[1]]), '') + '<option value="__review">Needs historical review</option></select><select id="pcO" aria-label="Sort"><option value="name">A–Z</option><option value="upd">Recently edited</option></select></div>' +
            '<p class="mo-small">Recently edited: ' + recent.map((p) => '<a href="' + BASE + '/potion/' + p.id + '">' + esc(p.name) + '</a>').join(' · ') + '</p>' +
            '<div class="mo-table"><table id="pcT"><thead><tr><th>Potion</th><th>Classification</th><th>Designation</th><th>Historical (1890)</th><th>Intended effect</th><th>Difficulty</th><th>Research</th><th>Publication</th><th>Access</th><th>Updated</th></tr></thead><tbody>' +
            P.map((p) => '<tr data-s="' + esc((p.name + ' ' + (p.alt_names || '') + ' ' + (p.effect || '') + ' ' + (p.ingredients || '')).toLowerCase()) + '" data-c="' + esc([p.category].concat(p.secondary_classes || []).join('|')) + '" data-r="' + p.research_status + '" data-p="' + p.pub_status + '" data-h="' + esc(p.tier || '__none') + '" data-rv="' + (!p.hist_reviewed && p.tier !== 'Confirmed' ? '1' : '') + '" data-n="' + esc(p.name.toLowerCase()) + '" data-u="' + esc(p.updated_at) + '"><td><a href="' + BASE + '/potion/' + p.id + '"><b>' + esc(p.name) + '</b></a></td><td>' + esc(p.category || '—') + ((p.secondary_classes || []).length ? '<span class="mo-small"> + ' + esc(p.secondary_classes.join(', ')) + '</span>' : '') + '</td><td>' + pill(p.designation || 'Canon', 'des-' + String(p.designation || 'canon').toLowerCase()) + '</td><td class="mo-small">' + esc(label(HISTO, p.tier || '')) + (!p.hist_reviewed && p.tier !== 'Confirmed' ? ' ' + pill('review', 'warn') : '') + '</td><td class="mo-small">' + esc(String(p.effect || '').slice(0, 80)) + '</td><td>' + esc(p.difficulty || '—') + '</td><td>' + esc(label(RES, p.research_status)) + '</td><td>' + pubPill(p.pub_status) + '</td><td>' + esc(visShort[p.visibility]) + '</td><td class="mo-small">' + esc(fmtD(p.updated_at)) + '</td></tr>').join('') + '</tbody></table></div><p class="mo-empty" id="pcNone" hidden>No potion matches.</p>')
      }, () => {
        const f = () => { const v = $('#pcQ').value.trim().toLowerCase(), cl = $('#pcC').value, r = $('#pcR').value, p = $('#pcP').value, h = $('#pcH').value; let any = false; $$('#pcT tr[data-s]').forEach((tr) => { const ok = (!v || tr.dataset.s.indexOf(v) >= 0) && (!cl || tr.dataset.c.split('|').indexOf(cl) >= 0) && (!r || tr.dataset.r === r) && (!p || tr.dataset.p === p) && (!h || (h === '__review' ? tr.dataset.rv === '1' : tr.dataset.h === h)); tr.hidden = !ok; any = any || ok; }); $('#pcNone').hidden = any; };
        ['#pcQ', '#pcC', '#pcR', '#pcP', '#pcH'].forEach((s) => $(s).addEventListener('input', f));
        $('#pcO').addEventListener('change', (e) => { const tb = $('#pcT tbody'); const rows = $$('tr', tb); rows.sort((x, y) => e.target.value === 'upd' ? (x.dataset.u < y.dataset.u ? 1 : -1) : x.dataset.n.localeCompare(y.dataset.n)); rows.forEach((r) => tb.appendChild(r)); });
      });
    }
    function parseIngredientText(t) {
      return String(t || '').split(/[,;\n]/).map((s) => s.trim()).filter(Boolean).map((s) => { const m = s.match(/^(.*?)\s+[x×]\s*([\d.\/]+)\s*$/i); return { name: m ? m[1].trim() : s, quantity: m ? m[2].trim() : '', unit: '', preparation: '', role: '', substitutes: '', notes: '' }; });
    }
    const linesToText = (lines) => lines.filter((l) => l.name && l.name.trim()).map((l) => l.name.trim() + (l.quantity ? ' x' + l.quantity + (l.unit ? ' ' + l.unit : '') : '')).join(', ');
    const STEP_FIELDS = [['title', 'Stage title (optional)'], ['heat', 'Heat'], ['stir_dir', 'Stirring direction'], ['stir_count', 'Stirring count'], ['duration', 'Duration'], ['colour', 'Expected colour'], ['consistency', 'Expected consistency'], ['reaction', 'Expected reaction'], ['warning', 'Warning']];
    async function potionEditor(id) {
      const isNew = id === 'new';
      const [p, A, acc, P, ING, projects, versions, exps, lex, revs, settings] = await Promise.all([
        isNew ? Promise.resolve(null) : q(sb.from('spells').select('*').eq('id', id).eq('kind', 'Potion').maybeSingle()),
        apprentices(), isNew ? Promise.resolve([]) : q(sb.from('potion_access').select('apprentice_id').eq('spell_id', id)), potionList(),
        q(sb.from('ingredients').select('id,name').order('name')),
        q(sb.from('research_projects').select('id,title,status,spell_ids')), isNew ? Promise.resolve([]) : q(sb.from('formula_versions').select('id,potion_name,version,status').eq('spell_id', id)),
        isNew ? Promise.resolve([]) : q(sb.from('lab_experiments').select('id,title,outcome,experiment_date').eq('spell_id', id)),
        q(sb.from('lexicon').select('id,term,potions')),
        isNew ? Promise.resolve([]) : q(sb.from('spell_revisions').select('id,saved_at,snapshot').eq('spell_id', id).order('saved_at', { ascending: false }).limit(25)),
        q(sb.from('office_settings').select('*'))
      ]);
      if (!isNew && !p) return notFound('That potion');
      const S = {}; settings.forEach((s) => { S[s.key] = s.value; });
      const x = p || { name: '', alt_names: '', category: 'Draught', secondary_classes: [], designation: 'Original', difficulty: '', research_status: 'under_research', pub_status: 'draft', visibility: S.new_potion_visibility || 'owner', ingredient_lines: [], steps: [], related_lessons: [] };
      let lines = (x.ingredient_lines && x.ingredient_lines.length) ? x.ingredient_lines : parseIngredientText(x.ingredients);
      if (!lines.length) lines = [{}];
      let steps = (x.steps && x.steps.length) ? x.steps : [];
      const has = new Set(acc.map((y) => y.apprentice_id));
      const myProjects = projects.filter((r) => (r.spell_ids || []).map(String).indexOf(String(id)) >= 0);
      const baseName = String(x.name || '').split(' — ')[0].toLowerCase();
      const myLex = lex.filter((t) => baseName && (t.potions || []).some((n) => n.toLowerCase() === baseName));
      const lineRow = (l) => '<tr><td><input data-k="name" value="' + esc(l.name || '') + '" list="moIng" placeholder="Ingredient" aria-label="Ingredient"></td><td><input data-k="quantity" value="' + esc(l.quantity || '') + '" class="sm" aria-label="Quantity"></td><td><input data-k="unit" value="' + esc(l.unit || '') + '" class="sm" aria-label="Unit"></td><td><input data-k="preparation" value="' + esc(l.preparation || '') + '" aria-label="Preparation"></td><td><input data-k="role" value="' + esc(l.role || '') + '" aria-label="Magical contribution"></td><td><input data-k="substitutes" value="' + esc(l.substitutes || '') + '" aria-label="Substitutes"></td><td><input data-k="notes" value="' + esc(l.notes || '') + '" aria-label="Notes"></td><td class="mo-nowrap"><button type="button" class="btn tiny ghost" data-mv="-1" aria-label="Move up">↑</button><button type="button" class="btn tiny ghost" data-mv="1" aria-label="Move down">↓</button><button type="button" class="btn tiny danger" data-rm aria-label="Remove">✕</button></td></tr>';
      const stepRow = (s, i) => '<li class="mo-step"><div class="mo-step-h"><b>Step ' + (i + 1) + '</b><span><button type="button" class="btn tiny ghost" data-mv="-1" aria-label="Move step up">↑</button><button type="button" class="btn tiny ghost" data-mv="1" aria-label="Move step down">↓</button><button type="button" class="btn tiny danger" data-rm aria-label="Remove step">✕</button></span></div><textarea data-k="instruction" rows="2" placeholder="Instruction" aria-label="Instruction">' + esc(s.instruction || '') + '</textarea><div class="mo-step-g">' + STEP_FIELDS.map((k) => '<label><span>' + k[1] + '</span><input data-k="' + k[0] + '" value="' + esc(s[k[0]] || '') + '"></label>').join('') + '</div></li>';
      const P2 = P.filter((y) => String(y.id) !== String(id));
      return page({
        title: isNew ? 'Create Potion' : esc(x.name), sub: isNew ? 'A new entry starts as a private draft. Nothing is published until you publish it.' : esc(x.category || '') + ' · ' + esc(x.designation || '') + ' · ' + esc(label(PUB, x.pub_status)) + ' · last saved ' + esc(fmtDT(x.updated_at)), crumbs: [['The Apothecary'], ['Potion Compendium', BASE + '/potions'], [isNew ? 'Create Potion' : x.name]],
        body: '<datalist id="moIng">' + ING.map((i) => '<option value="' + esc(i.name) + '">').join('') + '</datalist><datalist id="moDiff"><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option>Master</option></datalist><form id="ptF" class="mo-edit"><div class="mo-edit-main">' +
          '<details class="mo-sec" open><summary>A · General information</summary><div class="mo-cols">' + fieldI('Name', 'name', x.name, { req: true, wide: true }) + fieldI('Alternative names', 'alt_names', x.alt_names) + fieldI('Difficulty', 'difficulty', x.difficulty, { list: 'moDiff' }) + '</div>' +
            fieldT('Description', 'description', x.description, { rows: 4, wide: true }) + fieldT('Intended purpose', 'purpose', x.purpose, { rows: 3, wide: true }) + fieldT('Historical notes and relevant dates', 'history', x.history, { rows: 3, wide: true }) + '</details>' +
          '<details class="mo-sec" open><summary>B · Ingredients</summary><p class="mo-small">Type ingredients as you would write them. Suggestions come from Ingredient Knowledge, but nothing has to exist there first, and only the name is needed.</p><div class="mo-table"><table class="mo-lines"><thead><tr><th>Ingredient</th><th>Qty</th><th>Unit</th><th>Preparation</th><th>Magical contribution</th><th>Substitutes</th><th>Notes</th><th></th></tr></thead><tbody id="ptLines">' + lines.map(lineRow).join('') + '</tbody></table></div><button type="button" class="btn tiny ghost" id="ptAddL">＋ Add ingredient</button></details>' +
          '<details class="mo-sec" open><summary>C · Brewing procedure</summary>' + fieldT('Written method', 'body', x.body, { rows: 4, wide: true, hint: 'The method as prose. Optional if you use the steps below.' }) + '<p class="mo-small">Structured steps (optional). Fill only what matters; reorder with the arrows.</p><ol id="ptSteps" class="mo-steps">' + steps.map(stepRow).join('') + '</ol><button type="button" class="btn tiny ghost" id="ptAddS">＋ Add step</button>' + fieldI('Brewing time', 'brew_time', x.brew_time) + '</details>' +
          '<details class="mo-sec" open><summary>D · Properties</summary><div class="mo-cols">' + fieldI('Final appearance', 'appearance', x.appearance) + fieldI('Colour', 'colour', x.colour) + fieldI('Consistency', 'consistency', x.consistency) + fieldI('Scent', 'scent', x.scent) + fieldI('Duration of effect', 'duration', x.duration) + '</div>' + fieldT('Intended effects', 'effect', x.effect, { rows: 3, wide: true }) + fieldT('Limitations', 'limitations', x.limitations, { rows: 2, wide: true }) + fieldT('Possible complications and warnings', 'side_effects', x.side_effects, { rows: 3, wide: true }) + fieldT('Storage conditions', 'storage', x.storage, { rows: 2, wide: true }) + fieldT('Known incompatibilities', 'incompatibilities', x.incompatibilities, { rows: 2, wide: true }) + '</details>' +
          '<details class="mo-sec" open><summary>E · Evidence &amp; alchemical explanation</summary><p class="mo-small">Say how well each part is established. A potion can be canon while its recipe is original RP material. Readers see these labels and notes beside each section.</p><div class="mo-table"><table class="mo-evid"><thead><tr><th>Part</th><th>Evidence</th><th>Note for readers</th></tr></thead><tbody>' + EPARTS.map((pt) => { const e2 = (x.evidence || {})[pt[0]] || {}; return '<tr data-ev="' + pt[0] + '"><td><b>' + pt[1] + '</b>' + (e2.seeded ? '<br><span class="mo-small">from your earlier note</span>' : '') + '</td><td><select data-k="status" aria-label="Evidence for ' + pt[1] + '">' + opt(EVID, e2.status || '') + '</select></td><td><input data-k="note" maxlength="240" value="' + esc(e2.note || '') + '" aria-label="Note for ' + pt[1] + '"></td></tr>'; }).join('') + '</tbody></table></div>' +
            fieldT('Alchemical explanation', 'explanation', x.explanation, { rows: 5, wide: true, appr: true, hint: 'Why the formulation is believed to work. Shown to readers as section V. Leave empty rather than guess.' }) + '</details>' +
          '<details class="mo-sec"><summary>F · Research &amp; references</summary>' + fieldT('Source material', 'sources', x.sources, { rows: 2, wide: true }) + fieldT('Canon references', 'canon_refs', x.canon_refs, { rows: 2, wide: true }) + fieldT('Theoretical explanation', 'theory', x.theory, { rows: 4, wide: true, priv: true }) + fieldT('Research notes for apprentices', 'research_notes', x.research_notes, { rows: 3, wide: true, appr: true }) + fieldT('Private notes', 'notes', x.notes, { rows: 4, wide: true, priv: true }) +
            fieldI('Related lessons (codes)', 'related_lessons', (x.related_lessons || []).join(', '), { hint: 'e.g. I.1, VI.1' }) +
            '<h3>Related research</h3>' + (myProjects.length || versions.length || exps.length ? '<ul class="mo-list">' + myProjects.map((r) => '<li>Project: <a href="' + BASE + '/project/' + r.id + '">' + esc(r.title || 'Untitled') + '</a> ' + pill(label(PSTAT, r.status)) + '</li>').join('') + versions.map((v) => '<li>Formulation: <a href="' + BASE + '/formula/' + v.id + '">' + esc(v.potion_name + ' ' + v.version) + '</a> ' + pill(label(VSTAT, v.status)) + '</li>').join('') + exps.map((e) => '<li>Experiment: <a href="' + BASE + '/experiment/' + e.id + '">' + esc(e.title || 'Untitled') + '</a> ' + esc(fmtD(e.experiment_date)) + '</li>').join('') + '</ul>' : '<p class="mo-small">No research linked yet. Link this potion from a project or formulation in the Research Laboratory.</p>') +
            (x.source_version_id ? '<p class="mo-small">Created from a <a href="' + BASE + '/formula/' + x.source_version_id + '">research formulation</a>. Later research edits do not change this entry.</p>' : '') +
            '<h3>Related glossary entries</h3>' + (myLex.length ? '<p>' + myLex.map((t) => '<a href="' + BASE + '/term/' + t.id + '">' + esc(t.term) + '</a>').join(' · ') + '</p>' : '<p class="mo-small">None. Add this potion’s name to a Lexicon entry to link it.</p>') + '</details>' +
          '<details class="mo-sec"><summary>Change history' + (revs.length ? ' (' + revs.length + ')' : '') + '</summary>' + (revs.length ? '<ul class="mo-act">' + revs.map((r) => '<li><time>' + esc(fmtDT(r.saved_at)) + '</time><span>' + esc(label(PUB, r.snapshot.pub_status)) + ' · ' + esc(String(r.snapshot.description || r.snapshot.effect || '').slice(0, 80)) + '</span><button type="button" class="btn tiny ghost" data-rev="' + r.id + '">Load into editor</button></li>').join('') + '</ul><p class="mo-small">Loading an earlier version fills the editor; nothing changes until you save.</p>' : empty('No earlier versions yet. Each save keeps the previous version here.')) + '</details>' +
          '</div><aside class="mo-edit-side"><div class="mo-sticky">' +
          panel('Publication', fieldS('Status', 'pub_status', PUB, x.pub_status) + fieldS('Visibility', 'visibility', VISI, x.visibility) + '<div id="ptWho"' + (x.visibility === 'selected' ? '' : ' hidden') + '><p class="mo-small">Selected apprentices:</p>' + (A.length ? A.map((a) => '<label class="mo-check"><input type="checkbox" name="grant" value="' + a.id + '"' + (has.has(a.id) ? ' checked' : '') + '> ' + esc(nameOf(a)) + '</label>').join('') : empty('No apprentices.')) + '</div>' +
            '<p class="mo-saved mo-small">' + (isNew ? 'Not yet saved' : 'Saved') + '</p><div class="mo-bar col"><button class="btn" type="submit" data-a="save">Save</button><button class="btn ghost" type="submit" data-a="draft">Save as draft</button><button class="btn ghost" type="submit" data-a="publish">Publish</button>' + (isNew ? '' : '<button class="btn ghost" type="button" id="ptDup">Duplicate as draft</button><button class="btn danger" type="button" id="ptArch">' + (x.pub_status === 'archived' ? 'Restore as draft' : 'Archive') + '</button>') + '</div>' +
            '<p class="mo-small">Autosave: ' + (S.autosave === false ? 'off (see Settings)' : isNew ? 'starts after the first save' : (x.pub_status === 'published' ? 'kept on this device until you press Save, so readers never see half-finished edits' : 'saves to the database as you write')) + '.</p>') +
          panel('Classification', fieldS('Primary classification', 'category', CLASSES.map((cl) => [cl, cl]), CLASSES.indexOf(x.category) >= 0 ? x.category : 'Other') + '<p class="mo-small">Secondary classifications</p><div class="mo-checks">' + CLASSES.map((cl) => '<label class="mo-check"><input type="checkbox" name="secondary" value="' + cl + '"' + ((x.secondary_classes || []).indexOf(cl) >= 0 ? ' checked' : '') + '> ' + cl + '</label>').join('') + '</div>' + fieldS('Designation (canon status)', 'designation', DESIG.map((d) => [d, d]), x.designation || 'Canon') + fieldS('Research status', 'research_status', RES, x.research_status)) +
          panel('Historical status (1890)', fieldS('Status', 'tier', HISTO.concat(x.tier && !HISTO.some((h) => h[0] === x.tier) ? [[x.tier, x.tier + ' (as recorded)']] : []), x.tier || '', { hint: 'Independent of canon status. Nothing is relabelled automatically.' }) + '<label class="mo-check"><input type="checkbox" name="hist_reviewed"' + (x.hist_reviewed ? ' checked' : '') + '> I have reviewed this label</label>' + fieldT('Historical evidence (shown to readers)', 'hist_evidence', x.hist_evidence || '', { rows: 3 }) + fieldI('Review note (only you)', 'hist_review_note', x.hist_review_note || '', { max: 400 }) + (isNew ? '' : '<p class="mo-small"><a href="' + BASE + '/history/' + x.id + '">Open in the Historical Review Desk →</a></p>')) +
          panel('Preview &amp; research', '<button type="button" class="btn ghost small" id="ptPrev">Show reading view</button><div id="ptPrevOut"></div>' + (isNew ? '' : '<ul class="mo-list"><li><a href="#/apothecary/potion/' + x.id + '">Open the reference page</a> — marginalia live there</li><li><a href="' + BASE + '/project/new?spell=' + x.id + '">Start a research project about it</a></li><li><a href="' + BASE + '/formula/new?spell=' + x.id + '">Record an experimental variation</a></li></ul>')) +
          panel('Shares ingredients with', '<div id="ptRel" class="mo-small"></div>') +
          '</div></aside></form>'
      }, () => {
        const f = $('#ptF'); const LKEY = 'moPotionDraft:' + id;
        const readRows = (sel) => $$(sel).map((row) => { const o = {}; $$('[data-k]', row).forEach((i) => { o[i.dataset.k] = i.value; }); return o; });
        const readLines = () => readRows('#ptLines tr').filter((l) => Object.values(l).some((v) => String(v).trim()));
        const readSteps = () => readRows('#ptSteps li').filter((s) => Object.values(s).some((v) => String(v).trim()));
        const redrawLines = () => { $('#ptLines').innerHTML = lines.map(lineRow).join(''); };
        const redrawSteps = () => { $('#ptSteps').innerHTML = steps.map(stepRow).join(''); };
        const related = () => { const mine = readLines().map((l) => String(l.name || '').trim().toLowerCase()).filter(Boolean); const out = P2.map((y) => { const ys = ((y.ingredient_lines && y.ingredient_lines.length) ? y.ingredient_lines.map((l) => l.name) : parseIngredientText(y.ingredients).map((l) => l.name)).map((n) => String(n).toLowerCase()); return [y, mine.filter((n) => ys.indexOf(n) >= 0)]; }).filter((r) => r[1].length).sort((a2, b2) => b2[1].length - a2[1].length).slice(0, 8); $('#ptRel').innerHTML = out.length ? '<ul class="mo-list">' + out.map((r) => '<li><a href="' + BASE + '/potion/' + r[0].id + '">' + esc(r[0].name) + '</a> — ' + esc(r[1].join(', ')) + '</li>').join('') + '</ul>' : 'No other entry shares an ingredient yet.'; };
        related();
        const collect = () => {
          const fd = new FormData(f); lines = readLines(); steps = readSteps();
          const row = { kind: 'Potion' };
          ['name', 'alt_names', 'difficulty', 'description', 'purpose', 'history', 'body', 'brew_time', 'appearance', 'colour', 'consistency', 'scent', 'duration', 'effect', 'limitations', 'side_effects', 'storage', 'incompatibilities', 'sources', 'canon_refs', 'theory', 'research_notes', 'notes', 'pub_status', 'visibility', 'category', 'designation', 'research_status', 'tier', 'hist_review_note', 'explanation', 'hist_evidence'].forEach((k) => { row[k] = String(fd.get(k) == null ? '' : fd.get(k)); });
          const ev0 = x.evidence || {}; row.evidence = {};
          $$('tr[data-ev]', f).forEach((tr) => { const k = tr.dataset.ev, st = $('[data-k=status]', tr).value, note = $('[data-k=note]', tr).value.trim(); if (!st) return; const old = ev0[k] || {}; row.evidence[k] = { status: st, note }; if (old.seeded && old.status === st && (old.note || '') === note) row.evidence[k].seeded = true; });
          row.hist_reviewed = !!fd.get('hist_reviewed');
          row.name = row.name.trim(); row.secondary_classes = fd.getAll('secondary').filter((s) => s !== row.category); row.related_lessons = csv(fd.get('related_lessons'));
          row.ingredient_lines = lines; row.steps = steps;
          if (lines.length) row.ingredients = linesToText(lines);
          row.origin = row.designation === 'Canon' ? 'Canon' : 'Custom';
          return { row, grants: new Set(fd.getAll('grant')) };
        };
        const syncLinks = async (pid) => {
          const byName = {}; ING.forEach((i) => { byName[i.name.toLowerCase()] = i.id; });
          const want = {}; lines.forEach((l) => { const iid = byName[String(l.name || '').trim().toLowerCase()]; if (iid) want[iid] = l; });
          const cur = await q(sb.from('potion_ingredients').select('id,ingredient_id').eq('potion_id', pid));
          for (const iid of Object.keys(want)) { const qty = parseFloat(want[iid].quantity); await q(sb.from('potion_ingredients').upsert({ potion_id: Number(pid), ingredient_id: Number(iid), quantity: isNaN(qty) ? 1 : qty, unit: want[iid].unit || '' }, { onConflict: 'potion_id,ingredient_id' })); }
          for (const cr of cur) if (!want[cr.ingredient_id]) await q(sb.from('potion_ingredients').delete().eq('id', cr.id));
        };
        const saveGrants = async (pid, grants) => { for (const a of A) { if (grants.has(a.id) && !has.has(a.id)) { await q(sb.from('potion_access').insert({ apprentice_id: a.id, spell_id: Number(pid) })); has.add(a.id); } if (!grants.has(a.id) && has.has(a.id)) { await q(sb.from('potion_access').delete().eq('apprentice_id', a.id).eq('spell_id', Number(pid))); has.delete(a.id); } } };
        const forget = () => { try { localStorage.removeItem(LKEY); } catch (e) { /* ignore */ } };
        const save = async (mode, auto) => {
          const { row, grants } = collect();
          if (!row.name) { if (!auto) toast('A potion needs a name.'); return; }
          if (mode === 'draft') row.pub_status = 'draft';
          if (mode === 'publish') row.pub_status = 'published';
          try {
            if (isNew) { const n = await q(sb.from('spells').insert(Object.assign(row, { shared: true })).select('id').single()); await syncLinks(n.id); await saveGrants(n.id, grants); forget(); toast('Entry created ✓'); go(BASE + '/potion/' + n.id); return; }
            await q(sb.from('spells').update(row).eq('id', id)); if (!auto) await syncLinks(id); await saveGrants(id, grants);
            dirty = false; forget(); savedNote((auto ? 'Autosaved ' : 'Saved ') + hhmm());
            if (!auto) { toast(mode === 'publish' ? 'Published ✓' : 'Saved ✓'); if (mode !== 'save' || row.pub_status !== x.pub_status) route(); }
          } catch (e) { toast(errMsg(e)); }
        };
        const localSave = () => { try { localStorage.setItem(LKEY, JSON.stringify({ at: new Date().toISOString(), data: collect().row })); savedNote('Changes kept on this device — not yet saved'); } catch (e) { /* ignore */ } };
        const auto = (S.autosave === false || isNew) ? null : (x.pub_status === 'published' ? localSave : () => save('save', true));
        markDirty(f, auto);
        function fill(d) {
          Object.keys(d).forEach((k) => { const el = f.elements[k]; if (el && typeof d[k] === 'string' && el.tagName) el.value = d[k]; });
          if (d.related_lessons) f.elements.related_lessons.value = d.related_lessons.join(', ');
          $$('input[name=secondary]', f).forEach((b) => { b.checked = (d.secondary_classes || []).indexOf(b.value) >= 0; });
          lines = d.ingredient_lines && d.ingredient_lines.length ? d.ingredient_lines : parseIngredientText(d.ingredients); steps = d.steps || []; redrawLines(); redrawSteps(); related();
          $('#ptWho').hidden = f.elements.visibility.value !== 'selected';
        }
        try {
          const loc = JSON.parse(localStorage.getItem(LKEY) || 'null');
          if (loc && loc.data) { const bar = document.createElement('div'); bar.className = 'mo-note warn'; bar.innerHTML = 'You have unsaved edits from ' + esc(fmtDT(loc.at)) + '. <button type="button" class="btn tiny" id="ptRestore">Restore them</button> <button type="button" class="btn tiny ghost" id="ptForget">Discard</button>'; f.parentNode.insertBefore(bar, f); $('#ptRestore').addEventListener('click', () => { fill(loc.data); bar.remove(); dirty = true; savedNote('Restored — not yet saved'); }); $('#ptForget').addEventListener('click', () => { forget(); bar.remove(); }); }
        } catch (e) { /* ignore */ }
        f.addEventListener('submit', (ev) => { ev.preventDefault(); clearTimeout(autosaveTimer); save((ev.submitter && ev.submitter.dataset.a) || 'save', false); });
        f.elements.visibility.addEventListener('change', (e) => { $('#ptWho').hidden = e.target.value !== 'selected'; });
        $('#ptAddL').addEventListener('click', () => { lines = readRows('#ptLines tr'); lines.push({}); redrawLines(); dirty = true; const last = $$('#ptLines tr').pop(); if (last) $('input', last).focus(); });
        $('#ptAddS').addEventListener('click', () => { steps = readRows('#ptSteps li'); steps.push({}); redrawSteps(); dirty = true; const last = $$('#ptSteps li').pop(); if (last) $('textarea', last).focus(); });
        const mover = (sel, getter, setter, redraw) => (e) => { const b = e.target.closest('button'); if (!b) return; const rowEl = b.closest(sel.split(' ').pop()); const all = $$(sel); const i = all.indexOf(rowEl); const arr = readRows(sel); if (b.hasAttribute('data-rm')) arr.splice(i, 1); else { const j = i + Number(b.dataset.mv); if (j >= 0 && j < arr.length) { const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } } setter(arr); redraw(); dirty = true; savedNote('Unsaved changes'); related(); };
        $('#ptLines').addEventListener('click', mover('#ptLines tr', null, (a2) => { lines = a2; }, redrawLines));
        $('#ptSteps').addEventListener('click', mover('#ptSteps li', null, (a2) => { steps = a2; }, redrawSteps));
        $('#ptLines').addEventListener('change', related);
        $('#ptPrev').addEventListener('click', () => {
          const { row } = collect();
          $('#ptPrevOut').innerHTML = '<div class="mo-reading"><h3>' + esc(row.name) + '</h3><p class="mo-small">' + esc(row.category) + (row.secondary_classes.length ? ' · ' + esc(row.secondary_classes.join(', ')) : '') + ' · ' + esc(row.designation) + '</p>' + (row.description ? md(row.description) : '') + (row.effect ? '<h4>Effects</h4>' + md(row.effect) : '') +
            (row.ingredient_lines.length ? '<h4>Ingredients</h4><ul>' + row.ingredient_lines.map((l) => '<li><b>' + esc(l.name) + '</b>' + (l.quantity ? ' × ' + esc(l.quantity) + (l.unit ? ' ' + esc(l.unit) : '') : '') + (l.preparation ? ', ' + esc(l.preparation) : '') + (l.role ? ' — ' + esc(l.role) : '') + '</li>').join('') + '</ul>' : '') +
            (row.steps.length ? '<h4>Procedure</h4><ol>' + row.steps.map((s) => '<li>' + esc(s.instruction || '') + STEP_FIELDS.slice(0, 7).filter((k) => s[k[0]]).map((k) => ' <span class="mo-small">' + k[1] + ': ' + esc(s[k[0]]) + '</span>').join('') + (s.warning ? '<br><b>Warning:</b> ' + esc(s.warning) : '') + '</li>').join('') + '</ol>' : row.body ? '<h4>Method</h4>' + md(row.body) : '') +
            (row.side_effects ? '<h4>Complications</h4>' + md(row.side_effects) : '') + '<p class="mo-small">Apprentices never see private notes or the theoretical explanation.</p></div>';
        });
        $$('[data-rev]').forEach((b) => b.addEventListener('click', () => { const r = revs.find((y) => y.id === b.dataset.rev); if (r) { fill(r.snapshot); dirty = true; savedNote('Earlier version loaded — save to keep it'); toast('Earlier version loaded into the editor.'); } }));
        twoStep($('#ptArch'), async () => { await q(sb.from('spells').update({ pub_status: x.pub_status === 'archived' ? 'draft' : 'archived' }).eq('id', id)); dirty = false; toast('Done ✓'); route(); });
        const dup = $('#ptDup'); if (dup) dup.addEventListener('click', async () => {
          const { row } = collect();
          try {
            const n = await q(sb.from('spells').insert(Object.assign({}, row, { name: row.name + ' (draft copy)', pub_status: 'draft', visibility: 'owner', shared: true })).select('id').single());
            dirty = false; toast('Copied as a private draft ✓ The original is unchanged.'); go(BASE + '/potion/' + n.id);
          } catch (e) { toast(errMsg(e)); }
        });
      });
    }

    async function ingredients() {
      const [I, P] = await Promise.all([q(sb.from('ingredients').select('*').order('name')), potionList()]);
      const mentions = (nm) => { const n = nm.toLowerCase(); return P.filter((p) => String(p.ingredients || '').toLowerCase().indexOf(n) >= 0 || (p.ingredient_lines || []).some((l) => String(l.name || '').toLowerCase() === n)); };
      const restorative = (p) => ['Tonic', 'Salve', 'Antidote'].indexOf(p.category) >= 0 || /heal|restor|cure|mend|recover/i.test(p.effect || '');
      const rows = I.map((i) => { const m = mentions(i.name); return { i, m, rest: m.some(restorative) }; });
      return page({
        title: 'Ingredient Knowledge', sub: 'A reference library, not a cupboard: what each ingredient is, how it behaves, and which formulas mention it. Recipes never require an entry here.', crumbs: [['The Apothecary'], ['Ingredient Knowledge']],
        actions: '<a class="btn" href="' + BASE + '/ingredient/new">＋ Add ingredient</a>',
        body: panel('', '<div class="mo-tools"><input type="search" id="igQ" placeholder="Search names, properties, uses" aria-label="Search ingredients"><select id="igF" aria-label="Show"><option value="">All ingredients</option><option value="rest">Used in restorative potions</option><option value="multi">Appears in several formulas</option><option value="researched">Amara has researched</option><option value="uncertain">Properties uncertain</option><option value="Canon">Canon</option><option value="Theory">Theory</option><option value="Original">Original</option></select></div>' +
          '<div class="mo-table"><table id="igT"><thead><tr><th>Ingredient</th><th>Type</th><th>Designation</th><th>Known properties</th><th>Formulas</th></tr></thead><tbody>' +
          rows.map((r) => '<tr data-s="' + esc((r.i.name + ' ' + (r.i.alt_names || '') + ' ' + (r.i.properties || '') + ' ' + (r.i.uses || '') + ' ' + (r.i.description || '')).toLowerCase()) + '" data-f="' + [r.rest ? 'rest' : '', r.m.length > 1 ? 'multi' : '', r.i.researched ? 'researched' : '', r.i.uncertain ? 'uncertain' : '', r.i.designation].join(' ') + '"><td><a href="' + BASE + '/ingredient/' + r.i.id + '"><b>' + esc(r.i.name) + '</b></a>' + (r.i.uncertain ? ' ' + pill('uncertain', 'warn') : '') + (r.i.researched ? ' ' + pill('researched', 'plum') : '') + '</td><td>' + esc(r.i.category || '—') + '</td><td>' + pill(r.i.designation, 'des-' + String(r.i.designation).toLowerCase()) + '</td><td class="mo-small">' + esc(String(r.i.properties || '').slice(0, 90)) + '</td><td>' + r.m.length + '</td></tr>').join('') + '</tbody></table></div><p class="mo-empty" id="igNone" hidden>No ingredient matches.</p>')
      }, () => { const f = () => { const v = $('#igQ').value.trim().toLowerCase(), k = $('#igF').value; let any = false; $$('#igT tr[data-s]').forEach((tr) => { const ok = (!v || tr.dataset.s.indexOf(v) >= 0) && (!k || tr.dataset.f.split(' ').indexOf(k) >= 0); tr.hidden = !ok; any = any || ok; }); $('#igNone').hidden = any; }; $('#igQ').addEventListener('input', f); $('#igF').addEventListener('change', f); });
    }
    async function ingredientEditor(id) {
      const isNew = id === 'new';
      const [i, P] = await Promise.all([isNew ? Promise.resolve({ name: '', designation: 'Canon' }) : q(sb.from('ingredients').select('*').eq('id', id).maybeSingle()), potionList()]);
      if (!i) return notFound('That ingredient');
      const n = String(i.name || '').toLowerCase();
      const used = isNew ? [] : P.filter((p) => String(p.ingredients || '').toLowerCase().indexOf(n) >= 0 || (p.ingredient_lines || []).some((l) => String(l.name || '').toLowerCase() === n));
      const roles = []; used.forEach((p) => (p.ingredient_lines || []).forEach((l) => { if (String(l.name || '').toLowerCase() === n && (l.role || l.preparation)) roles.push([p, l]); }));
      return page({
        title: isNew ? 'Add Ingredient' : esc(i.name), sub: isNew ? 'A reference entry. Nothing here tracks stock.' : esc(i.category || '') + ' · ' + esc(i.designation), crumbs: [['The Apothecary'], ['Ingredient Knowledge', BASE + '/ingredients'], [isNew ? 'Add Ingredient' : i.name]],
        body: '<form id="igE" class="mo-edit"><div class="mo-edit-main">' + panel('', '<div class="mo-cols">' + fieldI('Name', 'name', i.name, { req: true }) + fieldI('Alternative names', 'alt_names', i.alt_names) + fieldI('Type', 'category', i.category, { list: 'igCat' }) + fieldI('Origin', 'origin', i.origin || i.habitat) + '</div><datalist id="igCat"><option>Plant</option><option>Animal part</option><option>Mineral</option><option>Fungus</option><option>Liquid</option><option>Other</option></datalist>' +
            fieldT('What it is', 'description', i.description, { rows: 3, wide: true }) + fieldT('Appearance', 'appearance', i.appearance, { rows: 2, wide: true }) + fieldT('Known magical properties', 'properties', i.properties, { rows: 3, wide: true }) + fieldT('Preparation methods', 'preparation', i.preparation, { rows: 3, wide: true }) + fieldT('Common applications', 'uses', i.uses, { rows: 3, wide: true }) + fieldT('Storage notes', 'storage', i.storage, { rows: 2, wide: true }) + fieldT('Known risks', 'hazards', i.hazards, { rows: 2, wide: true }) + fieldT('Substitutes', 'substitutes', i.substitutes, { rows: 2, wide: true }) + fieldT('Research notes (Amara’s interpretation)', 'research_notes', i.research_notes, { rows: 4, wide: true, priv: true, hint: 'Kept apart from established lore. Apprentices cannot read this library.' })) + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Status', fieldS('Designation', 'designation', DESIG.map((d) => [d, d]), i.designation, { hint: 'Canon: established lore. Theory: reasoned extension. Original: Amara’s own.' }) + '<label class="mo-check"><input type="checkbox" name="researched"' + (i.researched ? ' checked' : '') + '> Amara has researched it</label><label class="mo-check"><input type="checkbox" name="uncertain"' + (i.uncertain ? ' checked' : '') + '> Properties still uncertain</label><div class="mo-bar col"><button class="btn" type="submit">Save</button></div>') +
          panel('Formulas that mention it', used.length ? '<ul class="mo-list">' + used.map((p) => '<li><a href="' + BASE + '/potion/' + p.id + '">' + esc(p.name) + '</a> <span class="mo-small">' + esc(p.category || '') + '</span></li>').join('') + '</ul>' : empty('No recipe mentions it yet.')) +
          (roles.length ? panel('How it behaves in those formulas', '<ul class="mo-list">' + roles.map((r) => '<li><b>' + esc(r[0].name) + '</b>: ' + esc([r[1].preparation, r[1].role].filter(Boolean).join(' — ')) + '</li>').join('') + '</ul>') : '') + '</div></aside></form>'
      }, () => {
        const f = $('#igE'); markDirty(f);
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault(); const fd = new FormData(f); const row = {};
          ['name', 'alt_names', 'category', 'origin', 'description', 'appearance', 'properties', 'preparation', 'uses', 'storage', 'hazards', 'substitutes', 'research_notes', 'designation'].forEach((k) => { row[k] = String(fd.get(k) || ''); });
          row.name = row.name.trim(); row.researched = !!fd.get('researched'); row.uncertain = !!fd.get('uncertain'); row.updated_at = new Date().toISOString();
          try { if (isNew) { const nn = await q(sb.from('ingredients').insert(Object.assign(row, { shared: true })).select('id').single()); toast('Added ✓'); go(BASE + '/ingredient/' + nn.id); } else { await q(sb.from('ingredients').update(row).eq('id', id)); dirty = false; toast('Saved ✓'); route(); } } catch (e) { toast(errMsg(e)); }
        });
      });
    }

    async function lexicon() {
      const [X, P] = await Promise.all([q(sb.from('lexicon').select('id,term,category,designation,visibility,status,lesson_codes,potions,ingredients').order('term')), potionList()]);
      const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');
      const groups = {}; X.forEach((x) => { const k = norm(x.term); (groups[k] = groups[k] || []).push(x); });
      const dups = Object.values(groups).filter((g) => g.length > 1);
      const cats = Array.from(new Set(X.map((x) => x.category))).sort();
      return page({
        title: 'Classifications &amp; Lexicon', sub: 'One glossary. The apprentice Lexicon shows only the published entries each apprentice may see, from this same list.', crumbs: [['The Apothecary'], ['Classifications & Lexicon']],
        actions: '<a class="btn" href="' + BASE + '/term/new">＋ New entry</a>',
        body: panel('The eight classifications', '<div class="mo-classes">' + CLASSES.map((cl) => { const prim = P.filter((p) => p.category === cl).length, sec = P.filter((p) => (p.secondary_classes || []).indexOf(cl) >= 0).length; return '<div class="mo-class"><b>' + cl + '</b><span>' + prim + ' primary' + (sec ? ' · ' + sec + ' secondary' : '') + '</span><small>' + esc(CLASS_NOTE[cl]) + '</small></div>'; }).join('') + '</div><p class="mo-small">A potion has one primary classification and may carry secondary ones; set them in the potion editor.</p>') +
          (dups.length ? '<div class="mo-note warn"><b>Possible duplicates:</b> ' + dups.map((g) => g.map((x) => '<a href="' + BASE + '/term/' + x.id + '">' + esc(x.term) + '</a>').join(' / ')).join('; ') + '</div>' : '') +
          panel('The Alchemical Lexicon (' + X.length + ')', '<div class="mo-tools"><input type="search" id="lxQ" placeholder="Search terms" aria-label="Search terms"><select id="lxS" aria-label="Status"><option value="">Any status</option>' + opt(LEXSTAT, '') + '</select><select id="lxD" aria-label="Designation"><option value="">Any designation</option>' + DESIG.map((d) => '<option>' + d + '</option>').join('') + '</select><select id="lxC" aria-label="Category"><option value="">Any category</option>' + cats.map((ct) => '<option>' + esc(ct) + '</option>').join('') + '</select></div>' +
            '<div class="mo-table"><table id="lxT"><thead><tr><th>Term</th><th>Category</th><th>Designation</th><th>Status</th><th>Who may see it</th><th>Lessons</th></tr></thead><tbody>' + X.map((x) => '<tr data-s="' + esc(x.term.toLowerCase()) + '" data-st="' + x.status + '" data-d="' + x.designation + '" data-c="' + esc(x.category) + '"><td><a href="' + BASE + '/term/' + x.id + '">' + esc(x.term) + '</a></td><td>' + esc(x.category) + '</td><td>' + pill(x.designation, 'des-' + x.designation.toLowerCase()) + '</td><td>' + pill(label(LEXSTAT, x.status), x.status === 'published' ? 'ok' : 'warn') + '</td><td class="mo-small">' + esc(label(LEXVIS, x.visibility)) + '</td><td class="mo-small">' + esc((x.lesson_codes || []).join(', ')) + '</td></tr>').join('') + '</tbody></table></div>')
      }, () => { const f = () => { const v = $('#lxQ').value.trim().toLowerCase(), s = $('#lxS').value, d = $('#lxD').value, ct = $('#lxC').value; $$('#lxT tr[data-s]').forEach((tr) => { tr.hidden = !!((v && tr.dataset.s.indexOf(v) < 0) || (s && tr.dataset.st !== s) || (d && tr.dataset.d !== d) || (ct && tr.dataset.c !== ct)); }); }; ['#lxQ', '#lxS', '#lxD', '#lxC'].forEach((s) => $(s).addEventListener('input', f)); });
    }
    async function termEditor(id) {
      const isNew = id === 'new';
      const [x, A, acc, all] = await Promise.all([isNew ? Promise.resolve({ term: '', definition: '', category: 'General', designation: 'Original', visibility: 'released', status: 'draft', related_terms: [], lesson_codes: [], ingredients: [], potions: [], examples: '', illustration_url: '' }) : q(sb.from('lexicon').select('*').eq('id', id).maybeSingle()), apprentices(), isNew ? Promise.resolve([]) : q(sb.from('lexicon_access').select('apprentice_id').eq('lexicon_id', id)), q(sb.from('lexicon').select('id,term,category'))]);
      if (!x) return notFound('That entry');
      const has = new Set(acc.map((y) => y.apprentice_id)); const cats = Array.from(new Set(all.map((y) => y.category))).sort();
      return page({
        title: isNew ? 'New Lexicon Entry' : esc(x.term), crumbs: [['The Apothecary'], ['Classifications & Lexicon', BASE + '/lexicon'], [isNew ? 'New entry' : x.term]],
        body: '<form id="tmF" class="mo-edit"><div class="mo-edit-main">' + panel('', '<div class="mo-cols">' + fieldI('Term', 'term', x.term, { req: true }) + fieldI('Category', 'category', x.category, { list: 'tmCats' }) + '</div><datalist id="tmCats">' + cats.map((ct) => '<option>' + esc(ct) + '</option>').join('') + '</datalist><p class="mo-small" id="tmDup"></p>' + fieldT('Definition', 'definition', x.definition, { rows: 4, wide: true }) + fieldT('Example applications', 'examples', x.examples, { rows: 3, wide: true }) +
            '<div class="mo-cols">' + fieldI('Related terms', 'related_terms', (x.related_terms || []).join(', ')) + fieldI('Related lessons (codes)', 'lesson_codes', (x.lesson_codes || []).join(', ')) + fieldI('Related potions', 'potions', (x.potions || []).join(', ')) + fieldI('Related ingredients', 'ingredients', (x.ingredients || []).join(', ')) + '</div>' + fieldI('Illustration (https link, optional)', 'illustration_url', x.illustration_url, { wide: true })) + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Publication', fieldS('Status', 'status', LEXSTAT, x.status, { hint: 'Only Published entries reach apprentices.' }) + fieldS('Designation', 'designation', DESIG.map((d) => [d, d]), x.designation) + fieldS('Who may see it', 'visibility', LEXVIS, x.visibility) + '<fieldset class="mo-who"><legend>Selected apprentices (restricted entries)</legend>' + (A.length ? A.map((a) => '<label class="mo-check"><input type="checkbox" name="grant" value="' + a.id + '"' + (has.has(a.id) ? ' checked' : '') + '> ' + esc(nameOf(a)) + '</label>').join('') : empty('No apprentices.')) + '</fieldset><div class="mo-bar col"><button class="btn" type="submit">Save</button>' + (isNew ? '' : '<button class="btn danger" type="button" id="tmDel">Delete entry</button>') + '</div>') + '</div></aside></form>'
      }, () => {
        const f = $('#tmF'); markDirty(f);
        const others = all.filter((y) => y.id !== id); const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');
        const chk = () => { const v = norm(f.elements.term.value || ''); const m = v ? others.filter((y) => norm(y.term) === v || (v.length > 4 && norm(y.term).indexOf(v) >= 0)) : []; $('#tmDup').innerHTML = m.length ? 'Similar entries already exist: ' + m.slice(0, 5).map((y) => '<a href="' + BASE + '/term/' + y.id + '">' + esc(y.term) + '</a>').join(', ') : ''; };
        f.elements.term.addEventListener('input', chk); chk();
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault(); const fd = new FormData(f);
          const row = { term: String(fd.get('term')).trim(), category: String(fd.get('category') || 'General').trim() || 'General', definition: String(fd.get('definition') || '').trim(), examples: String(fd.get('examples') || ''), related_terms: csv(fd.get('related_terms')), lesson_codes: csv(fd.get('lesson_codes')), potions: csv(fd.get('potions')), ingredients: csv(fd.get('ingredients')), illustration_url: String(fd.get('illustration_url') || '').trim(), status: fd.get('status'), designation: fd.get('designation'), visibility: fd.get('visibility'), updated_at: new Date().toISOString() };
          try {
            let nid = id; if (isNew) nid = (await q(sb.from('lexicon').insert(row).select('id').single())).id; else await q(sb.from('lexicon').update(row).eq('id', id));
            const want = new Set(fd.getAll('grant')); for (const a of A) { if (want.has(a.id) && !has.has(a.id)) await q(sb.from('lexicon_access').insert({ apprentice_id: a.id, lexicon_id: nid })); if (!want.has(a.id) && has.has(a.id)) await q(sb.from('lexicon_access').delete().eq('apprentice_id', a.id).eq('lexicon_id', nid)); }
            dirty = false; toast('Saved ✓'); if (isNew) go(BASE + '/term/' + nid); else route();
          } catch (e) { toast(/duplicate|unique/i.test(errMsg(e)) ? 'An entry with that term already exists.' : errMsg(e)); }
        });
        twoStep($('#tmDel'), async () => { await q(sb.from('lexicon').delete().eq('id', id)); go(BASE + '/lexicon'); });
      });
    }

    async function publication() {
      const [P, A, acc, X, lacc] = await Promise.all([potionList(), apprentices(), q(sb.from('potion_access').select('*')), q(sb.from('lexicon').select('id,term,status,visibility')), q(sb.from('lexicon_access').select('*'))]);
      const unpub = P.filter((p) => p.pub_status !== 'published');
      const sel = P.filter((p) => p.visibility === 'selected');
      const vcount = (v) => P.filter((p) => p.visibility === v && p.pub_status === 'published').length;
      const restrictedX = X.filter((x) => x.visibility === 'restricted');
      return page({
        title: 'Publication &amp; Access', sub: 'What is published, and who may read it. Apprentices only ever receive published entries they are allowed.', crumbs: [['The Apothecary'], ['Publication & Access']],
        body: '<div class="mo-stats">' + [['public', 'Public'], ['apprentices', 'All apprentices'], ['selected', 'Selected apprentices'], ['owner', 'Owner only']].map((v) => '<div class="mo-stat"><b>' + vcount(v[0]) + '</b><span>Published · ' + v[1] + '</span></div>').join('') + '<div class="mo-stat"><b>' + unpub.length + '</b><span>Not published</span></div></div>' +
          panel('Not yet published', unpub.length ? '<div class="mo-table"><table><thead><tr><th>Entry</th><th>Status</th><th>Visibility once published</th><th>Updated</th></tr></thead><tbody>' + unpub.map((p) => '<tr><td><a href="' + BASE + '/potion/' + p.id + '">' + esc(p.name) + '</a></td><td>' + pubPill(p.pub_status) + '</td><td>' + esc(visShort[p.visibility]) + '</td><td>' + esc(fmtD(p.updated_at)) + '</td></tr>').join('') + '</tbody></table></div>' : empty('Every entry is published.')) +
          panel('Potions shared with selected apprentices', sel.length && A.length ? '<form id="pubF"><div class="mo-table"><table><thead><tr><th>Entry</th>' + A.map((a) => '<th>' + esc(nameOf(a)) + '</th>').join('') + '</tr></thead><tbody>' + sel.map((p) => '<tr><td><a href="' + BASE + '/potion/' + p.id + '">' + esc(p.name) + '</a> ' + (p.pub_status === 'published' ? '' : pubPill(p.pub_status)) + '</td>' + A.map((a) => '<td><input type="checkbox" data-p="' + p.id + '" data-a="' + a.id + '"' + (acc.some((y) => String(y.spell_id) === String(p.id) && y.apprentice_id === a.id) ? ' checked' : '') + ' aria-label="' + esc(nameOf(a)) + ' may read ' + esc(p.name) + '"></td>').join('') + '</tr>').join('') + '</tbody></table></div><p class="mo-small">Changes save as you tick.</p></form>' : empty('No potion is set to “Selected apprentices”.')) +
          panel('Restricted Lexicon entries', restrictedX.length && A.length ? '<form id="lxpF"><div class="mo-table"><table><thead><tr><th>Entry</th>' + A.map((a) => '<th>' + esc(nameOf(a)) + '</th>').join('') + '</tr></thead><tbody>' + restrictedX.map((x) => '<tr><td><a href="' + BASE + '/term/' + x.id + '">' + esc(x.term) + '</a></td>' + A.map((a) => '<td><input type="checkbox" data-x="' + x.id + '" data-a="' + a.id + '"' + (lacc.some((y) => y.lexicon_id === x.id && y.apprentice_id === a.id) ? ' checked' : '') + ' aria-label="' + esc(nameOf(a)) + ' may read ' + esc(x.term) + '"></td>').join('') + '</tr>').join('') + '</tbody></table></div></form>' : empty('No restricted entries.'))
      }, () => {
        const pf = $('#pubF'); if (pf) pf.addEventListener('change', async (e) => { const b = e.target; try { if (b.checked) await q(sb.from('potion_access').insert({ apprentice_id: b.dataset.a, spell_id: Number(b.dataset.p) })); else await q(sb.from('potion_access').delete().eq('apprentice_id', b.dataset.a).eq('spell_id', Number(b.dataset.p))); toast('Saved ✓'); } catch (er) { toast(errMsg(er)); } });
        const lf = $('#lxpF'); if (lf) lf.addEventListener('change', async (e) => { const b = e.target; try { if (b.checked) await q(sb.from('lexicon_access').insert({ apprentice_id: b.dataset.a, lexicon_id: b.dataset.x })); else await q(sb.from('lexicon_access').delete().eq('apprentice_id', b.dataset.a).eq('lexicon_id', b.dataset.x)); toast('Saved ✓'); } catch (er) { toast(errMsg(er)); } });
      });
    }

    /* =================================================================
       THE RESEARCH LABORATORY (owner only)
    ================================================================= */
    const labNote = '<p class="mo-labnote">The Research Laboratory is private. Nothing here reaches an apprentice, a guest or the Apothecary unless you copy it there yourself.</p>';
    async function lab(archive) {
      const [R, V, X, promoted, MQ, NB] = await Promise.all([q(sb.from('research_projects').select('*').order('updated_at', { ascending: false })), q(sb.from('formula_versions').select('id,project_id,potion_name,version,status,updated_at')), q(sb.from('lab_experiments').select('id,project_id,outcome,title,experiment_date,updated_at').order('experiment_date', { ascending: false })), archive ? Promise.resolve([]) : q(sb.from('spells').select('source_version_id').not('source_version_id', 'is', null)),
        archive ? Promise.resolve([]) : q(sb.from('potion_marginalia').select('id,spell_id,kind,status,body,updated_at')).catch(() => []), archive ? Promise.resolve([]) : q(sb.from('research_notes').select('id,title,body,status,updated_at').order('updated_at', { ascending: false })).catch(() => [])]);
      const openQ = MQ.filter((m) => m.kind === 'question' && ['open', 'investigating', 'unresolved'].indexOf(m.status) >= 0);
      const incon = R.filter((r) => r.status === 'inconclusive'), done = R.filter((r) => ['successful', 'failed', 'published'].indexOf(r.status) >= 0);
      const recent = [].concat(R.map((r) => [r.updated_at, 'Project', r.title || 'Untitled', BASE + '/project/' + r.id]), V.map((v) => [v.updated_at, 'Formulation', v.potion_name + ' ' + v.version, BASE + '/formula/' + v.id]), X.map((x) => [x.updated_at || x.experiment_date, 'Experiment', x.title || 'Untitled', BASE + '/experiment/' + x.id]), NB.map((n) => [n.updated_at, 'Notebook', n.title || String(n.body).slice(0, 60) || 'Untitled', BASE + '/rnote/' + n.id]), MQ.map((m) => [m.updated_at, m.kind === 'question' ? 'Marginal question' : 'Marginal note', String(m.body).slice(0, 70), '#/apothecary/potion/' + m.spell_id]))
        .filter((a) => a[0]).sort((a, b) => String(b[0]).localeCompare(String(a[0]))).slice(0, 8);
      const promotedSet = new Set(promoted.map((x) => x.source_version_id));
      const activeP = R.filter((r) => ['proposed', 'researching', 'experimenting'].indexOf(r.status) >= 0);
      const testing = V.filter((v) => v.status === 'testing' || v.status === 'draft');
      const approvedWaiting = V.filter((v) => v.status === 'approved' && !promotedSet.has(v.id));
      const failed = X.filter((x) => x.outcome === 'failed');
      const dash = archive ? '' : '<section class="mo-labdash" aria-label="Research dashboard"><div class="mo-labstats">' +
        [[activeP.length, 'Active projects', 'lab'], [openQ.length + NB.filter((n) => n.status === 'open').length, 'Open questions & notes', 'rnotes'], [testing.length, 'Formulations being tested', 'formulas'], [X.length, 'Observations recorded', 'experiments'], [incon.length, 'Inconclusive', 'archive'], [done.length, 'Completed', 'archive'], [approvedWaiting.length, 'Approved, not yet drafted', 'formulas']].map((s2) => '<a class="mo-labstat" href="' + BASE + '/' + s2[2] + '"><b>' + s2[0] + '</b><span>' + s2[1] + '</span></a>').join('') + '</div>' +
        '<div class="mo-grid2"><div>' + panel('Latest from the bench', X.length ? '<ul class="mo-list">' + X.slice(0, 5).map((x) => '<li><a href="' + BASE + '/experiment/' + x.id + '">' + esc(x.title || 'Untitled') + '</a> <span class="mo-small">' + esc(fmtD(x.experiment_date)) + '</span> ' + pill(label(XOUT, x.outcome), x.outcome === 'failed' ? 'bad' : x.outcome === 'successful' ? 'ok' : '') + '</li>').join('') + '</ul>' : empty('No experiments recorded yet.')) + '</div><div>' +
        panel('Recent activity', recent.length ? '<ul class="mo-act">' + recent.map((a) => '<li><time>' + esc(fmtDT(a[0])) + '</time><span>' + esc(a[1]) + ': <a href="' + a[3] + '">' + esc(a[2]) + '</a></span></li>').join('') + '</ul>' : empty('Nothing yet.')) +
        panel('Open research questions', openQ.length ? '<ul class="mo-list">' + openQ.slice(0, 6).map((m) => '<li><a href="#/apothecary/potion/' + m.spell_id + '">' + esc(String(m.body).slice(0, 110)) + '</a> ' + pill(m.status, 'warn') + '</li>').join('') + '</ul>' : empty('No open questions in the margins.')) +
        panel('Ready to become Apothecary drafts', approvedWaiting.length ? '<ul class="mo-list">' + approvedWaiting.map((v) => '<li><a href="' + BASE + '/formula/' + v.id + '">' + esc(v.potion_name + ' ' + v.version) + '</a> — approved, open it to create a private draft</li>').join('') + '</ul>' : empty('No approved formulation is waiting.')) + '</div></div></section>';
      const ARCH = ['archived', 'published', 'successful', 'failed', 'inconclusive'];
      const list = R.filter((r) => archive ? ARCH.indexOf(r.status) >= 0 : ARCH.indexOf(r.status) < 0);
      const sup = archive ? V.filter((v) => v.status === 'superseded' || v.status === 'rejected') : [];
      return page({
        title: archive ? 'Research Archive' : 'Research Projects', sub: archive ? 'Concluded, archived and published investigations, with every record kept.' : 'What you are investigating, what you have found, and what remains uncertain.', crumbs: [['The Research Laboratory'], [archive ? 'Research Archive' : 'Research Projects']],
        actions: archive ? '' : '<a class="btn" href="' + BASE + '/project/new">＋ New research project</a>',
        body: labNote + dash + panel(archive ? '' : 'Investigations', '<div class="mo-tools"><input type="search" id="lbQ" placeholder="Search projects" aria-label="Search projects"><select id="lbS" aria-label="Status"><option value="">Any status</option>' + opt(PSTAT.filter((s) => archive ? ARCH.indexOf(s[0]) >= 0 : ARCH.indexOf(s[0]) < 0), '') + '</select></div>' +
          (list.length ? '<div class="mo-cards">' + list.map((r) => '<a class="mo-card" href="' + BASE + '/project/' + r.id + '" data-s="' + esc((r.title + ' ' + r.question + ' ' + r.hypothesis).toLowerCase()) + '" data-st="' + r.status + '"><span class="k">' + esc(label(PSTAT, r.status)) + '</span><b>' + esc(r.title || 'Untitled project') + '</b><span>' + esc(String(r.question || r.hypothesis || '').slice(0, 140)) + '</span><small>' + V.filter((v) => v.project_id === r.id).length + ' formulation(s) · ' + X.filter((x) => x.project_id === r.id).length + ' experiment(s) · updated ' + esc(fmtD(r.updated_at)) + '</small></a>').join('') + '</div>' : empty(archive ? 'Nothing archived yet.' : 'No active research projects. Begin one when a question presents itself.'))) +
          (archive ? panel('Superseded and rejected formulations', sup.length ? '<ul class="mo-list">' + sup.map((v) => '<li><a href="' + BASE + '/formula/' + v.id + '">' + esc(v.potion_name + ' ' + v.version) + '</a> ' + pill(label(VSTAT, v.status)) + '</li>').join('') + '</ul>' : empty('None.')) : '')
      }, () => { const tools = $('#lbQ').closest('.mo-tools'); tools.insertAdjacentHTML('afterend', '<p class="mo-empty" id="lbNone" hidden>No investigation matches. Clear the search or choose another status.</p>'); const f = () => { const v = $('#lbQ').value.trim().toLowerCase(), s = $('#lbS').value; let any = false; $$('.mo-card[data-s]').forEach((c2) => { c2.hidden = !!((v && c2.dataset.s.indexOf(v) < 0) || (s && c2.dataset.st !== s)); any = any || !c2.hidden; }); $('#lbNone').hidden = any || !$$('.mo-card[data-s]').length; }; $('#lbQ').addEventListener('input', f); $('#lbS').addEventListener('change', f); });
    }
    const PF = [['question', 'Research question', 3], ['background', 'Background', 5], ['hypothesis', 'Hypothesis', 3], ['principles', 'Relevant magical principles', 4], ['ingredients', 'Relevant ingredients', 3], ['method', 'Proposed brewing method', 6], ['observations', 'Observations from roleplay', 6], ['results', 'Results', 5], ['analysis', 'Analysis', 5], ['conclusions', 'Conclusions', 4], ['failed_attempts', 'Failed attempts', 4], ['revised_theories', 'Revised theories', 4], ['unresolved', 'Unresolved questions', 3], ['next_steps', 'Next steps', 3]];
    async function project(id) {
      const isNew = id === 'new';
      const prm = new URLSearchParams(location.hash.split('?')[1] || '');
      const [r, P, V, X, MG, NB] = await Promise.all([isNew ? Promise.resolve({ title: '', status: 'proposed', spell_ids: [] }) : q(sb.from('research_projects').select('*').eq('id', id).maybeSingle()), potionList(), isNew ? Promise.resolve([]) : q(sb.from('formula_versions').select('*').eq('project_id', id).order('created_at')), isNew ? Promise.resolve([]) : q(sb.from('lab_experiments').select('*').eq('project_id', id).order('experiment_date')),
        isNew ? Promise.resolve([]) : q(sb.from('potion_marginalia').select('*').eq('project_id', id).order('created_at')).catch(() => []), isNew ? Promise.resolve([]) : q(sb.from('research_notes').select('id,title,updated_at').eq('project_id', id).order('updated_at', { ascending: false })).catch(() => [])]);
      if (!r) return notFound('That project');
      if (isNew && prm.get('spell')) { const sp = P.find((y) => String(y.id) === prm.get('spell')); if (sp) { r.spell_ids = [sp.id]; if (prm.get('reaction')) { r.title = 'Unexplained reaction: ' + sp.name; r.question = 'What caused the unexpected reaction observed when brewing ' + sp.name + '?'; } else r.title = 'Research: ' + sp.name; } }
      if (isNew && prm.get('note')) { const nb = await q(sb.from('research_notes').select('*').eq('id', prm.get('note')).maybeSingle()).catch(() => null); if (nb) { r.title = nb.title || 'Project from a notebook note'; r.background = nb.body; if (nb.spell_id) r.spell_ids = [nb.spell_id]; r._note = nb.id; } }
      const PGROUPS = [['Overview', ['question', 'hypothesis', 'background']], ['Supporting knowledge', ['principles', 'ingredients']], ['Experimental work', ['method']], ['Observations &amp; results', ['observations', 'results', 'analysis', 'conclusions']], ['Failures, revisions &amp; next steps', ['failed_attempts', 'revised_theories', 'unresolved', 'next_steps']]];
      const pfOf = (k) => PF.find((f2) => f2[0] === k);
      const filled = (k) => String(r[k] || '').trim() !== '';
      const reading = PGROUPS.map((g) => g[1].filter(filled).length ? '<h2>' + g[0] + '</h2>' + g[1].filter(filled).map((k) => '<h3>' + pfOf(k)[1] + '</h3>' + md(r[k])).join('') : '').join('');
      const linked = new Set((r.spell_ids || []).map(String));
      return page({
        title: isNew ? 'New Research Project' : esc(r.title || 'Untitled project'), sub: isNew ? 'Write naturally. Outcomes are yours to record; nothing is decided for you.' : esc(label(PSTAT, r.status)) + ' · updated ' + esc(fmtDT(r.updated_at)), crumbs: [['The Research Laboratory'], ['Research Projects', BASE + '/lab'], [isNew ? 'New project' : r.title || 'Project']],
        actions: isNew ? '' : '<button type="button" class="btn ghost small" id="pjRead">Reading view</button>',
        body: labNote + '<div id="pjReading" class="mo-panel mo-manuscript" hidden>' + (reading || '<p class="mo-empty">Nothing written yet.</p>') + '</div><form id="pjF" class="mo-edit"><div class="mo-edit-main">' + panel('', fieldI('Research title', 'title', r.title, { req: true, wide: true }) + (r._note ? '<input type="hidden" name="from_note" value="' + r._note + '">' : '') + '<p class="mo-small">Write as much or as little as you know. No section is required; Markdown works everywhere.</p>') +
          PGROUPS.map((g, gi) => '<details class="mo-sec"' + (isNew ? (gi === 0 ? ' open' : '') : (g[1].some(filled) || gi === 0 ? ' open' : '')) + '><summary>' + g[0] + ' <span class="mo-small">' + g[1].filter(filled).length + ' of ' + g[1].length + ' written</span></summary>' + g[1].map((k) => { const f2 = pfOf(k); return fieldT(f2[1], f2[0], r[f2[0]], { rows: f2[2], wide: true }); }).join('') +
            (g[1][0] === 'method' && !isNew ? '<h3>Experimental formulas</h3>' + (V.length ? '<ul class="mo-list">' + V.map((v) => '<li><a href="' + BASE + '/formula/' + v.id + '">' + esc(v.potion_name + ' ' + v.version) + '</a> ' + pill(label(VSTAT, v.status)) + '</li>').join('') + '</ul>' : empty('None yet.')) + '<h3>Experiment log</h3>' + (X.length ? '<ul class="mo-list">' + X.map((x2) => '<li><a href="' + BASE + '/experiment/' + x2.id + '">' + esc(x2.title || 'Untitled') + '</a> ' + esc(fmtD(x2.experiment_date)) + ' ' + pill(label(XOUT, x2.outcome), x2.outcome === 'failed' ? 'bad' : x2.outcome === 'successful' ? 'ok' : '') + '</li>').join('') + '</ul>' : empty('None yet.')) : '') + '</details>').join('') +
          (MG.length || NB.length ? panel('Linked notes', (MG.length ? '<h3>Marginalia</h3><ul class="mo-list">' + MG.map((m) => { const sp = P.find((y) => String(y.id) === String(m.spell_id)); return '<li><a href="#/apothecary/potion/' + m.spell_id + '">' + esc(sp ? sp.name : 'Potion') + '</a>: ' + esc(String(m.body).slice(0, 140)) + (m.kind === 'question' ? ' ' + pill(m.status) : '') + '</li>'; }).join('') + '</ul>' : '') + (NB.length ? '<h3>Notebook</h3><ul class="mo-list">' + NB.map((n) => '<li><a href="' + BASE + '/rnote/' + n.id + '">' + esc(n.title || 'Untitled note') + '</a> <span class="mo-small">' + esc(fmtD(n.updated_at)) + '</span></li>').join('') + '</ul>' : '')) : '') + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Status', fieldS('Research state', 'status', PSTAT, r.status, { hint: 'Recorded by you: Proposed → Researching → Experimenting → Inconclusive, Successful or Failed → Archived or Published.' }) + '<p class="mo-saved mo-small">' + (isNew ? 'Not yet saved' : 'Saved') + '</p><div class="mo-bar col"><button class="btn" type="submit">Save project</button></div>') +
          panel('Related Apothecary entries', '<input type="search" id="pjPQ" placeholder="Filter potions" aria-label="Filter potions"><div class="mo-checks scroll">' + P.map((p) => '<label class="mo-check" data-n="' + esc(p.name.toLowerCase()) + '"><input type="checkbox" name="spell" value="' + p.id + '"' + (linked.has(String(p.id)) ? ' checked' : '') + '> ' + esc(p.name) + (p.pub_status !== 'published' ? ' <span class="mo-small">(' + esc(label(PUB, p.pub_status)) + ')</span>' : '') + '</label>').join('') + '</div><p class="mo-small">Linking never publishes anything; it lets the potion editor show this research to you.</p>') +
          (isNew ? '' : panel('Formulations', (V.length ? '<ul class="mo-list">' + V.map((v) => '<li><a href="' + BASE + '/formula/' + v.id + '">' + esc(v.potion_name + ' ' + v.version) + '</a> ' + pill(label(VSTAT, v.status)) + '</li>').join('') + '</ul>' : empty('None yet.')) + '<a class="btn tiny ghost" href="' + BASE + '/formula/new?project=' + id + '">＋ Record a formulation</a>') +
            panel('Experiments', (X.length ? '<ul class="mo-list">' + X.map((x) => '<li><a href="' + BASE + '/experiment/' + x.id + '">' + esc(x.title || 'Untitled') + '</a> ' + esc(fmtD(x.experiment_date)) + ' ' + pill(label(XOUT, x.outcome), x.outcome === 'failed' ? 'bad' : x.outcome === 'successful' ? 'ok' : '') + '</li>').join('') + '</ul>' : empty('None yet.')) + '<a class="btn tiny ghost" href="' + BASE + '/experiment/new?project=' + id + '">＋ Log an experiment</a>')) + '</div></aside></form>'
      }, () => {
        const f = $('#pjF');
        const rb = $('#pjRead'); if (rb) rb.addEventListener('click', () => { const v = $('#pjReading'); v.hidden = !v.hidden; f.hidden = !v.hidden; rb.textContent = v.hidden ? 'Reading view' : 'Back to editing'; });
        $('#pjPQ').addEventListener('input', (e) => { const v = e.target.value.trim().toLowerCase(); $$('.mo-checks label[data-n]').forEach((l) => { l.hidden = !!v && l.dataset.n.indexOf(v) < 0; }); });
        const save = async (auto) => {
          const fd = new FormData(f); const row = { title: String(fd.get('title') || '').trim(), status: fd.get('status'), spell_ids: fd.getAll('spell').map(Number) }; PF.forEach((x) => { row[x[0]] = String(fd.get(x[0]) || ''); });
          if (!row.title) { if (!auto) toast('Give the project a title.'); return; }
          try { if (isNew) { const n = await q(sb.from('research_projects').insert(row).select('id').single()); if (fd.get('from_note')) await q(sb.from('research_notes').update({ project_id: n.id, status: 'converted', updated_at: new Date().toISOString() }).eq('id', fd.get('from_note'))); toast('Project created ✓'); go(BASE + '/project/' + n.id); } else { await q(sb.from('research_projects').update(row).eq('id', id)); dirty = false; savedNote((auto ? 'Autosaved ' : 'Saved ') + hhmm()); if (!auto) toast('Saved ✓ Earlier wording is kept in the research history.'); } } catch (e) { toast(errMsg(e)); }
        };
        markDirty(f, isNew ? null : () => save(true));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); clearTimeout(autosaveTimer); save(false); });
      });
    }
    async function formulas() {
      const [V, X] = await Promise.all([q(sb.from('formula_versions').select('*').order('created_at')), q(sb.from('lab_experiments').select('version_id,outcome'))]);
      const groups = {}; V.forEach((v) => { (groups[v.potion_name || 'Unnamed'] = groups[v.potion_name || 'Unnamed'] || []).push(v); });
      return page({
        title: 'Experimental Formulations', sub: 'Every version of every formula you are developing. A new version never overwrites an earlier one.', crumbs: [['The Research Laboratory'], ['Experimental Formulations']],
        actions: '<a class="btn" href="' + BASE + '/formula/new">＋ New formulation</a>',
        body: labNote + (Object.keys(groups).length ? Object.keys(groups).sort().map((g) => panel(esc(g), '<ol class="mo-versions">' + groups[g].map((v) => '<li><a href="' + BASE + '/formula/' + v.id + '"><b>Version ' + esc(v.version) + '</b>' + (v.title ? ' — ' + esc(v.title) : '') + '</a> ' + pill(label(VSTAT, v.status), v.status === 'approved' ? 'ok' : v.status === 'rejected' ? 'bad' : '') + ' <span class="mo-small">' + X.filter((x) => x.version_id === v.id).length + ' experiment(s) · ' + esc(fmtD(v.created_at)) + '</span>' + (v.changes ? '<br><span class="mo-small">Changes: ' + esc(v.changes.slice(0, 140)) + '</span>' : '') + '</li>').join('') + '</ol>')).join('') : panel('', empty('No formulations recorded yet.')))
      });
    }
    const VF = [['ingredients', 'Ingredients (as written)', 5], ['method', 'Brewing method', 7], ['changes', 'Changes from the previous version', 3], ['rationale', 'Why the changes were made', 3], ['observations', 'Observations', 5], ['results', 'Results', 4], ['notes', 'Notes', 4]];
    async function formula(id) {
      const isNew = id === 'new'; const prm = new URLSearchParams(location.hash.split('?')[1] || '');
      const [v, R, P, X, allV, hist] = await Promise.all([isNew ? Promise.resolve({ version: '1.0', status: 'draft', project_id: prm.get('project') || null, potion_name: '' }) : q(sb.from('formula_versions').select('*').eq('id', id).maybeSingle()), q(sb.from('research_projects').select('id,title')), potionList(), isNew ? Promise.resolve([]) : q(sb.from('lab_experiments').select('*').eq('version_id', id).order('experiment_date')), q(sb.from('formula_versions').select('id,potion_name,version,based_on')), isNew ? Promise.resolve([]) : q(sb.from('research_revisions').select('*').eq('row_id', id).order('saved_at', { ascending: false }).limit(15))]);
      if (!v) return notFound('That formulation');
      if (isNew && prm.get('spell')) { const sp = await q(sb.from('spells').select('id,name,ingredients,body').eq('id', prm.get('spell')).maybeSingle()).catch(() => null); if (sp) Object.assign(v, { potion_name: String(sp.name).split(' — ')[0], spell_id: sp.id, ingredients: sp.ingredients || '', method: sp.body || '', title: 'Variation on the Apothecary formula' }); }
      const base = v.based_on ? allV.find((y) => y.id === v.based_on) : null; const kids = isNew ? [] : allV.filter((y) => y.based_on === id);
      const promoted = isNew ? [] : await q(sb.from('spells').select('id,name,pub_status').eq('source_version_id', id));
      return page({
        title: isNew ? 'New Formulation' : esc(v.potion_name || 'Formulation') + ' — Version ' + esc(v.version), sub: isNew ? 'Record a formula as you would write it in your own notebook.' : esc(label(VSTAT, v.status)) + (base ? ' · based on version ' + esc(base.version) : ''), crumbs: [['The Research Laboratory'], ['Experimental Formulations', BASE + '/formulas'], [isNew ? 'New' : (v.potion_name + ' ' + v.version)]],
        body: labNote + '<form id="fvF" class="mo-edit"><div class="mo-edit-main">' + (isNew ? panel('Start from an existing potion (optional)', '<p class="mo-small">Copies the Apothecary entry’s written ingredients and method into this new formulation so you can record a variation. The Apothecary entry itself is not changed.</p><div class="mo-tools"><select id="fvFrom" aria-label="Existing potion"><option value="">— Choose a potion —</option>' + P.map((p) => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('') + '</select><button type="button" class="btn ghost small" id="fvFromGo">Copy its formula</button></div>') : '') + panel('', '<div class="mo-cols">' + fieldI('Potion name', 'potion_name', v.potion_name, { req: true, list: 'fvPot' }) + fieldI('Version', 'version', v.version, { req: true, max: 12 }) + fieldI('Version title', 'title', v.title, { ph: 'e.g. Revised stabilisation method' }) + '</div><datalist id="fvPot">' + P.map((p) => '<option value="' + esc(p.name) + '">').join('') + '</datalist>' + VF.map((f) => fieldT(f[1], f[0], v[f[0]], { rows: f[2], wide: true })).join('')) +
          (isNew ? '' : panel('Experiments with this version', (X.length ? '<ul class="mo-list">' + X.map((x) => '<li><a href="' + BASE + '/experiment/' + x.id + '">' + esc(x.title || 'Untitled') + '</a> ' + esc(fmtD(x.experiment_date)) + ' ' + pill(label(XOUT, x.outcome), x.outcome === 'failed' ? 'bad' : x.outcome === 'successful' ? 'ok' : '') + '</li>').join('') + '</ul>' : empty('None yet.')) + '<a class="btn tiny ghost" href="' + BASE + '/experiment/new?version=' + id + '">＋ Log an experiment</a>') +
            panel('Earlier wording of this version', hist.length ? '<ul class="mo-act">' + hist.map((h) => '<li><time>' + esc(fmtDT(h.saved_at)) + '</time><details><summary>' + esc(String(h.snapshot.results || h.snapshot.method || h.snapshot.ingredients || '').slice(0, 80) || 'Snapshot') + '</summary>' + VF.map((f) => h.snapshot[f[0]] ? '<p><b>' + f[1] + ':</b> ' + esc(h.snapshot[f[0]]) + '</p>' : '').join('') + '</details></li>').join('') + '</ul>' : empty('No edits yet.'))) + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Version', fieldS('Status', 'status', VSTAT, v.status) + fieldS('Research project', 'project_id', R.map((r) => [r.id, r.title || 'Untitled']), v.project_id, { blank: '— None —' }) + fieldS('Apothecary entry it relates to', 'spell_id', P.map((p) => [p.id, p.name]), v.spell_id, { blank: '— None yet —' }) + '<p class="mo-saved mo-small">' + (isNew ? 'Not yet saved' : 'Saved') + '</p><div class="mo-bar col"><button class="btn" type="submit">Save version</button>' + (isNew ? '' : '<button class="btn ghost" type="button" id="fvNext">Create next version from this</button>') + '</div>') +
          (isNew ? '' : panel('Compare versions', (allV.filter((y) => y.id !== id && y.potion_name === v.potion_name).length ? '<label class="mo-f"><span>Compare version ' + esc(v.version) + ' with</span><select id="fvCmp">' + allV.filter((y) => y.id !== id && y.potion_name === v.potion_name).map((y) => '<option value="' + y.id + '"' + (base && base.id === y.id ? ' selected' : '') + '>Version ' + esc(y.version) + '</option>').join('') + '</select></label><a class="btn ghost small" id="fvCmpGo" href="#">Compare side by side</a>' : empty('No other version of ' + (v.potion_name || 'this formula') + ' yet.')))) +
          (isNew ? '' : panel('Lineage', (base ? '<p>Based on <a href="' + BASE + '/formula/' + base.id + '">version ' + esc(base.version) + '</a></p>' : '<p class="mo-small">First version.</p>') + (kids.length ? '<p>Later versions: ' + kids.map((k) => '<a href="' + BASE + '/formula/' + k.id + '">' + esc(k.version) + '</a>').join(', ') + '</p>' : '')) +
            panel('Publication', (promoted.length ? '<p>Already copied into the Apothecary as: ' + promoted.map((p) => '<a href="' + BASE + '/potion/' + p.id + '">' + esc(p.name) + '</a> ' + pubPill(p.pub_status)).join(', ') + '</p>' : '') + '<p class="mo-small">Copies this version’s ingredients and method into a new <b>private draft</b> Apothecary entry for you to review. Nothing is published, and later edits here will not change that entry.</p><button class="btn ghost" type="button" id="fvPromote"' + (v.status === 'approved' ? '' : ' disabled') + '>Create a new Apothecary draft from this version</button>' + (v.spell_id ? '<button class="btn ghost" type="button" id="fvRevise"' + (v.status === 'approved' ? '' : ' disabled') + '>Prepare a revised draft of the linked entry</button><p class="mo-small">A revised draft is a private copy of the linked Apothecary entry with this version’s ingredients and method. The published entry stays exactly as it is until you replace it yourself.</p>' : '') + (v.status === 'approved' ? '' : '<p class="mo-small">Mark this version Approved and save to enable this.</p>'))) + '</div></aside></form>'
      }, () => {
        const f = $('#fvF');
        const collect = () => { const fd = new FormData(f); const row = { potion_name: String(fd.get('potion_name') || '').trim(), version: String(fd.get('version') || '').trim(), title: String(fd.get('title') || ''), status: fd.get('status'), project_id: fd.get('project_id') || null, spell_id: fd.get('spell_id') ? Number(fd.get('spell_id')) : null }; VF.forEach((x) => { row[x[0]] = String(fd.get(x[0]) || ''); }); return row; };
        const save = async (auto) => { const row = collect(); if (!row.potion_name || !row.version) { if (!auto) toast('A formulation needs a potion name and a version.'); return; } try { if (isNew) { const n = await q(sb.from('formula_versions').insert(row).select('id').single()); toast('Formulation recorded ✓'); go(BASE + '/formula/' + n.id); } else { await q(sb.from('formula_versions').update(row).eq('id', id)); dirty = false; savedNote((auto ? 'Autosaved ' : 'Saved ') + hhmm()); if (!auto) { toast('Saved ✓ The earlier wording is kept.'); route(); } } } catch (e) { toast(errMsg(e)); } };
        markDirty(f, isNew ? null : () => save(true));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); clearTimeout(autosaveTimer); save(false); });
        const cg = $('#fvCmpGo'); if (cg) cg.addEventListener('click', (e) => { e.preventDefault(); const o = $('#fvCmp').value; const older = allV.find((y) => y.id === o); go(BASE + '/compare/' + o + '/' + id); });
        const nx = $('#fvNext'); if (nx) nx.addEventListener('click', async () => {
          const row = collect(); const m = row.version.match(/^(\d+)\.(\d+)$/); const nv = m ? m[1] + '.' + (Number(m[2]) + 1) : row.version + '-b';
          try { const n = await q(sb.from('formula_versions').insert(Object.assign({}, row, { version: nv, based_on: id, status: 'draft', changes: '', rationale: '', observations: '', results: '', notes: '', title: '' })).select('id').single()); if (v.status === 'draft' || v.status === 'testing') await q(sb.from('formula_versions').update({ status: 'superseded' }).eq('id', id)); toast('Version ' + nv + ' created ✓ Version ' + row.version + ' is preserved.'); go(BASE + '/formula/' + n.id); } catch (e) { toast(errMsg(e)); }
        });
        const fg = $('#fvFromGo'); if (fg) fg.addEventListener('click', async () => {
          const sid = $('#fvFrom').value; if (!sid) return;
          const sp = await q(sb.from('spells').select('id,name,ingredients,body').eq('id', sid).maybeSingle());
          if (!sp) return;
          const E = f.elements; E.potion_name.value = String(sp.name).split(' — ')[0]; E.ingredients.value = sp.ingredients || ''; E.method.value = sp.body || ''; E.spell_id.value = String(sp.id); if (!E.title.value) E.title.value = 'Variation on the Apothecary formula';
          dirty = true; savedNote('Unsaved changes'); toast('Formula copied from ' + sp.name + '. Record your variation, then save.');
        });
        const rv = $('#fvRevise'); if (rv) rv.addEventListener('click', async () => {
          if (dirty) { toast('Save the version first.'); return; }
          try {
            const orig = await q(sb.from('spells').select('*').eq('id', v.spell_id).single());
            const copy = Object.assign({}, orig); ['id', 'created_at', 'updated_at', 'author_id'].forEach((k) => { delete copy[k]; });
            const ev = Object.assign({}, orig.evidence || {}); ev.method = { status: 'unverified', note: 'Revised in the Research Laboratory (' + v.potion_name + ' ' + v.version + '); not yet confirmed.' };
            Object.assign(copy, { name: orig.name + ' (revised draft from ' + v.version + ')', ingredients: v.ingredients, ingredient_lines: parseIngredientText(v.ingredients), body: v.method, steps: [], pub_status: 'draft', visibility: 'owner', source_version_id: id, evidence: ev, hist_reviewed: orig.hist_reviewed });
            const n = await q(sb.from('spells').insert(copy).select('id').single());
            await audit('formula.revised_draft', 'potion', n.id, null, { from: v.potion_name + ' ' + v.version, original: orig.id });
            toast('Revised private draft created ✓ The published entry is unchanged.'); go(BASE + '/potion/' + n.id);
          } catch (e) { toast(errMsg(e)); }
        });
        const pr = $('#fvPromote'); if (pr) pr.addEventListener('click', async () => {
          if (dirty) { toast('Save the version first.'); return; }
          try {
            const n = await q(sb.from('spells').insert({ kind: 'Potion', name: v.potion_name + ' (from formulation ' + v.version + ')', category: 'Other', designation: 'Original', origin: 'Custom', research_status: 'experimental', pub_status: 'draft', visibility: 'owner', ingredients: v.ingredients, ingredient_lines: parseIngredientText(v.ingredients), body: v.method, source_version_id: id, shared: true }).select('id').single());
            await audit('formula.promoted', 'potion', n.id, null, { from: v.potion_name + ' ' + v.version });
            toast('Private draft entry created ✓ Review it before publishing.'); go(BASE + '/potion/' + n.id);
          } catch (e) { toast(errMsg(e)); }
        });
      });
    }
    async function experiments() {
      const [X, V, R] = await Promise.all([q(sb.from('lab_experiments').select('*').order('experiment_date', { ascending: false })), q(sb.from('formula_versions').select('id,potion_name,version')), q(sb.from('research_projects').select('id,title'))]);
      const vBy = {}; V.forEach((v) => { vBy[v.id] = v; }); const rBy = {}; R.forEach((r) => { rBy[r.id] = r; });
      return page({
        title: 'Brewing Observations', sub: 'Your record of experiments as they happened in roleplay. Outcomes are never calculated.', crumbs: [['The Research Laboratory'], ['Brewing Observations']],
        actions: '<a class="btn" href="' + BASE + '/experiment/new">＋ Record experiment</a>',
        body: labNote + panel('', '<div class="mo-tools"><select id="exO" aria-label="Outcome"><option value="">Any outcome</option>' + opt(XOUT, '') + '</select></div>' + (X.length ? '<div class="mo-table"><table id="exT"><thead><tr><th>Date</th><th>Experiment</th><th>Formula</th><th>Project</th><th>Outcome</th></tr></thead><tbody>' + X.map((x) => '<tr data-o="' + x.outcome + '"><td>' + esc(fmtD(x.experiment_date)) + '</td><td><a href="' + BASE + '/experiment/' + x.id + '">' + esc(x.title || 'Untitled') + '</a></td><td>' + (vBy[x.version_id] ? esc(vBy[x.version_id].potion_name + ' ' + vBy[x.version_id].version) : '—') + '</td><td>' + (rBy[x.project_id] ? esc(rBy[x.project_id].title) : '—') + '</td><td>' + pill(label(XOUT, x.outcome), x.outcome === 'failed' ? 'bad' : x.outcome === 'successful' ? 'ok' : '') + '</td></tr>').join('') + '</tbody></table></div>' : empty('No experiments recorded yet.')))
      }, () => { const o = $('#exO'); o.insertAdjacentHTML('afterend', '<p class="mo-empty" id="exNone" hidden>No experiment has that outcome.</p>'); o.addEventListener('change', () => { let any = false; $$('#exT tr[data-o]').forEach((tr) => { tr.hidden = !!o.value && tr.dataset.o !== o.value; any = any || !tr.hidden; }); $('#exNone').hidden = any || !$$('#exT tr[data-o]').length; }); });
    }
    /* Side-by-side comparison of two formulation versions. Lines only in one version are marked. */
    async function compare(aId, bId) {
      const [A, B] = await Promise.all([q(sb.from('formula_versions').select('*').eq('id', aId).maybeSingle()), q(sb.from('formula_versions').select('*').eq('id', bId).maybeSingle())]);
      if (!A || !B) return notFound('One of those versions');
      const linesOf = (t) => String(t || '').split(/\n+/).map((x) => x.trim()).filter(Boolean);
      const col = (t, other, cls) => { const L = linesOf(t), O = linesOf(other); return L.length ? L.map((x) => '<p class="' + (O.indexOf(x) < 0 ? cls : 'same') + '">' + esc(x) + '</p>').join('') : '<p class="mo-small">— nothing recorded —</p>'; };
      const rows = [['title', 'Version title']].concat(VF, [['status', 'Status']]);
      const changed = rows.filter((r) => String(A[r[0]] || '').trim() !== String(B[r[0]] || '').trim()).length;
      return page({
        title: 'Compare: ' + esc(A.potion_name || 'Formulation'), sub: 'Version ' + esc(A.version) + ' beside version ' + esc(B.version) + '. ' + changed + ' of ' + rows.length + ' sections differ. Neither version is changed by comparing.',
        crumbs: [['The Research Laboratory'], ['Experimental Formulations', BASE + '/formulas'], ['Compare ' + A.version + ' and ' + B.version]],
        actions: '<a class="btn ghost small" href="' + BASE + '/formula/' + A.id + '">Open ' + esc(A.version) + '</a><a class="btn ghost small" href="' + BASE + '/formula/' + B.id + '">Open ' + esc(B.version) + '</a><a class="btn ghost small" href="' + BASE + '/compare/' + B.id + '/' + A.id + '">Swap sides</a>',
        body: labNote + panel('', '<p class="mo-small"><span class="mo-cmp-key del">Only in ' + esc(A.version) + '</span> <span class="mo-cmp-key add">Only in ' + esc(B.version) + '</span></p><div class="mo-table"><table class="mo-cmp"><thead><tr><th>Section</th><th>Version ' + esc(A.version) + ' <span class="mo-small">' + esc(label(VSTAT, A.status)) + '</span></th><th>Version ' + esc(B.version) + ' <span class="mo-small">' + esc(label(VSTAT, B.status)) + '</span></th></tr></thead><tbody>' +
          rows.map((r) => { const a = r[0] === 'status' ? label(VSTAT, A.status) : A[r[0]], b = r[0] === 'status' ? label(VSTAT, B.status) : B[r[0]]; const same = String(a || '').trim() === String(b || '').trim(); return '<tr class="' + (same ? 'same' : 'diff') + '"><th scope="row">' + esc(r[1]) + (same ? '<br><span class="mo-small">unchanged</span>' : '') + '</th><td>' + col(a, b, 'del') + '</td><td>' + col(b, a, 'add') + '</td></tr>'; }).join('') + '</tbody></table></div>')
      });
    }
    const XF = [['ingredients', 'Ingredients used', 4], ['preparation', 'Preparation', 5], ['expected', 'Expected observations', 4], ['observed', 'Actual observations', 6], ['discrepancies', 'Discrepancies', 4], ['notes', 'Researcher’s notes', 5]];
    async function experiment(id) {
      const isNew = id === 'new'; const prm = new URLSearchParams(location.hash.split('?')[1] || '');
      const [V, R, P, DI] = await Promise.all([q(sb.from('formula_versions').select('id,potion_name,version,project_id,spell_id,ingredients,method')), q(sb.from('research_projects').select('id,title')), potionList(), q(sb.from('diary_entries').select('id,title,entry_date,entry_no').order('created_at', { ascending: false })).catch(() => [])]);
      let x;
      if (isNew) { const vv = V.find((v) => v.id === prm.get('version')); x = { experiment_date: today(), outcome: 'not_recorded', version_id: vv ? vv.id : null, project_id: prm.get('project') || (vv ? vv.project_id : null), spell_id: vv ? vv.spell_id : null, ingredients: vv ? vv.ingredients : '', preparation: vv ? vv.method : '' }; }
      else x = await q(sb.from('lab_experiments').select('*').eq('id', id).maybeSingle());
      if (!x) return notFound('That experiment');
      return page({
        title: isNew ? 'Record Experiment' : esc(x.title || 'Experiment'), sub: isNew ? 'Record what actually happened. You decide the outcome.' : esc(fmtD(x.experiment_date)) + ' · ' + esc(label(XOUT, x.outcome)), crumbs: [['The Research Laboratory'], ['Brewing Observations', BASE + '/experiments'], [isNew ? 'New' : x.title || 'Experiment']],
        body: labNote + '<form id="exF" class="mo-edit"><div class="mo-edit-main">' + panel('', '<div class="mo-cols">' + fieldI('Title', 'title', x.title, { req: true, wide: true }) + fieldI('Experiment date', 'experiment_date', x.experiment_date, { type: 'date' }) + '</div>' + XF.map((f) => fieldT(f[1], f[0], x[f[0]], { rows: f[2], wide: true })).join('')) + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Record', fieldS('Outcome (your judgement)', 'outcome', XOUT, x.outcome) + fieldS('Formula used', 'version_id', V.map((v) => [v.id, v.potion_name + ' ' + v.version]), x.version_id, { blank: '— None —' }) + fieldS('Research project', 'project_id', R.map((r) => [r.id, r.title || 'Untitled']), x.project_id, { blank: '— None —' }) + fieldS('Apothecary entry', 'spell_id', P.map((p) => [p.id, p.name]), x.spell_id, { blank: '— None —' }) + fieldS('Diary scene', 'diary_id', DI.map((d) => [d.id, (d.entry_no ? String(d.entry_no).padStart(3, '0') + ' · ' : '') + (d.title || 'Untitled') + (d.entry_date ? ' (' + d.entry_date + ')' : '')]), x.diary_id, { blank: '— None —' }) + (x.diary_id ? '<p class="mo-small"><a href="#/diary/' + x.diary_id + '">Open the diary entry →</a></p>' : '') + '<p class="mo-saved mo-small">' + (isNew ? 'Not yet saved' : 'Saved') + '</p><div class="mo-bar col"><button class="btn" type="submit">Save experiment</button></div>') + '</div></aside></form>'
      }, () => {
        const f = $('#exF');
        const save = async (auto) => { const fd = new FormData(f); const row = { title: String(fd.get('title') || '').trim(), experiment_date: fd.get('experiment_date') || today(), outcome: fd.get('outcome'), version_id: fd.get('version_id') || null, project_id: fd.get('project_id') || null, spell_id: fd.get('spell_id') ? Number(fd.get('spell_id')) : null, diary_id: fd.get('diary_id') ? Number(fd.get('diary_id')) : null }; XF.forEach((y) => { row[y[0]] = String(fd.get(y[0]) || ''); }); if (!row.title) { if (!auto) toast('Give the experiment a title.'); return; } try { if (isNew) { const n = await q(sb.from('lab_experiments').insert(row).select('id').single()); toast('Experiment recorded ✓'); go(BASE + '/experiment/' + n.id); } else { await q(sb.from('lab_experiments').update(row).eq('id', id)); dirty = false; savedNote((auto ? 'Autosaved ' : 'Saved ') + hhmm()); if (!auto) toast('Saved ✓'); } } catch (e) { toast(errMsg(e)); } };
        markDirty(f, isNew ? null : () => save(true));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); clearTimeout(autosaveTimer); save(false); });
      });
    }

    /* =================================================================
       ADMINISTRATION
    ================================================================= */
    async function accounts() {
      const A = await apprentices();
      return page({
        title: 'Apprentice Accounts', sub: 'Logins and standing. Character names, usernames and passwords are changed on each apprentice’s Account tab.', crumbs: [['Administration'], ['Apprentice Accounts']],
        actions: '<a class="btn" href="' + BASE + '/new">＋ Add apprentice</a>',
        body: panel('', A.length ? '<div class="mo-table"><table id="acT"><thead><tr><th>Character name</th><th>Username</th><th>Level</th><th>Standing</th><th>Account created</th><th></th></tr></thead><tbody>' + A.map((a) => '<tr data-id="' + a.id + '"><td><b>' + esc(nameOf(a)) + '</b></td><td>' + esc(a.username) + '</td><td>' + esc(a.appr_level || 'Apprentice') + '</td><td><select data-k="appr_status" aria-label="Standing for ' + esc(nameOf(a)) + '">' + opt(STANDING, a.appr_status) + '</select></td><td>' + esc(fmtD(a.created_at)) + '</td><td><a class="btn small" href="' + BASE + '/a/' + a.id + '/account">Manage</a></td></tr>').join('') + '</tbody></table></div><p class="mo-small">Suspended and archived apprentices are locked out by the database at once. Set Active to restore them; nothing is lost.</p>' : empty('No apprentices yet.'))
      }, () => { const t = $('#acT'); if (t) t.addEventListener('change', async (e) => { try { await q(sb.from('profiles').update({ appr_status: e.target.value }).eq('id', e.target.closest('tr').dataset.id)); toast('Standing saved ✓'); } catch (er) { toast(errMsg(er)); route(); } }); });
    }
    async function accessPage() {
      const [A, rv, pacc, lacc, P, X] = await Promise.all([apprentices(), q(sb.from('apprentice_reveals').select('apprentice_id')), q(sb.from('potion_access').select('*')), q(sb.from('lexicon_access').select('*')), potionList(), q(sb.from('lexicon').select('id,term,visibility'))]);
      const pBy = {}; P.forEach((p) => { pBy[String(p.id)] = p; }); const xBy = {}; X.forEach((x) => { xBy[x.id] = x; });
      return page({
        title: 'Access &amp; Permissions', sub: 'What each login can reach. All of it is enforced by the database, not by hiding buttons.', crumbs: [['Administration'], ['Access & Permissions']],
        body: panel('Apprentices', A.length ? '<div class="mo-table"><table><thead><tr><th>Apprentice</th><th>Standing</th><th>Portal</th><th>Lessons released</th><th>Restricted potions</th><th>Restricted Lexicon</th><th></th></tr></thead><tbody>' + A.map((a) => { const pp = pacc.filter((y) => y.apprentice_id === a.id).map((y) => pBy[String(y.spell_id)]).filter(Boolean); const xx = lacc.filter((y) => y.apprentice_id === a.id).map((y) => xBy[y.lexicon_id]).filter(Boolean); return '<tr><td><b>' + esc(nameOf(a)) + '</b></td><td>' + pill(label(STANDING, a.appr_status)) + '</td><td>' + (a.appr_status === 'active' ? pill('Open', 'ok') : pill('Locked out', 'bad')) + '</td><td>' + rv.filter((r) => r.apprentice_id === a.id).length + '</td><td class="mo-small">' + (pp.length ? esc(pp.map((p) => p.name).join(', ')) : '—') + '</td><td class="mo-small">' + (xx.length ? esc(xx.map((x) => x.term).join(', ')) : '—') + '</td><td><a href="' + BASE + '/a/' + a.id + '/account">Change</a></td></tr>'; }).join('') + '</tbody></table></div>' : empty('No apprentices.')) +
          panel('Always private to you', '<ul class="mo-list"><li>The Master’s Office and the rest of the Command Centre: apprentices are sent to their own portal and refused here.</li><li>Instructor scripts, opening dialogue, suggested answers, rubrics and private notes: owner-only columns; the apprentice API returns apprentice-facing fields only.</li><li>Lessons that are Planned, Draft or Archived, and any lesson not released to that apprentice.</li><li>Apothecary entries that are unpublished or Owner only, Selected entries not granted, and every entry’s private notes and theoretical explanation.</li><li>The whole Research Laboratory, change histories, the audit log and these settings.</li><li>Every apprentice’s records, from every other apprentice.</li></ul>')
      });
    }
    async function settings() {
      const S0 = await q(sb.from('office_settings').select('*')); const S = {}; S0.forEach((s) => { S[s.key] = s.value; });
      return page({
        title: 'Settings', sub: 'Defaults for The Master’s Office.', crumbs: [['Administration'], ['Settings']],
        body: panel('', '<form id="stF" class="mo-form"><div class="mo-cols">' + fieldS('New potion entries will be visible to', 'new_potion_visibility', VISI, S.new_potion_visibility || 'owner', { hint: 'New entries always start as drafts; this is who may read them once published.' }) + fieldS('New lessons start as', 'new_lesson_status', LESSON_STATUS.slice(0, 3), S.new_lesson_status || 'draft') + '</div><label class="mo-check"><input type="checkbox" name="autosave"' + (S.autosave === false ? '' : ' checked') + '> Autosave while I write (drafts save to the database; published entries are kept on this device until I save)</label><div class="mo-bar"><button class="btn" type="submit">Save settings</button></div></form>') +
          panel('Links', '<ul class="mo-list"><li><a href="apothecary/" target="_blank" rel="noopener">The public entrance to The Bellamy Apothecary</a></li><li><a href="#/apothecary">The Command Centre Apothecary</a> (your original reference view; it reads the same entries)</li><li><a href="#/apprentices/guide">The curriculum and assessment guide</a></li></ul>')
      }, () => { $('#stF').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); try { await q(sb.from('office_settings').upsert([{ key: 'new_potion_visibility', value: fd.get('new_potion_visibility') }, { key: 'new_lesson_status', value: fd.get('new_lesson_status') }, { key: 'autosave', value: !!fd.get('autosave') }].map((r) => Object.assign(r, { updated_at: new Date().toISOString() })), { onConflict: 'key' })); toast('Settings saved ✓'); } catch (e) { toast(errMsg(e)); } }); });
    }
    async function auditPage() {
      const [A, au, gh] = await Promise.all([apprentices(), q(sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(200)), q(sb.from('grade_history').select('*').order('created_at', { ascending: false }).limit(200))]);
      const by = {}; A.forEach((a) => { by[a.id] = a; });
      const rows = [].concat(au.map((x) => [x.created_at, x.action.split('.')[0], auditText(x, by), x.apprentice_id]), gh.map((g) => [g.created_at, 'grade', nameOf(by[g.apprentice_id]) + ' — ' + (g.label || g.kind) + ': ' + (g.previous_grade ? g.previous_grade + ' → ' : '') + (g.grade || 'cleared') + (g.explanation ? ' (' + g.explanation + ')' : ''), g.apprentice_id])).sort((x, y) => (x[0] < y[0] ? 1 : -1));
      return page({
        title: 'Audit History', sub: 'Sensitive operations, recorded as they happen: account changes, releases, password resets, publication changes and every grade.', crumbs: [['Administration'], ['Audit History']],
        body: panel('', '<div class="mo-tools"><select id="auA" aria-label="Apprentice"><option value="">Everyone</option>' + A.map((a) => '<option value="' + a.id + '">' + esc(nameOf(a)) + '</option>').join('') + '</select><select id="auK" aria-label="Kind"><option value="">All kinds</option>' + Array.from(new Set(rows.map((r) => r[1]))).map((k) => '<option>' + esc(k) + '</option>').join('') + '</select></div>' +
          (rows.length ? '<ul class="mo-act" id="auL">' + rows.map((r) => '<li data-a="' + (r[3] || '') + '" data-k="' + esc(r[1]) + '"><time>' + esc(fmtDT(r[0])) + '</time>' + pill(r[1]) + '<span>' + esc(r[2]) + '</span></li>').join('') + '</ul>' : empty('Nothing recorded yet.')))
      }, () => { const f = () => { const a = $('#auA').value, k = $('#auK').value; $$('#auL li').forEach((li) => { li.hidden = !!((a && li.dataset.a !== a) || (k && li.dataset.k !== k)); }); }; $('#auA').addEventListener('change', f); $('#auK').addEventListener('change', f); });
    }

    /* ---------- assessment ledger: one apprentice, one lesson ----------
       Teaching, assessing, completing and publishing are separate actions.
       Nothing becomes visible to the apprentice without a save that lists it first. */
    async function assessEditor(aId, lId) {
      const [A, L] = await Promise.all([apprentices(), lessonList()]);
      const a = A.find((x) => x.id === aId) || A[0];
      if (!a) return page({ title: 'Assessment Ledger', body: panel('', empty('Add an apprentice first.')) });
      const l = L.find((x) => x.id === lId) || L[0];
      if (!l) return notFound('That lesson');
      const [p0, rv, hwRows] = await Promise.all([
        q(sb.from('apprentice_progress').select('*').eq('apprentice_id', a.id).eq('lesson_id', l.id).maybeSingle()),
        q(sb.from('apprentice_reveals').select('created_at').eq('apprentice_id', a.id).eq('lesson_id', l.id).maybeSingle()),
        q(sb.from('apprentice_notebook').select('id,status,updated_at').eq('apprentice_id', a.id).eq('lesson_id', l.id).eq('kind', 'homework').order('updated_at', { ascending: false }).limit(1))
      ]);
      const p = Object.assign({ status: 'not_taught', grade: null, assessment_status: 'not_assessed', competencies: {}, notes: '', strengths: '', improvements: '', feedback: '', taught_on: null, duration: '', show_content: false, show_summary: false, show_homework: false, grade_published: false, grade_published_at: null, feedback_published: '', feedback_published_at: null, feedback_prev: '', feedback_prev_at: null }, p0 || {});
      const revealed = !!rv, hw = hwRows[0];
      const who = esc(nameOf(a));
      const teachOf = (st, shown) => st === 'confirmed' ? 'completed' : st === 'taught' ? 'taught' : shown ? 'released' : 'locked';
      const t0 = teachOf(p.status, revealed);
      const gOpts = GRADES.map((g) => [g[0], g[0] + ' — ' + g[1]]);
      const fbState = (draft) => !p.feedback_published ? (String(draft || '').trim() ? ['Draft · not published', 'warn'] : ['None written', '']) : (draft !== p.feedback_published ? ['Published · newer draft not yet published', 'warn'] : ['Published ' + fmtDT(p.feedback_published_at), 'ok']);
      const VIS = [['vis_title', 'Lesson title & objectives', revealed], ['vis_content', 'Full lesson content', p.show_content], ['vis_summary', 'Summary & revision notes', p.show_summary], ['vis_homework', 'Homework', p.show_homework], ['vis_grade', 'Grade', p.grade_published]];
      const idx = L.findIndex((x) => x.id === l.id), prev = L[idx - 1], next = L[idx + 1];
      const href = (x) => BASE + '/assess/' + a.id + '/' + x.id;
      const comps = p.competencies || {};
      const fb = fbState(p.feedback);
      const contentOk = ['ready', 'released'].indexOf(l.lesson_status) >= 0;
      return page({
        title: 'Assessment Ledger', sub: '<b>' + esc(l.code) + ' · ' + esc(l.title) + '</b> — ' + who + '. Teaching, assessing, completing and publishing are separate: nothing here reaches ' + who + ' until you save it and it is marked Visible or Published.',
        crumbs: [['My Apprentices', BASE + '/apprentices'], [nameOf(a), BASE + '/a/' + a.id + '/lessons'], ['Assessment · ' + l.code]],
        actions: (prev ? '<a class="btn ghost small" href="' + href(prev) + '">← ' + esc(prev.code) + '</a>' : '') + '<a class="btn ghost small" href="#/apprentices/' + l.id + '" data-sel="' + a.id + '">Teaching view</a>' + (next ? '<a class="btn ghost small" href="' + href(next) + '">' + esc(next.code) + ' →</a>' : ''),
        body: '<form id="asF" class="mo-edit mo-assess" novalidate><div class="mo-edit-main">' +
          panel('A. Lesson Details', '<div class="mo-cols">' + fieldS('Apprentice', 'appr', A.map((x) => [x.id, nameOf(x) + (x.appr_status !== 'active' ? ' (' + label(STANDING, x.appr_status) + ')' : '')]), a.id) + fieldS('Lesson', 'lesson', L.map((x) => [x.id, x.code + ' · ' + x.title]), l.id) +
            fieldI('Teaching date', 'taught_on', p.taught_on || '', { type: 'date' }) + fieldI('Duration (optional)', 'duration', p.duration, { ph: 'e.g. one evening, two sessions', max: 80 }) +
            fieldS('Teaching status', 'teach', TEACH, t0, { hint: 'Changing this never publishes content, a grade or feedback. Only you can mark a lesson Completed.' }) + '</div>' +
            (contentOk ? '' : '<div class="mo-note warn">This lesson’s content is <b>' + esc(label(LESSON_STATUS, l.lesson_status)) + '</b>, so it cannot be released yet. Mark it Ready in the <a href="' + BASE + '/lesson/' + l.id + '">lesson editor</a> first.</div>')) +
          panel('B. Assessment', '<div class="mo-cols">' + fieldS('Assessment status', 'astat', ASTAT, p.assessment_status) + fieldS('Overall grade', 'grade', gOpts, p.grade, { blank: 'Not yet graded' }) + '</div>' +
            '<label class="mo-f wide" id="whyBox" hidden><span>Reason for changing the grade (kept in the grade history)</span><input name="why" maxlength="300" placeholder="Optional"></label>' +
            (hw && hw.status !== 'draft' ? '<div class="mo-note">' + who + '’s homework for this lesson is <b>' + esc(label(NSTAT, hw.status)) + '</b> (' + esc(fmtD(hw.updated_at)) + '). <a href="' + BASE + '/homework/' + hw.id + '">Open it →</a></div>' : '') +
            '<h3 class="mo-h3">Practical &amp; Theoretical Competencies</h3><p class="mo-small">Tick only those this lesson assessed. Each may have a grade, a short observation, or both. They reach ' + who + ' only with the overall grade, once you publish it.</p><div class="mo-comps">' +
            COMPS.map((c) => { const x = comps[c[0]]; return '<div class="mo-comp' + (x ? ' on' : '') + '" data-c="' + c[0] + '"><label class="mo-check"><input type="checkbox" data-k="on"' + (x ? ' checked' : '') + '> <b>' + esc(c[1]) + '</b></label><div class="mo-comp-f"' + (x ? '' : ' hidden') + '><select data-k="grade" aria-label="Grade for ' + esc(c[1]) + '">' + opt(gOpts, x && x.grade, 'Not yet graded') + '</select><input data-k="note" maxlength="300" value="' + esc((x && x.note) || '') + '" placeholder="Short observation" aria-label="Observation for ' + esc(c[1]) + '"></div></div>'; }).join('') + '</div>') +
          panel('C. Instructor’s Private Record ' + tag({ priv: true }), '<p class="mo-small">Visible only to you. It is never sent to ' + who + '’s portal, whatever the visibility settings say.</p>' +
            fieldT('Account of the lesson', 'notes', p.notes, { rows: 8, wide: true, ph: 'Write it naturally: what was discussed, how they answered, misconceptions, practical difficulties, topics to revise, what to do next…' }) +
            '<div class="mo-cols">' + fieldT('Strengths demonstrated', 'strengths', p.strengths, { rows: 3 }) + fieldT('Areas for improvement', 'improvements', p.improvements, { rows: 3 }) + '</div>') +
          panel('D. Feedback from Mistress Bellamy ' + tag({ appr: true }), '<p class="mo-small">Status: <span id="fbState">' + pill(fb[0], fb[1]) + '</span></p>' +
            fieldT('Written feedback', 'feedback', p.feedback, { rows: 6, wide: true, hint: 'Saving keeps this as a draft. ' + who + ' sees it only after you press <b>Publish feedback</b>.' }) +
            (p.feedback_published && p.feedback_published !== p.feedback ? '<details class="mo-sec"><summary>What ' + who + ' currently sees (published ' + esc(fmtDT(p.feedback_published_at)) + ')</summary>' + md(p.feedback_published) + '</details>' : '') +
            (p.feedback_prev ? '<details class="mo-sec"><summary>Previous published version (' + esc(fmtDT(p.feedback_prev_at)) + ')</summary>' + md(p.feedback_prev) + '</details>' : '') +
            (p.feedback_published ? '<div class="mo-bar"><button class="btn ghost small" type="button" id="fbWd">Withdraw published feedback</button></div>' : '')) +
          '</div><aside class="mo-edit-side"><div class="mo-sticky">' +
          panel('E. Visibility &amp; Save', '<p class="mo-small">What ' + who + ' can see. Nothing changes until you save, and you are shown the list first.</p><ul class="mo-vis">' +
            VIS.map((v) => '<li><label class="mo-check"><input type="checkbox" name="' + v[0] + '"' + (v[2] ? ' checked' : '') + '> ' + v[1] + '</label><span data-st="' + v[0] + '"></span></li>').join('') +
            '<li><span>Written feedback</span><span id="fbState2">' + pill(fb[0].split(' · ')[0].replace(/ \d.*$/, ''), fb[1]) + '</span></li>' +
            '<li class="mo-small"><span>Instructor’s record &amp; suggested answers</span><span>' + pill('Always private') + '</span></li></ul>' +
            '<div id="asConfirm"></div><p class="mo-saved mo-small">' + (p0 ? 'Saved ' + esc(fmtDT(p0.updated_at)) : 'Nothing recorded yet') + '</p>' +
            '<div class="mo-bar col"><button class="btn ghost" type="button" data-save="draft">Save draft</button><button class="btn" type="button" data-save="assess">Save assessment</button><button class="btn" type="button" data-save="publish">Publish feedback…</button></div>' +
            '<p class="mo-small">Save draft keeps everything as it is. Save assessment also marks the assessment <b>Assessed</b>. Neither publishes feedback.</p>') +
          '</div></aside></form>'
      }, () => {
        wireSel();
        const f = $('#asF'), el = (n) => f.elements[n];
        markDirty(f);
        ['appr', 'lesson'].forEach((n) => {
          const s = el(n), orig = s.value;
          s.addEventListener('input', (e) => e.stopPropagation());
          s.addEventListener('change', () => {
            if (dirty && !window.confirm('You have unsaved changes. Leave this assessment without saving them?')) { s.value = orig; return; }
            go(BASE + '/assess/' + el('appr').value + '/' + el('lesson').value);
          });
        });
        const SAVED = { vis_title: revealed, vis_content: p.show_content, vis_summary: p.show_summary, vis_homework: p.show_homework, vis_grade: p.grade_published };
        const paint = () => {
          VIS.forEach((v) => { const on = el(v[0]).checked, was = SAVED[v[0]]; const nm = v[0] === 'vis_grade' ? ['Published', 'Private'] : v[0] === 'vis_homework' ? ['Published', 'Private'] : ['Visible', 'Private']; $('[data-st=' + v[0] + ']', f).innerHTML = on === was ? pill(on ? nm[0] : nm[1], on ? 'ok' : '') : pill((on ? nm[0] : nm[1]) + ' on save', 'warn'); });
          const s = fbState(el('feedback').value); $('#fbState').innerHTML = pill(s[0], s[1]);
          $('#whyBox').hidden = !(p.grade && el('grade').value !== p.grade);
        };
        paint();
        f.addEventListener('input', paint);
        el('teach').addEventListener('change', () => {
          const t = el('teach').value;
          if (t === 'locked') el('vis_title').checked = false;
          if (t === 'released') el('vis_title').checked = true;
          if ((t === 'taught' || t === 'completed') && !el('taught_on').value) el('taught_on').value = today();
          paint();
        });
        el('vis_title').addEventListener('change', () => { const t = el('teach').value; if (t === 'locked' && el('vis_title').checked) el('teach').value = 'released'; if (t === 'released' && !el('vis_title').checked) el('teach').value = 'locked'; paint(); });
        $$('.mo-comp', f).forEach((box) => $('[data-k=on]', box).addEventListener('change', (e) => { box.classList.toggle('on', e.target.checked); $('.mo-comp-f', box).hidden = !e.target.checked; }));
        const collect = () => {
          const c = {}; $$('.mo-comp', f).forEach((box) => { if ($('[data-k=on]', box).checked) c[box.dataset.c] = { grade: $('[data-k=grade]', box).value || null, note: $('[data-k=note]', box).value.trim() }; });
          return { teach: el('teach').value, taught_on: el('taught_on').value || null, duration: el('duration').value.trim(), astat: el('astat').value, grade: el('grade').value || null, why: (el('why').value || '').trim(), competencies: c, notes: el('notes').value, strengths: el('strengths').value, improvements: el('improvements').value, feedback: el('feedback').value, vis_title: el('vis_title').checked, vis_content: el('vis_content').checked, vis_summary: el('vis_summary').checked, vis_homework: el('vis_homework').checked, vis_grade: el('vis_grade').checked };
        };
        const box = $('#asConfirm');
        const ask = (items, warn, okText, fn) => {
          box.innerHTML = '<div class="mo-note warn"><h3>Before saving</h3>' + (items.length ? '<p>This makes the following visible to ' + who + ':</p><ul class="mo-list">' + items.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul>' : '') + (warn ? '<p>' + warn + '</p>' : '') + '<div class="mo-bar"><button class="btn ghost small" type="button" id="asNo">Cancel</button><button class="btn small" type="button" id="asYes">' + esc(okText) + '</button></div></div>';
          $('#asNo').addEventListener('click', () => { box.innerHTML = ''; });
          $('#asYes').addEventListener('click', async (e) => { e.target.disabled = true; await fn(); });
          box.scrollIntoView({ block: 'nearest' });
        };
        const commit = async (v, mode, items) => {
          try {
            const now = new Date().toISOString();
            if (v.vis_title && !revealed && !contentOk) throw new Error(l.code + ' is ' + label(LESSON_STATUS, l.lesson_status) + '. Mark its content Ready in the lesson editor before releasing it.');
            const row = { apprentice_id: a.id, lesson_id: l.id, status: v.teach === 'completed' ? 'confirmed' : v.teach === 'taught' ? 'taught' : 'not_taught', assessment_status: mode === 'assess' ? 'assessed' : v.astat, grade: v.grade, competencies: v.competencies, notes: v.notes, strengths: v.strengths, improvements: v.improvements, taught_on: v.taught_on, duration: v.duration, feedback: v.feedback, show_content: v.vis_content, show_summary: v.vis_summary, show_homework: v.vis_homework, grade_published: v.vis_grade, grade_published_at: v.vis_grade ? (p.grade_published && p.grade === v.grade ? p.grade_published_at : now) : null, updated_at: now };
            if (mode === 'publish') {
              if (p.feedback_published && p.feedback_published !== v.feedback) { row.feedback_prev = p.feedback_published; row.feedback_prev_at = p.feedback_published_at; }
              row.feedback_published = v.feedback; row.feedback_published_at = now;
            }
            await q(sb.from('apprentice_progress').upsert(row, { onConflict: 'apprentice_id,lesson_id' }));
            if (v.vis_title && !revealed) {
              await q(sb.from('apprentice_reveals').upsert({ apprentice_id: a.id, lesson_id: l.id }, { onConflict: 'apprentice_id,lesson_id' }));
              if (l.lesson_status === 'ready') await q(sb.from('apprentice_lessons').update({ lesson_status: 'released' }).eq('id', l.id));
              await audit('lesson.released', 'lesson', l.id, a.id, { code: l.code, names: nameOf(a) });
            } else if (!v.vis_title && revealed) {
              await q(sb.from('apprentice_reveals').delete().eq('apprentice_id', a.id).eq('lesson_id', l.id));
              await audit('lesson.withdrawn', 'lesson', l.id, a.id, { code: l.code, names: nameOf(a) });
            }
            if (v.why && v.grade !== p.grade) { const g = await q(sb.from('grade_history').select('id').eq('apprentice_id', a.id).eq('kind', 'lesson').eq('ref_id', l.id).order('created_at', { ascending: false }).limit(1)); if (g[0]) await q(sb.from('grade_history').update({ explanation: v.why }).eq('id', g[0].id)); }
            await audit(mode === 'publish' ? 'feedback.published' : 'assessment.saved', 'lesson', l.id, a.id, { code: l.code, mode, made_visible: items });
            dirty = false;
            toast((mode === 'publish' ? 'Feedback published to ' + nameOf(a) + ' ✓' : mode === 'assess' ? 'Assessment saved ✓' : 'Draft saved ✓') + (items.length ? ' Now visible: ' + items.join(', ') + '.' : ' Nothing new was made visible.'));
            route();
          } catch (e) { box.innerHTML = ''; toast(errMsg(e)); }
        };
        const attempt = (mode) => {
          const v = collect();
          if (v.vis_grade && !v.grade) { toast('Choose an overall grade before publishing it, or untick Grade.'); return; }
          if (mode === 'publish' && !v.feedback.trim()) { toast('Write the feedback before publishing it.'); return; }
          const items = [];
          if (v.vis_title && !revealed) items.push('Lesson title and objectives');
          if (v.vis_content && !p.show_content) items.push('Full lesson content');
          if (v.vis_summary && !p.show_summary) items.push('Summary and revision notes');
          if (v.vis_homework && !p.show_homework) items.push('Homework');
          if (v.vis_grade && (!p.grade_published || v.grade !== p.grade)) items.push('Grade: ' + v.grade + ' — ' + label(GRADES, v.grade) + (Object.keys(v.competencies).length ? ', with competency grades and observations' : ''));
          if (v.vis_grade && p.grade_published && v.grade === p.grade && JSON.stringify(v.competencies) !== JSON.stringify(p.competencies || {})) items.push('Updated competency grades and observations');
          if (mode === 'publish') items.push('Written feedback' + (p.feedback_published ? ' (replacing the version they see now; the old one is kept)' : ''));
          const warn = mode === 'assess' && !v.grade ? 'No overall grade is chosen. It will be marked Assessed without a grade.' : '';
          if (!items.length && !warn) { commit(v, mode, items); return; }
          ask(items, warn, mode === 'publish' ? 'Publish to ' + nameOf(a) : 'Confirm and save', () => commit(v, mode, items));
        };
        $$('[data-save]', f).forEach((b) => b.addEventListener('click', () => attempt(b.dataset.save)));
        f.addEventListener('submit', (e) => { e.preventDefault(); attempt('draft'); });
        twoStep($('#fbWd'), async () => {
          if (dirty) { toast('Save or discard your other changes first.'); return; }
          await q(sb.from('apprentice_progress').update({ feedback_prev: p.feedback_published, feedback_prev_at: p.feedback_published_at, feedback_published: '', feedback_published_at: null, updated_at: new Date().toISOString() }).eq('apprentice_id', a.id).eq('lesson_id', l.id));
          await audit('feedback.withdrawn', 'lesson', l.id, a.id, { code: l.code });
          toast('Feedback withdrawn. ' + nameOf(a) + ' no longer sees it ✓'); route();
        });
      });
    }

    /* ---------- Historical Review Desk ----------
       A queue of entries whose availability in 1890 has not been reviewed.
       Labels change only when the owner saves a review; every review is kept. */
    async function historyDesk(id) {
      const prm = new URLSearchParams(location.hash.split('?')[1] || '');
      const [P, revs] = await Promise.all([
        q(sb.from('spells').select('id,name,category,designation,tier,hist_reviewed,hist_review_note,hist_evidence,history,canon_refs,sources,notes,research_notes,evidence,pub_status,visibility,updated_at').eq('kind', 'Potion').order('name')),
        q(sb.from('hist_reviews').select('*').order('reviewed_at', { ascending: false }))
      ]);
      const needs = (p) => !p.hist_reviewed && p.tier !== 'Confirmed';
      const queue = P.filter(needs);
      const hl = (t) => label(HISTO.concat(t && !HISTO.some((h) => h[0] === t) ? [[t, t]] : []), t || '');
      const evS = (p) => EPARTS.filter((pt) => (p.evidence || {})[pt[0]]).map((pt) => pt[1] + ': ' + label(EVID, p.evidence[pt[0]].status)).join(' · ');
      const NOTE = '<div class="mo-note"><b>Keep these separate.</b> Canon status says whether the potion appears in the books; historical availability says whether it existed by 1890. A potion in the wider wizarding world is not proof of 1890, and a missing invention date is not evidence of early availability. Nothing here changes until you save a review.</div>';
      if (!id) {
        const show = prm.get('show') || 'needs';
        const list = show === 'all' ? P : show === 'done' ? P.filter((p) => !needs(p)) : queue;
        return page({
          title: 'Historical Review Desk', sub: queue.length + ' of ' + P.length + ' entries await review. Work through them one at a time with Previous and Next.', crumbs: [['The Apothecary'], ['Historical Review Desk']],
          actions: queue.length ? '<a class="btn" href="' + BASE + '/history/' + queue[0].id + '">Open the next unreviewed entry</a>' : '',
          body: NOTE + panel('', '<div class="mo-tools"><select id="hdShow" aria-label="Show"><option value="needs"' + (show === 'needs' ? ' selected' : '') + '>Needs review (' + queue.length + ')</option><option value="done"' + (show === 'done' ? ' selected' : '') + '>Reviewed or confirmed (' + (P.length - queue.length) + ')</option><option value="all"' + (show === 'all' ? ' selected' : '') + '>Every entry (' + P.length + ')</option></select></div>' +
            (list.length ? '<div class="mo-table"><table><thead><tr><th>Potion</th><th>Current status</th><th>Canon</th><th>Existing evidence</th><th>Research notes</th><th>Review</th><th></th></tr></thead><tbody>' + list.map((p) => '<tr><td><b>' + esc(p.name) + '</b></td><td>' + esc(hl(p.tier)) + '</td><td>' + pill(p.designation || 'Canon', 'des-' + String(p.designation || 'canon').toLowerCase()) + '</td><td class="mo-small">' + esc(String(p.hist_evidence || p.history || p.canon_refs || '— none recorded —').slice(0, 140)) + '</td><td class="mo-small">' + (String(p.research_notes || '').trim() || String(p.notes || '').trim() ? 'Yes' : '—') + '</td><td>' + (needs(p) ? pill('Needs review', 'warn') : p.hist_reviewed ? pill('Reviewed', 'ok') : pill('Confirmed, not reviewed')) + '</td><td><a class="btn small" href="' + BASE + '/history/' + p.id + '?show=' + show + '">Open</a></td></tr>').join('') + '</tbody></table></div>' : empty(show === 'needs' ? 'Every entry has been reviewed. ✓' : 'Nothing here.'))) +
            panel('Review history', revs.length ? '<ul class="mo-act">' + revs.slice(0, 15).map((r) => { const p = P.find((y) => String(y.id) === String(r.spell_id)); return '<li><time>' + esc(fmtDT(r.reviewed_at)) + '</time><span><b>' + esc(p ? p.name : 'Entry ' + r.spell_id) + '</b>: ' + esc(hl(r.from_tier)) + (r.from_tier !== r.to_tier ? ' → ' + esc(hl(r.to_tier)) : ' (kept)') + '</span></li>'; }).join('') + '</ul>' : empty('No reviews recorded yet.'))
        }, () => { $('#hdShow').addEventListener('change', (e) => go(BASE + '/history?show=' + e.target.value)); });
      }
      const p = P.find((y) => String(y.id) === String(id)); if (!p) return notFound('That entry');
      const show = prm.get('show') || 'needs';
      const list = show === 'all' ? P : show === 'done' ? P.filter((y) => !needs(y)) : queue.concat(queue.some((y) => y.id === p.id) ? [] : [p]).sort((a, b) => a.name.localeCompare(b.name));
      const i = list.findIndex((y) => y.id === p.id), prev = list[i - 1], next = list[i + 1];
      const nextUnrev = queue.find((y) => y.id !== p.id && y.name.localeCompare(p.name) > 0) || queue.find((y) => y.id !== p.id);
      const mine = revs.filter((r) => String(r.spell_id) === String(p.id));
      const src = (t, v, priv) => String(v || '').trim() ? '<h3>' + t + (priv ? ' <i class="mo-lock">only you</i>' : '') + '</h3>' + md(v) : '';
      const hrefOf = (y) => BASE + '/history/' + y.id + '?show=' + show;
      return page({
        title: esc(p.name), sub: 'Historical review · ' + (i + 1) + ' of ' + list.length + ' in this list · currently <b>' + esc(hl(p.tier)) + '</b>' + (p.hist_reviewed ? ' · reviewed before' : ''), crumbs: [['The Apothecary'], ['Historical Review Desk', BASE + '/history?show=' + show], [p.name]],
        actions: (prev ? '<a class="btn ghost small" href="' + hrefOf(prev) + '">← Previous</a>' : '') + (next ? '<a class="btn ghost small" href="' + hrefOf(next) + '">Next →</a>' : '') + '<a class="btn ghost small" href="#/apothecary/potion/' + p.id + '">Reference page</a>',
        body: NOTE + '<form id="hdF" class="mo-edit"><div class="mo-edit-main">' +
          panel('Existing sources', '<p><b>Canon status:</b> ' + esc(p.designation || 'Canon') + (evS(p) ? ' · <span class="mo-small">' + esc(evS(p)) + '</span>' : '') + '</p>' + (src('Historical evidence already recorded', p.hist_evidence) + src('History', p.history) + src('Canon references', p.canon_refs) + src('Source material', p.sources, true) + src('Research notes for apprentices', p.research_notes) + src('Private notes', p.notes, true) || empty('No sources have been recorded for this entry yet.'))) +
          panel('Earlier reviews of this entry', mine.length ? '<ul class="mo-act">' + mine.map((r) => '<li><time>' + esc(fmtDT(r.reviewed_at)) + '</time><span>' + esc(hl(r.from_tier)) + (r.from_tier !== r.to_tier ? ' → ' + esc(hl(r.to_tier)) : ' (kept)') + (r.note ? '<br><span class="mo-small">' + esc(r.note) + '</span>' : '') + '</span></li>').join('') + '</ul>' : empty('This entry has not been reviewed before.')) +
          '</div><aside class="mo-edit-side"><div class="mo-sticky">' +
          panel('Your review', '<fieldset class="mo-radios"><legend>Historical availability in 1890</legend>' + HISTO.concat(p.tier && !HISTO.some((h) => h[0] === p.tier) ? [[p.tier, p.tier + ' (as recorded)']] : []).map((h) => '<label class="mo-check"><input type="radio" name="tier" value="' + esc(h[0]) + '"' + ((p.tier || '') === h[0] ? ' checked' : '') + '> ' + esc(h[1]) + ((p.tier || '') === h[0] ? ' <span class="mo-small">(current)</span>' : '') + '</label>').join('') + '</fieldset>' +
            fieldT('Historical evidence (shown to readers)', 'hist_evidence', p.hist_evidence, { rows: 4, hint: 'What supports the label: a dated source, a canon reference, or why it remains uncertain.' }) +
            fieldT('Private explanation (only you)', 'hist_review_note', p.hist_review_note, { rows: 3 }) +
            '<p class="mo-saved mo-small"></p><div class="mo-bar col"><button class="btn" type="submit" data-go="next">Mark reviewed &amp; next</button><button class="btn ghost" type="submit" data-go="stay">Mark reviewed</button>' + (nextUnrev ? '<a class="btn ghost" href="' + BASE + '/history/' + nextUnrev.id + '?show=needs">Skip to the next unreviewed</a>' : '') + '</div>') +
          '</div></aside></form>'
      }, () => {
        const f = $('#hdF'); markDirty(f); let goNext = true;
        $$('[data-go]', f).forEach((b) => b.addEventListener('click', () => { goNext = b.dataset.go === 'next'; }));
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const fd = new FormData(f); const tier = String(fd.get('tier') == null ? (p.tier || '') : fd.get('tier'));
          const row = { tier, hist_evidence: String(fd.get('hist_evidence') || ''), hist_review_note: String(fd.get('hist_review_note') || ''), hist_reviewed: true };
          try {
            await q(sb.from('spells').update(row).eq('id', p.id));
            await q(sb.from('hist_reviews').insert({ spell_id: p.id, from_tier: p.tier || '', to_tier: tier, evidence: row.hist_evidence, note: row.hist_review_note }));
            await audit('potion.history_reviewed', 'potion', p.id, null, { name: p.name, from: p.tier || '', to: tier });
            dirty = false; toast('Review saved ✓ ' + (tier !== (p.tier || '') ? 'Label changed to “' + hl(tier) + '”.' : 'Label kept as “' + hl(tier) + '”.'));
            const nx = queue.filter((y) => y.id !== p.id); const after2 = nx.find((y) => y.name.localeCompare(p.name) > 0) || nx[0];
            if (goNext && after2) go(BASE + '/history/' + after2.id + '?show=needs'); else route();
          } catch (e) { toast(errMsg(e)); }
        });
      });
    }

    /* ---------- Research Notebook: quick, informal notes that can become projects ---------- */
    const NBSTAT = [['open', 'Open'], ['filed', 'Filed'], ['converted', 'Became a project']];
    async function rnotes() {
      const [N, P, R] = await Promise.all([q(sb.from('research_notes').select('*').order('updated_at', { ascending: false })), potionList(), q(sb.from('research_projects').select('id,title'))]);
      const pBy = {}; P.forEach((p) => { pBy[String(p.id)] = p; }); const rBy = {}; R.forEach((r) => { rBy[r.id] = r; });
      return page({
        title: 'Research Notebook', sub: 'Ideas, hunches and half-finished thoughts. Nothing here needs to be complete; any note can later become a research project.', crumbs: [['The Research Laboratory'], ['Research Notebook']],
        body: labNote + panel('A new note', '<form id="nbF" class="mo-form"><div class="mo-cols">' + fieldI('Title (optional)', 'title', '', { max: 160 }) + fieldS('About a potion (optional)', 'spell_id', P.map((p) => [p.id, p.name]), '', { blank: '— None —' }) + '</div>' + fieldT('Note', 'body', '', { rows: 4, wide: true, ph: 'Write freely. Markdown works.' }) + '<div class="mo-bar"><button class="btn" type="submit">Add to the notebook</button></div></form>') +
          panel('Notes', '<div class="mo-tools"><input type="search" id="nbQ" placeholder="Search the notebook" aria-label="Search the notebook"><select id="nbS" aria-label="Status"><option value="">Any status</option>' + opt(NBSTAT, '') + '</select></div><p class="mo-empty" id="nbNone" hidden>No note matches.</p>' +
            (N.length ? '<div class="mo-cards">' + N.map((n) => '<a class="mo-card" href="' + BASE + '/rnote/' + n.id + '" data-s="' + esc((n.title + ' ' + n.body + ' ' + (n.tags || []).join(' ')).toLowerCase()) + '" data-st="' + n.status + '"><span class="k">' + esc(label(NBSTAT, n.status)) + ' · ' + esc(fmtD(n.updated_at)) + '</span><b>' + esc(n.title || String(n.body).split('\n')[0].slice(0, 70) || 'Untitled note') + '</b><span>' + esc(String(n.body).slice(0, 160)) + '</span><small>' + (n.spell_id && pBy[String(n.spell_id)] ? '⚗ ' + esc(pBy[String(n.spell_id)].name) : '') + (n.project_id && rBy[n.project_id] ? ' · project: ' + esc(rBy[n.project_id].title) : '') + ((n.tags || []).length ? ' · ' + esc(n.tags.join(', ')) : '') + '</small></a>').join('') + '</div>' : empty('The notebook is empty. Jot down your first idea above.')))
      }, () => {
        $('#nbF').addEventListener('submit', async (ev) => { ev.preventDefault(); const fd = new FormData(ev.target); const body = String(fd.get('body') || '').trim(), title = String(fd.get('title') || '').trim(); if (!body && !title) { toast('Write something first.'); return; } try { await q(sb.from('research_notes').insert({ title, body, spell_id: fd.get('spell_id') ? Number(fd.get('spell_id')) : null })); toast('Noted ✓'); route(); } catch (e) { toast(errMsg(e)); } });
        const f = () => { const v = $('#nbQ').value.trim().toLowerCase(), st = $('#nbS').value; let any = false; $$('.mo-card[data-s]').forEach((c2) => { c2.hidden = !!((v && c2.dataset.s.indexOf(v) < 0) || (st && c2.dataset.st !== st)); any = any || !c2.hidden; }); $('#nbNone').hidden = any || !$$('.mo-card[data-s]').length; };
        $('#nbQ').addEventListener('input', f); $('#nbS').addEventListener('change', f);
      });
    }
    async function rnote(id) {
      const [n, P, R] = await Promise.all([q(sb.from('research_notes').select('*').eq('id', id).maybeSingle()), potionList(), q(sb.from('research_projects').select('id,title'))]);
      if (!n) return notFound('That note');
      return page({
        title: esc(n.title || 'Untitled note'), sub: esc(label(NBSTAT, n.status)) + ' · updated ' + esc(fmtDT(n.updated_at)), crumbs: [['The Research Laboratory'], ['Research Notebook', BASE + '/rnotes'], [n.title || 'Note']],
        actions: '<button type="button" class="btn ghost small" id="nbRead">Reading view</button>' + (n.project_id ? '<a class="btn ghost small" href="' + BASE + '/project/' + n.project_id + '">Open its project</a>' : '<a class="btn small" href="' + BASE + '/project/new?note=' + n.id + '">Turn into a research project</a>'),
        body: labNote + '<div id="nbView" class="mo-panel mo-manuscript" hidden>' + (n.body ? md(n.body) : '<p class="mo-empty">Empty.</p>') + '</div><form id="nbE" class="mo-edit"><div class="mo-edit-main">' + panel('', fieldI('Title', 'title', n.title, { wide: true, max: 160 }) + fieldT('Note', 'body', n.body, { rows: 16, wide: true, hint: 'Markdown works. Saves automatically as you write.' })) + '</div>' +
          '<aside class="mo-edit-side"><div class="mo-sticky">' + panel('Filing', fieldS('Status', 'status', NBSTAT, n.status) + fieldS('About a potion', 'spell_id', P.map((p) => [p.id, p.name]), n.spell_id, { blank: '— None —' }) + fieldS('Research project', 'project_id', R.map((r) => [r.id, r.title || 'Untitled']), n.project_id, { blank: '— None —' }) + fieldI('Tags', 'tags', (n.tags || []).join(', '), { hint: 'Comma separated.' }) + '<p class="mo-saved mo-small">Saved</p><div class="mo-bar col"><button class="btn" type="submit">Save</button><button class="btn danger" type="button" id="nbDel">Remove note</button></div>') + '</div></aside></form>'
      }, () => {
        const f = $('#nbE');
        const save = async (auto) => { const fd = new FormData(f); const row = { title: String(fd.get('title') || '').trim(), body: String(fd.get('body') || ''), status: fd.get('status'), spell_id: fd.get('spell_id') ? Number(fd.get('spell_id')) : null, project_id: fd.get('project_id') || null, tags: csv(fd.get('tags')), updated_at: new Date().toISOString() }; try { await q(sb.from('research_notes').update(row).eq('id', id)); dirty = false; savedNote((auto ? 'Autosaved ' : 'Saved ') + hhmm()); if (!auto) toast('Saved ✓'); } catch (e) { toast(errMsg(e)); } };
        markDirty(f, () => save(true));
        f.addEventListener('submit', (ev) => { ev.preventDefault(); clearTimeout(autosaveTimer); save(false); });
        $('#nbRead').addEventListener('click', (e) => { const v = $('#nbView'); v.innerHTML = md(f.elements.body.value) || '<p class="mo-empty">Empty.</p>'; v.hidden = !v.hidden; f.hidden = !v.hidden; e.target.textContent = v.hidden ? 'Reading view' : 'Back to editing'; });
        twoStep($('#nbDel'), async () => { await q(sb.from('research_notes').delete().eq('id', id)); dirty = false; toast('Note removed'); go(BASE + '/rnotes'); });
      });
    }

    /* ---------- router ---------- */
    const p1 = (parts[1] || '').split('?')[0], p2 = (parts[2] || '').split('?')[0];
    const R = {
      dashboard, reviews, activity: activityPage, apprentices: directory, new: () => Promise.resolve(createApprentice()), a: () => profile(p1, p2),
      curriculum, lesson: () => lessonEditor(p1), assess: () => assessEditor(p1, p2), release: releaseManager, assessments, assignment: () => assignment(p1), work: () => reviewWork(p1), homework: () => reviewHomework(p1), research: () => reviewResearch(p1), ledger: () => reviewLedger(p1),
      progress, letters: () => letters(p1),
      potions: compendium, potion: () => potionEditor(p1), history: () => historyDesk(p1), rnotes, rnote: () => rnote(p1), ingredients, ingredient: () => ingredientEditor(p1), lexicon, term: () => termEditor(p1), publication,
      lab: () => lab(false), archive: () => lab(true), project: () => project(p1), formulas, formula: () => formula(p1), compare: () => compare(p1, p2), experiments, experiment: () => experiment(p1),
      accounts, access: accessPage, settings, audit: auditPage
    };
    return (R[sub] || dashboard)();
  }

  /* Wrap an older Command Centre apprentice view (teaching view, notebook reply, guide) in the Office layout */
  function wrap(v, key, crumbs) {
    const cr = '<nav class="mo-crumbs" aria-label="Breadcrumb"><a href="#/home">Command Centre</a> › <a href="' + BASE + '/dashboard">The Master’s Office</a>' + (crumbs || []).map((x) => ' › ' + (x[1] ? '<a href="' + x[1] + '">' + x[0] + '</a>' : '<span>' + x[0] + '</span>')).join('') + '</nav>';
    return { html: '<div class="mo">' + sideHtml(key) + '<section class="mo-main mo-legacy">' + cr + v.html + '</section></div>', after() { wireJump(); if (v.after) v.after(); } };
  }

  window.ApothecaryAdmin = { view, wrap };
})();
