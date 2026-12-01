(function () {
  'use strict';

  /* =================================================================
     Helpers
  ================================================================= */
  const CFG = window.NOTEBOOK_CONFIG || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const fmtDate = (iso) => {
    try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return ''; }
  };
  const q = (p) => Promise.resolve(p).then((r) => { if (r.error) throw r.error; return r.data; });
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  const SUBJECTS = ['Astronomy', 'Care of Magical Creatures', 'Charms', 'Defence Against the Dark Arts', 'Divination',
    'Flying', 'Herbology', 'History of Magic', 'Potions', 'Transfiguration'];
  const YEARS = [1, 2, 3, 4, 5, 6, 7];
  const HOUSES = ['Unsorted', 'Gryffindor', 'Hufflepuff', 'Ravenclaw', 'Slytherin'];
  const ROLES = ['Not saying', 'Student', 'Graduate', 'Staff', 'Professor'];
  const CHAR_ROLES = ['Student', 'Graduate', 'Staff', 'Professor'];
  const PAGES = [
    { k: 'common', label: 'The Landing', icon: '🛋️', blurb: 'The front door of the notebook.' },
    { k: 'lessons', label: 'Lessons', icon: '🎓', blurb: 'Lesson plans for the professors.' },
    { k: 'library', label: 'Library', icon: '📚', blurb: 'Reference notes and house rules.' },
    { k: 'members', label: 'Members', icon: '👥', blurb: 'Who plays here.' }
  ];

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }
  const errMsg = (e) => (e && e.message) ? e.message : 'Something went wrong.';

  /* ---------- tiny markdown (lesson text) ---------- */
  function inline(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\|\|(.+?)\|\|/g, '<span class="spoiler" tabindex="0" title="Click to reveal">$1</span>')
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }
  function md(text) {
    const lines = String(text || '').split('\n');
    let html = '', list = false;
    const closeList = () => { if (list) { html += '</ul>'; list = false; } };
    lines.forEach((ln) => {
      const img = ln.trim().match(/^!\[(.*?)\]\((https:\/\/[^\s)]+)\)$/);
      if (img) { closeList(); html += '<figure><img src="' + esc(img[2]) + '" alt="' + esc(img[1]) + '" loading="lazy"></figure>'; return; }
      if (/^\s*-\s+/.test(ln)) {
        if (!list) { html += '<ul>'; list = true; }
        html += '<li>' + inline(ln.replace(/^\s*-\s+/, '')) + '</li>'; return;
      }
      closeList();
      if (/^---+\s*$/.test(ln)) html += '<hr>';
      else if (/^##\s+/.test(ln)) html += '<h3>' + inline(ln.replace(/^##\s+/, '')) + '</h3>';
      else if (/^>\s?/.test(ln)) html += '<blockquote class="say">' + inline(ln.replace(/^>\s?/, '')) + '</blockquote>';
      else if (ln.trim() !== '') html += '<p>' + inline(ln) + '</p>';
    });
    closeList();
    return html;
  }

  /* =================================================================
     Setup screen (shown until config.js is filled in)
  ================================================================= */
  const configured = CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && !/YOUR-/.test(CFG.SUPABASE_URL + CFG.SUPABASE_ANON_KEY);
  if (!configured || !window.supabase) {
    $('#app').innerHTML = `<div class="paper narrow"><h1>Nearly there ✦</h1>
      <p>The Hogwarts Athenaeum needs to be connected to its database before anyone can sign in.</p>
      <p>Open <code>config.js</code> and paste in your Supabase project URL and anon key. The steps are in <code>SETUP.md</code>.</p>
      ${!window.supabase ? '<p class="muted">(The Supabase library did not load. Check your internet connection.)</p>' : ''}</div>`;
    return;
  }
  const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  const toEmail = (u) => String(u || '').trim().toLowerCase() + '@' + (CFG.EMAIL_DOMAIN || 'members.example.com');

  /* =================================================================
     State
  ================================================================= */
  let me = null;           // my profile row
  let routeTok = 0;
  let authMode = 'signin';

  const can = (page) => !!me && (me.is_owner || (me.pages || []).indexOf(page) >= 0);
  const firstPage = () => (can('common') ? 'common' : can('lessons') ? 'lessons' : 'profile');

  function avatar(p, cls) {
    const name = (p && p.display_name) || '?';
    const ring = 'ring-' + slug((p && p.house) || 'unsorted');
    if (p && p.avatar_url) return '<img class="avatar ' + ring + ' ' + (cls || '') + '" src="' + esc(p.avatar_url) + '" alt="" loading="lazy">';
    return '<span class="avatar ph ' + ring + ' ' + (cls || '') + '" aria-hidden="true">' + esc(name.trim().charAt(0).toUpperCase()) + '</span>';
  }
  const housePill = (h) => '<span class="pill house-' + slug(h) + '">' + esc(h) + '</span>';

  /* =================================================================
     Generic edit dialog
  ================================================================= */
  const editor = $('#editor');
  let editorCb = null;
  function openEditor(opts) {
    $('#editorTitle').textContent = opts.title;
    $('#editorFields').innerHTML = opts.fields.map((f) => {
      const v = opts.values[f.k] == null ? '' : opts.values[f.k];
      const id = 'f_' + f.k;
      let input;
      if (f.t === 'textarea') input = '<textarea id="' + id + '" name="' + f.k + '" rows="' + (f.rows || 5) + '" ' + (f.req ? 'required' : '') + '>' + esc(v) + '</textarea>';
      else if (f.t === 'select') input = '<select id="' + id + '" name="' + f.k + '">' + f.o.map((o) => '<option ' + (o === v ? 'selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
      else input = '<input id="' + id + '" name="' + f.k + '" type="text" value="' + esc(v) + '" ' + (f.req ? 'required' : '') + '>';
      return '<label class="field" for="' + id + '"><span>' + esc(f.l) + '</span>' + input + (f.help ? '<small>' + esc(f.help) + '</small>' : '') + '</label>';
    }).join('');
    editorCb = opts.onSave;
    editor.showModal();
    const first = $('#editorFields input, #editorFields textarea');
    if (first) first.focus();
  }
  $('#editorForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = {};
    new FormData(e.target).forEach((v, k) => { out[k] = v; });
    try {
      if (editorCb) await editorCb(out);
      editorCb = null; editor.close();
    } catch (err) { toast(errMsg(err)); }
  });
  $('#editorCancel').addEventListener('click', () => { editorCb = null; editor.close(); });

  /* =================================================================
     Auth screen
  ================================================================= */
  function showChrome(on) { $('#top').hidden = !on; }

  function renderAuth() {
    me = null;
    showChrome(false);
    document.body.classList.add('night');
    const signup = authMode === 'signup';
    $('#app').innerHTML = `
      <div class="night-deco" aria-hidden="true">
        <div class="candle c1"><i></i></div><div class="candle c2"><i></i></div><div class="candle c3"><i></i></div>
        <div class="moon"><span class="zzz">z z z</span>
          <svg viewBox="0 0 100 100" width="100%" height="100%"><circle cx="50" cy="50" r="46" fill="#fde9a8"/>
            <circle cx="28" cy="62" r="6" fill="#f7b6c8" opacity=".7"/><circle cx="72" cy="62" r="6" fill="#f7b6c8" opacity=".7"/>
            <path d="M28 46 q8 7 16 0" stroke="#7a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
            <path d="M56 46 q8 7 16 0" stroke="#7a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
            <path d="M42 64 q8 7 16 0" stroke="#7a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/></svg></div>
      </div>
      <div class="auth-wrap">
        <div class="paper narrow auth-card">
          <p class="eyebrow">Hogwarts School of Witchcraft and Wizardry</p>
          <h1>The Hogwarts Athenaeum</h1>
          <p class="muted">A private notebook for friends. ${signup ? 'Make your login below.' : 'Please say the password.'}</p>
          <form id="authForm" autocomplete="on">
            <label class="field"><span>Login name</span><input id="au_user" name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="letters, numbers, _"></label>
            <label class="field"><span>Password</span><input id="au_pass" name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" required minlength="8"></label>
            ${signup ? `
              <label class="field"><span>Password again</span><input id="au_pass2" type="password" autocomplete="new-password" required minlength="8"></label>
              <label class="field"><span>Invite code</span><input id="au_code" autocomplete="off" placeholder="from the owner"><small>If you are the very first person to make a login here, leave this empty. You become the owner.</small></label>` : ''}
            <p id="authMsg" class="form-msg" role="alert"></p>
            <button class="btn wide" type="submit">${signup ? 'Make my login' : 'Sign in'}</button>
          </form>
          <p class="muted small">${signup
            ? 'Already have a login? <button class="linkbtn" data-action="auth-mode" data-mode="signin">Sign in</button>'
            : 'No login yet? Ask the owner for an invitation. <button class="linkbtn" data-action="auth-mode" data-mode="signup">I have an invite code</button>'}</p>
        </div>
      </div>`;
    $('#authForm').addEventListener('submit', onAuthSubmit);
  }

  async function onAuthSubmit(e) {
    e.preventDefault();
    const msg = $('#authMsg'), btn = e.target.querySelector('button[type=submit]');
    msg.textContent = '';
    const username = $('#au_user').value.trim(), password = $('#au_pass').value;
    btn.disabled = true;
    try {
      if (authMode === 'signup') {
        if (password !== $('#au_pass2').value) throw new Error('The two passwords do not match.');
        const { data, error } = await sb.auth.signUp({
          email: toEmail(username), password,
          options: { data: { username, invite_code: $('#au_code').value.trim() } }
        });
        if (error) {
          const m = String(error.message || '');
          if (/registered|exists/i.test(m)) throw new Error('That login name is already taken.');
          if (/invite/i.test(m)) throw new Error('That invite code is not valid.');
          throw new Error('Could not make that login. Supabase said: "' + m + '"' + (error.code ? ' (' + error.code + ')' : ''));
        }
        if (!data.session) throw new Error('Login made, but the owner needs to switch off "Confirm email" in Supabase. See SETUP.md.');
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: toEmail(username), password });
        if (error) throw new Error('That login name and password did not match.');
      }
    } catch (err) { msg.textContent = errMsg(err); btn.disabled = false; }
  }

  /* =================================================================
     Header, menu, nav
  ================================================================= */
  function renderHeader() {
    showChrome(true);
    $('#nav').innerHTML = PAGES.filter((p) => can(p.k)).map((p) =>
      '<a href="#/' + p.k + '" data-route="' + p.k + '">' + p.label + '</a>').join('');
    $('#userMenu').innerHTML = `
      <details class="menu">
        <summary>${avatar(me, 'sm')}<span class="menu-name">${esc(me.display_name)}</span> ▾</summary>
        <div class="menu-pop">
          <div class="menu-head">${esc(me.display_name)} ${housePill(me.house)}</div>
          <a href="#/profile">Edit profile and picture</a>
          <a href="#/profile/password">Change password</a>
          ${me.is_owner ? '<a href="#/admin">Owner admin</a>' : ''}
          <button class="linklike" data-action="sign-out">Sign out</button>
        </div>
      </details>`;
  }

  function setNav(route) {
    document.querySelectorAll('#nav a').forEach((a) => {
      const on = a.getAttribute('data-route') === route;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* =================================================================
     Views. Each returns { html, after? }
  ================================================================= */
  const SUBJECT_ICON = { 'Astronomy': '🔭', 'Care of Magical Creatures': '🦉', 'Charms': '✨', 'Defence Against the Dark Arts': '🛡️',
    'Divination': '🔮', 'Flying': '🧹', 'Herbology': '🌿', 'History of Magic': '📜', 'Potions': '🧪', 'Transfiguration': '🪄' };

  const LANDING_DECO = `
    <div class="landing-deco" aria-hidden="true">
      <svg class="fireplace" viewBox="0 0 220 230" width="220" height="230">
        <rect x="6" y="40" width="208" height="190" rx="6" fill="#c98aa8"/>
        <g stroke="#b3708f" stroke-width="3" fill="none"><path d="M6 90h208M6 140h208M6 190h208M60 40v50M130 40v50M90 90v50M160 90v50M60 140v50M130 140v50"/></g>
        <rect x="0" y="22" width="220" height="22" rx="8" fill="#9a5a7c"/>
        <rect x="26" y="0" width="12" height="26" rx="3" fill="#fff"/><path d="M32 -2c-5 7-5 12 0 14 5-2 5-7 0-14z" fill="#ffc45c"/>
        <rect x="182" y="0" width="12" height="26" rx="3" fill="#fff"/><path d="M188 -2c-5 7-5 12 0 14 5-2 5-7 0-14z" fill="#ffc45c"/>
        <path d="M40 230V130q0-50 70-50t70 50v100z" fill="#3b1f35"/>
        <path d="M110 220c-38 0-50-26-34-52 6 14 14 16 18 6-8-24 8-44 18-58 2 16 14 22 18 38 6-6 8-14 6-22 20 24 14 88-26 88z" fill="#ff9a6b"/>
        <path d="M110 220c-20 0-28-16-18-32 6 8 12 6 14-2 12 8 24 10 28 24-2 6-12 10-24 10z" fill="#ffd27a"/>
        <rect x="46" y="218" width="128" height="12" rx="6" fill="#7a4666"/>
      </svg>
      <svg class="armchair" viewBox="0 0 230 190" width="230" height="190">
        <ellipse cx="115" cy="180" rx="105" ry="9" fill="#c8a8e8" opacity=".6"/>
        <rect x="18" y="50" width="194" height="110" rx="46" fill="#b894e0"/>
        <rect x="6" y="84" width="46" height="84" rx="22" fill="#a07fd0"/><rect x="178" y="84" width="46" height="84" rx="22" fill="#a07fd0"/>
        <rect x="46" y="112" width="138" height="52" rx="16" fill="#cdb2ef"/>
        <ellipse cx="116" cy="108" rx="44" ry="19" fill="#4a3a78"/><circle cx="82" cy="98" r="15" fill="#4a3a78"/>
        <path d="M72 88l3-14 8 8zM92 88l-1-14-8 8z" fill="#4a3a78"/><path d="M158 106c22 2 24-20 8-24" stroke="#4a3a78" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M76 99q3 3 6 0M86 99q3 3 6 0" stroke="#e9d9ff" stroke-width="2" fill="none" stroke-linecap="round"/>
      </svg>
    </div>`;

  async function viewCommon() {
    const [ls, lib, ms] = await Promise.all([
      can('lessons') ? q(sb.from('lessons').select('id,title,subject,year,created_at').order('created_at', { ascending: false })) : [],
      can('library') ? q(sb.from('library').select('id')) : [],
      can('members') ? q(sb.from('profiles').select('id')) : []
    ]);
    const fresh = ls.filter((l) => Date.now() - new Date(l.created_at).getTime() < 7 * 864e5).length;
    const parts = String(me.display_name || '').trim().split(/\s+/);
    const first = parts.shift() || '', rest = parts.join(' ');
    const initial = (me.house && me.house !== 'Unsorted' ? me.house : 'Hogwarts').charAt(0);

    const gold = ls.slice(0, 3).map((l) => `
      <a class="gold-card" href="#/lessons/${l.id}"><span class="gc-ico">${SUBJECT_ICON[l.subject] || '📖'}</span>
        <b>${esc(l.title)}</b><small>${esc(l.subject)} · Year ${l.year}</small></a>`).join('')
      || (can('lessons') ? '<a class="gold-card" href="#/lessons/new"><span class="gc-ico">✒️</span><b>Write the first lesson plan</b><small>It will appear here</small></a>' : '');

    const arches = [
      can('lessons') && { href: '#/lessons', ico: '📖', title: 'Lessons', text: 'Lesson plans for the professors, with pictures. Give the good ones a gold star.', count: plural(ls.length, 'plan') },
      can('library') && { href: '#/library', ico: '📚', title: 'Library', text: 'Handy pages for everyone: server rules, maps, recipe cards and traditions.', count: plural(lib.length, 'page') },
      can('members') && { href: '#/members', ico: '🎩', title: 'Members', text: 'The friends who can sign in to this website.', count: plural(ms.length, 'member') }
    ].filter(Boolean).map((t) => `
      <a class="arch" href="${t.href}"><span class="arch-ico">${t.ico}</span><h3>${t.title}</h3><p>${t.text}</p><span class="count">${t.count}</span></a>`).join('');

    return { html: `
      ${LANDING_DECO}
      <section class="landing-hero">
        <div class="bunting" aria-hidden="true"></div>
        <div class="crest" aria-hidden="true">
          <svg viewBox="0 0 120 190" width="120" height="190">
            <rect x="0" y="0" width="120" height="14" rx="7" fill="#9a5a7c"/>
            <path d="M10 14h100v132l-50 34-50-34z" fill="#f79ac4"/><path d="M10 120h100v26l-50 34-50-34z" fill="#fbc3dc"/>
            <path d="M60 36c26 0 38 8 38 8v40c0 24-20 38-38 46-18-8-38-22-38-46V44s12-8 38-8z" fill="#fff4f9" stroke="#e8a0c0" stroke-width="3"/>
            <text x="60" y="88" text-anchor="middle" font-family="Lora, serif" font-weight="700" font-size="40" fill="#d9679b">${esc(initial)}</text>
            <path d="M60 46l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#f6d58a"/>
          </svg>
        </div>
        <div class="hero-text">
          <p class="eyebrow">✦ ${me.house && me.house !== 'Unsorted' ? esc(me.house) + ' · ' : ''}The Landing</p>
          <h1>Welcome back, <span class="accent">${esc(first)}</span>${rest ? ' ' + esc(rest) : ''}</h1>
          <p class="flavour">Pink light drifts through the windows. The cushions are velvet, the tea is warm, and every lesson plan is waiting for you.</p>
          <span class="news-pill">🦉 ${fresh ? plural(fresh, 'new lesson plan') + ' this week' : 'No new lesson plans this week'}</span>
        </div>
        <div class="gold-cards">${gold}</div>
      </section>
      <h2 class="business"><span>✦</span> School business <span>✦</span></h2>
      <div class="arches">${arches || '<p class="empty">The owner has not opened any pages for your login yet.</p>'}</div>` };
  }

  /* ---------- Lessons ---------- */
  const lf = { subject: '', year: '', teacher: '' };

  async function viewLessons() {
    const [ls, stars] = await Promise.all([
      q(sb.from('lessons').select('id,subject,year,title,shared,author_id,created_at,author:profiles!author_id(display_name,avatar_url,house)').order('created_at', { ascending: false })),
      q(sb.from('lesson_stars').select('lesson_id,user_id'))
    ]);
    const counts = {};
    stars.forEach((s) => { counts[s.lesson_id] = (counts[s.lesson_id] || 0) + 1; });
    const teachers = {};
    ls.forEach((l) => { if (l.author_id && l.author) teachers[l.author_id] = l.author.display_name; });

    const cards = () => {
      const list = ls.filter((l) =>
        (!lf.subject || l.subject === lf.subject) && (!lf.year || String(l.year) === lf.year) && (!lf.teacher || l.author_id === lf.teacher));
      if (!list.length) return '<p class="empty">No lesson plans match. Try "All subjects" or write one!</p>';
      return list.map((l) => `
        <a class="lcard" href="#/lessons/${l.id}">
          <span class="kicker">${esc(l.subject)} · Year ${l.year}</span>
          <h3>${esc(l.title)}</h3>
          <span class="byline">${avatar(l.author, 'xs')} ${esc(l.author ? l.author.display_name : 'Someone')}</span>
          <span class="badges">${l.shared ? '<span class="pill">Shared</span>' : ''}${counts[l.id] ? '<span class="pill gold">' + plural(counts[l.id], 'star') + '</span>' : ''}</span>
        </a>`).join('');
    };
    const opt = (val, label, cur) => '<option value="' + esc(val) + '"' + (String(cur) === String(val) ? ' selected' : '') + '>' + esc(label) + '</option>';

    return {
      html: `
        <header class="page-head row"><h1>Lessons</h1><a class="btn pinkgrad" href="#/lessons/new">✦ Write a lesson plan</a></header>
        <div class="note"><span class="note-ico">🧪</span><div>
          <b>What this page is for:</b> lesson plans for the professors: what each class is about, step by step, with pictures. Everyone can read them.
          <br><span class="muted">Press "Write a lesson plan" to add one. Use subject, year and teacher below to find a lesson. Like a plan? Give it a gold star.</span></div></div>
        <form class="filters" id="lessonFilters">
          <label class="field"><span>Subject</span><select name="subject"><option value="">All subjects</option>${SUBJECTS.map((s) => opt(s, s, lf.subject)).join('')}</select></label>
          <label class="field"><span>Year</span><select name="year"><option value="">Any year</option>${YEARS.map((y) => opt(y, 'Year ' + y, lf.year)).join('')}</select></label>
          <label class="field"><span>Teacher</span><select name="teacher"><option value="">Anyone</option>${Object.keys(teachers).map((id) => opt(id, teachers[id], lf.teacher)).join('')}</select></label>
          <button class="btn ghost" type="submit">Show</button>
        </form>
        <div class="lesson-cards" id="lessonCards">${cards()}</div>`,
      after() {
        const form = $('#lessonFilters');
        const apply = () => {
          const fd = new FormData(form);
          lf.subject = fd.get('subject') || ''; lf.year = fd.get('year') || ''; lf.teacher = fd.get('teacher') || '';
          $('#lessonCards').innerHTML = cards();
        };
        form.addEventListener('submit', (e) => { e.preventDefault(); apply(); });
        form.addEventListener('change', apply);
      }
    };
  }

  async function viewLesson(id) {
    const l = await q(sb.from('lessons').select('*, author:profiles!author_id(display_name,avatar_url,house)').eq('id', id).single());
    const stars = await q(sb.from('lesson_stars').select('user_id').eq('lesson_id', id));
    const starred = stars.some((s) => s.user_id === me.id);
    const canEdit = l.author_id === me.id || l.shared || me.is_owner;
    const canDelete = l.author_id === me.id || me.is_owner;
    return { html: `
      <p class="crumbs"><a href="#/lessons">Lessons</a> › ${esc(l.subject)}</p>
      <article class="paper">
        <p class="kicker"><a href="#/lessons">${esc(l.subject)}</a> · Year ${l.year}</p>
        <h1>${esc(l.title)}</h1>
        <p class="byline big">${avatar(l.author, 'sm')} <span>By ${esc(l.author ? l.author.display_name : 'someone')}, ${fmtDate(l.created_at)}
          ${l.shared ? ' · <span class="pill">Shared paper</span> <span class="muted small">Every member may edit it.</span>' : ''}</span></p>
        <div class="body">${md(l.body)}</div>
        <div class="lesson-actions">
          <button class="btn ${starred ? 'on' : 'ghost'}" data-action="star" data-id="${l.id}">${starred ? '★ Gold star given' : '☆ Give a gold star'} (${stars.length})</button>
          ${canEdit ? '<a class="btn ghost" href="#/lessons/' + l.id + '/edit">Edit</a>' : ''}
          <a class="btn ghost" href="#/lessons/${l.id}/history">History</a>
          <button class="btn ghost" onclick="window.print()">🖨 Print</button>
          ${canDelete ? '<button class="btn danger" data-action="delete-lesson" data-id="' + l.id + '">Delete</button>' : ''}
        </div>
      </article>
      <p><a href="#/lessons">← Back to all lessons</a></p>` };
  }

  const LESSON_TEMPLATE = `## Intro
> "Good evening, class. Today we are going to talk about..."

## Questions
**Q1:** "Your first question?"
||Answer goes here (click to reveal).||

**Q2:** "Your second question?"
||Another answer.||

## Practical (if time allows)
- Pair up and try...

## Closing
> "For next class, please..."`;

  async function viewLessonForm(id) {
    let l = { subject: SUBJECTS[0], year: 1, title: '', body: LESSON_TEMPLATE, shared: false };
    if (id) {
      l = await q(sb.from('lessons').select('*').eq('id', id).single());
      if (!(l.author_id === me.id || l.shared || me.is_owner)) return { html: '<div class="paper narrow"><h1>Not your lesson</h1><p>Only the author can edit this one, unless it is marked as shared.</p><p><a href="#/lessons/' + id + '">Back</a></p></div>' };
    }
    return {
      html: `
        <p class="crumbs"><a href="#/lessons">Lessons</a> › ${id ? 'Edit' : 'Write a lesson plan'}</p>
        <form class="paper" id="lessonForm">
          <h1>${id ? 'Edit lesson plan' : 'Write a lesson plan'}</h1>
          <div class="form-row">
            <label class="field"><span>Subject</span><select name="subject">${SUBJECTS.map((s) => '<option' + (s === l.subject ? ' selected' : '') + '>' + esc(s) + '</option>').join('')}</select></label>
            <label class="field"><span>Year</span><select name="year">${YEARS.map((y) => '<option value="' + y + '"' + (y === l.year ? ' selected' : '') + '>Year ' + y + '</option>').join('')}</select></label>
          </div>
          <label class="field"><span>Title</span><input name="title" required maxlength="120" value="${esc(l.title)}"></label>
          <label class="field"><span>Lesson plan</span>
            <textarea name="body" id="lessonBody" rows="18">${esc(l.body)}</textarea>
            <small>## heading · - bullet · &gt; professor dialogue · ||hidden answer|| · **bold** · *italic* · --- line</small></label>
          <div class="form-row">
            <label class="btn ghost small filebtn">🖼 Add a picture<input type="file" id="lessonPic" accept="image/*" hidden></label>
            <label class="check"><input type="checkbox" name="shared" ${l.shared ? 'checked' : ''}> Shared paper: every member may edit it</label>
          </div>
          <p id="lessonMsg" class="form-msg" role="alert"></p>
          <div class="dialog-actions"><a class="btn ghost" href="#/lessons${id ? '/' + id : ''}">Cancel</a><button class="btn" type="submit">${id ? 'Save changes' : 'Publish lesson plan'}</button></div>
        </form>`,
      after() {
        $('#lessonPic').addEventListener('change', async (e) => {
          const f = e.target.files[0]; e.target.value = '';
          if (!f) return;
          if (!/^image\//.test(f.type) || f.size > 5 * 1024 * 1024) { toast('Please choose a picture under 5 MB.'); return; }
          try {
            const path = me.id + '/' + Date.now() + '-' + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
            const up = await sb.storage.from('lesson-images').upload(path, f, { contentType: f.type });
            if (up.error) throw up.error;
            const url = sb.storage.from('lesson-images').getPublicUrl(path).data.publicUrl;
            const ta = $('#lessonBody'), pos = ta.selectionStart == null ? ta.value.length : ta.selectionStart;
            const ins = '\n![picture](' + url + ')\n';
            ta.value = ta.value.slice(0, pos) + ins + ta.value.slice(pos);
            toast('Picture added to your lesson.');
          } catch (err) { toast(errMsg(err)); }
        });
        $('#lessonForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target), msg = $('#lessonMsg');
          const payload = { subject: fd.get('subject'), year: Number(fd.get('year')), title: String(fd.get('title')).trim(), body: fd.get('body') || '', shared: fd.get('shared') === 'on' };
          try {
            let newId = id;
            if (id) await q(sb.from('lessons').update(payload).eq('id', id));
            else newId = (await q(sb.from('lessons').insert(payload).select('id').single())).id;
            toast('Saved ✓');
            location.hash = '#/lessons/' + newId;
          } catch (err) { msg.textContent = errMsg(err); }
        });
      }
    };
  }

  async function viewHistory(id) {
    const l = await q(sb.from('lessons').select('id,title,body,author_id,shared').eq('id', id).single());
    const vs = await q(sb.from('lesson_versions').select('id,title,body,saved_at,editor:profiles!edited_by(display_name)').eq('lesson_id', id).order('saved_at', { ascending: false }));
    const canEdit = l.author_id === me.id || l.shared || me.is_owner;
    return { html: `
      <p class="crumbs"><a href="#/lessons">Lessons</a> › <a href="#/lessons/${l.id}">${esc(l.title)}</a> › History</p>
      <div class="paper">
        <h1>History of "${esc(l.title)}"</h1>
        <p class="muted">Older versions are kept every time the title or text changes.</p>
        ${vs.length ? vs.map((v) => `
          <details class="card version"><summary><span class="sum-title">${fmtDate(v.saved_at)} · ${esc(v.title)}</span><span class="muted small">replaced by ${esc(v.editor ? v.editor.display_name : 'someone')}</span></summary>
            <div class="body">${md(v.body)}</div>
            ${canEdit ? '<button class="btn small ghost" data-action="restore-version" data-lesson="' + l.id + '" data-version="' + v.id + '">Restore this version</button>' : ''}
          </details>`).join('') : '<p class="empty">No earlier versions yet.</p>'}
      </div>
      <p><a href="#/lessons/${l.id}">← Back to the lesson</a></p>` };
  }

  /* ---------- Register ---------- */
  const CHAR_FIELDS = [
    { k: 'name', l: 'Character name', t: 'text', req: true },
    { k: 'play_role', l: 'Role', t: 'select', o: CHAR_ROLES },
    { k: 'house', l: 'House', t: 'select', o: HOUSES },
    { k: 'year', l: 'Year (if a student)', t: 'text' },
    { k: 'notes', l: 'Notes', t: 'textarea', rows: 5 }
  ];
  const canEditChar = (c) => c.owner_id === me.id || me.is_owner;

  async function viewRegister() {
    const cs = await q(sb.from('characters').select('*, player:profiles(display_name)').order('name'));
    return {
      html: `
        <header class="page-head row"><div><h1>🪶 Register</h1><p class="muted">Every character at the school, and who plays them.</p></div>
          <button class="btn pinkgrad" data-action="add-char">＋ Add a character</button></header>
        <div class="toolbar"><input id="regSearch" type="search" placeholder="Search the register…" aria-label="Search the register"></div>
        <div class="grid" id="regGrid">${charCards(cs, '')}</div>`,
      after() {
        $('#regSearch').addEventListener('input', (e) => { $('#regGrid').innerHTML = charCards(cs, e.target.value); });
      }
    };
  }
  function charCards(cs, term) {
    const t = term.trim().toLowerCase();
    const list = cs.filter((c) => !t || (c.name + ' ' + c.notes + ' ' + c.house + ' ' + c.play_role + ' ' + (c.player ? c.player.display_name : '')).toLowerCase().indexOf(t) >= 0);
    if (!list.length) return '<p class="empty">Nobody here yet.</p>';
    return list.map((c) => `
      <article class="card">
        <div class="card-top"><h3>${esc(c.name)}</h3>${housePill(c.house)}</div>
        <p class="meta">${esc(c.play_role)}${c.year ? ' · ' + esc(c.year) : ''}${c.player ? ' · played by ' + esc(c.player.display_name) : ''}</p>
        <div class="body">${md(c.notes)}</div>
        ${canEditChar(c) ? '<div class="editbar"><button class="btn tiny" data-action="edit-char" data-id="' + c.id + '">Edit</button><button class="btn tiny danger" data-action="del-char" data-id="' + c.id + '">Delete</button></div>' : ''}
      </article>`).join('');
  }

  /* ---------- Quests (no longer shown) ---------- */
  const QUEST_FIELDS = [
    { k: 'title', l: 'Title', t: 'text', req: true },
    { k: 'body', l: 'Description', t: 'textarea', rows: 5 },
    { k: 'reward', l: 'Reward', t: 'text' },
    { k: 'status', l: 'Status', t: 'select', o: ['Open', 'In progress', 'Done'] }
  ];
  const ownerBar = (a, id) => me.is_owner ? '<div class="editbar"><button class="btn tiny" data-action="edit-' + a + '" data-id="' + id + '">Edit</button><button class="btn tiny danger" data-action="del-' + a + '" data-id="' + id + '">Delete</button></div>' : '';

  async function viewQuests() {
    const qs = await q(sb.from('quests').select('*').order('created_at', { ascending: false }));
    return { html: `
      <header class="page-head row"><div><h1>📜 Quest Board</h1><p class="muted">Adventures, errands and mysteries.</p></div>
        ${me.is_owner ? '<button class="btn pinkgrad" data-action="add-quest">＋ Add a quest</button>' : ''}</header>
      <div class="grid">${qs.length ? qs.map((x) => `
        <article class="card"><div class="card-top"><h3>${esc(x.title)}</h3><span class="pill st-${slug(x.status)}">${esc(x.status)}</span></div>
          <div class="body">${md(x.body)}</div>${x.reward ? '<p class="reward">🎁 ' + esc(x.reward) + '</p>' : ''}${ownerBar('quest', x.id)}</article>`).join('')
        : '<p class="empty">No quests yet.</p>'}</div>` };
  }

  /* ---------- Library (every member can write pages) ---------- */
  const MAX_PICS = 12;
  const canEditEntry = (e) => e.author_id === me.id || e.shared || me.is_owner;
  const canDeleteEntry = (e) => e.author_id === me.id || me.is_owner;

  async function viewLibrary() {
    const es = await q(sb.from('library').select('id,title,category,shared,images,author_id,created_at,author:profiles!author_id(display_name,avatar_url,house)').order('title'));
    const shelves = {};
    es.forEach((e) => { const k = (e.category || '').trim() || 'General'; (shelves[k] = shelves[k] || []).push(e); });
    const names = Object.keys(shelves).sort((x, y) => x.localeCompare(y));
    return { html: `
      <header class="page-head row"><div><h1>📚 Library</h1><p class="muted">Reference pages, house rules, maps and recipe cards.</p></div>
        <a class="btn pinkgrad" href="#/library/new">✦ Write a Library page</a></header>
      ${names.length ? names.map((n) => `
        <section><h2 class="section-title">${esc(n)}</h2>
          <div class="lesson-cards">${shelves[n].map((e) => `
            <a class="lcard" href="#/library/${e.id}">
              <span class="kicker">${esc(n)}</span><h3>${esc(e.title)}</h3>
              <span class="byline">${avatar(e.author, 'xs')} ${esc(e.author ? e.author.display_name : 'Someone')}</span>
              <span class="badges">${e.shared ? '<span class="pill">Shared</span>' : ''}${(e.images || []).length ? '<span class="pill gold">' + plural(e.images.length, 'picture') + '</span>' : ''}</span>
            </a>`).join('')}</div></section>`).join('')
        : '<p class="empty">The shelves are empty. Be the first to write a page!</p>'}` };
  }

  async function viewEntry(id) {
    const e = await q(sb.from('library').select('*, author:profiles!author_id(display_name,avatar_url,house)').eq('id', id).single());
    const pics = e.images || [];
    return { html: `
      <p class="crumbs"><a href="#/library">Library</a> › ${esc(e.category || 'General')}</p>
      <article class="paper">
        <p class="kicker">${esc(e.category || 'General')}</p>
        <h1>${esc(e.title)}</h1>
        <p class="byline big">${avatar(e.author, 'sm')} <span>By ${esc(e.author ? e.author.display_name : 'someone')}, ${fmtDate(e.created_at)}
          ${e.shared ? ' · <span class="pill">Shared paper</span> <span class="muted small">Every member may edit it.</span>' : ''}</span></p>
        <div class="body">${md(e.body)}</div>
        ${pics.length ? '<div class="gallery">' + pics.map((u) => '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('') + '</div>' : ''}
        <div class="lesson-actions">
          ${canEditEntry(e) ? '<a class="btn ghost" href="#/library/' + e.id + '/edit">Edit</a>' : ''}
          <a class="btn ghost" href="#/library/${e.id}/history">History</a>
          <button class="btn ghost" onclick="window.print()">🖨 Print</button>
          ${canDeleteEntry(e) ? '<button class="btn danger" data-action="delete-entry" data-id="' + e.id + '">Delete</button>' : ''}
        </div>
      </article>
      <p><a href="#/library">← Back to the Library</a></p>` };
  }

  async function viewEntryForm(id) {
    let e = { category: '', title: '', body: '', images: [], shared: false };
    if (id) {
      e = await q(sb.from('library').select('*').eq('id', id).single());
      if (!canEditEntry(e)) return { html: '<div class="paper narrow"><h1>Not your page</h1><p>Only the author can edit this one, unless it is marked as shared.</p><p><a href="#/library/' + id + '">Back</a></p></div>' };
    }
    const shelves = (await q(sb.from('library').select('category'))).map((r) => (r.category || '').trim()).filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i).sort();
    return {
      html: `
        <p class="crumbs"><a href="#/library">Library</a> › ${id ? 'Edit' : 'Write a Library page'}</p>
        <form class="paper" id="entryForm">
          <h1>${id ? 'Edit Library page' : 'Write a Library page'}</h1>
          <div class="form-row">
            <label class="field"><span>Shelf</span><input name="category" list="shelfList" maxlength="40" placeholder="Server rules" value="${esc(e.category)}">
              <datalist id="shelfList">${shelves.map((n) => '<option value="' + esc(n) + '">').join('')}</datalist></label>
            <label class="field"><span>Title</span><input name="title" required maxlength="120" value="${esc(e.title)}"></label>
          </div>
          <label class="field"><span>The page</span><textarea name="body" rows="16">${esc(e.body)}</textarea>
            <small>Use ## for a heading, - for a list, **two stars** for bold, &gt; for dialogue, ||text|| for a hidden answer.</small></label>
          <fieldset class="pics"><legend>Pictures (up to ${MAX_PICS}: diagrams, recipe cards, maps, screenshots)</legend>
            <label class="btn ghost small filebtn">🖼 Add pictures<input type="file" id="entryPics" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden></label>
            <small class="muted">You can pick several at once. PNG, JPG, WebP or GIF, up to 5 MB each.</small>
            <div class="thumbs" id="thumbs"></div>
          </fieldset>
          <label class="check box"><input type="checkbox" name="shared" ${e.shared ? 'checked' : ''}> Shared paper: every member may edit it, like a Google Doc. Every change is kept in its history.</label>
          <p id="entryMsg" class="form-msg" role="alert"></p>
          <div class="dialog-actions"><a class="btn ghost" href="#/library${id ? '/' + id : ''}">Cancel</a><button class="btn" type="submit">✦ ${id ? 'Save changes' : 'Put it on the shelf'}</button></div>
        </form>`,
      after() {
        let pics = (e.images || []).slice();
        const thumbs = $('#thumbs');
        const drawThumbs = () => {
          thumbs.innerHTML = pics.map((u, i) => '<div class="thumb"><img src="' + esc(u) + '" alt="" loading="lazy"><button type="button" class="btn tiny danger" data-thumb="' + i + '" aria-label="Remove picture ' + (i + 1) + '">✕</button></div>').join('');
        };
        drawThumbs();
        thumbs.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-thumb]');
          if (b) { pics.splice(Number(b.getAttribute('data-thumb')), 1); drawThumbs(); }
        });
        $('#entryPics').addEventListener('change', async (ev) => {
          const files = Array.from(ev.target.files); ev.target.value = '';
          const room = MAX_PICS - pics.length;
          if (files.length > room) toast('Only ' + MAX_PICS + ' pictures fit on a page.');
          for (const f of files.slice(0, Math.max(room, 0))) {
            if (!/^image\//.test(f.type) || f.size > 5 * 1024 * 1024) { toast('"' + f.name + '" skipped: pictures only, under 5 MB.'); continue; }
            try {
              const path = me.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-' + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
              const up = await sb.storage.from('library-images').upload(path, f, { contentType: f.type });
              if (up.error) throw up.error;
              pics.push(sb.storage.from('library-images').getPublicUrl(path).data.publicUrl);
              drawThumbs();
            } catch (err) { toast(errMsg(err)); }
          }
        });
        $('#entryForm').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.target), msg = $('#entryMsg');
          const payload = { category: String(fd.get('category') || '').trim(), title: String(fd.get('title')).trim(), body: fd.get('body') || '', images: pics, shared: fd.get('shared') === 'on' };
          try {
            let newId = id;
            if (id) await q(sb.from('library').update(payload).eq('id', id));
            else newId = (await q(sb.from('library').insert(payload).select('id').single())).id;
            toast('Saved ✓'); location.hash = '#/library/' + newId;
          } catch (err) { msg.textContent = errMsg(err); }
        });
      }
    };
  }

  async function viewEntryHistory(id) {
    const e = await q(sb.from('library').select('id,title,author_id,shared').eq('id', id).single());
    const vs = await q(sb.from('library_versions').select('id,title,category,body,saved_at,editor:profiles!edited_by(display_name)').eq('entry_id', id).order('saved_at', { ascending: false }));
    return { html: `
      <p class="crumbs"><a href="#/library">Library</a> › <a href="#/library/${e.id}">${esc(e.title)}</a> › History</p>
      <div class="paper">
        <h1>History of "${esc(e.title)}"</h1>
        <p class="muted">Older versions are kept every time the title, shelf or text changes.</p>
        ${vs.length ? vs.map((v) => `
          <details class="card version"><summary><span class="sum-title">${fmtDate(v.saved_at)} · ${esc(v.title)}</span><span class="muted small">replaced by ${esc(v.editor ? v.editor.display_name : 'someone')}</span></summary>
            <div class="body">${md(v.body)}</div>
            ${canEditEntry(e) ? '<button class="btn small ghost" data-action="restore-entry" data-entry="' + e.id + '" data-version="' + v.id + '">Restore this version</button>' : ''}
          </details>`).join('') : '<p class="empty">No earlier versions yet.</p>'}
      </div>
      <p><a href="#/library/${e.id}">← Back to the page</a></p>` };
  }

  /* ---------- Members ---------- */
  async function viewMembers() {
    const ps = await q(sb.from('profiles').select('id,display_name,pronouns,play_role,about,house,avatar_url').order('display_name'));
    return { html: `
      <header class="page-head"><h1>👥 Members</h1><p class="muted">${plural(ps.length, 'person')} play here.</p></header>
      <div class="grid">${ps.map((p) => `
        <article class="card member">${avatar(p, 'lg')}<div><h3>${esc(p.display_name)}</h3>
          <p class="meta">${esc(p.play_role)}${p.pronouns ? ' · ' + esc(p.pronouns) : ''}</p>${housePill(p.house)}
          ${p.about ? '<p>' + esc(p.about) + '</p>' : ''}</div></article>`).join('')}</div>` };
  }

  /* ---------- Profile ---------- */
  async function viewProfile(part) {
    const chars = await q(sb.from('characters').select('*').eq('owner_id', me.id).order('name'));
    return {
      html: `
        <header class="profile-head">${avatar(me, 'xl')}<div><p class="eyebrow">Your profile</p><h1>${esc(me.display_name)}</h1>
          <p class="muted">${esc(me.house)} · signs in as <code>${esc(me.username)}</code></p></div></header>
        <div class="two-col">
          <div>
            <form class="card pad" id="profileForm">
              <h2>About you</h2>
              <div class="pic-row">${avatar(me, 'lg')}
                <div class="pic-controls"><span class="lbl">Profile picture</span>
                  <label class="btn ghost small filebtn">Choose a picture<input type="file" id="picFile" accept="image/*" hidden></label>
                  <small class="muted">After you pick one, drag and zoom it so your face sits in the circle.</small>
                  ${me.avatar_url ? '<button type="button" class="btn small danger" data-action="remove-pic">Remove my picture</button>' : ''}
                </div></div>
              <label class="field"><span>Display name</span><input name="display_name" required maxlength="40" value="${esc(me.display_name)}"></label>
              <label class="field"><span>Pronouns</span><input name="pronouns" maxlength="40" placeholder="she/her, he/him, they/them" value="${esc(me.pronouns)}"></label>
              <label class="field"><span>The role you mostly play</span><select name="play_role">${ROLES.map((r) => '<option' + (r === me.play_role ? ' selected' : '') + '>' + r + '</option>').join('')}</select></label>
              <label class="field"><span>A little about you</span><textarea name="about" rows="5" maxlength="1000">${esc(me.about)}</textarea></label>
              <button class="btn wide" type="submit">Save my profile</button>
              <p class="muted small" id="saveState">Everything you type here saves by itself.<br>Only the owner can move you to another house.</p>
            </form>
          </div>
          <div>
            <section class="card pad"><h2>Your characters</h2>
              ${chars.length ? '<ul class="plain">' + chars.map((c) => '<li><b>' + esc(c.name) + '</b> <span class="muted">' + esc(c.play_role) + '</span> ' + housePill(c.house) +
                ' <button class="btn tiny" data-action="edit-mychar" data-id="' + c.id + '">Edit</button> <button class="btn tiny danger" data-action="del-mychar" data-id="' + c.id + '">Delete</button></li>').join('') + '</ul>'
                : '<p class="muted">No characters yet.</p>'}
              <button class="btn small ghost" data-action="add-mychar">＋ Add a character</button>
            </section>
            <form class="card pad" id="passwordForm"><h2 id="password">Change password</h2>
              <label class="field"><span>Current password</span><input type="password" name="cur" autocomplete="current-password" required></label>
              <label class="field"><span>New password</span><input type="password" name="n1" autocomplete="new-password" minlength="8" required></label>
              <label class="field"><span>New password again</span><input type="password" name="n2" autocomplete="new-password" minlength="8" required></label>
              <p id="pwMsg" class="form-msg" role="alert"></p>
              <button class="btn wide" type="submit">Change password</button>
            </form>
          </div>
        </div>`,
      after() {
        const form = $('#profileForm');
        let timer;
        const save = async (quiet) => {
          const fd = new FormData(form);
          const patch = { display_name: String(fd.get('display_name')).trim() || me.display_name, pronouns: fd.get('pronouns') || '', play_role: fd.get('play_role'), about: fd.get('about') || '' };
          try {
            await q(sb.from('profiles').update(patch).eq('id', me.id));
            Object.assign(me, patch); renderHeader(); setNav('');
            $('#saveState').firstChild.textContent = 'Saved ✓ ';
            if (!quiet) toast('Profile saved ✓');
          } catch (err) { toast(errMsg(err)); }
        };
        form.addEventListener('submit', (e) => { e.preventDefault(); save(false); });
        form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => save(true), 900); });

        $('#picFile').addEventListener('change', async (e) => {
          const f = e.target.files[0]; e.target.value = '';
          if (!f) return;
          if (!/^image\//.test(f.type)) { toast('Please choose a picture file.'); return; }
          const blob = await openCropper(f);
          if (!blob) return;
          try { await uploadAvatar(blob); toast('Picture saved ✓'); route(); renderHeader(); }
          catch (err) { toast(errMsg(err)); }
        });

        $('#passwordForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target), msg = $('#pwMsg');
          msg.textContent = '';
          try {
            if (fd.get('n1') !== fd.get('n2')) throw new Error('The new passwords do not match.');
            const chk = await sb.auth.signInWithPassword({ email: toEmail(me.username), password: fd.get('cur') });
            if (chk.error) throw new Error('Your current password is not right.');
            const up = await sb.auth.updateUser({ password: fd.get('n1') });
            if (up.error) throw up.error;
            e.target.reset(); toast('Password changed ✓');
          } catch (err) { msg.textContent = errMsg(err); }
        });
        if (part === 'password') { const h = $('#password'); if (h && h.scrollIntoView) h.scrollIntoView(); }
      }
    };
  }

  async function uploadAvatar(blob) {
    const path = me.id + '/' + Date.now() + '.jpg';
    const up = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg' });
    if (up.error) throw up.error;
    const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
    const old = me.avatar_url;
    await q(sb.from('profiles').update({ avatar_url: url }).eq('id', me.id));
    me.avatar_url = url;
    if (old && old.indexOf('/avatars/') >= 0) {
      sb.storage.from('avatars').remove([decodeURIComponent(old.split('/avatars/')[1])]);
    }
  }

  /* ---------- picture cropper ---------- */
  function openCropper(file) {
    return new Promise((resolve) => {
      const dlg = $('#cropper'), cv = $('#cropCanvas'), ctx = cv.getContext('2d'), zoom = $('#cropZoom');
      const S = cv.width, img = new Image(), url = URL.createObjectURL(file);
      let base = 1, scale = 1, ox = 0, oy = 0, drag = null, done = false;
      const finish = (v) => { if (done) return; done = true; URL.revokeObjectURL(url); if (dlg.open) dlg.close(); resolve(v); };
      const clamp = () => {
        const w = img.width * base * scale, h = img.height * base * scale;
        ox = Math.min(0, Math.max(S - w, ox)); oy = Math.min(0, Math.max(S - h, oy));
      };
      const draw = () => {
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S);
        ctx.drawImage(img, ox, oy, img.width * base * scale, img.height * base * scale);
      };
      img.onload = () => {
        base = Math.max(S / img.width, S / img.height); scale = 1; zoom.value = 1;
        ox = (S - img.width * base) / 2; oy = (S - img.height * base) / 2;
        clamp(); draw(); dlg.showModal();
      };
      img.onerror = () => { toast('That picture could not be opened.'); finish(null); };
      img.src = url;
      zoom.oninput = () => {
        const prev = scale; scale = Number(zoom.value);
        ox = S / 2 - (S / 2 - ox) * (scale / prev); oy = S / 2 - (S / 2 - oy) * (scale / prev);
        clamp(); draw();
      };
      cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, ox, oy }; if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId); };
      cv.onpointermove = (e) => {
        if (!drag) return;
        const k = S / cv.clientWidth;
        ox = drag.ox + (e.clientX - drag.x) * k; oy = drag.oy + (e.clientY - drag.y) * k;
        clamp(); draw();
      };
      cv.onpointerup = cv.onpointercancel = () => { drag = null; };
      $('#cropSave').onclick = () => cv.toBlob((b) => finish(b), 'image/jpeg', 0.9);
      $('#cropCancel').onclick = () => finish(null);
      dlg.onclose = () => finish(null);
    });
  }

  /* ---------- Owner admin ---------- */
  const genCode = () => {
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(8);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    const c = Array.from(bytes, (b) => A[b % A.length]).join('');
    return c.slice(0, 4) + '-' + c.slice(4);
  };
  const pageChecks = (sel, attr) => PAGES.map((p) =>
    '<label class="check"><input type="checkbox" ' + attr + '="' + p.k + '"' + (sel.indexOf(p.k) >= 0 ? ' checked' : '') + '> ' + p.label + '</label>').join('');

  async function viewAdmin() {
    if (!me.is_owner) return { html: '<div class="paper narrow"><h1>Owner only</h1><p>This page is just for the owner.</p></div>' };
    const [ps, inv] = await Promise.all([
      q(sb.from('profiles').select('id,username,display_name,house,avatar_url,pages,is_owner,created_at').order('created_at')),
      q(sb.from('invites').select('*').order('created_at', { ascending: false }))
    ]);
    return {
      html: `
        <header class="page-head"><h1>Owner admin</h1><p class="muted">Choose who can see which pages. Changes save as soon as you tick or pick something.</p></header>
        <section class="card pad"><h2>Members</h2>
          ${ps.map((p) => `
            <div class="admin-row" data-id="${p.id}">
              <div class="who">${avatar(p, 'sm')}<div><b>${esc(p.display_name)}</b><br><span class="muted small">@${esc(p.username)}</span></div></div>
              <label class="field mini"><span>House</span><select data-field="house">${HOUSES.map((h) => '<option' + (h === p.house ? ' selected' : '') + '>' + h + '</option>').join('')}</select></label>
              <div class="checks"><span class="lbl">Pages they can see</span>${pageChecks(p.pages || [], 'data-page')}</div>
              <label class="check owner-check"><input type="checkbox" data-field="owner" ${p.is_owner ? 'checked' : ''} ${p.id === me.id ? 'disabled' : ''}> Owner (sees everything, can edit everything)</label>
            </div>`).join('')}
          <p class="muted small">Owners see every page whatever is ticked. To delete an account or reset a forgotten password, use Supabase → Authentication → Users.</p>
        </section>
        <section class="card pad"><h2>Create an account for someone</h2>
          <p class="muted">Type a login name and password, then give both to your friend. They can change the password themselves in their profile.</p>
          <div class="invite-form">
            <div class="form-row">
              <label class="field"><span>Login name</span><input id="naUser" maxlength="20" autocomplete="off" placeholder="letters, numbers, _"></label>
              <label class="field"><span>Password (8+ characters)</span><input id="naPass" type="text" autocomplete="off"></label>
            </div>
            <div class="form-row">
              <label class="field"><span>Display name (optional)</span><input id="naName" maxlength="40" autocomplete="off" placeholder="Shown on the site"></label>
              <label class="field"><span>House</span><select id="naHouse">${HOUSES.map((h) => '<option>' + h + '</option>').join('')}</select></label>
            </div>
            <div class="checks"><span class="lbl">Pages this person will see</span>${pageChecks(['common', 'lessons'], 'data-newpage')}</div>
            <button class="btn" data-action="create-account">Create account</button>
          </div>
        </section>
        <section class="card pad"><h2>Invite codes</h2>
          <p class="muted">Give a code to a friend. They use it on the "Make a login" tab. Each code works once.</p>
          <div class="invite-form"><label class="field"><span>Note (who is it for?)</span><input id="invNote" maxlength="60" placeholder="e.g. Luna"></label>
            <div class="checks"><span class="lbl">Pages this person will see</span>${pageChecks(['common', 'lessons'], 'data-invpage')}</div>
            <button class="btn" data-action="make-invite">Make an invite code</button></div>
          ${inv.length ? '<ul class="plain invites">' + inv.map((i) => `
            <li><code>${esc(i.code)}</code> ${i.note ? '<span>' + esc(i.note) + '</span>' : ''}
              <span class="muted small">${(i.pages || []).join(', ')}</span>
              ${i.used_by ? '<span class="pill">used</span>' : '<span class="pill st-open">unused</span> <button class="btn tiny" data-action="copy-code" data-code="' + esc(i.code) + '">Copy</button> <button class="btn tiny danger" data-action="del-invite" data-code="' + esc(i.code) + '">Delete</button>'}</li>`).join('') + '</ul>' : '<p class="muted">No codes yet.</p>'}
        </section>`
    };
  }

  /* =================================================================
     Router
  ================================================================= */
  async function route() {
    if (!me) return;
    const tok = ++routeTok;
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const r = parts[0] || firstPage();
    setNav(r === 'profile' || r === 'admin' ? '' : r);
    $('#app').innerHTML = '<p class="empty">Loading…</p>';
    let view;
    try {
      if (r === 'profile') view = await viewProfile(parts[1]);
      else if (r === 'admin') view = await viewAdmin();
      else if (!PAGES.some((p) => p.k === r)) view = { html: '<div class="paper narrow"><h1>Page not found</h1><p>That page seems to have wandered off. <a href="#/">Back home</a>.</p></div>' };
      else if (!can(r)) view = { html: '<div class="paper narrow"><h1>Not for you, sorry ✦</h1><p>The owner has not opened this page for your login. Ask them if you think that is a mistake.</p></div>' };
      else if (r === 'common') view = await viewCommon();
      else if (r === 'register') view = await viewRegister();
      else if (r === 'quests') view = await viewQuests();
      else if (r === 'library') {
        if (!parts[1]) view = await viewLibrary();
        else if (parts[1] === 'new') view = await viewEntryForm(null);
        else if (parts[2] === 'edit') view = await viewEntryForm(parts[1]);
        else if (parts[2] === 'history') view = await viewEntryHistory(parts[1]);
        else view = await viewEntry(parts[1]);
      }
      else if (r === 'members') view = await viewMembers();
      else if (r === 'lessons') {
        if (!parts[1]) view = await viewLessons();
        else if (parts[1] === 'new') view = await viewLessonForm(null);
        else if (parts[2] === 'edit') view = await viewLessonForm(parts[1]);
        else if (parts[2] === 'history') view = await viewHistory(parts[1]);
        else view = await viewLesson(parts[1]);
      }
    } catch (err) {
      view = { html: '<div class="paper narrow"><h1>Hmm, that did not load</h1><p>' + esc(errMsg(err)) + '</p><p><a href="#/">Back home</a></p></div>' };
    }
    if (tok !== routeTok) return;
    $('#app').innerHTML = view.html;
    if (view.after) view.after();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  /* =================================================================
     Click and change actions
  ================================================================= */
  document.addEventListener('click', async (e) => {
    const sp = e.target.closest('.spoiler');
    if (sp) { sp.classList.toggle('open'); return; }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const d = el.dataset;
    try {
      switch (d.action) {
        case 'auth-mode': authMode = d.mode; renderAuth(); break;
        case 'sign-out': await sb.auth.signOut(); break;

        case 'star': {
          const mine = el.classList.contains('on');
          if (mine) await q(sb.from('lesson_stars').delete().eq('lesson_id', d.id).eq('user_id', me.id));
          else await q(sb.from('lesson_stars').insert({ lesson_id: Number(d.id) }));
          route(); break;
        }
        case 'delete-lesson':
          if (confirm('Delete this lesson plan for good?')) { await q(sb.from('lessons').delete().eq('id', d.id)); toast('Lesson deleted'); location.hash = '#/lessons'; }
          break;
        case 'delete-entry':
          if (confirm('Delete this Library page for good?')) { await q(sb.from('library').delete().eq('id', d.id)); toast('Page deleted'); location.hash = '#/library'; }
          break;
        case 'restore-entry': {
          const v = await q(sb.from('library_versions').select('title,category,body').eq('id', d.version).single());
          if (confirm('Put this older version back? The current text is kept in the history.')) {
            await q(sb.from('library').update({ title: v.title, category: v.category, body: v.body }).eq('id', d.entry));
            toast('Restored ✓'); location.hash = '#/library/' + d.entry;
          }
          break;
        }
        case 'restore-version': {
          const v = await q(sb.from('lesson_versions').select('title,body').eq('id', d.version).single());
          if (confirm('Put this older version back? The current text is kept in the history.')) {
            await q(sb.from('lessons').update({ title: v.title, body: v.body }).eq('id', d.lesson));
            toast('Restored ✓'); location.hash = '#/lessons/' + d.lesson;
          }
          break;
        }

        case 'add-char': case 'add-mychar':
          openEditor({ title: 'Add a character', fields: CHAR_FIELDS, values: { play_role: 'Student', house: 'Unsorted' }, onSave: async (v) => {
            await q(sb.from('characters').insert({ name: v.name, play_role: v.play_role, house: v.house, year: v.year, notes: v.notes }));
            toast('Character added ✓'); route();
          } });
          break;
        case 'edit-char': case 'edit-mychar': {
          const c = await q(sb.from('characters').select('*').eq('id', d.id).single());
          openEditor({ title: 'Edit character', fields: CHAR_FIELDS, values: c, onSave: async (v) => {
            await q(sb.from('characters').update({ name: v.name, play_role: v.play_role, house: v.house, year: v.year, notes: v.notes }).eq('id', d.id));
            toast('Saved ✓'); route();
          } });
          break;
        }
        case 'del-char': case 'del-mychar':
          if (confirm('Delete this character?')) { await q(sb.from('characters').delete().eq('id', d.id)); route(); }
          break;

        case 'add-quest': {
          const lib = false, table = 'quests';
          openEditor({ title: lib ? 'Add a library entry' : 'Add a quest', fields: QUEST_FIELDS, values: lib ? {} : { status: 'Open' }, onSave: async (v) => {
            await q(sb.from(table).insert(v)); toast('Added ✓'); route();
          } });
          break;
        }
        case 'edit-quest': {
          const lib = false, table = 'quests';
          const row = await q(sb.from(table).select('*').eq('id', d.id).single());
          openEditor({ title: 'Edit', fields: QUEST_FIELDS, values: row, onSave: async (v) => {
            await q(sb.from(table).update(v).eq('id', d.id)); toast('Saved ✓'); route();
          } });
          break;
        }
        case 'del-quest':
          if (confirm('Delete this for good?')) { await q(sb.from('quests').delete().eq('id', d.id)); route(); }
          break;

        case 'remove-pic':
          if (confirm('Remove your profile picture?')) {
            const old = me.avatar_url;
            await q(sb.from('profiles').update({ avatar_url: null }).eq('id', me.id));
            me.avatar_url = null;
            if (old && old.indexOf('/avatars/') >= 0) sb.storage.from('avatars').remove([decodeURIComponent(old.split('/avatars/')[1])]);
            renderHeader(); route();
          }
          break;

        case 'create-account': {
          const u = $('#naUser').value.trim(), pw = $('#naPass').value;
          if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) throw new Error('Login name: 3 to 20 letters, numbers or underscores.');
          if (pw.length < 8) throw new Error('The password needs at least 8 characters.');
          const pages = Array.from(document.querySelectorAll('[data-newpage]:checked')).map((c) => c.getAttribute('data-newpage'));
          const house = $('#naHouse').value, dname = $('#naName').value.trim() || u;
          el.disabled = true;
          try {
            // A one-time code lets the database accept the new account; a separate
            // client is used so your own owner login is not replaced.
            const code = genCode();
            await q(sb.from('invites').insert({ code, pages, note: 'Made for ' + u }));
            const temp = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY,
              { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'staffroom-create' } });
            const res = await temp.auth.signUp({ email: toEmail(u), password: pw, options: { data: { username: u, invite_code: code } } });
            if (res.error || !res.data || !res.data.user) {
              await sb.from('invites').delete().eq('code', code);
              throw new Error(res.error && /registered|exists/i.test(res.error.message || '') ? 'That login name is already taken.' : 'Could not make that account. Check that "Confirm email" is switched off in Supabase.');
            }
            await q(sb.from('profiles').update({ display_name: dname, house }).eq('id', res.data.user.id));
            toast('Account made for ' + u + ' ✓ Give them the login name and password.');
            route();
          } finally { el.disabled = false; }
          break;
        }
        case 'make-invite': {
          const pages = Array.from(document.querySelectorAll('[data-invpage]:checked')).map((c) => c.getAttribute('data-invpage'));
          await q(sb.from('invites').insert({ code: genCode(), pages, note: $('#invNote').value.trim() }));
          toast('Invite code made ✓'); route(); break;
        }
        case 'copy-code':
          try { await navigator.clipboard.writeText(d.code); toast('Copied ' + d.code); } catch (err) { toast('Code: ' + d.code); }
          break;
        case 'del-invite':
          if (confirm('Delete this invite code?')) { await q(sb.from('invites').delete().eq('code', d.code)); route(); }
          break;
      }
    } catch (err) { toast(errMsg(err)); }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('spoiler')) {
      e.preventDefault(); e.target.classList.toggle('open');
    }
  });

  // Owner admin: save a row whenever anything in it changes
  document.addEventListener('change', async (e) => {
    const row = e.target.closest && e.target.closest('.admin-row');
    if (!row || !me || !me.is_owner) return;
    const patch = {
      house: row.querySelector('[data-field="house"]').value,
      pages: Array.from(row.querySelectorAll('[data-page]:checked')).map((c) => c.getAttribute('data-page')),
      is_owner: row.querySelector('[data-field="owner"]').checked
    };
    try { await q(sb.from('profiles').update(patch).eq('id', row.dataset.id)); toast('Saved ✓'); }
    catch (err) { toast(errMsg(err)); }
  });

  /* =================================================================
     Session handling
  ================================================================= */
  async function handleSession(session) {
    if (!session) { authMode = 'signin'; renderAuth(); return; }
    if (me && me.id === session.user.id) return;   // token refresh, nothing to do
    $('#app').innerHTML = '<p class="empty">Loading…</p>';
    try {
      me = await q(sb.from('profiles').select('*').eq('id', session.user.id).single());
    } catch (err) {
      me = null; showChrome(false);
      $('#app').innerHTML = '<div class="paper narrow"><h1>Almost…</h1><p>You are signed in, but your profile could not be found. Ask the owner for help.</p><p class="muted small">' + esc(errMsg(err)) + '</p><button class="btn" data-action="sign-out">Sign out</button></div>';
      return;
    }
    document.body.classList.remove('night');
    renderHeader();
    if (!location.hash || location.hash === '#' || location.hash === '#/') location.hash = '#/' + firstPage();
    else route();
  }

  sb.auth.onAuthStateChange((evt, session) => {
    // Do the work outside the callback so Supabase calls inside it cannot deadlock.
    setTimeout(() => handleSession(session), 0);
  });

  /* sparkles */
  (function sparkle() {
    const box = $('.stars'); if (!box) return;
    let h = '';
    for (let i = 0; i < 26; i++) h += '<i style="left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%;animation-delay:' + (Math.random() * 5).toFixed(1) + 's;font-size:' + (8 + Math.random() * 10).toFixed(0) + 'px">✦</i>';
    box.innerHTML = h;
  })();
})();
