// Runefall website v2: reveal on scroll, picture zoom, screenshots, and the heroes' skill trees (game data in data.js)
(function () {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .1 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // zoom any marked picture
  const lb = document.getElementById('lightbox');
  if (lb) {
    const lbImg = lb.querySelector('img');
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-zoom]');
      if (t) { lbImg.src = t.dataset.zoom || t.currentSrc || t.src; lbImg.alt = t.alt; lb.classList.add('on'); }
    });
    lb.addEventListener('click', () => lb.classList.remove('on'));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('on'); });
  }

  // real screenshots (assets/shots): the small picture on the page, the full one when tapped
  const SHOTS = [
    ['01_runeheart', 'The Runeheart Construct rises from the floor in front of the Mystic'],
    ['02_warrior_gear', "The Warrior's gear page, wearing the golden Wayfarer's Vigil set"],
    ['13_ranger_wolves', 'The Ranger puts an arrow into a wolf in the Dark Forest'],
    ['03_dreadwing', 'Dreadwing breathes fire in the Redridge Crater'],
    ['04_three_portals', 'Three portals on a bone bridge in the Infernal Depths'],
    ['05_molten_colossus', 'The Molten Colossus cracks the ground open with lava'],
    ['06_commander', 'The Frosthold Commander brings up a burst of ice'],
    ['07_thundrax', 'The Warrior fights Thundrax at the top of the Sky Bridge'],
    ['08_choose_your_hero', 'Choosing a hero at the campfire: Ranger, Warrior or Mystic'],
    ['09_meteor_shower', 'The Mystic calls a shower of meteors on a pack of demons'],
    ['11_ice_crash', 'The Warrior breaks the snow open with Ice Crash'],
    ['12_bone_bridge', 'The bone bridge to the red portal under the Demon Hold'],
    ['t1_skill_tree', "The Elementalist's skill tree on a phone"],
    ['t2_elementalist', 'The Mystic freezes the ground and strikes with lightning'],
    ['t3_seismic_slam', "The Warrior's Seismic Slam throws up a ring of stone"],
    ['t4_necromancer', 'The Mystic fights beside raised skeletons and a Bone Golem']
  ];
  const shots = document.getElementById('shots');
  if (shots) SHOTS.forEach(([f, alt]) => {
    const im = new Image(); im.loading = 'lazy'; im.alt = alt; im.dataset.zoom = 'assets/shots/' + f + '.jpg';
    if (f[0] === 't') im.className = 'tall';
    im.src = 'assets/shots/' + f + '_s.webp'; shots.appendChild(im);
  });

  // ---------------------------------------------------------------- heroes + skill trees
  // `art`: [picture id, its place, where the hero stands in it (0 left - 1 right), 1 = it has an upright one for phones].
  // The pictures are made by website/tools/build_v2_assets.py (HERO_ART there); the first one leads.
  const RF = window.RF; if (!RF || !document.querySelector('[data-heroes]')) return;
  const S = RF.skills;
  const HEROES = {
    warrior: { name: 'Warrior', res: 'Swords, axes, maces & shields · Rage',
      text: 'Plate, steel and fury. Hold the line behind a shield, cleave through a horde, or call down the judgment of the Concord.',
      art: [['canyon', 'Redridge Canyon', .66, 1], ['walls', 'Frosthold', .67], ['highlands', 'Barren Highlands', .5, 1], ['snow', 'Mountain Pass', .58], ['crypt', 'Dark Crypt', .58]] },
    ranger: { name: 'Ranger', res: 'Bows & crossbows · Stamina',
      text: "Death from the treeline. Volleys, traps and a hunter's patience. Strike from range and never let the pack close in.",
      art: [['peaks', 'Above the clouds', .68], ['fires', 'Dark Forest', .68, 1], ['pass', 'Mountain Pass', .44, 1], ['draw', 'The hunt', .42], ['forest', 'Dark Forest', .47, 1]] },
    mystic: { name: 'Mystic', res: 'Staves & wands · Mana',
      text: 'Fire, frost, storm and soul. Bend the broken leylines to your will, or bargain with the dead who walk them.',
      art: [['study', 'The ruined study', .47], ['ice', 'Against the dead', .62, 1], ['cave', 'Icy Cellar', .48], ['stare', 'The leylines answer', .5], ['summit', 'Icy Summit', .52, 1]] },
    shaman: { name: 'Shaman', res: 'Mauls, clubs & bows · Spirit', soon: 1,
      text: 'A shapeshifter who commands storm, earth and fire. Fight with the thunder in your maul, or take a spirit’s form and hunt as the beast.',
      art: [['thunderbird', 'The thunderbird', .63, 1], ['plain', 'The storm', .7, 1]] },
    bard: { name: 'Bard', res: 'Rapier & lute · Inspiration', soon: 1,
      text: 'Rapier and lute. Songs that quicken a friend and slow a foe, a duelist’s blade, and tall tales that even the dead believe.',
      art: [['tavern', 'The tavern', .52, 1]] },
    martial: { name: 'Martial Artist', res: 'Fists, feet & claws', soon: 1,
      text: 'No blade and no shield. Fists, feet and claws, and ink that comes alive.',
      art: [['tiger', 'Living ink', .68, 1]] }
  };
  const tip = document.getElementById('tip');
  const small = matchMedia('(max-width: 700px)'), draws = [];
  let pinned = null;
  const COL = 92, ROW = 86, TILE = 62;   // (set before the first tree is drawn)
  const make = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.appendChild(e); return e; };

  document.querySelectorAll('[data-heroes]').forEach(root => {
    const list = root.dataset.heroes.split(' ');
    let cls = list[0], open = 0, shot = 0;
    const pick = make('div', 'classpick', root), stage = make('div', 'stage', root), thumbs = make('div', 'stagepics', root),
      tabs = make('div', 'treetabs', root), trees = make('div', 'trees3', root), note = make('p', 'tree-note', root);
    const btns = list.map(c => { const b = make('button', '', pick, HEROES[c].name); b.type = 'button'; b.onclick = () => { cls = c; open = shot = 0; render(); }; return b; });
    const img = make('img', '', stage), words = make('div', 'stagewords', stage);

    function picture() {
      const h = HEROES[cls], a = h.art[shot], up = small.matches, base = 'assets/heroes/' + cls + '_' + a[0];
      img.src = base + (up && a[3] ? '_t.jpg' : '.jpg'); img.alt = 'The ' + h.name + ': ' + a[1];
      img.style.objectPosition = up && !a[3] ? Math.min(100, Math.max(0, (a[2] - .225) / .55 * 100)) + '% 50%' : '50% ' + (up ? 30 : 18) + '%';
      thumbs.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === shot); b.setAttribute('aria-pressed', i === shot); });
    }
    function render() {
      const h = HEROES[cls];
      btns.forEach((b, i) => { b.className = list[i] === cls ? 'on' : ''; b.setAttribute('aria-pressed', list[i] === cls); });
      words.textContent = '';
      if (h.soon) make('span', 'tag', words, 'Coming soon');
      make('h3', '', words, h.name); make('div', 'res', words, h.res); make('p', 'flavour', words, h.text);
      thumbs.textContent = ''; thumbs.hidden = h.art.length < 2;
      if (h.art.length > 1) h.art.forEach((a, i) => {
        const b = make('button', '', thumbs); b.type = 'button'; b.onclick = () => { shot = i; picture(); };
        const t = make('img', '', b); t.loading = 'lazy'; t.alt = ''; t.src = 'assets/heroes/' + cls + '_' + a[0] + '_s.webp'; make('span', '', b, a[1]);
      });
      picture();
      const g = S.groups[cls] || [];
      tabs.textContent = ''; trees.textContent = ''; tabs.hidden = trees.hidden = !g.length;
      g.forEach((t, i) => { const b = make('button', i === open ? 'on' : '', tabs, S.trees[t].name); b.type = 'button'; b.onclick = () => { open = i; mark(); draw(); }; });
      const wide = g.map(t => S.trees[t].nodes.some(n => n.col > 2) ? 5 : 3);
      trees.style.setProperty('--cols', wide.map((w, i) => (w === 5 ? 1.5 : 1) + (i ? 0 : .12) + 'fr').join(' '));
      g.forEach(t => { const box = make('div', 'treebox', trees); make('h4', '', box, S.trees[t].name); make('div', 'tree', make('div', 'treefield', box)); });
      note.textContent = !g.length ? 'The skills of the ' + h.name + ' are still being shaped.'
        : 'Hover a skill (or tap it on a phone) to read its ranks, just as in the game’s skill tree.' + (h.soon ? ' These trees are still in the making and may change.' : '');
      mark(); draw();
    }
    function mark() {
      tabs.querySelectorAll('button').forEach((b, i) => b.className = i === open ? 'on' : '');
      trees.querySelectorAll('.treebox').forEach((b, i) => b.classList.toggle('on', i === open));
    }
    function draw() {
      pinned = null; hideTip();
      trees.querySelectorAll('.tree').forEach((el, i) => { if (el.parentElement.clientWidth) drawTree(el, S.groups[cls][i], cls); });
    }
    render(); draws.push(draw);
    small.addEventListener('change', picture);
  });

    function drawTree(el, tree, cls) {
    const T = S.trees[tree], cols = T.nodes.some(n => n.col > 2) ? 5 : 3, rows = 6;
    const W = (cols - 1) * COL + TILE, H = (rows - 1) * ROW + TILE;
    el.style.width = W + 'px'; el.style.height = H + 'px';
    const field = el.parentElement, cs = getComputedStyle(field), pad = parseFloat(cs.paddingLeft), avail = field.clientWidth - pad - parseFloat(cs.paddingRight), k = Math.min(1, avail / W);
    el.style.transform = 'scale(' + k + ')'; el.style.transformOrigin = 'left top';
    el.style.marginLeft = Math.max(0, (avail - W * k) / 2) + 'px'; field.style.height = H * k + 40 + 'px';
    const pos = {}; T.nodes.forEach(n => pos[n.id] = [n.col * COL + TILE / 2, n.row * ROW + TILE / 2]);
    let svg = '<svg width="' + W + '" height="' + H + '">';
    T.nodes.forEach(n => (n.prereq || []).forEach(p => {
      if (!pos[p]) return; const [x1, y1] = pos[p], [x2, y2] = pos[n.id];
      svg += `<line x1="${x1 + 2}" y1="${y1 + 2}" x2="${x2 + 2}" y2="${y2 + 2}" stroke="#ffffff22" stroke-width="12"/>` +
             `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="10"/>` +
             `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2c2a27" stroke-width="4"/>`;
    }));
    el.innerHTML = svg + '</svg>';
    field.querySelectorAll('.rowlv').forEach(l => l.remove());
    for (let r = 0; r < rows; r++) make('div', 'rowlv', field, 'Lv ' + S.rowLevel[r]).style.top = (20 + (r * ROW + TILE / 2) * k - 10) + 'px';
    T.nodes.forEach(n => {
      const t = make('div', 'tile ' + (n.type === 'passive' ? 'passive' : 'active'), el);
      t.style.left = n.col * COL + 'px'; t.style.top = n.row * ROW + 'px'; t.tabIndex = 0; t.setAttribute('role', 'button');
      t.setAttribute('aria-label', n.name);
      t.innerHTML = '<i style="--ic:url(assets/skills/' + n.id + '.png)"></i>';
      t.addEventListener('mouseenter', () => { if (!pinned) showTip(n, t, cls); });
      t.addEventListener('mouseleave', () => { if (!pinned) hideTip(); });
      t.addEventListener('click', e => { e.stopPropagation(); if (pinned === t) { pinned = null; hideTip(); } else { pinned = t; showTip(n, t, cls); } });
      t.addEventListener('focus', () => showTip(n, t, cls)); t.addEventListener('blur', () => { if (!pinned) hideTip(); });
    });
  }
  document.addEventListener('click', e => { if (pinned && !tip.contains(e.target)) { pinned = null; hideTip(); } });
  window.addEventListener('scroll', () => { if (!pinned) hideTip(); }, { passive: true });

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function showTip(n, tile, cls) {
    const tp = S.tips[n.id] || {}, cols = [];
    if (S.wd[n.id]) cols.push(['Damage', S.wd[n.id].map(v => Math.round(v * 100) + '%')]);
    if (S.cost[n.id] && S.cost[n.id].some(v => v > 0)) cols.push([S.trees.templar.nodes.some(x => x.id === n.id) ? 'Conviction' : S.resource[cls], S.cost[n.id]]);
    if (tp.cooldown_by_rank) cols.push(['Cooldown', tp.cooldown_by_rank.map(v => v ? (Math.round(v * 100) / 100) + 's' : '-')]);
    (tp.stats || []).forEach(st => cols.push([st.label, st.by_rank]));
    let h = '<h4>' + esc(n.name) + '</h4><div class="kind">' + (n.type === 'passive' ? 'Passive' : 'Active skill') + ' · Requires level ' + n.reqLevel + '</div>';
    if (tp.desc || n.desc) h += '<p class="d">' + esc(tp.desc || n.desc) + '</p>';
    if (tp.fx) h += '<p class="fx">' + esc(tp.fx) + '</p>';
    if (cols.length) {
      h += '<table><tr><th>Rank</th>' + cols.map(c => '<th>' + esc(c[0]) + '</th>').join('') + '</tr>';
      for (let r = 0; r < 10; r++) h += '<tr><td>' + (r + 1) + '</td>' + cols.map(c => '<td>' + esc(c[1][r] ?? '') + '</td>').join('') + '</tr>';
      h += '</table>';
      if (S.wd[n.id]) h += '<div class="note">Damage: a share of your weapon\'s damage' + (tp.per ? ', ' + esc(tp.per) : '') + '.</div>';
    }
    h += '<div class="close">Tap anywhere to close</div>';
    tip.innerHTML = h; tip.classList.add('on');
    const r = tile.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, vw = innerWidth, vh = innerHeight;
    let x = r.right + 14, y = r.top + r.height / 2 - th / 2;
    if (x + tw > vw - 8) x = r.left - tw - 14;
    if (x < 8) { x = Math.max(8, (vw - tw) / 2); y = r.bottom + 10; if (y + th > vh - 8) y = r.top - th - 10; }
    y = Math.min(Math.max(8, y), vh - th - 8);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    document.querySelectorAll('.tile.sel').forEach(t => t.classList.remove('sel')); tile.classList.add('sel');
  }
  function hideTip() { tip.classList.remove('on'); document.querySelectorAll('.tile.sel').forEach(t => t.classList.remove('sel')); }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => draws.forEach(d => d()), 150); });
})();
