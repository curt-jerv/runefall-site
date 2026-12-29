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
  const RF = window.RF; if (!RF || !document.getElementById('tree')) return;
  const S = RF.skills;
  const HEROES = {
    warrior: { name: 'Warrior', res: 'Swords, axes, maces & shields · Rage',
      text: 'Plate, steel and fury. Hold the line behind a shield, cleave through a horde, or call down the judgment of the Concord.' },
    ranger: { name: 'Ranger', res: 'Bows & crossbows · Stamina',
      text: "Death from the treeline. Volleys, traps and a hunter's patience. Strike from range and never let the pack close in." },
    mystic: { name: 'Mystic', res: 'Staves & wands · Mana',
      text: 'Fire, frost, storm and soul. Bend the broken leylines to your will, or bargain with the dead who walk them.' }
  };
  const $ = id => document.getElementById(id);
  const tip = $('tip');
  let cls = 'warrior', tree = S.groups.warrior[0], pinned = null;

  function classButtons() {
    $('classpick').innerHTML = '';
    Object.keys(HEROES).forEach(c => {
      const b = document.createElement('button'); b.textContent = HEROES[c].name; b.className = c === cls ? 'on' : '';
      b.onclick = () => { cls = c; tree = S.groups[c][0]; render(); }; $('classpick').appendChild(b);
    });
  }
  function render() {
    classButtons();
    const h = HEROES[cls];
    $('hero-img').src = 'assets/heroes/' + cls + '.jpg'; $('hero-img').alt = 'The ' + h.name + ', loading screen painting';
    $('hero-name').textContent = h.name; $('hero-res').textContent = h.res; $('hero-text').textContent = h.text;
    const tabs = $('treetabs'); tabs.innerHTML = '';
    S.groups[cls].forEach(t => {
      const b = document.createElement('button'); b.textContent = S.trees[t].name; b.className = t === tree ? 'on' : '';
      b.onclick = () => { tree = t; render(); }; tabs.appendChild(b);
    });
    drawTree();
  }
  const COL = 92, ROW = 86, TILE = 62;
  function drawTree() {
    hideTip();
    const T = S.trees[tree], cols = T.layout === 'sword' ? 5 : 3, rows = 6;
    const el = $('tree'); el.innerHTML = '';
    const W = (cols - 1) * COL + TILE, H = (rows - 1) * ROW + TILE;
    el.style.width = W + 'px'; el.style.height = H + 'px';
    const field = el.parentElement, avail = field.clientWidth - 82, k = Math.min(1, avail / W);
    el.style.transform = k < 1 ? 'scale(' + k + ')' : ''; el.style.transformOrigin = 'left top';
    el.style.marginLeft = k < 1 ? '0' : ''; field.style.height = k < 1 ? (H * k + 36) + 'px' : '';
    const pos = {}; T.nodes.forEach(n => pos[n.id] = [n.col * COL + TILE / 2, n.row * ROW + TILE / 2]);
    let svg = '<svg width="' + W + '" height="' + H + '">';
    T.nodes.forEach(n => (n.prereq || []).forEach(p => {
      if (!pos[p]) return; const [x1, y1] = pos[p], [x2, y2] = pos[n.id];
      svg += `<line x1="${x1 + 2}" y1="${y1 + 2}" x2="${x2 + 2}" y2="${y2 + 2}" stroke="#ffffff22" stroke-width="12"/>` +
             `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="10"/>` +
             `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2c2a27" stroke-width="4"/>`;
    }));
    el.innerHTML = svg + '</svg>';
    for (let r = 0; r < rows; r++) {
      const l = document.createElement('div'); l.className = 'rowlv'; l.style.top = (r * ROW + TILE / 2 - 10) + 'px';
      l.textContent = 'Lv ' + S.rowLevel[r]; el.appendChild(l);
    }
    T.nodes.forEach(n => {
      const t = document.createElement('div'); t.className = 'tile ' + (n.type === 'passive' ? 'passive' : 'active');
      t.style.left = n.col * COL + 'px'; t.style.top = n.row * ROW + 'px'; t.tabIndex = 0; t.setAttribute('role', 'button');
      t.setAttribute('aria-label', n.name);
      t.innerHTML = '<i style="--ic:url(assets/skills/' + n.id + '.png)"></i>';
      t.addEventListener('mouseenter', e => { if (!pinned) showTip(n, t); });
      t.addEventListener('mouseleave', () => { if (!pinned) hideTip(); });
      t.addEventListener('click', e => { e.stopPropagation(); if (pinned === t) { pinned = null; hideTip(); } else { pinned = t; showTip(n, t); } });
      t.addEventListener('focus', () => showTip(n, t)); t.addEventListener('blur', () => { if (!pinned) hideTip(); });
      el.appendChild(t);
    });
  }
  document.addEventListener('click', e => { if (pinned && !tip.contains(e.target)) { pinned = null; hideTip(); } });
  window.addEventListener('scroll', () => { if (!pinned) hideTip(); }, { passive: true });

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function showTip(n, tile) {
    const tp = S.tips[n.id] || {}, cols = [];
    if (S.wd[n.id]) cols.push(['Damage', S.wd[n.id].map(v => Math.round(v * 100) + '%')]);
    if (S.cost[n.id] && S.cost[n.id].some(v => v > 0)) cols.push([S.resource[cls], S.cost[n.id]]);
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
  render();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawTree, 150); });
})();
