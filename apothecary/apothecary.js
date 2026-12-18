/* =====================================================================
   The Bellamy Apothecary — apprentice portal
   Uses the same Supabase project and logins as the main site.
   Every read and write here is checked by the database itself (RLS and
   security-definer functions). Hiding things in this page is only for
   tidiness; it is never what keeps a record private.
===================================================================== */
(function () {
  'use strict';

  const CFG = window.NOTEBOOK_CONFIG || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const q = (p) => Promise.resolve(p).then((r) => { if (r.error) throw r.error; return r.data; });
  const errMsg = (e) => (e && e.message) ? e.message : 'Something went wrong.';
  const root = $('#ba-root');
  const TOTAL_LESSONS = 54;

  let toastT;
  function toast(m) { const t = $('#ba-toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }
  const fmtDate = (d) => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } } };

  /* ------------------------------------------------------------------
     Fixed vocabulary
  ------------------------------------------------------------------ */
  const GRADES = { O: 'Outstanding', E: 'Exceeds Expectations', A: 'Acceptable', P: 'Poor', D: 'Dreadful', T: 'Troll' };
  const gradePill = (g) => g ? '<span class="pill gold" title="' + esc(GRADES[g] || g) + '">' + esc(g) + ' · ' + esc(GRADES[g] || '') + '</span>' : '';
  const UNITS = ['', 'The Foundations of Potioneering', 'Magical Ingredient Theory', 'Chromatic Alchemy', 'The Mechanics of Brewing', 'Potion Analysis and Troubleshooting', 'Applied Potion Studies', 'Advanced Experimental Alchemy', 'The Final Examination'];
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const UNIT_INFO = {
    1: [7, 'What a potion actually is, where its power comes from, what you as the brewer add to it, and how to keep a notebook and a workstation as a potioneer should.'],
    2: [9, 'Ingredients — botanical, creature-derived and mineral — the roles they play in a recipe, how preparation changes them, and which pairs agree or quarrel. Ends with your first guided brew.'],
    3: [6, 'Colour: where it comes from, how it changes as a brew cooks, and how to read clarity, glow and depth. Above all, why a colour is evidence and never proof.'],
    4: [7, 'The mechanics of the cauldron: heat, stirring, the order and timing of additions, vessels, strength and stability. Includes a controlled brew and a practical examination.'],
    5: [6, 'When things go wrong: diagnosing failed brews, contamination, strange reactions, dangerous brews and safe disposal. Ends with an assessed blind diagnosis.'],
    6: [7, 'Six real potions studied in depth, and for each what is known and what is only theory.'],
    7: [7, 'Research: hypotheses, ingredient interactions, fair tests and controls, records others could repeat, refinement, and the ethics of experiment.'],
    8: [5, 'The final examination, in person, before Mistress Bellamy.']
  };
  const L_STATUS = { not_taught: ['Released', 'plum'], taught: ['Taught', 'ok'], confirmed: ['Completed', 'gold'] };
  const lPill = (s) => { const x = L_STATUS[s] || L_STATUS.not_taught; return '<span class="pill ' + x[1] + '">' + x[0] + '</span>'; };
  const W_STATUS = { not_started: ['Not Started', ''], in_progress: ['In Progress', 'plum'], submitted: ['Submitted', 'warn'], under_review: ['Under Review', 'warn'], revision_required: ['Revision Required', 'bad'], completed: ['Completed', 'ok'] };
  const R_STATUS = { draft: ['Draft', ''], submitted: ['Submitted', 'warn'], under_review: ['Under Review', 'warn'], revision_required: ['Revision Required', 'bad'], reviewed: ['Reviewed', 'ok'] };
  const N_STATUS = { draft: ['Draft', ''], handed_in: ['Handed in', 'warn'], under_review: ['Under Review', 'warn'], revision_required: ['Revision Required', 'bad'], marked: ['Marked', 'ok'] };
  const B_STATUS = { draft: ['Draft', ''], submitted: ['Submitted', 'warn'], reviewed: ['Reviewed', 'ok'] };
  const OUTCOME_R = { pending: ['Awaiting Mistress Bellamy’s judgement', 'warn'], supported: ['Hypothesis supported', 'ok'], not_supported: ['Hypothesis not supported', 'bad'], inconclusive: ['Inconclusive', 'plum'] };
  const OUTCOME_B = { success: ['Successful', 'ok'], partial: ['Partly successful', 'warn'], failed: ['Failed', 'bad'], unknown: ['Outcome not yet known', ''] };
  const LEVELS = { not_assessed: ['Not yet assessed', 0], emerging: ['Emerging', 1], developing: ['Developing', 2], secure: ['Secure', 3], accomplished: ['Accomplished', 4] };
  const pill = (map, k) => { const x = map[k] || [k, '']; return '<span class="pill ' + x[1] + '">' + esc(x[0]) + '</span>'; };
  const CLASSES = ['All', 'Draught', 'Elixir', 'Antidote', 'Poison', 'Philtre', 'Salve', 'Tonic', 'Other'];
  const STATUS_WORD = { active: 'Apprentice in good standing', suspended: 'Apprenticeship suspended', archived: 'Former apprentice' };

  /* Lesson text is written about "the apprentice" / "he". In the portal it speaks to you. */
  function verbFor(w) {
    if (/^(is)$/i.test(w)) return 'are';
    if (/^(has)$/i.test(w)) return 'have';
    if (/^(was)$/i.test(w)) return 'were';
    if (/^(does)$/i.test(w)) return 'do';
    if (/(ss|sh|ch|x|z|o)es$/i.test(w)) return w.slice(0, -2);
    if (/[^aeiou]ies$/i.test(w)) return w.slice(0, -3) + 'y';
    if (/[^s]s$/i.test(w)) return w.slice(0, -1);
    return w;
  }
  function youify(s) {
    return String(s || '')
      .replace(/\bthe apprentice should\b/gi, 'you should')
      .replace(/\bthe apprentice[’']s\b/g, 'your')
      .replace(/\bhe ([a-z]+)\b/g, (m, w) => 'you ' + verbFor(w))
      .replace(/\bHe ([a-z]+)\b/g, (m, w) => 'You ' + verbFor(w))
      .replace(/\bhimself\b/g, 'yourself')
      .replace(/\bhim\b/g, 'you')
      .replace(/\bhis\b/g, 'your')
      .replace(/\bHis\b/g, 'Your');
  }

  /* ------------------------------------------------------------------
     Small markdown, with designation tags and [[Lexicon]] links
  ------------------------------------------------------------------ */
  const lexHref = (t) => '#/lexicon/t/' + encodeURIComponent(t);
  function inline(s) {
    return esc(s)
      .replace(/\*\*\[(Canon|Theory|Original)\]\*\*/g, (m, t) => '<span class="tag ' + t.toLowerCase() + '">' + t + '</span>')
      .replace(/\[(Canon|Theory|Original)\]/g, (m, t) => '<span class="tag ' + t.toLowerCase() + '">' + t + '</span>')
      .replace(/\[\[([^\]]{1,80})\]\]/g, (m, t) => '<a class="lex" href="' + lexHref(t) + '">' + t + '</a>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  }
  function md(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    let html = '', list = '';
    const close = () => { if (list) { html += '</' + list + '>'; list = ''; } };
    const open = (t) => { if (list !== t) { close(); html += '<' + t + '>'; list = t; } };
    lines.forEach((ln) => {
      let m;
      if ((m = ln.match(/^\s*[-*+]\s+(.*)$/))) { open('ul'); html += '<li>' + inline(m[1]) + '</li>'; return; }
      if ((m = ln.match(/^\s*\d+[.)]\s+(.*)$/))) { open('ol'); html += '<li>' + inline(m[1]) + '</li>'; return; }
      close();
      if ((m = ln.match(/^(#{1,4})\s+(.*)$/))) { const lv = Math.min(4, m[1].length + 1); html += '<h' + lv + '>' + inline(m[2]) + '</h' + lv + '>'; }
      else if (/^>\s?/.test(ln)) html += '<blockquote class="say">' + inline(ln.replace(/^>\s?/, '')) + '</blockquote>';
      else if (ln.trim()) html += '<p>' + inline(ln) + '</p>';
    });
    close();
    return html;
  }
  /* Key-term lines "- **Term** — definition" become links into the Lexicon. */
  function termsMd(text) {
    return md(youify(text).replace(/^- \*\*([^*]+)\*\* —/gm, (m, t) => '- [[' + t + ']] —'));
  }

  /* ------------------------------------------------------------------
     Artwork (inline SVG, no external images)
  ------------------------------------------------------------------ */
  const CREST = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4dfa6"/><stop offset="1" stop-color="#9b7a3f"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="none" stroke="url(#cg)" stroke-width="1.5"/><circle cx="32" cy="32" r="25" fill="none" stroke="url(#cg)" stroke-width=".6" stroke-dasharray="1.5 2.5"/><path d="M27 15h10M29 15v10l-9 16a5 5 0 0 0 4.4 7.5h15.2A5 5 0 0 0 44 41l-9-16V15" fill="none" stroke="url(#cg)" stroke-width="1.8" stroke-linejoin="round"/><path d="M23.5 38h17l3 5.5a3 3 0 0 1-2.6 4.5H23a3 3 0 0 1-2.6-4.5z" fill="#7a1f36" opacity=".85"/><circle cx="30" cy="42" r="1.2" fill="#f4dfa6"/><circle cx="35" cy="40" r=".9" fill="#f4dfa6"/></svg>';
  const RUNES = '<svg class="ent-rune" viewBox="0 0 150 150" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dfa6"/><stop offset="1" stop-color="#8e7240"/></linearGradient></defs><g class="ring"><circle cx="75" cy="75" r="70" fill="none" stroke="url(#rg)" stroke-width="1"/><circle cx="75" cy="75" r="62" fill="none" stroke="url(#rg)" stroke-width=".5"/>' +
    ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '🜁', '🜂', '🜃', '🜄', '🜍'].map((g, i) => { const a = (i / 12) * Math.PI * 2; return '<text x="' + (75 + Math.sin(a) * 66).toFixed(1) + '" y="' + (79 - Math.cos(a) * 66).toFixed(1) + '" font-size="9" text-anchor="middle" fill="#e2c582" font-family="serif">' + g + '</text>'; }).join('') +
    '</g><g class="glyph"><path d="M66 38h18M69 38v18l-15 27a8 8 0 0 0 7 12h28a8 8 0 0 0 7-12L81 56V38" fill="none" stroke="url(#rg)" stroke-width="2.2" stroke-linejoin="round"/><path d="M58 80h34l5 9a5 5 0 0 1-4.4 7.5H57.4A5 5 0 0 1 53 89z" fill="#7a1f36"/><circle cx="70" cy="86" r="2" fill="#f4dfa6"/><circle cx="79" cy="82" r="1.4" fill="#f4dfa6"/><circle cx="84" cy="88" r="1.1" fill="#f4dfa6"/></g></svg>';
  function bottleSvg(seed, cls) {
    const colours = ['#7a1f36', '#52264f', '#3d6b5a', '#b8862f', '#c88f98', '#2f4d6e', '#6b3a1f', '#8a8f3a'];
    let h = 0; String(seed || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    const col = colours[h % colours.length], shape = h % 3;
    const body = shape === 0 ? 'M20 22h14v8c8 4 12 11 12 20 0 10-8 16-19 16S8 60 8 50c0-9 4-16 12-20z'
      : shape === 1 ? 'M21 22h12v10l9 6v26a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V38l9-6z'
        : 'M22 22h10v12c7 3 10 8 10 15v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V49c0-7 3-12 10-15z';
    return '<svg viewBox="0 0 54 72" class="' + (cls || '') + '" aria-hidden="true"><rect x="19" y="10" width="16" height="7" rx="1.5" fill="#6b4a2a"/><rect x="18" y="16" width="18" height="6" rx="1" fill="#c6a15b"/><path d="' + body + '" fill="' + col + '" opacity=".88" stroke="#c6a15b" stroke-width="1"/><path d="' + body + '" fill="url(#none)" stroke="none"/><rect x="15" y="46" width="24" height="12" rx="1" fill="#f3e8d2" opacity=".92"/><line x1="18" y1="50" x2="36" y2="50" stroke="#8e7240" stroke-width=".8"/><line x1="18" y1="54" x2="31" y2="54" stroke="#8e7240" stroke-width=".8"/><path class="shine" d="M17 34c-2 5-2 11 0 16" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0"/></svg>';
  }
  const CAULDRON = '<svg class="cauldron" viewBox="0 0 150 150" aria-hidden="true"><defs><radialGradient id="cl" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#4a2a22"/><stop offset="1" stop-color="#160807"/></radialGradient><radialGradient id="brew" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d98aa0"/><stop offset="1" stop-color="#7a1f36"/></radialGradient></defs>' +
    '<path class="steam" d="M60 40c-6-8 4-12-2-22M78 36c-6-8 4-12-2-22M94 40c-6-8 4-12-2-22" stroke="#e3b8bd" stroke-width="2" fill="none" stroke-linecap="round" opacity=".3"/>' +
    '<circle class="bub" cx="64" cy="66" r="4" fill="#e3b8bd" opacity="0"/><circle class="bub" cx="82" cy="64" r="3" fill="#e3b8bd" opacity="0"/><circle class="bub" cx="74" cy="68" r="2.4" fill="#e3b8bd" opacity="0"/>' +
    '<ellipse cx="75" cy="70" rx="44" ry="9" fill="url(#brew)"/><path d="M31 70c0 34 18 52 44 52s44-18 44-52" fill="url(#cl)" stroke="#8e7240" stroke-width="1.2"/><ellipse cx="75" cy="70" rx="46" ry="10" fill="none" stroke="#c6a15b" stroke-width="2.4"/><path d="M48 118l-8 14M102 118l8 14M75 122v12" stroke="#3a1c14" stroke-width="5" stroke-linecap="round"/><path d="M30 138h90" stroke="#c6a15b" stroke-width="1" opacity=".5"/></svg>';
  const SEAL_SYM = { first_brew: '⚗', keen_observer: '◉', ingredient_scholar: '❦', methodical_mind: '⧗', first_report: '✒', independent_formulator: '✶' };
  function sealSvg(key) {
    return '<svg viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="sw' + key + '" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#b5324f"/><stop offset="1" stop-color="#5c1528"/></radialGradient></defs><path d="M40 4l6 5 8-2 3 7 8 2-1 8 6 6-5 6 3 8-7 4-1 8-8 0-5 6-7-4-7 4-5-6-8 0-1-8-7-4 3-8-5-6 6-6-1-8 8-2 3-7 8 2z" fill="url(#sw' + key + ')" stroke="#3a0d18" stroke-width="1"/><circle cx="40" cy="40" r="21" fill="none" stroke="#e2c582" stroke-width="1.2" opacity=".85"/><circle cx="40" cy="40" r="17" fill="none" stroke="#e2c582" stroke-width=".5" stroke-dasharray="1 2" opacity=".7"/><text x="40" y="47" text-anchor="middle" font-size="20" fill="#f4dfa6" font-family="serif">' + (SEAL_SYM[key] || '✦') + '</text></svg>';
  }
  const SHELF = '<svg viewBox="0 120 1200 270" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1c14"/><stop offset="1" stop-color="#1a0907"/></linearGradient><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0a0c" stop-opacity="1"/><stop offset=".35" stop-color="#1a0a0c" stop-opacity="0"/></linearGradient></defs>' +
    (function () {
      let s = '';
      [230, 360].forEach((y, row) => {
        s += '<rect x="0" y="' + y + '" width="1200" height="12" fill="url(#wood)"/><rect x="0" y="' + (y + 12) + '" width="1200" height="2" fill="#c6a15b" opacity=".25"/>';
        for (let i = 0; i < 22; i++) {
          const x = 20 + i * 54 + (row ? 27 : 0) + ((i * 37) % 13);
          const hgt = 38 + ((i * 53 + row * 17) % 40);
          const w = 18 + ((i * 29) % 12);
          const col = ['#7a1f36', '#52264f', '#3d6b5a', '#b8862f', '#c88f98', '#2f4d6e'][(i + row * 2) % 6];
          const glow = (i + row) % 5 === 0;
          s += '<rect x="' + (x + w / 2 - 3) + '" y="' + (y - hgt - 8) + '" width="6" height="9" fill="#6b4a2a"/>';
          s += '<rect x="' + x + '" y="' + (y - hgt) + '" width="' + w + '" height="' + hgt + '" rx="' + (i % 2 ? 3 : w / 2.4) + '" fill="' + col + '" opacity="' + (glow ? .95 : .6) + '"' + (glow ? ' filter="drop-shadow(0 0 8px ' + col + ')"' : '') + '/>';
          if (i % 3 === 0) s += '<rect x="' + (x + 2) + '" y="' + (y - hgt * .55) + '" width="' + (w - 4) + '" height="' + (hgt * .25) + '" fill="#f3e8d2" opacity=".55"/>';
        }
      });
      return s;
    })() + '<rect x="0" y="120" width="1200" height="270" fill="url(#fade)"/></svg>';
  const LOADING = '<div class="loading" role="status">' + CREST.replace('<svg', '<svg style="width:60px;height:60px"') + '<span>Turning the pages…</span></div>';

  function motes() {
    const box = $('.ba-motes'); if (!box || box.childElementCount) return;
    let h = '';
    for (let i = 0; i < 22; i++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (16 + Math.random() * 18).toFixed(1) + 's;--dl:-' + (Math.random() * 30).toFixed(1) + 's;--x:' + (Math.random() * 120 - 60).toFixed(0) + 'px;--o:' + (.25 + Math.random() * .45).toFixed(2) + '"></i>';
    box.innerHTML = h;
  }

  /* ------------------------------------------------------------------
     Connection
  ------------------------------------------------------------------ */
  if (!window.supabase || !CFG.SUPABASE_URL) { root.innerHTML = '<div class="notice"><div class="paper"><h2>The Apothecary is closed</h2><p>It could not reach its records just now. Please try again shortly.</p></div></div>'; return; }
  const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  const toEmail = (u) => { u = String(u || '').trim(); return u.indexOf('@') >= 0 ? u.toLowerCase() : u.toLowerCase() + '@' + (CFG.EMAIL_DOMAIN || 'members.example.com'); };

  /* ------------------------------------------------------------------
     State
  ------------------------------------------------------------------ */
  let me = null;           // my profile
  let mode = 'anon';       // anon | appr | owner | other | inactive
  let apps = [];           // owner only: apprentices to preview
  let target = null;       // owner only: the apprentice being previewed
  let cache = {};
  let tok = 0;
  const SEL_KEY = 'apprSel';
  const ro = () => mode !== 'appr';                       // the owner previews read-only
  const tid = () => (mode === 'owner' ? (target && target.id) : me && me.id) || '00000000-0000-0000-0000-000000000000';
  const rpcTarget = () => (mode === 'owner' ? tid() : null);
  const subject = () => (mode === 'owner' ? target : me) || {};
  const nameOf = (p) => (p && (p.display_name || p.username)) || 'Apprentice';
  const initials = (p) => nameOf(p).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'A';

  async function syl() {
    if (!cache.syl) {
      const [rows, as] = await Promise.all([q(sb.rpc('apothecary_syllabus', { target: rpcTarget() })), q(sb.rpc('apprentice_assessments', { target: rpcTarget() })).catch(() => [])]);
      const by = {}; (as || []).forEach((a) => { by[a.lesson_id] = a; });
      rows.forEach((r) => { r.as = by[r.id] || {}; });
      cache.syl = rows;
    }
    return cache.syl;
  }
  /* What Mistress Bellamy has chosen to release about this lesson's assessment. The server sends nothing else. */
  const A_STATUS = { not_assessed: 'Not Assessed', awaiting_submission: 'Awaiting Submission', awaiting_review: 'Awaiting Review', revision_required: 'Revision Required', assessed: 'Assessed' };
  const COMP_NAMES = { theory: 'Theoretical Understanding', ingredients: 'Ingredient Knowledge', observation: 'Observation', practical: 'Practical Technique', reasoning: 'Reasoning & Analysis', safety: 'Safety & Professional Conduct' };
  const lessonState = (r) => (L_STATUS[r.status] || L_STATUS.not_taught)[0];
  function recordBox(r) {
    const a = r.as || {};
    const comps = Object.keys(a.competencies || {});
    return '<section class="paper lrecord"><h2><span class="orn">♄</span>Your record for this lesson</h2><dl class="lrec">' +
      '<div><dt>Status</dt><dd>' + esc(lessonState(r)) + '</dd></div>' +
      '<div><dt>Assessment</dt><dd>' + esc(A_STATUS[a.assessment_status] || 'Not Assessed') + '</dd></div>' +
      '<div><dt>Grade</dt><dd>' + (r.grade ? gradePill(r.grade) : '<span class="muted">Not Yet Published</span>') + '</dd></div>' +
      '<div><dt>Feedback</dt><dd>' + (r.feedback ? 'Published ' + esc(fmtDate(a.feedback_published_at)) : '<span class="muted">Not Yet Available</span>') + '</dd></div></dl>' +
      (r.grade && comps.length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Competency</th><th>Grade</th><th>Observation</th></tr></thead><tbody>' + comps.map((k) => { const c = a.competencies[k] || {}; return '<tr><td>' + esc(COMP_NAMES[k] || k) + '</td><td>' + (c.grade ? gradePill(c.grade) : '<span class="muted small">—</span>') + '</td><td class="small">' + esc(c.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (r.feedback ? '<div class="callout fb"><h3>Feedback from Mistress Bellamy</h3>' + md(r.feedback) + '<p class="sig">— A. B.</p></div>' : '') + '</section>';
  }
  async function lex() { if (!cache.lex) cache.lex = await q(sb.rpc('lexicon_for_me', { target: rpcTarget() })); return cache.lex; }
  async function pot() { if (!cache.pot) cache.pot = (await q(sb.rpc('apothecary_entries', { target: rpcTarget() }))) || []; return cache.pot; }
  async function defs() {
    if (!cache.defs) { const [c, s] = await Promise.all([q(sb.from('comp_defs').select('*').order('sort')), q(sb.from('seal_defs').select('*').order('sort'))]); cache.defs = { comps: c, seals: s }; }
    return cache.defs;
  }

  /* ------------------------------------------------------------------
     Public entrance
  ------------------------------------------------------------------ */
  function pageEntrance() {
    const signedIn = mode === 'appr' || mode === 'owner';
    const fields = [
      ['☿', 'Ingredient Theory', 'Botanical, creature-derived and mineral ingredients: their virtues, their preparation, and the company they keep.'],
      ['☉', 'Chromatic Alchemy', 'Colour, clarity and luminosity read as evidence of what is happening inside the cauldron.'],
      ['♄', 'The Mechanics of Brewing', 'Heat, stirring, timing and vessels, and the discipline of controlling each one.'],
      ['♂', 'Analysis & Diagnosis', 'Why a brew fails, how to investigate an unfamiliar preparation, and how to handle the dangerous ones.'],
      ['♀', 'Restorative Preparations', 'The study of healing draughts and salves: what is known of them, and what is still only theory.'],
      ['♃', 'Experimental Alchemy', 'Hypothesis, fair trial and the honest record, leading, in time, to original formulation.']
    ];
    return '<div class="ent">' +
      '<header class="ent-top"><a class="ent-mark" href="#/">' + CREST + '<span>The Bellamy Apothecary</span></a>' +
      '<a class="btn ghost small" href="' + (signedIn ? '#/study' : '#/enter') + '">' + (signedIn ? 'Return to your Study' : 'Apprentice’s Entrance') + '</a></header>' +
      '<section class="ent-hero"><div class="ent-shelf">' + SHELF + '</div><div class="ent-inner">' + RUNES +
      '<h1>The Bellamy<br>Apothecary</h1>' +
      '<p class="ent-sub">An Independent Institution for the Study of Potions &amp; the Alchemical Arts</p>' +
      '<p class="ent-motto">Beyond the Recipe Lies the Art</p>' +
      '<p class="ent-intro">Within these walls, the art of Potion-making is studied beyond the limitations of ordinary instruction. Under the guidance of Mistress Amara Bellamy, apprentices pursue a deeper understanding of magical ingredients, brewing principles, restorative preparations and experimental alchemy.</p>' +
      '<div class="ent-cta"><a class="btn" href="' + (signedIn ? '#/study' : '#/enter') + '">Enter the Apothecary</a><button class="btn ghost" type="button" data-scroll="about">Learn more</button></div></div></section>' +

      '<section class="ent-sec" id="about"><h2>The Apprenticeship</h2><p class="lede">The Bellamy Potions Apprenticeship</p><div class="ent-two"><div>' +
      '<p>Amara Bellamy resigned her professorship at Hogwarts to give herself wholly to independent research, experimental Potion-making and the advancement of alchemical knowledge. The Apothecary is the result: a private house of study, a working laboratory and a library of formulations, some of them her own.</p>' +
      '<p>Here a small number of apprentices study under her directly. The course runs across eight units, from the nature of a potion to the defence of an original piece of research, and it moves at the pace of the apprentice rather than the calendar.</p></div>' +
      '<blockquote class="ent-quote">“I do not wish to hear that a potion turned green. I wish to hear why.”<cite>Mistress Amara Bellamy</cite></blockquote></div></section>' +

      '<section class="ent-sec"><h2>The Philosophy</h2><p class="lede">A recipe is where the work begins, not where it ends.</p><div class="ent-two"><div>' +
      '<p>A pupil who follows instructions can brew a potion. An apprentice of this house is expected to explain it: why an ingredient carries the property it does, how two ingredients will behave together, why a brew changes colour, consistency and temper, and what heat, timing and the turn of a spoon are doing to it.</p></div><div>' +
      '<p>Mistress Bellamy is particular about honesty at the bench. What has been observed is kept apart from what is supposed; what is established is kept apart from what is theory; and a careful “I cannot yet say” is worth more to her than a confident mistake.</p></div></div></section>' +

      '<section class="ent-sec"><h2>Fields of Study</h2><p class="lede">An overview of the ground covered.</p><div class="ent-fields">' +
      fields.map((f) => '<div class="ent-field"><span class="sym">' + f[0] + '</span><h3>' + esc(f[1]) + '</h3><p>' + esc(f[2]) + '</p></div>').join('') + '</div></section>' +

      '<section class="ent-sec"><h2>Master &amp; Apprentice</h2><p class="lede">An arrangement older than any school.</p><div class="ent-two"><div>' +
      '<p>This is not a classroom, and its apprentices are not pupils sitting a syllabus in rows. Each studies personally under Mistress Bellamy, one to one, with lessons opened to them when she judges them ready and not before.</p></div><div>' +
      '<p>An apprentice keeps a notebook, a research journal and a brewing ledger, and every one of them is read. Corrections are given in ink; grades are given only when they have been earned. In return, the Mistress gives her time, her methods and, in due course, her trust.</p></div></div></section>' +

      '<section class="ent-sec ent-admit"><span class="seal">' + sealSvg('first_brew') + '</span><h2>Admission</h2><p class="lede">By invitation or appointment only.</p>' +
      '<p style="max-width:600px;margin:0 auto 1.6rem;color:#e6d6ba">The Apothecary does not take applications and keeps no open register. Apprentices are admitted at Mistress Bellamy’s invitation, and each is issued their own key to the Apprentice’s Entrance.</p>' +
      '<a class="btn" href="' + (signedIn ? '#/study' : '#/enter') + '">Enter the Apothecary</a></section>' +
      '<footer class="ent-foot">✦ The Bellamy Apothecary ✦ Beyond the Recipe Lies the Art ✦</footer></div>';
  }

  function wireEntrance() {
    $$('[data-scroll]').forEach((b) => b.addEventListener('click', () => { const t = document.getElementById(b.dataset.scroll); if (t) t.scrollIntoView({ behavior: 'smooth' }); }));
  }
  function pageGate() {
    return '<div class="gate"><form class="gate-card" id="gateForm" autocomplete="on"><span class="crest">' + CREST + '</span>' +
      '<h1>Apprentice’s Entrance</h1><p class="q">“Knowledge is granted to those prepared to pursue it.”</p>' +
      '<label class="f"><span>Username</span><input type="text" name="u" autocomplete="username" required autocapitalize="off" spellcheck="false"></label>' +
      '<label class="f"><span>Password</span><input type="password" name="p" autocomplete="current-password" required></label>' +
      '<button class="btn" type="submit">Sign In</button><p class="gate-msg" id="gateMsg" role="alert"></p>' +
      '<p class="gate-help">Forgotten your password? Write to Mistress Bellamy and she will issue you a new one. The Apothecary does not take new registrations.</p>' +
      '<a class="gate-back" href="#/">← Return to the entrance</a></form></div>';
  }
  function wireGate() {
    const f = $('#gateForm'); if (!f) return;
    $('input[name=u]', f).focus();
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const b = $('button', f); b.disabled = true; $('#gateMsg').textContent = '';
      const fd = new FormData(f);
      const { error } = await sb.auth.signInWithPassword({ email: toEmail(fd.get('u')), password: String(fd.get('p') || '') });
      b.disabled = false;
      if (error) $('#gateMsg').textContent = 'Those details were not recognised. Please try again.';
      else location.hash = '#/study';
    });
  }

  /* ------------------------------------------------------------------
     Portal shell
  ------------------------------------------------------------------ */
  const NAV = [
    ['Study', [['study', 'My Study', '☉'], ['syllabus', 'My Syllabus', '☽'], ['notebook', 'My Notebook', '✒']]],
    ['Reference', [['lexicon', 'The Alchemical Lexicon', '♄'], ['apothecary', 'The Apothecary', '⚗']]],
    ['Laboratory', [['research', 'Research Journal', '♃'], ['ledger', 'Brewing Ledger', '♀']]],
    ['Coursework', [['assignments', 'Assignments', '☿'], ['progress', 'My Progress', '♂'], ['letters', 'Correspondence', '✉']]]
  ];
  async function badges() {
    try {
      const [l, w] = await Promise.all([
        q(sb.from('letters').select('id,subject,created_at').eq('apprentice_id', tid()).eq('from_owner', true).is('read_at', null).order('created_at', { ascending: false })),
        q(sb.from('assignment_work').select('id,status').eq('apprentice_id', tid()).in('status', ['not_started', 'in_progress', 'revision_required']))
      ]);
      return { letters: l.length, assignments: w.length, owl: l[0] || null, owls: l.length };
    } catch (e) { return {}; }
  }
  function shell(active, inner, b) {
    const shut = (store.get('baShut') || '').split(',');
    const s = subject();
    const nav = NAV.map((g) => '<div class="side-group' + (shut.indexOf(g[0]) >= 0 ? ' shut' : '') + '" data-g="' + esc(g[0]) + '"><button type="button" aria-expanded="' + (shut.indexOf(g[0]) < 0) + '">' + esc(g[0]) + '</button><ul>' +
      g[1].map((i) => '<li><a href="#/' + i[0] + '"' + (i[0] === active ? ' class="on" aria-current="page"' : '') + '><span class="ic" aria-hidden="true">' + i[1 + 1] + '︎</span>' + esc(i[1]) + (b && b[i[0]] ? '<span class="badge">' + b[i[0]] + '</span>' : '') + '</a></li>').join('') + '</ul></div>').join('');
    const pv = mode === 'owner' ? '<div class="preview-bar"><span>✦ Previewing the portal as <select id="pvSel" aria-label="Apprentice to preview">' +
      (apps.length ? apps.map((a) => '<option value="' + a.id + '"' + (target && a.id === target.id ? ' selected' : '') + '>' + esc(nameOf(a)) + (a.appr_status !== 'active' ? ' (' + esc(a.appr_status) + ')' : '') + '</option>').join('') : '<option>No apprentices yet</option>') +
      '</select> · read only</span><a href="../#/apprentices/manage">Back to the Command Centre</a></div>' : '';
    return '<button type="button" class="skip" onclick="var m=document.getElementById(\'main\');if(m)m.focus()">Skip to the page</button><div class="shell" id="shell"><aside class="side" aria-label="The Bellamy Apothecary">' +
      '<a class="side-brand" href="#/study">' + CREST + '<strong>The Bellamy Apothecary</strong><small>The Bellamy Potions Apprenticeship</small></a>' +
      '<nav class="side-nav">' + nav + '</nav>' +
      '<div class="side-me"><div class="who"><span class="initials">' + (s.avatar_url ? '<img src="' + esc(s.avatar_url) + '" alt="">' : esc(initials(s))) + '</span><div><div class="nm">' + esc(nameOf(s)) + '</div><div class="st">' + esc(s.appr_level || 'Apprentice') + ' · ' + esc((STATUS_WORD[s.appr_status] || '').replace('Apprentice in good standing', 'In good standing')) + '</div></div></div>' +
      '<div class="acts"><a href="#/settings">Settings</a><button type="button" id="logout">Log Out</button></div></div></aside>' +
      '<div class="body"><div class="mob-bar"><button type="button" id="navToggle" aria-controls="shell">☰ Menu</button><strong>The Bellamy Apothecary</strong><span></span></div>' + pv +
      '<main class="main" id="main" tabindex="-1"><div class="main-in">' + (b ? owlBanner(b, active) : '') + inner + '</div></main></div></div>';
  }
  /* "An owl has arrived": a banner for every unread letter from the Mistress, until it is read or put aside */
  function owlBanner(b, active) {
    const L = b.owl; if (!L || active === 'letters') return '';
    let shut = ''; try { shut = sessionStorage.getItem('owlShut') || ''; } catch (e) { /* ignore */ }
    if (shut === L.id) return '';
    return '<div class="owl-banner" id="owlBanner" role="status" aria-live="polite" data-id="' + esc(L.id) + '"><span class="owl-fly" aria-hidden="true">🦉</span><div class="owl-txt"><b>An owl has arrived</b><span>' + (b.owls > 1 ? b.owls + ' unread letters from Mistress Bellamy. The latest: ' : 'A letter from Mistress Bellamy: ') + '<i>' + esc(L.subject || 'Untitled') + '</i></span></div><a class="owl-read" href="#/letters">Read it</a><button type="button" class="owl-x" id="owlX" aria-label="Put the letter aside for now">✕</button></div>';
  }
  let owlPoll = null;
  function wireOwl() {
    const x = $('#owlX'); if (x) x.addEventListener('click', () => { const bn = $('#owlBanner'); try { sessionStorage.setItem('owlShut', bn.dataset.id); } catch (e) { /* ignore */ } bn.remove(); });
    clearInterval(owlPoll);
    if (mode !== 'appr') return;
    owlPoll = setInterval(async () => {
      if (document.hidden || /^#\/letters/.test(location.hash)) return;
      const b = await badges(); if (!b.owl) return;
      const cur = $('#owlBanner'); if (cur && cur.dataset.id === b.owl.id) return;
      const mi = $('.main-in'); if (!mi) return;
      if (cur) cur.remove();
      mi.insertAdjacentHTML('afterbegin', owlBanner(b, '')); wireOwl();
      const a = $('.side-nav a[href="#/letters"]'); if (a) { let bd = $('.badge', a); if (!bd) { a.insertAdjacentHTML('beforeend', '<span class="badge"></span>'); bd = $('.badge', a); } bd.textContent = b.letters; }
    }, 60000);
  }
  function wireShell() {
    $$('.side-group > button').forEach((b) => b.addEventListener('click', () => {
      const g = b.parentElement; g.classList.toggle('shut'); b.setAttribute('aria-expanded', !g.classList.contains('shut'));
      store.set('baShut', $$('.side-group.shut').map((x) => x.dataset.g).join(','));
    }));
    const lo = $('#logout'); if (lo) lo.addEventListener('click', async () => { await sb.auth.signOut(); location.hash = '#/'; });
    const nt = $('#navToggle');
    if (nt) {
      nt.setAttribute('aria-expanded', 'false');
      const setOpen = (o) => { $('#shell').classList.toggle('nav-open', o); nt.setAttribute('aria-expanded', String(o)); if (o) { const f = $('.side a.on') || $('.side a'); if (f) f.focus(); } };
      nt.addEventListener('click', () => setOpen(!$('#shell').classList.contains('nav-open')));
      $('#shell').addEventListener('click', (e) => { if (!$('#shell').classList.contains('nav-open')) return; if (e.target.closest('.side a') || (!e.target.closest('.side') && !e.target.closest('#navToggle'))) setOpen(false); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#shell') && $('#shell').classList.contains('nav-open')) { setOpen(false); nt.focus(); } });
    }
    $$('.side-nav a').forEach((a) => a.addEventListener('click', () => $('#shell').classList.remove('nav-open')));
    const pv = $('#pvSel'); if (pv) pv.addEventListener('change', () => { store.set(SEL_KEY, pv.value); target = apps.find((a) => a.id === pv.value) || null; cache = {}; route(); });
  }
  const head = (kick, title, sub, extra) => '<header class="ph">' + (kick ? '<p class="kick">' + kick + '</p>' : '') + '<h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + (extra || '') + '</header>';
  const roNote = () => ro() ? '<p class="muted small"><em>Preview: nothing can be saved from this view.</em></p>' : '';

  /* ------------------------------------------------------------------
     My Study
  ------------------------------------------------------------------ */
  function nextQuestion(summary) { const m = String(summary || '').match(/\*\*Next lesson opens with:\*\*\s*\*?([^\n]+?)\*?\s*$/m); return m ? m[1].replace(/^\*|\*$/g, '') : ''; }
  async function sinceLast() {
    if (mode !== 'appr') return null;
    let v = null; try { v = sessionStorage.getItem('seenPrev'); } catch (e) { /* ignore */ }
    if (v !== null) return v || null;
    try { const r = await q(sb.rpc('portal_mark_seen')); v = r || ''; } catch (e) { v = ''; }
    try { sessionStorage.setItem('seenPrev', v || ''); } catch (e) { /* ignore */ }
    return v || null;
  }
  async function pageStudy() {
    const id = tid();
    const prevSeen = await sinceLast();
    const [rows, letters, reading, work, hw, research, mySeals, d] = await Promise.all([
      syl(),
      q(sb.from('letters').select('*').eq('apprentice_id', id).eq('from_owner', true).order('created_at', { ascending: false }).limit(1)),
      q(sb.from('apprentice_reading').select('*').eq('apprentice_id', id).order('created_at', { ascending: false })),
      q(sb.from('assignment_work').select('*, assignments(title,due_on)').eq('apprentice_id', id)),
      q(sb.from('apprentice_notebook').select('id,lesson_id,status,replied_at').eq('apprentice_id', id).eq('kind', 'homework')),
      q(sb.from('research_entries').select('id,title,status,reviewed_at').eq('apprentice_id', id)),
      q(sb.from('apprentice_seals').select('*').eq('apprentice_id', id)),
      defs()
    ]);
    const s = subject();
    const taught = rows.filter((r) => r.status !== 'not_taught');
    const latest = rows[rows.length - 1];
    const last = taught[taught.length - 1];
    const completed = rows.filter((r) => r.status === 'confirmed');
    const pct = Math.round((taught.length / TOTAL_LESSONS) * 100);
    const upcoming = rows.filter((r) => r.status === 'not_taught');
    const prepFrom = upcoming[0] || latest;
    const revQ = last ? nextQuestion(last.summary) : '';
    const hwBy = {}; hw.forEach((n) => { hwBy[n.lesson_id] = n; });
    const tasks = [];
    rows.forEach((r) => { if (r.homework && r.homework.trim()) { const n = hwBy[r.id]; if (!n || n.status === 'draft') tasks.push(['#/notebook/hw/' + r.id, 'Homework for ' + r.code + ' — ' + r.title, n ? 'Draft' : 'Not begun', '']); else if (n.status === 'revision_required') tasks.push(['#/notebook/hw/' + r.id, 'Homework for ' + r.code + ' — revise and hand in again', 'Revision Required', 'bad']); } });
    work.forEach((w) => { if (['not_started', 'in_progress', 'revision_required'].indexOf(w.status) >= 0) tasks.push(['#/assignments/' + w.id, (w.assignments && w.assignments.title) || 'Assignment', W_STATUS[w.status][0] + (w.assignments && w.assignments.due_on ? ' · due ' + fmtDate(w.assignments.due_on) : ''), W_STATUS[w.status][1]]); });
    research.forEach((r) => { if (r.status === 'revision_required') tasks.push(['#/research/' + r.id, 'Research: ' + (r.title || 'Untitled'), 'Revision Required', 'bad']); });
    const reqReading = reading.filter((r) => r.before_next);
    const letter = letters[0];
    const awarded = new Set(mySeals.map((x) => x.seal_key));
    const news = [];
    if (prevSeen) {
      const after = (t) => t && t > prevSeen;
      rows.forEach((r) => { if (after(r.revealed_at)) news.push(['#/lesson/' + encodeURIComponent(r.code), 'New lesson: ' + r.code + ' · ' + r.title]); if (after((r.as || {}).feedback_published_at) || after((r.as || {}).grade_published_at)) news.push(['#/lesson/' + encodeURIComponent(r.code), 'Feedback on ' + r.code]); });
      if (letter && after(letter.created_at)) news.push(['#/letters', 'A letter: ' + (letter.subject || 'from Mistress Bellamy')]);
      hw.forEach((n) => { if (after(n.replied_at)) { const r = rows.find((x) => x.id === n.lesson_id); news.push(['#/notebook/hw/' + n.lesson_id, 'Homework returned' + (r ? ': ' + r.code : '')]); } });
      work.forEach((w) => { if (after(w.reviewed_at)) news.push(['#/assignments/' + w.id, 'Assignment reviewed: ' + ((w.assignments && w.assignments.title) || 'Assignment')]); });
      research.forEach((r) => { if (after(r.reviewed_at)) news.push(['#/research/' + r.id, 'Research reviewed: ' + (r.title || 'Untitled')]); });
      mySeals.forEach((x) => { if (after(x.awarded_at || x.created_at)) news.push(['#/progress', 'A seal has been awarded']); });
    }
    const newsHtml = news.length ? '<section class="paper news"><h2><span class="orn">✦</span>New since your last visit</h2><ul class="news-list">' + news.map((n) => '<li><a href="' + n[0] + '">' + esc(n[1]) + '</a></li>').join('') + '</ul></section>' : '';

    /* One clear next step, chosen from what is actually waiting. Nothing is invented: every step points at a real record. */
    const today = new Date().toISOString().slice(0, 10);
    const lHref = (r, v) => '#/lesson/' + encodeURIComponent(r.code) + (v ? '/' + v : '');
    const steps = [];
    if (letter && !letter.read_at) steps.push({ ic: '✉', k: 'A letter is waiting', t: letter.subject || 'A letter from Mistress Bellamy', d: 'Mistress Bellamy has written to you. Read it before anything else.', href: '#/letters', go: 'Read the letter' });
    rows.forEach((r) => { const n = hwBy[r.id]; if (n && n.status === 'revision_required') steps.push({ ic: '✒', k: 'Revise your homework', t: 'Homework for ' + r.code + ' · ' + r.title, d: 'Mistress Bellamy has returned it for revision. Read her comments and hand it in again.', href: '#/notebook/hw/' + r.id, go: 'Open the homework' }); });
    work.forEach((w) => { if (w.status === 'revision_required') steps.push({ ic: '☿', k: 'Revise your assignment', t: (w.assignments && w.assignments.title) || 'Assignment', d: 'Returned for revision. Read the feedback and submit it again.', href: '#/assignments/' + w.id, go: 'Open the assignment' }); });
    research.forEach((x) => { if (x.status === 'revision_required') steps.push({ ic: '♃', k: 'Revise your research', t: x.title || 'Research entry', d: 'Returned for revision.', href: '#/research/' + x.id, go: 'Open the research' }); });
    const hwOpen = rows.filter((r) => r.homework && r.homework.trim() && r.status !== 'not_taught' && (!hwBy[r.id] || hwBy[r.id].status === 'draft'));
    const dueOf = (r) => (r.as && r.as.homework_due) || '';
    hwOpen.filter((r) => dueOf(r) && dueOf(r) < today).forEach((r) => steps.push({ ic: '⧗', k: 'Homework overdue', t: 'Homework for ' + r.code + ' · ' + r.title, d: 'It was due on ' + fmtDate(dueOf(r)) + '. Finish it and hand it in.', href: '#/notebook/hw/' + r.id, go: hwBy[r.id] ? 'Finish the homework' : 'Begin the homework' }));
    work.filter((w) => ['not_started', 'in_progress'].indexOf(w.status) >= 0 && w.assignments && w.assignments.due_on && w.assignments.due_on < today).forEach((w) => steps.push({ ic: '⧗', k: 'Assignment overdue', t: w.assignments.title || 'Assignment', d: 'It was due on ' + fmtDate(w.assignments.due_on) + '.', href: '#/assignments/' + w.id, go: 'Open the assignment' }));
    const fresh = upcoming[upcoming.length - 1];
    if (fresh) steps.push({ ic: '☽', k: 'Your next lesson', t: fresh.code + ' · ' + fresh.title, d: fresh.preparation ? 'It has been released to you. Read what to prepare before Mistress Bellamy teaches it.' : 'It has been released to you. Read it through before Mistress Bellamy teaches it.', href: lHref(fresh), go: 'Open the lesson' });
    hwOpen.filter((r) => !(dueOf(r) && dueOf(r) < today)).sort((a, b) => (dueOf(a) || '9').localeCompare(dueOf(b) || '9') || a.seq - b.seq).forEach((r) => steps.push({ ic: '✒', k: 'Homework to hand in', t: 'Homework for ' + r.code + ' · ' + r.title, d: dueOf(r) ? 'Due ' + fmtDate(dueOf(r)) + '.' : (hwBy[r.id] ? 'You have a draft. Finish it and hand it in.' : 'Not begun yet.'), href: '#/notebook/hw/' + r.id, go: hwBy[r.id] ? 'Finish the homework' : 'Begin the homework' }));
    work.filter((w) => ['not_started', 'in_progress'].indexOf(w.status) >= 0 && !(w.assignments && w.assignments.due_on && w.assignments.due_on < today)).forEach((w) => steps.push({ ic: '☿', k: 'Assignment to do', t: (w.assignments && w.assignments.title) || 'Assignment', d: w.assignments && w.assignments.due_on ? 'Due ' + fmtDate(w.assignments.due_on) + '.' : 'Set by Mistress Bellamy.', href: '#/assignments/' + w.id, go: 'Open the assignment' }));
    if (last) steps.push({ ic: '☿', k: 'Keep it fresh', t: 'Revise ' + last.code + ' · ' + last.title, d: 'Nothing else is waiting. Go over the revision questions and flashcards for your last lesson.', href: lHref(last, 'revision'), go: 'Revise' });
    const step = steps[0], later = steps.slice(1, 3);
    const nextHtml = step ? '<section class="next-step"' + (step.href === '#/letters' ? ' data-letter="1"' : '') + ' aria-labelledby="nsT"><span class="ic" aria-hidden="true">' + step.ic + '︎</span><div class="ns-main"><span class="k">Your next step · ' + esc(step.k) + '</span><h2 id="nsT">' + esc(step.t) + '</h2><p class="d">' + esc(step.d) + '</p><a class="btn ns-go" href="' + step.href + '">' + esc(step.go) + ' →</a>' +
      (later.length ? '<div class="ns-then"><span class="k">After that</span><ul>' + later.map((x) => '<li><a href="' + x.href + '">' + esc(x.t) + '</a> <span class="muted small">' + esc(x.k) + '</span></li>').join('') + '</ul>' + (steps.length > 3 ? '<p class="small"><a href="#ns-tasks" onclick="var t=document.getElementById(\'ns-tasks\');if(t){t.scrollIntoView({behavior:\'smooth\'});}return false;">' + (steps.length - 3) + ' more below</a></p>' : '') + '</div>' : '') + '</div></section>'
      : '<section class="next-step quiet"><span class="ic" aria-hidden="true">☽︎</span><div class="ns-main"><span class="k">Your next step</span><h2>Nothing is waiting for you</h2><p class="d">Mistress Bellamy has not yet released a lesson. When she does, it will appear here.</p><a class="btn ns-go" href="#/notebook">Write in your notebook →</a></div></section>';

    const cont = latest ? '<a class="continue" href="#/lesson/' + encodeURIComponent(latest.code) + '"><span class="ic" aria-hidden="true">☽︎</span><span><span class="k">Continue Learning</span><span class="t" style="display:block">' + esc(latest.code) + ' · ' + esc(latest.title) + '</span><span class="d">' + (latest.status === 'not_taught' ? 'Released to you, and awaiting its lesson with Mistress Bellamy. Read the objectives and prepare.' : 'Read the summary, the full lesson and the revision questions.') + '</span></span><span class="go">Open →</span></a>'
      : '<div class="paper"><h2><span class="orn">☽</span>Your first lesson</h2><p>Mistress Bellamy has not yet released a lesson to you. When she does, it will appear here.</p></div>';

    return head('', 'Welcome to Your Study, ' + esc(nameOf(s)), '', '') .replace('<header class="ph"><h1>', '<header class="welcome"><div><h1>').replace('</h1></header>', '</h1><p class="sub">Your pursuit of the alchemical arts continues.</p><div class="meta"><span class="pill">' + esc(s.appr_level || 'Apprentice') + '</span><span class="pill">' + esc(STATUS_WORD[s.appr_status] || '') + '</span>' + (s.appr_since ? '<span class="pill">Since ' + esc(fmtDate(s.appr_since)) + '</span>' : '') + '</div></div>' + CAULDRON + '</header>') +
      nextHtml + newsHtml +
      '<section class="paper"><h2><span class="orn">☉</span>Current Studies</h2><div class="facts">' +
      '<div class="fact"><div class="k">Current unit</div><div class="v">' + (latest ? 'Unit ' + ROMAN[latest.unit] + ' · ' + esc(UNITS[latest.unit]) : '—') + '</div></div>' +
      '<div class="fact"><div class="k">Current lesson</div><div class="v">' + (latest ? esc(latest.code) + ' · ' + esc(latest.title) : '—') + '</div></div>' +
      '<div class="fact"><div class="k">Latest released</div><div class="v">' + (latest ? esc(latest.code) + (latest.revealed_at ? ' <span class="muted small">' + esc(fmtDate(latest.revealed_at)) + '</span>' : '') : '—') + '</div></div>' +
      '<div class="fact"><div class="k">Most recent completed</div><div class="v">' + (completed.length ? esc(completed[completed.length - 1].code) + ' · ' + esc(completed[completed.length - 1].title) : 'None yet <span class="muted small">(the Mistress marks a lesson complete once she has assessed it)</span>') + '</div></div>' +
      '</div><div class="meter" aria-hidden="true"><i style="width:' + pct + '%"></i></div><p class="muted small">' + taught.length + ' of ' + TOTAL_LESSONS + ' lessons taught · ' + pct + '% of the programme</p></section>' +

      '<div class="grid2"><section class="paper"><h2><span class="orn">❧</span>Before Your Next Lesson</h2>' +
      (revQ ? '<h3>Revision question</h3><p><em>' + inline(revQ) + '</em></p>' : '') +
      (prepFrom && prepFrom.preparation ? '<h3>Preparation</h3>' + md(prepFrom.preparation) : '') +
      (reqReading.length ? '<h3>Required reading</h3><ul class="tasks">' + reqReading.map((r) => '<li><span><b>' + esc(r.title) + '</b>' + (r.body ? '<br><span class="small muted">' + inline(r.body) + '</span>' : '') + '</span></li>').join('') + '</ul>' : '') +
      '<h3 id="ns-tasks">Outstanding tasks</h3>' + (tasks.length ? '<ul class="tasks">' + tasks.map((t) => '<li><a href="' + t[0] + '">' + esc(t[1]) + '</a><span class="pill ' + t[3] + '">' + esc(t[2]) + '</span></li>').join('') + '</ul>' : '<p class="muted">Nothing outstanding. Well kept.</p>') +
      (!revQ && !(prepFrom && prepFrom.preparation) && !reqReading.length ? '<p class="muted small">Mistress Bellamy has set no preparation yet.</p>' : '') + '</section>' +

      '<section class="paper"><h2><span class="orn">✉</span>Mistress Bellamy’s Correspondence</h2>' +
      (letter ? '<div class="letter-card"><div class="from">' + (letter.read_at ? '' : '<span class="unread-dot"></span>') + 'From the Mistress · ' + esc(fmtDate(letter.created_at)) + '</div><div class="subj">' + esc(letter.subject || 'A letter') + '</div>' + md(letter.body.length > 420 ? letter.body.slice(0, 420) + '…' : letter.body) + '<p class="sig">— A. B.</p></div><p style="margin-top:.8rem"><a href="#/letters">Open your correspondence →</a></p>'
        : last && last.feedback ? '<div class="letter-card"><div class="from">Feedback on ' + esc(last.code) + '</div>' + md(last.feedback) + '<p class="sig">— A. B.</p></div>'
          : '<p class="muted">No letters yet.</p><p><a href="#/letters">Write to Mistress Bellamy →</a></p>') + '</section></div>' +

      '<section class="paper"><h2><span class="orn">✒</span>My Research Desk</h2><div class="desk">' +
      [['notebook', '✒', 'Notebook'], ['research', '♃', 'Research Journal'], ['ledger', '♀', 'Brewing Ledger'], ['apothecary', '⚗', 'Apothecary'], ['lexicon', '♄', 'Lexicon']].map((x) => '<a href="#/' + x[0] + '"><span class="sym">' + x[1] + '︎</span><b>' + x[2] + '</b></a>').join('') + '</div></section>' +

      '<section class="paper"><h2><span class="orn">♂</span>My Progress</h2><p>' + taught.length + ' lesson' + (taught.length === 1 ? '' : 's') + ' taught, ' + completed.length + ' completed. ' + (taught.filter((r) => r.grade).length ? 'Latest grade: ' + gradePill(taught.filter((r) => r.grade).slice(-1)[0].grade) : 'No grades recorded yet.') + '</p>' +
      (() => { const got = d.seals.filter((x) => awarded.has(x.key)), nxt = d.seals.find((x) => !awarded.has(x.key)); return '<div class="seals">' + got.concat(nxt ? [nxt] : []).map((x) => '<div class="seal' + (awarded.has(x.key) ? '' : ' off next') + '">' + sealSvg(x.key) + '<b>' + esc(x.name) + '</b><small>' + (awarded.has(x.key) ? 'Awarded' : 'Next to earn: ' + esc(x.description || '')) + '</small></div>').join('') + '</div>' + (d.seals.length > got.length + 1 ? '<p class="muted small"><a href="#/progress">See all ' + d.seals.length + ' seals →</a></p>' : ''); })() +
      '<p style="margin-top:1rem"><a href="#/progress">See your full record →</a></p></section>';
  }

  /* ------------------------------------------------------------------
     My Syllabus
  ------------------------------------------------------------------ */
  async function pageSyllabus() {
    const [rows, hwN] = await Promise.all([syl(), q(sb.from('apprentice_notebook').select('lesson_id,status').eq('apprentice_id', tid()).eq('kind', 'homework')).catch(() => [])]);
    const hwBy = {}; hwN.forEach((n) => { hwBy[n.lesson_id] = n; });
    const HWS = { draft: 'Homework: draft', handed_in: 'Homework handed in', under_review: 'Homework being marked', returned: 'Homework returned', marked: 'Homework marked', revision_required: 'Homework: revise' };
    const hwPill = (r) => { const n = hwBy[r.id], dueD = r.as && r.as.homework_due; const due = dueD ? ' · due ' + fmtDate(dueD) : ''; if (n && HWS[n.status]) return '<span class="pill hw">' + esc(HWS[n.status] + (n.status === 'draft' ? due : '')) + '</span>'; if (dueD && r.homework) { const late = dueD < new Date().toISOString().slice(0, 10); return '<span class="pill hw' + (late ? ' late' : '') + '">' + esc('Homework' + due) + '</span>'; } return ''; };
    const by = {}; rows.forEach((r) => { (by[r.unit] = by[r.unit] || []).push(r); });
    let html = head('The Bellamy Potions Apprenticeship', 'My Syllabus', 'Eight units. Each lesson opens to you when Mistress Bellamy releases it.');
    for (let u = 1; u <= 8; u++) {
      const ls = by[u] || [];
      const sealed = Math.max(0, UNIT_INFO[u][0] - ls.length);
      const taught = ls.filter((r) => r.status !== 'not_taught').length;
      html += '<section class="paper unit"><div class="unit-h"><h2><span class="orn">' + ROMAN[u] + '.</span>' + esc(UNITS[u]) + '</h2><span class="pill">' + taught + ' / ' + UNIT_INFO[u][0] + ' taught</span></div><p class="muted">' + esc(UNIT_INFO[u][1]) + '</p>' +
        ls.map((r) => '<a class="lrow" href="#/lesson/' + encodeURIComponent(r.code) + '"><span class="code">' + esc(r.code) + '</span><span class="t">' + esc(r.title) + '</span><span class="r">' + hwPill(r) + lPill(r.status) + gradePill(r.grade) + '</span></a>').join('') +
        (sealed ? '<div class="sealed">' + sealed + ' further lesson' + (sealed === 1 ? '' : 's') + ' sealed until released.</div>' : '') + '</section>';
    }
    return html;
  }

  /* ------------------------------------------------------------------
     A lesson: Summary · Full Lesson · Revision
  ------------------------------------------------------------------ */
  /* Revision questions written as "**1. Question**" paragraphs become a numbered list.
     The wording and order are kept exactly; anything else falls back to the normal text. */
  function revisionHtml(text) {
    const blocks = String(text || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    const qs = blocks.map((b) => b.match(/^\*\*\s*(\d+)[.)]\s*([\s\S]+?)\*\*\s*([\s\S]*)$/));
    if (!blocks.length || qs.some((m) => !m)) return md(text);
    return '<ol class="rev-qs">' + qs.map((m) => { const stretch = /^\(Stretch\)\s*/i.test(m[2]); const qtext = m[2].replace(/^\(Stretch\)\s*/i, ''); return '<li value="' + m[1] + '"><span class="rev-n" aria-hidden="true">' + esc(m[1]) + '</span><div class="rev-q">' + (stretch ? '<span class="rev-stretch">Stretch</span> ' : '') + inline(qtext) + (m[3] ? '<div class="rev-more">' + md(m[3]) + '</div>' : '') + '</div></li>'; }).join('') + '</ol>';
  }
  /* Key terms: the first use of each in the text gets its definition on hover or tap */
  function dfnTerms(html, list) {
    if (!list.length) return html;
    const done = new Set(); let inA = 0;
    const L = list.slice().sort((a, b) => b[1].length - a[1].length);
    return html.split(/(<[^>]+>)/).map((part) => {
      if (part.charAt(0) === '<') { if (/^<(a|h[1-6]|dfn)[\s>]/i.test(part)) inA++; else if (/^<\/(a|h[1-6]|dfn)>/i.test(part)) inA = Math.max(0, inA - 1); return part; }
      if (inA || !part.trim()) return part;
      L.forEach((m) => {
        const t = m[1].trim(); if (done.has(t) || t.length < 3) return;
        const re = new RegExp('(^|[^\\w])(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\w])', 'i');
        if (re.test(part)) { done.add(t); part = part.replace(re, (x, pre, w) => pre + '\u0001' + list.indexOf(m) + '\u0002' + w + '\u0003'); }
      });
      return part.replace(/\u0001(\d+)\u0002([^\u0003]*)\u0003/g, (x, n, w) => '<dfn class="kt" tabindex="0" data-def="' + esc(String(list[Number(n)][2]).replace(/\*\*?|_/g, '')) + '">' + w + '</dfn>');
    }).join('');
  }
  async function pageLesson(code, view) {
    const [rows, lexs, pots] = await Promise.all([syl(), lex().catch(() => []), pot().catch(() => [])]);
    const i = rows.findIndex((r) => r.code === code);
    if (i < 0) return head('', 'Sealed', 'This lesson has not been released to you.') + '<p><a href="#/syllabus">← Back to your syllabus</a></p>';
    const r = rows[i];
    const taught = r.status !== 'not_taught';
    const open = !!(r.summary || r.terms || r.student_body || r.revision || r.homework);
    view = open ? (view || 'summary') : 'overview';
    const tabs = '<nav class="ltabs" aria-label="Lesson views">' + [['summary', 'Summary', '❧'], ['full', 'Full Lesson', '☉'], ['revision', 'Revision', '☿']].map((t) => '<a href="#/lesson/' + encodeURIComponent(code) + '/' + t[0] + '"' + (t[0] === view ? ' class="on" aria-current="page"' : '') + (open ? '' : ' aria-disabled="true" tabindex="-1"') + '><span class="tab-orn" aria-hidden="true">' + t[2] + '</span>' + t[1] + '</a>').join('') + '</nav>';
    const text = [r.summary, r.terms, r.student_body].join('\n');
    const potRefs = pots.filter((p) => { const n = String(p.name).split(' — ')[0]; return n.length > 3 && text.indexOf(n) >= 0; });
    const lexRefs = lexs.filter((x) => (x.lesson_codes || []).indexOf(code) >= 0);
    const termList = r.terms ? String(r.terms).split('\n').map((l) => l.match(/^- \*\*([^*]+)\*\*\s*—\s*(.+)$/)).filter(Boolean) : [];
    const revBtn = (where) => ro() ? '' : '<button class="btn rev-note" type="button" data-rev="' + where + '"><span aria-hidden="true">✒</span> Answer these in my notebook</button>';
    let body = '';
    if (!open) {
      body = '<section class="paper prose"><h2><span class="orn">☽</span>' + (taught ? 'Taught, and awaiting its notes' : 'Released, and awaiting its lesson') + '</h2><p>' + (taught ? 'Mistress Bellamy will release the summary, the full text and the revision questions when she is ready.' : 'Mistress Bellamy has opened this lesson to you. The summary, the full text and the revision questions open when she releases them.') + '</p>' +
        (r.objectives ? '<h3>What you will learn</h3>' + md(youify(r.objectives)) : '') + (r.preparation ? '<h3>Preparation</h3>' + md(r.preparation) : '') + '</section>';
    } else if (view === 'summary') {
      body = '<section class="paper prose"><h2><span class="orn">☉</span>Objectives</h2>' + md(youify(r.objectives)) + '</section>' +
        (r.summary ? '<section class="paper prose"><h2><span class="orn">❧</span>Summary</h2>' + dfnTerms(md(youify(r.summary)), termList) + '</section>' : '') +
        (r.terms ? '<section class="paper prose"><h2><span class="orn">♄</span>Key Concepts &amp; Definitions</h2>' + termsMd(r.terms) + '</section>' : '') +
        (r.homework ? '<section class="paper prose" id="lp-hw"><h2><span class="orn">✒</span>Homework</h2>' + md(youify(r.homework)) + '<p><a class="btn" href="#/notebook/hw/' + r.id + '">Open in my notebook</a></p></section>' : '');
    } else if (view === 'full') {
      body = '<article class="paper prose lp-text">' + (r.student_body ? dfnTerms(md(r.student_body), termList) : '<p class="muted">The full text of this lesson is not yet available.</p>') + '</article>';
    } else {
      body = '<section class="paper prose lp-rev"><div class="rev-head"><h2><span class="orn">☿</span>Revision</h2>' + (r.revision ? revBtn('top') : '') + '</div><p class="rev-intro">Answer in your own words. There is often more than one good answer, and a reasoned argument counts.</p>' + (r.revision ? revisionHtml(r.revision) : '<p class="muted">No revision questions for this lesson.</p>') +
        (r.revision && !ro() ? '<div class="rev-foot">' + revBtn('bottom') + '<p class="muted small">Opens a note in your notebook, linked to this lesson, with these questions copied in. If you have started one already, it opens that note instead.</p></div>' : '') + '</section>';
    }
    if (view === 'revision' && termList.length) body += '<section class="paper fc-wrap"><h2><span class="orn">❦</span>Flashcards</h2><p class="muted">The key terms of this lesson. Say the meaning aloud, then turn the card to check. These are the definitions from the lesson, not answers to the questions above.</p><div class="fc-deck" id="fcDeck">' + termList.map((m, k) => '<button type="button" class="fc" aria-pressed="false" data-k="' + k + '"><span class="fc-f">' + esc(m[1]) + '</span><span class="fc-b">' + inline(youify(m[2])) + '</span></button>').join('') + '</div><p class="fc-bar"><button type="button" class="btn ghost" id="fcShuffle">Shuffle</button> <button type="button" class="btn ghost" id="fcReset">Turn all face down</button></p></section>';
    /* Companion column: things worth having beside the text, never decoration. */
    const side = !open ? '' : [
      view !== 'summary' && termList.length ? '<section class="lp-card"><h2>Key terms</h2><dl class="lp-terms">' + termList.map((m) => '<div><dt><a class="lex" href="' + lexHref(m[1]) + '">' + esc(m[1]) + '</a></dt><dd>' + inline(youify(m[2])) + '</dd></div>').join('') + '</dl></section>' : '',
      lexRefs.length || potRefs.length ? '<section class="lp-card"><h2>References</h2>' + (lexRefs.length ? '<h3>In the Lexicon</h3><p class="lp-links">' + lexRefs.map((x) => '<a class="lex" href="' + lexHref(x.term) + '">' + esc(x.term) + '</a>').join('') + '</p>' : '') + (potRefs.length ? '<h3>In the Apothecary</h3><p class="lp-links">' + potRefs.map((p) => '<a href="#/apothecary/' + p.id + '">' + esc(p.name) + '</a>').join('') + '</p>' : '') + '</section>' : '',
      r.homework || (r.revision && !ro()) ? '<section class="lp-card"><h2>Your notebook</h2>' + (r.homework ? '<p><a class="btn" href="#/notebook/hw/' + r.id + '">Homework for ' + esc(r.code) + '</a></p>' : '') + (r.revision && view !== 'revision' ? '<p><a href="#/lesson/' + encodeURIComponent(code) + '/revision">Go to the revision questions →</a></p>' : '') + '</section>' : ''
    ].join('');
    const prev = rows[i - 1], next = rows[i + 1];
    const lnav = '<nav class="lnav" aria-label="Other lessons">' + (prev ? '<a href="#/lesson/' + encodeURIComponent(prev.code) + '"><small>Previous lesson</small>← ' + esc(prev.code) + ' · ' + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a class="nx" href="#/lesson/' + encodeURIComponent(next.code) + '"><small>Next lesson</small>' + esc(next.code) + ' · ' + esc(next.title) + ' →</a>' : '<span></span>') + '</nav>';
    return '<div class="lp"><p class="crumbs"><a href="#/syllabus">My Syllabus</a> › Unit ' + ROMAN[r.unit] + ' · ' + esc(UNITS[r.unit]) + '</p>' +
      '<header class="ph lp-head"><p class="kick">Unit ' + ROMAN[r.unit] + ' · Lesson ' + esc(r.code) + '</p><h1>' + esc(r.title) + '</h1><div class="row">' + lPill(r.status) + gradePill(r.grade) + (open ? '<button type="button" class="btn ghost lp-print" onclick="window.print()">Print this page</button>' : '') + '</div></header>' +
      recordBox(r) + tabs + (side ? '<div class="lp-grid"><div class="lp-main">' + body + '</div><aside class="lp-side" aria-label="Lesson companion">' + side + '</aside></div>' : '<div class="lp-main">' + body + '</div>') + lnav + '</div>';
  }
  function wireLesson(code) {
    const deck = $('#fcDeck');
    if (deck) {
      deck.addEventListener('click', (e) => { const c = e.target.closest('.fc'); if (!c) return; const on = c.classList.toggle('on'); c.setAttribute('aria-pressed', String(on)); });
      $('#fcShuffle').addEventListener('click', () => { const cs = $$('.fc', deck); for (let i = cs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cs[i], cs[j]] = [cs[j], cs[i]]; } cs.forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); deck.appendChild(c); }); });
      $('#fcReset').addEventListener('click', () => $$('.fc', deck).forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); }));
    }
    const btns = $$('.rev-note'); if (!btns.length) return;
    const go = async (b) => {
      const r = (await syl()).find((x) => x.code === code); if (!r) return;
      btns.forEach((x) => { x.disabled = true; });
      try {
        const title = 'Revision: ' + r.code + ' ' + r.title;
        const had = await q(sb.from('apprentice_notebook').select('id').eq('apprentice_id', me.id).eq('lesson_id', r.id).eq('kind', 'note').eq('title', title).order('updated_at', { ascending: false }).limit(1));
        if (had && had[0]) { location.hash = '#/notebook/' + had[0].id; return; }
        const n = await q(sb.from('apprentice_notebook').insert({ apprentice_id: me.id, kind: 'note', lesson_id: r.id, title, subject: 'Revision', body: String(r.revision || '').replace(/\*\*/g, '') + '\n\n' }).select('id').single());
        location.hash = '#/notebook/' + n.id;
      } catch (e) { toast(errMsg(e)); btns.forEach((x) => { x.disabled = false; }); }
    };
    btns.forEach((b) => b.addEventListener('click', () => go(b)));
  }

  /* ------------------------------------------------------------------
     My Notebook
  ------------------------------------------------------------------ */
  async function pageNotebook() {
    const [notes, rows] = await Promise.all([q(sb.from('apprentice_notebook').select('*').eq('apprentice_id', tid()).order('updated_at', { ascending: false })), syl()]);
    const lb = {}; rows.forEach((r) => { lb[r.id] = r; });
    const grp = store.get('nbGroup') || 'date';
    const item = (n) => { const l = lb[n.lesson_id]; const hw = n.kind === 'homework'; return '<a class="rec" data-s="' + esc(((n.title || '') + ' ' + (n.subject || '') + ' ' + (n.body || '') + ' ' + (l ? l.code + ' ' + l.title : '')).toLowerCase()) + '" href="' + (hw ? '#/notebook/hw/' + n.lesson_id : '#/notebook/' + n.id) + '"><span class="t">' + (hw ? 'Homework · ' + esc(l ? l.code + ' ' + l.title : '') : esc(n.title || 'Untitled note')) + '</span><span class="r">' + (n.subject ? '<span class="pill plum">' + esc(n.subject) + '</span>' : '') + (l && !hw ? '<span class="pill">' + esc(l.code) + '</span>' : '') + (hw || n.status !== 'draft' ? pill(N_STATUS, n.status) : '') + gradePill(n.grade) + '</span><span class="d">' + esc(fmtDate(n.updated_at)) + ' · ' + esc(String(n.body || '').replace(/[#*>\[\]]/g, '').slice(0, 140)) + '</span></a>'; };
    let groups = [];
    if (grp === 'lesson') { const m = {}; notes.forEach((n) => { const k = lb[n.lesson_id] ? lb[n.lesson_id].code + ' · ' + lb[n.lesson_id].title : 'Not linked to a lesson'; (m[k] = m[k] || []).push(n); }); groups = Object.keys(m).sort((a, b) => (a.indexOf('Not linked') === 0) - (b.indexOf('Not linked') === 0) || a.localeCompare(b, 'en', { numeric: true })).map((k) => [k, m[k]]); }
    else if (grp === 'subject') { const m = {}; notes.forEach((n) => { const k = n.kind === 'homework' ? 'Homework' : (n.subject || 'No subject'); (m[k] = m[k] || []).push(n); }); groups = Object.keys(m).sort().map((k) => [k, m[k]]); }
    else groups = [['', notes]];
    return head('Private to you and Mistress Bellamy', 'My Notebook', 'Observations, questions and drafts. Write [[a term]] to link it to the Lexicon.',
      '<div class="row">' + (ro() ? '' : '<a class="btn" href="#/notebook/new">New note</a>') + '</div>') +
      '<div class="toolbar"><input type="search" id="nbQ" placeholder="Search your notebook" aria-label="Search your notebook"><select id="nbG" aria-label="Organise by"><option value="date"' + (grp === 'date' ? ' selected' : '') + '>Most recent first</option><option value="lesson"' + (grp === 'lesson' ? ' selected' : '') + '>By lesson</option><option value="subject"' + (grp === 'subject' ? ' selected' : '') + '>By subject</option></select></div>' +
      (notes.length ? groups.map((g) => '<section class="paper tight nb-g">' + (g[0] ? '<h2 style="font-size:1.2rem">' + esc(g[0]) + '</h2>' : '') + g[1].map(item).join('') + '</section>').join('') : '<div class="paper"><p class="empty">Your notebook is empty. Begin with what you observed today.</p></div>');
  }
  function wireNotebook() {
    const qi = $('#nbQ'); if (qi) qi.addEventListener('input', () => { const v = qi.value.trim().toLowerCase(); $$('.rec[data-s]').forEach((r) => { r.hidden = !!v && r.dataset.s.indexOf(v) < 0; }); $$('.nb-g').forEach((g) => { g.hidden = !$$('.rec[data-s]', g).some((r) => !r.hidden); }); });
    const g = $('#nbG'); if (g) g.addEventListener('change', () => { store.set('nbGroup', g.value); route(); });
  }
  async function pageNote(id) {
    const rows = await syl();
    let n = { title: '', subject: '', body: '', lesson_id: null, kind: 'note', status: 'draft' };
    if (id !== 'new') { n = await q(sb.from('apprentice_notebook').select('*').eq('id', id).eq('apprentice_id', tid()).maybeSingle()); if (!n) return head('', 'Not found', 'That note could not be found.') + '<p><a href="#/notebook">← My Notebook</a></p>'; }
    const pre = new URLSearchParams((location.hash.split('?')[1] || '')).get('lesson');
    const lid = n.lesson_id || pre || '';
    const dis = ro() ? ' disabled' : '';
    return '<p class="crumbs"><a href="#/notebook">My Notebook</a> › ' + (id === 'new' ? 'New note' : 'Note') + '</p>' + head('', id === 'new' ? 'A new note' : esc(n.title || 'Untitled note'), '') + roNote() +
      '<form class="paper" id="noteForm"><div class="grid2"><label class="f"><span>Title</span><input type="text" name="title" value="' + esc(n.title) + '" maxlength="200"' + dis + '></label>' +
      '<label class="f"><span>Subject</span><input type="text" name="subject" value="' + esc(n.subject || '') + '" maxlength="80" placeholder="e.g. Ingredients, Questions, Observations"' + dis + '></label></div>' +
      '<label class="f"><span>Lesson</span><select name="lesson_id"' + dis + '><option value="">— Not linked to a lesson —</option>' + rows.map((r) => '<option value="' + r.id + '"' + (r.id === lid ? ' selected' : '') + '>' + esc(r.code + ' · ' + r.title) + '</option>').join('') + '</select></label>' +
      (id === 'new' && !ro() ? '<label class="f"><span>Start from</span><select id="noteTpl"><option value="">A blank page</option>' + NOTE_TPL.map((t, k) => '<option value="' + k + '">' + esc(t[0]) + '</option>').join('') + '</select></label>' : '') +
      '<label class="f"><span>Note</span><textarea name="body" rows="16"' + dis + '>' + esc(n.body || '') + '</textarea><small>Keep what you saw apart from what you think it means. [[Term]] links to the Lexicon; **bold** and *italic* work.</small></label>' +
      (n.body ? '<details><summary class="small">Preview</summary><div class="prose" style="margin-top:.8rem">' + md(n.body) + '</div></details>' : '') +
      '<p class="form-msg" id="noteMsg" role="alert"></p><div class="form-actions">' + (id !== 'new' && !ro() ? '<button type="button" class="btn ghost" id="noteDel">Delete</button>' : '') + '<a class="btn ghost" href="#/notebook">Back</a>' + (ro() ? '' : '<button class="btn" type="submit">Save</button>') + '</div></form>';
  }
  const NOTE_TPL = [
    ['Three columns: saw, infer, suspect', '**What I saw**\n- \n\n**What I infer from it**\n- \n\n**What I suspect, but cannot yet show**\n- \n'],
    ['A brewing observation', '**Potion and date**\n\n**What I did, step by step**\n1. \n\n**What I saw** (colour, smell, sound, timing)\n- \n\n**What I think it means**\n\n**What I would do differently**\n'],
    ['A question for the Mistress', '**My question**\n\n**What I already know about it**\n\n**What I have tried or read**\n\n**Why it matters to me**\n'],
    ['After a lesson', '**The lesson in one sentence**\n\n**Three things I learned**\n1. \n2. \n3. \n\n**One thing I am unsure of**\n\n**Terms to look up**\n- [[ ]]\n']
  ];
  function wireNote(id) {
    const f = $('#noteForm'); if (!f || ro()) return;
    const tp = $('#noteTpl'); if (tp) tp.addEventListener('change', () => { const t = NOTE_TPL[Number(tp.value)]; if (!t || !tp.value) return; if (f.body.value.trim() && !confirm('Replace what you have written with this template?')) { tp.value = ''; return; } f.body.value = t[1]; if (!f.title.value.trim()) f.title.value = t[0] === 'Three columns: saw, infer, suspect' ? 'Observation' : t[0].replace(/^An? /, '').replace(/^./, (c) => c.toUpperCase()); f.body.focus(); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const fd = new FormData(f);
      const row = { title: String(fd.get('title') || '').trim(), subject: String(fd.get('subject') || '').trim(), body: String(fd.get('body') || ''), lesson_id: fd.get('lesson_id') || null };
      try {
        if (id === 'new') { const n = await q(sb.from('apprentice_notebook').insert(Object.assign({ apprentice_id: me.id, kind: 'note' }, row)).select('id').single()); toast('Saved.'); location.hash = '#/notebook/' + n.id; }
        else { await q(sb.from('apprentice_notebook').update(row).eq('id', id)); toast('Saved.'); route(); }
      } catch (er) { $('#noteMsg').textContent = errMsg(er); }
    });
    const d = $('#noteDel');
    if (d) d.addEventListener('click', async () => {
      if (d.dataset.sure !== '1') { d.dataset.sure = '1'; d.textContent = 'Really delete?'; return; }
      try { await q(sb.from('apprentice_notebook').delete().eq('id', id)); toast('Deleted.'); location.hash = '#/notebook'; } catch (er) { $('#noteMsg').textContent = errMsg(er); }
    });
  }
  async function pageHomework(lessonId) {
    const rows = await syl();
    const r = rows.find((x) => x.id === lessonId);
    if (!r || !r.homework) return head('', 'No homework here', 'This homework is not open to you yet.') + '<p><a href="#/notebook">← My Notebook</a></p>';
    const n = await q(sb.from('apprentice_notebook').select('*').eq('apprentice_id', tid()).eq('kind', 'homework').eq('lesson_id', lessonId).maybeSingle());
    const st = n ? n.status : 'draft';
    const editable = !ro() && (st === 'draft' || st === 'revision_required');
    return '<p class="crumbs"><a href="#/notebook">My Notebook</a> › Homework</p>' + head('Homework · ' + esc(r.code), esc(r.title), '', '<div class="row">' + pill(N_STATUS, st) + (n ? gradePill(n.grade) : '') + '</div>') + roNote() +
      '<section class="paper prose"><h2><span class="orn">✒</span>The task</h2>' + md(youify(r.homework)) + '</section>' +
      (n && n.reply ? '<div class="paper callout fb"><h3>Mistress Bellamy’s reply ' + gradePill(n.grade) + '</h3>' + md(n.reply) + '</div>' : '') +
      '<form class="paper" id="hwForm"><label class="f"><span>Your work</span>' + (editable ? '<textarea name="body" rows="16">' + esc(n ? n.body : '') + '</textarea>' : '<div class="readonly-field prose' + (n && n.body ? '' : ' empty-f') + '">' + (n && n.body ? md(n.body) : 'Nothing written.') + '</div>') + '</label>' +
      '<p class="form-msg" id="hwMsg" role="alert"></p><div class="form-actions"><a class="btn ghost" href="#/lesson/' + encodeURIComponent(r.code) + '">Back to the lesson</a>' + (editable ? '<button class="btn ghost" type="submit" data-a="draft"' + (st === 'revision_required' ? ' hidden' : '') + '>Save draft</button><button class="btn" type="submit" data-a="hand">' + (st === 'revision_required' ? 'Hand in again' : 'Hand in') + '</button>' : '') + '</div></form>';
  }
  function wireHomework(lessonId) {
    const f = $('#hwForm'); if (!f || ro()) return;
    /* A safety copy in this browser: if saving fails or the page is closed, the writing is not lost. */
    const SAFE = 'hw-safe-' + me.id + '-' + lessonId;
    const ta = f.elements.body || { value: '', addEventListener() {} };
    let safe = null; try { safe = JSON.parse(localStorage.getItem(SAFE) || 'null'); } catch (e) { safe = null; }
    if (f.elements.body && safe && safe.body && safe.body.trim() && safe.body !== ta.value) {
      const msg = document.createElement('div'); msg.className = 'hw-safe';
      msg.innerHTML = '<p><b>Unsaved writing found.</b> This browser kept a copy of homework you wrote on ' + esc(fmtDate(safe.at)) + ' that was never saved. <button type="button" class="btn small" id="hwRestore">Put it back</button> <button type="button" class="linkish" id="hwDiscard">Discard it</button></p>';
      f.insertBefore(msg, f.firstChild);
      $('#hwRestore').addEventListener('click', () => { ta.value = safe.body; msg.remove(); ta.focus(); });
      $('#hwDiscard').addEventListener('click', () => { try { localStorage.removeItem(SAFE); } catch (e) { /* ignore */ } msg.remove(); });
    }
    let tmr = null;
    ta.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { try { localStorage.setItem(SAFE, JSON.stringify({ body: ta.value, at: new Date().toISOString() })); } catch (e) { /* ignore */ } }, 600); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const act = (e.submitter && e.submitter.dataset.a) || 'draft';
      const body = String(new FormData(f).get('body') || '');
      if (act === 'hand' && !body.trim()) { $('#hwMsg').textContent = 'Write something before handing it in.'; return; }
      const status = act === 'hand' ? 'handed_in' : 'draft';
      try {
        const n = await q(sb.from('apprentice_notebook').select('id,status').eq('apprentice_id', me.id).eq('kind', 'homework').eq('lesson_id', lessonId).maybeSingle());
        if (n) await q(sb.from('apprentice_notebook').update({ body, status: n.status === 'revision_required' && act !== 'hand' ? n.status : status }).eq('id', n.id));
        else await q(sb.from('apprentice_notebook').insert({ apprentice_id: me.id, kind: 'homework', lesson_id: lessonId, title: 'Homework', body, status }));
        try { localStorage.removeItem(SAFE); } catch (e) { /* ignore */ }
        toast(act === 'hand' ? 'Handed in to Mistress Bellamy.' : 'Draft saved.'); route();
      } catch (er) { try { localStorage.setItem(SAFE, JSON.stringify({ body, at: new Date().toISOString() })); } catch (e) { /* ignore */ } $('#hwMsg').textContent = 'It could not be saved just now (' + errMsg(er) + '). Your writing is still here and a copy is kept in this browser, so nothing is lost. Try again in a moment.'; }
    });
  }

  /* ------------------------------------------------------------------
     The Alchemical Lexicon
  ------------------------------------------------------------------ */
  async function pageLexicon(focus) {
    const [L, rows, pots] = await Promise.all([lex(), syl(), pot().catch(() => [])]);
    const byTerm = {}; L.forEach((x) => { byTerm[x.term.toLowerCase()] = x; });
    const taughtCodes = new Set(rows.filter((r) => r.status !== 'not_taught').map((r) => r.code));
    const potBy = {}; pots.forEach((p) => { potBy[String(p.name).split(' — ')[0].toLowerCase()] = p; });
    const cats = Array.from(new Set(L.map((x) => x.category))).sort();
    const letters = Array.from(new Set(L.map((x) => x.term[0].toUpperCase())));
    const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const entry = (x) => '<article class="lex-item" id="lx-' + x.id + '" data-c="' + esc(x.category) + '" data-d="' + esc(x.designation) + '" data-l="' + esc(x.term[0].toUpperCase()) + '" data-s="' + esc((x.term + ' ' + x.definition).toLowerCase()) + '" data-t="' + esc(x.term.toLowerCase()) + '">' +
      '<h3>' + esc(x.term) + ' <span class="tag ' + x.designation.toLowerCase() + '">' + esc(x.designation) + '</span></h3><p>' + inline(youify(x.definition)) + '</p>' +
      (x.illustration_url ? '<p><img src="' + esc(x.illustration_url) + '" alt="' + esc(x.term) + '" style="max-width:100%;border-radius:4px"></p>' : '') +
      '<p class="x"><span class="pill">' + esc(x.category) + '</span>' +
      ((x.related_terms || []).filter((t) => byTerm[t.toLowerCase()]).length ? ' · See also: ' + x.related_terms.filter((t) => byTerm[t.toLowerCase()]).map((t) => '<a class="lex" href="' + lexHref(t) + '">' + esc(t) + '</a>').join(', ') : '') +
      ((x.lesson_codes || []).filter((c) => taughtCodes.has(c)).length ? ' · Lessons: ' + x.lesson_codes.filter((c) => taughtCodes.has(c)).map((c) => '<a href="#/lesson/' + encodeURIComponent(c) + '">' + esc(c) + '</a>').join(', ') : '') +
      ((x.ingredients || []).length ? ' · Ingredients: ' + x.ingredients.map(esc).join(', ') : '') +
      ((x.potions || []).filter((p) => potBy[p.toLowerCase()]).length ? ' · Potions: ' + x.potions.filter((p) => potBy[p.toLowerCase()]).map((p) => '<a href="#/apothecary/' + potBy[p.toLowerCase()].id + '">' + esc(p) + '</a>').join(', ') : '') + '</p></article>';
    return head('Reference', 'The Alchemical Lexicon', 'Your lexicon grows with every lesson taught. ' + L.length + ' entr' + (L.length === 1 ? 'y' : 'ies') + ' open to you.') +
      '<div class="toolbar"><input type="search" id="lxQ" placeholder="Search terms and definitions" aria-label="Search the Lexicon"><select id="lxC" aria-label="Category"><option value="">All categories</option>' + cats.map((c) => '<option>' + esc(c) + '</option>').join('') + '</select></div>' +
      '<div class="chips" role="group" aria-label="Designation">' + ['All', 'Canon', 'Theory', 'Original'].map((d, i) => '<button type="button" data-d="' + d + '" class="' + (i ? '' : 'on') + '">' + d + '</button>').join('') + '</div>' +
      '<p class="muted small"><span class="tag canon">Canon</span> established in the wider record &nbsp; <span class="tag theory">Theory</span> a reasoned extension &nbsp; <span class="tag original">Original</span> Mistress Bellamy’s own</p>' +
      '<nav class="letters-ix" aria-label="Jump to letter">' + ABC.map((c) => letters.indexOf(c) >= 0 ? '<a href="#" data-j="' + c + '">' + c + '</a>' : '<span>' + c + '</span>').join('') + '</nav>' +
      '<section class="paper">' + (L.length ? '<div class="lex-list">' + L.map(entry).join('') + '</div><p class="empty" id="lxNone" hidden>No entries match.</p>' : '<p class="empty">Your Lexicon opens as lessons are taught.</p>') + '</section>' +
      (focus ? '<span hidden id="lxFocus" data-t="' + esc(focus.toLowerCase()) + '"></span>' : '');
  }
  function wireLexicon() {
    let dSel = 'All';
    const apply = () => {
      const v = ($('#lxQ').value || '').trim().toLowerCase(), c = $('#lxC').value; let any = false;
      $$('.lex-item').forEach((e) => { const ok = (!v || e.dataset.s.indexOf(v) >= 0) && (!c || e.dataset.c === c) && (dSel === 'All' || e.dataset.d === dSel); e.hidden = !ok; any = any || ok; });
      const n = $('#lxNone'); if (n) n.hidden = any;
    };
    const qi = $('#lxQ'); if (!qi) return;
    qi.addEventListener('input', apply); $('#lxC').addEventListener('change', apply);
    $$('.chips button').forEach((b) => b.addEventListener('click', () => { $$('.chips button').forEach((x) => x.classList.toggle('on', x === b)); dSel = b.dataset.d; apply(); }));
    $$('.letters-ix a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const t = $$('.lex-item').find((x) => !x.hidden && x.dataset.l === a.dataset.j); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    const f = $('#lxFocus');
    if (f) {
      const t = $$('.lex-item').find((x) => x.dataset.t === f.dataset.t);
      if (t) { t.classList.add('hl'); setTimeout(() => t.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }
      else toast('That term is not yet in your Lexicon.');
    }
  }

  /* ------------------------------------------------------------------
     The Apothecary (potion references)
  ------------------------------------------------------------------ */
  /* The apprentice's Apothecary: the same records and cards as Mistress Bellamy's, showing only what is open to them. */
  const apState = {};
  async function pageApothecary() {
    const P = await pot();
    apCache = P;
    return head('Reference', 'The Apothecary', 'The formulations on Mistress Bellamy’s shelves that are open to you. Each label says how sure we are: what canon records, and whether it existed in 1890.') +
      (P.length ? '<div id="apKit"></div>' : '<div class="paper"><p class="empty">No formulations are open to you yet.</p></div>');
  }
  let apCache = [];
  function wireApothecary() {
    const root = $('#apKit'); if (!root || !window.PotionKit) return;
    const K = window.PotionKit;
    K.mount({ root, items: apCache, groups: K.STD_GROUPS(), state: apState, noun: ['formulation', 'formulations'], placeholder: 'Search the shelves: name, effect or ingredient',
      render: (list) => '<div class="pk-grid">' + list.map((p) => K.card(p, { href: '#/apothecary/' + p.id, meta: p.restricted ? '<span class="pk-ic priv" title="A restricted entry opened to you">✦ Opened to you</span>' : '' })).join('') + '</div>' });
  }
  async function pagePotion(id) {
    const [P, rows, lexs] = await Promise.all([pot(), syl(), lex().catch(() => [])]);
    const K = window.PotionKit;
    const p = P.find((x) => String(x.id) === String(id));
    if (!p) return head('', 'Not on your shelves', 'This formulation is not open to you.') + '<p><a href="#/apothecary">← The Apothecary</a></p>';
    /* Related references: only entries already open to this apprentice (the server sends nothing else). */
    const base = String(p.name).split(' — ')[0].toLowerCase();
    const byCode = {}; rows.forEach((r) => { byCode[r.code] = r; });
    const related = {
      kin: K.kinOf(p, P, 8),
      effect: (p.relations || []).filter((r) => r.kind === 'effect'),
      principle: (p.relations || []).filter((r) => r.kind === 'principle'),
      lessons: (p.related_lessons || []).filter((c) => byCode[c]).map((c) => ({ label: c + ' · ' + byCode[c].title, href: '#/lesson/' + encodeURIComponent(c) })),
      terms: lexs.filter((x) => (x.potions || []).some((n) => { const l = n.toLowerCase(); return l === base || l === p.name.toLowerCase(); })).map((x) => ({ label: x.term, href: lexHref(x.term) }))
    };
    return '<p class="crumbs"><a href="#/apothecary">The Apothecary</a> › ' + esc(K.primary(p)) + (p.restricted ? ' · Opened to you' : '') + '</p>' +
      K.reference(p, { owner: false, md: (t) => md(t || ''), href: (pid) => '#/apothecary/' + pid, related });
  }
  function wirePotion() { const r = $('.pk-ref'); if (r && window.PotionKit) window.PotionKit.wireReference(r); }

  /* ------------------------------------------------------------------
     Research Journal
  ------------------------------------------------------------------ */
  const R_FIELDS = [['question', 'Research question', 3], ['hypothesis', 'Hypothesis', 3], ['materials', 'Ingredients and equipment', 4], ['method', 'Method', 6], ['observations', 'Observations', 6], ['results', 'Results', 4], ['analysis', 'Analysis', 5], ['conclusion', 'Conclusion', 3], ['further_questions', 'Further questions', 3]];
  async function pageResearchList() {
    const R = await q(sb.from('research_entries').select('id,title,status,outcome,grade,approved,updated_at,question').eq('apprentice_id', tid()).order('updated_at', { ascending: false }));
    return head('Laboratory', 'Research Journal', 'A question, a hypothesis, a fair test and an honest account of what happened.', ro() ? '' : '<div class="row"><a class="btn" href="#/research/new">Begin an investigation</a></div>') +
      '<section class="paper">' + (R.length ? R.map((r) => '<a class="rec" href="#/research/' + r.id + '"><span class="t">' + esc(r.title || 'Untitled investigation') + '</span><span class="r">' + pill(R_STATUS, r.status) + (r.status === 'reviewed' ? pill(OUTCOME_R, r.outcome) : '') + gradePill(r.grade) + (r.approved ? '<span class="pill gold">Approved</span>' : '') + '</span><span class="d">' + esc(fmtDate(r.updated_at)) + (r.question ? ' · ' + esc(r.question.slice(0, 140)) : '') + '</span></a>').join('') : '<p class="empty">No investigations yet.</p>') + '</section>';
  }
  async function pageResearch(id) {
    const rows = await syl();
    let r = { title: '', status: 'draft', outcome: 'pending', lesson_id: null };
    if (id !== 'new') { r = await q(sb.from('research_entries').select('*').eq('id', id).eq('apprentice_id', tid()).maybeSingle()); if (!r) return head('', 'Not found', '') + '<p><a href="#/research">← Research Journal</a></p>'; }
    const editable = !ro() && (r.status === 'draft' || r.status === 'revision_required');
    const fld = (k, lab, rows_) => '<label class="f"><span>' + lab + '</span>' + (editable ? '<textarea name="' + k + '" rows="' + rows_ + '">' + esc(r[k] || '') + '</textarea>' : '<div class="readonly-field prose' + (r[k] ? '' : ' empty-f') + '">' + (r[k] ? md(r[k]) : 'Not recorded.') + '</div>') + '</label>';
    return '<p class="crumbs"><a href="#/research">Research Journal</a> › ' + (id === 'new' ? 'New investigation' : 'Investigation') + '</p>' +
      head('', id === 'new' ? 'A new investigation' : esc(r.title || 'Untitled investigation'), '', id === 'new' ? '' : '<div class="row">' + pill(R_STATUS, r.status) + pill(OUTCOME_R, r.status === 'reviewed' ? r.outcome : 'pending') + gradePill(r.grade) + (r.approved ? '<span class="pill gold">Approved by Mistress Bellamy</span>' : '') + '</div>') + roNote() +
      (r.annotation ? '<div class="paper callout fb"><h3>Mistress Bellamy’s annotation</h3>' + md(r.annotation) + '</div>' : '') +
      '<form class="paper" id="resForm"><div class="grid2"><label class="f"><span>Title</span>' + (editable ? '<input type="text" name="title" value="' + esc(r.title || '') + '" maxlength="200" required>' : '<div class="readonly-field">' + esc(r.title || '') + '</div>') + '</label>' +
      '<label class="f"><span>Related lesson</span><select name="lesson_id"' + (editable ? '' : ' disabled') + '><option value="">— None —</option>' + rows.map((l) => '<option value="' + l.id + '"' + (l.id === r.lesson_id ? ' selected' : '') + '>' + esc(l.code + ' · ' + l.title) + '</option>').join('') + '</select></label></div>' +
      R_FIELDS.map((f) => fld(f[0], f[1], f[2])).join('') +
      '<p class="muted small">The outcome of an investigation is judged by Mistress Bellamy once she has reviewed it. Record what happened, not what you hoped would happen.</p>' +
      '<p class="form-msg" id="resMsg" role="alert"></p><div class="form-actions">' + (id !== 'new' && r.status === 'draft' && !ro() ? '<button type="button" class="btn ghost" id="resDel">Delete draft</button>' : '') + '<a class="btn ghost" href="#/research">Back</a>' +
      (editable ? (r.status === 'draft' ? '<button class="btn ghost" type="submit" data-a="draft">Save draft</button>' : '<button class="btn ghost" type="submit" data-a="draft">Save changes</button>') + '<button class="btn" type="submit" data-a="submit">Submit for review</button>' : '') + '</div></form>';
  }
  function wireResearch(id) {
    const f = $('#resForm'); if (!f || ro()) return;
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const act = (e.submitter && e.submitter.dataset.a) || 'draft';
      const fd = new FormData(f); const row = { title: String(fd.get('title') || '').trim(), lesson_id: fd.get('lesson_id') || null };
      R_FIELDS.forEach((x) => { row[x[0]] = String(fd.get(x[0]) || ''); });
      if (act === 'submit' && (!row.question.trim() || !row.hypothesis.trim())) { $('#resMsg').textContent = 'An investigation needs at least a question and a hypothesis before it is submitted.'; return; }
      if (act === 'submit') row.status = 'submitted';
      try {
        if (id === 'new') { const n = await q(sb.from('research_entries').insert(Object.assign({ apprentice_id: me.id, status: act === 'submit' ? 'submitted' : 'draft' }, row)).select('id').single()); toast(act === 'submit' ? 'Submitted for review.' : 'Draft saved.'); location.hash = '#/research/' + n.id; }
        else { await q(sb.from('research_entries').update(row).eq('id', id)); toast(act === 'submit' ? 'Submitted for review.' : 'Saved.'); route(); }
      } catch (er) { $('#resMsg').textContent = errMsg(er); }
    });
    const d = $('#resDel');
    if (d) d.addEventListener('click', async () => { if (d.dataset.sure !== '1') { d.dataset.sure = '1'; d.textContent = 'Really delete?'; return; } try { await q(sb.from('research_entries').delete().eq('id', id)); location.hash = '#/research'; } catch (er) { $('#resMsg').textContent = errMsg(er); } });
  }

  /* ------------------------------------------------------------------
     Brewing Ledger
  ------------------------------------------------------------------ */
  const B_FIELDS = [['ingredients', 'What ingredients you used', 4], ['preparation', 'How you prepared them', 3], ['stirring', 'Stirring (optional)', 2], ['heat', 'Heat (optional)', 2], ['reactions', 'What happened during the brewing', 5], ['appearance', 'What you observed: colour, consistency, scent', 3], ['mistakes', 'What went wrong, or right', 3], ['explanation', 'Your explanation of the outcome', 4], ['differently', 'What you would do differently', 3]];
  async function pageLedgerList() {
    const B = await q(sb.from('brew_ledger').select('id,potion,brewed_on,outcome,status,updated_at').eq('apprentice_id', tid()).order('brewed_on', { ascending: false }));
    return head('Laboratory', 'Brewing Ledger', 'A written record of your brewing in roleplay, the good and the spoiled alike. A failure honestly recorded teaches more than a success half-remembered.', ro() ? '' : '<div class="row"><a class="btn" href="#/ledger/new">Record a brew</a></div>') +
      '<section class="paper">' + (B.length ? B.map((b) => '<a class="rec" href="#/ledger/' + b.id + '"><span class="t">' + esc(b.potion || 'Unnamed brew') + '</span><span class="r">' + pill(OUTCOME_B, b.outcome) + pill(B_STATUS, b.status) + '</span><span class="d">' + esc(fmtDate(b.brewed_on)) + '</span></a>').join('') : '<p class="empty">No brews recorded yet.</p>') + '</section>';
  }
  async function pageLedger(id) {
    const P = await pot().catch(() => []);
    let b = { potion: '', brewed_on: new Date().toISOString().slice(0, 10), outcome: 'unknown', status: 'draft', spell_id: null };
    if (id !== 'new') { b = await q(sb.from('brew_ledger').select('*').eq('id', id).eq('apprentice_id', tid()).maybeSingle()); if (!b) return head('', 'Not found', '') + '<p><a href="#/ledger">← Brewing Ledger</a></p>'; }
    const editable = !ro() && b.status === 'draft';
    const dis = editable ? '' : ' disabled';
    const fld = (k, lab, n) => '<label class="f"><span>' + lab + '</span>' + (editable ? '<textarea name="' + k + '" rows="' + n + '">' + esc(b[k] || '') + '</textarea>' : '<div class="readonly-field prose' + (b[k] ? '' : ' empty-f') + '">' + (b[k] ? md(b[k]) : 'Not recorded.') + '</div>') + '</label>';
    return '<p class="crumbs"><a href="#/ledger">Brewing Ledger</a> › ' + (id === 'new' ? 'New entry' : 'Entry') + '</p>' +
      head('', id === 'new' ? 'Record a brew' : esc(b.potion || 'Unnamed brew'), id === 'new' ? '' : esc(fmtDate(b.brewed_on)), id === 'new' ? '' : '<div class="row">' + pill(OUTCOME_B, b.outcome) + pill(B_STATUS, b.status) + '</div>') + roNote() +
      (b.feedback ? '<div class="paper callout fb"><h3>Mistress Bellamy’s feedback</h3>' + md(b.feedback) + '</div>' : '') +
      '<form class="paper" id="brewForm"><div class="grid3"><label class="f"><span>What you attempted to brew</span><select name="spell_id"' + dis + '><option value="">— Other / not listed —</option>' + P.map((p) => '<option value="' + p.id + '"' + (String(p.id) === String(b.spell_id) ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></label>' +
      '<label class="f"><span>Name as brewed</span><input type="text" name="potion" value="' + esc(b.potion || '') + '" maxlength="160"' + dis + '></label>' +
      '<label class="f"><span>Date</span><input type="date" name="brewed_on" value="' + esc(b.brewed_on || '') + '"' + dis + '></label></div>' +
      B_FIELDS.map((f) => fld(f[0], f[1], f[2])).join('') +
      '<label class="f"><span>Outcome</span><select name="outcome"' + dis + '>' + Object.keys(OUTCOME_B).map((k) => '<option value="' + k + '"' + (k === b.outcome ? ' selected' : '') + '>' + OUTCOME_B[k][0] + '</option>').join('') + '</select><small>Record a failure as a failure. It is the most useful entry in any ledger.</small></label>' +
      '<p class="form-msg" id="brewMsg" role="alert"></p><div class="form-actions">' + (id !== 'new' && editable ? '<button type="button" class="btn ghost" id="brewDel">Delete draft</button>' : '') + '<a class="btn ghost" href="#/ledger">Back</a>' +
      (editable ? '<button class="btn ghost" type="submit" data-a="draft">Save draft</button><button class="btn" type="submit" data-a="submit">Submit to the Mistress</button>' : '') + '</div></form>';
  }
  function wireLedger(id) {
    const f = $('#brewForm'); if (!f || ro()) return;
    const sel = $('select[name=spell_id]', f), nm = $('input[name=potion]', f);
    if (sel) sel.addEventListener('change', () => { const o = sel.options[sel.selectedIndex]; if (sel.value && !nm.value.trim()) nm.value = o.textContent; });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const act = (e.submitter && e.submitter.dataset.a) || 'draft';
      const fd = new FormData(f);
      const row = { spell_id: fd.get('spell_id') ? Number(fd.get('spell_id')) : null, potion: String(fd.get('potion') || '').trim(), brewed_on: fd.get('brewed_on') || null, outcome: fd.get('outcome') || 'unknown', status: act === 'submit' ? 'submitted' : 'draft' };
      B_FIELDS.forEach((x) => { row[x[0]] = String(fd.get(x[0]) || ''); });
      if (!row.potion && sel.value) row.potion = sel.options[sel.selectedIndex].textContent;
      if (!row.potion) { $('#brewMsg').textContent = 'Give the brew a name.'; return; }
      try {
        if (id === 'new') { const n = await q(sb.from('brew_ledger').insert(Object.assign({ apprentice_id: me.id }, row)).select('id').single()); toast(act === 'submit' ? 'Submitted.' : 'Saved.'); location.hash = '#/ledger/' + n.id; }
        else { await q(sb.from('brew_ledger').update(row).eq('id', id)); toast(act === 'submit' ? 'Submitted.' : 'Saved.'); route(); }
      } catch (er) { $('#brewMsg').textContent = errMsg(er); }
    });
    const d = $('#brewDel');
    if (d) d.addEventListener('click', async () => { if (d.dataset.sure !== '1') { d.dataset.sure = '1'; d.textContent = 'Really delete?'; return; } try { await q(sb.from('brew_ledger').delete().eq('id', id)); location.hash = '#/ledger'; } catch (er) { $('#brewMsg').textContent = errMsg(er); } });
  }

  /* ------------------------------------------------------------------
     Assignments
  ------------------------------------------------------------------ */
  async function pageAssignments() {
    const [W, rows, hw] = await Promise.all([
      q(sb.from('assignment_work').select('*, assignments(title,due_on,brief)').eq('apprentice_id', tid()).order('created_at', { ascending: false })),
      syl(), q(sb.from('apprentice_notebook').select('lesson_id,status,grade').eq('apprentice_id', tid()).eq('kind', 'homework'))
    ]);
    const hwBy = {}; hw.forEach((n) => { hwBy[n.lesson_id] = n; });
    const lessonHw = rows.filter((r) => r.status !== 'not_taught' && r.homework && r.homework.trim());
    return head('Coursework', 'Assignments', 'Set by Mistress Bellamy. Draft, submit, and revise where she asks.') +
      '<section class="paper"><h2><span class="orn">☿</span>Set assignments</h2>' + (W.length ? W.map((w) => '<a class="rec" href="#/assignments/' + w.id + '"><span class="t">' + esc((w.assignments && w.assignments.title) || 'Assignment') + '</span><span class="r">' + pill(W_STATUS, w.status) + gradePill(w.grade) + '</span><span class="d">' + (w.assignments && w.assignments.due_on ? 'Due ' + esc(fmtDate(w.assignments.due_on)) : 'No due date') + (w.revisions ? ' · revised ' + w.revisions + '×' : '') + '</span></a>').join('') : '<p class="empty">No assignments have been set.</p>') + '</section>' +
      '<section class="paper"><h2><span class="orn">✒</span>Lesson homework</h2>' + (lessonHw.length ? lessonHw.map((r) => { const n = hwBy[r.id]; return '<a class="rec" href="#/notebook/hw/' + r.id + '"><span class="t">' + esc(r.code + ' · ' + r.title) + '</span><span class="r">' + (n ? pill(N_STATUS, n.status) : '<span class="pill">Not Started</span>') + gradePill(n && n.grade) + '</span></a>'; }).join('') : '<p class="empty">No homework yet.</p>') + '</section>';
  }
  async function pageAssignment(id) {
    const w = await q(sb.from('assignment_work').select('*, assignments(*)').eq('id', id).eq('apprentice_id', tid()).maybeSingle());
    if (!w) return head('', 'Not found', '') + '<p><a href="#/assignments">← Assignments</a></p>';
    const a = w.assignments || {};
    const editable = !ro() && ['not_started', 'in_progress', 'revision_required'].indexOf(w.status) >= 0;
    return '<p class="crumbs"><a href="#/assignments">Assignments</a> › Assignment</p>' + head(a.due_on ? 'Due ' + esc(fmtDate(a.due_on)) : 'Assignment', esc(a.title || 'Assignment'), '', '<div class="row">' + pill(W_STATUS, w.status) + gradePill(w.grade) + (w.revisions ? '<span class="pill">Revised ' + w.revisions + '×</span>' : '') + '</div>') + roNote() +
      '<section class="paper prose"><h2><span class="orn">☿</span>The brief</h2>' + md(a.brief || '') + '</section>' +
      (w.feedback ? '<div class="paper callout fb"><h3>' + (w.status === 'revision_required' ? 'Corrections from Mistress Bellamy' : 'Mistress Bellamy’s feedback') + ' ' + gradePill(w.grade) + '</h3>' + md(w.feedback) + '</div>' : '') +
      '<form class="paper" id="workForm"><label class="f"><span>Your answer</span>' + (editable ? '<textarea name="answer" rows="18">' + esc(w.answer || '') + '</textarea>' : '<div class="readonly-field prose' + (w.answer ? '' : ' empty-f') + '">' + (w.answer ? md(w.answer) : 'Nothing written.') + '</div>') + '</label>' +
      '<p class="form-msg" id="workMsg" role="alert"></p><div class="form-actions"><a class="btn ghost" href="#/assignments">Back</a>' + (editable ? '<button class="btn ghost" type="submit" data-a="save">Save draft</button><button class="btn" type="submit" data-a="submit">' + (w.status === 'revision_required' ? 'Resubmit' : 'Submit') + '</button>' : '') + '</div></form>';
  }
  function wireAssignment(id) {
    const f = $('#workForm'); if (!f || ro()) return;
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const act = (e.submitter && e.submitter.dataset.a) || 'save';
      const answer = String(new FormData(f).get('answer') || '');
      if (act === 'submit' && !answer.trim()) { $('#workMsg').textContent = 'Write your answer before submitting.'; return; }
      try { await q(sb.from('assignment_work').update({ answer, status: act === 'submit' ? 'submitted' : 'in_progress' }).eq('id', id)); toast(act === 'submit' ? 'Submitted to Mistress Bellamy.' : 'Draft saved.'); route(); }
      catch (er) { $('#workMsg').textContent = errMsg(er); }
    });
  }

  /* ------------------------------------------------------------------
     My Progress
  ------------------------------------------------------------------ */
  async function pageProgress() {
    const [rows, d, comps, seals, hist] = await Promise.all([syl(), defs(), q(sb.from('apprentice_competency').select('*').eq('apprentice_id', tid())), q(sb.from('apprentice_seals').select('*').eq('apprentice_id', tid())), q(sb.from('competency_history').select('comp_key,level,previous_level,changed_at,baseline').eq('apprentice_id', tid()).order('changed_at')).catch(() => [])]);
    /* Growth: each competency's recorded levels in order, as set by the Mistress. Nothing is inferred. */
    const hBy = {}; hist.forEach((h) => { (hBy[h.comp_key] = hBy[h.comp_key] || []).push(h); });
    const growth = d.comps.map((c) => { const hs = (hBy[c.key] || []).filter((h, k, a) => k === 0 || h.level !== a[k - 1].level); if (hs.length < 2) return ''; return '<li><b>' + esc(c.name) + '</b><ol class="grow">' + hs.map((h) => { const lv = LEVELS[h.level] || LEVELS.not_assessed; return '<li><span class="small">' + esc(lv[0]) + '</span><time class="small muted">' + (h.baseline ? 'recorded by ' : '') + esc(fmtDate(h.changed_at)) + '</time></li>'; }).join('') + '</ol></li>'; }).filter(Boolean);
    const cBy = {}; comps.forEach((c) => { cBy[c.comp_key] = c; });
    const sBy = {}; seals.forEach((x) => { sBy[x.seal_key] = x; });
    const taught = rows.filter((r) => r.status !== 'not_taught');
    const pct = Math.round((taught.length / TOTAL_LESSONS) * 100);
    const units = []; for (let u = 1; u <= 8; u++) { const ls = rows.filter((r) => r.unit === u); units.push('<tr><td>Unit ' + ROMAN[u] + ' · ' + esc(UNITS[u]) + '</td><td>' + ls.length + ' / ' + UNIT_INFO[u][0] + '</td><td>' + ls.filter((r) => r.status !== 'not_taught').length + '</td><td>' + ls.filter((r) => r.status === 'confirmed').length + '</td></tr>'); }
    return head('Your own record', 'My Progress', 'Your progress alone. Grades and competencies are recorded only by Mistress Bellamy.') +
      '<section class="paper"><h2><span class="orn">☉</span>The programme</h2><div class="meter" aria-hidden="true"><i style="width:' + pct + '%"></i></div><p>' + taught.length + ' of ' + TOTAL_LESSONS + ' lessons taught (' + pct + '%).</p>' +
      '<div class="table-wrap"><table class="tbl"><thead><tr><th>Unit</th><th>Released</th><th>Taught</th><th>Completed</th></tr></thead><tbody>' + units.join('') + '</tbody></table></div></section>' +
      '<section class="paper"><h2><span class="orn">♄</span>Lessons, assessments and grades</h2>' + (rows.filter((r) => r.status !== 'not_taught' || (r.as && r.as.assessment_status && r.as.assessment_status !== 'not_assessed') || r.grade || r.feedback).length ? '<div class="table-wrap"><table class="tbl"><thead><tr><th>Lesson</th><th>Status</th><th>Assessment</th><th>Grade</th><th>Feedback</th></tr></thead><tbody>' + rows.filter((r) => r.status !== 'not_taught' || (r.as && r.as.assessment_status && r.as.assessment_status !== 'not_assessed') || r.grade || r.feedback).map((r) => '<tr><td><a href="#/lesson/' + encodeURIComponent(r.code) + '">' + esc(r.code) + '</a> ' + esc(r.title) + '</td><td>' + esc(lessonState(r)) + '</td><td>' + esc(A_STATUS[(r.as || {}).assessment_status] || 'Not Assessed') + '</td><td>' + (r.grade ? gradePill(r.grade) : '<span class="muted small">Not Yet Published</span>') + '</td><td class="small">' + (r.feedback ? esc(String(r.feedback).slice(0, 160)) + (r.feedback.length > 160 ? '…' : '') : '<span class="muted">Not Yet Available</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">No lessons taught yet.</p>') +
'<p class="muted small">Outstanding · Exceeds Expectations · Acceptable · Poor · Dreadful · Troll</p></section>' +
      '<section class="paper"><h2><span class="orn">♂</span>Competencies</h2><div class="table-wrap"><table class="tbl"><thead><tr><th>Competency</th><th>Level</th><th>Grade</th><th>Note</th></tr></thead><tbody>' +
      d.comps.map((c) => { const x = cBy[c.key] || { level: 'not_assessed' }; const lv = LEVELS[x.level] || LEVELS.not_assessed; return '<tr><td><b>' + esc(c.name) + '</b><br><span class="small muted">' + esc(c.description) + '</span></td><td><span class="lvl" aria-hidden="true">' + [1, 2, 3, 4].map((i) => '<i class="' + (i <= lv[1] ? 'f' : '') + '"></i>').join('') + '</span> <span class="small">' + esc(lv[0]) + '</span></td><td>' + gradePill(x.grade) + '</td><td class="small">' + esc(x.note || '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="paper"><h2><span class="orn">↗</span>How your competencies have grown</h2>' + (growth.length ? '<ul class="grow-list">' + growth.join('') + '</ul>' : '<p class="muted">Each time Mistress Bellamy records a new level for a competency, the change appears here with its date. Nothing has changed since the record began' + (hist.length ? ' on ' + esc(fmtDate(hist[0].changed_at)) : '') + '.</p>') + '</section>' +
      '<section class="paper"><h2><span class="orn">✦</span>Seals of the Apothecary</h2><div class="seals">' + d.seals.map((x) => '<div class="seal' + (sBy[x.key] ? '' : ' off') + '">' + sealSvg(x.key) + '<b>' + esc(x.name) + '</b><small>' + (sBy[x.key] ? 'Awarded ' + esc(fmtDate(sBy[x.key].awarded_at)) : esc(x.description)) + '</small>' + (sBy[x.key] && sBy[x.key].note ? '<small><em>' + esc(sBy[x.key].note) + '</em></small>' : '') + '</div>').join('') + '</div></section>';
  }

  /* ------------------------------------------------------------------
     Correspondence
  ------------------------------------------------------------------ */
  async function pageLetters() {
    const L = await q(sb.from('letters').select('*').eq('apprentice_id', tid()).order('created_at', { ascending: true }));
    const LB = {}; L.forEach((l) => { LB[l.id] = l; });
    return head('Private', 'Correspondence', 'Between you and Mistress Bellamy alone.') + roNote() +
      '<section class="thread">' + (L.length ? L.map((l) => '<article class="letter-card ' + (l.from_owner ? 'her' : 'me') + (l.from_owner && !l.read_at ? ' unread' : '') + '" id="let-' + l.id + '"><div class="from">' + (l.from_owner && !l.read_at ? '<span class="unread-dot"></span><b class="new-tag">New</b> ' : '') + (l.from_owner ? 'From Mistress Bellamy' : 'From you') + ' · ' + esc(fmtDate(l.created_at)) + '</div>' + (l.subject ? '<div class="subj">' + esc(l.subject) + '</div>' : '') + (l.reply_to && LB[l.reply_to] ? '<p class="in-reply"><a href="#let-' + l.reply_to + '" data-jump="' + l.reply_to + '">In reply to: ' + esc(LB[l.reply_to].subject || 'a letter of ' + fmtDate(LB[l.reply_to].created_at)) + '</a></p>' : '') + '<div class="prose">' + md(l.body) + '</div>' + (l.from_owner && !/\n\s*—[^\n]*$/.test(String(l.body || '').trim()) ? '<p class="sig">— A. B.</p>' : '') + (l.from_owner && !ro() ? '<p class="let-act"><button type="button" class="linkish" data-reply="' + l.id + '" data-subj="' + esc(l.subject || '') + '">Reply to this letter</button></p>' : '') + '</article>').join('') : '<div class="paper"><p class="empty">No letters yet.</p></div>') + '</section>' +
      (ro() ? '' : '<form class="paper" id="letterForm" style="margin-top:1.4rem"><h2><span class="orn">✒</span>Write to Mistress Bellamy</h2><p class="in-reply" id="replyNote" hidden></p><input type="hidden" name="reply_to" value=""><label class="f"><span>Subject</span><input type="text" name="subject" maxlength="200"></label><label class="f"><span>Letter</span><textarea name="body" rows="8" required></textarea></label><p class="form-msg" id="letMsg" role="alert"></p><div class="form-actions"><button class="btn" type="submit">Send</button></div></form>');
  }
  async function wireLetters() {
    if (!ro()) { try { await q(sb.from('letters').update({ read_at: new Date().toISOString() }).eq('apprentice_id', me.id).eq('from_owner', true).is('read_at', null)); } catch (e) { /* not critical */ } }
    $$('[data-jump]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const t = document.getElementById('let-' + a.dataset.jump); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1600); } }));
    const f = $('#letterForm'); if (!f) return;
    $$('[data-reply]').forEach((b) => b.addEventListener('click', () => { f.reply_to.value = b.dataset.reply; const sj = b.dataset.subj; if (!f.subject.value.trim()) f.subject.value = sj ? (/^re:/i.test(sj) ? sj : 'Re: ' + sj) : ''; const n = $('#replyNote'); n.hidden = false; n.innerHTML = 'Replying to “' + esc(sj || 'her letter') + '” <button type="button" class="linkish" id="replyX">Write a new letter instead</button>'; $('#replyX').addEventListener('click', () => { f.reply_to.value = ''; n.hidden = true; }); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); f.body.focus({ preventScroll: true }); }));
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const fd = new FormData(f); const body = String(fd.get('body') || '').trim();
      if (!body) return;
      try { const row = { apprentice_id: me.id, subject: String(fd.get('subject') || '').trim(), body }; if (fd.get('reply_to')) row.reply_to = fd.get('reply_to'); await q(sb.from('letters').insert(row)); toast('Sent. The owl is on its way.'); route(); }
      catch (er) { $('#letMsg').textContent = errMsg(er); }
    });
  }

  /* ------------------------------------------------------------------
     Account settings
  ------------------------------------------------------------------ */
  function pageSettings() {
    const s = subject(); const dis = ro() ? ' disabled' : '';
    return head('Account', 'Settings', '') + roNote() +
      '<div class="grid2"><form class="paper" id="nameForm"><h2><span class="orn">✒</span>Your name</h2><p class="muted small">Your username is <b>' + esc(s.username || '') + '</b>. Only Mistress Bellamy can change it.</p>' +
      '<label class="f"><span>Name shown in the Apothecary</span><input type="text" name="display_name" value="' + esc(s.display_name || '') + '" maxlength="60" required' + dis + '></label><p class="form-msg" id="nmMsg" role="alert"></p><div class="form-actions">' + (ro() ? '' : '<button class="btn" type="submit">Save</button>') + '</div></form>' +
      '<form class="paper" id="pwForm"><h2><span class="orn">⚷</span>Your password</h2><label class="f"><span>New password</span><input type="password" name="p1" minlength="8" autocomplete="new-password" required' + dis + '></label><label class="f"><span>Again</span><input type="password" name="p2" minlength="8" autocomplete="new-password" required' + dis + '></label><p class="form-msg" id="pwMsg" role="alert"></p><div class="form-actions">' + (ro() ? '' : '<button class="btn" type="submit">Change password</button>') + '</div></form></div>' +
      '<section class="paper"><h2><span class="orn">☉</span>Your apprenticeship</h2><dl class="kv"><dt>Level</dt><dd>' + esc(s.appr_level || 'Apprentice') + '</dd><dt>Standing</dt><dd>' + esc(STATUS_WORD[s.appr_status] || '') + '</dd>' + (s.appr_since ? '<dt>Apprentice since</dt><dd>' + esc(fmtDate(s.appr_since)) + '</dd>' : '') + '</dl></section>';
  }
  function wireSettings() {
    if (ro()) return;
    $('#nameForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const v = String(new FormData(e.target).get('display_name') || '').trim(); if (!v) return;
      try { await q(sb.from('profiles').update({ display_name: v }).eq('id', me.id)); me.display_name = v; toast('Saved.'); route(); } catch (er) { $('#nmMsg').textContent = errMsg(er); }
    });
    $('#pwForm').addEventListener('submit', async (e) => {
      e.preventDefault(); const fd = new FormData(e.target); const a = String(fd.get('p1')), b = String(fd.get('p2'));
      if (a !== b) { $('#pwMsg').textContent = 'The two passwords do not match.'; return; }
      if (a.length < 8) { $('#pwMsg').textContent = 'Use at least eight characters.'; return; }
      const { error } = await sb.auth.updateUser({ password: a });
      if (error) $('#pwMsg').textContent = errMsg(error); else { e.target.reset(); toast('Password changed.'); }
    });
  }

  /* ------------------------------------------------------------------
     Notices for logins that do not belong here
  ------------------------------------------------------------------ */
  const notice = (title, body) => '<div class="notice"><div class="paper"><span class="crest" style="display:block;width:64px;margin:0 auto .5rem">' + CREST + '</span><h2>' + title + '</h2>' + body + '<div class="form-actions" style="justify-content:center"><button class="btn ghost" id="noticeOut" type="button">Sign out</button><a class="btn ghost" href="#/">The entrance</a></div></div></div>';

  /* ------------------------------------------------------------------
     Router
  ------------------------------------------------------------------ */
  async function route() {
    const my = ++tok;
    const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
    const parts = raw.split('/').map((p) => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    const r = parts[0] || '';
    motes();
    document.body.classList.toggle('in-portal', mode === 'appr' || mode === 'owner');

    if (mode === 'anon') {
      if (r === 'enter') { root.innerHTML = pageGate(); wireGate(); document.title = 'Apprentice’s Entrance · The Bellamy Apothecary'; return; }
      if (r) history.replaceState(null, '', '#/');
      root.innerHTML = pageEntrance(); wireEntrance(); document.title = 'The Bellamy Apothecary'; window.scrollTo(0, 0); return;
    }
    if (r === '') { root.innerHTML = pageEntrance(); wireEntrance(); document.title = 'The Bellamy Apothecary'; window.scrollTo(0, 0); return; }
    if (mode === 'inactive') {
      root.innerHTML = notice(me.appr_status === 'archived' ? 'Your apprenticeship has concluded' : 'Your access is suspended', '<p>' + (me.appr_status === 'archived' ? 'Your time as an apprentice of this house has ended. Thank you for your study.' : 'Mistress Bellamy has suspended your access to the Apothecary for the time being.') + ' If you believe this is a mistake, please write to her directly.</p>');
      $('#noticeOut').addEventListener('click', async () => { await sb.auth.signOut(); location.hash = '#/'; }); return;
    }
    if (mode === 'other') {
      root.innerHTML = notice('This entrance is for apprentices', '<p>You are signed in, but not with an apprentice’s key. The Apothecary portal opens only to apprentices of Mistress Bellamy.</p>');
      $('#noticeOut').addEventListener('click', async () => { await sb.auth.signOut(); location.hash = '#/'; }); return;
    }
    if (mode === 'owner' && !target) {
      root.innerHTML = shell('', head('Preview', 'No apprentices yet', 'Add an apprentice in the Command Centre to preview their portal.') + '<p><a class="btn" href="../#/apprentices/manage">Open the Command Centre</a></p>'); wireShell(); return;
    }

    root.innerHTML = shell(r, LOADING);
    wireShell();
    let html, after = null, active = r;
    try {
      if (r === 'study' || r === 'enter') { html = await pageStudy(); active = 'study'; }
      else if (r === 'syllabus') html = await pageSyllabus();
      else if (r === 'lesson') { html = await pageLesson(parts[1], parts[2]); active = 'syllabus'; after = () => wireLesson(parts[1]); }
      else if (r === 'notebook' && parts[1] === 'hw') { html = '<div class="lp lp-simple">' + await pageHomework(parts[2]) + '</div>'; active = 'notebook'; after = () => wireHomework(parts[2]); }
      else if (r === 'notebook' && parts[1]) { html = await pageNote(parts[1]); after = () => wireNote(parts[1]); }
      else if (r === 'notebook') { html = await pageNotebook(); after = wireNotebook; }
      else if (r === 'lexicon') { html = await pageLexicon(parts[1] === 't' ? parts[2] : ''); after = wireLexicon; }
      else if (r === 'apothecary' && parts[1]) { html = await pagePotion(parts[1]); after = wirePotion; }
      else if (r === 'apothecary') { html = await pageApothecary(); after = wireApothecary; }
      else if (r === 'research' && parts[1]) { html = await pageResearch(parts[1]); after = () => wireResearch(parts[1]); }
      else if (r === 'research') html = await pageResearchList();
      else if (r === 'ledger' && parts[1]) { html = await pageLedger(parts[1]); after = () => wireLedger(parts[1]); }
      else if (r === 'ledger') html = await pageLedgerList();
      else if (r === 'assignments' && parts[1]) { html = '<div class="lp lp-simple">' + await pageAssignment(parts[1]) + '</div>'; after = () => wireAssignment(parts[1]); }
      else if (r === 'assignments') html = await pageAssignments();
      else if (r === 'progress') html = await pageProgress();
      else if (r === 'letters') { html = await pageLetters(); after = wireLetters; }
      else if (r === 'settings') { html = pageSettings(); after = wireSettings; active = ''; }
      else { location.hash = '#/study'; return; }
    } catch (e) {
      html = head('', 'The page could not be opened', '') + '<div class="paper"><p>' + esc(errMsg(e)) + '</p><p><a href="#/study">Return to your Study</a></p></div>';
    }
    if (my !== tok) return;
    const b = await badges();
    if (my !== tok) return;
    root.innerHTML = shell(active, html, b);
    wireShell(); wireOwl();
    if (after) after();
    const m = $('#main'); if (m) m.scrollTop = 0;
    window.scrollTo(0, 0);
    document.title = (($('.ph h1') || $('.welcome h1') || {}).textContent || 'My Study') + ' · The Bellamy Apothecary';
  }

  /* ------------------------------------------------------------------
     Session
  ------------------------------------------------------------------ */
  async function handle(session) {
    cache = {};
    if (!session) { me = null; mode = 'anon'; apps = []; target = null; route(); return; }
    if (me && me.id === session.user.id && mode !== 'anon') return;
    root.innerHTML = LOADING;
    try { me = await q(sb.from('profiles').select('*').eq('id', session.user.id).single()); }
    catch (e) { me = null; mode = 'other'; route(); return; }
    const isAppr = !me.is_owner && (me.pages || []).indexOf('apprentice_view') >= 0;
    if (me.is_owner) {
      mode = 'owner';
      try { apps = await q(sb.from('profiles').select('*').contains('pages', ['apprentice_view']).eq('is_owner', false).order('created_at')); } catch (e) { apps = []; }
      const sel = store.get(SEL_KEY);
      target = apps.find((a) => a.id === sel) || apps.find((a) => a.appr_status === 'active') || apps[0] || null;
    } else if (isAppr) mode = me.appr_status === 'active' ? 'appr' : 'inactive';
    else mode = 'other';
    const r = location.hash.replace(/^#\/?/, '');
    if (!r || r === 'enter') location.hash = (mode === 'appr' || mode === 'owner') ? '#/study' : '#/';
    else route();
  }

  window.addEventListener('hashchange', route);
  sb.auth.onAuthStateChange((evt, session) => { if (evt === 'TOKEN_REFRESHED') return; setTimeout(() => handle(session), 0); });
})();
