(function () {
  'use strict';

  /* =================================================================
     Helpers
  ================================================================= */
  const CFG = window.NOTEBOOK_CONFIG || {};
  const $ = (s, r) => (r || document).querySelector(s);

  /* Day / night theme */
  const getTheme = () => { try { return localStorage.getItem('theme') === 'night' ? 'night' : 'day'; } catch (e) { return 'day'; } };
  const themeLabel = () => getTheme() === 'night' ? '☀️ Switch to day' : '🌙 Switch to night';
  function applyTheme(on) { document.body.classList.toggle('tn', !!on && getTheme() === 'night'); }
  function setTheme(t) { try { localStorage.setItem('theme', t); } catch (e) { /* ignore */ } applyTheme(true); }

  /* Paper sounds, made in the browser (no audio files needed) */
  const Sound = (() => {
    let ctx = null, lastFlip = 0;
    const isOn = () => { try { return localStorage.getItem('sound') !== 'off'; } catch (e) { return true; } };
    function ac() {
      try {
        if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }
    function rustle(c, t, dur, gain, freq) {
      const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
      const src = c.createBufferSource(); src.buffer = buf;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.7;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(c.destination); src.start(t);
    }
    return {
      isOn,
      setOn(v) { try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch (e) { /* ignore */ } },
      shuffle() {
        if (!isOn()) return; const c = ac(); if (!c) return; const t = c.currentTime + 0.02;
        for (let i = 0; i < 11; i++) rustle(c, t + i * 0.12 + Math.random() * 0.05, 0.08 + Math.random() * 0.1, 0.10 + Math.random() * 0.1, 2200 + Math.random() * 3800);
      },
      ding() {
        if (!isOn()) return; const c = ac(); if (!c) return; const t = c.currentTime + 0.01;
        [[1318.5, 0.18], [1975.5, 0.09], [2637, 0.04]].forEach((p) => {
          const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = p[0];
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p[1], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
          o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1.15);
        });
      },
      flip() {
        const now = Date.now(); if (now - lastFlip < 180 || !isOn()) return; lastFlip = now;
        const c = ac(); if (!c) return; const t = c.currentTime + 0.01;
        rustle(c, t, 0.12, 0.09, 3000 + Math.random() * 2000); rustle(c, t + 0.07, 0.09, 0.06, 4500 + Math.random() * 1500);
      }
    };
  })();
  document.addEventListener('mouseover', (ev) => {
    const el = ev.target.closest && ev.target.closest('.spine, .ribbon-row');
    if (el && !(ev.relatedTarget && el.contains(ev.relatedTarget))) Sound.flip();
  });
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const fmtDate = (iso) => {
    try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch (e) { return ''; }
  };
  const q = (p) => Promise.resolve(p).then((r) => { if (r.error) throw r.error; return r.data; });
  const plural = (n, w, pl) => n + ' ' + (n === 1 ? w : (pl || w + 's'));

  const SUBJECTS = ['Potions', 'Astronomy', 'History of Magic', 'Defence Against the Dark Arts', 'Charms', 'Transfiguration', 'Herbology', 'Beasts', 'Flying', 'Muggle Studies', 'Divination', 'Care of Magical Creatures'];
  const YEARS = [1, 2, 3, 4, 5, 6, 7];
  const HOUSES = ['Unsorted', 'Gryffindor', 'Hufflepuff', 'Ravenclaw', 'Slytherin'];
  const ROLES = ['Not saying', 'Student', 'Graduate', 'Staff', 'Professor'];
  const CHAR_ROLES = ['Student', 'Graduate', 'Staff', 'Professor'];
  const HOUSE_STYLE = {
    Gryffindor: { a: '#740001', b: '#d3a625', emoji: '🦁' },
    Hufflepuff: { a: '#ecb939', b: '#372e29', emoji: '🦡' },
    Ravenclaw:  { a: '#0e1a40', b: '#946b2d', emoji: '🦅' },
    Slytherin:  { a: '#1a472a', b: '#aaaaaa', emoji: '🐍' },
    Unsorted:   { a: '#e0679d', b: '#f6d58a', emoji: '✦' }
  };
  function houseBanner(house, w) {
    const s = HOUSE_STYLE[house] || HOUSE_STYLE.Unsorted;
    return '<svg class="house-banner" viewBox="0 0 100 155" width="' + w + '" height="' + Math.round(w * 1.55) + '" role="img" aria-label="' + esc(house) + ' banner">' +
      '<rect x="2" y="2" width="96" height="9" rx="4.5" fill="#7a5a3a"/><circle cx="3" cy="6.5" r="5" fill="#d9b25a"/><circle cx="97" cy="6.5" r="5" fill="#d9b25a"/>' +
      '<path d="M10 11h80v118l-40 24-40-24z" fill="' + s.a + '"/>' +
      '<rect x="10" y="22" width="80" height="6" fill="' + s.b + '"/><polygon points="10,110 90,110 90,129 50,153 10,129" fill="' + s.b + '"/>' +
      '<polygon points="10,116 90,116 90,127 50,148 10,127" fill="' + s.a + '"/>' +
      '<circle cx="50" cy="70" r="27" fill="' + s.b + '"/><circle cx="50" cy="70" r="22" fill="' + s.a + '"/>' +
      '<text x="50" y="80" text-anchor="middle" font-size="27">' + s.emoji + '</text></svg>';
  }

  const PAGES = [
    { k: 'common', label: 'The Landing', icon: '🏰', blurb: 'The front door of the notebook.' },
    { k: 'lessons', label: 'Lessons', icon: '🎓', blurb: 'Lesson plans for the professors.' },
    { k: 'library', label: 'Library', icon: '📚', blurb: 'Reference notes and house rules.' },
    { k: 'restricted', label: 'Restricted Section', icon: '🗝️', blurb: 'Lets them read Library pages shelved in the Restricted Section.' },
    { k: 'spellbook', label: 'Grimoire & Apothecary', icon: '📖', blurb: 'The spell compendium and the potions section.' },
    { k: 'members', label: 'Members', icon: '👥', blurb: 'Who plays here.' },
    { k: 'diaries', label: 'Diary Board', icon: '📌', blurb: 'Everyone\'s diary pages on one board.' },
    { k: 'commonroom', label: 'Common Room', icon: '🕯️', blurb: 'Your own house, just for you.' },
    { k: 'relations', label: 'Bonds', icon: '🕸️', blurb: 'Who is bound to whom.' },
    { k: 'map', label: "Marauder's Map", icon: '🗺️', blurb: 'See who is where.' },
    { k: 'serpents', label: "The Serpent's Hour", icon: '🐍', blurb: 'Secret society. Members only.' }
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
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^\w])__(.+?)__(?=[^\w]|$)/g, '$1<strong>$2</strong>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/(^|[^\w])_(.+?)_(?=[^\w]|$)/g, '$1<em>$2</em>')
      .replace(/\|\|(.+?)\|\|/g, '<span class="spoiler" tabindex="0" title="Click to reveal">$1</span>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }
  const PIC_RE = /^\s*\[pic(?:ture)?\s*(\d+)(\s+wide)?(?:\s*[:|]\s*(.+?))?\s*\]\s*$/i;
  function md(text, pics, used) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    let html = '', list = '';
    const closeList = () => { if (list) { html += '</' + list + '>'; list = ''; } };
    const open = (t) => { if (list !== t) { closeList(); html += '<' + t + '>'; list = t; } };
    lines.forEach((ln) => {
      const img = ln.trim().match(/^!\[(.*?)\]\((https:\/\/[^\s)]+)\)$/);
      if (img) { closeList(); html += '<figure><img src="' + esc(img[2]) + '" alt="' + esc(img[1]) + '" loading="lazy"></figure>'; return; }
      let m;
      if (pics && (m = ln.match(PIC_RE))) {
        const n = Number(m[1]), u = pics[n - 1];
        if (u) { closeList(); if (used) used.add(n); html += '<figure class="pic-inline' + (m[2] ? ' wide' : '') + '"><a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="' + esc(m[3] || '') + '"></a>' + (m[3] ? '<figcaption>' + inline(m[3]) + '</figcaption>' : '') + '</figure>'; }
        return;
      }
      if ((m = ln.match(/^\s*[-*+]\s+(.*)$/)) && !/^\s*(\*\s*){3,}$/.test(ln) && !/^\s*(-\s*){3,}$/.test(ln)) { open('ul'); html += '<li>' + inline(m[1]) + '</li>'; return; }
      if ((m = ln.match(/^\s*\d+[.)]\s+(.*)$/))) { open('ol'); html += '<li>' + inline(m[1]) + '</li>'; return; }
      closeList();
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) html += '<hr>';
      else if ((m = ln.match(/^(#{1,4})\s+(.*)$/))) { const lv = Math.min(4, Math.max(2, m[1].length + 1)); html += '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'; }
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
  let serpCtx = null;
  let authMode = 'signin';

  const can = (page) => !!me && (me.is_owner || (me.pages || []).indexOf(page) >= 0);
  const isViewer = () => !!me && !me.is_owner && ((me.pages || []).indexOf('apothecary_view') >= 0 || (me.pages || []).indexOf('apprentice_view') >= 0);   // read-only Apothecary login
  const isApprentice = () => !!me && !me.is_owner && (me.pages || []).indexOf('apprentice_view') >= 0;   // login for the apprentice: syllabus page only
  const firstPage = () => (isApprentice() ? 'apprentice' : isViewer() ? 'apothecary' : 'home');

  function avatar(p, cls) {
    const name = (p && p.display_name) || '?';
    const ring = 'ring-' + slug((p && p.house) || 'unsorted');
    if (p && p.avatar_url) return '<img class="avatar ' + ring + ' ' + (cls || '') + '" src="' + esc(p.avatar_url) + '" alt="" loading="lazy">';
    return '<span class="avatar ph ' + ring + ' ' + (cls || '') + '" aria-hidden="true">' + esc(name.trim().charAt(0).toUpperCase()) + '</span>';
  }
  const ownerTag = (p) => (p && p.is_owner) ? '<span class="pill owner-tag">👑 Owner</span>' : '';
  const housePill = (h) => '<span class="pill house-' + slug(h) + '">' + esc(h) + '</span>';

  /* =================================================================
     Generic edit dialog
  ================================================================= */
  const editor = $('#editor');
  let editorCb = null;
  let edPics = {}, edFields = [];
  function drawEdThumbs(k) {
    $('#thumbs_' + k).innerHTML = edPics[k].map((u, i) => '<div class="thumb"><img src="' + esc(u) + '" alt="" loading="lazy">' + ($('#f_body') && k === 'images' ? '<span class="thumb-no">Picture ' + (i + 1) + '</span><button type="button" class="btn tiny" data-edins="' + (i + 1) + '">＋ Put in text</button>' : '') + '<button type="button" class="btn tiny danger" data-edthumb="' + k + ':' + i + '" aria-label="Remove picture ' + (i + 1) + '">✕</button></div>').join('');
  }
  function openEditor(opts) {
    edPics = {}; edFields = opts.fields;
    $('#editorTitle').textContent = opts.title;
    $('#editorFields').innerHTML = opts.fields.map((f) => {
      const v = opts.values[f.k] == null ? '' : opts.values[f.k];
      const id = 'f_' + f.k;
      let input;
      if (f.t === 'textarea') input = '<textarea id="' + id + '" name="' + f.k + '" rows="' + (f.rows || 5) + '" ' + (f.req ? 'required' : '') + '>' + esc(v) + '</textarea>';
      else if (f.t === 'color') input = '<input id="' + id + '" name="' + f.k + '" type="color" value="' + esc(/^#[0-9a-fA-F]{6}$/.test(v) ? v : '#2fbf71') + '">';
      else if (f.t === 'images') { edPics[f.k] = Array.isArray(opts.values[f.k]) ? opts.values[f.k].slice() : []; input = '<input type="file" data-pics="' + f.k + '" accept="image/*" multiple><div class="thumbs" id="thumbs_' + f.k + '"></div>'; }
      else if (f.t === 'select') input = '<select id="' + id + '" name="' + f.k + '">' + f.o.map((o) => '<option ' + (o === v ? 'selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
      else input = '<input id="' + id + '" name="' + f.k + '" type="text" value="' + esc(v) + '" ' + (f.req ? 'required' : '') + '>';
      return '<label class="field" for="' + id + '"><span>' + esc(f.l) + '</span>' + input + (f.help ? '<small>' + esc(f.help) + '</small>' : '') + '</label>';
    }).join('');
    opts.fields.filter((f) => f.t === 'images').forEach((f) => drawEdThumbs(f.k));
    editorCb = opts.onSave;
    editor.showModal();
    const first = $('#editorFields input, #editorFields textarea');
    if (first) first.focus();
  }
  $('#editorForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = {};
    new FormData(e.target).forEach((v, k) => { out[k] = v; });
    edFields.filter((f) => f.t === 'images').forEach((f) => { out[f.k] = edPics[f.k]; });
    try {
      if (editorCb) await editorCb(out);
      editorCb = null; editor.close();
    } catch (err) { toast(errMsg(err)); }
  });
  $('#editorFields').addEventListener('click', (ev) => {
    const ins = ev.target.closest('[data-edins]'), ta = $('#f_body');
    if (ins && ta) {
      const tag = '[pic ' + ins.getAttribute('data-edins') + ']', a = ta.selectionStart == null ? ta.value.length : ta.selectionStart, z = ta.selectionEnd == null ? a : ta.selectionEnd;
      const pre = ta.value.slice(0, a), post = ta.value.slice(z), glue1 = pre && !/\n\n$/.test(pre) ? (/\n$/.test(pre) ? '\n' : '\n\n') : '', glue2 = post && !/^\n\n/.test(post) ? (/^\n/.test(post) ? '\n' : '\n\n') : '';
      ta.value = pre + glue1 + tag + glue2 + post; const pos = (pre + glue1 + tag).length; ta.focus(); ta.setSelectionRange(pos, pos); toast(tag + ' placed in your text');
      return;
    }
    const b = ev.target.closest('[data-edthumb]');
    if (!b) return;
    const [k, i] = b.getAttribute('data-edthumb').split(':');
    edPics[k].splice(Number(i), 1); drawEdThumbs(k);
  });
  $('#editorFields').addEventListener('change', async (ev) => {
    const inp = ev.target.closest('[data-pics]');
    if (!inp) return;
    const k = inp.getAttribute('data-pics'), f = edFields.find((x) => x.k === k);
    const files = Array.from(inp.files); inp.value = '';
    const cap = f.max || 12, room = cap - edPics[k].length;
    if (files.length > room) toast('Only ' + cap + (cap === 1 ? ' picture fits' : ' pictures fit') + ' here.');
    for (const file of files.slice(0, Math.max(room, 0))) {
      if (!/^image\//.test(file.type) || file.size > 5 * 1024 * 1024) { toast('"' + file.name + '" skipped: pictures only, under 5 MB.'); continue; }
      try {
        const path = me.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-' + file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
        const up = await sb.storage.from(f.bucket).upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
        edPics[k].push(sb.storage.from(f.bucket).getPublicUrl(path).data.publicUrl); drawEdThumbs(k);
      } catch (err) { toast(errMsg(err)); }
    }
  });
  $('#editorCancel').addEventListener('click', () => { editorCb = null; editor.close(); });

  /* =================================================================
     Auth screen
  ================================================================= */
  function showChrome(on) { $('#top').hidden = !on; document.body.classList.toggle('has-side', !!on); }

  function renderAuth() {
    me = null; document.body.classList.remove('tn', 'serpent');
    showChrome(false);
    const note = authNote;
    $('#app').innerHTML = `
      <div class="auth-wrap opened simple">
        <div class="paper narrow auth-card">
          <p class="eyebrow">✦ Private</p>
          <h1>Command Centre</h1>
          <p class="muted">Sign in to continue.</p>
          ${note ? '<p class="form-msg" role="alert">' + esc(note) + '</p>' : ''}
          <form id="authForm" autocomplete="on">
            <label class="field"><span>Login name</span><input id="au_user" name="username" autocomplete="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}"></label>
            <label class="field"><span>Password</span><input id="au_pass" name="password" type="password" autocomplete="current-password" required minlength="8"></label>
            <p id="authMsg" class="form-msg" role="alert"></p>
            <button class="btn wide" type="submit">Sign in</button>
          </form>
          <p class="muted small"><a href="#/">← Back to Amara’s diary</a></p>
        </div>
      </div>`;
    $('#authForm').addEventListener('submit', onAuthSubmit);
    const u = $('#au_user'); if (u) u.focus();
  }

  /* After a successful sign-in the letter is signed, then flies away. */
  let flourish = null;
  function playFlourish(name) {
    const letter = document.querySelector('.letter');
    const calm = !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!letter || calm) return null;
    letter.classList.add('signing');
    const box = document.createElement('div');
    box.className = 'signoff';
    box.innerHTML = '<p class="yours">Yours in mischief,</p><p class="sig">' + esc(name) + '</p><p class="managed">Mischief managed.</p>';
    letter.appendChild(box);
    return new Promise((res) => setTimeout(() => { letter.classList.add('flyaway'); setTimeout(res, 800); }, 2600));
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
        flourish = playFlourish(username);
      } else {
        const { error } = await sb.auth.signInWithPassword({ email: toEmail(username), password });
        if (error) throw new Error('That login name and password did not match.');
        flourish = playFlourish(username);
      }
    } catch (err) { msg.textContent = errMsg(err); btn.disabled = false; }
  }

  /* =================================================================
     Header, menu, nav
  ================================================================= */
  /* ---------- Sidebar: sections and sub-pages ---------- */
  const navLink = (route, icon, label) => '<a href="#/' + route + '" data-route="' + route + '" title="' + label.replace(/<[^>]+>/g, '') + '"><span class="nav-ico" aria-hidden="true">' + icon + '</span><span>' + label + '</span></a>';
  const navOpen = () => { try { return JSON.parse(localStorage.getItem('navopen') || '{"rp":true}'); } catch (e) { return { rp: true }; } };
  function navItems() {
    const ME_APPR = !!(me && me.is_owner);
    if (isApprentice()) return [{ r: 'apprentice', i: '⚗️', l: 'My Syllabus' }, { r: 'notebook', i: '📓', l: 'My Notebook' }, { r: 'apothecary', i: '🧪', l: 'Apothecary' }];
    if (isViewer()) return [{ r: 'apothecary', i: '🧪', l: 'Apothecary' }];
    return [
      { r: 'home', i: '🏠', l: 'Command Centre' },
      { r: 'me', i: '🌸', l: 'My space', kids: [{ r: 'todos', i: '✅', l: 'To-dos' }, { r: 'calendar', i: '📅', l: 'Calendar' }, { r: 'journal', i: '📓', l: 'Journal' }, { r: 'notes', i: '🗒️', l: 'Notes & ideas' }, { r: 'goals', i: '🎯', l: 'Goals & habits' }, { r: 'lists', i: '📋', l: 'Lists' }, { r: 'links', i: '🔗', l: 'Saved links' }, { r: 'board', i: '🖼️', l: 'Mood board' }] },
      { r: 'rp', i: '🎀', l: 'Hogwarts RP', kids: [
        { r: 'character', i: '🪪', l: 'Amara’s Dossier' }, { r: 'diaries', i: '📔', l: 'Diary' }, { r: 'lessons', i: '🎓', l: 'Teaching plans' }, ME_APPR && { r: 'apprentices', i: '⚗️', l: 'Apprenticeship' }, { r: 'library', i: '📚', l: 'Library' },
        { r: 'grimoire', i: '📖', l: 'Grimoire' }, { r: 'apothecary', i: '🧪', l: 'Apothecary' }, { r: 'relations', i: '🕸️', l: 'Bonds' }, { r: 'timeline', i: '🕰️', l: 'Timeline 1890–91' }].filter(Boolean) },
      { r: 'public', i: '🌐', l: 'Public diary page' }
    ];
  }
  function navHtml() {
    const open = navOpen();
    return navItems().map((it, n) => {
      if (!it.kids) return navLink(it.r, it.i, it.l).replace('<a ', '<a data-c="' + (n % 4) + '" ');
      return '<div class="nav-group' + (open[it.r] ? ' open' : '') + '" data-group="' + it.r + '"><div class="ng-head">' + navLink(it.r, it.i, it.l).replace('<a ', '<a data-c="' + (n % 4) + '" ') +
        '<button type="button" class="ng-toggle" data-action="nav-toggle" data-group="' + it.r + '" aria-label="Show or hide ' + esc(it.l) + ' pages" aria-expanded="' + (open[it.r] ? 'true' : 'false') + '">▾</button></div>' +
        '<div class="ng-kids">' + it.kids.map((k) => navLink(k.r, k.i, k.l)).join('') + '</div></div>';
    }).join('');
  }
  function renderHeader() {
    showChrome(true);
    $('#nav').innerHTML = navHtml();
    if (!$('#navBtn')) { $('#nav').insertAdjacentHTML('beforebegin', '<button type="button" id="navBtn" class="nav-btn" aria-controls="nav" aria-expanded="false">☰ Menu</button>'); $('#navBtn').addEventListener('click', () => { const o = document.body.classList.toggle('nav-open'); $('#navBtn').setAttribute('aria-expanded', String(o)); }); }
    $('#userMenu').innerHTML = `
      <details class="menu">
        <summary>${avatar(me, 'sm')}<span class="menu-name">${esc(me.display_name)}</span> ▾</summary>
        <div class="menu-pop">
          <div class="menu-head">${esc(me.display_name)}</div>
          ${(me && me.is_owner) ? '<a href="#/settings">⚙️ Settings</a><a href="#/search">🔎 Search everything <kbd>/</kbd></a><button class="linklike" data-action="quick-capture">✎ Quick capture <kbd>N</kbd></button>' : (isViewer() || isApprentice()) ? '' : '<a href="#/profile">Profile &amp; settings</a><a href="#/profile/password">Change password</a>'}
          ${(me && me.is_owner) ? '' : '<button class="linklike" data-action="toggle-sound">' + (Sound.isOn() ? '🔊 Paper sounds: on' : '🔇 Paper sounds: off') + '</button><button class="linklike" data-action="toggle-loadfx">' + (loadFxOn() ? '✨ Loading magic: on' : '✨ Loading magic: off') + '</button>'}
          <button class="linklike" data-action="sign-out">Sign out</button>
        </div>
      </details>`;
  }

  /* ---------- Owl Post (notifications) ---------- */
  let owlItems = [], owlTimer = null, owlMark = null, owlOff = false, owlPrev = null;
  const OWL_ICON = { join: '👋', house: '🎩', lesson: '📜', whisper: '🐍', notice: '📌', announce: '📣', badge: '🏅' };
  const ago = (iso) => {
    const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
    const d = Math.round(h / 24); return d + (d === 1 ? ' day ago' : ' days ago');
  };
  function setupOwl() {
    const box = $('#owl'); if (!box) return;
    clearInterval(owlTimer); owlOff = false; owlItems = []; owlMark = null; owlPrev = null;
    box.innerHTML = `<details class="owl"><summary aria-label="Owl Post" title="Owl Post"><span class="owl-bird" aria-hidden="true">🦉</span><span class="owl-badge" hidden></span></summary>
      <div class="owl-pop"><div class="owl-head"><strong>Owl Post</strong><small>Only news from pages you can see</small></div><div class="owl-list"></div></div></details>`;
    const det = box.querySelector('details');
    det.addEventListener('toggle', async () => {
      if (det.open) {
        owlMark = new Date(me.owl_seen_at || 0).getTime();
        const now = new Date().toISOString();
        me.owl_seen_at = now; drawOwl();
        try { await q(sb.from('profiles').update({ owl_seen_at: now }).eq('id', me.id)); } catch (e) { /* ignore */ }
      } else { owlMark = null; drawOwl(); }
    });
    box.addEventListener('click', (ev) => { if (ev.target.closest('a.owl-item')) det.open = false; });
    loadOwl();
    owlTimer = setInterval(loadOwl, 45000);
  }
  async function loadOwl() {
    if (!me) return;
    try {
      const rows = await q(sb.from('owl_post').select('*').order('created_at', { ascending: false }).limit(30));
      owlItems = rows.filter((x) => x.actor_id !== me.id && new Date(x.created_at).getTime() <= Date.now());
    } catch (e) { owlOff = true; owlItems = []; }
    drawOwl();
  }
  function drawOwl() {
    const box = $('#owl'); if (!box) return;
    box.hidden = owlOff;
    const seen = owlMark != null ? owlMark : new Date(me.owl_seen_at || 0).getTime();
    const isNew = (x) => new Date(x.created_at).getTime() > seen;
    const unread = owlItems.filter((x) => new Date(x.created_at).getTime() > new Date(me.owl_seen_at || 0).getTime()).length;
    const badge = box.querySelector('.owl-badge');
    if (badge) { badge.hidden = !unread; badge.textContent = unread > 9 ? '9+' : String(unread); }
    if (owlPrev !== null && unread > owlPrev) { Sound.ding(); const b = box.querySelector('.owl-bird'); if (b) { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); } }
    owlPrev = unread;
    const list = box.querySelector('.owl-list');
    if (list) list.innerHTML = owlItems.length ? owlItems.map((x) =>
      '<a class="owl-item' + (isNew(x) ? ' new' : '') + '" href="' + esc(x.link || '#/') + '"><span class="owl-ico" aria-hidden="true">' + (OWL_ICON[x.kind] || '🦉') + '</span><span class="owl-text">' + esc(x.message) + '<small>' + ago(x.created_at) + '</small></span></a>').join('')
      : '<p class="owl-empty">No owls have arrived yet.</p>';
  }

  function setNav(route) {
    document.body.classList.remove('nav-open'); { const nb = $('#navBtn'); if (nb) nb.setAttribute('aria-expanded', 'false'); }
    document.querySelectorAll('#nav a').forEach((a) => {
      const on = a.getAttribute('data-route') === route;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.nav-group').forEach((g) => {
      if (g.querySelector('a.active')) { g.classList.add('open'); const t = g.querySelector('.ng-toggle'); if (t) t.setAttribute('aria-expanded', 'true'); }
    });
  }

  /* =================================================================
     Views. Each returns { html, after? }
  ================================================================= */
  const SUBJECT_ICON = { 'Astronomy': '🔭', 'Care of Magical Creatures': '🦉', 'Charms': '✨', 'Defence Against the Dark Arts': '🛡️',
    'Divination': '🔮', 'Flying': '🧹', 'Beasts': '🐉', 'Muggle Studies': '☎️', 'Herbology': '🌿', 'History of Magic': '📜', 'Potions': '🧪', 'Transfiguration': '🪄' };

  const WIZ_QUOTES = ["The staircases are moving again. Hold the banister and trust them.", "Somewhere a first-year is lost, and a portrait is giving terrible directions.", "A good wand chooses you, and a good lesson plan chooses its own page.", "Tonight's forecast: pumpkin juice with a chance of detention.", "Every great spell begins with a steady wrist and a stubborn heart.", "The Great Hall ceiling is showing stars again. Take a moment to look up.", "If in doubt, ask the librarian. If still in doubt, ask nicely.", "Courage is a quiet thing. Sometimes it is simply turning up to class.", "The ghosts are gossiping on the third floor. Listen carefully.", "Kindness is the most underrated charm in the whole castle.", "A cauldron stirred with care brews more than a potion.", "The castle remembers everyone who ever called it home.", "Wit beyond measure is a fine thing, but so is a full set of notes.", "Mind the Whomping Willow, and bring a spare quill.", "The owls have been busy. Someone is about to get good news.", "Cunning is only a virtue when you use it kindly.", "Another evening, another candle floating where it shouldn't.", "Loyalty is the best spell nobody ever has to cast twice.", "The Forbidden Forest is calling, and the answer is still no.", "Make a wish on the first star over the Astronomy Tower.", "Remember: the best magic is usually the kind you share.", "Rumour has it a secret passage opened behind the tapestry.", "Patience, practice, and a little pixie dust. That is the whole curriculum.", "Somewhere in the dungeons, a potion is bubbling a very happy colour.", "Even the Sorting Hat has a good day and a bad day.", "A quiet corner, a warm tea and a stack of parchment. Perfect.", "The moving portraits approve of your effort today.", "Brave, clever, loyal or cunning, there is a seat for you at the table.", "No one ever finished the Hogwarts library. Pace yourself.", "The lake is calm, the squid is sleeping, the lessons are waiting."];
  let quoteTimer = null;

  async function viewCommon() {
    const [ls, lib, ms] = await Promise.all([
      can('lessons') ? q(sb.from('lessons').select('id,title,subject,year,created_at').order('created_at', { ascending: false })) : [],
      can('library') ? q(sb.from('library').select('id')) : [],
      can('members') ? q(sb.from('profiles').select('id')) : []
    ]);
    const hour = new Date().getHours();
    const hello = hour < 5 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const first = String(me.display_name || '').trim().split(/\s+/)[0] || '';
    const houseName = me.house && me.house !== 'Unsorted' ? me.house : '';

    const wx = todayWeather(), sd = specialDay();
    const notes = [
      (can('lessons') || can('library')) && { href: '#/faculty', ico: '🏛️', title: 'The Faculty Wing', text: 'Lesson plans, the Library and the school’s academic life.', count: (can('lessons') ? plural(ls.length, 'plan') : '') + (can('lessons') && can('library') ? ' · ' : '') + (can('library') ? plural(lib.length, 'page') : '') },
      can('members') && { href: '#/members', ico: '🎩', title: 'Members', text: 'See who plays here and which house they belong to.', count: plural(ms.length, 'member') },
      can('diaries') && { href: '#/diaries', ico: '📌', title: 'Diary Board', text: 'Every diary page, pinned side by side.', count: 'Read & heart' },
      can('spellbook') && { href: '#/grimoire', ico: '📖', title: 'The Grimoire', text: 'Every spell, incantation and charm, written up.', count: 'Open the Grimoire' },
      can('spellbook') && { href: '#/apothecary', ico: '🧪', title: 'The Apothecary', text: 'Potions, brews and how to get them right.', count: 'Enter the shop' },
      can('commonroom') && { href: '#/commonroom', ico: '🕯️', title: 'Common Room', text: 'The fire is lit. Your house is waiting.', count: 'House only' },
      can('relations') && { href: '#/relations', ico: '🕸️', title: 'Bonds', text: 'Friends, rivals and family, all drawn out.', count: 'The web' },
      can('map') && { href: '#/map', ico: '🗺️', title: "Marauder's Map", text: 'Solemnly swear, then see who is where.', count: 'Mischief' },
      { href: '#/character', ico: '🪪', title: 'My Character Dashboard', text: 'Your in-character dossier, diaries and archives.', count: 'Your dossier' },
      can('serpents') && { href: '#/serpents', ico: '🐍', title: "The Serpent's Hour", text: 'Speak softly. The society is waiting.', count: 'Members only', cls: 'sticky-serpent' }
    ].filter(Boolean).map((t, i) => `
      <a class="sticky sticky-${i % 3} ${t.cls || ''}" href="${t.href}"><span class="tape" aria-hidden="true"></span>
        <span class="sticky-ico">${t.ico}</span><h3>${t.title}</h3><p>${t.text}</p><span class="sticky-count">${t.count}</span></a>`).join('');

    const recent = ls.slice(0, 4).map((l) => `
      <a class="ribbon-row" href="#/lessons/${l.id}"><span class="rr-ico">${SUBJECT_ICON[l.subject] || '📖'}</span>
        <span class="rr-text"><b>${esc(l.title)}</b><small>${esc(l.subject)}</small></span><span class="rr-go">→</span></a>`).join('');

    return { html: `
      <section class="greeting">
        <div class="greet-text">
          <p class="eyebrow">✦ ${houseName ? esc(houseName) + ' · ' : ''}The Landing</p>
          <h1>${hello}, <span class="accent">${esc(first)}</span></h1>
          <p class="wiz-quote" id="wizQuote" aria-live="off"></p>
          <p class="weather-line">${wx.ico} ${wx.text}</p>
        </div>
        <div class="banner-hang" title="${esc(me.house)}">${houseBanner(me.house, 118)}<span class="banner-label">${esc(me.house)}</span></div>
      </section>
      ${sd ? '<div class="special-banner"><span class="sb-ico" aria-hidden="true">' + sd.ico + '</span><div><b>' + esc(sd.title) + '</b><p>' + esc(sd.text) + '</p></div></div>' : ''}
      ${notes ? '<div class="sticky-board">' + notes + '</div>' : '<p class="empty">The owner has not opened any pages for your login yet.</p>'}
      ${recent ? '<section class="recent"><h2>Newest lesson plans</h2><div class="ribbon-list">' + recent + '</div></section>' : ''}`,
      after() {
        applyWeather(wx.w);
        const el = $('#wizQuote'); if (!el) return;
        let last = nextQuote('');
        const show = () => { el.classList.remove('in'); setTimeout(() => { last = nextQuote(last); el.textContent = last; el.classList.add('in'); }, 250); };
        el.textContent = last; el.classList.add('in');
        clearInterval(quoteTimer);
        quoteTimer = setInterval(() => { if (!document.body.contains(el)) { clearInterval(quoteTimer); return; } show(); }, 9000);
      } };
  }

  /* =================================================================
     Character Dashboard: in-character dossier + separate editor
  ================================================================= */
  const CH_SECS = [['overview', 'Overview details', '📜'], ['magic', 'Magical identity', '🪄'], ['diaries', 'Personal diaries', '📌'], ['timeline', 'Character timeline', '⏳'],
    ['family', 'Family history', '🌳'], ['academic', 'Academic transcripts', '🎓'], ['exams', 'O.W.L.s & N.E.W.T.s', '🏅'], ['achievements', 'Achievements & qualifications', '🏆'],
    ['letters', 'Personal correspondence', '✉️'], ['research', 'Magical research', '🔬'], ['gallery', 'Character gallery', '🖼️'], ['bonds', 'Friendships, rivalries & romance', '🕸️']];
  const VIS_LABEL = { members: 'Visible to members', selected: 'Selected members', private: 'Private' };
  const OV_FIELDS = [['full_name', 'Full name'], ['nationality', 'Nationality'], ['grad_status', 'Academic year / graduation status'], ['occupation', 'Occupation'], ['titles', 'Positions and titles'],
    ['ancestry', 'Magical ancestry'], ['residence', 'Residence'], ['relationship_status', 'Relationship status'], ['significant_other', 'Significant other'], ['family_name', 'Family name']];
  const OV_LONG = [['personality', 'Personality and characteristics'], ['distinguishing', 'Distinguishing features'], ['likes', 'Likes'], ['dislikes', 'Dislikes']];
  const MG_FIELDS = [['wand_wood', 'Wand wood'], ['wand_core', 'Wand core'], ['wand_length', 'Wand length'], ['wand_flex', 'Wand flexibility'], ['patronus', 'Patronus'], ['boggart', 'Boggart'],
    ['fav_spell', 'Favourite spell'], ['fav_potion', 'Favourite potion']];
  const MG_LONG = [['abilities', 'Magical abilities'], ['specialisations', 'Magical specialisations'], ['strengths', 'Academic strengths'], ['weaknesses', 'Academic weaknesses']];
  const ARCH = {
    timeline: { add: 'Add an event', fields: [{ k: 'when_text', l: 'When (e.g. 3 Sep 1890)', t: 'text' }, { k: 'title', l: 'What happened', t: 'text', req: true }, { k: 'body', l: 'Details', t: 'textarea', rows: 4 }] },
    family: { add: 'Add a family member', fields: [{ k: 'title', l: 'Name', t: 'text', req: true }, { k: 'm_relation', l: 'Relation (mother, uncle…)', t: 'text' }, { k: 'when_text', l: 'Years / dates', t: 'text' }, { k: 'body', l: 'About them', t: 'textarea', rows: 4 }, { k: 'images', l: 'Portrait', t: 'images', bucket: 'profile-images', max: 1 }] },
    academic: { add: 'Add a subject', fields: [{ k: 'title', l: 'Subject', t: 'text', req: true }, { k: 'when_text', l: 'Year', t: 'text' }, { k: 'm_professor', l: 'Professor', t: 'text' }, { k: 'm_grade', l: 'Grade', t: 'text' }, { k: 'body', l: 'Teacher’s notes', t: 'textarea', rows: 3 }] },
    exams: { add: 'Add a result', fields: [{ k: 'm_exam', l: 'Exam', t: 'select', o: ['O.W.L.', 'N.E.W.T.', 'Other'] }, { k: 'title', l: 'Subject', t: 'text', req: true }, { k: 'm_grade', l: 'Grade', t: 'text' }, { k: 'when_text', l: 'Year', t: 'text' }, { k: 'body', l: 'Notes', t: 'textarea', rows: 3 }] },
    achievements: { add: 'Add an achievement', fields: [{ k: 'title', l: 'Achievement', t: 'text', req: true }, { k: 'when_text', l: 'When', t: 'text' }, { k: 'body', l: 'Details', t: 'textarea', rows: 4 }, { k: 'images', l: 'Picture', t: 'images', bucket: 'profile-images', max: 1 }] },
    letters: { add: 'Add a letter', fields: [{ k: 'title', l: 'Subject', t: 'text', req: true }, { k: 'm_direction', l: 'Sent or received', t: 'select', o: ['Received', 'Sent'] }, { k: 'm_with', l: 'From / to', t: 'text' }, { k: 'when_text', l: 'Date', t: 'text' }, { k: 'body', l: 'The letter', t: 'textarea', rows: 9, req: true }] },
    research: { add: 'Add research', fields: [{ k: 'title', l: 'Topic', t: 'text', req: true }, { k: 'm_status', l: 'Status', t: 'select', o: ['Idea', 'In progress', 'Complete'] }, { k: 'when_text', l: 'Date', t: 'text' }, { k: 'body', l: 'Notes', t: 'textarea', rows: 8 }] },
    gallery: { add: 'Add photographs', fields: [{ k: 'title', l: 'Caption', t: 'text' }, { k: 'images', l: 'Pictures (up to 12)', t: 'images', bucket: 'profile-images', max: 12 }, { k: 'body', l: 'About these', t: 'textarea', rows: 3 }] }
  };
  const chVis = (c, sec) => (c.vis && c.vis[sec]) || 'members';
  const chMine = (c) => c.owner_id === me.id || me.is_owner;
  const chSees = (c, sec) => chMine(c) || chVis(c, sec) === 'members' || (chVis(c, sec) === 'selected' && (c.vis_allow || []).indexOf(me.id) >= 0);
  const chHouse = (c) => HOUSE_STYLE[c.house] || HOUSE_STYLE.Unsorted;
  const chOpts = (list, val) => list.map((o) => '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>').join('');
  const metaOf = (recs, sec) => { const r = recs.find((x) => x.section === sec); return r ? (r.meta || {}) : {}; };
  const kv = (rows) => { const r = rows.filter((x) => x[1]); return r.length ? '<dl class="ds-facts">' + r.map((x) => '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>').join('') + '</dl>' : ''; };
  const longs = (rows) => rows.filter((x) => x[1]).map((x) => '<div class="ds-long"><h4>' + esc(x[0]) + '</h4><div class="body">' + md(x[1]) + '</div></div>').join('');
  let chOpen = ['identity'], keepY = 0;

  async function viewCharacter(parts) {
    const id = parts[1];
    if (!id) return viewMyCharacters();
    if (parts[2] === 'edit') return viewCharEditor(id);
    return viewDossier(id);
  }

  async function viewMyCharacters() {
    const mine = await q(sb.from('characters').select('*').eq('owner_id', me.id).order('created_at'));
    if (mine.length === 1 && !/[?&]all=1/.test(location.hash)) return viewDossier(mine[0].id); // Amara's dossier is the page
    const cards = mine.map((c) => { const hs = chHouse(c); return `
      <article class="ds-mini" style="--ha:${hs.a};--hb:${hs.b}">
        <div class="ds-mini-pic">${c.image_url ? '<img src="' + esc(c.image_url) + '" alt="" loading="lazy">' : '<span>' + esc((c.name || '?').charAt(0).toUpperCase()) + '</span>'}</div>
        <div class="ds-mini-main"><h2>${esc(c.name)}</h2><p class="meta">${esc(c.play_role)}${c.year ? ' · ' + esc(c.year) : ''}</p>${housePill(c.house)}
          ${c.status_msg ? '<p class="mp-status">💭 ' + esc(c.status_msg) + '</p>' : ''}
          <div class="editbar"><a class="btn small" href="#/character/${c.id}">Open dossier</a><a class="btn small ghost" href="#/character/${c.id}/edit">Edit</a></div></div></article>`; }).join('');
    return { html: `
      <section class="hub hub-char"><div class="hub-art" aria-hidden="true"><span>🪪</span><span>🪶</span><span>📜</span><span>🔮</span></div>
        <p class="eyebrow">✦ In character · 1890</p><h1>Characters</h1>
        <p class="hub-sub">Dossiers, diaries and archives. Your account and picture are in <a href="#/settings">Settings</a>.</p></section>
      <div class="ds-hubrow">${cards || '<p class="empty">No dossier yet. Start Amara’s to begin.</p>'}</div>
      <p class="ds-newrow"><button class="btn${mine.length ? ' ghost' : ''}" data-action="new-char">${mine.length ? '＋ Add another character' : '＋ Start Amara’s dossier'}</button></p>` };
  }

  async function viewDossier(id) {
    let c;
    try { c = await q(sb.from('characters').select('*, owner:profiles!owner_id(id,display_name,avatar_url)').eq('id', id).single()); } catch (e) { return { html: '<div class="paper narrow"><h1>Dossier not found</h1><p>That character may have wandered off, or is not shared with you. <a href="#/members">Back to Members</a>.</p></div>' }; }
    const [recs, ownerChars, diaries, bonds, prof, spellsKnown] = await Promise.all([
      q(sb.from('char_records').select('*').eq('character_id', c.id).order('created_at')).catch(() => []),
      q(sb.from('characters').select('id').eq('owner_id', c.owner_id).order('created_at')).catch(() => []),
      q(sb.from('diary_entries').select('*').eq('owner_id', c.owner_id).order('created_at', { ascending: false })).catch(() => []),
      q(sb.from('relationships').select('*').or('a.eq.' + c.id + ',b.eq.' + c.id)).catch(() => []),
      q(sb.from('profiles').select('*').eq('id', c.owner_id).single()).catch(() => null),
      q(sb.from('spell_mastery').select('level,spell:spells(id,name)').eq('character_id', c.id)).catch(() => [])
    ]);
    const firstOfOwner = ownerChars.length && ownerChars[0].id === c.id;
    const myDiaries = diaries.filter((d) => d.character_id === c.id || (d.character_id == null && firstOfOwner));
    const others = {}; const ids = [];
    bonds.forEach((b) => { const o = b.a === c.id ? b.b : b.a; if (ids.indexOf(o) < 0) ids.push(o); });
    if (ids.length) { try { (await q(sb.from('characters').select('id,name,house,image_url').in('id', ids))).forEach((x) => { others[x.id] = x; }); } catch (e) { /* ignore */ } }
    const hs = chHouse(c), mine = chMine(c);
    const theme = c.theme && PAGE_THEMES[c.theme] ? c.theme : 'house';
    const ov = metaOf(recs, 'overview'), mg0 = metaOf(recs, 'magic');
    const fb = (firstOfOwner && prof) ? prof : {};
    const mg = Object.assign({}, { wand_wood: fb.wand_wood, wand_core: fb.wand_core, wand_length: fb.wand_length, patronus: c.patronus || fb.patronus, fav_spell: fb.fav_spell, fav_potion: fb.fav_potion }, Object.keys(mg0).reduce((o, k) => { if (mg0[k]) o[k] = mg0[k]; return o; }, {}));
    const R = (sec) => recs.filter((x) => x.section === sec);
    const lock = (key, title, icon) => '<section class="ds-sec locked" id="s-' + key + '"><h2>' + icon + ' ' + title + '</h2><p class="muted">🔒 This section is kept private.</p></section>';
    const sections = [];
    const add = (key, inner) => {
      const def = CH_SECS.find((x) => x[0] === key), title = def[1], icon = def[2];
      if (!chSees(c, key)) { if (chVis(c, key) !== 'members') sections.push({ key, title, html: lock(key, title, icon) }); return; }
      const tag = mine && chVis(c, key) !== 'members' ? ' <span class="vis-tag">🔒 ' + VIS_LABEL[chVis(c, key)] + '</span>' : '';
      if (!inner) { if (mine) sections.push({ key, title, html: '<section class="ds-sec empty-sec" id="s-' + key + '"><h2>' + icon + ' ' + title + tag + '</h2><p class="muted">Nothing here yet. <a href="#/character/' + c.id + '/edit">Add some</a>.</p></section>' }); return; }
      sections.push({ key, title, html: '<section class="ds-sec" id="s-' + key + '"><h2>' + icon + ' ' + title + tag + '</h2>' + inner + '</section>' });
    };
    add('overview', kv(OV_FIELDS.map((f) => [f[1], ov[f[0]]])) + longs(OV_LONG.map((f) => [f[1], ov[f[0]]])));
    add('magic', kv([['Wand wood', mg.wand_wood], ['Wand core', mg.wand_core], ['Wand length', mg.wand_length], ['Flexibility', mg.wand_flex], ['Patronus', mg.patronus], ['Boggart', mg.boggart], ['Favourite spell', mg.fav_spell], ['Favourite potion', mg.fav_potion]]) +
      longs(MG_LONG.map((f) => [f[1], mg[f[0]]])) +
      (spellsKnown.length ? '<div class="ds-long"><h4>Spell mastery</h4><div class="g-know">' + spellsKnown.filter((k) => k.spell).sort((a, b) => MASTERY.indexOf(b.level) - MASTERY.indexOf(a.level)).map((k) => '<a class="pill mastery" href="#/grimoire/' + k.spell.id + '">' + MASTERY_ICON[k.level] + ' ' + esc(k.spell.name) + ' · ' + esc(k.level) + '</a>').join('') + '</div></div>' : ''));
    const pinned = myDiaries.find((d) => d.id === c.pinned_diary);
    const ordered = pinned ? [pinned].concat(myDiaries.filter((d) => d !== pinned)) : myDiaries;
    add('diaries', (ordered.length ? '<div class="corkboard">' + ordered.slice(0, 9).map((d) => (d === pinned ? pinCard(d).replace('class="pin-card"', 'class="pin-card is-pinned"') : pinCard(d))).join('') + '</div>' : '') +
      (mine ? '<p><button class="btn small" data-action="add-diary" data-char="' + c.id + '">＋ Write a diary entry</button></p>' : ''));
    add('timeline', R('timeline').length ? '<ol class="ds-timeline">' + R('timeline').map((r) => '<li><span class="tl-when">' + esc(r.when_text || '·') + '</span><div><b>' + esc(r.title) + '</b>' + (r.body ? '<div class="body">' + md(r.body) + '</div>' : '') + '</div></li>').join('') + '</ol>' : '');
    add('family', R('family').length ? '<div class="ds-people">' + R('family').map((r) => '<article class="xcard"><div class="fam-pic">' + ((r.images || [])[0] ? '<img src="' + esc(r.images[0]) + '" alt="" loading="lazy">' : '<span>' + esc((r.title || '?').charAt(0)) + '</span>') + '</div><h3>' + esc(r.title) + '</h3><p class="meta">' + esc((r.meta || {}).relation || '') + (r.when_text ? ' · ' + esc(r.when_text) : '') + '</p>' + (r.body ? '<div class="body">' + md(r.body) + '</div>' : '') + '</article>').join('') + '</div>' : '');
    add('academic', R('academic').length ? '<table class="ds-table"><thead><tr><th>Subject</th><th>Year</th><th>Professor</th><th>Grade</th></tr></thead><tbody>' + R('academic').map((r) => '<tr><td>' + esc(r.title) + (r.body ? '<small>' + esc(r.body) + '</small>' : '') + '</td><td>' + esc(r.when_text) + '</td><td>' + esc((r.meta || {}).professor || '') + '</td><td><b>' + esc((r.meta || {}).grade || '') + '</b></td></tr>').join('') + '</tbody></table>' : '');
    add('exams', R('exams').length ? '<table class="ds-table"><thead><tr><th>Exam</th><th>Subject</th><th>Year</th><th>Grade</th></tr></thead><tbody>' + R('exams').map((r) => '<tr><td>' + esc((r.meta || {}).exam || '') + '</td><td>' + esc(r.title) + (r.body ? '<small>' + esc(r.body) + '</small>' : '') + '</td><td>' + esc(r.when_text) + '</td><td><b>' + esc((r.meta || {}).grade || '') + '</b></td></tr>').join('') + '</tbody></table>' : '');
    add('achievements', R('achievements').length ? '<div class="seals">' + R('achievements').map((r) => '<article class="ach' + ((c.featured_ach || []).indexOf(r.id) >= 0 ? ' featured' : '') + '">' + ((r.images || [])[0] ? '<img src="' + esc(r.images[0]) + '" alt="" loading="lazy">' : '<i>🏆</i>') + '<div><b>' + esc(r.title) + '</b><small>' + esc(r.when_text) + '</small>' + (r.body ? '<div class="body">' + md(r.body) + '</div>' : '') + '</div></article>').join('') + '</div>' : '');
    add('letters', R('letters').length ? R('letters').map((r) => '<details class="ds-letter"><summary><span>' + ((r.meta || {}).direction === 'Sent' ? '📤' : '📥') + ' <b>' + esc(r.title) + '</b></span><small>' + esc((r.meta || {}).with || '') + (r.when_text ? ' · ' + esc(r.when_text) : '') + '</small></summary><div class="body letter-body">' + md(r.body) + '</div></details>').join('') : '');
    add('research', R('research').length ? R('research').map((r) => '<details class="ds-letter"><summary><span>🔬 <b>' + esc(r.title) + '</b></span><small>' + esc((r.meta || {}).status || '') + (r.when_text ? ' · ' + esc(r.when_text) : '') + '</small></summary><div class="body letter-body">' + md(r.body) + '</div></details>').join('') : '');
    add('gallery', R('gallery').some((r) => (r.images || []).length) ? '<div class="polaroids">' + R('gallery').map((r) => (r.images || []).map((u, k) => '<a class="polaroid" style="--r:' + ((((k * 5 + r.id) % 5) - 2) * 1.4) + 'deg" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="' + esc(r.title) + '" loading="lazy">' + (r.title ? '<span>' + esc(r.title) + '</span>' : '') + '</a>').join('')).join('') + '</div>' : '');
    add('bonds', bonds.length ? '<ul class="plain ds-bonds">' + bonds.map((b) => { const o = others[b.a === c.id ? b.b : b.a]; return o ? '<li><a href="#/character/' + o.id + '"><b>' + esc(o.name) + '</b></a> <span class="kpill">' + esc(b.kind) + '</span>' + (b.note ? '<span class="muted"> ' + esc(b.note) + '</span>' : '') + '</li>' : ''; }).join('') + '</ul>' + (can('relations') ? '<p><a class="small" href="#/relations">See the full web of bonds →</a></p>' : '') : '');
    const jump = sections.map((s) => '<a href="#" data-jump="s-' + s.key + '">' + esc(s.title) + '</a>').join('');
    const featured = (c.featured || []).slice(0, 6).map((u, k) => '<a class="polaroid sm" style="--r:' + (((k % 5) - 2) * 1.6) + 'deg" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('');
    const featAch = chSees(c, 'achievements') ? R('achievements').filter((r) => (c.featured_ach || []).indexOf(r.id) >= 0).map((r) => '<span class="seal-badge sm" title="' + esc(r.title) + '"><i>🏆</i><b>' + esc(r.title) + '</b></span>').join('') : '';
    const glance = [c.age && 'Age ' + c.age, c.birthday && 'Born ' + c.birthday, c.blood_status && c.blood_status !== 'Unknown' && c.blood_status, c.year].filter(Boolean).map(esc).join(' · ');
    const fullName = chSees(c, 'overview') && ov.full_name ? ov.full_name : '';
    return { html: `
      <div class="dossier pt pt-${theme === 'house' ? 'parchment' : theme} th-${theme}" style="--ha:${hs.a};--hb:${hs.b}">
        <p class="crumbs">${can('members') ? '<a href="#/members">Members</a> › ' : ''}${c.owner_id === me.id ? '<a href="#/character">My Character Dashboard</a> › ' : ''}${esc(c.name)}</p>
        <header class="ds-hero"${c.banner_url ? ' style="--banner:url(&quot;' + esc(c.banner_url) + '&quot;)"' : ''}><div class="ds-hero-in">
          <div class="ds-portrait">${c.image_url ? '<img src="' + esc(c.image_url) + '" alt="" loading="lazy">' : '<span>' + esc((c.name || '?').charAt(0).toUpperCase()) + '</span>'}</div>
          <div class="ds-title"><p class="eyebrow">Wizarding dossier · 1890</p><h1>${esc(c.name)}</h1>
            <p class="ds-sub">${fullName ? esc(fullName) + ' · ' : ''}${esc(c.play_role)} ${housePill(c.house)}</p>
            ${glance ? '<p class="ds-glance">' + glance + '</p>' : ''}
            ${c.status_msg ? '<p class="mp-status">💭 ' + esc(c.status_msg) + '</p>' : ''}
            ${c.quote ? '<blockquote class="ds-quote">“' + esc(c.quote) + '”</blockquote>' : ''}
            <p class="ds-by muted">Played by ${esc(c.owner ? c.owner.display_name : 'someone')}</p>
            ${mine ? '<p><a class="btn small" href="#/character/' + c.id + '/edit">✎ Edit dossier</a></p>' : ''}</div>
          <div class="ds-crest">${c.crest_url ? '<img src="' + esc(c.crest_url) + '" alt="Family crest">' : houseBanner(c.house, 96)}</div></div></header>
        ${(featured || featAch) ? '<div class="ds-featured">' + featured + (featAch ? '<div class="seals">' + featAch + '</div>' : '') + '</div>' : ''}
        ${jump ? '<nav class="ds-jump" aria-label="Sections">' + jump + '</nav>' : ''}
        ${(c.notes || c.appearance) ? '<section class="ds-sec" id="s-story"><h2>📖 Biography</h2>' + (c.notes ? '<div class="body">' + md(c.notes) + '</div>' : '') + (c.appearance ? '<div class="ds-long"><h4>Physical appearance</h4><div class="body">' + md(c.appearance) + '</div></div>' : '') + '</section>' : ''}
        ${sections.map((s) => s.html).join('')}
      </div>`,
      ctx: { diary: diaries },
      after() { const j = $('.ds-jump'); if (j) j.addEventListener('click', (ev) => { const a = ev.target.closest('[data-jump]'); if (!a) return; ev.preventDefault(); const t = document.getElementById(a.getAttribute('data-jump')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); } };
  }

  async function viewCharEditor(id) {
    let c;
    try { c = await q(sb.from('characters').select('*').eq('id', id).single()); } catch (e) { return { html: '<div class="paper narrow"><h1>Character not found</h1><p><a href="#/character">Back to your dashboard</a></p></div>' }; }
    if (!chMine(c)) return { html: '<div class="paper narrow"><h1>Not yours to edit</h1><p><a href="#/character/' + c.id + '">View the dossier</a></p></div>' };
    const [recs, myDiaries, people] = await Promise.all([
      q(sb.from('char_records').select('*').eq('character_id', c.id).order('created_at')).catch(() => []),
      q(sb.from('diary_entries').select('id,title,created_at').eq('owner_id', c.owner_id).order('created_at', { ascending: false })).catch(() => []),
      q(sb.from('profiles').select('id,display_name').order('display_name')).catch(() => [])
    ]);
    const ov = metaOf(recs, 'overview'), mg = metaOf(recs, 'magic');
    const open = (k) => (chOpen.indexOf(k) >= 0 ? ' open' : '');
    const inp = (name, label, val, long, ph) => '<label class="field"><span>' + esc(label) + '</span>' + (long ? '<textarea name="' + name + '" rows="3">' + esc(val || '') + '</textarea>' : '<input name="' + name + '" maxlength="120" value="' + esc(val || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>') + '</label>';
    const archBlock = (key) => {
      const def = CH_SECS.find((x) => x[0] === key), list = recs.filter((r) => r.section === key);
      return `<details class="fold" data-k="${key}"${open(key)}><summary>${def[2]} ${def[1]} <small class="muted">(${list.length})</small></summary><div class="fold-body">
        ${list.length ? '<ul class="plain ed-list">' + list.map((r) => '<li><span><b>' + esc(r.title || '(untitled)') + '</b>' + (r.when_text ? ' <small class="muted">' + esc(r.when_text) + '</small>' : '') + '</span><span class="ed-btns">' +
          (key === 'achievements' ? '<button type="button" class="btn tiny ghost" data-ed="feature" data-id="' + r.id + '">' + ((c.featured_ach || []).indexOf(r.id) >= 0 ? '★ Featured' : '☆ Feature') + '</button>' : '') +
          '<button type="button" class="btn tiny" data-ed="edit-rec" data-id="' + r.id + '" data-sec="' + key + '">Edit</button><button type="button" class="btn tiny danger" data-ed="del-rec" data-id="' + r.id + '">Delete</button></span></li>').join('') + '</ul>' : '<p class="muted">Nothing yet.</p>'}
        <button type="button" class="btn small" data-ed="add-rec" data-sec="${key}">＋ ${ARCH[key].add}</button></div></details>`;
    };
    const diaryOpts = '<option value="">(none)</option>' + myDiaries.map((d) => '<option value="' + d.id + '"' + (d.id === c.pinned_diary ? ' selected' : '') + '>' + esc(d.title || 'Untitled page') + ' · ' + diaryDate(d.created_at) + '</option>').join('');
    return { html: `
      <p class="crumbs"><a href="#/character">My Character Dashboard</a> › ${esc(c.name)} › Edit</p>
      <header class="page-head row"><div><h1>Editing ${esc(c.name)}</h1><p class="muted">This is the workshop. The finished dossier is what other members see.</p></div>
        <a class="btn" href="#/character/${c.id}">👁 View the dossier</a></header>
      <div class="ed-grid" id="chEd">
        <details class="fold" data-k="identity"${open('identity')}><summary>🪪 Identity</summary><form class="fold-body" data-f="identity">
          <div class="form-row"><div class="ed-pic">${c.image_url ? '<img src="' + esc(c.image_url) + '" alt="">' : '<span>' + esc((c.name || '?').charAt(0)) + '</span>'}</div><button type="button" class="btn small ghost" data-ed="portrait">Change portrait</button></div>
          <div class="form-row">${inp('name', 'Character name', c.name)}<label class="field"><span>Role</span><select name="play_role">${chOpts(CHAR_ROLES, c.play_role)}</select></label></div>
          <div class="form-row"><label class="field"><span>House</span><select name="house">${chOpts(HOUSES, c.house)}</select></label>${inp('year', 'Year (if a student)', c.year)}</div>
          <div class="form-row">${inp('age', 'Age', c.age)}${inp('birthday', 'Date of birth', c.birthday, false, '3 March 1873')}<label class="field"><span>Blood status</span><select name="blood_status">${chOpts(BLOOD, c.blood_status || 'Unknown')}</select></label></div>
          ${inp('appearance', 'Physical appearance', c.appearance, true)}${inp('notes', 'Character biography', c.notes, true)}
          <button class="btn" type="submit">Save identity</button></form></details>
        <details class="fold" data-k="overview"${open('overview')}><summary>📜 Overview details</summary><form class="fold-body" data-f="overview">
          <div class="form-row">${OV_FIELDS.map((f) => inp('m_' + f[0], f[1], ov[f[0]])).join('')}</div>${OV_LONG.map((f) => inp('m_' + f[0], f[1], ov[f[0]], true)).join('')}
          <button class="btn" type="submit">Save overview</button></form></details>
        <details class="fold" data-k="magic"${open('magic')}><summary>🪄 Magical identity</summary><form class="fold-body" data-f="magic">
          <p class="muted small">Fill in what you know; anything left blank is simply not shown.</p>
          <div class="form-row">${MG_FIELDS.map((f) => inp('m_' + f[0], f[1], mg[f[0]])).join('')}</div>${MG_LONG.map((f) => inp('m_' + f[0], f[1], mg[f[0]], true)).join('')}
          <button class="btn" type="submit">Save magical identity</button></form></details>
        ${['timeline', 'family', 'academic', 'exams', 'achievements', 'letters', 'research', 'gallery'].map(archBlock).join('')}
        <details class="fold" data-k="custom"${open('custom')}><summary>🎨 Customise the dossier</summary><form class="fold-body" data-f="custom">
          <div class="form-row">${inp('quote', 'Favourite quote', c.quote)}${inp('status_msg', 'Status message', c.status_msg)}</div>
          <div class="form-row"><label class="field"><span>Page theme</span><select name="theme"><option value="house">House colours</option>${Object.keys(PAGE_THEMES).map((k) => '<option value="' + k + '"' + (c.theme === k ? ' selected' : '') + '>' + PAGE_THEMES[k] + '</option>').join('')}</select></label>
            <label class="field"><span>Pinned diary entry</span><select name="pinned_diary">${diaryOpts}</select></label></div>
          <p class="ed-imgs"><button type="button" class="btn small ghost" data-ed="banner">Profile banner${c.banner_url ? ' ✓' : ''}</button> <button type="button" class="btn small ghost" data-ed="crest">Family crest${c.crest_url ? ' ✓' : ''}</button> <button type="button" class="btn small ghost" data-ed="featured">Featured photographs (${(c.featured || []).length})</button>
            ${c.banner_url ? '<button type="button" class="btn tiny danger" data-ed="clear-banner">Remove banner</button>' : ''}${c.crest_url ? '<button type="button" class="btn tiny danger" data-ed="clear-crest">Remove crest</button>' : ''}</p>
          <button class="btn" type="submit">Save customisation</button></form></details>
        <details class="fold" data-k="privacy"${open('privacy')}><summary>🔒 Who can see what</summary><form class="fold-body" data-f="privacy">
          <p class="muted small">Your name, portrait, house and biography are always shown to members. Everything below can be limited. This is enforced by the database, not just hidden on screen.</p>
          <div class="ed-vis">${CH_SECS.map((s) => '<label class="field"><span>' + s[2] + ' ' + s[1] + '</span><select name="v_' + s[0] + '"><option value="members"' + (chVis(c, s[0]) === 'members' ? ' selected' : '') + '>Visible to members</option><option value="selected"' + (chVis(c, s[0]) === 'selected' ? ' selected' : '') + '>Selected members only</option><option value="private"' + (chVis(c, s[0]) === 'private' ? ' selected' : '') + '>Private (just me)</option></select></label>').join('')}</div>
          <fieldset class="ed-allow"><legend>Selected members (used by “Selected members only”)</legend>${people.filter((p) => p.id !== c.owner_id).map((p) => '<label class="check"><input type="checkbox" name="allow" value="' + p.id + '"' + ((c.vis_allow || []).indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(p.display_name) + '</label>').join('') || '<span class="muted">No other members yet.</span>'}</fieldset>
          <button class="btn" type="submit">Save privacy</button></form></details>
        <p class="ed-danger"><button type="button" class="btn small danger" data-ed="delete-char">Delete this character</button></p>
      </div>`,
      after() {
        const root = $('#chEd'); if (!root) return;
        const reload = () => { keepY = window.scrollY; route(); };
        const upsertMeta = async (sec, meta) => {
          const ex = recs.find((r) => r.section === sec);
          if (ex) await q(sb.from('char_records').update({ meta, updated_at: new Date().toISOString() }).eq('id', ex.id));
          else await q(sb.from('char_records').insert({ character_id: c.id, section: sec, meta }));
        };
        const metaFrom = (fd, fields) => { const m = {}; fields.forEach((f) => { m[f[0]] = String(fd.get('m_' + f[0]) || '').trim(); }); return m; };
        root.addEventListener('toggle', (ev) => { const d = ev.target; if (!d.getAttribute || !d.getAttribute('data-k')) return; const k = d.getAttribute('data-k'); chOpen = chOpen.filter((x) => x !== k); if (d.open) chOpen.push(k); }, true);
        root.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const form = ev.target, fd = new FormData(form), f = form.getAttribute('data-f');
          try {
            if (f === 'identity') {
              await q(sb.from('characters').update({ name: String(fd.get('name')).trim() || c.name, play_role: fd.get('play_role'), house: fd.get('house'), year: String(fd.get('year') || '').trim(), age: String(fd.get('age') || '').trim(), birthday: String(fd.get('birthday') || '').trim(), blood_status: fd.get('blood_status'), appearance: fd.get('appearance') || '', notes: fd.get('notes') || '' }).eq('id', c.id));
            } else if (f === 'overview') await upsertMeta('overview', metaFrom(fd, OV_FIELDS.concat(OV_LONG)));
            else if (f === 'magic') await upsertMeta('magic', metaFrom(fd, MG_FIELDS.concat(MG_LONG)));
            else if (f === 'custom') {
              const th = String(fd.get('theme') || 'house'), pd = fd.get('pinned_diary');
              await q(sb.from('characters').update({ quote: String(fd.get('quote') || '').trim(), status_msg: String(fd.get('status_msg') || '').trim(), theme: th === 'house' || PAGE_THEMES[th] ? th : 'house', pinned_diary: pd ? Number(pd) : null }).eq('id', c.id));
            } else if (f === 'privacy') {
              const vis = {}; CH_SECS.forEach((s) => { const v = fd.get('v_' + s[0]); if (v && v !== 'members') vis[s[0]] = v; });
              await q(sb.from('characters').update({ vis, vis_allow: fd.getAll('allow') }).eq('id', c.id));
            }
            toast('Saved ✓'); reload();
          } catch (err) { toast(errMsg(err)); }
        });
        const imgDialog = (title, current, max, bucket, onDone) => openEditor({ title, fields: [{ k: 'images', l: 'Picture' + (max > 1 ? 's' : ''), t: 'images', bucket, max }], values: { images: current }, onSave: async (v) => { await onDone(v.images || []); toast('Saved ✓'); reload(); } });
        root.addEventListener('click', async (ev) => {
          const b = ev.target.closest('[data-ed]'); if (!b) return;
          const act = b.getAttribute('data-ed'), rid = Number(b.getAttribute('data-id')), sec = b.getAttribute('data-sec');
          try {
            if (act === 'portrait') imgDialog('Character portrait', c.image_url ? [c.image_url] : [], 1, 'profile-images', (u) => q(sb.from('characters').update({ image_url: u[0] || '' }).eq('id', c.id)));
            else if (act === 'banner') imgDialog('Profile banner (wide picture)', c.banner_url ? [c.banner_url] : [], 1, 'profile-images', (u) => q(sb.from('characters').update({ banner_url: u[0] || '' }).eq('id', c.id)));
            else if (act === 'crest') imgDialog('Family crest', c.crest_url ? [c.crest_url] : [], 1, 'profile-images', (u) => q(sb.from('characters').update({ crest_url: u[0] || '' }).eq('id', c.id)));
            else if (act === 'featured') imgDialog('Featured photographs (up to 6)', c.featured || [], 6, 'profile-images', (u) => q(sb.from('characters').update({ featured: u }).eq('id', c.id)));
            else if (act === 'clear-banner') { await q(sb.from('characters').update({ banner_url: '' }).eq('id', c.id)); reload(); }
            else if (act === 'clear-crest') { await q(sb.from('characters').update({ crest_url: '' }).eq('id', c.id)); reload(); }
            else if (act === 'feature') {
              const cur = c.featured_ach || [], next = cur.indexOf(rid) >= 0 ? cur.filter((x) => x !== rid) : cur.concat([rid]).slice(-4);
              await q(sb.from('characters').update({ featured_ach: next }).eq('id', c.id)); reload();
            } else if (act === 'add-rec' || act === 'edit-rec') {
              const cfg = ARCH[sec], ex = act === 'edit-rec' ? recs.find((r) => r.id === rid) : null;
              const vals = ex ? Object.assign({ title: ex.title, body: ex.body, when_text: ex.when_text, images: ex.images || [] }, Object.keys(ex.meta || {}).reduce((o, k) => { o['m_' + k] = ex.meta[k]; return o; }, {})) : { images: [] };
              openEditor({ title: ex ? 'Edit' : cfg.add, fields: cfg.fields, values: vals, onSave: async (v) => {
                const hasImg = cfg.fields.some((x) => x.k === 'images'), meta = {};
                cfg.fields.forEach((x) => { if (x.k.indexOf('m_') === 0) meta[x.k.slice(2)] = String(v[x.k] || '').trim(); });
                const row = { title: String(v.title || '').trim(), body: v.body || '', when_text: String(v.when_text || '').trim(), images: hasImg ? (v.images || []) : (ex ? ex.images || [] : []), meta, updated_at: new Date().toISOString() };
                if (ex) await q(sb.from('char_records').update(row).eq('id', ex.id)); else await q(sb.from('char_records').insert(Object.assign({ character_id: c.id, section: sec }, row)));
                toast('Saved ✓'); reload();
              } });
            } else if (act === 'del-rec') {
              if (confirm('Delete this entry?')) { await q(sb.from('char_records').delete().eq('id', rid)); reload(); }
            } else if (act === 'delete-char') {
              if (confirm('Delete ' + c.name + ' and everything in their dossier? This cannot be undone.')) { await q(sb.from('characters').delete().eq('id', c.id)); toast('Character deleted'); location.hash = '#/character'; }
            }
          } catch (err) { toast(errMsg(err)); }
        });
      } };
  }

  /* ---------- The Faculty Wing (section landing page) ---------- */
  async function viewFaculty() {
    const [ls, lib] = await Promise.all([
      can('lessons') ? q(sb.from('lessons').select('id,title,subject,year,created_at').order('created_at', { ascending: false })) : [],
      can('library') ? q(sb.from('library').select('id')) : []
    ]);
    const cards = [
      can('lessons') && { href: '#/lessons', ico: '🎓', t: 'Lessons', d: 'Lesson plans for every subject. Star your favourites.', n: plural(ls.length, 'plan') },
      can('library') && { href: '#/library', ico: '📚', t: 'The Library', d: 'Rules, history, research and reference, shelved by category.', n: plural(lib.length, 'page') }
    ].filter(Boolean);
    return { html: `
      <section class="hub hub-faculty"><div class="hub-art" aria-hidden="true"><span>📚</span><span>🪶</span><span>🕯️</span><span>📜</span></div>
        <p class="eyebrow">✦ Hogwarts · 1890</p><h1>The Faculty Wing</h1>
        <p class="hub-sub">Where the professors plan their lessons and the whole school keeps its knowledge.</p></section>
      <div class="hub-cards">${cards.map((c) => '<a class="hub-card" href="' + c.href + '"><span class="hub-ico">' + c.ico + '</span><h2>' + c.t + '</h2><p>' + c.d + '</p><span class="sticky-count">' + c.n + '</span></a>').join('')}</div>
      ${ls.length ? '<section class="recent"><h2>Newest lesson plans</h2><div class="ribbon-list">' + ls.slice(0, 4).map((l) => '<a class="ribbon-row" href="#/lessons/' + l.id + '"><span class="rr-ico">' + (SUBJECT_ICON[l.subject] || '📖') + '</span><span class="rr-text"><b>' + esc(l.title) + '</b><small>' + esc(l.subject) + '</small></span><span class="rr-go">→</span></a>').join('') + '</div></section>' : ''}` };
  }

  /* ---------- Lessons ---------- */
  const lf = { subject: '', year: '', teacher: '', view: '' };
  const SHELF_COLORS = ['#f08cb8', '#b79af0', '#f2c26b', '#7fc8b2', '#8fb4f0', '#f0a07a', '#c9a0dc', '#9ccf7c', '#e98aa0', '#7fb8d8'];
  const shelfColor = (subject) => SHELF_COLORS[Math.max(0, SUBJECTS.indexOf(subject)) % SHELF_COLORS.length];

  async function viewLessons() {
    const [ls, stars] = await Promise.all([
      q(sb.from('lessons').select('id,subject,year,title,body,shared,author_id,created_at,professor,objectives,status,author:profiles!author_id(display_name,avatar_url,house)').order('created_at', { ascending: false })),
      q(sb.from('lesson_stars').select('lesson_id,user_id'))
    ]);
    const counts = {};
    stars.forEach((x) => { counts[x.lesson_id] = (counts[x.lesson_id] || 0) + 1; });
    const teachers = {};
    ls.forEach((l) => { if (l.author_id && l.author) teachers[l.author_id] = l.professor || l.author.display_name; });
    const teacherOf = (l) => l.professor || (l.author ? l.author.display_name : 'Someone');
    const myStars = new Set(stars.filter((x) => x.user_id === me.id).map((x) => x.lesson_id));

    const shelves = () => {
      const list = ls.filter((l) =>
        (!lf.subject || l.subject === lf.subject) && (!lf.teacher || l.author_id === lf.teacher) &&
        (lf.view === 'draft' ? l.status === 'draft' : lf.view === 'fav' ? myStars.has(l.id) : true) &&
        (!lf.q || (l.title + ' ' + l.subject + ' ' + teacherOf(l) + ' ' + (l.objectives || '') + ' ' + l.body).toLowerCase().indexOf(lf.q) >= 0));
      if (!list.length) return '<p class="empty">No lesson plans match. Clear a filter, or write one!</p>';
      const groups = {};
      list.forEach((l) => { (groups[l.subject] = groups[l.subject] || []).push(l); });
      const order = SUBJECTS.concat(Object.keys(groups).filter((k) => SUBJECTS.indexOf(k) < 0)).filter((k) => groups[k]);
      return order.map((subj) => `
        <section class="shelf" style="--sc:${shelfColor(subj)}">
          <h2><span class="shelf-ico">${SUBJECT_ICON[subj] || '📖'}</span> ${esc(subj)} <small>${plural(groups[subj].length, 'plan')}</small></h2>
          <div class="spines">${groups[subj].slice().sort((x, y) => String(y.created_at).localeCompare(String(x.created_at))).map((l) => `
            <a class="spine" href="#/lessons/${l.id}">
              <span class="spine-main"><b>${esc(l.title)}</b><small>${avatar(l.author, 'xs')} ${esc(teacherOf(l))}</small></span>
              <span class="spine-badges">${l.status === 'draft' ? '<span class="pill draft">Draft</span>' : ''}${l.shared ? '<span class="pill">Shared</span>' : ''}${counts[l.id] ? '<span class="pill gold">★ ' + counts[l.id] + '</span>' : ''}</span></a>`).join('')}</div>
        </section>`).join('');
    };
    const chips = (name, items, cur) => items.map((it) =>
      '<button type="button" class="chip-f' + (String(cur) === String(it[0]) ? ' on' : '') + '" data-filter="' + name + '" data-val="' + esc(it[0]) + '">' + esc(it[1]) + '</button>').join('');

    return {
      html: `
        <header class="page-head row"><div><p class="crumbs"><a href="#/rp">Hogwarts RP</a> › Teaching plans</p><h1>Hogwarts Teaching Plans</h1><p class="muted">Amara’s plans for her classes at Hogwarts. Pick a subject to browse them. Looking for the one-to-one Potions apprenticeship? <a href="#/apprentices/manage">Open The Master’s Office →</a></p></div>
          <a class="btn pinkgrad" href="#/lessons/new">＋ New lesson plan</a></header>
        <div class="filter-panel" id="lessonFilters">
          <input id="lessonSearch" class="search-box" type="search" placeholder="🔍 Search lessons by title, teacher or text…" aria-label="Search lessons" value="${esc(lf.qraw || '')}">
          <div class="chip-row">${chips('subject', [['', 'All subjects']].concat(SUBJECTS.map((x) => [x, (SUBJECT_ICON[x] || '') + ' ' + x])), lf.subject)}</div>
          <div class="chip-row">${chips('view', [['', 'All lessons'], ['fav', '★ My favourites'], ['draft', '✎ Drafts']], lf.view)}</div>
          <label class="teacher-pick"><span>Taught by</span><select id="teacherSel"><option value="">Anyone</option>${Object.keys(teachers).map((id) => '<option value="' + esc(id) + '"' + (lf.teacher === id ? ' selected' : '') + '>' + esc(teachers[id]) + '</option>').join('')}</select></label>
        </div>
        <div id="shelves">${shelves()}</div>`,
      after() {
        const panel = $('#lessonFilters');
        panel.addEventListener('click', (e) => {
          const b = e.target.closest('.chip-f'); if (!b) return;
          lf[b.getAttribute('data-filter')] = b.getAttribute('data-val');
          b.parentNode.querySelectorAll('.chip-f').forEach((x) => x.classList.toggle('on', x === b));
          $('#shelves').innerHTML = shelves();
        });
        $('#lessonSearch').addEventListener('input', (e) => { lf.qraw = e.target.value; lf.q = e.target.value.trim().toLowerCase(); $('#shelves').innerHTML = shelves(); });
        $('#teacherSel').addEventListener('change', (e) => { lf.teacher = e.target.value; $('#shelves').innerHTML = shelves(); });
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
      <p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/lessons">Lessons</a> › ${esc(l.subject)}</p>
      <article class="paper lesson-sheet ${({ Potions: 'ls-potions', Astronomy: 'ls-astronomy', 'History of Magic': 'ls-history' })[l.subject] || ''}">
        <p class="kicker"><a href="#/lessons">${esc(l.subject)}</a>${l.status === 'draft' ? ' · <span class="pill draft">Draft: only you can see this</span>' : ''}</p>
        <h1>${esc(l.title)}</h1>
        <p class="byline big">${avatar(l.author, 'sm')} <span>${l.professor ? 'Professor ' + esc(l.professor) + ' · ' : ''}Written by ${esc(l.author ? l.author.display_name : 'someone')}, ${fmtDate(l.created_at)}
          ${l.shared ? ' · <span class="pill">Shared</span> <span class="muted small">Any member can edit it.</span>' : ''}</span></p>
        ${l.objectives ? '<section class="les-sec les-obj"><h2>🎯 Lesson objectives</h2><div class="body">' + md(l.objectives) + '</div></section>' : ''}
        <section class="les-sec"><h2>📜 The lesson</h2><div class="body">${md(l.body)}</div></section>
        ${l.discussion ? '<section class="les-sec les-disc"><h2>💬 Discussion questions</h2><div class="body">' + md(l.discussion) + '</div></section>' : ''}
        ${(Array.isArray(l.house_points) && l.house_points.length) ? '<section class="les-sec"><h2>🏆 House-point questions</h2>' + l.house_points.map((h, n) => '<details class="hp-q"><summary><b>Q' + (n + 1) + '.</b> ' + esc(h.q) + ' <span class="pill gold">+' + esc(String(h.p || 0)) + ' points</span></summary><div class="body">' + md(h.a || '') + '</div></details>').join('') + '</section>' : ''}
        ${l.homework ? '<section class="les-sec les-hw"><h2>📚 Homework</h2><div class="body">' + md(l.homework) + '</div></section>' : ''}
        <div class="lesson-actions">
          ${l.status === 'draft' && (l.author_id === me.id || me.is_owner) ? '<button class="btn" data-action="publish-lesson" data-id="' + l.id + '">📣 Publish this lesson</button>' : ''}
          <button class="btn ${starred ? 'on' : 'ghost'}" data-action="star" data-id="${l.id}">${starred ? '★ Starred' : '☆ Star this plan'} (${stars.length})</button>
          ${canEdit ? '<a class="btn ghost" href="#/lessons/' + l.id + '/edit">Edit</a>' : ''}
          <a class="btn ghost" href="#/lessons/${l.id}/history">History</a>
          <button class="btn ghost" onclick="window.print()">🖨 Print</button>
          ${canDelete ? '<button class="btn danger" data-action="delete-lesson" data-id="' + l.id + '">Delete</button>' : ''}
        </div>
      </article>
      <p><a href="#/lessons">← Back to all lessons</a></p>` };
  }


  /* =================================================================
     Apprentices: the Potions apprenticeship (owner only)
  ================================================================= */
  const AP_UNITS = ['The Curriculum Guide', 'Unit I — The Foundations of Potioneering', 'Unit II — Magical Ingredient Theory', 'Unit III — Chromatic Alchemy', 'Unit IV — The Mechanics of Brewing', 'Unit V — Potion Analysis and Troubleshooting', 'Unit VI — Applied Potion Studies', 'Unit VII — Advanced Experimental Alchemy', 'Unit VIII — The Final Examination'];
  const AP_GRADES = [['O', 'Outstanding', 4], ['E', 'Exceeds Expectations', 3], ['A', 'Acceptable', 2], ['P', 'Poor', 1], ['D', 'Dreadful', 0], ['T', 'Troll', 0]];
  const AP_STRANDS = [['theory', 'Theory'], ['reasoning', 'Reasoning'], ['observation', 'Observation and record'], ['practical', 'Practical brewing'], ['diagnosis', 'Diagnosis'], ['research', 'Research and originality']];
  const AP_STATUS = { not_taught: 'Not taught yet', taught: 'Taught', confirmed: 'Completed' };
  const apPts = (g) => { const f = AP_GRADES.find((x) => x[0] === g); return f ? f[2] : null; };
  const apTabs = () => '';   // the Master’s Office navigation replaces the old tab row
  const AP_SEL_KEY = 'apprSel';
  const NO_ID = '00000000-0000-0000-0000-000000000000';
  const apName = (a) => a ? (a.display_name || a.username) : 'no apprentice';
  async function apApprentices() {
    const apps = await q(sb.from('profiles').select('id,username,display_name,created_at').contains('pages', ['apprentice_view']).eq('is_owner', false).order('created_at'));
    let selId = null; try { selId = localStorage.getItem(AP_SEL_KEY); } catch (e) { /* storage unavailable */ }
    const sel = apps.find((a) => a.id === selId) || apps[0] || null;
    return { apps, sel };
  }
  const apPicker = (d) => !d.apps.length ? '<p class="appr-picker"><b>No apprentices yet.</b> <a class="btn" href="#/apprentices/add">＋ Add an apprentice</a></p>' :
    '<div class="appr-picker"><label><span>Apprentice</span> <select id="apSel">' + d.apps.map((a) => '<option value="' + a.id + '"' + (d.sel && a.id === d.sel.id ? ' selected' : '') + '>' + esc(apName(a)) + '</option>').join('') + '</select></label><a class="btn ghost" href="#/apprentices/add">＋ Add an apprentice</a></div>';
  const apPickerWire = () => { const e = $('#apSel'); if (e) e.addEventListener('change', () => { try { localStorage.setItem(AP_SEL_KEY, e.value); } catch (er) { /* ignore */ } route(); }); };
  async function apLoad() {
    const who = await apApprentices();
    const sid = who.sel ? who.sel.id : NO_ID;
    const [ls, pr, rv] = await Promise.all([q(sb.from('apprentice_lessons').select('id,seq,code,unit,title').order('seq')), q(sb.from('apprentice_progress').select('*').eq('apprentice_id', sid)), q(sb.from('apprentice_reveals').select('lesson_id').eq('apprentice_id', sid))]);
    const byId = {}; pr.forEach((p) => { byId[p.lesson_id] = p; });
    const rev = new Set(rv.map((r) => r.lesson_id));
    return { ls, byId, rev, apps: who.apps, sel: who.sel };
  }
  async function viewApprentices(parts) {
    const sub = parts[1];
    const MO = window.ApothecaryAdmin;
    const ctx = { sb, q, esc, md, toast, errMsg, route, toEmail, genCode, CFG, fmtDate, me, AP_GRADES, AP_SEL_KEY, $ };
    if (!MO) return { html: '<div class="paper"><h1>The Master’s Office</h1><p>The management module did not load. Reload the page.</p></div>' };
    const strip = (v) => ({ html: String(v.html || '').replace(/^\s*<p class="crumbs">[\s\S]*?<\/p>/, ''), after: v.after });
    if (!sub) return MO.view(['dashboard'], ctx);
    if (sub === 'manage') return MO.view(parts.slice(2), ctx);
    if (sub === 'add') return MO.view(['new'], ctx);
    if (sub === 'progress') return MO.view(['progress'], ctx);
    if (sub === 'notebook') return MO.wrap(strip(await apNotebook(parts[2])), 'apprentices', parts[2] ? [['Notebook', '#/apprentices/notebook'], ['Entry']] : [['Notebook']]);
    if (sub === 'guide') { const g = await q(sb.from('apprentice_lessons').select('id').eq('code', 'GUIDE').maybeSingle()); if (g) return MO.wrap(strip(await apLesson(g.id)), 'curriculum', [['Curriculum & Lessons', '#/apprentices/manage/curriculum'], ['Curriculum guide']]); }
    if (parts[2] === 'edit') { location.replace('#/apprentices/manage/lesson/' + sub); return { html: '' }; }
    return MO.wrap(strip(await apLesson(sub)), 'curriculum', [['Curriculum & Lessons', '#/apprentices/manage/curriculum'], ['Teaching view']]);
  }

  // What the apprentice sees about each unit: lesson count and what he will be able to do by the end.
  const AP_PUB_UNITS = {
    1: [7, 'What a potion actually is, where its power comes from, what you as the brewer add to it, and how to keep a notebook and a workstation the way a potioneer should.', 'Tell a potion from a mere mixture and say why; separate what you saw from what you think it means; set up and clear a station safely.'],
    2: [9, 'Ingredients: botanical, creature-derived and mineral; the roles they play in a recipe; how cutting, crushing, juicing and steeping change them; and which pairs agree or quarrel. Ends with your first guided brew, a Wiggenweld Potion.', 'Classify an ingredient, name its role in a recipe, and predict with a reason whether two ingredients will work together.'],
    3: [6, 'Colour: where it comes from, how it changes as a brew cooks, and how to read clarity, glow and depth. Above all, why a colour is evidence and never proof.', 'Explain why a brew is the colour it is in that recipe, and tell a healthy colour change from a warning sign.'],
    4: [7, 'The mechanics of the cauldron: heat, stirring, the order and timing of additions, vessels, and strength and stability. Includes a controlled brew of the Edurus Potion and a practical examination.', 'Say what heat, stirring, order and timing each do to a brew, and brew a simple potion under control with a full record.'],
    5: [6, 'When things go wrong: diagnosing failed brews, contamination, strange reactions, unstable and dangerous brews, and safe disposal. Ends with an assessed blind diagnosis.', 'Work out why a brew failed from its evidence, and recognise a dangerous brew before it is too late.'],
    6: [7, 'Six real potions studied in depth: Wiggenweld, Edurus, Focus, Maxima, Invisibility and Thunderbrew. For each, what is known and what is only theory.', 'Analyse a potion by its ingredients, process and effect, and compare potions with one another.'],
    7: [7, 'Research: making a hypothesis, mapping how ingredients interact, fair tests and controls, keeping a record others could repeat, refining a recipe, and the ethics of experiment. Ends with a draft research proposal.', 'Design a fair test, keep a record a stranger could follow, and argue where an experiment must stop.'],
    8: [5, 'The final examination: an unknown potion to identify, a practical brew, a failed brew to diagnose, and your own research proposal to defend. Mistress Bellamy gives her verdict in person.', 'Show that you can work as a potioneer on your own.']
  };
  async function viewApprenticePublic() {
    let rows = [];
    let target = null, hwBy = {}, ownerNote = '';
    if (me.is_owner) { const who = await apApprentices(); target = who.sel ? who.sel.id : NO_ID; ownerNote = '<p class="appr-preview muted small">You are previewing <b>' + esc(apName(who.sel)) + '</b>’s page. Change who in <a href="#/apprentices">Apprentices</a>.</p>'; }
    try { rows = await q(sb.rpc('apprentice_syllabus_for', { target })); } catch (e) { rows = []; }
    try { (await q(sb.from('apprentice_notebook').select('lesson_id,status,grade,reply').eq('kind', 'homework').eq('apprentice_id', target || me.id))).forEach((n) => { hwBy[n.lesson_id] = n; }); } catch (e) { /* notebook not ready */ }
    const total = Object.keys(AP_PUB_UNITS).reduce((a, k) => a + AP_PUB_UNITS[k][0], 0);
    const latest = rows.length ? rows[rows.length - 1] : null;
    const head = ownerNote + '<div class="paper appr-head"><p class="kicker">Hogwarts, 1890 – 1891</p><h1>The Bellamy Potions Apprenticeship</h1>' +
      '<p>An advanced, one-to-one apprenticeship in Potions under Mistress Amara Bellamy. It is not about following recipes. By the end you should be able to <b>explain</b> why a potion behaves as it does, <b>analyse</b> one you have never seen, and eventually <b>predict</b> what a new one will do.</p>' +
      '<blockquote class="appr-quote">“I do not wish to hear that a potion turned green. I wish to hear why.”<cite>Mistress Amara Bellamy</cite></blockquote>' +
      '<div class="appr-facts"><span class="pill">8 units</span><span class="pill">' + total + ' lessons</span><span class="pill">' + rows.length + ' revealed so far</span>' + (latest ? '<span class="pill gold">Latest: ' + esc(latest.code) + '</span>' : '') + '</div></div>';
    const how = '<section class="paper appr-unit"><h2>📜 How the apprenticeship works</h2><ul class="appr-how">' +
      '<li><b>One lesson at a time.</b> Each session is short and taught in person. Lessons appear on this page as the Professor sets them.</li>' +
      '<li><b>Every session opens with a question</b> on the last lesson. If you cannot answer it, the lesson is gone over again before you move on.</li>' +
      '<li><b>Keep a notebook.</b> Write it in three columns: <i>what I saw</i>, <i>what I infer</i>, <i>what I suspect</i>. Never mix them.</li>' +
      '<li><b>Know what kind of claim you are making.</b> The Professor marks what is <span class="pill">Canon</span> (established), what is <span class="pill">Theory</span> (a reasonable reading of it) and what is <span class="pill">Original</span> (her own working view, always prefaced “in my view”).</li>' +
      '<li><b>You will be allowed to fail.</b> A ruined brew is not wasted. It is graded on how well you work out what went wrong.</li>' +
      '</ul></section>';
    const assess = '<section class="paper appr-unit"><h2>🎓 How you are assessed</h2>' +
      '<p>Nothing counts as learned until the Professor has seen you show it. Each lesson is judged on whichever of six strands it touches:</p>' +
      '<div class="appr-strands">' + [['Theory', 'Can you explain the mechanism, not just the fact?'], ['Reasoning', 'Can you predict what will happen, and defend it?'], ['Observation and record', 'Do you keep what you saw apart from what you think it means?'], ['Practical brewing', 'Do you prepare, add, heat and stir correctly and safely?'], ['Diagnosis', 'Can you work out why something went wrong?'], ['Research and originality', 'Can you ask a testable question and design a fair test?']].map((x) => '<div><b>' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>' +
      '<div class="table-wrap"><table class="calc appr-table"><thead><tr><th>Grade</th><th>What it means</th></tr></thead><tbody>' +
      '<tr><td><b>O</b> · Outstanding</td><td>Explains the mechanism, predicts correctly, could teach it back, and names the limits of what you know.</td></tr>' +
      '<tr><td><b>E</b> · Exceeds Expectations</td><td>Secure, with a small gap or a little overconfidence.</td></tr>' +
      '<tr><td><b>A</b> · Acceptable</td><td>Follows the reasoning when prompted, but falls back on “it is magic” or on memory.</td></tr>' +
      '<tr><td><b>P</b> · Poor</td><td>Can repeat the facts but cannot apply them.</td></tr>' +
      '<tr><td><b>D</b> · Dreadful</td><td>Has not understood, or has guessed.</td></tr></tbody></table></div>' +
      '<p><b>Unit gates.</b> Each unit ends with a review. To go on you need at least E in Theory and Reasoning and at least A in everything else. Miss a gate and you repeat the weakest lessons and try again. It is information, not punishment.</p>' +
      '<p><b>The final verdict.</b> After Unit VIII your examination grades are averaged into a final classification, which the Professor gives you herself, with her reasons. Effort is noticed, but it is understanding that is graded.</p></section>';
    const gradeName = (g) => { const f = AP_GRADES.find((x) => x[0] === g); return f ? f[0] + ' · ' + f[1] : g; };
    const lessonCard = (l) => {
      const taught = l.status && l.status !== 'not_taught';
      const badges = (taught ? '<span class="pill st-done">' + (l.status === 'confirmed' ? 'Assessed' : 'Taught') + '</span>' : '<span class="pill">Coming up</span>') + (l.grade ? '<span class="pill gold">' + esc(l.grade) + '</span>' : '');
      let inner = '<h3 class="appr-sub">🎯 Objectives</h3>' + md(l.objectives || '');
      if (l.summary) inner += '<h3 class="appr-sub">📝 Lesson summary</h3>' + md(l.summary);
      if (l.homework) { const hn = hwBy[l.id]; inner += '<h3 class="appr-sub">📚 Your task</h3>' + md(l.homework) + '<p class="appr-hand"><a class="btn' + (hn && hn.status !== 'draft' ? ' ghost' : '') + '" href="#/notebook/task/' + l.id + '">' + (!hn ? '✍️ Write it in my notebook' : hn.status === 'draft' ? '✍️ Carry on with my draft' : hn.status === 'handed_in' ? '📓 Handed in: open it' : '📓 Marked: read the reply') + '</a>' + (hn ? ' ' + nbPill(hn) : '') + '</p>'; }
      if (l.grade || l.feedback) inner += '<div class="appr-feedback"><h3 class="appr-sub">🖋 From Mistress Bellamy</h3>' + (l.grade ? '<p><b>Grade:</b> ' + esc(gradeName(l.grade)) + '</p>' : '') + (l.feedback ? md(l.feedback) : '') + '</div>';
      if (!taught) inner += '<p class="muted small">The summary and your task appear here once the lesson has been taught.</p>';
      return '<details class="appr-pub"' + (l === current ? ' open' : '') + '><summary><span class="appr-code">' + esc(l.code) + '</span> <span class="appr-pub-t">' + esc(l.title) + '</span><span class="appr-badges">' + badges + '</span></summary><div class="body">' + inner + '</div></details>';
    };
    const taughtRows = rows.filter((r) => r.status && r.status !== 'not_taught');
    const current = taughtRows.length ? taughtRows[taughtRows.length - 1] : null;
    const units = [1, 2, 3, 4, 5, 6, 7, 8].map((u) => {
      const items = rows.filter((r) => r.unit === u);
      const info = AP_PUB_UNITS[u];
      return '<section class="paper appr-unit appr-pubunit"><h2>' + esc(AP_UNITS[u]) + ' <span class="pill">' + items.length + ' / ' + info[0] + ' revealed</span></h2>' +
        '<p>' + esc(info[1]) + '</p><p class="appr-goal"><b>By the end:</b> ' + esc(info[2]) + '</p>' +
        (items.length ? '<div class="appr-pub-list">' + items.map(lessonCard).join('') + '</div>' : '<p class="muted">Lessons not yet revealed.</p>') + '</section>';
    }).join('');
    // Glossary: every "- **Term** — definition" line from taught lessons, alphabetical
    const gl = [];
    taughtRows.forEach((r) => String(r.terms || '').replace(/\r/g, '').split('\n').forEach((ln) => {
      const m = ln.match(/^\s*[-*]\s+\*\*(.+?)\*\*\s*[—–-]\s*(.+)$/);
      if (m) gl.push({ t: m[1], d: m[2], c: r.code });
    }));
    gl.sort((a, b) => a.t.localeCompare(b.t));
    const glossary = gl.length ? '<section class="paper appr-unit" id="glossary"><h2>📖 Glossary <span class="pill">' + gl.length + ' terms</span></h2><p class="muted">Every term from the lessons taught so far. It grows as you go.</p><dl class="appr-gloss">' + gl.map((g) => '<div><dt>' + esc(g.t) + ' <span class="appr-code">' + esc(g.c) + '</span></dt><dd>' + inline(g.d) + '</dd></div>').join('') + '</dl></section>' : '';
    const nowBox = current ? '<section class="paper appr-unit appr-now"><h2>⏳ Before your next lesson</h2><p>Your most recent lesson was <b>' + esc(current.code) + ' · ' + esc(current.title) + '</b>.' + (current.homework ? ' Your task for it is under that lesson below.' : '') + '</p>' + (function () { const m = String(current.summary || '').match(/\*\*Next lesson opens with:\*\*\s*(.+)/); return m ? '<p><b>Be ready to answer:</b> ' + inline(m[1].trim()) + '</p>' : ''; })() + '</section>' : '';
    return { html: head + nowBox + how + assess + '<h2 class="appr-syl-h">The syllabus</h2>' + units + glossary };
  }
  async function apOverview() {
    let d;
    try { d = await apLoad(); } catch (e) { return { html: '<div class="paper narrow"><h1>⚗️ Apprentices</h1><p>The Apprentices tables are not set up yet. Run <b>update_v24_apprentices.sql</b> in the Supabase SQL Editor, then reload.</p></div>' }; }
    const lessons = d.ls.filter((l) => l.code !== 'GUIDE');
    const done = lessons.filter((l) => d.byId[l.id] && d.byId[l.id].status !== 'not_taught').length;
    const groups = [1, 2, 3, 4, 5, 6, 7, 8].map((u) => {
      const items = lessons.filter((l) => l.unit === u);
      const dn = items.filter((l) => d.byId[l.id] && d.byId[l.id].status !== 'not_taught').length;
      return '<section class="appr-unit"><h2>' + esc(AP_UNITS[u]) + ' <span class="pill">' + dn + '/' + items.length + ' taught</span></h2><div class="appr-list">' + items.map((l) => {
        const p = d.byId[l.id];
        return '<a class="appr-card st-' + (p ? p.status : 'not_taught') + '" href="#/apprentices/' + l.id + '"><span class="appr-code">' + esc(l.code) + '</span><span class="appr-title">' + esc(l.title) + '</span><span class="appr-meta">' + (d.rev.has(l.id) ? '<span class="pill" title="Revealed to ' + esc(apName(d.sel)) + '">👁</span>' : '') + (p && p.grade ? '<span class="pill gold">' + esc(p.grade) + '</span>' : '') + '<span class="pill">' + AP_STATUS[p ? p.status : 'not_taught'] + '</span></span></a>';
      }).join('') + '</div></section>';
    }).join('');
    return { html: '<p class="crumbs"><a href="#/rp">Hogwarts RP</a> › Apprentices</p><div class="paper appr-head"><h1>⚗️ The Bellamy Potions Apprenticeship</h1>' + apPicker(d) + '<p class="muted">1890–1891 · ' + d.apps.length + ' apprentice' + (d.apps.length === 1 ? '' : 's') + (d.sel ? ' · ' + esc(apName(d.sel)) + ': ' + done + ' of ' + lessons.length + ' lessons taught' : '') + '. Private to you.</p>' + apTabs('') + (d.sel ? '<p><a href="apothecary/#/study">Preview ' + esc(apName(d.sel)) + '’s portal in The Bellamy Apothecary</a> (each apprentice signs in there with their own login and sees only what you release to them). <a href="#/apprentices/manage">Manage the Apothecary →</a> 👁 marks a lesson revealed to ' + esc(apName(d.sel)) + '.</p>' : '') + '<p>Start with <a href="#/apprentices/guide">the curriculum and assessment system</a>. Every lesson has Amara’s opening, tagged theory, questions with answers, a practical, an exercise, an assessment and private notes.</p></div>' + groups, after: apPickerWire };
  }
  async function apLesson(id) {
    const l = await q(sb.from('apprentice_lessons').select('*').eq('id', id).single());
    const who = await apApprentices();
    const sid = who.sel ? who.sel.id : NO_ID;
    const p = (await q(sb.from('apprentice_progress').select('*').eq('lesson_id', id).eq('apprentice_id', sid).maybeSingle())) || { status: 'not_taught', grade: null, strands: {}, notes: '', feedback: '' };
    const revealed = !!(await q(sb.from('apprentice_reveals').select('lesson_id').eq('lesson_id', id).eq('apprentice_id', sid).maybeSingle()));
    const adj = await q(sb.from('apprentice_lessons').select('id,code,title,seq').in('seq', [l.seq - 1, l.seq + 1]));
    const prev = adj.find((x) => x.seq === l.seq - 1), next = adj.find((x) => x.seq === l.seq + 1);
    const isGuide = l.code === 'GUIDE';
    const sel = (name, opts, cur) => '<select data-ap="' + name + '"><option value="">—</option>' + opts.map((o) => '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    const ASN = { not_assessed: 'Not Assessed', awaiting_submission: 'Awaiting Submission', awaiting_review: 'Awaiting Review', revision_required: 'Revision Required', assessed: 'Assessed' };
    const teachS = p.status === 'confirmed' ? 'Completed' : p.status === 'taught' ? 'Taught' : revealed ? 'Released' : 'Locked';
    const fbS = p.feedback_published ? 'Published' + (p.feedback !== p.feedback_published ? ' (newer draft unpublished)' : '') : (p.feedback ? 'Draft' : 'Not written');
    const panel = isGuide ? '' : !who.sel ? '<section class="paper appr-track"><h2>📋 Progress</h2><p>Add an apprentice to record progress. <a href="#/apprentices/add">＋ Add an apprentice</a></p></section>' : '<section class="paper appr-track" id="apTrack"><h2>📋 ' + esc(apName(who.sel)) + ' and this lesson</h2>' + apPicker(who) + '<ul class="appr-ledger"><li><span>Teaching status</span><b>' + teachS + '</b></li><li><span>Assessment</span><b>' + (ASN[p.assessment_status] || 'Not Assessed') + '</b></li><li><span>Grade</span><b>' + (p.grade ? esc(p.grade + ' · ' + ((AP_GRADES.find((x) => x[0] === p.grade) || [0, ''])[1])) + (p.grade_published ? ' · published' : ' · private') : 'Not yet graded') + '</b></li><li><span>Feedback</span><b>' + fbS + '</b></li></ul><p><a class="btn" href="#/apprentices/manage/assess/' + who.sel.id + '/' + l.id + '">Open the Assessment Ledger</a></p><p class="muted small">Record the lesson, grade it, write feedback and choose what ' + esc(apName(who.sel)) + ' may see there. Nothing is published by teaching a lesson.</p></section>';
    return { html: '<p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/apprentices">Apprentices</a> › ' + esc(l.code === 'GUIDE' ? 'Curriculum' : l.code) + '</p>' + apTabs(isGuide ? 'guide' : '') +
      '<article class="paper lesson-sheet ls-potions appr-sheet"><p class="kicker">' + esc(AP_UNITS[l.unit]) + (isGuide ? '' : ' · Lesson ' + esc(l.code)) + '</p><h1>' + esc(l.title) + '</h1>' +
      (l.objectives ? '<section class="les-sec les-obj"><h2>🎯 Lesson objectives</h2><div class="body">' + md(l.objectives) + '</div></section>' : '') +
      '<section class="les-sec"><h2>📜 ' + (isGuide ? 'The programme' : 'The lesson') + '</h2><div class="body">' + md(l.body) + '</div></section>' +
      (l.discussion ? '<section class="les-sec les-disc"><h2>💬 Guided discussion</h2><div class="body">' + md(l.discussion) + '</div></section>' : '') +
      (l.homework ? '<section class="les-sec les-hw"><h2>📚 Homework</h2><div class="body">' + md(l.homework) + '</div></section>' : '') +
      (!isGuide && (l.summary || l.terms) ? '<section class="les-sec appr-forhim"><h2>👁 What the apprentice sees after this lesson</h2><p class="muted small">Each part reaches the apprentice only when you release it in the Assessment Ledger.</p>' + (l.summary ? '<h3>Lesson summary</h3><div class="body">' + md(l.summary) + '</div>' : '') + (l.terms ? '<h3>Glossary terms</h3><div class="body">' + md(l.terms) + '</div>' : '') + '</section>' : '') +
      '<div class="lesson-actions"><a class="btn ghost" href="#/apprentices/' + l.id + '/edit">Edit</a><button class="btn ghost" onclick="window.print()">🖨 Print</button></div></article>' + panel +
      '<p class="appr-nav">' + (prev ? '<a href="#/apprentices/' + prev.id + '">← ' + esc(prev.code === 'GUIDE' ? 'Curriculum' : prev.code) + '</a>' : '<span></span>') + '<a href="#/apprentices">All lessons</a>' + (next ? '<a href="#/apprentices/' + next.id + '">' + esc(next.code) + ' →</a>' : '<span></span>') + '</p>',
      after() { apPickerWire(); } };
  }
  /* ---------- Adding an apprentice (owner) ---------- */
  async function apAdd() {
    return { html: '<p class="crumbs"><a href="#/apprentices">Apprentices</a> › Add an apprentice</p><form class="paper narrow" id="apAddForm"><h1>＋ Add an apprentice</h1><p class="muted">This makes a login that sees only their own syllabus, their own notebook and the Apothecary. Give them the login name and password afterwards.</p>' +
      '<label class="field"><span>Name shown on the site</span><input id="aaName" maxlength="60" placeholder="e.g. Mr Thorne"></label>' +
      '<label class="field"><span>Login name</span><input id="aaUser" required maxlength="20" pattern="[A-Za-z0-9_]{3,20}" placeholder="3 to 20 letters, numbers or _"></label>' +
      '<label class="field"><span>Password</span><input id="aaPass" required minlength="8" placeholder="8 or more characters"></label>' +
      '<label class="check"><input type="checkbox" id="aaReveal" checked> Reveal the lessons I have already taught to my first apprentice (I.1 and so on) to this apprentice too</label>' +
      '<p id="aaMsg" class="form-msg" role="alert"></p><div class="dialog-actions"><a class="btn ghost" href="#/apprentices">Cancel</a><button class="btn" type="submit">Make the login</button></div></form>',
      after() {
        $('#apAddForm').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const u = $('#aaUser').value.trim(), pw = $('#aaPass').value, dname = $('#aaName').value.trim() || u, btn = ev.target.querySelector('[type=submit]');
          try {
            if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) throw new Error('Login name: 3 to 20 letters, numbers or underscores.');
            if (pw.length < 8) throw new Error('The password needs at least 8 characters.');
            btn.disabled = true;
            const before = await apApprentices();
            const code = genCode();
            await q(sb.from('invites').insert({ code, pages: ['apprentice_view'], note: 'Apprentice login for ' + u }));
            const temp = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'staffroom-create' } });
            const res = await temp.auth.signUp({ email: toEmail(u), password: pw, options: { data: { username: u, invite_code: code } } });
            if (res.error || !res.data || !res.data.user) {
              await sb.from('invites').delete().eq('code', code);
              throw new Error(res.error && /registered|exists/i.test(res.error.message || '') ? 'That login name is already taken.' : 'Could not make that account. Check that "Confirm email" is switched off in Supabase.');
            }
            const nid = res.data.user.id;
            await q(sb.from('profiles').update({ display_name: dname }).eq('id', nid));
            if ($('#aaReveal').checked && before.apps.length) {
              const rv = await q(sb.from('apprentice_reveals').select('lesson_id').eq('apprentice_id', before.apps[0].id));
              if (rv.length) await q(sb.from('apprentice_reveals').upsert(rv.map((r) => ({ apprentice_id: nid, lesson_id: r.lesson_id })), { onConflict: 'apprentice_id,lesson_id' }));
            }
            try { localStorage.setItem(AP_SEL_KEY, nid); } catch (e) { /* ignore */ }
            toast('Apprentice login made for ' + u + ' ✓ Give them the login name and password.');
            location.hash = '#/apprentices';
          } catch (e) { $('#aaMsg').textContent = errMsg(e); btn.disabled = false; }
        });
      } };
  }

  /* ---------- Notebooks ---------- */
  const NB_STATUS = { draft: 'Draft', handed_in: 'Handed in', under_review: 'Under review', revision_required: 'Revision required', marked: 'Marked' };
  const nbPill = (n) => '<span class="pill nb-' + n.status + '">' + NB_STATUS[n.status] + '</span>' + (n.grade ? '<span class="pill gold">' + esc(n.grade) + '</span>' : '');
  const nbReply = (n) => (n.reply || n.grade) ? '<div class="appr-feedback"><h3 class="appr-sub">🖋 Mistress Bellamy’s reply' + (n.replied_at ? ' <span class="muted small">· ' + fmtDate(n.replied_at) + '</span>' : '') + '</h3>' + (n.grade ? '<p><b>Grade:</b> ' + esc(n.grade) + ' · ' + esc((AP_GRADES.find((g) => g[0] === n.grade) || ['', ''])[1]) + '</p>' : '') + (n.reply ? md(n.reply) : '') + '</div>' : '';

  // Owner: read, grade and reply
  async function apNotebook(entryId) {
    const who = await apApprentices();
    if (!who.sel) return { html: '<p class="crumbs"><a href="#/apprentices">Apprentices</a> › Notebooks</p><div class="paper"><h1>📓 Notebooks</h1>' + apPicker(who) + apTabs('notebook') + '</div>' };
    if (entryId) {
      const n = await q(sb.from('apprentice_notebook').select('*').eq('id', entryId).single());
      const l = n.lesson_id ? await q(sb.from('apprentice_lessons').select('id,code,title').eq('id', n.lesson_id).maybeSingle()) : null;
      return { html: '<p class="crumbs"><a href="#/apprentices">Apprentices</a> › <a href="#/apprentices/notebook">Notebooks</a> › ' + esc(n.kind === 'homework' && l ? 'Task for ' + l.code : n.title || 'Note') + '</p>' +
        '<article class="paper nb-entry"><p class="kicker">' + esc(apName(who.apps.find((a) => a.id === n.apprentice_id))) + ' · ' + (n.kind === 'homework' ? 'Homework' : 'Note') + ' · ' + fmtDate(n.updated_at) + '</p><h1>' + esc(n.kind === 'homework' && l ? l.code + ' · ' + l.title : n.title || 'Untitled note') + '</h1><p>' + nbPill(n) + (n.handed_in_at ? ' <span class="muted small">handed in ' + fmtDate(n.handed_in_at) + '</span>' : '') + '</p><div class="body nb-body">' + (n.body ? md(n.body) : '<p class="muted">Nothing written yet.</p>') + '</div></article>' +
        '<form class="paper" id="nbMark"><h2>🖋 Your reply</h2>' + (n.kind === 'homework' ? '<label class="field"><span>Grade</span><select name="grade"><option value="">—</option>' + AP_GRADES.map((g) => '<option value="' + g[0] + '"' + (n.grade === g[0] ? ' selected' : '') + '>' + g[0] + ' · ' + g[1] + '</option>').join('') + '</select></label><label class="field"><span>Status</span><select name="status">' + [['marked', 'Marked'], ['under_review', 'Under review'], ['revision_required', 'Revision required (they can revise and hand in again)']].map((o) => '<option value="' + o[0] + '"' + ((n.status === o[0] || (o[0] === 'marked' && ['handed_in', 'draft'].indexOf(n.status) >= 0)) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>' : '') +
        '<label class="field"><span>Reply (they see this)</span><textarea name="reply" rows="6" placeholder="What was good, what was wrong, what you expect instead.">' + esc(n.reply || '') + '</textarea></label><p id="nbMsg" class="form-msg" role="alert"></p><div class="dialog-actions"><a class="btn ghost" href="#/apprentices/notebook">Back</a><button class="btn" type="submit">' + (n.kind === 'homework' ? 'Save and mark' : 'Save reply') + '</button></div></form>',
        after() {
          $('#nbMark').addEventListener('submit', async (ev) => {
            ev.preventDefault(); const fd = new FormData(ev.target);
            const upd = { reply: fd.get('reply') || '', replied_at: new Date().toISOString() };
            if (n.kind === 'homework') { upd.grade = fd.get('grade') || null; upd.status = fd.get('status') || 'marked'; }
            try { await q(sb.from('apprentice_notebook').update(upd).eq('id', n.id)); toast('Saved ✓ They can see your reply.'); location.hash = '#/apprentices/notebook'; } catch (e) { $('#nbMsg').textContent = errMsg(e); }
          });
        } };
    }
    const [ents, ls] = await Promise.all([q(sb.from('apprentice_notebook').select('id,kind,lesson_id,title,status,grade,handed_in_at,updated_at,reply').eq('apprentice_id', who.sel.id).order('updated_at', { ascending: false })), q(sb.from('apprentice_lessons').select('id,code,title'))]);
    const lById = {}; ls.forEach((l) => { lById[l.id] = l; });
    const row = (n) => { const l = lById[n.lesson_id]; return '<a class="appr-card nb-card' + (n.status === 'handed_in' || n.status === 'under_review' ? ' nb-new' : '') + '" href="#/apprentices/notebook/' + n.id + '"><span class="appr-code">' + (n.kind === 'homework' ? '📚 ' + esc(l ? l.code : 'Task') : '✒️ Note') + '</span><span class="appr-title">' + esc(n.kind === 'homework' ? (l ? l.title : 'Homework') : (n.title || 'Untitled note')) + '</span><span class="appr-meta">' + nbPill(n) + '<span class="pill">' + fmtDate(n.updated_at) + '</span></span></a>'; };
    const hw = ents.filter((n) => n.kind === 'homework' && n.status !== 'draft'), notes = ents.filter((n) => n.kind === 'note');
    const toMark = hw.filter((n) => n.status === 'handed_in' || n.status === 'under_review').length;
    return { html: '<p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/apprentices">Apprentices</a> › Notebooks</p><div class="paper"><h1>📓 ' + esc(apName(who.sel)) + '’s notebook</h1>' + apPicker(who) + apTabs('notebook') +
      '<p class="muted">You see homework once it is handed in (drafts stay private to them), and every note they write. ' + (toMark ? '<b>' + toMark + ' to mark.</b>' : 'Nothing waiting to be marked.') + '</p></div>' +
      '<section class="appr-unit"><h2>📚 Homework handed in</h2>' + (hw.length ? '<div class="appr-list">' + hw.map(row).join('') + '</div>' : '<p class="muted">None yet.</p>') + '</section>' +
      '<section class="appr-unit"><h2>✒️ Notes</h2>' + (notes.length ? '<div class="appr-list">' + notes.map(row).join('') + '</div>' : '<p class="muted">None yet.</p>') + '</section>', after: apPickerWire };
  }

  // Apprentice: their own notebook
  async function viewNotebook(parts) {
    const sub = parts[1], arg = parts[2];
    if (sub === 'note') return nbNoteForm(arg);
    if (sub === 'task') return nbTaskForm(arg);
    const [rows, ents] = await Promise.all([q(sb.rpc('apprentice_syllabus_for', { target: null })), q(sb.from('apprentice_notebook').select('id,kind,lesson_id,title,body,status,grade,reply,updated_at').eq('apprentice_id', me.id).order('updated_at', { ascending: false }))]);
    const hwBy = {}; ents.filter((n) => n.kind === 'homework').forEach((n) => { hwBy[n.lesson_id] = n; });
    const tasks = rows.filter((r) => r.homework);
    const notes = ents.filter((n) => n.kind === 'note');
    const taskRow = (r) => { const n = hwBy[r.id]; return '<a class="appr-card nb-card" href="#/notebook/task/' + r.id + '"><span class="appr-code">📚 ' + esc(r.code) + '</span><span class="appr-title">' + esc(r.title) + '</span><span class="appr-meta">' + (n ? nbPill(n) : '<span class="pill">Not started</span>') + (n && n.reply ? '<span class="pill gold">Reply</span>' : '') + '</span></a>'; };
    const noteRow = (n) => '<a class="appr-card nb-card" href="#/notebook/note/' + n.id + '"><span class="appr-code">✒️ ' + fmtDate(n.updated_at) + '</span><span class="appr-title">' + esc(n.title || 'Untitled note') + '</span><span class="appr-snip muted small">' + esc(String(n.body || '').replace(/[#>*_`-]/g, '').slice(0, 110)) + '</span>' + (n.reply ? '<span class="appr-meta"><span class="pill gold">Reply</span></span>' : '') + '</a>';
    return { html: '<div class="paper appr-head"><p class="kicker">Hogwarts, 1890 – 1891</p><h1>📓 My Notebook</h1><p>Your own pages. Only you and Mistress Bellamy can read them. Homework stays a private draft until you hand it in.</p><p class="muted small">The Professor’s rule: write what you <i>saw</i>, then what you <i>infer</i>, then what you <i>suspect</i>, and never mix them.</p></div>' +
      '<section class="paper appr-unit"><h2>📚 My tasks</h2>' + (tasks.length ? '<div class="appr-list">' + tasks.map(taskRow).join('') + '</div>' : '<p class="muted">No tasks yet. A lesson’s task appears here once it has been taught.</p>') + '</section>' +
      '<section class="paper appr-unit"><h2>✒️ My notes <a class="btn" href="#/notebook/note/new">＋ New note</a></h2>' + (notes.length ? '<div class="appr-list">' + notes.map(noteRow).join('') + '</div>' : '<p class="muted">No notes yet. Use them for anything: what happened in a lesson, ideas, questions for the Professor.</p>') + '</section>' };
  }
  const NB_TEMPLATE = '**What I saw**\n\n\n**What I infer**\n\n\n**What I suspect**\n\n';
  async function nbNoteForm(id) {
    const n = id && id !== 'new' ? await q(sb.from('apprentice_notebook').select('*').eq('id', id).single()) : { title: '', body: '', reply: '' };
    return { html: '<p class="crumbs"><a href="#/notebook">My Notebook</a> › ' + (n.id ? esc(n.title || 'Note') : 'New note') + '</p><form class="paper" id="nbForm"><h1>✒️ ' + (n.id ? 'Note' : 'New note') + '</h1>' +
      '<label class="field"><span>Title</span><input name="title" maxlength="140" value="' + esc(n.title || '') + '" placeholder="e.g. After I.2: the shelf audit"></label>' +
      '<label class="field"><span>Your note</span><textarea name="body" rows="14" placeholder="Write anything.">' + esc(n.body || '') + '</textarea><small>**bold** · *italic* · - bullet · ## heading. <a href="#" id="nbTpl">Use the saw / infer / suspect layout</a></small></label>' +
      nbReply(n) + '<p id="nbMsg" class="form-msg" role="alert"></p><div class="dialog-actions">' + (n.id ? '<button type="button" class="btn danger" id="nbDel">Delete</button>' : '') + '<a class="btn ghost" href="#/notebook">Back</a><button class="btn" type="submit">Save</button></div></form>',
      after() {
        $('#nbTpl').addEventListener('click', (e) => { e.preventDefault(); const t = $('#nbForm [name=body]'); t.value = (t.value ? t.value + '\n\n' : '') + NB_TEMPLATE; t.focus(); });
        $('#nbForm').addEventListener('submit', async (ev) => {
          ev.preventDefault(); const fd = new FormData(ev.target);
          const row = { title: String(fd.get('title') || '').trim(), body: fd.get('body') || '' };
          try {
            if (n.id) await q(sb.from('apprentice_notebook').update(row).eq('id', n.id));
            else await q(sb.from('apprentice_notebook').insert(Object.assign({ kind: 'note', apprentice_id: me.id }, row)));
            toast('Saved ✓'); location.hash = '#/notebook';
          } catch (e) { $('#nbMsg').textContent = errMsg(e); }
        });
        const del = $('#nbDel');
        if (del) del.addEventListener('click', async () => {
          if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Click again to delete'; return; }
          try { await q(sb.from('apprentice_notebook').delete().eq('id', n.id)); toast('Deleted'); location.hash = '#/notebook'; } catch (e) { $('#nbMsg').textContent = errMsg(e); }
        });
      } };
  }
  async function nbTaskForm(lessonId) {
    const rows = await q(sb.rpc('apprentice_syllabus_for', { target: null }));
    const l = rows.find((r) => r.id === lessonId);
    if (!l || !l.homework) return { html: '<div class="paper narrow"><h1>Not set yet</h1><p>This task appears once the lesson has been taught. <a href="#/notebook">Back to my notebook</a>.</p></div>' };
    const n = (await q(sb.from('apprentice_notebook').select('*').eq('apprentice_id', me.id).eq('kind', 'homework').eq('lesson_id', lessonId).maybeSingle())) || { status: 'draft', body: '', reply: '' };
    const locked = n.status === 'marked';
    return { html: '<p class="crumbs"><a href="#/notebook">My Notebook</a> › Task for ' + esc(l.code) + '</p>' +
      '<section class="paper"><p class="kicker">Lesson ' + esc(l.code) + '</p><h1>📚 ' + esc(l.title) + '</h1><h3 class="appr-sub">The task</h3><div class="body">' + md(l.homework) + '</div></section>' +
      '<form class="paper" id="nbForm"><h2>✍️ My answer ' + (n.id ? nbPill(n) : '') + '</h2>' + nbReply(n) +
      '<label class="field"><span>' + (locked ? 'Your answer (marked; you can still add to it)' : 'Your answer') + '</span><textarea name="body" rows="18" placeholder="Write your answer here. It stays a private draft until you hand it in.">' + esc(n.body || '') + '</textarea><small>**bold** · *italic* · - bullet · 1. numbered. <a href="#" id="nbTpl">Add the saw / infer / suspect layout</a></small></label>' +
      '<p id="nbMsg" class="form-msg" role="alert"></p><div class="dialog-actions"><a class="btn ghost" href="#/notebook">Back</a>' + (n.status === 'draft' ? '<button class="btn ghost" type="submit" value="draft">Save draft</button>' : '') + '<button class="btn" type="submit" value="handed_in">' + (n.status === 'handed_in' ? 'Update what I handed in' : locked ? 'Hand in again' : 'Hand it in') + '</button></div></form>',
      after() {
        $('#nbTpl').addEventListener('click', (e) => { e.preventDefault(); const t = $('#nbForm [name=body]'); t.value = (t.value ? t.value + '\n\n' : '') + NB_TEMPLATE; t.focus(); });
        $('#nbForm').addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const want = ev.submitter && ev.submitter.value === 'handed_in' ? 'handed_in' : (n.status === 'draft' ? 'draft' : n.status);
          const body = $('#nbForm [name=body]').value;
          try {
            if (n.id) await q(sb.from('apprentice_notebook').update({ body, status: want }).eq('id', n.id));
            else await q(sb.from('apprentice_notebook').insert({ kind: 'homework', apprentice_id: me.id, lesson_id: lessonId, title: l.code, body, status: want }));
            toast(want === 'handed_in' ? 'Handed in ✓ Mistress Bellamy will read it.' : 'Draft saved ✓'); location.hash = '#/notebook';
          } catch (e) { $('#nbMsg').textContent = errMsg(e); }
        });
      } };
  }

  async function apEdit(id) {
    const l = await q(sb.from('apprentice_lessons').select('*').eq('id', id).single());
    return { html: '<p class="crumbs"><a href="#/apprentices">Apprentices</a> › <a href="#/apprentices/' + id + '">' + esc(l.code) + '</a> › Edit</p><form class="paper" id="apForm"><h1>Edit ' + esc(l.code === 'GUIDE' ? 'the curriculum' : 'lesson ' + l.code) + '</h1>' +
      '<label class="field"><span>Title</span><input name="title" required maxlength="160" value="' + esc(l.title) + '"></label>' +
      '<label class="field"><span>Objectives</span><textarea name="objectives" rows="4">' + esc(l.objectives || '') + '</textarea></label>' +
      '<label class="field"><span>The lesson</span><textarea name="body" rows="24">' + esc(l.body || '') + '</textarea><small>## heading · - bullet · &gt; Amara speaking · **bold** · *italic* · --- line</small></label>' +
      '<label class="field"><span>Guided discussion</span><textarea name="discussion" rows="10">' + esc(l.discussion || '') + '</textarea></label>' +
      '<label class="field"><span>Homework</span><textarea name="homework" rows="4">' + esc(l.homework || '') + '</textarea><small>The apprentice sees this once the lesson is marked Taught.</small></label>' +
      (l.code === 'GUIDE' ? '' : '<label class="field"><span>Lesson summary (for the apprentice)</span><textarea name="summary" rows="8">' + esc(l.summary || '') + '</textarea><small>Shown to him once the lesson is Taught. End with a line starting <b>**Next lesson opens with:**</b> and it appears in his “Before your next lesson” box.</small></label>' +
      '<label class="field"><span>Glossary terms (for the apprentice)</span><textarea name="terms" rows="6">' + esc(l.terms || '') + '</textarea><small>One per line: <b>- **Term** — definition</b>. They join his glossary once the lesson is Taught.</small></label>') +
      '<p id="apMsg" class="form-msg" role="alert"></p><div class="dialog-actions"><a class="btn ghost" href="#/apprentices/' + id + '">Cancel</a><button class="btn" type="submit">Save changes</button></div></form>',
      after() {
        $('#apForm').addEventListener('submit', async (e) => {
          e.preventDefault(); const fd = new FormData(e.target);
          try { await q(sb.from('apprentice_lessons').update({ title: String(fd.get('title')).trim(), objectives: fd.get('objectives') || '', body: fd.get('body') || '', discussion: fd.get('discussion') || '', homework: fd.get('homework') || '', ...(l.code === 'GUIDE' ? {} : { summary: fd.get('summary') || '', terms: fd.get('terms') || '' }), updated_at: new Date().toISOString() }).eq('id', id)); toast('Saved ✓'); location.hash = '#/apprentices/' + id; }
          catch (err) { $('#apMsg').textContent = errMsg(err); }
        });
      } };
  }
  async function apProgress() {
    const d = await apLoad();
    const lessons = d.ls.filter((l) => l.code !== 'GUIDE');
    const unitRows = [1, 2, 3, 4, 5, 6, 7, 8].map((u) => {
      const items = lessons.filter((l) => l.unit === u);
      const taught = items.filter((l) => d.byId[l.id] && d.byId[l.id].status !== 'not_taught').length;
      const graded = items.map((l) => d.byId[l.id]).filter((p) => p && p.grade);
      const gate = items[items.length - 1], gp = gate && d.byId[gate.id];
      const st = gp && gp.strands ? AP_STRANDS.filter((s) => gp.strands[s[0]]).map((s) => s[1] + ' ' + gp.strands[s[0]]).join(', ') : '';
      return '<tr><td><a href="#/apprentices">' + esc(AP_UNITS[u]) + '</a></td><td>' + taught + '/' + items.length + '</td><td>' + (graded.length ? (graded.reduce((a, p) => a + apPts(p.grade), 0) / graded.length).toFixed(1) : '—') + '</td><td>' + (gp && gp.grade ? '<b>' + esc(gp.grade) + '</b>' : '—') + (st ? ' <span class="muted small">(' + esc(st) + ')</span>' : '') + '</td></tr>';
    }).join('');
    const fin = lessons.filter((l) => l.unit === 8 && /^VIII\.[1-4]$/.test(l.code)).map((l) => d.byId[l.id]).filter((p) => p && p.grade);
    let cls = 'Not yet assessed';
    if (fin.length === 4) { const a = fin.reduce((s, p) => s + apPts(p.grade), 0) / 4; cls = (a >= 3.5 ? 'Outstanding' : a >= 2.5 ? 'Exceeds Expectations' : a >= 1.5 ? 'Acceptable' : 'Not yet') + ' (average ' + a.toFixed(2) + ')'; }
    else if (fin.length) cls = fin.length + ' of 4 examination parts graded';
    const taughtAll = lessons.filter((l) => d.byId[l.id] && d.byId[l.id].status !== 'not_taught').length;
    return { html: '<p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/apprentices">Apprentices</a> › Progress</p><div class="paper"><h1>📋 ' + esc(d.sel ? apName(d.sel) + '’s progress' : 'Apprentice progress') + '</h1>' + apPicker(d) + apTabs('progress') + '<p><b>' + taughtAll + '</b> of ' + lessons.length + ' lessons taught. <b>Final classification:</b> ' + esc(cls) + '.</p><div class="table-wrap"><table class="calc appr-table"><thead><tr><th>Unit</th><th>Taught</th><th>Average grade</th><th>Gate lesson</th></tr></thead><tbody>' + unitRows + '</tbody></table></div><p class="muted small">Grades count O = 4, E = 3, A = 2, P = 1, D = 0, T = 0. Record grades on each lesson’s page. The gate is the last lesson of a unit; the final classification uses VIII.1 to VIII.4 only.</p></div>', after: apPickerWire };
  }

  const LESSON_TEMPLATE = `## Introduction
> "Good evening, class. Today we are going to talk about..."

## Practical (if time allows)
- Pair up and try...

## Closing
> "For next class, please..."`;

  const hpRow = (h) => '<div class="hp-row"><input name="hp_q" maxlength="200" placeholder="Question" value="' + esc((h && h.q) || '') + '"><input name="hp_a" maxlength="300" placeholder="Answer" value="' + esc((h && h.a) || '') + '"><input name="hp_p" type="number" min="0" max="100" value="' + esc(String(h && h.p != null ? h.p : 10)) + '" aria-label="House points"><button type="button" class="btn tiny danger" data-hp="del" aria-label="Remove question">✕</button></div>';
  async function viewLessonForm(id) {
    let l = { subject: SUBJECTS[0], year: 1, title: '', body: LESSON_TEMPLATE, shared: false, professor: me.display_name, objectives: '', discussion: '', house_points: [], homework: '', status: 'published' };
    if (id) {
      l = await q(sb.from('lessons').select('*').eq('id', id).single());
      if (!(l.author_id === me.id || l.shared || me.is_owner)) return { html: '<div class="paper narrow"><h1>Not your lesson</h1><p>Only the author can edit this one, unless it is marked as shared.</p><p><a href="#/lessons/' + id + '">Back</a></p></div>' };
    }
    return {
      html: `
        <p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/lessons">Lessons</a> › ${id ? 'Edit' : 'New lesson plan'}</p>
        <form class="paper" id="lessonForm">
          <h1>${id ? 'Edit lesson plan' : 'New lesson plan'}</h1>
          <div class="form-row">
            <label class="field"><span>Subject</span><select name="subject">${SUBJECTS.map((s) => '<option' + (s === l.subject ? ' selected' : '') + '>' + esc(s) + '</option>').join('')}</select></label>
          </div>
          <div class="form-row">
            <label class="field"><span>Professor</span><input name="professor" maxlength="60" value="${esc(l.professor || '')}" placeholder="Who teaches it?"></label>
            <label class="field"><span>Status</span><select name="status"><option value="published"${l.status !== 'draft' ? ' selected' : ''}>Published (members can see it)</option><option value="draft"${l.status === 'draft' ? ' selected' : ''}>Draft (only I can see it)</option></select></label>
          </div>
          <label class="field"><span>Lesson title</span><input name="title" required maxlength="120" value="${esc(l.title)}"></label>
          <label class="field"><span>Lesson objectives</span><textarea name="objectives" rows="3" placeholder="By the end of the lesson, students will…">${esc(l.objectives || '')}</textarea></label>
          <label class="field"><span>Lesson content</span>
            <textarea name="body" id="lessonBody" rows="18">${esc(l.body)}</textarea>
            <small>## heading · - bullet · &gt; professor dialogue · ||hidden answer|| · **bold** · *italic* · --- line</small></label>
          <label class="field"><span>Discussion questions</span><textarea name="discussion" rows="4" placeholder="- What would happen if…?">${esc(l.discussion || '')}</textarea></label>
          <fieldset class="pics"><legend>🏆 House-point questions</legend>
            <div id="hpRows">${(l.house_points || []).map((h) => hpRow(h)).join('')}</div>
            <button type="button" class="btn small ghost" id="hpAdd">＋ Add a question</button></fieldset>
          <label class="field"><span>Homework</span><textarea name="homework" rows="3" placeholder="A foot of parchment on…">${esc(l.homework || '')}</textarea></label>
          <div class="form-row">
            <label class="btn ghost small filebtn">🖼 Add a picture<input type="file" id="lessonPic" accept="image/*" hidden></label>
            <label class="check"><input type="checkbox" name="shared" ${l.shared ? 'checked' : ''}> Shared: any member can edit this plan</label>
          </div>
          <p id="lessonMsg" class="form-msg" role="alert"></p>
          <div class="dialog-actions"><a class="btn ghost" href="#/lessons${id ? '/' + id : ''}">Cancel</a><button class="btn" type="submit">${id ? 'Save changes' : 'Save lesson plan'}</button></div>
        </form>`,
      after() {
        $('#hpAdd').addEventListener('click', () => { $('#hpRows').insertAdjacentHTML('beforeend', hpRow(null)); });
        $('#hpRows').addEventListener('click', (ev) => { const b = ev.target.closest('[data-hp="del"]'); if (b) b.closest('.hp-row').remove(); });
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
          const hp = Array.from(document.querySelectorAll('#hpRows .hp-row')).map((r) => ({ q: r.querySelector('[name=hp_q]').value.trim(), a: r.querySelector('[name=hp_a]').value.trim(), p: Number(r.querySelector('[name=hp_p]').value) || 0 })).filter((h) => h.q);
          const payload = { subject: fd.get('subject'), year: l.year || 1, title: String(fd.get('title')).trim(), body: fd.get('body') || '', shared: fd.get('shared') === 'on',
            professor: String(fd.get('professor') || '').trim(), status: fd.get('status') === 'draft' ? 'draft' : 'published', objectives: fd.get('objectives') || '', discussion: fd.get('discussion') || '', house_points: hp, homework: fd.get('homework') || '' };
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
  const BLOOD = ['Unknown', 'Pure-blood', 'Half-blood', 'Muggle-born', 'Squib'];
  const CHAR_FIELDS = [
    { k: 'name', l: 'Character name', t: 'text', req: true },
    { k: 'images', l: 'Picture', t: 'images', bucket: 'profile-images', max: 1 },
    { k: 'play_role', l: 'Role', t: 'select', o: CHAR_ROLES },
    { k: 'house', l: 'House', t: 'select', o: HOUSES },
    { k: 'year', l: 'Year (if a student)', t: 'text' },
    { k: 'age', l: 'Age', t: 'text' },
    { k: 'birthday', l: 'Birthday', t: 'text' },
    { k: 'blood_status', l: 'Blood status', t: 'select', o: BLOOD },
    { k: 'wand', l: 'Wand (wood, core, length)', t: 'text' },
    { k: 'patronus', l: 'Patronus', t: 'text' },
    { k: 'appearance', l: 'Appearance', t: 'textarea', rows: 3 },
    { k: 'notes', l: 'Backstory and notes', t: 'textarea', rows: 6 }
  ];
  const charRow = (v) => ({ name: v.name, play_role: v.play_role, house: v.house, year: v.year, age: v.age, birthday: v.birthday, blood_status: v.blood_status, wand: v.wand, patronus: v.patronus, appearance: v.appearance, notes: v.notes, image_url: (v.images && v.images[0]) || '' });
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

  const LIB_CATS = ['Academic resources', 'Hogwarts history', 'Wizarding law', 'Magical creatures', 'School rules', 'Magical research', 'Historical documents', 'General reference material', 'The Restricted Section'];
  const LIB_ICON = { 'Academic resources': '🎓', 'Hogwarts history': '🏰', 'Wizarding law': '⚖️', 'Magical creatures': '🐉', 'School rules': '📏', 'Magical research': '🔬', 'Historical documents': '📜', 'General reference material': '📚', 'The Restricted Section': '🗝️' };
  const libCatOf = (e) => (e.category || '').trim() || 'General reference material';
  let libQ = '', libCat = '', libMarksOnly = false;
  async function viewLibrary() {
    const [es, marks] = await Promise.all([
      q(sb.from('library').select('id,title,category,body,shared,images,author_id,created_at,author:profiles!author_id(display_name,avatar_url,house)').order('title')),
      q(sb.from('library_bookmarks').select('entry_id')).catch(() => [])
    ]);
    const marked = new Set(marks.map((m) => m.entry_id));
    const extra = es.map(libCatOf).filter((v, i, a) => LIB_CATS.indexOf(v) < 0 && a.indexOf(v) === i).sort();
    const cats = LIB_CATS.filter((c) => c !== 'The Restricted Section' || can('restricted')).concat(extra);
    const draw = () => {
      const t = libQ.trim().toLowerCase();
      const list = es.filter((e) => (!libCat || libCatOf(e) === libCat) && (!libMarksOnly || marked.has(e.id)) &&
        (!t || (e.title + ' ' + (e.category || '') + ' ' + (e.author ? e.author.display_name : '') + ' ' + e.body).toLowerCase().indexOf(t) >= 0));
      const shelves = {};
      list.forEach((e) => { const k = libCatOf(e); (shelves[k] = shelves[k] || []).push(e); });
      const names = cats.filter((c) => shelves[c]);
      return names.length ? names.map((n) => `
        <section><h2 class="section-title">${LIB_ICON[n] || '📚'} ${esc(n)} <small class="muted">${plural(shelves[n].length, 'page')}</small></h2>
          <div class="lesson-cards">${shelves[n].map((e) => `
            <div class="lcard-wrap"><a class="lcard" href="#/library/${e.id}">
              <span class="kicker">${esc(n)}</span><h3>${esc(e.title)}</h3>
              <span class="byline">${avatar(e.author, 'xs')} ${esc(e.author ? e.author.display_name : 'Someone')}</span>
              <span class="badges">${e.shared ? '<span class="pill">Shared</span>' : ''}${(e.images || []).length ? '<span class="pill gold">' + plural(e.images.length, 'picture') + '</span>' : ''}</span>
            </a><button type="button" class="bm-btn${marked.has(e.id) ? ' on' : ''}" data-action="lib-bookmark" data-id="${e.id}" aria-label="${marked.has(e.id) ? 'Remove bookmark' : 'Bookmark this page'}" title="Bookmark">${marked.has(e.id) ? '🔖' : '🏷️'}</button></div>`).join('')}</div></section>`).join('')
        : (t || libCat || libMarksOnly ? '<p class="empty">Nothing matches. Clear a filter or search.</p>' : '<div class="lib-start"><h2>Start Amara’s shelves</h2><p class="muted">The Library holds the books, papers and references she has gathered: things she has read, copied out or written herself. Nothing has been added yet. Choose a shelf to put the first page on.</p><div class="lib-shelves">' + cats.map((c) => '<a class="lib-shelf" href="#/library/new?cat=' + encodeURIComponent(c) + '"><span aria-hidden="true">' + (LIB_ICON[c] || '📚') + '</span><b>' + esc(c) + '</b><small>＋ First page</small></a>').join('') + '</div></div>');
    };
    const libChips = [['', 'All shelves']].concat(cats.map((c) => [c, (LIB_ICON[c] || '📚') + ' ' + c]));
    return { html: `
      <header class="page-head row"><div><p class="crumbs"><a href="#/rp">Hogwarts RP</a> › The Library</p><h1>📚 The Library</h1><p class="muted">History, law, creatures, research and the rules of the school.</p></div>
        <a class="btn pinkgrad" href="#/library/new">＋ New library page</a></header>
      <div class="filter-panel"><input id="libSearch" class="search-box" type="search" placeholder="🔍 Search the Library by title, shelf or text…" aria-label="Search the Library" value="${esc(libQ)}">
        <div class="chip-row" id="libChips">${libChips.map((c) => '<button type="button" class="chip-f' + (libCat === c[0] ? ' on' : '') + '" data-lcat="' + esc(c[0]) + '">' + esc(c[1]) + '</button>').join('')}<button type="button" class="chip-f${libMarksOnly ? ' on' : ''}" data-lmarks="1">🔖 Bookmarked${marked.size ? ' (' + marked.size + ')' : ''}</button></div></div>
      <div id="libList">${draw()}</div>`,
      after() {
        $('#libSearch').addEventListener('input', (e) => { libQ = e.target.value; $('#libList').innerHTML = draw(); });
        $('#libChips').addEventListener('click', (ev) => {
          const b = ev.target.closest('.chip-f'); if (!b) return;
          if (b.hasAttribute('data-lmarks')) { libMarksOnly = !libMarksOnly; b.classList.toggle('on', libMarksOnly); }
          else { libCat = b.getAttribute('data-lcat'); $('#libChips').querySelectorAll('[data-lcat]').forEach((x) => x.classList.toggle('on', x === b)); }
          $('#libList').innerHTML = draw();
        });
      } };
  }

  async function viewEntry(id) {
    const e = await q(sb.from('library').select('*, author:profiles!author_id(display_name,avatar_url,house)').eq('id', id).single());
    const pics = e.images || [];
    const bm = await q(sb.from('library_bookmarks').select('entry_id').eq('entry_id', e.id)).catch(() => []);
    const isMarked = bm.length > 0;
    return { html: `
      <p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/library">The Library</a> › ${esc(libCatOf(e))}</p>
      <article class="paper">
        <p class="kicker">${LIB_ICON[libCatOf(e)] || '📚'} ${esc(libCatOf(e))}${libCatOf(e) === 'The Restricted Section' ? ' · <span class="pill draft">Restricted</span>' : ''}</p>
        <h1>${esc(e.title)}</h1>
        <p class="byline big">${avatar(e.author, 'sm')} <span>By ${esc(e.author ? e.author.display_name : 'someone')}, ${fmtDate(e.created_at)}
          ${e.shared ? ' · <span class="pill">Shared</span> <span class="muted small">Any member can edit it.</span>' : ''}</span></p>
        <div class="body">${md(e.body)}</div>
        ${pics.length ? '<div class="gallery">' + pics.map((u) => '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('') + '</div>' : ''}
        <div class="lesson-actions">
          <button class="btn ${isMarked ? 'on' : 'ghost'}" data-action="lib-bookmark" data-id="${e.id}" data-stay="1">${isMarked ? '🔖 Bookmarked' : '🏷️ Bookmark'}</button>
          ${canEditEntry(e) ? '<a class="btn ghost" href="#/library/' + e.id + '/edit">Edit</a>' : ''}
          <a class="btn ghost" href="#/library/${e.id}/history">History</a>
          <button class="btn ghost" onclick="window.print()">🖨 Print</button>
          ${canDeleteEntry(e) ? '<button class="btn danger" data-action="delete-entry" data-id="' + e.id + '">Delete</button>' : ''}
        </div>
      </article>
      <p><a href="#/library">← Back to the Library</a></p>` };
  }

  async function viewEntryForm(id) {
    let e = { category: decodeURIComponent((location.hash.split('?cat=')[1] || '').split('&')[0] || ''), title: '', body: '', images: [], shared: false };
    if (id) {
      e = await q(sb.from('library').select('*').eq('id', id).single());
      if (!canEditEntry(e)) return { html: '<div class="paper narrow"><h1>Not your page</h1><p>Only the author can edit this one, unless it is marked as shared.</p><p><a href="#/library/' + id + '">Back</a></p></div>' };
    }
    const shelves = (await q(sb.from('library').select('category'))).map((r) => (r.category || '').trim()).filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i).sort();
    return {
      html: `
        <p class="crumbs"><a href="#/rp">Hogwarts RP</a> › <a href="#/library">The Library</a> › ${id ? 'Edit' : 'New library page'}</p>
        <form class="paper" id="entryForm">
          <h1>${id ? 'Edit library page' : 'New library page'}</h1>
          <div class="form-row">
            <label class="field"><span>Shelf</span><select name="category">${LIB_CATS.filter((c) => c !== 'The Restricted Section' || can('restricted')).concat(shelves.filter((n) => LIB_CATS.indexOf(n) < 0)).map((c) => '<option' + (c === libCatOf(e) ? ' selected' : '') + '>' + esc(c) + '</option>').join('')}</select>
              <small>${can('restricted') ? 'Pages on “The Restricted Section” shelf are hidden from members without that access.' : 'Choose where this page belongs.'}</small></label>
            <label class="field"><span>Title</span><input name="title" required maxlength="120" value="${esc(e.title)}"></label>
          </div>
          <label class="field"><span>Page text</span><textarea name="body" rows="16">${esc(e.body)}</textarea>
            <small>Use ## for a heading, - for a list, **two stars** for bold, &gt; for dialogue, ||text|| for a hidden answer.</small></label>
          <fieldset class="pics"><legend>Pictures (up to ${MAX_PICS})</legend>
            <label class="btn ghost small filebtn">🖼 Add pictures<input type="file" id="entryPics" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden></label>
            <small class="muted">Choose several at once. PNG, JPG, WebP or GIF, up to 5 MB each.</small>
            <div class="thumbs" id="thumbs"></div>
          </fieldset>
          <label class="check box"><input type="checkbox" name="shared" ${e.shared ? 'checked' : ''}> Shared: any member can edit this page. Every change is kept in History.</label>
          <p id="entryMsg" class="form-msg" role="alert"></p>
          <div class="dialog-actions"><a class="btn ghost" href="#/library${id ? '/' + id : ''}">Cancel</a><button class="btn" type="submit">${id ? 'Save changes' : 'Save page'}</button></div>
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

  /* ---------- The Serpents Hour ---------- */
  const SERPENT_ART = `
    <svg class="serpent-art" viewBox="0 0 220 300" width="220" height="300" aria-hidden="true">
      <defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ddc84"/><stop offset="1" stop-color="#0d5a38"/></linearGradient>
        <pattern id="sc" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 7a7 7 0 0 1 14 0" fill="none" stroke="#0a3d27" stroke-width="2"/></pattern></defs>
      <path d="M150 292C40 280 20 230 110 214S200 160 100 140 26 84 120 62" fill="none" stroke="url(#sg)" stroke-width="30" stroke-linecap="round"/>
      <path d="M150 292C40 280 20 230 110 214S200 160 100 140 26 84 120 62" fill="none" stroke="url(#sc)" stroke-width="30" stroke-linecap="round" opacity=".7"/>
      <path d="M150 292C40 280 20 230 110 214S200 160 100 140 26 84 120 62" fill="none" stroke="#9af0c0" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 12" opacity=".7"/>
      <ellipse cx="128" cy="44" rx="30" ry="24" fill="url(#sg)"/><ellipse cx="128" cy="44" rx="30" ry="24" fill="url(#sc)" opacity=".7"/>
      <ellipse cx="118" cy="38" rx="5.5" ry="8" fill="#f2e14a"/><ellipse cx="140" cy="38" rx="5.5" ry="8" fill="#f2e14a"/>
      <ellipse cx="118" cy="38" rx="1.6" ry="7" fill="#06140d"/><ellipse cx="140" cy="38" rx="1.6" ry="7" fill="#06140d"/>
      <path d="M129 66v26M129 92l-8 12M129 92l8 12" stroke="#e0476c" stroke-width="3" fill="none" stroke-linecap="round"/>
    </svg>`;

  const RANK_FIELDS = [
    { k: 'name', l: 'Rank name', t: 'text', req: true },
    { k: 'level', l: 'Level (1 = highest)', t: 'text', req: true },
    { k: 'blurb', l: 'What this rank means', t: 'textarea', rows: 3 },
    { k: 'color', l: 'Tag colour', t: 'color' }
  ];

  async function viewSerpents() {
    let gate = null;
    try { const g = await sb.rpc('serpent_gate_info'); gate = g.error ? null : g.data; } catch (e) { gate = null; }
    if (gate && gate.on && !gate.unlocked) {
      return { html: `
        <section class="serp-lock">
          ${SERPENT_ART}
          <h1>The door is sealed</h1>
          <p class="quiet">Only those who know may enter.</p>
          <form id="gateForm" autocomplete="off">
            <p class="gate-q">${esc(gate.question || 'Speak the word.')}</p>
            <input id="gateAns" name="ans" type="text" placeholder="Your answer…" autocomplete="off" required>
            <p id="gateMsg" class="form-msg" role="alert"></p>
            <button class="btn" type="submit">Speak</button>
          </form>
        </section>`,
        after() {
          $('#gateAns').focus();
          $('#gateForm').addEventListener('submit', async (ev) => {
            ev.preventDefault();
            const msg = $('#gateMsg'), btn = ev.target.querySelector('button'); msg.textContent = ''; btn.disabled = true;
            try {
              const r = await sb.rpc('serpent_try_unlock', { ans: $('#gateAns').value });
              if (r.error) throw r.error;
              if (r.data === true) { toast('The door opens…'); route(); }
              else { msg.textContent = 'The serpents do not know you. Try again.'; btn.disabled = false; }
            } catch (err) { msg.textContent = errMsg(err); btn.disabled = false; }
          });
        } };
    }
    const [ranks, roster, posts, st, people, notices] = await Promise.all([
      q(sb.from('serpent_ranks').select('*').order('level').order('name')),
      q(sb.from('serpent_roster').select('*, player:profiles!player_id(display_name)').order('name')),
      q(sb.from('serpent_posts').select('id,title,body,images,author_id,created_at,author:profiles!author_id(display_name,avatar_url,house)').order('created_at', { ascending: false })),
      q(sb.from('serpent_settings').select('*').eq('id', 1).single()).catch(() => ({ motto: '', code: '' })),
      me.is_owner ? q(sb.from('profiles').select('id,display_name').order('display_name')) : [],
      q(sb.from('serpent_announcements').select('*').order('created_at', { ascending: false }))
    ]);
    const own = me.is_owner;
    const safeColor = (c) => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#2fbf71';
    const pics = (a) => (a && a.length) ? '<div class="post-pics">' + a.map((u) => '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('') + '</div>' : '';
    const tag = (r) => '<span class="rank-tag" style="--rc:' + safeColor(r.color) + '">' + esc(r.name) + '</span>';
    const chip = (c, r) => `
      <div class="chip" style="--cc:${safeColor(c.color)}"><span class="chip-name"><i class="dot"></i>${esc(c.name)}</span>${c.code_name ? '<span class="code-name">aka “' + esc(c.code_name) + '”</span>' : ''}${r ? tag(r) : '<span class="rank-tag" style="--rc:#6f8f7f">Unranked</span>'}
        ${c.player ? '<small>played by ' + esc(c.player.display_name) + '</small>' : ''}
        ${c.notes ? '<p>' + esc(c.notes) + '</p>' : ''}
        ${own ? '<span class="chip-tools"><button class="btn tiny" data-action="edit-serp-char" data-id="' + c.id + '">Edit</button><button class="btn tiny danger" data-action="del-serp-char" data-id="' + c.id + '">Remove</button></span>' : ''}</div>`;

    const tiers = ranks.map((r) => {
      const members = roster.filter((c) => c.rank_id === r.id);
      return `<section class="tier" style="--rc:${safeColor(r.color)}">
        <header class="tier-head"><span class="tier-level">${esc(r.level)}</span><div><h3>${esc(r.name)}</h3>${r.blurb ? '<p>' + esc(r.blurb) + '</p>' : ''}</div>
          ${own ? '<span class="chip-tools"><button class="btn tiny" data-action="edit-rank" data-id="' + r.id + '">Edit</button><button class="btn tiny danger" data-action="del-rank" data-id="' + r.id + '">Delete</button></span>' : ''}</header>
        <div class="chips">${members.length ? members.map((c) => chip(c, r)).join('') : '<p class="quiet">No one holds this rank yet.</p>'}</div></section>`;
    }).join('');
    const unranked = roster.filter((c) => !ranks.some((r) => r.id === c.rank_id));
    const unrankedHtml = unranked.length ? `<section class="tier" style="--rc:#6f8f7f"><header class="tier-head"><span class="tier-level">?</span><div><h3>Unranked</h3></div></header><div class="chips">${unranked.map((c) => chip(c, null)).join('')}</div></section>` : '';

    const whispers = posts.length ? posts.map((p) => `
      <article class="whisper"><header><span class="byline">${avatar(p.author, 'xs')} ${esc(p.author ? p.author.display_name : 'Someone')}</span><span class="when">${fmtDate(p.created_at)}</span></header>
        <h3>${esc(p.title)}</h3><div class="body">${md(p.body)}</div>${pics(p.images)}
        ${(p.author_id === me.id || own) ? '<button class="btn tiny danger" data-action="del-whisper" data-id="' + p.id + '">Delete</button>' : ''}</article>`).join('')
      : '<p class="quiet">The hall is silent. Leave the first whisper.</p>';

    const board = notices.length ? notices.map((a) => `
      <article class="notice"><header><span class="pin">📌</span><h3>${esc(a.title)}</h3><span class="when">${fmtDate(a.created_at)}</span></header>
        <div class="body">${md(a.body)}</div>${pics(a.images)}
        ${own ? '<span class="chip-tools"><button class="btn tiny" data-action="edit-notice" data-id="' + a.id + '">Edit</button><button class="btn tiny danger" data-action="del-notice" data-id="' + a.id + '">Delete</button></span>' : ''}</article>`).join('')
      : '<p class="quiet">Nothing pinned to the board.</p>';

    return {
      html: `
        <section class="serp-hero">
          <div class="serp-hero-text"><p class="serp-eyebrow">Hogwarts · Members only</p>
            <h1>The Serpents Hour</h1>
            <p class="motto">“${esc(st.motto || 'Silence is our oldest spell.')}”</p>
            ${own ? '<button class="btn small" data-action="edit-motto">Change motto</button> <button class="btn small" data-action="edit-gate">' + (gate && gate.on ? '🔒 Secret question' : '🔓 Set a secret question') + '</button>' : ''}</div>
          ${SERPENT_ART}
        </section>

        <section class="serp-section"><div class="serp-head"><h2>Announcement Board</h2>
          ${own ? '<button class="btn small" data-action="add-notice">＋ Post an announcement</button>' : ''}</div>
          <div class="notices">${board}</div></section>

        <section class="serp-section"><div class="serp-head"><h2>The Hierarchy</h2>
          ${own ? '<div><button class="btn small" data-action="add-rank">＋ Add a rank</button> <button class="btn small" data-action="add-serp-char">＋ Add a character</button></div>' : ''}</div>
          <p class="quiet">Ranks and character tags that only exist inside the Hour.</p>
          <div class="tiers">${tiers || '<p class="quiet">No ranks yet.</p>'}${unrankedHtml}</div></section>

        <section class="serp-section"><div class="serp-head"><h2>The Code</h2>${own ? '<button class="btn small" data-action="edit-code">Edit the Code</button>' : ''}</div>
          <div class="code-box body">${md(st.code || '')}</div></section>

        <section class="serp-section"><div class="serp-head"><h2>Whispers</h2><button class="btn small" data-action="add-whisper">＋ Leave a whisper</button></div>
          <div class="whispers">${whispers}</div></section>`,
      ctx: { ranks, roster, people, st, notices, gate }
    };
  }


  /* ---------- Common Room (one per house) ---------- */
  const FOUR = ['Gryffindor', 'Hufflepuff', 'Ravenclaw', 'Slytherin'];
  let crHouse = '';
  async function viewCommonRoom() {
    const own = FOUR.indexOf(me.house) >= 0 ? me.house : '';
    if (!own && !me.is_owner) return { html: '<div class="paper narrow"><h1>🕯️ Common Room</h1><p>You have not been sorted into a house yet. Ask the owner to sort you, and your common room will open.</p></div>' };
    const house = (me.is_owner ? (crHouse || own || 'Gryffindor') : own);
    const posts = await q(sb.from('house_posts').select('id,house,body,images,pinned,author_id,created_at,author:profiles!author_id(display_name,avatar_url,house)').eq('house', house).order('created_at', { ascending: false }));
    const hs = HOUSE_STYLE[house];
    const card = (p) => `<article class="cr-post${p.pinned ? ' pinned' : ''}">
      <header><span class="byline">${avatar(p.author, 'xs')} ${esc(p.author ? p.author.display_name : 'Someone')}</span><span class="when">${p.pinned ? '📌 ' : ''}${fmtDate(p.created_at)}</span></header>
      <div class="body">${md(p.body)}</div>
      ${(p.images || []).length ? '<div class="post-pics">' + p.images.map((u) => '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('') + '</div>' : ''}
      <div class="editbar">${me.is_owner ? '<button class="btn tiny" data-action="pin-post" data-id="' + p.id + '" data-pin="' + (p.pinned ? '' : '1') + '">' + (p.pinned ? 'Unpin' : 'Pin') + '</button>' : ''}${(p.author_id === me.id || me.is_owner) ? '<button class="btn tiny danger" data-action="del-post" data-id="' + p.id + '">Delete</button>' : ''}</div></article>`;
    const pinned = posts.filter((p) => p.pinned), rest = posts.filter((p) => !p.pinned);
    return { html: `
      <section class="cr" style="--ha:${hs.a};--hb:${hs.b}">
        <div class="cr-hero"><div><p class="eyebrow">Hogwarts · ${esc(house)} house only</p><h1>The ${esc(house)} Common Room</h1><p class="cr-sub">${hs.emoji} A warm fire, deep chairs and a noticeboard that is only for you.</p></div><div class="cr-crest">${houseBanner(house, 96)}</div></div>
        ${me.is_owner ? '<div class="chip-row cr-tabs">' + FOUR.map((h) => '<button type="button" class="chip-f' + (h === house ? ' on' : '') + '" data-action="cr-house" data-house="' + h + '">' + HOUSE_STYLE[h].emoji + ' ' + h + '</button>').join('') + '</div>' : ''}
        <div class="mp-title"><h2>📌 Noticeboard</h2><button class="btn small" data-action="add-post" data-house="${house}">＋ Post to the common room</button></div>
        ${pinned.length ? '<div class="cr-list">' + pinned.map(card).join('') + '</div>' : '<p class="quiet">Nothing pinned.</p>'}
        <div class="mp-title"><h2>🔥 By the fire</h2></div>
        <div class="cr-list">${rest.length ? rest.map(card).join('') : '<p class="quiet">It is quiet by the fire. Say something!</p>'}</div>
      </section>` };
  }

  /* ---------- Marauder's Map ---------- */
  const PLACES = {
    'great-hall': { x: 50, y: 11, name: 'The Great Hall' }, classrooms: { x: 17, y: 25, name: 'Classroom Corridor' }, library: { x: 83, y: 25, name: 'The Library' },
    tower: { x: 31, y: 43, name: 'Astronomy Tower' }, 'map-room': { x: 51, y: 44, name: 'The Hidden Passage' }, dungeons: { x: 9, y: 55, name: 'The Dungeons' },
    owlery: { x: 51, y: 65, name: 'The Owlery' }, potions: { x: 19, y: 78, name: 'Spell & Potion Rooms' }, 'common-room': { x: 83, y: 68, name: 'Common Rooms' }, entrance: { x: 51, y: 89, name: 'Entrance Hall' }
  };
  const placeOf = (r) => ({ faculty: 'classrooms', grimoire: 'potions', apothecary: 'potions', character: 'entrance',  common: 'great-hall', lessons: 'classrooms', apprentices: 'potions', notebook: 'potions', apprentice: 'potions', library: 'library', spellbook: 'potions', members: 'entrance', member: 'entrance', diary: 'entrance', commonroom: 'common-room', relations: 'tower', map: 'map-room', diaries: 'owlery', profile: 'owlery', admin: 'owlery', serpents: 'dungeons' }[r] || 'great-hall');
  const M_PATHS = [['great-hall', 'classrooms'], ['great-hall', 'library'], ['great-hall', 'map-room'], ['classrooms', 'tower'], ['classrooms', 'dungeons'], ['tower', 'map-room'], ['dungeons', 'potions'], ['map-room', 'owlery'], ['owlery', 'entrance'], ['entrance', 'potions'], ['entrance', 'common-room'], ['library', 'common-room'], ['owlery', 'common-room'], ['potions', 'owlery']];
  const M_BG = '<svg class="m-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
    M_PATHS.map((e) => { const a = PLACES[e[0]], b = PLACES[e[1]], mx = (a.x + b.x) / 2 + ((a.y - b.y) % 7) * .6, my = (a.y + b.y) / 2 + ((b.x - a.x) % 5) * .5; return '<path class="m-wall" d="M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y + '"/>'; }).join('') +
    M_PATHS.map((e) => { const a = PLACES[e[0]], b = PLACES[e[1]], mx = (a.x + b.x) / 2 + ((a.y - b.y) % 7) * .6, my = (a.y + b.y) / 2 + ((b.x - a.x) % 5) * .5; return '<path class="m-floor" d="M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y + '"/>'; }).join('') +
    M_PATHS.map((e) => { const a = PLACES[e[0]], b = PLACES[e[1]], mx = (a.x + b.x) / 2 + ((a.y - b.y) % 7) * .6, my = (a.y + b.y) / 2 + ((b.x - a.x) % 5) * .5; return '<path class="m-trail" d="M' + a.x + ' ' + a.y + ' L' + b.x + ' ' + b.y + '"/>'; }).join('') + '</svg>' +
    '<svg class="m-compass" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="34" fill="none" stroke="currentColor" stroke-width="1.2"/><circle r="28" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="2 3"/><path d="M0-46 L7 0 L0 46 L-7 0Z M-46 0 L0-7 L46 0 L0 7Z" fill="currentColor" opacity=".85"/><path d="M0-30 L4 0 L0 30 L-4 0Z M-30 0 L0-4 L30 0 L0 4Z" fill="#f1dfb4"/><text y="-37" text-anchor="middle" font-size="11" fill="currentColor" font-family="serif" font-style="italic">N</text></svg>';
  function castleSvg() {
    const T = [[30, 26, 80, 30], [62, 32, 120, 44], [100, 24, 70, 26], [140, 44, 150, 52], [196, 30, 100, 36], [232, 34, 132, 46], [274, 26, 84, 28], [306, 36, 66, 0], [12, 30, 56, 22]];
    const base = 236; let o = '<defs><pattern id="mh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" stroke-width=".8"/></pattern></defs><g fill="#f1dfb4" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">';
    T.forEach((t) => {
      const x = t[0], w = t[1], h = t[2], r = t[3], top = base - h;
      o += '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '"/><rect x="' + (x + w * .62) + '" y="' + top + '" width="' + (w * .38) + '" height="' + h + '" fill="url(#mh)" stroke="none"/>';
      if (r) o += '<polygon points="' + (x - 4) + ',' + top + ' ' + (x + w + 4) + ',' + top + ' ' + (x + w / 2) + ',' + (top - r) + '"/><line x1="' + (x + w / 2) + '" y1="' + (top - r) + '" x2="' + (x + w / 2) + '" y2="' + (top - r - 12) + '"/>';
      else for (let k = 0; k < 4; k++) o += '<rect x="' + (x + 2 + k * (w / 4)) + '" y="' + (top - 6) + '" width="' + (w / 8) + '" height="6"/>';
      for (let k = 1; k < Math.floor(h / 34) + 1; k++) o += '<path d="M' + (x + w * .3) + ' ' + (top + k * 28 + 8) + 'v-9a' + (w * .1) + ' ' + (w * .1) + ' 0 0 1 ' + (w * .2) + ' 0v9z" fill="currentColor" stroke="none"/>';
    });
    o += '<rect x="8" y="' + (base - 34) + '" width="376" height="34"/><path d="M178 ' + base + 'v-24a14 14 0 0 1 28 0v24z" fill="currentColor"/>';
    for (let k = 0; k < 23; k++) o += '<rect x="' + (10 + k * 16.4) + '" y="' + (base - 40) + '" width="8" height="6"/>';
    return o + '</g>';
  }
  const M_CASTLE = '<svg class="m-castle" viewBox="0 0 392 252" aria-hidden="true" focusable="false">' + castleSvg() + '</svg>';
  const M_BANNER = (t) => '<svg class="m-banner" viewBox="0 0 280 64" aria-hidden="true"><g stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><polygon points="4,24 34,24 34,56 4,56 18,40" fill="#e3c88a"/><polygon points="276,24 246,24 246,56 276,56 262,40" fill="#e3c88a"/><path d="M34 24 Q140 10 246 24 V50 Q140 36 34 50Z" fill="#f1dfb4"/><path d="M34 50 L46 62 L46 50Z M246 50 L234 62 L234 50Z" fill="#c9a566"/></g><text x="140" y="38" text-anchor="middle" font-size="19" font-family="Georgia,serif" font-style="italic" fill="currentColor" letter-spacing="1.5">' + esc(t) + '</text></svg>';
  const M_SWIRL = '<svg class="m-corner" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3C28 3 42 10 44 34M3 3C3 28 10 42 34 44M12 12C26 12 32 18 32 32M12 12C12 26 18 32 32 32"/><circle cx="36" cy="36" r="3" fill="currentColor"/></g></svg>';
  const M_FEET = '<svg class="m-feet" viewBox="0 0 34 22" aria-hidden="true"><g fill="currentColor"><ellipse cx="9" cy="14" rx="3.4" ry="5.2" transform="rotate(-14 9 14)"/><ellipse cx="9" cy="6.4" rx="2.5" ry="2.6"/><ellipse cx="25" cy="9" rx="3.4" ry="5.2" transform="rotate(14 25 9)"/><ellipse cx="25" cy="1.6" rx="2.5" ry="2.2"/></g></svg>';
  let pingTimer = null, curPlace = '';
  async function ping(place) {
    return;
    if (place) curPlace = place;
    if (!me || !curPlace || !can('map')) return;
    try { await sb.from('presence').upsert({ user_id: me.id, place: curPlace, seen_at: new Date().toISOString() }); } catch (e) { /* ignore */ }
  }
  const coverArt = () => '<span class="m-blot" aria-hidden="true"></span>' + M_CASTLE.replace('class="m-castle"', 'class="m-castle cover"') + M_BANNER('Hogwarts').replace('class="m-banner"', 'class="m-banner flag"') + '<div class="m-plate"><i>The</i><b>Marauder’s</b><b>Map</b></div>';
  async function viewMap() {
    let here = [];
    try { here = await q(sb.from('presence').select('user_id,place,seen_at,who:profiles!user_id(display_name,house,status_line)').gt('seen_at', new Date(Date.now() - 3 * 60000).toISOString())); } catch (e) { here = []; }
    const draw = (rows) => {
      const byPlace = {};
      rows.forEach((r) => { (byPlace[r.place] = byPlace[r.place] || []).push(r); });
      return M_CASTLE + M_BG + Object.keys(PLACES).map((k) => {
        const p = PLACES[k], folk = byPlace[k] || [];
        return '<div class="m-room' + (folk.length ? ' busy' : '') + '" style="left:' + p.x + '%;top:' + p.y + '%"><span class="m-name">' + esc(p.name) + '</span>' +
          folk.map((r, i) => '<span class="m-foot" style="--i:' + i + '"><span class="steps" aria-hidden="true">' + M_FEET + '</span><b>' + esc(r.who ? r.who.display_name : 'Someone') + '</b>' + (r.who && r.who.status_line ? '<small>' + esc(r.who.status_line) + '</small>' : '') + '</span>').join('') + '</div>';
      }).join('');
    };
    return { html: `
      <section class="maraud" id="maraud">
        <div class="m-fold" id="mFold">
          <div class="m-half l"><div class="m-art">${coverArt()}</div></div>
          <div class="m-half r"><div class="m-art">${coverArt()}</div></div>
          <div class="m-ui"><p class="m-swear" id="mSwear">I solemnly swear that I am up to no good.</p>
            <button class="btn" id="mOpen">Unfold the map</button></div>
        </div>
        <div class="m-map" id="mMap" hidden>
          ${M_SWIRL.replace('class="m-corner"', 'class="m-corner tl"')}${M_SWIRL.replace('class="m-corner"', 'class="m-corner tr"')}${M_SWIRL.replace('class="m-corner"', 'class="m-corner bl"')}${M_SWIRL.replace('class="m-corner"', 'class="m-corner br"')}
          ${M_BANNER('Hogwarts · 1890')}
          <h1 class="m-title">The Marauder's Map</h1>
          <p class="m-sub">Every corridor of the castle, and everyone walking them.</p>
          <div class="m-scroll"><div class="m-board" id="mBoard">${draw(here)}<p class="m-empty" ${here.length ? 'hidden' : ''}>No footprints yet. Everyone is hiding.</p></div></div>
          <button class="btn ghost" id="mClose">Mischief managed.</button>
        </div>
      </section>`,
      after() {
        const root = $('#maraud');
        const fold = $('#mFold'); let openTimer = null;
        const still = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
        $('#mOpen').addEventListener('click', () => {
          root.classList.add('open'); $('#mMap').hidden = false; Sound.shuffle();
          if (still()) { fold.hidden = true; return; }
          fold.classList.add('opening');
          openTimer = setTimeout(() => { fold.hidden = true; }, 1300);
        });
        $('#mClose').addEventListener('click', () => { clearTimeout(openTimer); root.classList.remove('open'); $('#mMap').hidden = true; fold.classList.remove('opening'); fold.hidden = false; });
        const timer = setInterval(async () => {
          if (!document.body.contains(root)) { clearInterval(timer); return; }
          try {
            await ping();
            const rows = await q(sb.from('presence').select('user_id,place,seen_at,who:profiles!user_id(display_name,house)').gt('seen_at', new Date(Date.now() - 3 * 60000).toISOString()));
            $('#mBoard').innerHTML = draw(rows) + '<p class="m-empty" ' + (rows.length ? 'hidden' : '') + '>No footprints yet. Everyone is hiding.</p>';
          } catch (e) { /* ignore */ }
        }, 20000);
      } };
  }

  /* ---------- Bonds (relationship chart) ---------- */
  const BOND_KINDS = { Parent: '#f6c6d6', Partner: '#f08cb8', Sibling: '#d98a3d', Family: '#e0a423', Friend: '#3d9a6b', Crush: '#ff9fc6', Rival: '#e8c04a', Enemy: '#c0455a', Mentor: '#6f7be0', Other: '#a695b5' };
  let bondFilter = '';
  async function viewBonds() {
    let people = await q(sb.from('bond_people').select('*').eq('owner_id', me.id).order('created_at'));
    if (!people.some((p) => p.is_self)) {
      try { const self = await q(sb.from('bond_people').insert({ name: OWNER_NAME, description: 'That is me.', is_self: true }).select().single()); people = [Object.assign({ name: OWNER_NAME, description: 'That is me.', is_self: true }, self)].concat(people); } catch (e) { /* ignore */ }
    }
    const [allLinks, diaryAll, lessonsAll] = await Promise.all([q(sb.from('bond_links').select('*').eq('owner_id', me.id).order('created_at')), q(sb.from('diary_entries').select('id,title,body,entry_date,entry_no')).catch(() => []), q(sb.from('apprentice_lessons').select('id,code,title,body,student_body')).catch(() => [])]);
    const byId = {}; people.forEach((c) => { byId[c.id] = c; });
    const mentionRe = (n) => new RegExp('(^|[^\\w])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w])');
    const mentions = people.filter((p) => !p.is_self && p.name && p.name.length > 2).map((p) => { const re = mentionRe(p.name); return [p, diaryAll.filter((d) => re.test((d.title || '') + ' ' + (d.body || ''))), lessonsAll.filter((l) => re.test((l.title || '') + ' ' + (l.body || '') + ' ' + (l.student_body || '')))]; }).filter((m) => m[1].length || m[2].length);
    const mentionHtml = mentions.length ? '<section class="paper bond-ment"><h2>Where they appear</h2><p class="muted">Diary entries and apprenticeship lessons that mention each person by name.</p><dl>' + mentions.map((m) => '<dt>' + esc(m[0].name) + '</dt><dd>' + m[1].map((d) => '<a class="pill" href="#/diary/' + d.id + '">📔 ' + esc((d.entry_no ? String(d.entry_no).padStart(3, '0') + ' · ' : '') + (d.title || 'Untitled')) + '</a>').join(' ') + ' ' + m[2].map((l) => '<a class="pill gold" href="#/apprentices/' + l.id + '">⚗ ' + esc(l.code) + '</a>').join(' ') + '</dd>').join('') + '</dl></section>' : '';
    const list = allLinks.filter((b) => byId[b.a] && byId[b.b] && (!bondFilter || b.kind === bondFilter));
    /* ---- family-tree layout: generations in rows, partners side by side, children under their parents ---- */
    const S = Math.max(1, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16);
    const CW = Math.round(210 * S), CH0 = Math.round(96 * S), HG = Math.round(36 * S), PG = Math.round(30 * S), VG = Math.round(120 * S), M = Math.round(36 * S), TOP = Math.round(84 * S);
    const idx = {}; people.forEach((p, i) => { idx[p.id] = i; });
    const struct = list.filter((b) => b.kind === 'Parent' || b.kind === 'Partner' || b.kind === 'Sibling');
    const inTree = new Set(), gen = {}, parentsOf = {};
    people.forEach((p) => { gen[p.id] = 0; parentsOf[p.id] = []; });
    struct.forEach((b) => { inTree.add(b.a); inTree.add(b.b); if (b.kind === 'Parent') parentsOf[b.b].push(b.a); });
    for (let it = 0; it < 80; it++) {
      let ch = false;
      struct.forEach((b) => {
        if (b.kind === 'Parent') { if (gen[b.b] < gen[b.a] + 1 && gen[b.a] < people.length) { gen[b.b] = gen[b.a] + 1; ch = true; } }
        else { const m = Math.max(gen[b.a], gen[b.b]); if (gen[b.a] !== m || gen[b.b] !== m) { gen[b.a] = gen[b.b] = m; ch = true; } }
      });
      if (!ch) break;
    }
    const maxGen = inTree.size ? Math.max.apply(null, Array.from(inTree).map((id) => gen[id])) : -1;
    /* who is who, from Amara's point of view */
    const me0 = (people.find((p) => p.is_self) || {}).id, role = {};
    if (me0) {
      const par = (id) => parentsOf[id] || [], kidsOf = (id) => people.filter((p) => par(p.id).indexOf(id) >= 0).map((p) => p.id);
      role[me0] = 'You';
      par(me0).forEach((a) => { role[a] = role[a] || 'Parent'; par(a).forEach((g) => { role[g] = role[g] || 'Grandparent'; par(g).forEach((gg) => { role[gg] = role[gg] || 'Great-grandparent'; }); }); });
      par(me0).forEach((a) => kidsOf(a).forEach((sb2) => { if (sb2 !== me0) role[sb2] = role[sb2] || 'Sibling'; }));
      par(me0).forEach((a) => par(a).forEach((g) => kidsOf(g).forEach((u) => { if (par(me0).indexOf(u) < 0) role[u] = role[u] || 'Aunt / Uncle'; })));
      kidsOf(me0).forEach((c) => { role[c] = role[c] || 'Child'; });
      struct.forEach((b) => { if (b.kind === 'Partner') { if (b.a === me0) role[b.b] = role[b.b] || 'Partner'; if (b.b === me0) role[b.a] = role[b.a] || 'Partner'; } });
    }
    const estH = (n) => {
      const fs = 16 * S, w = CW - 24 * S;
      const lines = (t, em, f) => Math.max(1, Math.ceil(String(t || '').length * em * f / w));
      return Math.round(12 * S + 30 * S + lines(n.name, 0.62, fs) * 19 * S + (role[n.id] ? 20 * S : 0) + (n.description ? lines(n.description, 0.56, 11.7 * S) * 15 * S + 4 * S : 0) + 10 * S);
    };
    const rows = {}; people.forEach((p) => { const g = inTree.has(p.id) ? gen[p.id] : maxGen + 1; (rows[g] = rows[g] || []).push(p); });
    const gKeys = Object.keys(rows).map(Number).sort((a, b) => a - b), rowH = {}, rowY = {};
    gKeys.forEach((g) => { rowH[g] = Math.max.apply(null, rows[g].map(estH).concat([CH0])); });
    let yy = TOP; gKeys.forEach((g) => { rowY[g] = yy; yy += rowH[g] + VG; });
    const pos = {}; let canvasW = 0;
    gKeys.forEach((g) => {
      const row = rows[g], uf = {}; row.forEach((p) => { uf[p.id] = p.id; });
      const find = (x) => (uf[x] === x ? x : (uf[x] = find(uf[x])));
      if (inTree.has(row[0].id)) struct.forEach((b) => { if (b.kind === 'Partner' && uf[b.a] !== undefined && uf[b.b] !== undefined) uf[find(b.a)] = find(b.b); });
      const groups = {}; row.forEach((p) => { (groups[find(p.id)] = groups[find(p.id)] || []).push(p); });
      const gl = Object.keys(groups).map((k) => {
        const mem = groups[k].sort((a, b) => idx[a.id] - idx[b.id]);
        const ps = []; mem.forEach((m) => parentsOf[m.id].forEach((pid) => { if (pos[pid]) ps.push(pos[pid].x + CW / 2); }));
        return { mem, want: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null, order: idx[mem[0].id] };
      }).sort((a, b) => (a.want === null ? 1e9 + a.order : a.want) - (b.want === null ? 1e9 + b.order : b.want));
      let cursor = M;
      gl.forEach((grp) => {
        const w = grp.mem.length * CW + (grp.mem.length - 1) * PG;
        const left = grp.want !== null ? Math.max(cursor, grp.want - w / 2) : cursor;
        grp.mem.forEach((m, k) => { pos[m.id] = { x: left + k * (CW + PG), y: rowY[g], h: rowH[g] }; });
        cursor = left + w + HG;
      });
      canvasW = Math.max(canvasW, cursor - HG + M);
    });
    const canvasH = yy - VG + M;
    let under = '', over = '';
    const col = (k) => BOND_KINDS[k] || BOND_KINDS.Other;
    const pathLabel = (x, y, t, c) => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="ft-lab" text-anchor="middle" fill="' + c + '">' + esc(t) + '</text>';
    const adj = (a, b) => pos[a].y === pos[b].y && Math.abs(Math.abs(pos[a].x - pos[b].x) - (CW + PG)) < 1;
    const coupleKey = {};
    list.forEach((b) => {
      if (b.kind === 'Parent') return;
      const A = pos[b.a], B = pos[b.b]; if (!A || !B) return;
      if (b.kind === 'Partner' && adj(b.a, b.b)) {
        const L = A.x < B.x ? A : B, R = A.x < B.x ? B : A, y = L.y + L.h / 2;
        coupleKey[[b.a, b.b].sort().join('-')] = (L.x + CW + R.x) / 2;
        under += '<line x1="' + (L.x + CW) + '" y1="' + y + '" x2="' + R.x + '" y2="' + y + '" stroke="' + col('Partner') + '" stroke-width="4" stroke-linecap="round"/>';
        over += '<text x="' + ((L.x + CW + R.x) / 2) + '" y="' + (y + 6) + '" text-anchor="middle" class="ft-heart">♥</text>';
        return;
      }
      const c = col(b.kind), ax = A.x + CW / 2, bx = B.x + CW / 2;
      if (A.y === B.y) {
        const dx = Math.abs(bx - ax), h = 34 + dx * 0.1, mx = (ax + bx) / 2, ty = A.y;
        under += '<path d="M' + ax + ' ' + ty + ' Q' + mx + ' ' + (ty - h * 2 + 6) + ' ' + bx + ' ' + ty + '" fill="none" stroke="' + c + '" stroke-width="3" stroke-dasharray="' + (b.kind === 'Sibling' ? '' : '7 6') + '" stroke-linecap="round"><title>' + esc(byId[b.a].name + ' · ' + b.kind + ' · ' + byId[b.b].name + (b.note ? ' · ' + b.note : '')) + '</title></path>';
        over += pathLabel(mx, ty - h - 2, b.kind, c);
      } else {
        const ay = A.y + A.h / 2, by = B.y + B.h / 2;
        under += '<line x1="' + ax + '" y1="' + ay + '" x2="' + bx + '" y2="' + by + '" stroke="' + c + '" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"><title>' + esc(byId[b.a].name + ' · ' + b.kind + ' · ' + byId[b.b].name) + '</title></line>';
        over += pathLabel((ax + bx) / 2, (ay + by) / 2 - 8, b.kind, c);
      }
    });
    const fam = {};
    list.filter((b) => b.kind === 'Parent').forEach((b) => { const k = parentsOf[b.b].slice().sort().join('-'); (fam[k] = fam[k] || { ps: parentsOf[b.b].slice(), kids: {} }).kids[b.b] = 1; });
    const lc = col('Parent');
    Object.keys(fam).forEach((k) => {
      const f = fam[k], ps = f.ps.filter((id) => pos[id]), kids = Object.keys(f.kids).map(Number).filter((id) => pos[id]); if (!ps.length || !kids.length) return;
      const busY = Math.min.apply(null, kids.map((id) => pos[id].y)) - VG / 2;
      const stubs = []; const used = {};
      if (ps.length === 2 && coupleKey[ps.slice().sort().join('-')] !== undefined) stubs.push([coupleKey[ps.slice().sort().join('-')], pos[ps[0]].y + pos[ps[0]].h / 2]);
      else ps.forEach((id) => stubs.push([pos[id].x + CW / 2, pos[id].y + pos[id].h]));
      const xs = stubs.map((s) => s[0]).concat(kids.map((id) => pos[id].x + CW / 2));
      let d = 'M' + Math.min.apply(null, xs) + ' ' + busY + ' H' + Math.max.apply(null, xs);
      stubs.forEach((s) => { d += ' M' + s[0] + ' ' + s[1] + ' V' + busY; });
      kids.forEach((id) => { d += ' M' + (pos[id].x + CW / 2) + ' ' + busY + ' V' + pos[id].y; });
      under += '<path d="' + d + '" fill="none" stroke="' + lc + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    const cards = people.map((n) => { const p = pos[n.id];
      return '<button type="button" class="ft-card bond-node' + (n.is_self ? ' me' : '') + (role[n.id] === 'Parent' ? ' is-parent' : '') + '" data-action="edit-person" data-id="' + n.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + CW + 'px;height:' + p.h + 'px"><span class="ft-av">' + esc((n.name || '?').charAt(0).toUpperCase()) + '</span><b class="ft-name">' + esc(n.name) + '</b>' + (role[n.id] && role[n.id] !== 'You' ? '<span class="ft-role r-' + role[n.id].replace(/[^a-z]/gi, '').toLowerCase() + '">' + esc(role[n.id] === 'Parent' ? 'Amara’s parent' : role[n.id]) + '</span>' : '') + (n.description ? '<small class="ft-desc">' + esc(n.description) + '</small>' : '') + '</button>'; }).join('');
    const looseLabel = people.some((p) => !inTree.has(p.id)) && inTree.size ? '<text x="' + M + '" y="' + (rowY[maxGen + 1] - 14) + '" class="ft-row-lab">Everyone else</text>' : '';
    return { html: `
      <header class="page-head row"><div><h1>🕸️ Bonds</h1><p class="muted">A family tree and web of everyone in Amara’s life. Tap a person to edit them.${mentions.length ? ' <a href="#bondMent">Where they appear in the diary and lessons ↓</a>' : ''}</p></div>
        <span class="head-btns"><button class="btn ghost" data-action="add-person">＋ Add a person</button> <button class="btn" data-action="add-bond">＋ Add a bond</button></span></header>
      <div class="filter-panel"><div class="chip-row"><button type="button" class="chip-f${bondFilter ? '' : ' on'}" data-action="bond-filter" data-kind="">All bonds</button>${Object.keys(BOND_KINDS).map((k) => '<button type="button" class="chip-f' + (bondFilter === k ? ' on' : '') + '" data-action="bond-filter" data-kind="' + k + '"><i class="kdot" style="--k:' + BOND_KINDS[k] + '"></i>' + k + '</button>').join('')}</div>
        <p class="muted small">Tip: use <b>Parent</b> (first person is the parent of the second) and <b>Partner</b> to build the tree. Other kinds are drawn as dashed lines.</p></div>
      <div class="ft-wrap">${people.length > 1 ? '<div class="ft-canvas" style="width:' + Math.max(canvasW, 640) + 'px;height:' + canvasH + 'px"><svg class="ft-svg bond-svg" width="' + Math.max(canvasW, 640) + '" height="' + canvasH + '" role="img" aria-label="Family tree and relationship chart">' + looseLabel + under + over + '</svg>' + cards + '</div>' : '<p class="empty">Add a person, then a bond, to start the tree.</p>'}</div>
      <section class="cc-card"><h2>People</h2><ul class="bond-list people-list">${people.length ? people.map((p) => '<li><b>' + esc(p.name) + '</b>' + (p.is_self ? ' <span class="pill gold">you</span>' : '') + (p.description ? ' <span class="muted">· ' + esc(p.description) + '</span>' : '') + ' <button class="btn tiny ghost" data-action="edit-person" data-id="' + p.id + '">Edit</button>' + (p.is_self ? '' : ' <button class="btn tiny danger" data-action="del-person" data-id="' + p.id + '">Remove</button>') + '</li>').join('') : '<li class="muted">No one yet.</li>'}</ul></section>
      <section class="cc-card"><h2>Bonds</h2><ul class="bond-list">${list.length ? list.map((e) => '<li><b>' + esc(byId[e.a].name) + '</b> <span class="kpill" style="--k:' + col(e.kind) + '">' + esc(e.kind === 'Parent' ? 'parent of' : e.kind) + '</span> <b>' + esc(byId[e.b].name) + '</b>' + (e.note ? ' <span class="muted">· ' + esc(e.note) + '</span>' : '') + ' <button class="btn tiny danger" data-action="del-bond" data-id="' + e.id + '">Remove</button></li>').join('') : '<li class="muted">No bonds yet. Add one above.</li>'}</ul></section>${mentionHtml.replace('<section class="paper bond-ment">', '<section class="cc-card bond-ment" id="bondMent">')}`,
      ctx: { people, links: allLinks } };
  }

  /* ---------- Spell and potion books ---------- */
  let sbKind = 'Spell', sbQ = '';
  const DIFFS = ['Beginner', 'Intermediate', 'Advanced', 'Master'];
  /* =================================================================
     The Grimoire: spell compendium (spells only; potions live in the Apothecary)
  ================================================================= */
  const GRIM_CATS = ['Charms', 'Defensive spells', 'Offensive spells', 'Transfiguration', 'Healing magic', 'Utility spells', 'Counter-spells', 'Forbidden magic', 'Ancient magic'];
  const GRIM_ICON = { 'Charms': '✨', 'Defensive spells': '🛡️', 'Offensive spells': '⚡', 'Transfiguration': '🪄', 'Healing magic': '💚', 'Utility spells': '🔧', 'Counter-spells': '🔄', 'Forbidden magic': '☠️', 'Ancient magic': '🗿' };
  const MASTERY = ['Learning', 'Practising', 'Proficient', 'Mastered'];
  const MASTERY_ICON = { Learning: '🌱', Practising: '📖', Proficient: '⭐', Mastered: '👑' };
  const gCat = (x) => (x.category || '').trim() || 'Utility spells';
  const gf = { q: '', cat: '', subj: '', year: '', origin: '', marks: false, mine: false };

  async function grimData() {
    const [spells, marks, mine] = await Promise.all([
      q(sb.from('spells').select('*, author:profiles!author_id(display_name)').eq('kind', 'Spell').order('name')),
      q(sb.from('spell_bookmarks').select('spell_id')).catch(() => []),
      q(sb.from('characters').select('id,name,house').eq('owner_id', me.id).order('created_at')).catch(() => [])
    ]);
    let mastery = [];
    if (mine.length) { try { mastery = await q(sb.from('spell_mastery').select('character_id,spell_id,level').in('character_id', mine.map((c) => c.id))); } catch (e) { mastery = []; } }
    return { spells, marked: new Set(marks.map((m) => m.spell_id)), mine, mastery };
  }
  const bestMastery = (mastery, spellId) => mastery.filter((m) => m.spell_id === spellId).map((m) => MASTERY.indexOf(m.level)).reduce((a, b) => Math.max(a, b), -1);

  async function viewGrimoire() {
    const { spells, marked, mine, mastery } = await grimData();
    const extra = spells.map(gCat).filter((v, i, a) => GRIM_CATS.indexOf(v) < 0 && a.indexOf(v) === i).sort();
    const cats = GRIM_CATS.concat(extra);
    const match = (x) => {
      const t = gf.q.trim().toLowerCase();
      if (gf.cat && gCat(x) !== gf.cat) return false;
      if (gf.subj && x.subject !== gf.subj) return false;
      if (gf.year && x.year_required != null && x.year_required > Number(gf.year)) return false;
      if (gf.origin && x.origin !== gf.origin) return false;
      if (gf.marks && !marked.has(x.id)) return false;
      if (gf.mine && bestMastery(mastery, x.id) < 0) return false;
      return !t || [x.name, x.incantation, x.pronunciation, x.effect, x.description, x.subject, gCat(x)].join(' ').toLowerCase().indexOf(t) >= 0;
    };
    const draw = () => {
      const list = spells.filter(match);
      if (!list.length) return '<p class="empty">' + (spells.length ? 'No spells match. Clear a filter or search.' : 'The Grimoire is empty. Write the first spell!') + '</p>';
      return cats.filter((c) => list.some((x) => gCat(x) === c)).map((c) => `
        <section><h2 class="section-title">${GRIM_ICON[c] || '✨'} ${esc(c)} <small class="muted">${plural(list.filter((x) => gCat(x) === c).length, 'spell')}</small></h2>
          <div class="g-grid">${list.filter((x) => gCat(x) === c).map((x) => { const bm = bestMastery(mastery, x.id); return `
            <div class="gcard-wrap"><a class="gcard" href="#/grimoire/${x.id}">
              <span class="g-name">${esc(x.name)}</span>
              ${x.incantation ? '<span class="g-words">' + esc(x.incantation) + (x.pronunciation ? ' <small>(' + esc(x.pronunciation) + ')</small>' : '') + '</span>' : ''}
              ${x.effect ? '<span class="g-effect">' + esc(x.effect) + '</span>' : ''}
              <span class="g-tags">${x.year_required ? '<span class="pill">Year ' + x.year_required + '</span>' : ''}${x.difficulty ? '<span class="pill gold">' + esc(x.difficulty) + '</span>' : ''}${x.origin === 'Custom' ? '<span class="pill custom">✦ RP original</span>' : ''}${bm >= 0 ? '<span class="pill mastery">' + MASTERY_ICON[MASTERY[bm]] + ' ' + MASTERY[bm] + '</span>' : ''}</span>
            </a><button type="button" class="bm-btn${marked.has(x.id) ? ' on' : ''}" data-action="spell-bookmark" data-id="${x.id}" aria-label="${marked.has(x.id) ? 'Remove bookmark' : 'Bookmark this spell'}" title="Bookmark">${marked.has(x.id) ? '🔖' : '🏷️'}</button></div>`; }).join('')}</div></section>`).join('');
    };
    const chip = (attrs, on, label) => '<button type="button" class="chip-f' + (on ? ' on' : '') + '" ' + attrs + '>' + label + '</button>';
    return { html: `
      <section class="hub hub-grim"><div class="hub-art" aria-hidden="true"><span>📖</span><span>✨</span><span>🪄</span><span>🔮</span></div>
        <p class="eyebrow">✦ Hogwarts · 1890</p><h1>The Grimoire</h1>
        <p class="hub-sub">Every spell of the castle, with the words, the wand work and the year you may learn it. Spells here can be canon or entirely our own.</p>
        ${(() => { const sp = spells.filter((x) => x.kind !== 'Potion'); const lv = sp.map((x) => bestMastery(mastery, x.id)); return sp.length ? '<p class="g-mastery" aria-label="Amara’s mastery">' + MASTERY.map((m, i) => '<span class="pill">' + MASTERY_ICON[m] + ' ' + lv.filter((v) => v === i).length + ' ' + m.toLowerCase() + '</span>').join(' ') + ' <span class="pill">' + lv.filter((v) => v < 0).length + ' not started</span></p><div class="g-mbar" role="img" aria-label="' + lv.filter((v) => v === 3).length + ' of ' + sp.length + ' mastered">' + MASTERY.map((m, i) => '<i class="m' + i + '" style="width:' + (lv.filter((v) => v === i).length / sp.length * 100) + '%"></i>').join('') + '</div>' : ''; })()}
        <p><button class="btn" data-action="add-gspell">＋ Write a spell</button></p></section>
      <div class="filter-panel" id="gFilters">
        <input id="gSearch" class="search-box" type="search" placeholder="🔍 Search spells, words or effects…" aria-label="Search the Grimoire" value="${esc(gf.q)}">
        <div class="chip-row">${chip('data-g="cat" data-val=""', !gf.cat, 'All types')}${cats.map((c) => chip('data-g="cat" data-val="' + esc(c) + '"', gf.cat === c, (GRIM_ICON[c] || '✨') + ' ' + esc(c))).join('')}</div>
        <div class="g-selects">
          <label class="teacher-pick"><span>Subject</span><select id="gSubj"><option value="">Any</option>${SUBJECTS.map((s) => '<option' + (gf.subj === s ? ' selected' : '') + '>' + esc(s) + '</option>').join('')}</select></label>
          <label class="teacher-pick"><span>Learnable by</span><select id="gYear"><option value="">Any year</option>${YEARS.map((y) => '<option value="' + y + '"' + (gf.year === String(y) ? ' selected' : '') + '>Year ' + y + '</option>').join('')}</select></label>
          ${chip('data-g="origin" data-val=""', !gf.origin, 'Canon + RP original')}${chip('data-g="origin" data-val="Canon"', gf.origin === 'Canon', 'Canon')}${chip('data-g="origin" data-val="Custom"', gf.origin === 'Custom', '✦ RP original')}
          ${chip('data-g="marks"', gf.marks, '🔖 Bookmarked' + (marked.size ? ' (' + marked.size + ')' : ''))}${mine.length ? chip('data-g="mine"', gf.mine, '👑 My spell list') : ''}
        </div></div>
      <div id="gList">${draw()}</div>`,
      ctx: { spells },
      after() {
        const redraw = () => { $('#gList').innerHTML = draw(); };
        $('#gSearch').addEventListener('input', (e) => { gf.q = e.target.value; redraw(); });
        $('#gSubj').addEventListener('change', (e) => { gf.subj = e.target.value; redraw(); });
        $('#gYear').addEventListener('change', (e) => { gf.year = e.target.value; redraw(); });
        $('#gFilters').addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-g]'); if (!b) return;
          const k = b.getAttribute('data-g');
          if (k === 'marks' || k === 'mine') { gf[k] = !gf[k]; b.classList.toggle('on', gf[k]); }
          else { gf[k] = b.getAttribute('data-val'); document.querySelectorAll('#gFilters [data-g="' + k + '"]').forEach((x) => x.classList.toggle('on', x === b)); }
          redraw();
        });
      } };
  }

  async function viewSpell(id) {
    let x;
    try { x = await q(sb.from('spells').select('*, author:profiles!author_id(display_name)').eq('id', id).single()); } catch (e) { return { html: '<div class="paper narrow"><h1>Spell not found</h1><p><a href="#/grimoire">Back to the Grimoire</a></p></div>' }; }
    const [bm, mine] = await Promise.all([
      q(sb.from('spell_bookmarks').select('spell_id').eq('spell_id', x.id)).catch(() => []),
      q(sb.from('characters').select('id,name,house').eq('owner_id', me.id).order('created_at')).catch(() => [])
    ]);
    let mastery = [];
    if (mine.length) { try { mastery = await q(sb.from('spell_mastery').select('character_id,level').eq('spell_id', x.id)); } catch (e) { mastery = []; } }
    const isMarked = bm.length > 0, canEdit = x.author_id === me.id || x.shared || me.is_owner, canDel = x.author_id === me.id || me.is_owner;
    const sec = (t, v, ico) => v ? '<section class="les-sec"><h2>' + ico + ' ' + t + '</h2><div class="body">' + md(v) + '</div></section>' : '';
    const facts = [['Classification', gCat(x)], ['Required year', x.year_required ? 'Year ' + x.year_required : 'Any year'], ['Associated subject', x.subject], ['Difficulty', x.difficulty], ['Origin', x.origin === 'Custom' ? 'Made up for our roleplay' : 'Canon']].filter((r) => r[1]);
    return { html: `
      <p class="crumbs"><a href="#/grimoire">The Grimoire</a> › ${esc(gCat(x))}</p>
      <article class="paper spell-page">
        <p class="kicker">${GRIM_ICON[gCat(x)] || '✨'} ${esc(gCat(x))}${x.origin === 'Custom' ? ' · <span class="pill custom">✦ RP original spell</span>' : ''}</p>
        <h1>${esc(x.name)}</h1>
        ${x.incantation ? '<p class="spell-words">' + esc(x.incantation) + '</p>' : ''}${x.pronunciation ? '<p class="muted spell-pron">Pronounced: ' + esc(x.pronunciation) + '</p>' : ''}
        <dl class="ds-facts">${facts.map((r) => '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('')}</dl>
        ${sec('Description', x.description, '📜')}${sec('Magical effect', x.effect, '✨')}${sec('How it is cast', x.body, '🪄')}${sec('Limitations', x.limitations, '⚠️')}${sec('Historical background', x.history, '🏛️')}${sec('Additional notes', x.notes, '📝')}
        ${mine.length ? '<section class="les-sec" id="masteryBox"><h2>👑 My characters’ mastery</h2>' + mine.map((c) => { const m = mastery.find((r) => r.character_id === c.id); return '<label class="mastery-row"><span>' + esc(c.name) + '</span><select data-char="' + c.id + '"><option value="">Not learned</option>' + MASTERY.map((l) => '<option' + (m && m.level === l ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>'; }).join('') + '<p class="muted small">Shown in the Magical identity section of the dossier, following that section’s privacy.</p></section>' : ''}
        <p class="muted small">Written by ${esc(x.author ? x.author.display_name : 'someone')}, ${fmtDate(x.created_at)}</p>
        <div class="lesson-actions">
          <button class="btn ${isMarked ? 'on' : 'ghost'}" data-action="spell-bookmark" data-id="${x.id}">${isMarked ? '🔖 Bookmarked' : '🏷️ Bookmark'}</button>
          ${canEdit ? '<button class="btn ghost" data-action="edit-gspell" data-id="' + x.id + '">Edit</button>' : ''}
          <button class="btn ghost" onclick="window.print()">🖨 Print</button>
          ${canDel ? '<button class="btn danger" data-action="del-gspell" data-id="' + x.id + '">Delete</button>' : ''}
        </div>
      </article>
      <p><a href="#/grimoire">← Back to the Grimoire</a></p>`,
      ctx: { spells: [x] },
      after() {
        const box = $('#masteryBox'); if (!box) return;
        box.addEventListener('change', async (ev) => {
          const sel = ev.target.closest('select[data-char]'); if (!sel) return;
          const cid = Number(sel.getAttribute('data-char'));
          try {
            if (!sel.value) await q(sb.from('spell_mastery').delete().eq('character_id', cid).eq('spell_id', x.id));
            else await q(sb.from('spell_mastery').upsert({ character_id: cid, spell_id: x.id, level: sel.value, updated_at: new Date().toISOString() }, { onConflict: 'character_id,spell_id' }));
            toast('Saved ✓');
          } catch (err) { toast(errMsg(err)); }
        });
      } };
  }
  const GRIM_FIELDS = (cats) => [
    { k: 'name', l: 'Spell name', t: 'text', req: true },
    { k: 'incantation', l: 'Incantation (the words)', t: 'text' },
    { k: 'pronunciation', l: 'Pronunciation', t: 'text' },
    { k: 'category', l: 'Classification', t: 'select', o: cats },
    { k: 'yearText', l: 'Required academic year', t: 'select', o: ['Any year'].concat(YEARS.map((y) => 'Year ' + y)) },
    { k: 'subject', l: 'Associated subject', t: 'select', o: ['(none)'].concat(SUBJECTS) },
    { k: 'difficulty', l: 'Difficulty', t: 'select', o: DIFFS },
    { k: 'originText', l: 'Canon or RP original', t: 'select', o: ['Canon', 'RP original (made up for our roleplay)'] },
    { k: 'description', l: 'Description', t: 'textarea', rows: 3 },
    { k: 'effect', l: 'Magical effect', t: 'textarea', rows: 2 },
    { k: 'body', l: 'How to cast it (wand movement, stance)', t: 'textarea', rows: 3 },
    { k: 'limitations', l: 'Limitations', t: 'textarea', rows: 2 },
    { k: 'history', l: 'Historical background', t: 'textarea', rows: 3 },
    { k: 'notes', l: 'Additional notes', t: 'textarea', rows: 2 },
    { k: 'sharedText', l: 'Who can improve this page', t: 'select', o: ['Anyone', 'Only me'] }
  ];

  const SPELL_FIELDS = (kind) => [
    { k: 'name', l: kind === 'Potion' ? 'Potion name' : 'Spell name', t: 'text', req: true },
    { k: 'kind', l: 'Book', t: 'select', o: ['Potion'] },
    { k: 'incantation', l: kind === 'Potion' ? 'Brewing time' : 'Incantation (the words)', t: 'text' },
    { k: 'category', l: kind === 'Potion' ? 'Type (healing, draught, poison…)' : 'Type (charm, jinx, hex, curse…)', t: 'text' },
    { k: 'difficulty', l: 'Difficulty', t: 'select', o: DIFFS },
    { k: 'effect', l: 'What it does', t: 'text' },
    { k: 'ingredients', l: 'Ingredients (potions)', t: 'textarea', rows: 4 },
    { k: 'body', l: kind === 'Potion' ? 'Method' : 'How to cast it', t: 'textarea', rows: 6 },
    { k: 'sharedText', l: 'Who can improve this page', t: 'select', o: ['Anyone', 'Only me'] }
  ];
  /* =================================================================
     The Apothecary: potions, ingredients, research
  ================================================================= */
  const POTION_CATS = ['Draught', 'Elixir', 'Antidote', 'Poison', 'Philtre', 'Salve', 'Tonic', 'Other'];
  const ING_CATS = ['Plant', 'Fungus', 'Animal part', 'Mineral', 'Liquid', 'Magical creature', 'Other'];
  const ING_ICON = { 'Plant': '🌿', 'Fungus': '🍄', 'Animal part': '🦴', 'Mineral': '💎', 'Liquid': '💧', 'Magical creature': '🦄', 'Other': '🧪' };
  const RARITY = ['Common', 'Uncommon', 'Rare', 'Legendary'];
  const R_STATUS = ['Idea', 'Testing', 'Failed', 'Success', 'Refined'];
  const R_ICON = { Idea: '💡', Testing: '⚗️', Failed: '💥', Success: '✅', Refined: '✨' };
  const TIERS = { 'Confirmed': '🟢 Confirmed by 1890', 'Lore-compatible': '🟡 Lore-compatible', 'Optional': '⚪ Optional later lore' };
  const af = { ptier: '', porg: '', q: '', cat: '', rar: '', pq: '', pcat: '', rs: '' };
  const idOf = (label) => { const m = /#(\d+)\s*$/.exec(label || ''); return m ? Number(m[1]) : null; };
  const labelOf = (x) => x.name + ' #' + x.id;
  const num = (v) => { const n = Number(String(v).replace(',', '.')); return isFinite(n) ? n : NaN; };
  const fmtN = (n) => String(Math.round(n * 100) / 100);

  function apoTabs(active) {
    let t = [['', '🧪 Potions'], ['ingredients', '🌿 Ingredients'], ['@rnotes', '📓 Research notebook'], ['@potions', '▦ Table view']];
    if (isViewer()) t = t.slice(0, 2);
    return '<nav class="apo-tabs" aria-label="Apothecary sections">' + t.map((x) => '<a href="' + (x[0].charAt(0) === '@' ? '#/apprentices/manage/' + x[0].slice(1) : '#/apothecary' + (x[0] ? '/' + x[0] : '')) + '"' + (x[0] === active ? ' class="on" aria-current="page"' : '') + '>' + x[1] + '</a>').join('') + '</nav>';
  }
  function apoHero(sub, btn) {
    if (isViewer()) { sub = 'A read-only look at the potions and the ingredients that go in them.'; btn = ''; }
    return '<section class="hub hub-apo"><div class="hub-art" aria-hidden="true"><span>🧪</span><span>🌿</span><span>⚗️</span><span>🍄</span></div><p class="eyebrow">✦ Hogwarts · 1890</p><h1>The Apothecary</h1><p class="hub-sub">' + sub + '</p>' + (btn ? '<p>' + btn + '</p>' : '') + '</section>';
  }
  const notFound = (back) => ({ html: '<div class="paper narrow"><h1>Not found</h1><p><a href="#/apothecary' + back + '">Back to the Apothecary</a></p></div>' });
  const allIngs = async () => me.is_owner ? q(sb.from('ingredients').select('*, author:profiles!author_id(display_name)').order('name')) : ((await q(sb.rpc('apothecary_ingredients'))) || []);

  async function viewApothecary(parts) {
    const sec = parts[1] || '', id = parts[2];
    if (sec === 'potion' && id) return viewPotion(id);
    if (sec === 'ingredients') return viewIngredients();
    if (sec === 'ingredient' && id) return viewIngredient(id);
    if (sec === 'journal' && !isViewer()) { location.replace('#/apprentices/manage/rnotes'); return { html: '' }; } // the one research notebook (old entries were copied there)
    return viewPotions();
  }

  /* ----- potion compendium -----
     Amara's Apothecary (owner) and the guest view share the cards and the
     reference page of the apprentice portal (potion-kit.js). The owner reads
     the records directly; the guest gets only published, public entries with
     safe fields from the server. */
  const PK = () => window.PotionKit;
  const potState = {};
  const PUB_L = { draft: 'Draft', under_research: 'Under research', ready: 'Ready for review', published: 'Published', archived: 'Archived' };
  const VIS_L = { public: 'Everyone who may read the Apothecary', apprentices: 'All apprentices', selected: 'Selected apprentices', owner: 'Only you' };
  const VIS_S = { public: 'Public', apprentices: 'All apprentices', selected: 'Selected', owner: 'Only you' };
  const OFFICE = '#/apprentices/manage';
  const needsReview = (x) => !x.hist_reviewed && x.tier !== 'Confirmed';
  const hasPrivate = (x) => !!(String(x.notes || '').trim() || String(x.theory || '').trim() || String(x.sources || '').trim());
  async function potionRecords() {
    if (!me.is_owner) return (await q(sb.rpc('apothecary_entries', { target: null }))) || [];
    return q(sb.from('spells').select('*').eq('kind', 'Potion').order('name'));
  }
  async function researchLinks() {
    if (!me.is_owner) return {};
    const [R, V, X] = await Promise.all([q(sb.from('research_projects').select('id,title,status,spell_ids')).catch(() => []), q(sb.from('formula_versions').select('id,potion_name,version,status,spell_id')).catch(() => []), q(sb.from('lab_experiments').select('id,title,outcome,experiment_date,spell_id')).catch(() => [])]);
    const by = {}; const add = (sid, k, v) => { if (sid == null) return; (by[sid] = by[sid] || { projects: [], versions: [], exps: [] })[k].push(v); };
    R.forEach((r) => (r.spell_ids || []).forEach((sid) => add(sid, 'projects', r))); V.forEach((v) => add(v.spell_id, 'versions', v)); X.forEach((x) => add(x.spell_id, 'exps', x));
    by.__projects = R;
    return by;
  }
  const potAudit = (action, x, details) => q(sb.from('audit_log').insert({ action, target_type: 'potion', target_id: String(x.id), details: Object.assign({ name: x.name }, details || {}) })).catch(() => {});
  async function setPub(x, status) {
    await q(sb.from('spells').update({ pub_status: status }).eq('id', x.id));
    await potAudit('potion.' + (status === 'published' ? 'published' : status === 'archived' ? 'archived' : 'unpublished'), x, { from: x.pub_status, to: status });
    x.pub_status = status;
  }
  async function duplicateDraft(x) {
    const copy = Object.assign({}, x);
    ['id', 'created_at', 'updated_at', 'author', 'author_id', 'source_version_id'].forEach((k) => { delete copy[k]; });
    Object.assign(copy, { name: x.name + ' (draft copy)', pub_status: 'draft', visibility: 'owner', hist_reviewed: x.hist_reviewed });
    const n = await q(sb.from('spells').insert(copy).select('id').single());
    await potAudit('potion.duplicated', x, { copy_id: n.id });
    return n.id;
  }
  /* A small in-page dialog for confirmations and visibility (no browser pop-ups) */
  function pkDialog(title, bodyHtml, okText, onOk, danger) {
    const old = $('#pkDlg'); if (old) old.remove();
    document.body.insertAdjacentHTML('beforeend', '<div class="pk-dlgback" id="pkDlg"><div class="pk-dlg" role="dialog" aria-modal="true" aria-labelledby="pkDlgT"><h2 id="pkDlgT">' + title + '</h2><div class="pk-dlgbody">' + bodyHtml + '</div><div class="pk-dlgbar"><button type="button" class="btn ghost" data-dlg="no">Cancel</button><button type="button" class="btn' + (danger ? ' danger' : '') + '" data-dlg="ok">' + esc(okText) + '</button></div></div></div>');
    const box = $('#pkDlg'), prev = document.activeElement;
    const close = () => { box.remove(); if (prev && prev.focus) prev.focus(); };
    box.addEventListener('click', async (e) => {
      if (e.target === box || e.target.closest('[data-dlg=no]')) { close(); return; }
      const ok = e.target.closest('[data-dlg=ok]'); if (!ok) return;
      ok.disabled = true;
      try { const keep = await onOk(box); if (keep !== true) close(); else ok.disabled = false; } catch (er) { toast(errMsg(er)); ok.disabled = false; }
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    const f = box.querySelector('select, input, textarea, [data-dlg=ok]'); if (f) f.focus();
  }
  async function visibilityDialog(x, after) {
    const [A, acc] = await Promise.all([q(sb.from('profiles').select('id,display_name,username,appr_status').contains('pages', ['apprentice_view']).eq('is_owner', false).order('created_at')), q(sb.from('potion_access').select('apprentice_id').eq('spell_id', x.id))]);
    const has2 = new Set(acc.map((a) => a.apprentice_id));
    pkDialog('Publication and readers · ' + esc(x.name),
      '<p class="muted small">Publication and readers are separate: a published entry is read only by the readers chosen here.</p>' +
      '<label class="field"><span>Publication</span><select id="pvPub">' + Object.keys(PUB_L).map((k) => '<option value="' + k + '"' + (x.pub_status === k ? ' selected' : '') + '>' + PUB_L[k] + '</option>').join('') + '</select></label>' +
      '<label class="field"><span>Who may read it once published</span><select id="pvVis">' + Object.keys(VIS_L).map((k) => '<option value="' + k + '"' + (x.visibility === k ? ' selected' : '') + '>' + VIS_L[k] + '</option>').join('') + '</select></label>' +
      '<fieldset id="pvWho" class="pk-who"' + (x.visibility === 'selected' ? '' : ' hidden') + '><legend>Selected apprentices</legend>' + (A.length ? A.map((a) => '<label class="check"><input type="checkbox" value="' + a.id + '"' + (has2.has(a.id) ? ' checked' : '') + '> ' + esc(a.display_name || a.username) + '</label>').join('') : '<p class="muted">No apprentices yet.</p>') + '</fieldset>' +
      '<p id="pvSum" class="pk-dlgsum"></p>', 'Save', async (box) => {
        const pub = $('#pvPub', box).value, vis = $('#pvVis', box).value;
        const picked = Array.from(box.querySelectorAll('#pvWho input:checked')).map((i) => i.value);
        await q(sb.from('spells').update({ pub_status: pub, visibility: vis }).eq('id', x.id));
        if (vis === 'selected') {
          const gone = acc.map((a) => a.apprentice_id).filter((id) => picked.indexOf(id) < 0), add = picked.filter((id) => !has2.has(id));
          if (gone.length) await q(sb.from('potion_access').delete().eq('spell_id', x.id).in('apprentice_id', gone));
          if (add.length) await q(sb.from('potion_access').insert(add.map((id) => ({ spell_id: x.id, apprentice_id: id }))));
        }
        await potAudit('potion.access_changed', x, { pub_from: x.pub_status, pub_to: pub, vis_from: x.visibility, vis_to: vis, selected: picked.length });
        x.pub_status = pub; x.visibility = vis;
        toast('Saved ✓ ' + (pub === 'published' ? 'Readers: ' + VIS_L[vis] + (vis === 'selected' ? ' (' + picked.length + ')' : '') : PUB_L[pub] + ': no reader but you sees it.'));
        if (after) after();
      });
    const sum = () => { const pub = $('#pvPub').value, vis = $('#pvVis').value; $('#pvWho').hidden = vis !== 'selected'; $('#pvSum').textContent = pub !== 'published' ? 'While it is ' + PUB_L[pub].toLowerCase() + ', only you can read it.' : 'Once saved, ' + (vis === 'owner' ? 'still only you' : vis === 'selected' ? 'only the ticked apprentices' : VIS_L[vis].toLowerCase()) + ' can read it.'; };
    $('#pvPub').addEventListener('change', sum); $('#pvVis').addEventListener('change', sum); sum();
  }
  function potMenu(p) {
    return PK().menu('Manage ' + p.name, [['Read', 'href="#/apothecary/potion/' + p.id + '"'], ['Edit in the Office', 'href="' + OFFICE + '/potion/' + p.id + '"'], ['Duplicate as draft', 'data-pa="dup" data-id="' + p.id + '"'], ['Publication and readers…', 'data-pa="vis" data-id="' + p.id + '"'], ['Historical review', 'href="' + OFFICE + '/history/' + p.id + '"']].concat(p.pub_status === 'archived' ? [['Restore as draft', 'data-pa="restore" data-id="' + p.id + '"']] : [['Archive…', 'data-pa="archive" data-id="' + p.id + '"', 'danger']]));
  }
  function potIcons(p, links, nMarg) {
    const l = links[p.id], nres = l ? l.projects.length + l.versions.length + l.exps.length : 0;
    const pub = p.pub_status === 'published' ? ['pub', '●', 'Published'] : p.pub_status === 'archived' ? ['arch', '▢', 'Archived'] : ['draft', '◌', PUB_L[p.pub_status] || 'Draft'];
    const ic = (cls, sym, label, txt) => '<span class="pk-ic ' + cls + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + sym + (txt ? '<small>' + esc(txt) + '</small>' : '') + '</span>';
    return ic(pub[0], pub[1], pub[2], pub[2]) + ic('aud', '👁', 'Readers: ' + (VIS_L[p.visibility] || 'Only you'), VIS_S[p.visibility] || 'Only you') +
      (nMarg || hasPrivate(p) ? ic('priv', '✒', (nMarg ? nMarg + ' marginal note' + (nMarg === 1 ? '' : 's') : '') + (hasPrivate(p) ? (nMarg ? ' and ' : '') + 'private notes' : '') + ' (only you)', nMarg ? String(nMarg) : '') : '') +
      (nres ? ic('res', '⚗', nres + ' linked research record' + (nres === 1 ? '' : 's'), String(nres)) : '') + (needsReview(p) ? ic('rev', '◷', 'Historical review needed', '') : '');
  }

  async function viewPotions() {
    const owner = !!me.is_owner, K = PK();
    const [all, links, marg] = await Promise.all([potionRecords(), researchLinks(), owner ? q(sb.from('potion_marginalia').select('spell_id')).catch(() => []) : Promise.resolve([])]);
    const mBy = {}; marg.forEach((m) => { mBy[m.spell_id] = (mBy[m.spell_id] || 0) + 1; });
    const groups = K.STD_GROUPS();
    if (owner) groups.push(
      { key: 'pub', label: 'Publication status', options: Object.keys(PUB_L).map((k) => [k, PUB_L[k]]), test: (p, v) => (p.pub_status || 'draft') === v },
      { key: 'vis', label: 'Reader access', options: Object.keys(VIS_S).map((k) => [k, VIS_S[k]]), test: (p, v) => (p.visibility || 'owner') === v },
      { key: 'rev', label: 'Historical review', options: [['needs', 'Needs review'], ['done', 'Reviewed or confirmed']], test: (p, v) => (v === 'needs') === needsReview(p) },
      { key: 'ann', label: 'Private annotations', options: [['marg', 'Has marginalia'], ['priv', 'Has private notes'], ['res', 'Linked to research'], ['none', 'No annotations']], test: (p, v) => v === 'marg' ? !!mBy[p.id] : v === 'priv' ? hasPrivate(p) : v === 'res' ? !!links[p.id] : !mBy[p.id] && !hasPrivate(p) && !links[p.id] });
    const sorts = K.STD_SORTS().concat(owner ? [['upd', 'Recently edited', (a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || ''))]] : []);
    const render = (list, view) => {
      if (owner && view === 'list') return '<div class="pk-listwrap"><table class="pk-list"><thead><tr><th>Potion</th><th>Classes</th><th>Difficulty</th><th>1890</th><th>Canon</th><th>Publication</th><th>Readers</th><th>Notes</th><th><span class="sr">Manage</span></th></tr></thead><tbody>' +
        list.map((p) => K.row(p, { href: '#/apothecary/potion/' + p.id, cells: '<td>' + esc(PUB_L[p.pub_status] || 'Draft') + '</td><td>' + esc(VIS_S[p.visibility] || 'Only you') + '</td><td class="pk-icons">' + potIcons(p, links, mBy[p.id]).replace(/<small>[^<]*<\/small>/g, '') + '</td>', menu: potMenu(p) })).join('') + '</tbody></table></div>';
      return '<div class="pk-grid">' + list.map((p) => owner ? K.card(p, { href: '#/apothecary/potion/' + p.id, meta: potIcons(p, links, mBy[p.id]), menu: potMenu(p) }) : K.card(p, { href: '#/apothecary/potion/' + p.id })).join('') + '</div>';
    };
    const reviewN = owner ? all.filter(needsReview).length : 0;
    return { html: apoHero(owner ? 'Your reference library: every potion you have documented, what it does, how it is made, and who may read it.' : 'Potions, brews and the things that go in them: how each is made, what it does, and what goes into it.',
      owner ? '<a class="btn" href="' + OFFICE + '/potion/new">＋ Create a potion</a>' : '') + apoTabs('') +
      (owner && reviewN ? '<p class="pk-notice" role="status"><span aria-hidden="true">◷</span> <b>' + reviewN + ' formulation' + (reviewN === 1 ? ' requires' : 's require') + ' historical review.</b> <a href="' + OFFICE + '/history">Review Formulations →</a></p>' : '') +
      '<div id="potKit"></div>',
      ctx: { spells: all },
      after() {
        const root = $('#potKit');
        const ui = K.mount({ root, items: all, groups, sorts, state: potState, views: owner ? [['grid', 'Cards'], ['list', 'List']] : null, placeholder: 'Search by name, effect, class or ingredient', render });
        if (!owner) return;
        root.addEventListener('click', async (ev) => {
          const b = ev.target.closest('[data-pa]'); if (!b) return;
          const x = all.find((y) => String(y.id) === b.dataset.id); if (!x) return;
          b.closest('.pk-menupop').hidden = true;
          try {
            if (b.dataset.pa === 'vis') await visibilityDialog(x, () => ui.redraw());
            else if (b.dataset.pa === 'dup') pkDialog('Duplicate as draft', '<p>Make a private draft copy of <b>' + esc(x.name) + '</b>? The original stays exactly as it is; the copy is visible only to you until you publish it.</p>', 'Make the copy', async () => { const nid = await duplicateDraft(x); toast('Draft copy made ✓'); location.hash = OFFICE + '/potion/' + nid; });
            else if (b.dataset.pa === 'archive') pkDialog('Archive ' + esc(x.name) + '?', '<p>It leaves every reader’s Apothecary. Nothing is erased: its text, change history, marginalia and research links are kept, and you can restore it as a draft at any time.</p>', 'Archive it', async () => { await setPub(x, 'archived'); toast(x.name + ' archived ✓'); ui.redraw(); }, true);
            else if (b.dataset.pa === 'restore') { await setPub(x, 'draft'); toast(x.name + ' restored as a private draft ✓'); ui.redraw(); }
          } catch (e) { toast(errMsg(e)); }
        });
      } };
  }

  /* ----- the reference page ----- */
  const MG_KIND = { note: ['Note', '✒'], question: ['Question', '?'], observation: ['Observation', '◉'] };
  const MG_STATUS = { open: 'Open', investigating: 'Investigating', investigated: 'Investigated', unresolved: 'Unresolved' };
  const MG_SECS = [['general', 'The whole entry'], ['overview', 'Overview'], ['properties', 'Properties & effects'], ['ingredients', 'Ingredients'], ['method', 'Brewing method'], ['explanation', 'Alchemical explanation'], ['history', 'Historical record'], ['related', 'Related knowledge']];
  async function viewPotion(id) {
    const owner = !!me.is_owner, K = PK();
    let x;
    if (owner) { try { x = await q(sb.from('spells').select('*').eq('id', id).eq('kind', 'Potion').single()); } catch (e) { return notFound(''); } }
    else { x = ((await q(sb.rpc('apothecary_entries', { target: null }))) || []).find((y) => String(y.id) === String(id)); if (!x) return notFound(''); }
    const [ings, links, lexs, lessons, others, marg, rels] = await Promise.all([
      allIngs().catch(() => []), owner ? researchLinks() : Promise.resolve({}),
      owner ? q(sb.from('lexicon').select('id,term,potions,status')).catch(() => []) : Promise.resolve([]),
      owner ? q(sb.from('apprentice_lessons').select('id,code,title,related_potions')).catch(() => []) : Promise.resolve([]),
      potionRecords().catch(() => []),
      owner ? q(sb.from('potion_marginalia').select('*').eq('spell_id', x.id).order('created_at')).catch(() => []) : Promise.resolve([]),
      owner ? q(sb.from('potion_relations').select('*').or('a_id.eq.' + x.id + ',b_id.eq.' + x.id)).catch(() => []) : Promise.resolve(null)
    ]);
    const ingBy = {}; ings.forEach((i) => { ingBy[String(i.name).toLowerCase()] = i; });
    const byId = {}; others.forEach((y) => { byId[String(y.id)] = y; });
    const base = String(x.name).split(' — ')[0].toLowerCase();
    const relList = owner ? rels.filter((r) => String(r.a_id) === String(x.id) || String(r.b_id) === String(x.id)).map((r) => { const oid = String(r.a_id) === String(x.id) ? r.b_id : r.a_id; const o2 = byId[String(oid)]; return o2 ? { rid: r.id, id: o2.id, name: o2.name, kind: r.kind, note: r.note } : null; }).filter(Boolean) : (x.relations || []);
    const relTools = (k) => owner ? '<button type="button" class="pk-relx" data-relx="' + k.rid + '" aria-label="Remove this connection">✕</button>' : '';
    const l = links[x.id] || { projects: [], versions: [], exps: [] };
    const lesHits = lessons.filter((y) => (x.related_lessons || []).indexOf(y.code) >= 0 || (y.related_potions || []).some((n) => String(n).toLowerCase() === base || String(n).toLowerCase() === x.name.toLowerCase()));
    const steps = Array.isArray(x.steps) ? x.steps.filter((s) => s && (s.instruction || s.warning)) : [];
    const related = {
      kin: K.kinOf(x, others, 8),
      effect: relList.filter((r) => r.kind === 'effect').map((r) => Object.assign({}, r, { tools: relTools(r) })),
      principle: relList.filter((r) => r.kind === 'principle').map((r) => Object.assign({}, r, { tools: relTools(r) })),
      lessons: lesHits.map((y) => ({ label: y.code + ' · ' + y.title, href: '#/apprentices/' + y.id })),
      terms: lexs.filter((t) => (t.potions || []).some((n) => n.toLowerCase() === base || n.toLowerCase() === x.name.toLowerCase())).map((t) => ({ label: t.term, href: OFFICE + '/term/' + t.id })),
      research: owner ? [].concat(l.projects.map((r) => ({ label: r.title || 'Untitled project', href: OFFICE + '/project/' + r.id, kind: 'Research project · ' + r.status })), l.versions.map((v) => ({ label: v.potion_name + ' ' + v.version, href: OFFICE + '/formula/' + v.id, kind: 'Formulation · ' + v.status })), l.exps.map((e) => ({ label: e.title || 'Untitled experiment', href: OFFICE + '/experiment/' + e.id, kind: 'Experiment · ' + e.outcome }))) : [],
      tools: owner ? '<form class="pk-relform" id="relF"><b>Record a connection</b><select name="other" aria-label="Potion" required><option value="">Choose a potion…</option>' + others.filter((y) => String(y.id) !== String(x.id)).map((y) => '<option value="' + y.id + '">' + esc(y.name) + '</option>').join('') + '</select><select name="kind" aria-label="Kind of connection"><option value="effect">Similar effect</option><option value="principle">Shared magical principle</option></select><input name="note" maxlength="200" placeholder="Why they are connected (shown to readers)" aria-label="Why they are connected"><button class="btn small" type="submit">Add</button></form>' : ''
    };
    /* Marginalia */
    const cnt = {}; marg.forEach((m) => { const k = m.section === 'method' && m.step_index != null ? 'method:' + m.step_index : m.section; cnt[k] = (cnt[k] || 0) + 1; });
    const marks = owner ? (k, i) => { const key = i == null ? k : k + ':' + i; const n = cnt[key] || 0; return '<button type="button" class="pk-mark' + (n ? '' : ' empty') + '" data-mg="' + key + '" title="' + (n ? n + ' marginal note' + (n === 1 ? '' : 's') + ' here' : 'Add a marginal note here') + '">✒' + (n ? ' ' + n : '') + '</button>'; } : null;
    const partOpts = MG_SECS.map((s) => [s[0], s[1]]).concat(steps.map((s, i) => ['method:' + i, 'Brewing stage ' + K.roman(i + 1)]));
    const partLabel = (m) => { const k = m.section === 'method' && m.step_index != null ? 'method:' + m.step_index : m.section; return (partOpts.find((p2) => p2[0] === k) || [k, k])[1]; };
    const P = links.__projects || [];
    const opt2 = (list, v) => list.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v == null ? '' : v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('');
    const mgItem = (m) => '<li class="mg-item mg-' + m.kind + '" data-id="' + m.id + '" data-part="' + esc(m.section === 'method' && m.step_index != null ? 'method:' + m.step_index : m.section) + '"><p class="mg-meta"><span class="mg-kind">' + MG_KIND[m.kind][1] + ' ' + MG_KIND[m.kind][0] + '</span> · ' + esc(partLabel(m)) + (m.observed_on ? ' · ' + esc(fmtDate(m.observed_on)) : '') + '</p><div class="mg-body">' + md(m.body) + '</div>' +
      (m.kind === 'question' ? '<label class="mg-status">Status <select data-mgst="' + m.id + '">' + opt2(Object.keys(MG_STATUS).map((k) => [k, MG_STATUS[k]]), m.status) + '</select></label>' : '') +
      (m.project_id ? '<p class="mg-proj">⚗ <a href="' + OFFICE + '/project/' + m.project_id + '">' + esc((P.find((p2) => p2.id === m.project_id) || {}).title || 'Linked research project') + '</a></p>' : '') +
      '<p class="mg-acts"><button type="button" data-mgedit="' + m.id + '">Edit</button>' + (m.project_id ? '' : '<button type="button" data-mgproj="' + m.id + '">Start a research project</button>') + '<button type="button" class="danger" data-mgdel="' + m.id + '">Remove</button></p></li>';
    const mgForm = (m) => '<form class="mg-form" ' + (m ? 'data-edit="' + m.id + '"' : 'id="mgF"') + '><div class="mg-row"><select name="kind" aria-label="Kind">' + opt2(Object.keys(MG_KIND).map((k) => [k, MG_KIND[k][0]]), m ? m.kind : 'note') + '</select><select name="part" aria-label="Attached to">' + opt2(partOpts, m ? (m.section === 'method' && m.step_index != null ? 'method:' + m.step_index : m.section) : 'general') + '</select></div>' +
      '<textarea name="body" rows="' + (m ? 4 : 3) + '" required placeholder="A note, a question or an observation… (Markdown works)" aria-label="Marginal note">' + esc(m ? m.body : '') + '</textarea><div class="mg-row"><label>Dated <input type="date" name="observed_on" value="' + esc(m && m.observed_on ? m.observed_on : '') + '"></label><select name="project_id" aria-label="Linked research project"><option value="">No research project</option>' + opt2(P.map((p2) => [p2.id, p2.title || 'Untitled']), m ? m.project_id : '') + '</select></div><div class="mg-row"><button class="btn small" type="submit">' + (m ? 'Save' : 'Add to the margin') + '</button>' + (m ? '<button class="btn small ghost" type="button" data-mgcancel>Cancel</button>' : '') + '</div></form>';
    const margin = owner ? '<details class="mg" id="mg" open><summary><span>Mistress Bellamy’s Marginalia</span> <i>only you</i> <b class="mg-n">' + marg.length + '</b></summary>' +
      '<p class="mg-filter"><label>Show <select id="mgShow"><option value="">Every note</option>' + opt2(partOpts, '') + '<option value="__q">Open questions</option></select></label></p>' + mgForm(null) +
      '<ol class="mg-list" id="mgList">' + marg.map(mgItem).join('') + '</ol>' + (marg.length ? '' : '<p class="mg-empty">No marginalia yet. Notes stay with this entry and are never shown to apprentices or guests.</p>') +
      (hasPrivate(x) ? '<details class="mg-legacy"><summary>Earlier private notes (from the editor)</summary>' + (x.notes ? '<h4>Private notes</h4>' + md(x.notes) : '') + (x.theory ? '<h4>Theoretical explanation</h4>' + md(x.theory) : '') + (x.sources ? '<h4>Source material</h4>' + md(x.sources) : '') + '<p class="pk-small"><a href="' + OFFICE + '/potion/' + x.id + '">Edit these in the Office</a></p></details>' : '') + '</details>' : '';
    const tools = owner ? '<div class="pk-tools"><span class="pk-toolsl">' + '<span class="pk-ic ' + (x.pub_status === 'published' ? 'pub' : x.pub_status === 'archived' ? 'arch' : 'draft') + '">' + (x.pub_status === 'published' ? '●' : '◌') + ' ' + esc(PUB_L[x.pub_status] || 'Draft') + '</span> · <span>Readers: ' + esc(VIS_L[x.visibility] || 'Only you') + '</span>' + (needsReview(x) ? ' · <a href="' + OFFICE + '/history/' + x.id + '">◷ Historical review needed</a>' : x.hist_reviewed ? ' · <a href="' + OFFICE + '/history/' + x.id + '">Historical review: done</a>' : '') + '</span>' +
      '<span class="pk-toolsr"><a class="btn small" href="' + OFFICE + '/potion/' + x.id + '">Edit</a><button type="button" class="btn small ghost" id="pvBtn">Publication &amp; readers</button>' +
      PK().menu('Research and more', [['＋ Question in the margin', 'data-rt="q"'], ['Start a research project', 'href="' + OFFICE + '/project/new?spell=' + x.id + '"'], ['Investigate an unexplained reaction', 'href="' + OFFICE + '/project/new?spell=' + x.id + '&reaction=1"'], ['Record an experimental variation', 'href="' + OFFICE + '/formula/new?spell=' + x.id + '"'], ['Link an existing project…', 'data-rt="link"'], ['Duplicate as draft', 'data-rt="dup"'], ['Print', 'data-rt="print"']]) + '</span></div>' : '';
    const ref = K.reference(x, { owner, md: (t) => md(t || ''), href: (pid) => '#/apothecary/potion/' + pid, ingHref: (n) => { const i = ingBy[String(n).toLowerCase()]; return i ? '#/apothecary/ingredient/' + i.id : null; }, related, marks, margin, tools,
      after: owner ? '<p class="pk-small pk-changed">Last changed ' + fmtDate(x.updated_at || x.created_at) + '. Every save keeps the previous version in the Office’s change history.</p>' : '<div class="lesson-actions"><button class="btn ghost" onclick="window.print()">🖨 Print</button></div>' });
    return { html: '<p class="crumbs"><a href="#/apothecary">The Apothecary</a> › ' + esc(K.primary(x)) + '</p>' + ref + '<p><a href="#/apothecary">← Back to the Apothecary</a></p>',
      ctx: { spells: [x], ings, potion: x },
      after() {
        const page = $('.pk-ref'); K.wireReference(page); K.wireMenus(page);
        if (!owner) return;
        if (window.innerWidth < 1050) $('#mg').open = false;
        const show = $('#mgShow'), list = $('#mgList');
        const applyShow = () => { const v = show.value; list.querySelectorAll('.mg-item').forEach((li) => { const m = marg.find((y) => y.id === li.dataset.id); li.hidden = !!v && (v === '__q' ? !(m.kind === 'question' && ['open', 'investigating', 'unresolved'].indexOf(m.status) >= 0) : li.dataset.part !== v); }); };
        show.addEventListener('change', applyShow);
        const focusMargin = (part, kind) => { const d = $('#mg'); d.open = true; if (part) { show.value = part; applyShow(); $('#mgF').part.value = part; } if (kind) $('#mgF').kind.value = kind; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => $('#mgF').body.focus(), 300); };
        page.addEventListener('click', async (e) => {
          const mk = e.target.closest('[data-mg]'); if (mk) { focusMargin(mk.dataset.mg); return; }
          const rt = e.target.closest('[data-rt]');
          if (rt) {
            const pop = rt.closest('.pk-menupop'); if (pop) pop.hidden = true;
            if (rt.dataset.rt === 'q') focusMargin('general', 'question');
            if (rt.dataset.rt === 'print') window.print();
            if (rt.dataset.rt === 'dup') pkDialog('Duplicate as draft', '<p>Make a private draft copy of <b>' + esc(x.name) + '</b>? The original is not changed.</p>', 'Make the copy', async () => { const nid = await duplicateDraft(x); toast('Draft copy made ✓'); location.hash = OFFICE + '/potion/' + nid; });
            if (rt.dataset.rt === 'link') pkDialog('Link an existing research project', P.length ? '<label class="field"><span>Project</span><select id="lkP">' + P.filter((r) => (r.spell_ids || []).map(String).indexOf(String(x.id)) < 0).map((r) => '<option value="' + r.id + '">' + esc(r.title || 'Untitled') + '</option>').join('') + '</select></label><p class="muted small">The project will list this potion among its related Apothecary entries. Nothing is published.</p>' : '<p>You have no research projects yet.</p>', 'Link it', async (box) => { const sel = $('#lkP', box); if (!sel || !sel.value) return; const r = P.find((y) => y.id === sel.value); await q(sb.from('research_projects').update({ spell_ids: (r.spell_ids || []).concat([Number(x.id)]) }).eq('id', r.id)); toast('Linked ✓'); keepY = window.scrollY; route(); });
            return;
          }
          const ed = e.target.closest('[data-mgedit]'); if (ed) { const li = ed.closest('.mg-item'); const m = marg.find((y) => y.id === ed.dataset.mgedit); li.innerHTML = mgForm(m); return; }
          if (e.target.closest('[data-mgcancel]')) { keepY = window.scrollY; route(); return; }
          const dl = e.target.closest('[data-mgdel]');
          if (dl) { if (dl.dataset.sure !== '1') { dl.dataset.sure = '1'; dl.textContent = 'Click again to remove'; setTimeout(() => { if (dl.isConnected) { dl.dataset.sure = ''; dl.textContent = 'Remove'; } }, 4000); return; } await q(sb.from('potion_marginalia').delete().eq('id', dl.dataset.mgdel)); toast('Note removed'); keepY = window.scrollY; route(); return; }
          const pj = e.target.closest('[data-mgproj]');
          if (pj) {
            const m = marg.find((y) => y.id === pj.dataset.mgproj); const first = String(m.body).replace(/[#*_>`]/g, '').split('\n')[0].trim();
            const n = await q(sb.from('research_projects').insert({ title: (first.length > 90 ? first.slice(0, 90).replace(/\s+\S*$/, '') + '…' : first) || 'Question about ' + x.name, question: m.kind === 'question' ? m.body : '', background: m.kind !== 'question' ? m.body : '', status: 'proposed', spell_ids: [Number(x.id)] }).select('id').single());
            await q(sb.from('potion_marginalia').update({ project_id: n.id, status: m.kind === 'question' ? 'investigating' : m.status, updated_at: new Date().toISOString() }).eq('id', m.id));
            toast('Research project started from your note ✓'); location.hash = OFFICE + '/project/' + n.id; return;
          }
          const rx = e.target.closest('[data-relx]');
          if (rx) { if (rx.dataset.sure !== '1') { rx.dataset.sure = '1'; rx.textContent = 'Remove?'; return; } await q(sb.from('potion_relations').delete().eq('id', rx.dataset.relx)); toast('Connection removed'); keepY = window.scrollY; route(); }
        });
        page.addEventListener('change', async (e) => { const s = e.target.closest('[data-mgst]'); if (!s) return; await q(sb.from('potion_marginalia').update({ status: s.value, updated_at: new Date().toISOString() }).eq('id', s.dataset.mgst)); toast('Marked ' + MG_STATUS[s.value].toLowerCase() + ' ✓'); });
        page.addEventListener('submit', async (e) => {
          const f = e.target.closest('.mg-form, #relF'); if (!f) return; e.preventDefault();
          try {
            if (f.id === 'relF') { if (!f.other.value) return; await q(sb.from('potion_relations').insert({ a_id: Number(x.id), b_id: Number(f.other.value), kind: f.kind.value, note: f.note.value.trim() })); toast('Connection recorded ✓'); keepY = window.scrollY; route(); return; }
            const part = f.part.value, row = { kind: f.kind.value, body: f.body.value.trim(), observed_on: f.observed_on.value || null, project_id: f.project_id.value || null, section: part.indexOf('method:') === 0 ? 'method' : part, step_index: part.indexOf('method:') === 0 ? Number(part.split(':')[1]) : null, updated_at: new Date().toISOString() };
            if (!row.body) return;
            if (f.dataset.edit) await q(sb.from('potion_marginalia').update(row).eq('id', f.dataset.edit));
            else await q(sb.from('potion_marginalia').insert(Object.assign({ spell_id: Number(x.id) }, row)));
            toast('Saved in the margin ✓'); keepY = window.scrollY; route();
          } catch (er) { toast(errMsg(er)); }
        });
        $('#pvBtn').addEventListener('click', () => visibilityDialog(x, () => { keepY = window.scrollY; route(); }));
      } };
  }
  const POTION_FIELDS = (cats) => [
    { k: 'name', l: 'Potion name', t: 'text', req: true },
    { k: 'category', l: 'Type', t: 'select', o: cats },
    { k: 'difficulty', l: 'Difficulty', t: 'select', o: DIFFS },
    { k: 'yearText', l: 'Required academic year', t: 'select', o: ['Any year'].concat(YEARS.map((y) => 'Year ' + y)) },
    { k: 'originText', l: 'Canon or RP original', t: 'select', o: ['Canon', 'RP original (made up for our roleplay)'] },
    { k: 'tierText', l: 'Date status for 1890', t: 'select', o: ['Not set'].concat(Object.keys(TIERS).map((k) => TIERS[k])) },
    { k: 'brew_time', l: 'Brewing time', t: 'text' },
    { k: 'description', l: 'Description', t: 'textarea', rows: 3 },
    { k: 'effect', l: 'Effects', t: 'textarea', rows: 2 },
    { k: 'side_effects', l: 'Side effects', t: 'textarea', rows: 2 },
    { k: 'body', l: 'Method (steps)', t: 'textarea', rows: 4 },
    { k: 'ingredients', l: 'Ingredient notes', t: 'textarea', rows: 3 },
    { k: 'storage', l: 'Storage', t: 'textarea', rows: 2 },
    { k: 'history', l: 'History', t: 'textarea', rows: 2 },
    { k: 'notes', l: 'Additional notes', t: 'textarea', rows: 2 },
    { k: 'sharedText', l: 'Who can improve this page', t: 'select', o: ['Anyone', 'Only me'] }
  ];

  /* ----- ingredient encyclopaedia ----- */
  async function viewIngredients() {
    const all = await allIngs();
    const draw = () => {
      const t = af.q.trim().toLowerCase();
      const list = all.filter((x) => (!af.cat || x.category === af.cat) && (!af.rar || x.rarity === af.rar) && (!t || [x.name, x.category, x.description, x.properties, x.uses].join(' ').toLowerCase().indexOf(t) >= 0));
      if (!list.length) return '<p class="empty">' + (all.length ? 'No ingredients match.' : 'No ingredients catalogued yet. Add the first!') + '</p>';
      return '<div class="g-grid">' + list.map((x) => { return `<a class="gcard" href="#/apothecary/ingredient/${x.id}"><span class="g-name">${ING_ICON[x.category] || '🧪'} ${esc(x.name)}</span>${x.properties ? '<span class="g-effect">' + esc(x.properties) + '</span>' : ''}<span class="g-tags"><span class="pill">${esc(x.category)}</span><span class="pill gold">${esc(x.rarity)}</span></span></a>`; }).join('') + '</div>';
    };
    const chip = (k, v, label) => '<button type="button" class="chip-f' + (af[k] === v ? ' on' : '') + '" data-ik="' + k + '" data-v="' + esc(v) + '">' + label + '</button>';
    return { html: apoHero('Every herb, fungus and fragment the potion-makers use, with what it does and what to beware.', '<button class="btn" data-action="add-ingredient">＋ Add an ingredient</button>') + apoTabs('ingredients') + `
      <div class="filter-panel"><input id="iSearch" class="search-box" type="search" placeholder="🔍 Search ingredients…" aria-label="Search ingredients" value="${esc(af.q)}">
        <div class="chip-row" id="iChips">${chip('cat', '', 'All types')}${ING_CATS.map((c) => chip('cat', c, (ING_ICON[c] || '') + ' ' + c)).join('')}</div>
        <div class="chip-row" id="rChips">${chip('rar', '', 'Any rarity')}${RARITY.map((c) => chip('rar', c, c)).join('')}</div></div>
      <div id="iList">${draw()}</div>`,
      ctx: { ings: all },
      after() {
        $('#iSearch').addEventListener('input', (e) => { af.q = e.target.value; $('#iList').innerHTML = draw(); });
        const hook = (box) => $(box).addEventListener('click', (ev) => { const b = ev.target.closest('[data-ik]'); if (!b) return; af[b.getAttribute('data-ik')] = b.getAttribute('data-v'); $(box).querySelectorAll('.chip-f').forEach((x) => x.classList.toggle('on', x === b)); $('#iList').innerHTML = draw(); });
        hook('#iChips'); hook('#rChips');
      } };
  }
  const ING_FIELDS = [
    { k: 'name', l: 'Ingredient name', t: 'text', req: true },
    { k: 'category', l: 'Type', t: 'select', o: ING_CATS },
    { k: 'rarity', l: 'Rarity', t: 'select', o: RARITY },
    { k: 'description', l: 'Description', t: 'textarea', rows: 3 },
    { k: 'properties', l: 'Magical properties', t: 'textarea', rows: 2 },
    { k: 'uses', l: 'Common uses', t: 'textarea', rows: 2 },
    { k: 'habitat', l: 'Where it is found', t: 'textarea', rows: 2 },
    { k: 'hazards', l: 'Hazards and warnings', t: 'textarea', rows: 2 },
    { k: 'substitutes', l: 'Substitutes', t: 'textarea', rows: 2 },
    { k: 'sharedText', l: 'Who can improve this page', t: 'select', o: ['Anyone', 'Only me'] }
  ];
  async function viewIngredient(id) {
    let x;
    if (me.is_owner) { try { x = await q(sb.from('ingredients').select('*, author:profiles!author_id(display_name)').eq('id', id).single()); } catch (e) { return notFound('/ingredients'); } }
    else { x = (await allIngs()).find((y) => String(y.id) === String(id)); if (!x) return notFound('/ingredients'); }
    const uses = me.is_owner ? await q(sb.from('potion_ingredients').select('quantity,unit,potion:spells(id,name)').eq('ingredient_id', x.id)).catch(() => []) : (x.used_in || []).map((u) => ({ quantity: u.quantity, unit: u.unit, potion: { id: u.id, name: u.name } }));
    const canEdit = !isViewer() && (x.author_id === me.id || x.shared || me.is_owner), canDel = !isViewer() && (x.author_id === me.id || me.is_owner);
    const sec = (t, v, ico) => v ? '<section class="les-sec"><h2>' + ico + ' ' + t + '</h2><div class="body">' + md(v) + '</div></section>' : '';
    return { html: `
      <p class="crumbs"><a href="#/apothecary/ingredients">Ingredients</a> › ${esc(x.category)}</p>
      <article class="paper spell-page">
        <p class="kicker">${ING_ICON[x.category] || '🧪'} ${esc(x.category)} · <span class="pill gold">${esc(x.rarity)}</span></p>
        <h1>${esc(x.name)}</h1>
        ${sec('Description', x.description, '📜')}${sec('Magical properties', x.properties, '✨')}${sec('Common uses', x.uses, '⚗️')}${sec('Where it is found', x.habitat, '🗺️')}${sec('Hazards', x.hazards, '⚠️')}${sec('Substitutes', x.substitutes, '🔄')}
        <section class="les-sec"><h2>🧪 Used in</h2>${uses.filter((u) => u.potion).length ? '<ul class="recipe-list">' + uses.filter((u) => u.potion).map((u) => '<li><a href="#/apothecary/potion/' + u.potion.id + '">' + esc(u.potion.name) + '</a> <span class="muted">' + fmtN(Number(u.quantity)) + ' ' + esc(u.unit) + '</span></li>').join('') + '</ul>' : '<p class="muted">No recipe uses it yet.</p>'}</section>
        <p class="muted small">Added by ${esc(x.author ? x.author.display_name : 'someone')}, ${fmtDate(x.created_at)}</p>
        <div class="lesson-actions">${canEdit ? '<button class="btn ghost" data-action="edit-ingredient" data-id="' + x.id + '">Edit</button>' : ''}<button class="btn ghost" onclick="window.print()">🖨 Print</button>${canDel ? '<button class="btn danger" data-action="del-ingredient" data-id="' + x.id + '">Delete</button>' : ''}</div>
      </article><p><a href="#/apothecary/ingredients">← Back to ingredients</a></p>`,
      ctx: { ings: [x] } };
  }

  /* ----- research journal ----- */
  async function viewJournal() {
    const [rows, potions] = await Promise.all([
      q(sb.from('potion_research').select('*, who:profiles!user_id(display_name), potion:spells!potion_id(id,name)').order('updated_at', { ascending: false })),
      q(sb.from('spells').select('id,name').eq('kind', 'Potion').order('name')).catch(() => [])
    ]);
    const draw = () => {
      const list = rows.filter((r) => !af.rs || r.status === af.rs);
      if (!list.length) return '<p class="empty">' + (rows.length ? 'No entries with that status.' : 'No experiments recorded yet. Start your first!') + '</p>';
      return '<div class="g-grid">' + list.map((r) => `<div class="gcard research"><span class="g-name">${esc(r.title)}</span><span class="g-tags"><span class="pill st-${esc(r.status.toLowerCase())}">${R_ICON[r.status]} ${esc(r.status)}</span>${r.shared ? '<span class="pill">Shared</span>' : '<span class="pill gold">🔒 Private</span>'}${r.potion ? '<a class="pill" href="#/apothecary/potion/' + r.potion.id + '">' + esc(r.potion.name) + '</a>' : ''}</span>
        ${r.method ? '<details class="res-more"><summary>Method</summary><div class="body">' + md(r.method) + '</div></details>' : ''}${r.results ? '<span class="g-effect"><b>Results:</b> ' + esc(r.results) + '</span>' : ''}${r.notes ? '<details class="res-more"><summary>📝 Notes and questions</summary><div class="body">' + md(r.notes) + '</div></details>' : ''}
        <span class="muted small">${r.user_id === me.id ? 'Mine' : esc(r.who ? r.who.display_name : 'someone')} · ${fmtDate(r.updated_at)}</span>
        ${(r.user_id === me.id || me.is_owner) ? '<span><button class="btn tiny ghost" data-action="edit-research" data-id="' + r.id + '">Edit</button> <button class="btn tiny danger" data-action="del-research" data-id="' + r.id + '">Delete</button></span>' : ''}</div>`).join('') + '</div>';
    };
    return { html: apoHero('A notebook for experiments: ideas, failures, successes and refinements. Keep them private or share them with the others.', '<button class="btn" data-action="add-research">＋ New experiment</button>') + apoTabs('journal') + `
      <div class="filter-panel"><div class="chip-row" id="rsChips"><button type="button" class="chip-f${af.rs ? '' : ' on'}" data-rs="">All</button>${R_STATUS.map((s) => '<button type="button" class="chip-f' + (af.rs === s ? ' on' : '') + '" data-rs="' + s + '">' + R_ICON[s] + ' ' + s + '</button>').join('')}</div></div>
      <div id="rList">${draw()}</div>`,
      ctx: { research: rows, potions },
      after() { $('#rsChips').addEventListener('click', (ev) => { const b = ev.target.closest('[data-rs]'); if (!b) return; af.rs = b.getAttribute('data-rs'); document.querySelectorAll('#rsChips .chip-f').forEach((x) => x.classList.toggle('on', x === b)); $('#rList').innerHTML = draw(); }); } };
  }
  const RESEARCH_FIELDS = (potions) => [
    { k: 'title', l: 'Experiment title', t: 'text', req: true },
    { k: 'status', l: 'Status', t: 'select', o: R_STATUS },
    { k: 'potionLabel', l: 'Related potion', t: 'select', o: ['(none)'].concat(potions.map(labelOf)) },
    { k: 'ingredients', l: 'Ingredients tried', t: 'textarea', rows: 3 },
    { k: 'method', l: 'Method', t: 'textarea', rows: 3 },
    { k: 'results', l: 'Results', t: 'textarea', rows: 3 },
    { k: 'notes', l: 'Notes', t: 'textarea', rows: 2 },
    { k: 'sharedText', l: 'Who can see this', t: 'select', o: ['Only me', 'Everyone with Apothecary access'] }
  ];

  /* ---------- Seasons ---------- */
  const SEASONS = ['auto', 'winter', 'christmas', 'halloween', 'spring', 'off'];
  const getSeasonPref = () => { try { const v = localStorage.getItem('season'); return SEASONS.indexOf(v) >= 0 ? v : 'auto'; } catch (e) { return 'auto'; } };
  const autoSeason = () => { const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if ((m === 10 && day >= 10) || (m === 11 && day <= 2)) return 'halloween';
    if (m === 12 && day >= 18 && day <= 26) return 'christmas';
    if (m === 12 || (m === 1 && day <= 6)) return 'winter';
    if ((m === 3 && day >= 15) || m === 4 || m === 5) return 'spring'; return 'off'; };
  const curSeason = () => { const p = getSeasonPref(); return p === 'auto' ? autoSeason() : p; };
  const seasonLabel = () => { const p = getSeasonPref(), c = curSeason(); return '🍂 Season: ' + (p === 'auto' ? 'auto (' + c + ')' : p); };
  function applySeason() {
    const box = $('.season'); if (!box) return;
    const sn = curSeason();
    document.body.classList.remove('s-winter', 's-christmas', 's-halloween', 's-spring');
    if (sn !== 'off') document.body.classList.add('s-' + (sn === 'christmas' ? 'winter' : sn));
    if (sn === 'christmas') document.body.classList.add('s-christmas');
    let h = '';
    const n = (sn === 'winter' || sn === 'christmas') ? 46 : sn === 'spring' ? 22 : sn === 'halloween' ? 9 : 0;
    for (let i = 0; i < n; i++) {
      const left = (Math.random() * 100).toFixed(1), dur = (8 + Math.random() * 10).toFixed(1), del = '-' + (Math.random() * 14).toFixed(1), size = (6 + Math.random() * 12).toFixed(0);
      if (sn === 'winter' || sn === 'christmas') h += '<i class="flake" style="left:' + left + '%;width:' + size + 'px;height:' + size + 'px;animation-duration:' + dur + 's;animation-delay:' + del + 's;--sway:' + ((Math.random() * 60) - 30).toFixed(0) + 'px"></i>';
      else if (sn === 'spring') h += '<i class="petal" style="left:' + left + '%;animation-duration:' + dur + 's;animation-delay:' + del + 's;--sway:' + ((Math.random() * 120) - 40).toFixed(0) + 'px"></i>';
      else h += '<i class="bat" style="top:' + (5 + Math.random() * 55).toFixed(0) + '%;animation-duration:' + (14 + Math.random() * 12).toFixed(1) + 's;animation-delay:' + del + 's;font-size:' + (16 + Math.random() * 18).toFixed(0) + 'px">' + (i % 3 === 0 ? '🎃' : '🦇') + '</i>';
    }
    if (sn === 'christmas') {
      const cols = ['#e63946', '#ffd166', '#2a9d8f', '#f4a3c4', '#8ecae6'];
      h += '<div class="xmas-lights" aria-hidden="true">' + Array.from({ length: 34 }, (_, i) => '<b style="--c:' + cols[i % 5] + ';animation-delay:-' + ((i * 0.37) % 3).toFixed(2) + 's"></b>').join('') + '</div>';
      for (let i = 0; i < 16; i++) h += '<i class="spark" style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 90).toFixed(1) + '%;animation-delay:-' + (Math.random() * 4).toFixed(1) + 's"></i>';
    }
    box.innerHTML = h;
  }
  /* special days + seasonal quotes + daily weather */
  function specialDay() {
    const d = new Date(), m = d.getMonth() + 1, day = d.getDate();
    if (curSeason() === 'christmas') return { ico: '🎄', title: 'Christmas at Hogwarts', text: 'The trees are up in the Great Hall and the Yule Ball is almost here. Dancing shoes on, everyone.' };
    if (m === 9 && day === 1) return { ico: '🚂', title: 'Start of term', text: 'The Hogwarts Express leaves at eleven. Welcome back, everyone!' };
    if (m === 10 && day === 31) return { ico: '🎃', title: 'The Halloween Feast', text: 'Pumpkins are floating over the Great Hall tonight. Save room for pudding.' };
    return null;
  }
  const SEASON_QUOTES = {
    winter: ['Frost on the windows and hot chocolate in every common room.', 'The Great Hall ceiling is snowing, and not one flake is cold.', 'Scarves on. The castle corridors are draughty and the fires are far away.', 'Somewhere a snowball charm is going very, very wrong.', 'The lake has frozen over. The giant squid is sulking beneath it.', 'A quiet snowy evening is the best time for a long diary entry.'],
    christmas: ['Twelve Christmas trees stand in the Great Hall this year.', 'Someone has charmed the suits of armour to sing carols. Badly.', 'Stockings by the fire, and a Chocolate Frog in each one.', 'The Yule Ball is coming. Practise your waltz in the corridor.', 'Tonight the whole castle smells of cinnamon and roasted chestnuts.', 'Wrap the presents tightly. The owls are in a hurry.'],
    halloween: ['The pumpkins are grinning a little too widely tonight.', 'Every ghost in the castle has dressed for the feast.', 'The bats are back in the belfry, and they brought friends.', 'Candles are floating a little lower than usual. Do not look behind you.', 'Something is bubbling in the dungeons and it smells of treacle and trouble.', 'Trick or treat, the wizarding way: a Pepper Imp for everyone.'],
    spring: ['The Herbology greenhouses are blooming, and the Mandrakes are in a mood.', 'Windows open, quills out, spring term has begun.', 'The Whomping Willow is waking up. Keep your distance.', 'Petals on the breeze and a Quidditch pitch drying out in the sun.', 'The lake sparkles, and the merpeople are waving.', 'Every cauldron is stirred a little more gently when the sun is out.']
  };
  function nextQuote(last) {
    const seas = SEASON_QUOTES[curSeason()] || [];
    let t = '', tries = 0;
    do { const pool = seas.length && Math.random() < 0.6 ? seas : WIZ_QUOTES; t = pool[Math.floor(Math.random() * pool.length)]; tries++; } while (t === last && tries < 8);
    return t;
  }
  function todayWeather() {
    const d = new Date(), n = (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 2654435761 % 100;
    const w = n < 40 ? 'clear' : n < 68 ? 'rain' : n < 80 ? 'thunder' : 'mist';
    const txt = { clear: ['🌤️', 'Clear skies over the towers today.'], rain: ['🌧️', 'Rain is tapping on the Great Hall windows.'], thunder: ['⛈️', 'Thunder is rolling over the lake. Stay by the fire.'], mist: ['🌫️', 'A soft mist has settled over the grounds.'] }[w];
    return { w, ico: txt[0], text: txt[1] };
  }
  function applyWeather(w) {
    document.body.classList.remove('w-rain', 'w-thunder', 'w-mist');
    let box = document.querySelector('.weather');
    if (!box) { box = document.createElement('div'); box.className = 'weather'; box.setAttribute('aria-hidden', 'true'); document.body.appendChild(box); }
    box.innerHTML = '';
    if (w === 'rain' || w === 'thunder') box.innerHTML = Array.from({ length: 70 }, () => '<i class="drop" style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-duration:' + (0.55 + Math.random() * 0.5).toFixed(2) + 's;animation-delay:-' + (Math.random() * 1.5).toFixed(2) + 's"></i>').join('');
    if (w !== 'clear') document.body.classList.add('w-' + w);
  }

  /* ---------- Members ---------- */
  async function viewMembers() {
    const ps = await q(sb.from('profiles').select('*').order('display_name'));
    const allBadges = await q(sb.from('badges').select('user_id,emoji,label')).catch(() => []);
    const bOf = (id) => allBadges.filter((b) => b.user_id === id).slice(0, 5).map((b) => '<span title="' + esc(b.label) + '">' + esc(b.emoji) + '</span>').join('');
    return { html: `
      <header class="page-head"><h1>👥 Members</h1><p class="muted">${ps.length === 1 ? '1 person plays' : ps.length + ' people play'} here.</p></header>
      <div class="grid">${ps.map((p) => `
        <article class="card member">${avatar(p, 'lg')}<div class="member-info"><h3><a class="plain-link" href="#/member/${p.id}">${esc(p.display_name)}</a></h3>
          <p class="meta">${esc(p.play_role)}${p.pronouns ? ' · ' + esc(p.pronouns) : ''}</p>${housePill(p.house)} ${ownerTag(p)} <span class="mini-badges">${bOf(p.id)}</span>
          ${p.status_line ? '<p class="mp-status">💭 ' + esc(p.status_line) + '</p>' : ''}
          ${p.about ? '<p>' + esc(p.about) + '</p>' : ''}<a class="small" href="#/member/${p.id}">Visit their page →</a></div><div class="mini-banner">${houseBanner(p.house, 36)}</div></article>`).join('')}</div>` };
  }

  /* ---------- A member's own page: character sheets + diary bulletin board ---------- */
  const PAGE_THEMES = { parchment: 'Parchment', starry: 'Starry night', library: 'Library shelves', greenhouse: 'Greenhouse', tea: 'Tea room' };
  const BADGE_PRESETS = [['🏅', 'Top of the Class'], ['📛', 'Prefect'], ['🧹', 'Quidditch Star'], ['🐍', 'Serpents Hour Initiate'], ['🧪', 'Potions Prodigy'], ['📚', 'Library Legend'], ['💛', 'Loyal Friend'], ['🌟', 'Founding Member'], ['✍️', 'Best Storyteller']];
  const dash = (v) => v ? esc(v) : '<span class="muted">—</span>';
  function sheetCard(c, mine) {
    const can = mine || me.is_owner;
    return `<article class="sheet">
      <div class="sheet-pic">${c.image_url ? '<img src="' + esc(c.image_url) + '" alt="" loading="lazy">' : '<span>' + esc((c.name || '?').charAt(0).toUpperCase()) + '</span>'}</div>
      <div class="sheet-main">
        <div class="card-top"><h3>${esc(c.name)}</h3>${housePill(c.house)}</div>
        <p class="meta">${esc(c.play_role)}${c.year ? ' · ' + esc(c.year) : ''}</p>
        <dl class="facts">
          <div><dt>Age</dt><dd>${dash(c.age)}</dd></div><div><dt>Birthday</dt><dd>${dash(c.birthday)}</dd></div>
          <div><dt>Blood status</dt><dd>${dash(c.blood_status && c.blood_status !== 'Unknown' ? c.blood_status : '')}</dd></div>
          <div><dt>Wand</dt><dd>${dash(c.wand)}</dd></div><div><dt>Patronus</dt><dd>${dash(c.patronus)}</dd></div>
        </dl>
        ${c.appearance ? '<p class="sheet-line"><b>Appearance.</b> ' + esc(c.appearance) + '</p>' : ''}
        ${c.notes ? '<details class="sheet-story"><summary>Backstory</summary><div class="body">' + md(c.notes) + '</div></details>' : ''}
        <p class="sheet-dossier"><a class="btn tiny" href="#/character/${c.id}">Open dossier →</a></p>
        ${can ? '<div class="editbar"><button class="btn tiny" data-action="edit-char" data-id="' + c.id + '">Edit</button><button class="btn tiny danger" data-action="del-char" data-id="' + c.id + '">Delete</button></div>' : ''}
      </div></article>`;
  }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const diaryDate = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' 1890'; };   // the story is set in 1890
  const excerpt = (t, n) => { const x = String(t || '').replace(/^\s*\[pic(?:ture)?\s*\d+[^\]]*\]\s*$/gim, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/~~|[#>*_`|]|\[|\]|---/g, ' ').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '…' : x; };
  function pinCard(d) {
    const tilt = (((Number(d.id) * 37) % 7) - 3) * 0.7;
    const pins = ['#d9467d', '#2f9e6b', '#e0a423', '#5b6bd6'][Number(d.id) % 4];
    const first = (d.images || [])[0];
    return `<a class="pin-card" href="#/diary/${d.id}" style="--tilt:${tilt}deg;--pin:${pins}"><span class="pin" aria-hidden="true"></span>
      <p class="pin-date">${diaryDate(d.created_at)}${d.owner ? ' · <b class="pin-by">' + esc(d.owner.display_name) + '</b>' : ''}</p><h3>${esc(d.title || 'Untitled page')}</h3>
      ${first ? '<span class="pin-thumb"><img src="' + esc(first) + '" alt="" loading="lazy">' + ((d.images || []).length > 1 ? '<em>+' + ((d.images || []).length - 1) + '</em>' : '') + '</span>' : ''}
      <p class="pin-excerpt">${esc(excerpt(d.body, 110))}</p>
      <span class="pin-open">Open the page →${d.hearts ? ' <span class="pin-heart">♥ ' + d.hearts + '</span>' : ''}</span></a>`;
  }
  let diaryWho = '';
  const DIARY_TITLE = 'Amara Bellamy’s Diary';
  let authNote = '';
  const RP_SECTIONS = [
    ['character', '🪪', 'Amara’s Dossier', 'Her character page: portrait, magic, family, timeline and more.'],
    ['diaries', '📔', 'Diary', 'Write entries and choose which ones go on the public page.'],
    ['lessons', '🎓', 'Hogwarts Teaching Plans', 'Her plans for classes at Hogwarts: notes, homework and house points. (Not the apprenticeship.)'],
    ['apprentices', '⚗️', 'The Apprenticeship', 'Her one-to-one Potions apprenticeship: curriculum, lessons, marking and The Master’s Office.'],
    ['library', '📚', 'Library', 'Books and references she has collected.'],
    ['grimoire', '📖', 'Grimoire', 'Every spell: words, effects, year and her mastery.'],
    ['apothecary', '🧪', 'Apothecary', 'Potions and ingredients, with the research notebook and a table view.'],
    ['relations', '🕸️', 'Bonds', 'Who is connected to whom, and how.']
  ];
  /* ---------- Command Centre home ---------- */
  const OWNER_NAME = 'Amara';
  const QUOTES = [
    ['Done is better than perfect.', ''], ['A journey of a thousand miles begins with a single step.', 'Lao Tzu'], ['To thine own self be true.', 'William Shakespeare'],
    ['Small steps still move you forward.', ''], ['You are allowed to rest and still be on your way.', ''], ['Be the kind of magic you wish you had.', ''],
    ['Start where you are. Use what you have. Do what you can.', 'Arthur Ashe'], ['The best way out is always through.', 'Robert Frost'], ['Today is a good day to begin.', ''],
    ['Make it gentle. Make it yours.', ''], ['Well begun is half done.', 'Proverb'], ['Progress, not perfection.', ''], ['One page at a time.', ''],
    ['Choose the thing that makes you glow.', ''], ['Everything you need is already in the next small step.', ''], ['Write it down, then let it go.', '']
  ];
  const greetWord = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning,' : h < 18 ? 'Good afternoon,' : 'Good evening,'; };
  const dayLine = () => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase();
  const clockStr = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  async function viewHome() {
    const [diary, todosRaw, quotesRaw, photoRow, ps] = await Promise.all([
      q(sb.from('diary_entries').select('id,published').eq('owner_id', me.id)).catch(() => []),
      q(sb.from('todos').select('*').eq('owner_id', me.id).order('created_at')).catch(() => []),
      q(sb.from('my_quotes').select('*').eq('owner_id', me.id).order('created_at')).catch(() => []),
      q(sb.from('owner_settings').select('value').eq('key', 'home_photos')).catch(() => []),
      window.PrivateSpace ? PrivateSpace.home(psCtx()).catch(() => null) : null
    ]);
    const pub = diary.filter((x) => x.published).length, draft = diary.length - pub;
    let todos = todosRaw.slice(), mine = quotesRaw.slice();
    let photos = (photoRow[0] && photoRow[0].value && Array.isArray(photoRow[0].value.urls)) ? photoRow[0].value.urls.slice(0, 5) : [];
    const now = new Date(), dow = (now.getDay() + 6) % 7, monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow);
    const week = ps ? ps.weekHtml : [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i); return '<div class="wk-day' + (i === dow ? ' today' : '') + '"><small>' + d.toLocaleDateString('en-GB', { weekday: 'short' }) + '</small><b>' + d.getDate() + '</b></div>'; }).join('');
    const photoHtml = () => photos.length ? photos.map((u, i) => '<span class="cc-pol" style="--r:' + ((i % 5) * 4 - 8) + 'deg"><img src="' + esc(u) + '" alt="" loading="lazy"></span>').join('') : '<button type="button" class="cc-pol empty-pol" id="ccPhotoAdd"><span aria-hidden="true">＋</span><small>Add up to 5 photos</small></button>';
    return { html: `
      <section class="cc-hero">
        <div class="cc-hero-text">
          <p class="cc-date">${esc(dayLine())} · <time id="ccClock">${esc(clockStr())}</time></p>
          <h1 class="cc-greet">${greetWord()}<span class="cc-name">${esc(OWNER_NAME)}</span></h1>
          <p class="cc-line">What are we doing today?</p>
          <p class="cc-actions"><a class="btn" href="#/diaries">Write a diary entry</a> <a class="btn ghost" href="#/rp">Open Hogwarts RP</a> <button type="button" class="btn ghost" data-action="quick-capture" title="Shortcut: N">✎ Quick capture</button></p>
        </div>
        <div class="cc-photos" id="ccPhotos">${photoHtml()}</div>
        <button type="button" class="cc-photo-btn" id="ccPhotoBtn" title="Change photos">📷 Photos</button>
      </section>
      ${ps ? ps.needsHtml : ''}
      <div class="cc-cols">
        <section class="cc-card cc-todo"><h2>Today’s list <a class="ps-more" href="#/todos">All to-dos →</a></h2>
          <form id="todoForm" class="todo-add" autocomplete="off"><input id="todoText" maxlength="300" placeholder="Add something to do…" aria-label="New to-do"><button class="btn" type="submit">Add</button></form>
          <ul class="todo-list" id="todoList"></ul><p class="todo-foot"><span id="todoCount"></span> <button type="button" class="linklike" id="todoClear">Clear ticked</button></p></section>
        <section class="cc-card cc-quote"><p class="cc-qtext" id="qText"></p><p class="cc-qby" id="qBy"></p>
          <p class="cc-qbtns"><button type="button" class="btn small" id="qNext">Another one</button> <button type="button" class="btn small ghost" id="qAdd">＋ Add my own</button> <button type="button" class="btn small ghost" id="qDel" hidden>Remove this quote</button></p></section>
      </div>
      <section class="cc-card cc-week"><h2>This week <a class="ps-more" href="#/calendar">Calendar →</a></h2><div class="wk-row">${week}</div></section>
      <h2 class="cc-sections-h">Sections</h2>
      <div class="g-grid cc-grid">
        <a class="gcard" href="#/me"><span class="g-name">🌸 My space</span><span class="g-effect">Your to-dos, calendar, journal, notes, goals and habits, lists, links and mood board. Nothing to do with Hogwarts.</span></a>
        <a class="gcard" href="#/rp"><span class="g-name">🎀 Hogwarts RP</span><span class="g-effect">Amara’s dossier, diary, lessons, library, grimoire, apothecary and bonds.</span><span class="g-tags"><span class="pill">${RP_SECTIONS.length} sections</span></span></a>
        <a class="gcard" href="#/public"><span class="g-name">🌐 Public diary page</span><span class="g-effect">The one page anyone can see: published diary entries, with likes and comments.</span><span class="g-tags"><span class="pill mastery">${pub} published</span><span class="pill gold">${plural(draft, 'draft')}</span></span></a>
      </div>`,
      after() {
        const clock = $('#ccClock');
        const tick = setInterval(() => { if (!document.body.contains(clock)) { clearInterval(tick); return; } clock.textContent = clockStr(); }, 1000);
        // photos
        document.addEventListener('click', function addP(e) { if (!document.body.contains(clock)) { document.removeEventListener('click', addP); return; } if (e.target.closest('#ccPhotoAdd')) $('#ccPhotoBtn').click(); });
        $('#ccPhotoBtn').addEventListener('click', () => openEditor({ title: 'Home photos', fields: [{ k: 'images', l: 'Up to 5 pictures for the corner of the greeting', t: 'images', bucket: 'profile-images', max: 5 }], values: { images: photos }, onSave: async (v) => {
          const urls = (v.images || []).slice(0, 5);
          await q(sb.from('owner_settings').upsert({ owner_id: me.id, key: 'home_photos', value: { urls } }, { onConflict: 'owner_id,key' }));
          photos = urls; $('#ccPhotos').innerHTML = photoHtml(); toast('Saved ✓');
        } }));
        // to-do list
        const list = $('#todoList');
        const drawTodos = () => {
          const td0 = new Date(); const tdS = td0.getFullYear() + '-' + String(td0.getMonth() + 1).padStart(2, '0') + '-' + String(td0.getDate()).padStart(2, '0');
          const sorted = todos.filter((t) => !t.due_on || t.due_on <= tdS).sort((a, b) => Number(a.done) - Number(b.done) || String(a.due_on || '9').localeCompare(String(b.due_on || '9')));
          list.innerHTML = sorted.length ? sorted.map((t) => '<li class="todo' + (t.done ? ' done' : '') + '"><label><input type="checkbox" data-t="' + t.id + '"' + (t.done ? ' checked' : '') + '><span>' + esc(t.text) + (t.due_on && !t.done && t.due_on < tdS ? ' <small class="ps-pill bad">overdue</small>' : '') + (t.repeat ? ' <small title="Repeats">↻</small>' : '') + '</span></label><span class="todo-btns"><button type="button" class="ico-btn" data-te="' + t.id + '" aria-label="Edit">✎</button><button type="button" class="ico-btn" data-td="' + t.id + '" aria-label="Delete">✕</button></span></li>').join('') : '<li class="todo-empty">Nothing on the list. Add something above.</li>';
          const left = todos.filter((t) => !t.done).length;
          $('#todoCount').textContent = todos.length ? left + ' to go' : '';
          $('#todoClear').hidden = !todos.some((t) => t.done);
        };
        drawTodos();
        $('#todoForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const inp = $('#todoText'), text = inp.value.trim(); if (!text) return;
          try { const row = await q(sb.from('todos').insert({ text }).select().single()); todos.push({ id: row.id, text, done: false }); inp.value = ''; drawTodos(); } catch (err) { toast(errMsg(err)); }
        });
        list.addEventListener('change', async (e) => {
          const c = e.target.closest('input[data-t]'); if (!c) return;
          const t = todos.find((x) => String(x.id) === c.getAttribute('data-t')); if (!t) return;
          try { const nx = window.PrivateSpace ? await PrivateSpace.tickTodo(t, c.checked) : (await q(sb.from('todos').update({ done: c.checked }).eq('id', t.id)), null); t.done = c.checked; if (nx) { todos.push(nx); toast('Done ✓ It comes back on ' + nx.due_on + '.'); } drawTodos(); } catch (err) { c.checked = !c.checked; toast(errMsg(err)); }
        });
        list.addEventListener('click', async (e) => {
          const ed = e.target.closest('[data-te]'), del = e.target.closest('[data-td]');
          if (ed) { const t = todos.find((x) => String(x.id) === ed.getAttribute('data-te')); if (!t) return;
            openEditor({ title: 'Edit item', fields: [{ k: 'text', l: 'To do', t: 'text', req: true }], values: { text: t.text }, onSave: async (v) => { const text = String(v.text).trim(); if (!text) throw new Error('Write something first.'); await q(sb.from('todos').update({ text }).eq('id', t.id)); t.text = text; drawTodos(); } }); }
          if (del) { const id = del.getAttribute('data-td'); try { await q(sb.from('todos').delete().eq('id', id)); todos = todos.filter((x) => String(x.id) !== id); drawTodos(); } catch (err) { toast(errMsg(err)); } }
        });
        $('#todoClear').addEventListener('click', async () => { try { await q(sb.from('todos').delete().eq('owner_id', me.id).eq('done', true)); todos = todos.filter((x) => !x.done); drawTodos(); } catch (err) { toast(errMsg(err)); } });
        // quotes
        let cur = null;
        const pool = () => QUOTES.map((x) => ({ text: x[0], author: x[1] })).concat(mine.map((m) => ({ id: m.id, text: m.text, author: m.author })));
        const showQuote = (item) => { cur = item; $('#qText').textContent = '“' + item.text + '”'; $('#qBy').textContent = item.author ? '— ' + item.author : ''; $('#qDel').hidden = !item.id; };
        const day = Math.floor(Date.now() / 86400000);
        showQuote(pool()[day % pool().length]);
        $('#qNext').addEventListener('click', () => { const p = pool(); let n = cur; for (let i = 0; i < 8 && n === cur; i++) n = p[Math.floor(Math.random() * p.length)]; showQuote(n); });
        $('#qAdd').addEventListener('click', () => openEditor({ title: 'Add a quote', fields: [{ k: 'text', l: 'Quote', t: 'textarea', rows: 3, req: true }, { k: 'author', l: 'Who said it (optional)', t: 'text' }], values: {}, onSave: async (v) => {
          const text = String(v.text).trim(); if (!text) throw new Error('Write the quote first.');
          const row = await q(sb.from('my_quotes').insert({ text, author: (v.author || '').trim() }).select().single());
          const m = { id: row.id, text, author: (v.author || '').trim() }; mine.push(m); showQuote(m); toast('Quote added ✓');
        } }));
        $('#qDel').addEventListener('click', async () => {
          if (!cur || !cur.id || !confirm('Remove this quote?')) return;
          try { await q(sb.from('my_quotes').delete().eq('id', cur.id)); mine = mine.filter((m) => m.id !== cur.id); showQuote(pool()[0]); } catch (err) { toast(errMsg(err)); }
        });
      } };
  }
  async function viewRp() {
    const safe = (p) => q(p).catch(() => []);
    const [D, L, AL, Lb, S, B, P] = await Promise.all([
      safe(sb.from('diary_entries').select('published,created_at,published_at')), safe(sb.from('lessons').select('updated_at,created_at')),
      safe(sb.from('apprentice_lessons').select('lesson_status,updated_at')), safe(sb.from('library').select('updated_at,created_at')),
      safe(sb.from('spells').select('kind,updated_at')), safe(sb.from('bond_people').select('created_at')), safe(sb.from('personal_items').select('updated_at').eq('kind', 'rp_event'))
    ]);
    const latest = (rows, ...ks) => rows.reduce((m, r) => { ks.forEach((k) => { if (r[k] && r[k] > m) m = r[k]; }); return m; }, '');
    const when = (t) => t ? 'Last change ' + fmtDate(t) : '';
    const sp = S.filter((x) => x.kind !== 'Potion'), po = S.filter((x) => x.kind === 'Potion');
    const info = {
      character: ['', ''], diaries: [D.filter((x) => x.published).length + ' published · ' + D.filter((x) => !x.published).length + ' drafts', when(latest(D, 'created_at', 'published_at'))],
      lessons: [plural(L.length, 'teaching plan'), when(latest(L, 'updated_at', 'created_at'))],
      apprentices: [AL.filter((x) => x.lesson_status === 'released').length + ' released · ' + AL.filter((x) => x.lesson_status === 'ready').length + ' ready to release', when(latest(AL, 'updated_at'))],
      library: [Lb.length ? plural(Lb.length, 'book') : 'Empty: start the shelves', when(latest(Lb, 'updated_at', 'created_at'))],
      grimoire: [plural(sp.length, 'spell'), when(latest(sp, 'updated_at'))], apothecary: [plural(po.length, 'potion'), when(latest(po, 'updated_at'))],
      relations: [plural(B.length, 'person', 'people'), when(latest(B, 'created_at'))], timeline: [plural(P.length, 'event') + ' + diary dates', when(latest(P, 'updated_at'))]
    };
    const secs = RP_SECTIONS.concat([['timeline', '🕰️', 'Timeline 1890–91', 'Amara’s year in order: diary entries by in-story date, events and linked experiments.']]);
    return { html: `
      <section class="hub hub-cc"><p class="eyebrow">✦ Section</p><h1>🎀 Hogwarts RP</h1><p class="hub-sub">Amara’s world, all of it private to you.</p></section>
      <div class="g-grid cc-grid">${secs.filter((x) => x[0] !== 'apprentices' || (me && me.is_owner)).map((x) => { const i = info[x[0]] || ['', '']; return '<a class="gcard" href="#/' + x[0] + '"><span class="g-name">' + x[1] + ' ' + esc(x[2]) + '</span><span class="g-effect">' + esc(x[3]) + '</span>' + (i[0] ? '<span class="g-tags"><span class="pill">' + esc(i[0]) + '</span></span>' : '') + (i[1] ? '<span class="g-when">' + esc(i[1]) + '</span>' : '') + '</a>'; }).join('')}</div>` };
  }
  const PASTELS = ['#fff3c4', '#ffd9e6', '#d6efe0', '#d9e6ff', '#ead9ff', '#ffe2cc', '#d3f0f0', '#f1fbc9'];
  const pastelOf = (id) => PASTELS[Number(id) % PASTELS.length];
  const visitorToken = () => {
    try {
      let t = localStorage.getItem('dtok');
      if (!t || t.length < 16) { t = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('dtok', t); }
      return t;
    } catch (e) { return window.__dtok || (window.__dtok = String(Math.random()).slice(2, 12) + String(Date.now()) + 'visitor'); }
  };
  const likedSet = () => { try { return new Set(JSON.parse(localStorage.getItem('dliked') || '[]')); } catch (e) { return new Set(); } };
  const saveLiked = (s) => { try { localStorage.setItem('dliked', JSON.stringify(Array.from(s))); } catch (e) { /* ignore */ } };
  const cmtHtml = (c) => '<div class="pub-comment"><p class="pc-head"><b>' + esc(c.name) + '</b> <small>' + esc(diaryDate(c.created_at)) + '</small></p><p>' + esc(c.body) + '</p></div>';
  const CHAPTER_LOST = '<header class="dia-ch-head"><h2>The Lost Pages</h2><p class="dia-ch-sub">Some memories are lost to the ashes.</p><p class="dia-ash"><span>001</span><span>002</span><span>003</span><span>004</span><span>005</span></p><p class="dia-ch-note">Entries 001–005 were permanently destroyed when Amara’s original diary was burnt.</p></header>';
  const CHAPTERS = { rec: ['The Recovered Pages', 'Some pages may have been reduced to ash, but the memories remain.'], fresh: ['A New Chapter', 'From the ashes, a legacy remains.'] };
  const chHead = (k) => '<header class="dia-ch-head"><h2>' + CHAPTERS[k][0] + '</h2><p class="dia-ch-sub">' + CHAPTERS[k][1] + '</p></header>';
  const entryLabel = (n) => n ? (n <= 13 ? 'Recovered Entry — ' : 'Diary Entry — ') + String(n).padStart(3, '0') : '';
  const DIVIDER = '<div class="dia-divider" aria-hidden="true"><span></span><i>✦</i><span></span></div>';

  // ---- Turn-the-page book view for the diary lists (private and public) ----
  const bookState = {}; let bookKeys = null;
  function bookify(root, key) {
    const groups = [];
    const lab = (el, d) => ((el && el.querySelector('h2')) || {}).textContent || d;
    if (key === 'priv') {
      Array.from(root.querySelectorAll('.dia-chapter')).forEach((sec) => {
        const kids = Array.from(sec.children), grid = kids.find((c) => c.classList.contains('dia-grid'));
        groups.push({ head: kids.find((c) => c.classList.contains('dia-ch-head')), title: lab(sec, 'Pages'), items: grid ? Array.from(grid.children) : [], foot: kids.filter((c) => c.classList.contains('dia-add') || c.classList.contains('dia-empty')) });
      });
    } else {
      let g = null;
      Array.from(root.children).forEach((el) => {
        if (el.classList.contains('dia-divider')) return;
        if (el.classList.contains('dia-ch-head')) { g = { head: el, title: lab(el, 'Pages'), items: [], foot: [] }; groups.push(g); return; }
        if (!g) { g = { head: null, title: 'Pages', items: [], foot: [] }; groups.push(g); }
        g.items.push(el);
      });
    }
    if (!groups.length) return;
    const bucket = () => (window.innerWidth < 600 ? 3 : window.innerWidth < 900 ? 4 : 6);
    let per = bucket(), leaves = [], cur = 0;
    root.classList.add('dbk-on');
    root.innerHTML = '<nav class="dbk-nav dbk-top" aria-label="Diary pages"><button type="button" class="dbk-btn" data-dbk="prev">← Previous</button><div class="dbk-tabs"></div><button type="button" class="dbk-btn" data-dbk="next">Next →</button></nav><div class="dbk-stage"></div><nav class="dbk-nav dbk-bot" aria-label="Diary pages"><button type="button" class="dbk-btn" data-dbk="prev">← Previous</button><span class="dbk-count" aria-live="polite"></span><button type="button" class="dbk-btn" data-dbk="next">Next →</button></nav>';
    const stage = root.querySelector('.dbk-stage'), tabs = root.querySelector('.dbk-tabs'), count = root.querySelector('.dbk-count');
    const build = () => {
      stage.innerHTML = ''; leaves = []; const intro = [];
      groups.forEach((g, gi) => {
        if (!g.items.length && !g.foot.length && g.head && gi < groups.length - 1) { intro.push(g.head); return; }   // the Lost Pages note rides at the top of the first page
        const n = Math.max(1, Math.ceil(g.items.length / per));
        for (let i = 0; i < n; i++) {
          const leaf = document.createElement('section'); leaf.className = 'dbk-leaf'; leaf.hidden = true;
          if (i === 0) { intro.splice(0).forEach((h) => { leaf.appendChild(h); leaf.insertAdjacentHTML('beforeend', DIVIDER); }); if (g.head) leaf.appendChild(g.head); }
          else leaf.insertAdjacentHTML('beforeend', '<header class="dia-ch-head dbk-cont"><h2>' + esc(g.title) + '</h2><p class="dia-ch-sub">continued</p></header>');
          const chunk = g.items.slice(i * per, (i + 1) * per);
          if (chunk.length) { const grid = document.createElement('div'); grid.className = (key === 'priv' ? 'g-grid dia-grid ' : '') + 'dbk-grid'; chunk.forEach((c) => grid.appendChild(c)); leaf.appendChild(grid); }
          if (i === n - 1) g.foot.forEach((f) => leaf.appendChild(f));
          leaf._g = gi; leaf._first = g.items[i * per] || null; leaf._i = i;
          stage.appendChild(leaf); leaves.push(leaf);
        }
      });
      tabs.innerHTML = groups.map((g, gi) => !leaves.some((l) => l._g === gi) ? '' : '<button type="button" class="dbk-tab" data-dbk="tab" data-g="' + gi + '">' + esc(g.title) + '</button>').join('');
    };
    const show = (n, dir) => {
      n = Math.max(0, Math.min(leaves.length - 1, n));
      leaves.forEach((l, i) => { l.hidden = i !== n; l.classList.remove('turn-next', 'turn-prev'); });
      if (dir) { const l = leaves[n]; void l.offsetWidth; l.classList.add(dir > 0 ? 'turn-next' : 'turn-prev'); }
      cur = n; bookState[key] = n;
      root.querySelectorAll('[data-dbk="prev"]').forEach((b) => { b.disabled = n === 0; });
      root.querySelectorAll('[data-dbk="next"]').forEach((b) => { b.disabled = n === leaves.length - 1; b.textContent = n === 0 && leaves.length > 1 ? 'Turn the page →' : 'Next →'; });
      count.textContent = 'Page ' + (n + 1) + ' of ' + leaves.length;
      root.querySelectorAll('.dbk-tab').forEach((b) => { const on = Number(b.getAttribute('data-g')) === leaves[n]._g; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    };
    const turn = (n, dir) => {
      show(n, dir);
      const top = root.getBoundingClientRect().top;
      if (top < 0 && dir !== undefined) window.scrollBy({ top: top - 8, behavior: 'smooth' });
    };
    build(); show(Math.min(bookState[key] || 0, leaves.length - 1), 0);
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-dbk]'); if (!b || b.disabled) return;
      const a = b.getAttribute('data-dbk');
      if (a === 'prev') turn(cur - 1, -1);
      else if (a === 'next') turn(cur + 1, 1);
      else if (a === 'tab') { const gi = Number(b.getAttribute('data-g')); const i = leaves.findIndex((l) => l._g === gi); turn(i, i > cur ? 1 : -1); }
    });
    let sx = 0, sy = 0;
    stage.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', (e) => { const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 70 && Math.abs(dy) < 50) turn(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); }, { passive: true });
    if (bookKeys) document.removeEventListener('keydown', bookKeys);
    bookKeys = (ev) => {
      if (!document.body.contains(root) || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const t = ev.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')) return; if (t && t.isContentEditable) return;
      if (document.querySelector('.modal-back, .modal, dialog[open]')) return;
      if (ev.key === 'ArrowRight') turn(cur + 1, 1); else if (ev.key === 'ArrowLeft') turn(cur - 1, -1);
    };
    document.addEventListener('keydown', bookKeys);
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => {
      if (!document.body.contains(root) || bucket() === per) return;
      const first = leaves[cur] && leaves[cur]._first, g = leaves[cur] ? leaves[cur]._g : 0; per = bucket(); build();
      const li = first ? Math.floor(groups[g].items.indexOf(first) / per) : 0;
      const i = leaves.findIndex((l) => l._g === g && l._i === li);
      show(i < 0 ? 0 : i, 0); }, 150); });
  }

  // Turn an entry into a real book: two fixed-height pages side by side, and you turn the page instead of scrolling.
  /* ---------- a real book: StPageFlip, soft paper leaves, hard covers ---------- */
  function bookFlip(book) {
    if (!(window.St && window.St.PageFlip) || !book) return false;
    if (book.classList.contains('sfb')) return true;
    const pagesEl = book.querySelector('.book-pages'), txt0 = pagesEl && pagesEl.querySelector('.book-text');
    if (!txt0) return false;
    const pics = book.querySelector(':scope > .book-pics'), sign0 = txt0.querySelector('.book-sign');
    if (pics) { if (sign0) txt0.insertBefore(pics, sign0); else txt0.appendChild(pics); }
    const src = txt0.cloneNode(true);
    src.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); src.removeAttribute('id');
    const fromTxt = ((txt0.querySelector('.book-from') || {}).textContent || '').replace(/^From the diary of\s*/i, '');
    const nm = fromTxt.split('·')[0].trim(), label = (fromTxt.split('·')[1] || '').trim();
    const meta = { name: /^amara$/i.test(nm) ? 'Amara Bellamy' : nm, label, title: ((txt0.querySelector('.book-head h1') || {}).textContent || '').trim(), date: ((txt0.querySelector('.book-date') || {}).textContent || '').trim() };
    const figs = Array.prototype.slice.call(src.querySelectorAll('.body figure img')), ratio = new Map();
    const preload = () => Promise.all(figs.map((im) => new Promise((res) => { const t = new Image(); const ok = () => { ratio.set(im, (t.naturalWidth / t.naturalHeight) || 1.4); res(); }; t.onload = ok; t.onerror = ok; t.src = im.getAttribute('src'); setTimeout(ok, 6000); })));
    const sizePics = (colW, maxH) => figs.forEach((im) => {
      const r = ratio.get(im) || 1.4, wide = !!im.closest('figure.wide'), want = colW * (wide ? 1 : 0.78); let w = Math.min(want, maxH * r); const h = w / r;
      im.style.width = Math.round(w) + 'px'; im.style.height = Math.round(h) + 'px'; im.removeAttribute('loading');
    });
    const holder = document.createElement('div'); holder.className = 'sfb-holder';
    const nav = document.createElement('div'); nav.className = 'pg-nav sfb-nav';
    nav.innerHTML = '<button type="button" class="btn small ghost" data-pg="prev">← Turn back</button><span class="pg-count" aria-live="polite"></span><button type="button" class="btn small ghost" data-pg="next">Turn the page →</button>';
    const bPrev = nav.querySelector('[data-pg="prev"]'), bNext = nav.querySelector('[data-pg="next"]'), cnt = nav.querySelector('.pg-count');
    const FT = 1100;
    let pf = null, key = '', cur = 0, total = 1, N = 0, state = 'read', portrait = false, timer = 0;
    const reduce = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const geom = () => {
      const cs = getComputedStyle(book), fs = book.classList.contains('fs');
      const availW = Math.floor(book.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
      const por = availW < 760, maxH = fs ? window.innerHeight * 0.86 : Math.min(window.innerHeight * 0.84, 900);
      let Wp = por ? availW : Math.floor(availW / 2), Hp = Wp / 0.72;
      if (Hp > maxH) { Hp = maxH; Wp = Math.min(Wp, Hp * 0.72); }
      if (Hp < 380) { Hp = 380; Wp = Math.min(Wp, Math.floor(Hp * 0.8)); }
      return { availW, por, fs, Wp: Math.floor(Wp), Hp: Math.floor(Hp) };
    };
    const coverHtml = () => '<div class="sfc-frame"><p class="sfc-top">✦ Hogwarts · 1890 ✦</p><p class="sfc-of">The Diary of</p><h2 class="sfc-name">' + esc(meta.name) + '</h2><p class="sfc-orn">✦</p>' +
      (meta.label ? '<p class="sfc-label">' + esc(meta.label) + '</p>' : '') + '<p class="sfc-title">' + esc(meta.title) + '</p>' + (meta.date ? '<p class="sfc-date">' + esc(meta.date) + '</p>' : '') + '<p class="sfc-hint">open the cover</p></div>';
    const setNav = () => {
      const last = total - 1;
      cnt.textContent = cur <= 0 ? '📖 The cover' : cur >= last ? '📖 The end' : '📖 Page ' + Math.min(Math.max(cur - 1, 1), N) + ' of ' + N;
      bPrev.disabled = cur <= 0; bNext.disabled = cur >= last;
    };
    const build = () => {
      const g = geom(), k = [g.availW, g.Hp, g.fs].join('|');
      if (pf && k === key) return; if (g.availW < 200) return; key = k;
      const keep = pf ? pf.getCurrentPageIndex() : 0, frac = total > 1 ? keep / (total - 1) : 0;
      if (pf) { try { pf.destroy(); } catch (e) { /* already gone */ } pf = null; }
      holder.textContent = ''; portrait = g.por;
      const Wp = g.Wp, Hp = g.Hp, padX = Math.max(22, Math.min(54, Math.round(Wp * 0.085))), padT = Math.round(Hp * 0.06), padB = Math.round(Hp * 0.085);
      const textW = Wp - padX * 2 - 10, GAP = padX * 2;
      holder.style.setProperty('--colw', textW + 'px'); holder.style.setProperty('--gap', GAP + 'px');
      holder.style.setProperty('--padIn', (padX + 10) + 'px'); holder.style.setProperty('--padOut', padX + 'px');
      holder.style.setProperty('--padT', padT + 'px'); holder.style.setProperty('--padB', padB + 'px');
      holder.style.width = (g.por ? Wp : Wp * 2) + 'px'; holder.style.maxWidth = '100%'; holder.style.height = Hp + 'px';
      const edgeL = document.createElement('div'), edgeR = document.createElement('div'); edgeL.className = 'sfb-edge l'; edgeR.className = 'sfb-edge r'; holder.append(edgeL, edgeR);
      sizePics(textW, Math.round(Hp * 0.42));
      const probe = src.cloneNode(true); probe.classList.add('sfb-col'); probe.style.visibility = 'hidden';
      const lh0 = parseFloat(getComputedStyle(probe).lineHeight);
      holder.appendChild(probe);
      const lh = parseFloat(getComputedStyle(probe).lineHeight) || lh0 || 28;
      const th = Math.max(lh * 6, Math.floor((Hp - padT - padB) / lh) * lh);
      holder.style.setProperty('--th', th + 'px'); holder.style.setProperty('--lh', lh + 'px');
      N = Math.max(1, Math.round((probe.scrollWidth + GAP) / (textW + GAP))); probe.remove();
      const NN = N + (N % 2);     // leaves come in pairs, so the last one may be a blank
      const mk = (cls, dens, html) => { const d = document.createElement('div'); d.className = 'sfp ' + cls; d.setAttribute('data-density', dens); d.innerHTML = html; return d; };
      const side = (i) => (g.por || i % 2 === 0) ? 'sfp-r' : 'sfp-l';
      const els = [mk('sfp-cover sfp-front', 'hard', coverHtml()),
        mk('sfp-end ' + side(1), 'hard', '<div class="sfe-orn"><p>Ex Libris</p><h3>' + esc(meta.name) + '</h3><p class="sfe-star">✦</p><p class="sfe-sub">Hogwarts School of Witchcraft and Wizardry<br>MDCCCXC</p></div>')];
      for (let i = 0; i < NN; i++) {
        const d = mk('sfp-text ' + side(i + 2), 'soft', '<div class="sfp-in"><div class="sfp-clip"></div><span class="sfp-no">' + (i < N ? (i + 1) : '') + '</span></div>');
        if (i < N) { const c = src.cloneNode(true); c.classList.add('sfb-col'); c.style.left = (-i * (textW + GAP)) + 'px'; d.querySelector('.sfp-clip').appendChild(c); }
        els.push(d);
      }
      els.push(mk('sfp-end ' + side(NN + 2), 'hard', '<div class="sfe-orn"><p class="sfe-star">✦</p></div>'));
      els.push(mk('sfp-cover sfp-back', 'hard', '<div class="sfc-frame"><p class="sfc-orn big">✦</p><p class="sfc-hint">as always, ♡</p></div>'));
      total = els.length;
      const el = document.createElement('div'); el.className = 'sfb-book'; holder.appendChild(el);
      pf = new window.St.PageFlip(el, { width: Wp, height: Hp, size: 'fixed', showCover: true, usePortrait: true, drawShadow: true, maxShadowOpacity: 0.42,
        flippingTime: reduce() ? 1 : FT, showPageCorners: !reduce(), mobileScrollSupport: true, swipeDistance: 24, clickEventForward: true, useMouseEvents: true, autoSize: true, startZIndex: 3 });
      pf.loadFromHTML(els);
      const edgeFor = (i) => (g.por ? 0 : i <= 0 ? -1 : i >= total - 1 ? 1 : 0);
      const layers = (n, dir) => { const o = []; for (let i = 1; i <= n; i++) o.push((dir * i) + 'px ' + i + 'px 0 ' + (i % 2 ? '#e9dab8' : '#cdb78a')); return o.join(','); };
      const setSpot = (i, early) => {
        const e = edgeFor(i), f = total > 1 ? Math.min(1, Math.max(0, i / (total - 1))) : 0;
        holder.style.transform = 'translate3d(' + (e * Wp / 2) + 'px,0,0)'; if (!early || e !== 0) holder.classList.toggle('closed', e !== 0);
        edgeL.style.boxShadow = layers(2 + Math.round(7 * f), -1); edgeR.style.boxShadow = layers(2 + Math.round(7 * (1 - f)), 1);
      };
      holder.style.transition = reduce() ? 'none' : 'transform ' + FT + 'ms cubic-bezier(.65,0,.35,1)';
      pf.on('flip', (e) => { cur = e.data; setNav(); setSpot(cur); });
      pf.on('changeState', (e) => {
        const st = e.data;
        if (st === 'flipping') {
          holder.classList.add('flipping');
          let dir = 0; try { const c = pf.getFlipController().getCalculation(); dir = c ? c.getDirection() : 0; } catch (er) { dir = 0; }
          const nxt = dir === 0 ? Math.min(total - 1, cur <= 0 ? 1 : cur + 2) : (cur >= total - 1 ? total - 3 : cur <= 1 ? 0 : cur - 2);
          setSpot(nxt, true); try { Sound.flip(); } catch (er) { /* no sound */ }
        } else if (st === 'read') { holder.classList.remove('flipping'); setSpot(cur); }
        state = st;
      });
      cur = 0;
      if (keep > 0) { const idx = keep >= (total - 1) ? total - 1 : Math.max(1, Math.round(frac * (total - 1))); try { pf.turnToPage(idx); cur = idx; } catch (e) { /* stay on the cover */ } }
      setNav(); const tr = holder.style.transition; holder.style.transition = 'none'; setSpot(cur); void holder.offsetWidth; holder.style.transition = tr;
    };
    const go = (d) => { if (!pf || !(state === 'read' || state === 'fold_corner')) return; if (d > 0) pf.flipNext('top'); else pf.flipPrev('top'); };
    nav.addEventListener('click', (ev) => { const b = ev.target.closest('[data-pg]'); if (b) go(b.getAttribute('data-pg') === 'next' ? 1 : -1); });
    const stop = () => { clearTimeout(timer); document.removeEventListener('keydown', kd); window.removeEventListener('resize', onResize); if (ro) ro.disconnect(); if (pf) { try { pf.destroy(); } catch (e) { /* gone */ } pf = null; } };
    function kd(ev) {
      if (!document.body.contains(book)) { stop(); return; }
      if (ev.altKey || ev.ctrlKey || ev.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || '') || (ev.target && ev.target.isContentEditable)) return;
      if (ev.key === 'ArrowRight') { go(1); } else if (ev.key === 'ArrowLeft') { go(-1); }
    }
    function onResize() { clearTimeout(timer); timer = setTimeout(() => { if (!document.body.contains(book)) { stop(); return; } build(); }, 160); }
    let ro = null;
    try {
      pagesEl.replaceWith(holder); holder.after(nav); book.classList.add('sfb');
      if (figs.length) { holder.style.minHeight = '20rem'; holder.style.width = '100%'; cnt.textContent = '📖 opening the book…'; preload().then(() => { if (document.body.contains(book)) { try { build(); } catch (e2) { if (window.console) console.error(e2); } } }); }
      else build();
    } catch (e) {
      if (window.console) console.error('book fell back to the simple reader', e);
      book.classList.remove('sfb'); nav.remove(); if (pf) { try { pf.destroy(); } catch (er) { /* gone */ } } holder.replaceWith(pagesEl); return false;
    }
    document.addEventListener('keydown', kd); window.addEventListener('resize', onResize);
    if (window.ResizeObserver) { ro = new ResizeObserver(onResize); ro.observe(book); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { key = ''; if (document.body.contains(book)) build(); });
    return true;
  }
  const readBook = (b) => { let ok = false; try { ok = bookFlip(b); } catch (e) { ok = false; } if (!ok) pageBook(b); };
  function pageBook(book) {
    const box = book && book.querySelector('.book-pages'), txt = box && box.querySelector('.book-text');
    if (!box || !txt || book.classList.contains('pgd')) return;
    const pics = book.querySelector(':scope > .book-pics'), sign = txt.querySelector('.book-sign');
    if (pics) { if (sign) txt.insertBefore(pics, sign); else txt.appendChild(pics); }
    book.classList.add('pgd');
    const nav = document.createElement('div'); nav.className = 'pg-nav'; nav.hidden = true;
    nav.innerHTML = '<button type="button" class="btn small ghost" data-pg="prev">← Turn back</button><span class="pg-count" aria-live="polite"></span><button type="button" class="btn small ghost" data-pg="next">Turn the page →</button>';
    box.after(nav);
    const bPrev = nav.querySelector('[data-pg="prev"]'), bNext = nav.querySelector('[data-pg="next"]'), cnt = nav.querySelector('.pg-count');
    let spread = 0, spreads = 1, W = 0, G = 0, key = '';
    const show = () => {
      txt.style.transform = 'translateX(' + (-spread * (W + G)) + 'px)';
      nav.hidden = spreads <= 1;
      cnt.textContent = '📖 ' + (spread + 1) + ' of ' + spreads;
      bPrev.disabled = spread <= 0; bNext.disabled = spread >= spreads - 1;
    };
    const lay = (force) => {
      const w = box.getBoundingClientRect().width; if (!w) return;
      const k = w + '|' + window.innerHeight + '|' + book.classList.contains('fs');
      if (!force && k === key) return; key = k;
      const one = window.innerWidth < 760 || w < 560, n = one ? 1 : 2;
      G = one ? 24 : Math.round(Math.min(90, Math.max(40, w * 0.06))); W = w;
      const colw = Math.floor((w - (n - 1) * G) / n) - 1;   // a hair under, so rounding can never drop us to one column
      txt.style.setProperty('--colw', colw + 'px'); txt.style.setProperty('--gap', G + 'px');
      txt.style.transition = 'none';
      const line = parseFloat(getComputedStyle(txt).lineHeight) || 28;
      const rows = Math.max(8, Math.floor(Math.max(340, Math.min(window.innerHeight * 0.68, 780)) / line));
      const real = (w - (n - 1) * G) / n, count = () => Math.max(1, Math.ceil(Math.round((txt.scrollWidth + G) / (real + G)) / n));
      box.style.height = rows * line + 'px'; spreads = count();
      if (spreads === 1) {   // a short page: shrink the book to fit instead of leaving it half empty
        let lo = 6, hi = rows;
        while (lo < hi) { const mid = Math.floor((lo + hi) / 2); box.style.height = mid * line + 'px'; if (count() === 1) hi = mid; else lo = mid + 1; }
        box.style.height = lo * line + 'px';
      }
      spread = Math.min(spread, spreads - 1); show();
      requestAnimationFrame(() => { txt.style.transition = ''; });
    };
    let busy = false;
    const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* a leaf that really turns: a copy of the page lifts, swings over the spine in 3D, and lands on the other side */
    const flip = (from, to, done) => {
      const two = W >= 560 && window.innerWidth >= 760, fwd = to > from, half = two ? W / 2 : W;
      const bg = getComputedStyle(box).backgroundImage, paper = 'background-color:#fffefb;' + (bg && bg !== 'none' ? 'background-image:' + bg + ';' : '');
      const H = box.getBoundingClientRect().height, tw = txt.offsetWidth, th = txt.offsetHeight;
      const clip = (spreadNo, off, w, left, style) => {
        const c = document.createElement('div');
        c.style.cssText = 'position:absolute;top:0;height:' + H + 'px;width:' + w + 'px;left:' + left + 'px;overflow:hidden;' + (style || '');
        const t = txt.cloneNode(true);
        t.removeAttribute('id'); t.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        t.style.cssText += ';position:absolute;top:0;left:' + (-off) + 'px;width:' + tw + 'px;height:' + th + 'px;transition:none;transform:translateX(' + (-spreadNo * (W + G)) + 'px)';
        c.appendChild(t); return c;
      };
      const stage = document.createElement('div'); stage.className = 'pg-stage'; stage.setAttribute('aria-hidden', 'true');
      stage.style.cssText = 'position:absolute;inset:0;perspective:5200px;pointer-events:none;z-index:5;';
      // what stays put while the leaf is in the air: the half of the old spread the leaf has not uncovered
      let stay = null;
      if (two) stay = fwd ? clip(from, 0, half, 0, paper) : clip(from, half, half, half, paper);
      const lf = document.createElement('div');
      lf.style.cssText = 'position:absolute;top:0;height:' + H + 'px;width:' + half + 'px;transform-style:preserve-3d;will-change:transform;' +
        (fwd ? 'left:' + (W - half) + 'px;transform-origin:left center;' : 'left:0;transform-origin:right center;');
      const face = (inner, back) => {
        const f = document.createElement('div');
        f.style.cssText = 'position:absolute;inset:0;overflow:hidden;box-shadow:0 0 1.1rem rgba(40,20,40,.3);backface-visibility:hidden;-webkit-backface-visibility:hidden;' + (back ? 'transform:rotateY(180deg);' : '');
        f.appendChild(inner); const sh = document.createElement('div');
        sh.style.cssText = 'position:absolute;inset:0;opacity:0;background:linear-gradient(' + ((fwd !== !!back) ? '90deg' : '270deg') + ',rgba(60,30,50,0),rgba(60,30,50,.16));';
        f.appendChild(sh); return [f, sh];
      };
      const frontClip = two ? (fwd ? clip(from, half, half, 0, paper) : clip(from, 0, half, 0, paper)) : clip(from, 0, W, 0, paper);
      const backClip = two ? (fwd ? clip(to, 0, half, 0, paper) : clip(to, half, half, 0, paper)) : clip(to, 0, W, 0, paper);
      frontClip.style.left = '0'; backClip.style.left = '0';
      const [ff, fs] = face(frontClip, false), [bf, bs] = face(backClip, true);
      if (!two) bf.style.background = '#f4ecdd';
      lf.appendChild(ff); lf.appendChild(bf);
      if (stay) stage.appendChild(stay); stage.appendChild(lf); box.appendChild(stage);
      const end = fwd ? -180 : 180, ms = 640;
      const anim = lf.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + end + 'deg)' }], { duration: ms, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
      fs.animate([{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 1 }], { duration: ms, fill: 'forwards' });
      bs.animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
      const fin = () => { stage.remove(); done(); };
      anim.onfinish = fin; anim.oncancel = fin;
    };
    const turn = (d) => {
      if (busy) return;
      const t = Math.max(0, Math.min(spreads - 1, spread + d)); if (t === spread) return;
      const from = spread; spread = t;
      try { Sound.flip(); } catch (e) { /* no sound */ }
      if (reduce() || !box.animate) { show(); return; }
      busy = true; txt.style.transition = 'none';
      flip(from, t, () => { busy = false; requestAnimationFrame(() => { txt.style.transition = ''; }); });
      show(); txt.style.transition = 'none';
    };
    nav.addEventListener('click', (ev) => { const b = ev.target.closest('[data-pg]'); if (b) turn(b.getAttribute('data-pg') === 'next' ? 1 : -1); });
    box.addEventListener('click', (ev) => {
      if (ev.target.closest('a,button,input,textarea,select') || spreads <= 1) return;
      const r = box.getBoundingClientRect(), x = ev.clientX - r.left;
      if (x > r.width * 0.86) turn(1); else if (x < r.width * 0.14) turn(-1);
    });
    let sx = null, sy = 0;
    box.addEventListener('touchstart', (ev) => { sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', (ev) => {
      if (sx === null) return; const dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) turn(dx < 0 ? 1 : -1);
    }, { passive: true });
    const kd = (ev) => {
      if (!document.body.contains(book)) { document.removeEventListener('keydown', kd); return; }
      if (ev.altKey || ev.ctrlKey || ev.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName || '') || (ev.target && ev.target.isContentEditable)) return;
      if (ev.key === 'ArrowRight') { turn(1); } else if (ev.key === 'ArrowLeft') { turn(-1); }
    };
    document.addEventListener('keydown', kd);
    txt.addEventListener('load', () => lay(true), true);
    if (window.ResizeObserver) new ResizeObserver(() => lay(false)).observe(book); else window.addEventListener('resize', () => lay(false));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => lay(true));
    lay(true);
  }
  async function viewPublicDiary() {
    const om = location.hash.match(/^#\/(?:public|page)\/(\d+)/), oneId = om ? Number(om[1]) : 0;
    let es, numbered = true;
    try { es = await q(sb.from('diary_entries').select('id,title,body,images,created_at,entry_date,entry_no').eq('published', true).order('created_at', { ascending: true }).limit(100)); }
    catch (e) { numbered = false; es = await q(sb.from('diary_entries').select('id,title,body,images,created_at,entry_date').eq('published', true).order('created_at', { ascending: false }).limit(100)); }
    if (numbered && es.some((e) => !e.entry_no)) numbered = false;
    if (numbered) es.sort((x, y) => x.entry_no - y.entry_no);
    const sty = (e) => 'style="--tilt:' + ((((Number(e.id) * 7) % 5) - 2) * 0.7) + 'deg;--pin:' + ['#1a5c3f', '#d9467d', '#c9a24a'][Number(e.id) % 3] + ';--bg:' + PASTELS[Number(e.id) % PASTELS.length] + '"';
    if (oneId) es = es.filter((e) => e.id === oneId);
    const ids = es.map((e) => e.id);
    let comments = [], likes = [], paused = false;
    if (ids.length) {
      try { comments = await q(sb.from('diary_comments').select('id,entry_id,name,body,created_at').in('entry_id', ids).order('created_at', { ascending: true })); } catch (e) { comments = []; }
      try { likes = await q(sb.rpc('diary_like_counts', { p_ids: ids })); } catch (e) { likes = []; }
    }
    try { const ps = await q(sb.from('public_settings').select('value').eq('key', 'comments_paused')); paused = !!(ps[0] && ps[0].value === '1'); } catch (e) { paused = false; }
    const liked = likedSet(), loadedAt = Date.now();
    const cnt = (id) => { const r = (likes || []).find((x) => x.entry_id === id); return r ? Number(r.likes) : 0; };
    const cof = (id) => comments.filter((c) => c.entry_id === id);
    const pics = (e) => (e.images || []).length ? '<div class="polaroids">' + e.images.map((u, k) => '<a class="polaroid" style="--r:' + ((((k * 5 + Number(e.id)) % 5) - 2) * 1.4) + 'deg" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('') + '</div>' : '';
    const snip = (e) => `
        <a class="paper pub-entry pub-snip" href="#/public/${e.id}" ${sty(e)}><span class="pin" aria-hidden="true"></span>${e.entry_no ? '<span class="dia-no pub-no' + (e.entry_no <= 13 ? ' rec' : '') + '">' + esc(entryLabel(e.entry_no)) + '</span>' : ''}<h2>${esc(e.title || 'Untitled page')}</h2><p class="muted">${esc(e.entry_date || diaryDate(e.created_at))}</p>
          ${(e.images || []).length ? '<span class="snip-img"><img src="' + esc(e.images[0]) + '" alt="" loading="lazy">' + (e.images.length > 1 ? '<em>+' + (e.images.length - 1) + '</em>' : '') + '</span>' : ''}
          <p class="snip-text">${esc(excerpt(e.body, 150))}</p>
          <span class="snip-more">Read the full page →</span><span class="snip-stats">♡ ${cnt(e.id)} · 💬 ${cof(e.id).length}</span></a>`;
    const lostBlock = CHAPTER_LOST.replace('dia-ch-head', 'dia-ch-head pub-ch'), DIVIDER_P = DIVIDER.replace('dia-divider', 'dia-divider pub-ch');
    return { html: `
      <section class="pub-hero"><p class="eyebrow">✦ Hogwarts School of Witchcraft and Wizardry · 1890 ✦</p><h1>${esc(DIARY_TITLE)}</h1><p class="hub-sub pub-quote">“One ought to know where one comes from.”</p></section>
      ${oneId ? '' : '<div class="pub-list">'}${es.length ? (oneId ? es.map((e) => `
        <div class="pub-full"><article class="book pub-book" id="e${e.id}" style="--bg:${pastelOf(e.id)}">
          <div class="book-pages"><div class="book-text">
            <header class="book-head"><p class="book-from">From the diary of Amara${e.entry_no ? ' · ' + esc(entryLabel(e.entry_no)) : ''}</p><h1>${esc(e.title || 'Untitled page')}</h1><p class="book-date">${esc(e.entry_date || diaryDate(e.created_at))}</p></header>
            <div class="body">${md(e.body, e.images, (e._u = new Set()))}</div><p class="book-sign">as always,<br>Amara Bellamy ♡</p></div></div>
          ${(e.images || []).filter((u, k) => !e._u.has(k + 1)).length ? '<div class="polaroids book-pics">' + e.images.filter((u, k) => !e._u.has(k + 1)).map((u, k) => '<a class="polaroid" style="--r:' + ((((k * 5 + Number(e.id)) % 5) - 2) * 1.4) + 'deg" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('') + '</div>' : ''}
          <footer class="book-foot pub-react">
            <a class="btn small ghost" href="#/public">← All pages</a>
            <span class="pub-react-btns"><button type="button" class="pub-like${liked.has(e.id) ? ' on' : ''}" data-pl="${e.id}" aria-pressed="${liked.has(e.id)}" aria-label="Like this page"><span class="heart">${liked.has(e.id) ? '♥' : '♡'}</span> <b>${cnt(e.id)}</b></button>
            <button type="button" class="pub-toggle" data-pt="${e.id}" aria-expanded="true">💬 <b>${cof(e.id).length}</b> comment${cof(e.id).length === 1 ? '' : 's'}</button></span>
          </footer></article>
          <section class="pub-comments pub-comments-open" id="pc${e.id}">
            <h3>Comments</h3>
            <div class="pc-list">${cof(e.id).map(cmtHtml).join('') || '<p class="muted small pc-none">No comments yet. Be the first.</p>'}</div>
            ${paused ? '<p class="muted small">Comments are paused for now.</p>' : `<form class="pc-form" data-pf="${e.id}" autocomplete="off">
              <input name="name" maxlength="40" placeholder="Your name (optional)" aria-label="Your name">
              <textarea name="body" maxlength="500" rows="3" placeholder="Write a kind comment…" aria-label="Your comment" required></textarea>
              <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
              <p class="pc-msg form-msg" role="alert"></p>
              <button class="btn small" type="submit">Post comment</button></form>`}
          </section></div>`).join('') : (numbered ? lostBlock + (es.filter((e) => e.entry_no <= 13).length ? DIVIDER_P + chHead('rec').replace('dia-ch-head', 'dia-ch-head pub-ch') + es.filter((e) => e.entry_no <= 13).map(snip).join('') : '') + (es.filter((e) => e.entry_no > 13).length ? DIVIDER_P + chHead('fresh').replace('dia-ch-head', 'dia-ch-head pub-ch') + es.filter((e) => e.entry_no > 13).map(snip).join('') : '') : es.map(snip).join(''))) : (numbered && !oneId ? lostBlock : '') + '<p class="empty">' + (oneId ? 'That page is not here.' : 'No pages yet. Check back soon.') + '</p>'}${oneId ? '' : '</div>'}`,
      after() {
        const root = document.querySelector('.pub-full, .pub-list'); if (!root) return;
        if (root.classList.contains('pub-list')) bookify(root, 'pub');
        else readBook(root.querySelector('.book'));
        root.addEventListener('click', async (ev) => {
          const lk = ev.target.closest('[data-pl]'), tg = ev.target.closest('[data-pt]');
          if (tg) { const box = $('#pc' + tg.getAttribute('data-pt')); box.hidden = !box.hidden; tg.setAttribute('aria-expanded', String(!box.hidden)); return; }
          if (!lk) return;
          const id = Number(lk.getAttribute('data-pl'));
          try {
            const n = await q(sb.rpc('diary_like', { p_entry: id, p_token: visitorToken() }));
            const s = likedSet(); if (s.has(id)) s.delete(id); else s.add(id); saveLiked(s);
            lk.classList.toggle('on', s.has(id)); lk.setAttribute('aria-pressed', String(s.has(id)));
            lk.querySelector('.heart').textContent = s.has(id) ? '♥' : '♡'; lk.querySelector('b').textContent = String(n == null ? '' : n);
          } catch (err) { toast(errMsg(err)); }
        });
        root.addEventListener('submit', async (ev) => {
          const f = ev.target.closest('[data-pf]'); if (!f) return;
          ev.preventDefault();
          const id = Number(f.getAttribute('data-pf')), msg = f.querySelector('.pc-msg'), btn = f.querySelector('button[type=submit]');
          msg.textContent = '';
          if (f.elements.website.value) { f.reset(); return; }                       // a bot filled the hidden field
          if (Date.now() - loadedAt < 3000) { msg.textContent = 'Please take a moment to read first, then try again.'; return; }
          btn.disabled = true;
          try {
            const r = await q(sb.rpc('diary_comment', { p_entry: id, p_name: f.elements.name.value, p_body: f.elements.body.value, p_token: visitorToken() }));
            const box = $('#pc' + id); const none = box.querySelector('.pc-none'); if (none) none.remove();
            box.querySelector('.pc-list').insertAdjacentHTML('beforeend', cmtHtml(r || { name: f.elements.name.value || 'Anonymous', body: f.elements.body.value, created_at: new Date().toISOString() }));
            f.elements.body.value = '';
            const t = document.querySelector('[data-pt="' + id + '"] b'); if (t) t.textContent = String(box.querySelectorAll('.pub-comment').length);
          } catch (err) { msg.textContent = errMsg(err); }
          btn.disabled = false;
        });
      } };
  }
  function anonRoute() {
    me = null; showChrome(false); document.body.classList.remove('tn', 'serpent');
    const isLogin = /^#\/(login|signin)/.test(location.hash);
    document.body.classList.toggle('cc', isLogin); document.body.classList.toggle('pub', !isLogin);
    document.title = DIARY_TITLE;
    if (isLogin) { renderAuth(); return; }
    if (/^#\/apprentice\/?$/.test(location.hash)) { location.hash = '#/login'; return; }
    publicPage();
  }
  async function publicPage(fn) {
    const tok = ++routeTok;
    $('#app').innerHTML = loadingHtml('diary');
    let view;
    try { view = await (fn || viewPublicDiary)(); } catch (e) { view = { html: '<div class="paper narrow"><h1>' + esc(DIARY_TITLE) + '</h1><p class="muted">The diary could not be opened right now. Please try again later.</p></div>' }; }
    if (tok !== routeTok || me) return;
    $('#app').innerHTML = '<a class="pub-login" href="#/login">Login</a>' + view.html;
    if (view.after) view.after();
    window.scrollTo(0, 0);
  }
  async function viewDiaries() {
    const es = await q(sb.from('diary_entries').select('*').eq('owner_id', me.id).order('created_at', { ascending: false }));
    let comments = [], paused = false;
    try { comments = await q(sb.from('diary_comments').select('id,entry_id,name,body,hidden,created_at').order('created_at', { ascending: false }).limit(80)); } catch (e) { comments = []; }
    try { const ps = await q(sb.from('public_settings').select('value').eq('key', 'comments_paused')); paused = !!(ps[0] && ps[0].value === '1'); } catch (e) { paused = false; }
    const title = (id) => { const e = es.find((x) => x.id === id); return e ? (e.title || 'Untitled page') : 'a page'; };
    const ccount = (id) => comments.filter((c) => c.entry_id === id).length;
    // Story chapters: entries 001-005 were lost; the oldest entries here are 006 onwards
    const asc = es.slice().sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)));
    const numMap = {}; asc.forEach((d, i) => { numMap[d.id] = d.entry_no || (i + 6); });
    const num = (d) => numMap[d.id];
    const pad3 = (n) => String(n).padStart(3, '0');
    const numLabel = (d) => (num(d) <= 13 ? 'Recovered Entry — ' : 'Diary Entry — ') + pad3(num(d));
    const card = (d) => `
        <div class="gcard dia-card"><span class="dia-no${num(d) <= 13 ? ' rec' : ''}">${esc(numLabel(d))}</span><a class="g-name" href="#/diary/${d.id}">${esc(d.title || 'Untitled page')}</a>
          <span class="muted small">${esc(d.entry_date || diaryDate(d.created_at))}</span>
          <span class="g-effect">${esc((d.body || '').replace(/[*_#>`~]/g, '').replace(/\s+/g, ' ').slice(0, 170))}</span>
          <span class="g-tags"><span class="pill ${d.published ? 'mastery' : 'gold'}">${d.published ? '🌐 Published' : '✏️ Draft'}</span>${ccount(d.id) ? '<span class="pill">💬 ' + ccount(d.id) + '</span>' : ''}</span>
          <span class="dia-btns"><button class="btn tiny" data-action="diary-publish" data-id="${d.id}">${d.published ? 'Unpublish' : 'Publish'}</button> <button class="btn tiny ghost" data-action="edit-diary" data-id="${d.id}">Edit</button> <a class="btn tiny ghost" href="#/diary/${d.id}">Open</a> <button class="btn tiny danger" data-action="del-diary" data-id="${d.id}" data-owner="${d.owner_id}">Delete</button></span></div>`;
    const chapter = (cls, title, sub, extra, list, addBtn) => '<section class="dia-chapter ' + cls + '"><header class="dia-ch-head"><h2>' + title + '</h2><p class="dia-ch-sub">' + sub + '</p>' + extra + '</header>' + (list.length ? '<div class="g-grid dia-grid">' + list.map(card).join('') + '</div>' : (addBtn ? '<p class="dia-empty">No pages in this section yet.</p>' : '')) + (addBtn || '') + '</section>';
    const divider = '<div class="dia-divider" aria-hidden="true"><span></span><i>✦</i><span></span></div>';
    const byNum = (x, y) => num(x) - num(y);
    const recovered = asc.filter((d) => num(d) <= 13).sort(byNum), fresh = asc.filter((d) => num(d) > 13).sort(byNum);
    const addBtn = (sec, label, note) => '<p class="dia-add"><button class="btn small" data-action="add-diary" data-section="' + sec + '">＋ ' + label + '</button>' + (note ? ' <small class="muted">' + note + '</small>' : '') + '</p>';
    const chapters = chapter('dia-lost', 'The Lost Pages', 'Some memories are lost to the ashes.', '<p class="dia-ash"><span>001</span><span>002</span><span>003</span><span>004</span><span>005</span></p><p class="dia-ch-note">Entries 001–005 were permanently destroyed when Amara’s original diary was burnt.</p>', [])
      + divider + chapter('dia-recovered', 'The Recovered Pages', 'Some pages may have been reduced to ash, but the memories remain.', '', recovered, addBtn('rec', 'Add a recovered entry', recovered.length + ' of 8 pages recovered (006–013)'))
      + divider + chapter('dia-new', 'A New Chapter', 'From the ashes, a legacy remains.', '', fresh, addBtn('new', 'Add a new entry', ''));
    return { html: `
      <header class="page-head"><h1>📔 Amara’s Diary</h1><p class="muted">Write entries here. Only the ones you publish appear on the public page.</p></header>
      <p><button class="btn" data-action="add-diary">＋ New diary entry</button> <a class="btn ghost" href="#/public">🌐 View public page</a></p>
      <div id="diaBook">${chapters}</div>${es.length ? '' : '<p class="empty">No entries yet. Write the first one!</p>'}
      <section class="cc-card mod-box"><div class="mod-head"><h2>💬 Comments</h2><button class="btn small ${paused ? '' : 'ghost'}" data-action="comments-pause">${paused ? 'Resume comments' : 'Pause comments'}</button></div>
        ${paused ? '<p class="muted small">Comments are paused. Visitors can still read and like.</p>' : ''}
        ${comments.length ? '<ul class="mod-list">' + comments.map((c) => '<li class="' + (c.hidden ? 'is-hidden' : '') + '"><p><b>' + esc(c.name) + '</b> <small class="muted">on ' + esc(title(c.entry_id)) + ' · ' + esc(diaryDate(c.created_at)) + '</small>' + (c.hidden ? ' <span class="pill gold">hidden</span>' : '') + '</p><p>' + esc(c.body) + '</p><p><button class="btn tiny ghost" data-action="comment-hide" data-id="' + c.id + '">' + (c.hidden ? 'Show' : 'Hide') + '</button> <button class="btn tiny danger" data-action="comment-del" data-id="' + c.id + '">Delete</button></p></li>').join('') + '</ul>' : '<p class="muted">No comments yet.</p>'}</section>`,
      ctx: { diary: es, comments, paused, nums: numMap },
      after() { const r = $('#diaBook'); if (r) bookify(r, 'priv'); } };
  }
  /* Diary auto-links: the first mention of a person from Bonds, a spell or a potion becomes a link (owner view only) */
  let autoLinkCache = null;
  async function autoLink(html) {
    if (!autoLinkCache) {
      const [B, S] = await Promise.all([q(sb.from('bond_people').select('id,name,is_self')).catch(() => []), q(sb.from('spells').select('id,kind,name')).catch(() => [])]);
      autoLinkCache = [].concat(B.filter((b) => !b.is_self && b.name && b.name.length > 2).map((b) => [b.name, '#/relations', 'Bonds: ' + b.name, 'al-bond']),
        S.filter((x) => x.name && x.name.length > 3).map((x) => [x.name, x.kind === 'Potion' ? '#/apothecary/potion/' + x.id : '#/grimoire/' + x.id, (x.kind === 'Potion' ? 'Apothecary: ' : 'Grimoire: ') + x.name, x.kind === 'Potion' ? 'al-pot' : 'al-spell']))
        .sort((a, b) => b[0].length - a[0].length);
      setTimeout(() => { autoLinkCache = null; }, 60000);
    }
    const done = new Set(); let inA = 0;
    return html.split(/(<[^>]+>)/).map((part) => {
      if (part.charAt(0) === '<') { if (/^<a[\s>]/i.test(part)) inA++; else if (/^<\/a>/i.test(part)) inA = Math.max(0, inA - 1); return part; }
      if (inA || !part.trim()) return part;
      autoLinkCache.forEach((t) => {
        if (done.has(t[0])) return;
        const re = new RegExp('(^|[^\\w\u00C0-\u024F])(' + esc(t[0]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\w\u00C0-\u024F])');
        if (re.test(part)) { done.add(t[0]); part = part.replace(re, (m, pre, w) => pre + '\u0001' + t[1] + '\u0002' + t[2] + '\u0002' + t[3] + '\u0003' + w + '\u0004'); }
      });
      return part.replace(/\u0001([^\u0002]*)\u0002([^\u0002]*)\u0002([^\u0003]*)\u0003([^\u0004]*)\u0004/g, (m, h, ti, c, w) => '<a class="autolink ' + c + '" href="' + h + '" title="' + esc(ti) + '">' + w + '</a>');
    }).join('');
  }
  async function viewDiary(id) {
    const e = await q(sb.from('diary_entries').select('*, owner:profiles!owner_id(id,display_name,avatar_url,house)').eq('id', id).single());
    const all = await q(sb.from('diary_entries').select('id,title,created_at').eq('owner_id', e.owner_id).order('created_at', { ascending: false }));
    const i = all.findIndex((x) => String(x.id) === String(e.id));
    const newer = i > 0 ? all[i - 1] : null, older = i >= 0 && i < all.length - 1 ? all[i + 1] : null;
    const mine = e.owner_id === me.id;
    let hearts = [];
    try { hearts = await q(sb.from('diary_hearts').select('user_id,who:profiles!user_id(display_name)').eq('entry_id', e.id)); } catch (er) { hearts = null; }
    const hearted = !!(hearts && hearts.some((h) => h.user_id === me.id));
    const heartNames = hearts ? hearts.map((h) => (h.who && h.who.display_name) || 'Someone').join(', ') : '';
    const usedPics = new Set(); let bodyHtml = md(e.body, e.images, usedPics);
    if (me.is_owner) { try { bodyHtml = await autoLink(bodyHtml); } catch (er) { /* links are a nicety */ } }
    const pics = (e.images || []).filter((u, k) => !usedPics.has(k + 1)).map((u, k) => '<a class="polaroid" style="--r:' + ((((k * 5 + Number(e.id)) % 5) - 2) * 1.4) + 'deg" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer"><img src="' + esc(u) + '" alt="" loading="lazy"></a>').join('');
    const who = e.owner ? e.owner.display_name : 'someone';
    return { html: `
      <p class="crumbs">${can('diaries') ? '<a href="#/diaries">Diary</a> › ' : can('members') ? '<a href="#/members">Members</a> › ' : ''}${can('members') || e.owner_id === me.id ? '<a href="#/member/' + e.owner_id + '">' + esc(who) + '</a>' : esc(who)} › Diary</p>
      <div class="read-tools">
        ${hearts ? '<button class="btn small heart-btn' + (hearted ? ' on' : '') + '" data-action="heart-diary" data-id="' + e.id + '" title="' + esc(heartNames || 'Be the first to heart this') + '" aria-pressed="' + hearted + '"><span class="h-ico">' + (hearted ? '♥' : '♡') + '</span> <span class="h-n">' + hearts.length + '</span></button>' : ''}
        <button class="btn small ghost" data-action="diary-fs">⛶ Full screen</button>
      </div>
      <article class="book" id="diaryBook" style="--bg:${pastelOf(e.id)}">
        <button class="fs-close" data-action="diary-fs" aria-label="Close full screen">✕ Close</button>
        <div class="book-pages"><div class="book-text">
          <header class="book-head"><p class="book-from">From the diary of ${esc(who)}${(e.entry_no || (i >= 0 ? all.length - i + 5 : 0)) ? ' · ' + esc(entryLabel(e.entry_no || (all.length - i + 5))) : ''}</p><h1>${esc(e.title || 'Untitled page')}</h1><p class="book-date">${diaryDate(e.created_at)}</p></header>
          <div class="body">${bodyHtml}</div><p class="book-sign">as always,<br>Amara Bellamy ♡</p></div></div>
        ${pics ? '<div class="polaroids book-pics">' + pics + '</div>' : ''}
        <footer class="book-foot">
          ${older ? '<a class="btn small ghost" href="#/diary/' + older.id + '">← Earlier page</a>' : '<span></span>'}
          <a class="btn small ghost" href="${can('diaries') ? '#/diaries' : '#/member/' + e.owner_id}">Back to the board</a>
          ${newer ? '<a class="btn small ghost" href="#/diary/' + newer.id + '">Later page →</a>' : '<span></span>'}
        </footer>
      </article>
      ${(mine || me.is_owner) ? '<p class="book-tools"><button class="btn small" data-action="diary-publish" data-id="' + e.id + '">' + (e.published ? '🌐 Published · Unpublish' : 'Publish to the public page') + '</button> ' + (mine ? '<button class="btn small" data-action="edit-diary" data-id="' + e.id + '">Edit this page</button> ' : '') + '<button class="btn small danger" data-action="del-diary" data-id="' + e.id + '" data-owner="' + e.owner_id + '">Delete</button></p>' : ''}`,
      ctx: { diary: [e] },
      after() { Sound.flip(); readBook($('#diaryBook')); } };
  }
  async function viewMember(id) {
    const [p, chars, diary, badges] = await Promise.all([
      q(sb.from('profiles').select('*').eq('id', id).single()),
      q(sb.from('characters').select('*').eq('owner_id', id).order('name')),
      q(sb.from('diary_entries').select('*').eq('owner_id', id).order('created_at', { ascending: false })).catch(() => []),
      q(sb.from('badges').select('*').eq('user_id', id).order('created_at')).catch(() => [])
    ]);
    try {
      if (diary.length) {
        const hs = await q(sb.from('diary_hearts').select('entry_id').in('entry_id', diary.map((x) => x.id)));
        diary.forEach((x) => { x.hearts = hs.filter((h) => h.entry_id === x.id).length; });
      }
    } catch (e) { /* hearts not set up yet */ }
    const mine = p.id === me.id;
    const theme = PAGE_THEMES[p.page_theme] ? p.page_theme : 'parchment';
    const hasWand = p.wand_wood || p.wand_core || p.wand_length, hasFav = p.patronus || p.fav_spell || p.fav_potion || p.fav_quote;
    const wandCard = hasWand ? `<article class="xcard wand-card"><h3>🪄 Wand</h3><svg viewBox="0 0 120 20" class="wand-svg" aria-hidden="true"><defs><linearGradient id="wg" x1="0" x2="1"><stop offset="0" stop-color="#5a3a22"/><stop offset="1" stop-color="#b98650"/></linearGradient></defs><path d="M4 12 L100 7 L112 8.5 L100 11 Z" fill="url(#wg)"/><circle cx="114" cy="8.5" r="3" fill="#ffe08a" opacity=".85"/></svg>
        <dl><div><dt>Wood</dt><dd>${dash(p.wand_wood)}</dd></div><div><dt>Core</dt><dd>${dash(p.wand_core)}</dd></div><div><dt>Length</dt><dd>${dash(p.wand_length)}</dd></div></dl></article>` : '';
    const favCard = hasFav ? `<article class="xcard fav-card"><h3>✨ Favourites</h3><dl>
        ${p.patronus ? '<div><dt>Patronus</dt><dd>' + esc(p.patronus) + '</dd></div>' : ''}${p.fav_spell ? '<div><dt>Favourite spell</dt><dd>' + esc(p.fav_spell) + '</dd></div>' : ''}${p.fav_potion ? '<div><dt>Favourite potion</dt><dd>' + esc(p.fav_potion) + '</dd></div>' : ''}</dl>
        ${p.fav_quote ? '<blockquote>“' + esc(p.fav_quote) + '”</blockquote>' : ''}</article>` : '';
    const badgeCard = (badges.length || me.is_owner) ? `<article class="xcard badge-card"><h3>🏅 Badges</h3><div class="seals">${badges.length ? badges.map((b) => '<span class="seal-badge" title="' + esc(b.note || b.label) + '"><i>' + esc(b.emoji) + '</i><b>' + esc(b.label) + '</b>' + (me.is_owner ? '<button class="seal-x" data-action="del-badge" data-id="' + b.id + '" aria-label="Remove badge">×</button>' : '') + '</span>').join('') : '<span class="muted">No badges yet.</span>'}</div>
        ${me.is_owner ? '<button class="btn tiny" data-action="award-badge" data-uid="' + p.id + '">＋ Award a badge</button>' : ''}</article>` : '';
    return { html: `
      <div class="pt pt-${theme}">
      <p class="crumbs">${can('members') ? '<a href="#/members">Members</a> › ' : ''}${esc(p.display_name)}</p>
      <section class="mp-head">${avatar(p, 'xl')}
        <div class="mp-info"><h1>${esc(p.display_name)} ${ownerTag(p)}</h1>
          <p class="meta">${esc(p.play_role)}${p.pronouns ? ' · ' + esc(p.pronouns) : ''}</p>${housePill(p.house)}
          ${p.status_line ? '<p class="mp-status">💭 ' + esc(p.status_line) + '</p>' : ''}
          ${p.about ? '<p class="mp-about">' + esc(p.about) + '</p>' : ''}
          ${mine ? '<p><a class="btn small ghost" href="#/profile">Edit my profile</a></p>' : ''}</div>
        <div class="mini-banner">${houseBanner(p.house, 70)}</div></section>
      ${(wandCard || favCard || badgeCard) ? '<div class="xcards">' + wandCard + favCard + badgeCard + '</div>' : ''}

      <section class="mp-section"><div class="mp-title"><h2>🪪 Character sheets</h2>${mine ? '<button class="btn small" data-action="add-mychar">＋ Add a character</button>' : ''}</div>
        <div class="sheets">${chars.length ? chars.map((c) => sheetCard(c, mine)).join('') : '<p class="empty">No characters yet.</p>'}</div></section>

      <section class="mp-section"><div class="mp-title"><h2>📌 Diary</h2>${mine ? '<button class="btn small" data-action="add-diary">＋ Write a diary entry</button>' : ''}</div>
        <div class="corkboard">${diary.length ? diary.map((d) => pinCard(d)).join('') : '<p class="cork-empty">The board is empty. Pin the first page of the diary.</p>'}</div></section></div>`,
      ctx: { diary } };
  }

  /* ---------- Profile ---------- */
  async function viewProfile(part) {
    return {
      html: `
        <section class="passport">
          <header class="pp-cover"><span>The Hogwarts Athenaeum</span><b>MEMBER PASSPORT</b></header>
          <form id="profileForm" class="pp-body">
            <div class="pp-photo">${avatar(me, 'xl')}
              <label class="btn ghost small filebtn">Change photo<input type="file" id="picFile" accept="image/*" hidden></label>
              ${me.avatar_url ? '<button type="button" class="btn small danger" data-action="remove-pic">Remove photo</button>' : ''}
              <small class="muted">Pick a picture, then drag and zoom to centre your face.</small>
            </div>
            <div class="pp-fields">
              <label class="field"><span>Name</span><input name="display_name" required maxlength="40" value="${esc(me.display_name)}"></label>
              <div class="form-row">
                <label class="field"><span>Pronouns</span><input name="pronouns" maxlength="40" placeholder="she/her, he/him, they/them" value="${esc(me.pronouns)}"></label>
                <label class="field"><span>Role you play</span><select name="play_role">${ROLES.map((r) => '<option' + (r === me.play_role ? ' selected' : '') + '>' + r + '</option>').join('')}</select></label>
              </div>
              <div class="pp-house"><div class="pp-banner">${houseBanner(me.house, 46)}</div>
                <div><span class="lbl">House</span><b>${esc(me.house)}</b> ${ownerTag(me)}<br><small class="muted">Set by the owner · signs in as <code>${esc(me.username)}</code></small></div></div>
            </div>
            <label class="field pp-about"><span>About you</span><textarea name="about" rows="4" maxlength="1000">${esc(me.about)}</textarea></label>
            <div class="pp-extra">
              <h3>✨ Make your page yours</h3>
              <div class="form-row">
                <label class="field"><span>Status line</span><input name="status_line" maxlength="80" placeholder="Brewing something dangerous…" value="${esc(me.status_line)}"></label>
                <label class="field"><span>Page theme</span><select name="page_theme">${Object.keys(PAGE_THEMES).map((k) => '<option value="' + k + '"' + (k === (me.page_theme || 'parchment') ? ' selected' : '') + '>' + PAGE_THEMES[k] + '</option>').join('')}</select></label>
              </div>
              <div class="form-row">
                <label class="field"><span>Patronus</span><input name="patronus" maxlength="40" value="${esc(me.patronus)}"></label>
                <label class="field"><span>Favourite spell</span><input name="fav_spell" maxlength="40" value="${esc(me.fav_spell)}"></label>
              </div>
              <div class="form-row">
                <label class="field"><span>Favourite potion</span><input name="fav_potion" maxlength="40" value="${esc(me.fav_potion)}"></label>
                <label class="field"><span>Favourite quote</span><input name="fav_quote" maxlength="140" value="${esc(me.fav_quote)}"></label>
              </div>
              <h4>🪄 Wand</h4>
              <div class="form-row three">
                <label class="field"><span>Wood</span><input name="wand_wood" maxlength="30" placeholder="Holly" value="${esc(me.wand_wood)}"></label>
                <label class="field"><span>Core</span><input name="wand_core" maxlength="30" placeholder="Phoenix feather" value="${esc(me.wand_core)}"></label>
                <label class="field"><span>Length</span><input name="wand_length" maxlength="20" placeholder='11"' value="${esc(me.wand_length)}"></label>
              </div>
            </div>
            <div class="pp-save"><button class="btn" type="submit">Save passport</button><p class="muted small" id="saveState">Changes save automatically.</p></div>
          </form>
        </section>
        <section class="fold-link"><div><b>Your characters and diary</b><br><small class="muted">Character sheets and your diary bulletin board live on your own page.</small></div>
          <a class="btn small" href="#/member/${me.id}">Open my page →</a></section>
        <details class="fold" id="password"><summary>Change password</summary>
          <form class="fold-body" id="passwordForm">
            <label class="field"><span>Current password</span><input type="password" name="cur" autocomplete="current-password" required></label>
            <label class="field"><span>New password</span><input type="password" name="n1" autocomplete="new-password" minlength="8" required></label>
            <label class="field"><span>New password again</span><input type="password" name="n2" autocomplete="new-password" minlength="8" required></label>
            <p id="pwMsg" class="form-msg" role="alert"></p>
            <button class="btn" type="submit">Change password</button>
          </form>
        </details>`,
      after() {
        const form = $('#profileForm');
        let timer;
        const save = async (quiet) => {
          const fd = new FormData(form);
          const patch = { display_name: String(fd.get('display_name')).trim() || me.display_name, pronouns: fd.get('pronouns') || '', play_role: fd.get('play_role'), about: fd.get('about') || '' };
          ['status_line', 'page_theme', 'patronus', 'fav_spell', 'fav_potion', 'fav_quote', 'wand_wood', 'wand_core', 'wand_length'].forEach((k) => { patch[k] = String(fd.get(k) || '').trim(); });
          if (!PAGE_THEMES[patch.page_theme]) patch.page_theme = 'parchment';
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
        if (part === 'password') { const h = $('#password'); if (h) { h.open = true; if (h.scrollIntoView) h.scrollIntoView(); } }
      }
    };
  }

  /* context handed to the private-space module */
  function psCtx() {
    return { sb, get me() { return me; }, q, esc, md, toast, errMsg, avatar, route, renderHeader, openCropper, uploadAvatar,
      prefs: {
        sound: { get: () => Sound.isOn(), set: (v) => Sound.setOn(!!v) },
        loadfx: { get: () => loadFxOn(), set: (v) => { try { localStorage.setItem('loadfx', v ? 'on' : 'off'); } catch (e) { /* ignore */ } } },
        season: { options: SEASONS, get: () => getSeasonPref(), set: (v) => { try { localStorage.setItem('season', v); } catch (e) { /* ignore */ } applySeason(); } }
      } };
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
    const [ps, inv, owls] = await Promise.all([
      q(sb.from('profiles').select('id,username,display_name,house,avatar_url,pages,is_owner,created_at').order('created_at')),
      q(sb.from('invites').select('*').order('created_at', { ascending: false })),
      q(sb.from('owl_post').select('id,message,created_at').eq('kind', 'announce').order('created_at', { ascending: false }).limit(15)).catch(() => [])
    ]);
    const soon = new Date(Date.now() + 3600000); const soonStr = new Date(soon.getTime() - soon.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    return {
      html: `
        <header class="page-head"><h1>Owner admin</h1><p class="muted">Choose who can see which pages. Changes save as soon as you tick or pick something.</p></header>
        <section class="card pad"><h2>Members</h2>
          ${ps.map((p) => `
            <div class="admin-row" data-id="${p.id}">
              <div class="who">${avatar(p, 'sm')}<div><b>${esc(p.display_name)}</b><br><span class="muted small">@${esc(p.username)}</span> ${ownerTag(p)}</div></div>
              <label class="field mini"><span>House</span><select data-field="house">${HOUSES.map((h) => '<option' + (h === p.house ? ' selected' : '') + '>' + h + '</option>').join('')}</select></label>
              <div class="checks"><span class="lbl">Pages they can see</span>${pageChecks(p.pages || [], 'data-page')}</div>
              <div class="row-actions"><button class="btn tiny ghost" data-action="reset-pw" data-id="${p.id}" data-name="${esc(p.display_name)}">🔑 Reset password</button></div>
            </div>`).join('')}
          <p class="muted small">Owners see every page whatever is ticked. To delete an account, use Supabase → Authentication → Users.</p>
        </section>
        <section class="card pad"><h2>📣 Owl announcements</h2>
          <p class="muted">Send an owl to everyone who can see the Landing. Pick a time and it arrives then (no other pages needed).</p>
          <div class="invite-form"><label class="field"><span>Message</span><input id="owlMsg" maxlength="140" placeholder="Term starts tomorrow!"></label>
            <label class="field"><span>Arrives at</span><input id="owlWhen" type="datetime-local" value="${soonStr}"></label>
            <button class="btn" data-action="send-owl">Send the owl</button></div>
          ${owls.length ? '<ul class="plain invites">' + owls.map((o) => '<li><span>' + esc(o.message) + '</span> <span class="muted small">' + (new Date(o.created_at) > new Date() ? 'scheduled for ' : 'sent ') + esc(new Date(o.created_at).toLocaleString()) + '</span> <button class="btn tiny danger" data-action="del-owl" data-id="' + o.id + '">Delete</button></li>').join('') + '</ul>' : ''}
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
  /* ---------- Magical loading screens (shown only while a page really is loading) ---------- */
  const LOAD_FX = {
    lessons: ['🪶', ['Sharpening the quills…', 'Fetching the lesson plans…', 'Dusting the blackboard…']],
    apprentices: ['⚗️', ['Setting out the cauldrons…', 'Opening the ledger…']],
    notebook: ['📓', ['Opening your notebook…', 'Finding a sharp pencil…']],
    library: ['📚', ['Dusting the shelves…', 'Fetching a ladder for the top shelf…', 'Shushing the portraits…']],
    faculty: ['🏛️', ['Opening the staffroom door…']],
    grimoire: ['📖', ['Turning the pages of the Grimoire…', 'Whispering the old words…', 'Waving a wand over the index…']],
    spellbook: ['📖', ['Turning the pages of the Grimoire…']],
    apothecary: ['🧪', ['Stirring the cauldron…', 'Counting the ingredients…', 'Reading the recipes…']],
    character: ['🪪', ['Unrolling your dossier…', 'Sharpening the pen…']],
    members: ['👥', ['Calling the roll…']],
    member: ['👥', ['Calling the roll…']],
    diaries: ['📌', ['Unlocking the diary cabinet…']],
    diary: ['📔', ['Opening the diary…']],
    commonroom: ['🕯️', ['Stoking the fire…', 'Plumping the cushions…']],
    relations: ['🕸️', ['Untangling the threads…']],
    map: ['🗺️', ['Unfolding the map…', 'Tapping the parchment…']],
    serpents: ['🐍', ['Listening for the password…']],
    common: ['🏰', ['Lighting the candles…']],
    profile: ['📜', ['Finding your passport…']],
    admin: ['🗝️', ['Fetching the keys…']]
  };
  const loadFxOn = () => { try { return localStorage.getItem('loadfx') !== 'off'; } catch (e) { return true; } };
  function loadingHtml(r) {
    const f = LOAD_FX[r] || ['🕯️', ['Lighting the candles…']];
    if (!loadFxOn()) return '<div class="loadmagic lm-still" role="status"><p>Loading…</p></div>';
    return '<div class="loadmagic" role="status" aria-live="polite"><div class="lm-wand" aria-hidden="true"><span class="lm-icon">' + f[0] + '</span><i></i><i></i><i></i><i></i><i></i></div><p>' + f[1][Math.floor(Math.random() * f[1].length)] + '</p></div>';
  }

  async function route() {
    if (!me) { anonRoute(); return; }
    const tok = ++routeTok;
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    let r = (parts[0] || '').split('?')[0] || firstPage();
    if (isApprentice()) { location.replace('apothecary/#/study'); return; }
    if (isViewer() && !isApprentice() && r !== 'apothecary') { location.hash = '#/apothecary'; return; }
    document.body.classList.toggle('pubview', r === 'public');
    if (['common', 'commonroom', 'map', 'members', 'member', 'serpents', 'register', 'quests', 'faculty', 'admin'].indexOf(r) >= 0) { location.hash = r === 'faculty' ? '#/rp' : '#/home'; return; }
    setNav(r === 'profile' ? 'settings' : r === 'diary' ? 'diaries' : r === 'spellbook' ? 'grimoire' : r);
    document.body.classList.toggle('serpent', r === 'serpents' && can('serpents'));
    document.body.classList.remove('w-rain', 'w-thunder', 'w-mist'); { const wb = document.querySelector('.weather'); if (wb) wb.innerHTML = ''; }
    $('#app').innerHTML = loadingHtml(r);
    let view;
    try {
      if (r === 'home') view = await viewHome();
      else if (r === 'rp') view = await viewRp();
      else if (r === 'public') view = await viewPublicDiary();
      else if (r === 'apprentice') view = await viewApprenticePublic();
      else if (r === 'notebook') { if (isApprentice()) view = await viewNotebook(parts); else { location.hash = me.is_owner ? '#/apprentices/notebook' : '#/home'; return; } }
      else if (r === 'profile' && me.is_owner) { location.replace(parts[1] === 'password' ? '#/settings/account' : '#/settings'); return; }
      else if (r === 'profile') view = await viewProfile(parts[1]);
      else if (window.PrivateSpace && PrivateSpace.ROUTES.indexOf(r) >= 0) view = me.is_owner ? await PrivateSpace.view(r, parts, psCtx()) : { html: '<div class="paper narrow"><h1>Not for you, sorry ✦</h1><p>This part is private to the owner.</p></div>' };
      else if (r === 'member' && (can('members') || parts[1] === me.id)) view = await viewMember(parts[1]);
      else if (r === 'diary') view = await viewDiary(parts[1]);
      else if (r === 'admin') view = await viewAdmin();
      else if (r === 'character') view = await viewCharacter(parts);
      else if (r === 'apprentices') view = me.is_owner ? await viewApprentices(parts) : { html: '<div class="paper narrow"><h1>Not for you, sorry ✦</h1><p>This section is private to the owner.</p></div>' };
      else if (r === 'faculty') view = (can('lessons') || can('library')) ? await viewFaculty() : { html: '<div class="paper narrow"><h1>Not for you, sorry ✦</h1><p>The owner has not opened this wing for your login.</p></div>' };
      else if (r === 'grimoire' || r === 'apothecary') { if (can('spellbook') || (isViewer() && r === 'apothecary')) { if (r === 'grimoire') view = parts[1] ? await viewSpell(parts[1]) : await viewGrimoire(); else view = await viewApothecary(parts); } else view = { html: '<div class="paper narrow"><h1>Not for you, sorry ✦</h1><p>The owner has not opened this page for your login.</p></div>' }; }
      else if (!PAGES.some((p) => p.k === r)) view = { html: '<div class="paper narrow"><h1>Page not found</h1><p>That page seems to have wandered off. <a href="#/">Back home</a>.</p></div>' };
      else if (!can(r)) view = { html: '<div class="paper narrow"><h1>Not for you, sorry ✦</h1><p>The owner has not opened this page for your login. Ask them if you think that is a mistake.</p></div>' };
      else if (r === 'common') view = await viewCommon();
      else if (r === 'commonroom') view = await viewCommonRoom();
      else if (r === 'map') view = await viewMap();
      else if (r === 'relations') view = await viewBonds();
      else if (r === 'spellbook') view = await viewGrimoire();
      else if (r === 'diaries') view = await viewDiaries();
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
      else if (r === 'serpents') view = await viewSerpents();
      else if (r === 'lessons') {
        if (!parts[1]) view = await viewLessons();
        else if (parts[1] === 'new') view = await viewLessonForm(null);
        else if (parts[2] === 'edit') view = await viewLessonForm(parts[1]);
        else if (parts[2] === 'history') view = await viewHistory(parts[1]);
        else view = await viewLesson(parts[1]);
      }
      if (!view) view = await viewHome();
    } catch (err) {
      view = { html: '<div class="paper narrow"><h1>Hmm, that did not load</h1><p>' + esc(errMsg(err)) + '</p><p><a href="#/">Back home</a></p></div>' };
    }
    if (tok !== routeTok) return;
    serpCtx = view.ctx || null;
    $('#app').innerHTML = view.html;
    if (view.after) view.after();
    ping(placeOf(r));
    window.scrollTo(0, keepY || 0); keepY = 0;
  }
  const leaveReading = () => { const bk = $('#diaryBook'); if (bk) bk.classList.remove('fs'); document.body.classList.remove('reading'); };
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && document.body.classList.contains('reading')) { leaveReading(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) leaveReading(); });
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
        case 'toggle-theme': {
          setTheme(getTheme() === 'night' ? 'day' : 'night'); el.textContent = themeLabel(); break;
        }
        case 'toggle-sound': {
          Sound.setOn(!Sound.isOn());
          el.textContent = Sound.isOn() ? '🔊 Paper sounds: on' : '🔇 Paper sounds: off';
          if (Sound.isOn()) Sound.flip();
          break;
        }
        case 'auth-mode': authMode = d.mode; renderAuth(); break;
        case 'sign-out': await sb.auth.signOut(); break;
        case 'quick-capture': { const det = el.closest('details'); if (det) det.open = false; if (window.PrivateSpace) { PrivateSpace.setCtx(psCtx()); PrivateSpace.quickCapture(); } break; }

        case 'star': {
          const mine = el.classList.contains('on');
          if (mine) await q(sb.from('lesson_stars').delete().eq('lesson_id', d.id).eq('user_id', me.id));
          else await q(sb.from('lesson_stars').insert({ lesson_id: Number(d.id) }));
          route(); break;
        }
        case 'publish-lesson':
          await q(sb.from('lessons').update({ status: 'published' }).eq('id', d.id)); toast('Published ✓'); route(); break;
        case 'lib-bookmark': {
          const on = el.classList.contains('on') || /🔖/.test(el.textContent);
          if (on) await q(sb.from('library_bookmarks').delete().eq('entry_id', d.id).eq('user_id', me.id));
          else await q(sb.from('library_bookmarks').insert({ entry_id: Number(d.id) }));
          keepY = window.scrollY; route(); break;
        }
        case 'delete-lesson':
          if (confirm('Delete this lesson plan for good?')) { await q(sb.from('lessons').delete().eq('id', d.id)); toast('Lesson deleted'); location.hash = '#/lessons'; }
          break;
        case 'add-rank':
          openEditor({ title: 'Add a rank', fields: RANK_FIELDS, values: { level: String(((serpCtx && serpCtx.ranks.length) || 0) + 1), color: '#2fbf71' }, onSave: async (v) => {
            await q(sb.from('serpent_ranks').insert({ name: v.name, level: parseInt(v.level, 10) || 1, blurb: v.blurb, color: v.color })); toast('Rank added ✓'); route();
          } });
          break;
        case 'edit-rank': {
          const r = serpCtx.ranks.find((x) => String(x.id) === d.id);
          openEditor({ title: 'Edit rank', fields: RANK_FIELDS, values: r, onSave: async (v) => {
            await q(sb.from('serpent_ranks').update({ name: v.name, level: parseInt(v.level, 10) || 1, blurb: v.blurb, color: v.color }).eq('id', d.id)); toast('Saved ✓'); route();
          } });
          break;
        }
        case 'del-rank':
          if (confirm('Delete this rank? Characters holding it become Unranked.')) { await q(sb.from('serpent_ranks').delete().eq('id', d.id)); route(); }
          break;
        case 'add-serp-char': case 'edit-serp-char': {
          const ctx = serpCtx, editing = d.action === 'edit-serp-char';
          const c = editing ? ctx.roster.find((x) => String(x.id) === d.id) : { name: '', notes: '', code_name: '', color: '#2fbf71' };
          const rankNames = ['(Unranked)'].concat(ctx.ranks.map((r) => r.name));
          const playerNames = ['(No one)'].concat(ctx.people.map((p) => p.display_name));
          const curRank = c.rank_id ? (ctx.ranks.find((r) => r.id === c.rank_id) || {}).name : '(Unranked)';
          const curPlayer = c.player_id ? (ctx.people.find((p) => p.id === c.player_id) || {}).display_name : '(No one)';
          openEditor({ title: editing ? 'Edit character' : 'Add a character',
            fields: [{ k: 'name', l: 'Character name', t: 'text', req: true }, { k: 'code_name', l: 'Code name', t: 'text' }, { k: 'color', l: 'Their colour', t: 'color' }, { k: 'rank', l: 'Rank (their tag)', t: 'select', o: rankNames },
              { k: 'player', l: 'Played by', t: 'select', o: playerNames }, { k: 'notes', l: 'Notes', t: 'textarea', rows: 4 }],
            values: { name: c.name, code_name: c.code_name, color: c.color, rank: curRank, player: curPlayer, notes: c.notes }, onSave: async (v) => {
              const rk = ctx.ranks.find((r) => r.name === v.rank), pl = ctx.people.find((p) => p.display_name === v.player);
              const row = { name: v.name, code_name: v.code_name, color: v.color, notes: v.notes, rank_id: rk ? rk.id : null, player_id: pl ? pl.id : null };
              if (editing) await q(sb.from('serpent_roster').update(row).eq('id', d.id)); else await q(sb.from('serpent_roster').insert(row));
              toast('Saved ✓'); route();
            } });
          break;
        }
        case 'del-serp-char':
          if (confirm('Remove this character from the Hour?')) { await q(sb.from('serpent_roster').delete().eq('id', d.id)); route(); }
          break;
        case 'edit-gate':
          openEditor({ title: 'Secret question for the door', fields: [
              { k: 'question', l: 'The question people must answer', t: 'text', help: 'e.g. "What did the first Serpent swear on?"' },
              { k: 'answer', l: 'The answer', t: 'text', help: 'Not case sensitive. Leave the answer BLANK to remove the lock. Saving makes everyone answer again.' }],
            values: { question: (serpCtx.gate && serpCtx.gate.question) || '', answer: '' }, onSave: async (v) => {
              const r = await sb.rpc('serpent_set_gate', { q: v.question, a: v.answer });
              if (r.error) throw r.error;
              toast(String(v.answer).trim() ? 'Door locked ✓' : 'Lock removed ✓'); route();
            } });
          break;
        case 'edit-motto':
          openEditor({ title: 'Change the motto', fields: [{ k: 'motto', l: 'Motto', t: 'text', req: true }], values: { motto: serpCtx.st.motto }, onSave: async (v) => {
            await q(sb.from('serpent_settings').update({ motto: v.motto }).eq('id', 1)); toast('Saved ✓'); route();
          } });
          break;
        case 'edit-code':
          openEditor({ title: 'Edit the Code', fields: [{ k: 'code', l: 'The Code', t: 'textarea', rows: 12, help: '## heading · - list · **bold** · > quote' }], values: { code: serpCtx.st.code }, onSave: async (v) => {
            await q(sb.from('serpent_settings').update({ code: v.code }).eq('id', 1)); toast('Saved ✓'); route();
          } });
          break;
        case 'add-whisper':
          openEditor({ title: 'Leave a whisper', fields: [{ k: 'title', l: 'Title', t: 'text', req: true }, { k: 'body', l: 'Your message', t: 'textarea', rows: 8, req: true }, { k: 'images', l: 'Pictures (up to 12)', t: 'images', bucket: 'serpent-images' }], values: {}, onSave: async (v) => {
            await q(sb.from('serpent_posts').insert({ title: v.title, body: v.body, images: v.images })); toast('Whisper left ✓'); route();
          } });
          break;
        case 'add-notice': case 'edit-notice': {
          const editing = d.action === 'edit-notice';
          const n = editing ? serpCtx.notices.find((x) => String(x.id) === d.id) : { title: '', body: '', images: [] };
          openEditor({ title: editing ? 'Edit announcement' : 'Post an announcement',
            fields: [{ k: 'title', l: 'Headline', t: 'text', req: true }, { k: 'body', l: 'Announcement', t: 'textarea', rows: 7, req: true }, { k: 'images', l: 'Pictures (up to 12)', t: 'images', bucket: 'serpent-images' }],
            values: n, onSave: async (v) => {
              const row = { title: v.title, body: v.body, images: v.images };
              if (editing) await q(sb.from('serpent_announcements').update(row).eq('id', d.id)); else await q(sb.from('serpent_announcements').insert(row));
              toast('Posted ✓'); route();
            } });
          break;
        }
        case 'del-notice':
          if (confirm('Take this announcement down?')) { await q(sb.from('serpent_announcements').delete().eq('id', d.id)); route(); }
          break;
        case 'del-whisper':
          if (confirm('Delete this whisper?')) { await q(sb.from('serpent_posts').delete().eq('id', d.id)); route(); }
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

        case 'cr-house': crHouse = d.house; route(); break;
        case 'add-post':
          openEditor({ title: 'Post to the common room', fields: [{ k: 'body', l: 'Your message', t: 'textarea', rows: 6, req: true }, { k: 'images', l: 'Pictures (up to 12)', t: 'images', bucket: 'profile-images' }], values: {}, onSave: async (v) => {
            await q(sb.from('house_posts').insert({ house: d.house, body: v.body, images: v.images })); toast('Posted ✓'); route();
          } });
          break;
        case 'del-post':
          if (confirm('Take this post down?')) { await q(sb.from('house_posts').delete().eq('id', d.id)); route(); }
          break;
        case 'pin-post':
          await q(sb.from('house_posts').update({ pinned: !!d.pin }).eq('id', d.id)); route(); break;
        case 'bond-filter': bondFilter = d.kind || ''; route(); break;
        case 'add-person': case 'edit-person': {
          const editing = d.action === 'edit-person';
          const p0 = editing ? serpCtx.people.find((x) => String(x.id) === d.id) : { name: '', description: '' };
          openEditor({ title: editing ? 'Edit person' : 'Add a person', fields: [{ k: 'name', l: 'Name', t: 'text', req: true }, { k: 'description', l: 'A short description', t: 'textarea', rows: 3 }], values: p0, onSave: async (v) => {
            const row = { name: String(v.name).trim(), description: String(v.description || '').trim() };
            if (!row.name) throw new Error('Please enter a name.');
            if (editing) await q(sb.from('bond_people').update(row).eq('id', d.id)); else await q(sb.from('bond_people').insert(row));
            toast('Saved ✓'); keepY = window.scrollY; route();
          } });
          break;
        }
        case 'del-person':
          if (confirm('Remove this person and their bonds?')) { await q(sb.from('bond_people').delete().eq('id', d.id)); keepY = window.scrollY; route(); }
          break;
        case 'add-bond': {
          const ps = serpCtx.people;
          if (ps.length < 2) { toast('Add at least one other person first.'); break; }
          const label = (c) => c.name + ' #' + c.id, idOf = (t) => Number(String(t).split('#').pop());
          const self = ps.find((x) => x.is_self) || ps[0];
          openEditor({ title: 'Add a bond', fields: [
              { k: 'a', l: 'First person', t: 'select', o: ps.map(label) }, { k: 'kind', l: 'Bond (for Parent the first person is the parent)', t: 'select', o: Object.keys(BOND_KINDS) },
              { k: 'b', l: 'Second person', t: 'select', o: ps.map(label) }, { k: 'note', l: 'A note (optional)', t: 'text' }],
            values: { kind: 'Friend', a: label(self) }, onSave: async (v) => {
              if (idOf(v.a) === idOf(v.b)) throw new Error('Choose two different people.');
              await q(sb.from('bond_links').insert({ a: idOf(v.a), b: idOf(v.b), kind: v.kind, note: v.note || '' })); toast('Bond added ✓'); route();
            } });
          break;
        }
        case 'del-bond':
          if (confirm('Remove this bond?')) { await q(sb.from('bond_links').delete().eq('id', d.id)); keepY = window.scrollY; route(); }
          break;
        case 'sb-tab': sbKind = d.kind; location.hash = '#/' + (d.kind === 'Potion' ? 'apothecary' : 'grimoire'); break;
        case 'new-char':
          openEditor({ title: 'Create a character', fields: CHAR_FIELDS, values: { play_role: 'Student', house: 'Unsorted', blood_status: 'Unknown', images: [] }, onSave: async (v) => {
            const made = await q(sb.from('characters').insert(charRow(v)).select('id').single());
            toast('Character created ✓'); location.hash = '#/character/' + made.id + '/edit';
          } });
          break;
        case 'nav-toggle': {
          const g = el.closest('.nav-group'); const on = !g.classList.contains('open');
          g.classList.toggle('open', on); el.setAttribute('aria-expanded', String(on));
          try { const o = navOpen(); o[d.group] = on; localStorage.setItem('navopen', JSON.stringify(o)); } catch (e) { /* ignore */ }
          break;
        }
        case 'add-spell': case 'edit-spell': {
          const editing = d.action === 'edit-spell';
          const x = editing ? serpCtx.spells.find((y) => String(y.id) === d.id) : { kind: sbKind, difficulty: 'Beginner', shared: true };
          openEditor({ title: editing ? 'Edit page' : 'Write a page', fields: SPELL_FIELDS(x.kind),
            values: Object.assign({}, x, { sharedText: x.shared === false ? 'Only me' : 'Anyone' }), onSave: async (v) => {
              const row = { name: v.name, kind: v.kind, incantation: v.incantation, category: v.category, difficulty: v.difficulty, effect: v.effect, ingredients: v.ingredients, body: v.body, shared: v.sharedText !== 'Only me' };
              if (editing) await q(sb.from('spells').update(row).eq('id', d.id)); else await q(sb.from('spells').insert(row));
              sbKind = v.kind; toast('Saved ✓'); route();
            } });
          break;
        }
        case 'spell-bookmark': {
          const on = el.classList.contains('on') || /🔖/.test(el.textContent);
          if (on) await q(sb.from('spell_bookmarks').delete().eq('spell_id', d.id).eq('user_id', me.id));
          else await q(sb.from('spell_bookmarks').insert({ spell_id: Number(d.id) }));
          keepY = window.scrollY; route(); break;
        }
        case 'add-gspell': case 'edit-gspell': {
          const editing = d.action === 'edit-gspell';
          const x = editing ? serpCtx.spells.find((y) => String(y.id) === d.id) : { difficulty: 'Beginner', origin: 'Canon', shared: true, category: GRIM_CATS[0] };
          const cats = GRIM_CATS.concat(editing && x.category && GRIM_CATS.indexOf(x.category) < 0 ? [x.category] : []);
          openEditor({ title: editing ? 'Edit spell' : 'Write a spell', fields: GRIM_FIELDS(cats),
            values: Object.assign({}, x, { yearText: x.year_required ? 'Year ' + x.year_required : 'Any year', originText: x.origin === 'Custom' ? 'RP original (made up for our roleplay)' : 'Canon', subject: x.subject || '(none)', sharedText: x.shared === false ? 'Only me' : 'Anyone' }), onSave: async (v) => {
              const row = { kind: 'Spell', name: String(v.name).trim(), incantation: v.incantation || '', pronunciation: v.pronunciation || '', category: v.category, year_required: /^Year (\d)$/.test(v.yearText) ? Number(v.yearText.slice(5)) : null,
                subject: v.subject === '(none)' ? '' : v.subject, difficulty: v.difficulty, origin: /^RP/.test(v.originText) ? 'Custom' : 'Canon', description: v.description || '', effect: v.effect || '', body: v.body || '', limitations: v.limitations || '', history: v.history || '', notes: v.notes || '', shared: v.sharedText !== 'Only me' };
              if (editing) await q(sb.from('spells').update(row).eq('id', d.id)); else await q(sb.from('spells').insert(row));
              toast('Saved ✓'); keepY = window.scrollY; route();
            } });
          break;
        }
        case 'del-gspell':
          if (confirm(d.back ? 'Remove this potion?' : 'Tear this spell out of the Grimoire?')) { await q(sb.from('spells').delete().eq('id', d.id)); toast(d.back ? 'Potion removed' : 'Spell removed'); location.hash = d.back || '#/grimoire'; }
          break;
        case 'add-potion': case 'edit-potion': {
          const editing = d.action === 'edit-potion';
          const x = editing ? serpCtx.spells.find((y) => String(y.id) === d.id) : { kind: 'Potion', difficulty: 'Beginner', origin: 'Canon', shared: true, category: POTION_CATS[0] };
          const cats = POTION_CATS.concat(editing && x.category && POTION_CATS.indexOf(x.category) < 0 ? [x.category] : []);
          openEditor({ title: editing ? 'Edit potion' : 'Write a potion', fields: POTION_FIELDS(cats),
            values: Object.assign({}, x, { yearText: x.year_required ? 'Year ' + x.year_required : 'Any year', originText: x.origin === 'Custom' ? 'RP original (made up for our roleplay)' : 'Canon', tierText: TIERS[x.tier] || 'Not set', sharedText: x.shared === false ? 'Only me' : 'Anyone' }), onSave: async (v) => {
              const tierKey = Object.keys(TIERS).find((k) => TIERS[k] === v.tierText) || '';
              const row = { kind: 'Potion', tier: tierKey, name: String(v.name).trim(), category: v.category, difficulty: v.difficulty, year_required: /^Year (\d)$/.test(v.yearText) ? Number(v.yearText.slice(5)) : null, origin: /^RP/.test(v.originText) ? 'Custom' : 'Canon', brew_time: v.brew_time || '', description: v.description || '', effect: v.effect || '', side_effects: v.side_effects || '', body: v.body || '', ingredients: v.ingredients || '', storage: v.storage || '', history: v.history || '', notes: v.notes || '', shared: v.sharedText !== 'Only me' };
              if (editing) await q(sb.from('spells').update(row).eq('id', d.id)); else await q(sb.from('spells').insert(row));
              toast('Saved ✓'); keepY = window.scrollY; route();
            } });
          break;
        }
        case 'add-ingredient': case 'edit-ingredient': {
          const editing = d.action === 'edit-ingredient';
          const x = editing ? serpCtx.ings.find((y) => String(y.id) === d.id) : { category: ING_CATS[0], rarity: 'Common', shared: true };
          openEditor({ title: editing ? 'Edit ingredient' : 'Add an ingredient', fields: ING_FIELDS, values: Object.assign({}, x, { sharedText: x.shared === false ? 'Only me' : 'Anyone' }), onSave: async (v) => {
            const row = { name: String(v.name).trim(), category: v.category, rarity: v.rarity, description: v.description || '', properties: v.properties || '', uses: v.uses || '', habitat: v.habitat || '', hazards: v.hazards || '', substitutes: v.substitutes || '', shared: v.sharedText !== 'Only me' };
            if (editing) await q(sb.from('ingredients').update(row).eq('id', d.id)); else await q(sb.from('ingredients').insert(row));
            toast('Saved ✓'); keepY = window.scrollY; route();
          } });
          break;
        }
        case 'del-ingredient':
          if (confirm('Remove this ingredient from the encyclopaedia?')) {
            try { await q(sb.from('ingredients').delete().eq('id', d.id)); toast('Ingredient removed'); location.hash = '#/apothecary/ingredients'; }
            catch (err) { toast(/foreign key|violates/i.test(errMsg(err)) ? 'A recipe still uses it. Remove it from the recipe first.' : errMsg(err)); }
          }
          break;
        case 'add-recipe-row': {
          if (!serpCtx.ings.length) { toast('Add an ingredient to the encyclopaedia first.'); break; }
          openEditor({ title: 'Add an ingredient to the recipe', fields: [{ k: 'ing', l: 'Ingredient', t: 'select', o: serpCtx.ings.map(labelOf) }, { k: 'quantity', l: 'Quantity per batch', t: 'text', req: true }, { k: 'unit', l: 'Unit', t: 'text' }], values: { quantity: '1' }, onSave: async (v) => {
            const n = num(v.quantity); if (!(n > 0)) throw new Error('Quantity must be a number above zero.');
            await q(sb.from('potion_ingredients').upsert({ potion_id: serpCtx.potion.id, ingredient_id: idOf(v.ing), quantity: n, unit: v.unit || '' }, { onConflict: 'potion_id,ingredient_id' }));
            toast('Added ✓'); keepY = window.scrollY; route();
          } });
          break;
        }
        case 'del-recipe-row':
          await q(sb.from('potion_ingredients').delete().eq('id', d.id)); keepY = window.scrollY; route(); break;
        case 'add-research': case 'edit-research': {
          const editing = d.action === 'edit-research';
          const x = editing ? serpCtx.research.find((y) => String(y.id) === d.id) : { status: 'Idea', shared: false };
          const pl = x.potion ? labelOf(x.potion) : '(none)';
          openEditor({ title: editing ? 'Edit experiment' : 'New experiment', fields: RESEARCH_FIELDS(serpCtx.potions), values: Object.assign({}, x, { potionLabel: pl, sharedText: x.shared ? 'Everyone with Apothecary access' : 'Only me' }), onSave: async (v) => {
            const row = { title: String(v.title).trim(), status: v.status, potion_id: idOf(v.potionLabel), ingredients: v.ingredients || '', method: v.method || '', results: v.results || '', notes: v.notes || '', shared: v.sharedText !== 'Only me', updated_at: new Date().toISOString() };
            if (editing) await q(sb.from('potion_research').update(row).eq('id', d.id)); else await q(sb.from('potion_research').insert(row));
            toast('Saved ✓'); keepY = window.scrollY; route();
          } });
          break;
        }
        case 'del-research':
          if (confirm('Delete this experiment?')) { await q(sb.from('potion_research').delete().eq('id', d.id)); keepY = window.scrollY; route(); }
          break;
        case 'del-spell':
          if (confirm('Tear this page out?')) { await q(sb.from('spells').delete().eq('id', d.id)); route(); }
          break;
        case 'diary-person': diaryWho = d.id || ''; route(); break;
        case 'heart-diary': {
          const on = el.classList.contains('on');
          if (on) await q(sb.from('diary_hearts').delete().eq('entry_id', d.id).eq('user_id', me.id));
          else await q(sb.from('diary_hearts').insert({ entry_id: Number(d.id), user_id: me.id }));
          const n = el.querySelector('.h-n'), ic = el.querySelector('.h-ico');
          n.textContent = String(Math.max(0, Number(n.textContent) + (on ? -1 : 1)));
          el.classList.toggle('on', !on); ic.textContent = on ? '♡' : '♥'; el.setAttribute('aria-pressed', String(!on));
          if (!on) Sound.flip();
          break;
        }
        case 'diary-fs': {
          const bk = $('#diaryBook'); if (!bk) break;
          const on = !bk.classList.contains('fs');
          bk.classList.toggle('fs', on); document.body.classList.toggle('reading', on);
          try { if (on && bk.requestFullscreen) await bk.requestFullscreen(); else if (!on && document.fullscreenElement) await document.exitFullscreen(); } catch (er) { /* the overlay still works */ }
          break;
        }
        case 'send-owl': {
          const msg = String(($('#owlMsg') || {}).value || '').trim(), when = ($('#owlWhen') || {}).value;
          if (!msg) { toast('Write the message first.'); break; }
          const at = when ? new Date(when) : new Date();
          if (isNaN(at)) { toast('That time is not valid.'); break; }
          await q(sb.from('owl_post').insert({ kind: 'announce', message: msg, link: '#/', page: 'common', created_at: at.toISOString() }));
          toast('The owl is on its way ✓'); route(); break;
        }
        case 'del-owl':
          await q(sb.from('owl_post').delete().eq('id', d.id)); toast('Owl recalled'); route(); break;
        case 'award-badge': {
          openEditor({ title: 'Award a badge', fields: [
            { k: 'preset', l: 'Pick one', t: 'select', o: BADGE_PRESETS.map((b) => b[0] + ' ' + b[1]).concat(['✏️ Custom (fill in below)']) },
            { k: 'label', l: 'Custom name (only for Custom)', t: 'text' }, { k: 'emoji', l: 'Custom emoji', t: 'text' }, { k: 'note', l: 'Why they earned it (optional)', t: 'text' }],
            values: {}, onSave: async (v) => {
              let emoji, label;
              if (String(v.preset).indexOf('Custom') >= 0) { label = String(v.label || '').trim(); emoji = String(v.emoji || '').trim() || '🏅'; if (!label) throw new Error('Give the custom badge a name.'); }
              else { const m = BADGE_PRESETS.find((b) => b[0] + ' ' + b[1] === v.preset) || BADGE_PRESETS[0]; emoji = m[0]; label = m[1]; }
              await q(sb.from('badges').insert({ user_id: d.uid, label, emoji, note: String(v.note || '').trim() }));
              toast('Badge awarded ✓'); route();
            } });
          break;
        }
        case 'del-badge':
          if (confirm('Remove this badge?')) { await q(sb.from('badges').delete().eq('id', d.id)); route(); }
          break;
        case 'toggle-loadfx': {
          const on = !loadFxOn();
          try { localStorage.setItem('loadfx', on ? 'on' : 'off'); } catch (e) { /* ignore */ }
          el.textContent = on ? '✨ Loading magic: on' : '✨ Loading magic: off'; break;
        }
        case 'season-cycle': {
          const next = SEASONS[(SEASONS.indexOf(getSeasonPref()) + 1) % SEASONS.length];
          try { localStorage.setItem('season', next); } catch (e) { /* ignore */ }
          applySeason(); el.textContent = seasonLabel(); break;
        }
        case 'add-diary': case 'edit-diary': {
          const editing = d.action === 'edit-diary';
          const e0 = editing ? serpCtx.diary.find((x) => String(x.id) === d.id) : { title: '', body: '', images: [] };
          const nums = (serpCtx && serpCtx.nums) || {};
          const curNo = editing ? (nums[e0.id] || e0.entry_no || 0) : 0;
          const SEC_REC = 'The Recovered Pages (entries 006–013)', SEC_NEW = 'A New Chapter (entry 014 onwards)';
          const secNow = editing ? (curNo && curNo <= 13 ? SEC_REC : SEC_NEW) : (d.section === 'rec' ? SEC_REC : SEC_NEW);
          openEditor({ title: editing ? 'Edit diary entry' : 'New diary entry',
            fields: [{ k: 'section', l: 'Section', t: 'select', o: [SEC_REC, SEC_NEW] }, { k: 'title', l: 'Title (optional)', t: 'text' }, { k: 'entry_date', l: 'Story date (optional, e.g. 14th September 1890)', t: 'text' }, { k: 'body', l: 'Dear diary…', t: 'textarea', rows: 8, req: true, help: '**bold** · *italic* · ~~crossed out~~ · ## heading · - bullets · 1. numbers · > quote · [link](https://…) · ||secret|| · --- line · pictures: upload below, then press “Put in text” on one (or type [pic 1] on its own line; [pic 1 wide]; [pic 1: caption])' }, { k: 'images', l: 'Pictures (up to 12)', t: 'images', bucket: 'profile-images' }, { k: 'pubText', l: 'Visibility', t: 'select', o: ['Draft (private)', 'Published (shown on the public page)'] }],
            values: Object.assign({}, e0, { section: secNow, pubText: e0.published ? 'Published (shown on the public page)' : 'Draft (private)' }), onSave: async (v) => {
              const pub = /^Published/.test(v.pubText);
              const row = { title: v.title || '', entry_date: v.entry_date || '', body: v.body, images: v.images, published: pub };
              if (pub && !(editing && e0.published)) row.published_at = new Date().toISOString(); else if (!pub) row.published_at = null;
              if (!editing && d.char) row.character_id = Number(d.char);
              // choose the entry number from the section picked
              const wantRec = v.section === SEC_REC, others = serpCtx.diary.filter((x) => !(editing && String(x.id) === d.id)).map((x) => nums[x.id] || x.entry_no || 0);
              if (!editing || (wantRec !== (curNo > 0 && curNo <= 13))) {
                if (wantRec) { let n = 6; while (n <= 13 && others.indexOf(n) >= 0) n++; if (n > 13) throw new Error('All eight recovered pages (006–013) are already used. Choose A New Chapter instead.'); row.entry_no = n; }
                else row.entry_no = Math.max(13, ...others) + 1;
              }
              const save = (r) => (editing ? q(sb.from('diary_entries').update(r).eq('id', d.id)) : q(sb.from('diary_entries').insert(r)));
              try { await save(row); }
              catch (er) { if (/entry_no/.test(errMsg(er)) && 'entry_no' in row) { delete row.entry_no; await save(row); } else throw er; }
              toast('Saved ✓'); route();
            } });
          break;
        }
        case 'diary-publish': {
          const e = serpCtx.diary.find((x) => String(x.id) === d.id), on = !(e && e.published);
          await q(sb.from('diary_entries').update({ published: on, published_at: on ? new Date().toISOString() : null }).eq('id', d.id));
          toast(on ? 'Published ✓' : 'Back to draft'); keepY = window.scrollY; route(); break;
        }
        case 'comment-hide': {
          const c = serpCtx.comments.find((x) => String(x.id) === d.id);
          await q(sb.from('diary_comments').update({ hidden: !(c && c.hidden) }).eq('id', d.id)); keepY = window.scrollY; route(); break;
        }
        case 'comment-del':
          if (confirm('Delete this comment for good?')) { await q(sb.from('diary_comments').delete().eq('id', d.id)); keepY = window.scrollY; route(); }
          break;
        case 'comments-pause':
          await q(sb.from('public_settings').upsert({ key: 'comments_paused', value: serpCtx.paused ? '0' : '1' }, { onConflict: 'key' }));
          toast(serpCtx.paused ? 'Comments are back on' : 'Comments paused'); keepY = window.scrollY; route(); break;
        case 'del-diary':
          if (confirm('Delete this diary entry for good? This cannot be undone.')) { await q(sb.from('diary_entries').delete().eq('id', d.id)); location.hash = '#/diaries'; route(); }
          break;
        case 'add-char': case 'add-mychar':
          openEditor({ title: 'Add a character', fields: CHAR_FIELDS, values: { play_role: 'Student', house: 'Unsorted', blood_status: 'Unknown', images: [] }, onSave: async (v) => {
            await q(sb.from('characters').insert(charRow(v)));
            toast('Character added ✓'); route();
          } });
          break;
        case 'edit-char': case 'edit-mychar': {
          const c = await q(sb.from('characters').select('*').eq('id', d.id).single());
          openEditor({ title: 'Edit character', fields: CHAR_FIELDS, values: Object.assign({}, c, { images: c.image_url ? [c.image_url] : [] }), onSave: async (v) => {
            await q(sb.from('characters').update(charRow(v)).eq('id', d.id));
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
        case 'reset-pw':
          openEditor({ title: 'Reset password for ' + d.name,
            fields: [{ k: 'pw', l: 'New password (8 or more characters)', t: 'text', req: true, help: 'Give this to them. They can change it themselves under their name, then Change password.' }],
            values: {}, onSave: async (v) => {
              if (String(v.pw).length < 8) throw new Error('The password needs at least 8 characters.');
              const res = await sb.rpc('owner_set_password', { target: d.id, new_password: v.pw });
              if (res.error) throw res.error;
              toast('New password set for ' + d.name + ' ✓ Give it to them.');
            } });
          break;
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
      pages: Array.from(row.querySelectorAll('[data-page]:checked')).map((c) => c.getAttribute('data-page'))
    };
    try { await q(sb.from('profiles').update(patch).eq('id', row.dataset.id)); toast('Saved ✓'); }
    catch (err) { toast(errMsg(err)); }
  });

  /* =================================================================
     Session handling
  ================================================================= */
  async function handleSession(session) {
    if (!session) { clearInterval(owlTimer); clearInterval(pingTimer); me = null; anonRoute(); return; }
    if (me && me.id === session.user.id) return;   // token refresh, nothing to do
    if (flourish) { const f = flourish; flourish = null; await f; }
    $('#app').innerHTML = loadingHtml('common');
    try {
      me = await q(sb.from('profiles').select('*').eq('id', session.user.id).single());
    } catch (err) {
      me = null; showChrome(false);
      $('#app').innerHTML = '<div class="paper narrow"><h1>Almost…</h1><p>You are signed in, but your profile could not be found. Ask the owner for help.</p><p class="muted small">' + esc(errMsg(err)) + '</p><button class="btn" data-action="sign-out">Sign out</button></div>';
      return;
    }
    if (!me.is_owner && !isViewer() && !isApprentice()) {
      authNote = 'This is a private space. Only the owner can sign in here.';
      location.hash = '#/login';
      await sb.auth.signOut(); me = null; anonRoute(); return;
    }
    authNote = '';
    if (isApprentice()) { location.replace('apothecary/#/study'); return; }
    document.body.classList.remove('night', 'serpent', 'tn', 'pub'); document.body.classList.add('cc');
    document.title = 'Command Centre';
    renderHeader();
    if (me && me.is_owner && window.PrivateSpace) PrivateSpace.startAutoLock(psCtx());
    if (!location.hash || location.hash === '#' || location.hash === '#/' || location.hash === '#/login') location.hash = '#/' + firstPage();
    else route();
  }

  sb.auth.onAuthStateChange((evt, session) => {
    // Do the work outside the callback so Supabase calls inside it cannot deadlock.
    setTimeout(() => handleSession(session), 0);
  });

  /* floating candles (hidden on the Serpents Hour by CSS) */
  (function candles() {
    const box = $('.candles'); if (!box) return;
    let h = '';
    for (let i = 0; i < 16; i++) {
      const size = 0.55 + Math.random() * 1.1;                 // 0.55x to 1.65x
      const blur = (0.3 + Math.random() * 1.3).toFixed(1);       // never razor sharp
      h += '<div class="fc" style="left:' + (Math.random() * 96).toFixed(1) + '%;top:' + (3 + Math.random() * 68).toFixed(1) + '%;--s:' + size.toFixed(2) +
        ';--b:' + blur + 'px;--o:' + (0.4 + Math.random() * 0.3).toFixed(2) + ';--d:' + (7 + Math.random() * 6).toFixed(1) + 's;--dl:-' + (Math.random() * 9).toFixed(1) + 's">' +
        '<i class="flame"></i><i class="wick"></i><i class="wax2"></i></div>';
    }
    box.innerHTML = h;
  })();

  /* sparkles */
  (function sparkle() {
    const box = $('.stars'); if (!box) return;
    let h = '';
    for (let i = 0; i < 26; i++) h += '<i style="left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%;animation-delay:' + (Math.random() * 5).toFixed(1) + 's;font-size:' + (8 + Math.random() * 10).toFixed(0) + 'px">✦</i>';
    box.innerHTML = h;
  })();
})();
