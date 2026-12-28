/* C23 投影片排版：圖文方塊往下掉，左右移動，排滿一行就清掉 */
GS_MINI.add('C23', {
  time: 32,
  icon: '<rect x="26" y="4" width="68" height="82" fill="var(--raised)"/><path d="M28 64h20v20H28zM48 64h20v20H48zM28 44h20v20H28z" fill="var(--sanity)"/><path d="M70 14h20v40H70z" fill="var(--copper)"/><path d="M80 58v10m-6-6l6 8 6-8" stroke="var(--silk)" stroke-width="4" fill="none"/>',
  sounds: { land: (S, o) => S.tone(o, 170, 0, 0.07, 0.3, 'triangle', 120), row: (S, o) => [523, 659, 784].forEach((f, i) => S.tone(o, f, i * 0.05, 0.12, 0.2, 'triangle')) },
  // 5 欄。方塊都很小，先排一輪確定排得滿
  make(rng) {
    const kinds = [];
    while (kinds.length < 40) { const k = Math.floor(rng() * 5); if (k !== kinds[kinds.length - 1]) kinds.push(k); }
    return { cols: 5, rows: 9, goal: 3, kinds };
  },
  start(a) {
    const { cols, rows, goal, kinds } = a.data;
    const SHAPE = GS_MINI.games.C23.shapes;
    const COLOR = ['#e39a52', '#6fb7d9', '#a6d874', '#e58fb0', '#d9c15a'];
    const NAME = ['圖', '文', '表', '標', '註'];
    const cell = 35;
    const s = Object.assign(a.s, { grid: Array.from({ length: rows }, () => Array(cols).fill(null)), n: 0, lines: 0, turn: 0, x: 0, y: 0, fall: 0 });
    const layer = a.svg(`<rect x="8" y="4" width="${cols * cell + 4}" height="${rows * cell + 4}" fill="#f2efe2"/><g class="grid23"></g><text x="276" y="36" text-anchor="middle" font-size="18" fill="var(--silk)">下一塊</text><g class="next23" transform="translate(236 52)"></g>`);
    const [gridEl, nextEl] = ['.grid23', '.next23'].map((q) => layer.querySelector(q));
    const cells = (k, turn) => { let c = SHAPE[k]; for (let i = 0; i < turn; i++) c = c.map(([x, y]) => [-y, x]); const [mx, my] = [Math.min(...c.map((p) => p[0])), Math.min(...c.map((p) => p[1]))]; return c.map(([x, y]) => [x - mx, y - my]); };
    s.cells = cells;
    const fits = (x, y, turn) => cells(kinds[s.n], turn).every(([p, q]) => x + p >= 0 && x + p < cols && y + q < rows && (y + q < 0 || !s.grid[y + q][x + p]));
    const tile = (x, y, k, dim) => `<g transform="translate(${10 + x * cell} ${6 + y * cell})" opacity="${dim || 1}"><rect width="${cell - 2}" height="${cell - 2}" rx="4" fill="${COLOR[k]}"/><text x="${cell / 2 - 1}" y="24" text-anchor="middle" font-size="18" fill="#1d1206">${NAME[k]}</text></g>`;
    function draw() {
      const k = kinds[s.n];
      let low = s.y;
      while (fits(s.x, low + 1, s.turn)) low += 1;
      gridEl.innerHTML = s.grid.map((r, y) => r.map((v, x) => (v ? tile(x, y, v - 1) : '')).join('')).join('') + cells(k, s.turn).map(([p, q]) => tile(s.x + p, low + q, k, 0.25) + tile(s.x + p, s.y + q, k)).join('');
      nextEl.innerHTML = cells(kinds[s.n + 1], 0).map(([p, q]) => tile(p, q, kinds[s.n + 1])).join('');
      a.note(`排滿 ${s.lines} 行，目標 ${goal} 行`);
    }
    function spawn() {
      Object.assign(s, { turn: 0, x: 1, y: 0, fall: 0 });
      if (!fits(s.x, s.y, 0)) return a.end(s.lines >= goal - 1 ? 'ok' : 'fail');
      draw();
    }
    function lock() {
      const k = kinds[s.n];
      cells(k, s.turn).forEach(([p, q]) => { s.grid[s.y + q][s.x + p] = k + 1; });
      const full = s.grid.filter((r) => r.every(Boolean)).length;
      s.grid = s.grid.filter((r) => !r.every(Boolean));
      while (s.grid.length < rows) s.grid.unshift(Array(cols).fill(null));
      a.snd('land');
      if (full) { s.lines += full; a.snd('row'); a.hit(); }
      s.n += 1;
      if (s.lines >= goal) return a.end(a.spare(0.25) ? 'perfect' : 'good');
      spawn();
    }
    const move = (dx) => () => { if (fits(s.x + dx, s.y, s.turn)) { s.x += dx; draw(); } };
    const spin = () => { const t = (s.turn + 1) % 4; for (const d of [0, -1, 1, -2]) if (fits(s.x + d, s.y, t)) { s.turn = t; s.x += d; return draw(); } };
    const drop = () => { while (fits(s.x, s.y + 1, s.turn)) s.y += 1; lock(); };
    const key = (x, y, html, k, f) => a.btn({ x, y, w: 80, h: 58, cls: 'pad23', html, key: k, show: false }, f);
    key(194, 208, '<b>轉</b>', 'ArrowUp', spin);
    key(278, 208, '<b>放下</b>', ' ', drop);
    a.key('ArrowDown', drop);
    key(194, 270, '<b>←</b>', 'ArrowLeft', move(-1));
    key(278, 270, '<b>→</b>', 'ArrowRight', move(1));
    a.tick((dt) => {
      s.fall += dt * (1.5 + a.level * 0.4);
      if (s.fall < 1) return;
      s.fall = 0;
      if (fits(s.x, s.y + 1, s.turn)) { s.y += 1; draw(); } else lock();
    });
    a.onTime(() => (s.lines >= goal - 1 ? 'ok' : 'fail'));
    spawn();
  },
  shapes: [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]]]
});
