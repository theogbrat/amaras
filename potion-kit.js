/* =====================================================================
   POTION KIT — shared by every Apothecary view
   (the apprentice portal, Amara's Apothecary in the Command Centre and the
   guest view): bottle illustrations, labels, cards, filters and the
   manuscript reference page. It only draws what it is given and never
   fetches records itself, so what each login may see is decided by the
   database, not here.
===================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  const roman = (n) => ROMAN[n] || String(n);

  const CLASSES = ['Draught', 'Elixir', 'Antidote', 'Poison', 'Philtre', 'Salve', 'Tonic', 'Other'];
  const DIFFS = ['Beginner', 'Intermediate', 'Advanced', 'Master'];
  /* Historical availability in 1890 — kept apart from canon status.
     Stored values are never rewritten: 'Lore-compatible' stays as recorded and reads as plausible. */
  const HIST = [
    ['Confirmed', 'Confirmed by 1890', 'ok', 'Evidence places this potion in use by 1890.'],
    ['Lore-compatible', 'Plausible in 1890', 'warn', 'Lore-compatible: nothing rules it out in 1890, but nothing confirms it either.'],
    ['Uncertain', 'Uncertain', 'warn', 'The evidence is unclear or conflicting.'],
    ['Post-1890', 'Known after 1890', 'bad', 'Its known origins fall after 1890.'],
    ['Optional', 'Later lore · optional', '', 'Recorded later in canon; using it in 1890 is a deliberate choice.'],
    ['', 'Not yet determined', 'none', 'No historical status has been recorded.']
  ];
  const DESIG = [['Canon', 'Canon', 'The potion itself appears in canon.'], ['Theory', 'Theory', 'A reasoned reconstruction.'], ['Original', 'Original', 'Made for this roleplay.']];
  /* Evidence for individual parts of an entry */
  const EVID = [
    ['canon', 'Established canon', 'canon'], ['historical', 'Historical evidence', 'hist'], ['mixed', 'Canon with RP additions', 'mixed'],
    ['theory', 'Theoretical interpretation', 'theory'], ['original', 'Original RP research', 'orig'], ['unverified', 'Unverified observation', 'unver']
  ];
  const PARTS = [['existence', 'The potion itself'], ['ingredients', 'Ingredients'], ['method', 'Brewing method'], ['explanation', 'Alchemical explanation'], ['history', 'Historical record']];

  const histKey = (p) => { const t = (p && p.tier) || ''; return HIST.some((h) => h[0] === t) ? t : (t ? 'other:' + t : ''); };
  const histRow = (p) => HIST.find((x) => x[0] === histKey(p));
  const histLabel = (p) => { const h = histRow(p); return h ? h[1] : String(p.tier); };
  const histCls = (p) => { const h = histRow(p); return h ? h[2] : ''; };
  const desig = (p) => (p && p.designation) || (p && p.origin === 'Custom' ? 'Original' : 'Canon');
  const primary = (p) => (CLASSES.indexOf(p.category) >= 0 ? p.category : 'Other');
  const classesOf = (p) => { const out = [primary(p)]; (p.secondary_classes || []).forEach((c) => { if (CLASSES.indexOf(c) >= 0 && out.indexOf(c) < 0) out.push(c); }); return out; };
  const diffOf = (p) => (DIFFS.indexOf(p.difficulty) >= 0 ? p.difficulty : '');
  const short = (t, n) => { const s = String(t || '').replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };

  /* Bottle illustration: the same drawing for a potion everywhere it appears. */
  function bottle(seed, cls) {
    const colours = ['#7a1f36', '#52264f', '#3d6b5a', '#b8862f', '#c88f98', '#2f4d6e', '#6b3a1f', '#8a8f3a'];
    let h = 0; String(seed || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    const col = colours[h % colours.length], shape = h % 3, gid = 'pkg' + h;
    const body = shape === 0 ? 'M20 22h14v8c8 4 12 11 12 20 0 10-8 16-19 16S8 60 8 50c0-9 4-16 12-20z'
      : shape === 1 ? 'M21 22h12v10l9 6v26a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V38l9-6z'
        : 'M22 22h10v12c7 3 10 8 10 15v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V49c0-7 3-12 10-15z';
    return '<svg viewBox="0 0 54 72" class="pk-bottle' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<rect x="19" y="10" width="16" height="7" rx="1.5" fill="#6b4a2a"/><rect x="18" y="16" width="18" height="6" rx="1" fill="#c6a15b"/>' +
      '<path d="' + body + '" fill="' + col + '" opacity=".9" stroke="#c6a15b" stroke-width="1"/><path d="' + body + '" fill="url(#' + gid + ')"/>' +
      '<rect x="15" y="46" width="24" height="11" rx="1.5" fill="#f3e8d2" opacity=".85"/><path d="M18 50h18M18 53h12" stroke="#8e7240" stroke-width=".8"/></svg>';
  }
  /* Difficulty: filled pips out of four, with the word (never colour alone). */
  function diff(d) {
    const i = DIFFS.indexOf(d);
    if (i < 0) return d ? '<span class="pk-diff">' + esc(d) + '</span>' : '<span class="pk-diff none">Difficulty not set</span>';
    return '<span class="pk-diff" title="Difficulty: ' + esc(d) + ' (' + (i + 1) + ' of 4)"><span class="pk-pips" aria-hidden="true">' + [0, 1, 2, 3].map((k) => '<i' + (k <= i ? ' class="on"' : '') + '></i>').join('') + '</span>' + esc(d) + '</span>';
  }
  const histTag = (p) => '<span class="pk-tag hist ' + histCls(p) + '" title="Historical availability in 1890">' + esc(histLabel(p)) + '</span>';
  const desTag = (p) => '<span class="pk-tag des-' + esc(desig(p).toLowerCase()) + '" title="Canon status of the potion">' + esc(desig(p)) + '</span>';
  /* An evidence seal for one part of an entry */
  function seal(ev, o) {
    o = o || {};
    if (!ev || !ev.status) return o.owner ? '<span class="pk-seal none" title="No evidence status recorded yet">Evidence not yet assessed</span>' : '';
    const e = EVID.find((x) => x[0] === ev.status) || [ev.status, ev.status, ''];
    return '<span class="pk-seal ' + e[2] + '" title="' + esc(ev.note || e[1]) + '">' + esc(e[1]) + (o.owner && ev.seeded ? ' <i class="pk-seed" title="Taken from your earlier note; confirm or change it in the editor">from your note</i>' : '') + '</span>';
  }

  /* ---------------- cards ----------------
     o: { href, meta (owner icon row html), menu (owner menu html) } */
  function card(p, o) {
    o = o || {};
    const text = short(p.effect || p.description || p.purpose, 120);
    return '<article class="pk-card" data-id="' + esc(p.id) + '">' +
      '<a class="pk-main" href="' + esc(o.href) + '">' + bottle(p.name) +
      '<span class="pk-body"><span class="pk-cls">' + esc(primary(p)) + '</span><span class="pk-name">' + esc(p.name) + '</span>' +
      (text ? '<span class="pk-desc">' + esc(text) + '</span>' : '<span class="pk-desc none">No effect recorded yet.</span>') +
      '<span class="pk-meta">' + diff(p.difficulty) + '<span class="pk-hist ' + histCls(p) + '" title="Historical availability in 1890">' + esc(histLabel(p)) + '</span></span></span></a>' +
      (o.meta || o.menu ? '<div class="pk-foot">' + (o.meta ? '<span class="pk-icons">' + o.meta + '</span>' : '<span></span>') + (o.menu || '') + '</div>' : '') + '</article>';
  }
  /* Compact list row (owner list view) */
  function row(p, o) {
    o = o || {};
    return '<tr data-id="' + esc(p.id) + '"><td class="pk-lname"><a href="' + esc(o.href) + '">' + bottle(p.name, 'pk-mini') + '<span>' + esc(p.name) + '</span></a></td><td>' + esc(classesOf(p).join(', ')) + '</td><td>' + diff(p.difficulty) + '</td><td><span class="pk-hist ' + histCls(p) + '">' + esc(histLabel(p)) + '</span></td><td>' + esc(desig(p)) + '</td>' + (o.cells || '') + '<td class="pk-rowmenu">' + (o.menu || '') + '</td></tr>';
  }
  /* Contextual management menu: items = [[label, attrs, cls]] (link when attrs has href) */
  function menu(label, items) {
    return '<div class="pk-menu"><button type="button" class="pk-menubtn" aria-haspopup="true" aria-expanded="false" aria-label="' + esc(label) + '">⋯ Manage</button><div class="pk-menupop" role="menu" hidden>' +
      items.map((i) => i[1].indexOf('href=') === 0 ? '<a role="menuitem" ' + i[1] + (i[2] ? ' class="' + i[2] + '"' : '') + '>' + esc(i[0]) + '</a>' : '<button type="button" role="menuitem" ' + i[1] + (i[2] ? ' class="' + i[2] + '"' : '') + '>' + esc(i[0]) + '</button>').join('') + '</div></div>';
  }
  function wireMenus(root) {
    const closeAll = (except) => root.querySelectorAll('.pk-menupop:not([hidden])').forEach((m) => { if (m !== except) { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false'); } });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('.pk-menubtn');
      if (b) { const pop = b.nextElementSibling; const open = pop.hidden; closeAll(pop); pop.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) { const f = pop.querySelector('[role=menuitem]'); if (f) f.focus(); } return; }
      if (!e.target.closest('.pk-menupop')) closeAll();
    });
    root.addEventListener('keydown', (e) => {
      const pop = e.target.closest('.pk-menupop'); if (!pop) return;
      const items = Array.from(pop.querySelectorAll('[role=menuitem]')); const i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { pop.hidden = true; pop.previousElementSibling.setAttribute('aria-expanded', 'false'); pop.previousElementSibling.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    document.addEventListener('click', (e) => { if (!root.contains(e.target)) closeAll(); });
  }

  /* ---------------- filters ----------------
     groups: [{ key, label, options: [[value, label]], test(p, value) }]; the first ('cls') is always visible.
     Counts beside each choice are worked out against every other active filter and the search. */
  const STD_GROUPS = () => [
    { key: 'cls', label: 'Classification', options: CLASSES.map((c) => [c, c]), test: (p, v) => classesOf(p).indexOf(v) >= 0 },
    { key: 'diff', label: 'Difficulty', options: DIFFS.map((d) => [d, d]).concat([['', 'Not set']]), test: (p, v) => diffOf(p) === v },
    { key: 'hist', label: 'Historical availability', options: HIST.map((h) => [h[0], h[1]]), test: (p, v) => histKey(p) === v },
    { key: 'des', label: 'Canon designation', options: DESIG.map((d) => [d[0], d[1]]), test: (p, v) => desig(p) === v }
  ];
  const STD_SORTS = () => [
    ['name', 'Name, A–Z', (a, b) => a.name.localeCompare(b.name)],
    ['name-d', 'Name, Z–A', (a, b) => b.name.localeCompare(a.name)],
    ['diff', 'Difficulty, easiest first', (a, b) => (DIFFS.indexOf(a.difficulty) + 9) % 9 - (DIFFS.indexOf(b.difficulty) + 9) % 9 || a.name.localeCompare(b.name)],
    ['diff-d', 'Difficulty, hardest first', (a, b) => DIFFS.indexOf(b.difficulty) - DIFFS.indexOf(a.difficulty) || a.name.localeCompare(b.name)],
    ['hist', 'Historical availability', (a, b) => HIST.findIndex((h) => h[0] === histKey(a)) - HIST.findIndex((h) => h[0] === histKey(b)) || a.name.localeCompare(b.name)]
  ];
  const searchText = (p) => [p.name, p.alt_names, p.category, (p.secondary_classes || []).join(' '), p.effect, p.description, p.purpose, p.ingredients].join(' ').toLowerCase();

  function mount(o) {
    /* o: { root, items, groups, sorts, state, render(list, view) -> html, views: [['grid','Cards'],['list','List']], noun, placeholder } */
    const st = o.state; st.q = st.q || ''; st.sort = st.sort || 'name'; st.view = st.view || (o.views ? o.views[0][0] : 'grid');
    o.groups.forEach((g) => { if (!(g.key in st)) st[g.key] = null; });
    const sorts = o.sorts || STD_SORTS();
    const root = o.root, noun = o.noun || ['potion', 'potions'];
    const prim = o.groups[0], adv = o.groups.slice(1);
    const passes = (p, skip) => (!st.q || searchText(p).indexOf(st.q.toLowerCase()) >= 0) && o.groups.every((g) => g.key === skip || st[g.key] === null || g.test(p, st[g.key]));
    const optLabel = (g, v) => (g.options.find((x) => x[0] === v) || [v, v])[1];
    root.innerHTML = '<div class="pk-filters" role="search">' +
      '<div class="pk-searchrow"><input type="search" class="pk-q" placeholder="' + esc(o.placeholder || 'Search by name, effect or ingredient') + '" aria-label="Search" value="' + esc(st.q) + '">' +
      '<label class="pk-sort"><span>Sort</span><select aria-label="Sort">' + sorts.map((s) => '<option value="' + s[0] + '"' + (st.sort === s[0] ? ' selected' : '') + '>' + esc(s[1]) + '</option>').join('') + '</select></label>' +
      (adv.length ? '<button type="button" class="pk-advbtn" aria-expanded="' + !!st.advOpen + '" aria-controls="pkAdv">Advanced filters <span class="pk-advn"></span></button>' : '') +
      (o.views ? '<span class="pk-views" role="group" aria-label="Layout">' + o.views.map((v) => '<button type="button" data-view="' + v[0] + '" aria-pressed="' + (st.view === v[0]) + '">' + esc(v[1]) + '</button>').join('') + '</span>' : '') + '</div>' +
      '<div class="pk-primary" data-g="' + prim.key + '"><span class="pk-glabel" id="pkl-' + prim.key + '">' + esc(prim.label) + '</span><div class="pk-chips" role="group" aria-labelledby="pkl-' + prim.key + '"></div></div>' +
      (adv.length ? '<div class="pk-adv" id="pkAdv"' + (st.advOpen ? '' : ' hidden') + '>' + adv.map((g) => '<div class="pk-group" data-g="' + g.key + '"><span class="pk-glabel" id="pkl-' + g.key + '">' + esc(g.label) + '</span><div class="pk-chips" role="group" aria-labelledby="pkl-' + g.key + '"></div></div>').join('') + '</div>' : '') +
      '<div class="pk-active" aria-live="polite"></div></div><p class="pk-count" aria-live="polite"></p><div class="pk-results"></div>';
    const draw = () => {
      o.groups.forEach((g) => {
        const base = o.items.filter((p) => passes(p, g.key));
        const chips = [['__all', 'All', base.length]].concat(g.options.map((op) => [op[0], op[1], base.filter((p) => g.test(p, op[0])).length]))
          .filter((c) => c[0] === '__all' || o.items.some((p) => g.test(p, c[0])) || st[g.key] === c[0]);
        root.querySelector('[data-g="' + g.key + '"] .pk-chips').innerHTML = chips.map((c) => { const on = c[0] === '__all' ? st[g.key] === null : st[g.key] === c[0]; return '<button type="button" data-v="' + esc(c[0]) + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + (c[2] === 0 && !on ? ' data-zero="1"' : '') + '>' + esc(c[1]) + ' <span class="n">' + c[2] + '</span></button>'; }).join('');
      });
      const list = o.items.filter((p) => passes(p)).sort((sorts.find((s) => s[0] === st.sort) || sorts[0])[2]);
      const actives = o.groups.filter((g) => st[g.key] !== null);
      const nAdv = adv.filter((g) => st[g.key] !== null).length;
      const an = root.querySelector('.pk-advn'); if (an) an.textContent = nAdv ? '(' + nAdv + ' on)' : '';
      const filtered = !!st.q || actives.length > 0;
      root.querySelector('.pk-active').innerHTML = filtered ? '<span class="pk-alabel">Active:</span>' + (st.q ? '<button type="button" class="pk-achip" data-clear="q">Search “' + esc(st.q) + '” <span aria-hidden="true">✕</span><span class="sr">remove</span></button>' : '') + actives.map((g) => '<button type="button" class="pk-achip" data-clear="' + g.key + '">' + esc(g.label) + ': ' + esc(optLabel(g, st[g.key])) + ' <span aria-hidden="true">✕</span><span class="sr">remove</span></button>').join('') + '<button type="button" class="pk-clear">Clear all filters</button>' : '';
      const N = o.items.length, nm = (n) => n === 1 ? noun[0] : noun[1];
      root.querySelector('.pk-count').innerHTML = filtered ? '<b>Showing ' + list.length + ' of ' + N + ' ' + nm(N) + '.</b> <span>Numbers beside each choice show how many would match together with your other filters.</span>' : '<b>' + N + ' ' + nm(N) + ' in the collection.</b> <span>Numbers beside each choice count the whole collection.</span>';
      root.querySelector('.pk-results').innerHTML = list.length ? o.render(list, st.view) : '<div class="pk-empty"><p><b>Nothing matches ' + (filtered ? 'these filters' : 'yet') + '.</b></p>' + (filtered ? '<p>Remove a filter above, or <button type="button" class="pk-clear2">clear every filter</button>.</p>' : '<p>' + esc(o.emptyText || 'No entries yet.') + '</p>') + '</div>';
      if (o.after) o.after(list);
    };
    root.addEventListener('click', (e) => {
      const b = e.target.closest('.pk-chips button');
      if (b) { const g = b.closest('[data-g]').dataset.g, v = b.dataset.v; st[g] = v === '__all' ? null : v; draw(); return; }
      const c = e.target.closest('[data-clear]');
      if (c) { if (c.dataset.clear === 'q') { st.q = ''; root.querySelector('.pk-q').value = ''; } else st[c.dataset.clear] = null; draw(); return; }
      if (e.target.closest('.pk-clear, .pk-clear2')) { st.q = ''; root.querySelector('.pk-q').value = ''; o.groups.forEach((g) => { st[g.key] = null; }); draw(); return; }
      const a = e.target.closest('.pk-advbtn');
      if (a) { st.advOpen = !st.advOpen; root.querySelector('.pk-adv').hidden = !st.advOpen; a.setAttribute('aria-expanded', String(st.advOpen)); return; }
      const v = e.target.closest('[data-view]');
      if (v) { st.view = v.dataset.view; root.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === v))); draw(); }
    });
    root.querySelector('.pk-q').addEventListener('input', (e) => { st.q = e.target.value.trim(); draw(); });
    root.querySelector('.pk-sort select').addEventListener('change', (e) => { st.sort = e.target.value; draw(); });
    wireMenus(root);
    draw();
    return { redraw: draw, state: st };
  }

  /* ---------------- the reference page ----------------
     o: { owner, href(id), ingHref(name) -> url|null, related: { kin:[{id,name,shared}], effect:[{id,name,note}], principle:[...],
          lessons:[{label,href}], terms:[{label,href}], research:[{label,href,kind}] }, marks(sectionKey, stepIndex) -> html,
          margin (html, owner), tools (html under header), after (html at end) } */
  const has = (v) => v != null && String(v).trim() !== '';
  function reference(p, o) {
    o = o || {};
    const md = o.md || ((t) => '<p>' + esc(t).replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br>') + '</p>');
    const ev = p.evidence || {};
    const mark = (k, i) => (o.marks ? o.marks(k, i) : '');
    const lines = Array.isArray(p.ingredient_lines) ? p.ingredient_lines.filter((l) => l && l.name) : [];
    const steps = Array.isArray(p.steps) ? p.steps.filter((s) => s && (s.instruction || s.warning)) : [];
    const secs = [];
    const add = (key, title, body, evKey) => { if (body) secs.push([key, title, body, evKey]); else if (o.owner) secs.push([key, title, '<p class="pk-undoc">Not yet documented.</p>', evKey, true]); };
    const dl = (rows) => { const r = rows.filter((x) => has(x[1])); return r.length ? '<dl class="pk-props">' + r.map((x) => '<div><dt>' + esc(x[0]) + '</dt><dd>' + (x[2] ? md(x[1]) : esc(x[1])) + '</dd></div>').join('') + '</dl>' : ''; };
    /* I. Overview */
    add('overview', 'Overview', (has(p.description) ? md(p.description) : '') + (has(p.purpose) ? '<h4>Intended purpose</h4>' + md(p.purpose) : ''), 'existence');
    /* II. Properties & effects */
    const warn = has(p.side_effects) ? '<div class="pk-warnbox"><h4>⚠ Complications and warnings</h4>' + md(p.side_effects) + '</div>' : '';
    const props = (has(p.effect) ? '<h4>Known effects</h4>' + md(p.effect) : '') + dl([['Appearance', p.appearance], ['Colour', p.colour], ['Consistency', p.consistency], ['Scent', p.scent], ['Duration of effect', p.duration]]) +
      (has(p.limitations) ? '<h4>Limitations</h4>' + md(p.limitations) : '') + warn + dl([['Incompatibilities', p.incompatibilities, true], ['Storage', p.storage, true]]);
    add('properties', 'Properties &amp; Effects', props, null);
    /* III. Ingredients */
    const ingHtml = lines.length ? '<ul class="pk-ings">' + lines.map((l, i) => { const href = o.ingHref ? o.ingHref(l.name) : null; return '<li><span class="pk-ingname">' + (href ? '<a href="' + esc(href) + '">' + esc(l.name) + '</a>' : esc(l.name)) + (has(l.quantity) ? ' <span class="pk-qty">× ' + esc(l.quantity) + (has(l.unit) ? ' ' + esc(l.unit) : '') + '</span>' : '') + '</span>' + (has(l.preparation) ? '<span class="pk-ingprep">' + esc(l.preparation) + '</span>' : '') + (has(l.role) ? '<span class="pk-ingrole">' + esc(l.role) + '</span>' : '') + (has(l.substitutes) ? '<span class="pk-ingsub">Substitutes: ' + esc(l.substitutes) + '</span>' : '') + '</li>'; }).join('') + '</ul>'
      : (has(p.ingredients) ? '<p class="pk-inglist">' + esc(p.ingredients) + '</p><p class="pk-small">The functions of these ingredients have not been documented.</p>' : '');
    add('ingredients', 'Ingredients &amp; Their Functions', ingHtml, 'ingredients');
    /* IV. Method */
    const SF = [['heat', 'Heat'], ['duration', 'Time'], ['colour', 'Expected colour'], ['consistency', 'Expected consistency'], ['reaction', 'Expected reaction']];
    const stir = (s) => has(s.stir_dir) || has(s.stir_count) ? [esc(s.stir_dir || ''), has(s.stir_count) ? esc(s.stir_count) + (/^\d+$/.test(String(s.stir_count).trim()) ? (String(s.stir_count).trim() === '1' ? ' stroke' : ' strokes') : '') : ''].filter(Boolean).join(', ') : '';
    const stepHtml = steps.length ? '<ol class="pk-stages">' + steps.map((s, i) => { const meta = SF.filter((k) => has(s[k[0]])).map((k) => '<div><dt>' + k[1] + '</dt><dd>' + esc(s[k[0]]) + '</dd></div>'); const st2 = stir(s); if (st2) meta.splice(has(s.heat) ? 1 : 0, 0, '<div><dt>Stirring</dt><dd>' + st2 + '</dd></div>'); return '<li class="pk-stage" id="stage-' + (i + 1) + '"><div class="pk-stagehead"><span class="pk-stagenum">Stage ' + roman(i + 1) + '</span>' + (has(s.title) ? '<span class="pk-stagetitle">— ' + esc(s.title) + '</span>' : '') + mark('method', i) + '</div><div class="pk-stagebody">' + (has(s.instruction) ? md(s.instruction) : '') + (meta.length ? '<dl class="pk-stagemeta">' + meta.join('') + '</dl>' : '') + (has(s.warning) ? '<p class="pk-stagewarn"><b>⚠ Warning:</b> ' + esc(s.warning) + '</p>' : '') + '</div></li>'; }).join('') + '</ol>'
      : (has(p.method || p.body) ? md(p.method || p.body) : '');
    add('method', 'Brewing Method', stepHtml ? stepHtml + (has(p.brew_time) ? '<p class="pk-small">Total brewing time: ' + esc(p.brew_time) + '</p>' : '') : '', 'method');
    /* V. Explanation */
    add('explanation', 'Alchemical Explanation', (has(p.explanation) ? md(p.explanation) : '') + (has(p.research_notes) ? '<h4>Research notes for apprentices</h4>' + md(p.research_notes) : ''), 'explanation');
    /* VI. Historical record */
    const h = histRow(p);
    const histBody = '<p class="pk-histline">' + '<span class="pk-hist ' + histCls(p) + '">' + esc(histLabel(p)) + '</span> ' + esc(h ? h[3] : '') + '</p>' + (has(p.hist_evidence) ? '<h4>Historical evidence</h4>' + md(p.hist_evidence) : '') + (has(p.history) ? '<h4>History</h4>' + md(p.history) : '') + (has(p.canon_refs) ? '<h4>Canon references</h4>' + md(p.canon_refs) : '');
    secs.push(['history', 'Historical Record &amp; Sources', histBody, 'history']);
    /* VII. Related */
    const R = o.related || {};
    const grp = (title, note, items) => items && items.length ? '<div class="pk-relgrp"><h4>' + title + '</h4>' + (note ? '<p class="pk-small">' + note + '</p>' : '') + '<ul class="pk-rel">' + items.join('') + '</ul></div>' : '';
    const relBody = grp('Shared ingredients', 'Found automatically from recorded ingredients. Sharing an ingredient does not mean the potions act alike.', (R.kin || []).map((k) => '<li><a href="' + esc(o.href(k.id)) + '">' + bottle(k.name, 'pk-mini') + '<span><b>' + esc(k.name) + '</b><small>Shares ' + esc(k.shared.join(', ')) + '</small></span></a></li>')) +
      grp('Similar effects', 'Connections recorded by Mistress Bellamy.', (R.effect || []).map((k) => '<li><a href="' + esc(o.href(k.id)) + '">' + bottle(k.name, 'pk-mini') + '<span><b>' + esc(k.name) + '</b>' + (has(k.note) ? '<small>' + esc(k.note) + '</small>' : '') + '</span></a>' + (k.tools || '') + '</li>')) +
      grp('Shared magical principles', 'Theoretical connections recorded by Mistress Bellamy.', (R.principle || []).map((k) => '<li><a href="' + esc(o.href(k.id)) + '">' + bottle(k.name, 'pk-mini') + '<span><b>' + esc(k.name) + '</b>' + (has(k.note) ? '<small>' + esc(k.note) + '</small>' : '') + '</span></a>' + (k.tools || '') + '</li>')) +
      grp('Lessons', '', (R.lessons || []).map((k) => '<li><a href="' + esc(k.href) + '"><span><b>' + esc(k.label) + '</b></span></a></li>')) +
      grp('In the Lexicon', '', (R.terms || []).map((k) => '<li><a href="' + esc(k.href) + '"><span><b>' + esc(k.label) + '</b></span></a></li>')) +
      grp('Research <i class="pk-privtag">private</i>', '', (R.research || []).map((k) => '<li><a href="' + esc(k.href) + '"><span><b>' + esc(k.label) + '</b><small>' + esc(k.kind || '') + '</small></span></a></li>')) + (R.tools || '');
    if (relBody) secs.push(['related', 'Related Knowledge', relBody, null]);

    const evLine = PARTS.filter((pt) => ev[pt[0]] && ev[pt[0]].status).map((pt) => '<span><b>' + esc(pt[1]) + ':</b> ' + esc((EVID.find((x) => x[0] === ev[pt[0]].status) || [0, ev[pt[0]].status])[1]) + '</span>');
    const lede = short(p.effect || p.description, 220);
    return '<article class="pk-ref' + (o.margin ? ' with-margin' : '') + '"><div class="pk-refmain">' +
      '<header class="pk-refhead">' + bottle(p.name, 'pk-refbottle') + '<div class="pk-refttl"><p class="pk-refkicker">' + esc(classesOf(p).join(' · ')) + '</p><h1>' + esc(p.name) + '</h1>' + (has(p.alt_names) ? '<p class="pk-alt">Also known as ' + esc(p.alt_names) + '</p>' : '') + (lede ? '<p class="pk-lede">' + esc(lede) + '</p>' : '') +
      '<div class="pk-strip">' + diff(p.difficulty) + '<span class="pk-stripitem" title="Canon status of the potion itself"><b>Canon status:</b> ' + esc(desig(p)) + '</span><span class="pk-stripitem"><b>1890:</b> <span class="pk-hist ' + histCls(p) + '">' + esc(histLabel(p)) + '</span></span>' + (o.headExtra || '') + '</div>' +
      (evLine.length ? '<p class="pk-evline"><span class="pk-evlab">Evidence</span>' + evLine.join('') + '</p>' : '') + '</div></header>' + (o.tools || '') +
      '<nav class="pk-toc" aria-label="Sections">' + secs.map((s, i) => '<a href="#" data-goto="sec-' + s[0] + '"' + (s[4] ? ' class="undoc"' : '') + '>' + roman(i + 1) + '. ' + s[1] + '</a>').join('') + '</nav>' +
      secs.map((s, i) => '<section class="pk-sec' + (s[4] ? ' undoc' : '') + '" id="sec-' + s[0] + '" data-sec="' + s[0] + '"><h2><span class="pk-secnum">' + roman(i + 1) + '.</span> ' + s[1] + mark(s[0]) + '</h2>' + (s[3] ? '<div class="pk-evid">' + seal(ev[s[3]], { owner: o.owner }) + (ev[s[3]] && has(ev[s[3]].note) ? '<span class="pk-evnote">' + esc(ev[s[3]].note) + '</span>' : '') + '</div>' : '') + s[2] + '</section>').join('') +
      (o.after || '') + '</div>' + (o.margin ? '<aside class="pk-margin" aria-label="Marginalia">' + o.margin + '</aside>' : '') + '</article>';
  }
  function wireReference(root) {
    root.addEventListener('click', (e) => { const a = e.target.closest('[data-goto]'); if (!a) return; e.preventDefault(); const t = document.getElementById(a.dataset.goto); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } });
  }
  /* Ingredient names of a record (structured lines, or the written list) */
  const ingNames = (y) => ((Array.isArray(y.ingredient_lines) && y.ingredient_lines.length) ? y.ingredient_lines.map((l) => l && l.name) : String(y.ingredients || '').split(/[,;\n]/).map((t) => t.replace(/\s+[x×]\s*[\d./]+.*$/i, ''))).map((n) => String(n || '').trim().toLowerCase()).filter(Boolean);
  const kinOf = (p, all, n) => { const mine = ingNames(p); return all.filter((y) => String(y.id) !== String(p.id)).map((y) => ({ id: y.id, name: y.name, shared: ingNames(y).filter((x) => mine.indexOf(x) >= 0) })).filter((r) => r.shared.length).sort((a, b) => b.shared.length - a.shared.length).slice(0, n || 8); };

  window.PotionKit = { CLASSES, DIFFS, HIST, DESIG, EVID, PARTS, bottle, diff, histTag, desTag, histLabel, histKey, histRow, desig, classesOf, primary, card, row, menu, wireMenus, mount, STD_GROUPS, STD_SORTS, short, esc, seal, reference, wireReference, ingNames, kinOf, roman };
})();
