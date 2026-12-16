/* =====================================================================
   POTION KIT — shared by every Apothecary view
   (the apprentice portal, Amara's Apothecary in the Command Centre and the
   guest view). One set of bottle illustrations, labels, cards and filters,
   so the three read alike while showing different amounts of detail.
   It only draws what it is given: it never fetches records itself, so what
   each login may see is decided by the database, not here.
===================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CLASSES = ['Draught', 'Elixir', 'Antidote', 'Poison', 'Philtre', 'Salve', 'Tonic', 'Other'];
  const DIFFS = ['Beginner', 'Intermediate', 'Advanced', 'Master'];
  /* Historical availability in 1890. Kept separate from canon status. */
  const HIST = [
    ['Confirmed', 'Confirmed by 1890', 'ok', 'Canon places this potion in use by 1890.'],
    ['Lore-compatible', 'Lore-compatible · unconfirmed', 'warn', 'Nothing in canon rules it out in 1890, but nothing confirms it either.'],
    ['Optional', 'Later lore · optional', '', 'Canon records it later; using it in 1890 is a choice.'],
    ['', 'Not yet determined', 'none', 'No historical status has been recorded.']
  ];
  const DESIG = [['Canon', 'Canon', 'From the books and official sources.'], ['Theory', 'Theory', 'Mistress Bellamy’s reasoned reconstruction.'], ['Original', 'Original', 'Made for this roleplay.']];

  const histKey = (p) => { const t = (p && p.tier) || ''; return HIST.some((h) => h[0] === t) ? t : (t ? 'other:' + t : ''); };
  const histLabel = (p) => { const k = histKey(p); const h = HIST.find((x) => x[0] === k); return h ? h[1] : String(p.tier); };
  const histCls = (p) => { const h = HIST.find((x) => x[0] === histKey(p)); return h ? h[2] : ''; };
  const desig = (p) => (p && p.designation) || (p && p.origin === 'Custom' ? 'Original' : 'Canon');
  const primary = (p) => (CLASSES.indexOf(p.category) >= 0 ? p.category : 'Other');
  const classesOf = (p) => { const out = [primary(p)]; (p.secondary_classes || []).forEach((c) => { if (CLASSES.indexOf(c) >= 0 && out.indexOf(c) < 0) out.push(c); }); return out; };
  const diffOf = (p) => (DIFFS.indexOf(p.difficulty) >= 0 ? p.difficulty : '');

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
  const histTag = (p) => '<span class="pk-tag hist ' + histCls(p) + '" title="Historical status in 1890">' + esc(histLabel(p)) + '</span>';
  const desTag = (p) => '<span class="pk-tag des-' + esc(desig(p).toLowerCase()) + '" title="Canon status">' + esc(desig(p)) + '</span>';
  const short = (t, n) => { const s = String(t || '').replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };

  /* A potion card. o: { href, extra (html under the meta row), actions (html), flags (html) } */
  function card(p, o) {
    o = o || {};
    const cl = classesOf(p);
    const text = short(p.description || p.effect || p.purpose, 150);
    return '<article class="pk-card" data-id="' + esc(p.id) + '"><a class="pk-main" href="' + esc(o.href) + '">' + bottle(p.name) +
      '<span class="pk-body"><span class="pk-cls">' + esc(cl.join(' · ')) + '</span><span class="pk-name">' + esc(p.name) + '</span>' +
      (text ? '<span class="pk-desc">' + esc(text) + '</span>' : '<span class="pk-desc none">No description recorded.</span>') +
      '<span class="pk-meta">' + diff(p.difficulty) + histTag(p) + desTag(p) + '</span>' + (o.flags ? '<span class="pk-flags">' + o.flags + '</span>' : '') + '</span></a>' +
      (o.extra || '') + (o.actions ? '<div class="pk-actions">' + o.actions + '</div>' : '') + '</article>';
  }

  /* ---------------- filters ----------------
     groups: [{ key, label, options: [[value, label]], test(p, value) }]
     Counts for each choice are worked out against every other active filter
     and the search, so a number always equals what clicking it would show. */
  const STD_GROUPS = () => [
    { key: 'cls', label: 'Classification', options: CLASSES.map((c) => [c, c]), test: (p, v) => classesOf(p).indexOf(v) >= 0 },
    { key: 'diff', label: 'Difficulty', options: DIFFS.map((d) => [d, d]).concat([['', 'Not set']]), test: (p, v) => diffOf(p) === v },
    { key: 'hist', label: 'Historical status (1890)', options: HIST.map((h) => [h[0], h[1]]), test: (p, v) => histKey(p) === v },
    { key: 'des', label: 'Canon status', options: DESIG.map((d) => [d[0], d[1]]), test: (p, v) => desig(p) === v }
  ];
  const searchText = (p) => [p.name, p.alt_names, p.category, (p.secondary_classes || []).join(' '), p.effect, p.description, p.purpose, p.ingredients].join(' ').toLowerCase();

  function mount(o) {
    /* o: { root, items, groups, state, render(list) -> html, noun: ['potion','potions'], placeholder } */
    const st = o.state; st.q = st.q || ''; o.groups.forEach((g) => { if (!(g.key in st)) st[g.key] = null; });
    const root = o.root;
    const noun = o.noun || ['potion', 'potions'];
    const passes = (p, skip) => (!st.q || searchText(p).indexOf(st.q.toLowerCase()) >= 0) && o.groups.every((g) => g.key === skip || st[g.key] === null || g.test(p, st[g.key]));
    root.innerHTML = '<div class="pk-filters" role="search"><div class="pk-searchrow"><input type="search" class="pk-q" placeholder="' + esc(o.placeholder || 'Search by name, effect or ingredient') + '" aria-label="Search" value="' + esc(st.q) + '"><button type="button" class="pk-clear">Clear filters</button></div>' +
      o.groups.map((g) => '<div class="pk-group" data-g="' + g.key + '"><span class="pk-glabel" id="pkl-' + g.key + '">' + esc(g.label) + '</span><div class="pk-chips" role="group" aria-labelledby="pkl-' + g.key + '"></div></div>').join('') +
      '</div><p class="pk-count" aria-live="polite"></p><div class="pk-results"></div>';
    const draw = () => {
      o.groups.forEach((g) => {
        const base = o.items.filter((p) => passes(p, g.key));
        const chips = [['__all', 'All', base.length]].concat(g.options.map((op) => [op[0], op[1], base.filter((p) => g.test(p, op[0])).length]))
          .filter((c) => c[0] === '__all' || c[2] > 0 || o.items.some((p) => g.test(p, c[0])) || st[g.key] === c[0] || g.showEmpty);
        $(root, '[data-g="' + g.key + '"] .pk-chips').innerHTML = chips.map((c) => { const on = c[0] === '__all' ? st[g.key] === null : st[g.key] === c[0]; return '<button type="button" data-v="' + esc(c[0]) + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + esc(c[1]) + ' <span class="n">' + c[2] + '</span></button>'; }).join('');
      });
      const list = o.items.filter((p) => passes(p));
      const active = !!st.q || o.groups.some((g) => st[g.key] !== null);
      $(root, '.pk-count').textContent = active ? 'Showing ' + list.length + ' of ' + o.items.length + ' ' + (o.items.length === 1 ? noun[0] : noun[1]) + '.' : o.items.length + ' ' + (o.items.length === 1 ? noun[0] : noun[1]) + '.';
      $(root, '.pk-clear').hidden = !active;
      $(root, '.pk-results').innerHTML = list.length ? o.render(list) : '<div class="pk-empty"><p><b>Nothing matches ' + (active ? 'these filters' : 'yet') + '.</b></p>' + (active ? '<p>Try another choice, or <button type="button" class="pk-clear2">clear every filter</button>.</p>' : '<p>' + esc(o.emptyText || 'No entries yet.') + '</p>') + '</div>';
      if (o.after) o.after(list);
    };
    root.addEventListener('click', (e) => {
      const b = e.target.closest('.pk-chips button');
      if (b) { const g = b.closest('[data-g]').dataset.g, v = b.dataset.v; st[g] = v === '__all' ? null : v; draw(); return; }
      if (e.target.closest('.pk-clear, .pk-clear2')) { st.q = ''; $(root, '.pk-q').value = ''; o.groups.forEach((g) => { st[g.key] = null; }); draw(); }
    });
    $(root, '.pk-q').addEventListener('input', (e) => { st.q = e.target.value.trim(); draw(); });
    draw();
    return { redraw: draw };
  }
  function $(r, s) { return r.querySelector(s); }

  window.PotionKit = { CLASSES, DIFFS, HIST, DESIG, bottle, diff, histTag, desTag, histLabel, histKey, desig, classesOf, primary, card, mount, STD_GROUPS, short, esc };
})();
