// The Infernal Depths' Expedition Map, as the game draws it (MenusDepths.cs), to walk on the page: pick one of three portals a floor, down to the
// Guardian. Pictures and places come from the game by website/tools/build_v2_assets.py (map): assets/map, mapdata.js.
(function () {
  const D = window.RFMAP, NS = 'http://www.w3.org/2000/svg'; if (!D) return;
  const upright = matchMedia('(max-width: 800px)');
  const el = (t, a, p, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt !== undefined) e.textContent = txt; if (p) p.appendChild(e); return e; };
  const pic = (p, f, x, y, w, h, a) => el('image', Object.assign({ href: 'assets/map/' + f + '.webp', x, y, width: w, height: h, preserveAspectRatio: 'none' }, a), p);

  document.querySelectorAll('[data-expedition]').forEach(root => {
    const svg = el('svg', { role: 'group', 'aria-label': 'The Expedition Map: choose a portal on each floor' }, root);
    const foot = document.createElement('div'); foot.className = 'expfoot'; foot.setAttribute('aria-live', 'polite'); root.appendChild(foot);
    let first, floors, walk, run;   // first = this stretch's top floor; floors = its rooms; walk = the room taken on each; run = every trial of the expedition

    function roll(n) { const pool = D.mods.map((_, i) => i), r = []; while (r.length < n) r.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); return r; }
    function stretch(at) {
      first = at; walk = at === 1 ? [0] : [];
      floors = [at === 1 ? [-1] : roll(3), roll(3), roll(3), roll(3), ['G']];
    }
    function restart() { run = []; stretch(1); }
    restart();
    // (it opens on the way: two floors down already, so the page shows what a walked map looks like)
    floors = [[-1], [1, 6, 4], [3, 7, 5], [2, 0, 7], ['G']]; take(1); take(2);

    function take(i) { const f = walk.length; walk.push(i); if (floors[f][i] !== 'G') run.push(floors[f][i]); }
    function go(i) { take(i); draw(); const n = svg.querySelector('.room.next'); if (n) n.focus({ preventScroll: true }); }

    function draw() {
      const P = upright.matches ? D.tall : D.wide, tall = P === D.tall, g = P.g, cur = walk.length - 1;
      svg.textContent = ''; svg.setAttribute('viewBox', `22 22 ${P.w - 44} ${P.h - 44}`);
      el('image', { href: 'assets/map/' + (tall ? 'tall' : 'wide') + (first === 1 ? '_first' : '') + '.jpg', width: P.w, height: P.h }, svg);
      const spot = (f, i) => P.p[f][floors[f].length === 1 && P.p[f].length === 3 ? 1 : i];
      // the way walked, laid along the drawing's own bone links
      const ways = []; if (first > 1 && walk.length) ways.push([0, [P.w / 2, -60 * g], 0, spot(0, walk[0]), walk[0]]);
      for (let f = 0; f < cur; f++) ways.push([f + 1, spot(f, walk[f]), walk[f], spot(f + 1, walk[f + 1]), walk[f + 1]]);
      const clear = (q, c, r) => Math.hypot(q[0] - c[0], (q[1] - c[1]) / .62) > r;
      const inside = (q, c) => ((q[0] - c[0]) / (47 * g)) ** 2 + ((q[1] - c[1] + 42 * g) / (58 * g)) ** 2 < 1;
      ways.forEach(([n, a, i, b, j]) => {
        const k = ((n * 7 + i * 3 + j * 5) % 5) * .05 - .1, m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k];
        const ra = n ? 40 * g : 0, rb = n === 4 ? 78 * g : 40 * g; let d = '', on = false;
        for (let s = 0; s <= 48; s++) {
          const t = s / 48, u = 1 - t, q = [0, 1].map(c => a[c] * u * u + m[c] * 2 * u * t + b[c] * t * t);
          let free = clear(q, a, ra) && clear(q, b, rb);
          for (let f = Math.max(0, n - 1); free && f <= n && f < 4; f++) free = !floors[f].some((_, c) => inside(q, spot(f, c)));
          if (free) d += (on ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); on = free;
        }
        [['#120705', 15], ['#8e1a0e', 10.5], ['#e8c070', 4.4]].forEach(([c, w]) => el('path', { d, stroke: c, 'stroke-width': w * g, fill: 'none', 'stroke-linejoin': 'round' }, svg));
      });
      const size = tall ? 33 : 26;
      floors.forEach((rooms, f) => {
        const next = f === cur + 1, past = f < cur || (f === cur);
        rooms.forEach((m, i) => {
          const [x, y] = spot(f, i), here = f === cur && walk[f] === i, cold = past && walk[f] !== i, lord = m === 'G';
          const name = lord ? 'Guardian' : m < 0 ? 'The way in' : D.mods[m].n;
          const r = el('g', { class: 'room' + (next ? ' next' : '') + (cold ? ' cold' : '') }, svg);
          if (next) {
            r.setAttribute('role', 'button'); r.setAttribute('tabindex', 0);
            r.setAttribute('aria-label', `Floor ${first + f}: ${name}` + (lord ? '' : `. ${D.mods[m].d}. Reward: ${D.mods[m].g}`));
            r.onclick = () => go(i); r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(i); } };
            r.onmouseenter = r.onfocus = () => tell(f, i); r.onmouseleave = () => tell();
          }
          if (lord) {
            el('circle', { cx: x, cy: y - 22 * g, r: 74 * g, fill: '#17100c', stroke: '#0a0706', 'stroke-width': 6 * g }, r);
            el('circle', { cx: x, cy: y - 22 * g, r: 69 * g, fill: 'none', stroke: here ? '#ffd27a' : next ? '#e9dcc0' : '#a08a66', 'stroke-width': 3.4 * g, class: 'rim' }, r);
            el('circle', { cx: x, cy: y - 22 * g, r: 61 * g, fill: 'none', stroke: '#6e1a10', 'stroke-width': 2 * g }, r);
            pic(r, 'guardian', x - 48 * g, y - 70 * g, 96 * g, 96 * g, { class: 'lordsign' });
          } else {
            if (here || next) pic(r, 'ring', x - 64 * g, y - 122 * g, 128 * g, 160 * g, { class: 'ring' + (here ? ' here' : '') });
            if (!cold) pic(r, m < 0 ? 'fill_surge' : 'fill_' + D.mods[m].s, x - 30 * g, y - 83 * g, 60 * g, 82 * g);
            if (m >= 0) pic(r, 'sign_' + D.mods[m].s, x - 25 * g, y - 67 * g, 50 * g, 50 * g, { class: 'sign' });
          }
          const ink = lord ? '#e8a070' : m < 0 ? '#e9c98a' : cold ? '#a2947e' : D.mods[m].c, words = name.toUpperCase();
          if (m === -1 && here) { /* YOU says it */ }
          else if (tall) el('text', { x, y: y + (lord ? 96 : 44) * g, 'text-anchor': 'middle', fill: ink, 'font-size': lord ? size * 1.3 : size * (words.length > 12 ? .8 : .92) }, r, words);
          else el('text', { x: x + (lord ? 96 : 54) * g, y: y - (lord ? 14 : 55) * g, fill: ink, 'font-size': lord ? size * 1.25 : size }, r, words);
          if (here) el('text', { x, y: y + (lord ? 82 : 15) * g, 'text-anchor': 'middle', fill: '#fff6e0', 'font-size': size * 1.2, class: 'you' }, r, 'YOU');
        });
        const ys = rooms.reduce((s, _, i) => s + spot(f, i)[1], 0) / rooms.length;
        el('text', { x: tall ? 40 : 110, y: ys - (tall ? (f === 4 ? 122 : 106) : 34) * g, fill: f === cur ? '#f0d493' : f < cur ? '#8f8370' : '#c9bb9c', 'font-size': size * 1.08 }, svg, 'FLOOR ' + (first + f));
      });
      tell();
    }

    function tell(f, i) {
      const cur = walk.length - 1, done = cur === 4; foot.textContent = '';
      const line = (c, t, col) => { const e = document.createElement('div'); e.className = c; e.textContent = t; if (col) e.style.color = col; foot.appendChild(e); return e; };
      const btn = (t, fn, c) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = 'expbtn ' + (c || ''); b.onclick = fn; return b; };
      if (f !== undefined && floors[f][i] !== 'G') {
        const m = D.mods[floors[f][i]]; line('expname', `Floor ${first + f}: ${m.n}`, m.c); line('expdanger', m.d); line('expgain', 'Reward: ' + m.g);
      } else if (done) {
        line('expname', 'The Guardian of floor ' + (first + 4) + ' has fallen', '#e8a070');
        const r = line('expchoice', ''); r.append(btn('Ascend with your loot', () => { restart(); draw(); }, 'blue'), btn('Go deeper', () => { stretch(first + 5); draw(); }, 'red'));
      } else if (f !== undefined || cur === 3) {
        line('expname', `Floor ${first + 4}: the Guardian`, '#e8a070'); line('expdanger', 'Carries every trial taken on floors ' + first + ' to ' + (first + 3)); line('expgain', 'The way home opens here');
      } else {
        line('expname', 'Choose your portal to floor ' + (first + cur + 1), '#f0d493'); line('expdanger', 'Tap one of the three lit portals to walk on.');
      }
      const bag = line('exprun', ''), had = run.filter(m => m >= 0), count = {};
      had.forEach(m => count[m] = (count[m] || 0) + 1);
      bag.append(had.length ? 'Yours for the run: ' : 'No rewards yet.');
      Object.keys(count).forEach(m => { const s = document.createElement('span'); s.style.color = D.mods[m].c; s.textContent = D.mods[m].g + (count[m] > 1 ? ' ×' + count[m] : ''); bag.appendChild(s); });
      if (had.length) bag.appendChild(btn('Start again', () => { restart(); draw(); }, 'plain'));
    }
    draw(); upright.addEventListener('change', draw);
  });
})();
