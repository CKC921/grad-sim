/* S3 接通線路：旋轉方塊，讓電從左接到右
 * 接點用位元表示：1 上、2 右、4 下、8 左。順時針轉一次就是往左移一位 */
(function () {
  const turn = (bits, n) => { let b = bits; for (let i = 0; i < n % 4; i++) b = ((b << 1) | (b >> 3)) & 15; return b; };
  const STEP = [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]];

  // 先走出一條從左到右的路，再把每塊轉亂，所以一定有解
  function make(rng, level) {
    const cols = level ? 5 : 4;
    const rows = level ? 4 : 3;
    const int = (n) => Math.floor(rng() * n);
    const need = Array(cols * rows).fill(0);
    let y = int(rows);
    const from = y;
    for (let x = 0; x < cols; x++) {
      need[y * cols + x] |= 8;
      const to = int(rows);
      while (y !== to) {
        const d = y < to ? 1 : -1;
        need[y * cols + x] |= d > 0 ? 4 : 1;
        y += d;
        need[y * cols + x] |= d > 0 ? 1 : 4;
      }
      need[y * cols + x] |= 2;
    }
    const tiles = need.map((b) => { const base = b || (int(2) ? 5 : 3); return { base, answer: 0, rot: 1 + int(3) }; });
    const d = { cols, rows, from, to: y, tiles };
    if (flow(d, tiles.map((t) => t.rot)).done) tiles[from * cols].rot = (tiles[from * cols].rot + 1) % 4;
    return d;
  }
  // 電流到得了哪些方塊
  function flow(d, rots) {
    const bits = d.tiles.map((t, i) => turn(t.base, rots[i]));
    const on = new Set();
    const go = (i) => {
      if (on.has(i)) return;
      on.add(i);
      const x = i % d.cols;
      const y = (i - x) / d.cols;
      for (const [b, dx, dy, back] of STEP) {
        const [nx, ny] = [x + dx, y + dy];
        if (bits[i] & b && nx >= 0 && nx < d.cols && ny >= 0 && ny < d.rows && bits[ny * d.cols + nx] & back) go(ny * d.cols + nx);
      }
    };
    if (bits[d.from * d.cols] & 8) go(d.from * d.cols);
    const last = d.to * d.cols + d.cols - 1;
    return { on, done: on.has(last) && !!(bits[last] & 2) };
  }

  GS_MINI.add('S3', {
    time: 20, make, flow,
    icon: '<path d="M6 45h26v-22h28v44h28v-22h26" stroke="var(--progress)" stroke-width="8" fill="none"/><circle cx="8" cy="45" r="7" fill="var(--money)"/><circle cx="112" cy="45" r="7" fill="var(--money)"/>',
    sounds: { turn: (S, o) => S.hiss(o, 2200, 0, 0.05, 0.4, 1200, 3), power: (S, o) => S.tone(o, 110, 0, 0.4, 0.25, 'sawtooth', 440) },
    start(a) {
      const d = a.data;
      const size = 66;
      const [ox, oy] = [(360 - d.cols * size) / 2, (390 - d.rows * size) / 2];
      const s = Object.assign(a.s, { rots: d.tiles.map((t) => t.rot), at: d.from * d.cols });
      const port = (x, y) => `<i class="port" style="left:${x}px;top:${y}px"></i>`;
      a.el(port(ox - 14, oy + d.from * size + 23));
      a.el(port(ox + d.cols * size - 6, oy + d.to * size + 23));
      const line = { 1: 'M30 30V0', 2: 'M30 30H60', 4: 'M30 30V60', 8: 'M30 30H0' };
      const tiles = d.tiles.map((t, i) => a.btn({
        x: ox + (i % d.cols) * size + 3, y: oy + Math.floor(i / d.cols) * size + 3, w: size - 6, h: size - 6, cls: 'wire', label: `第 ${i + 1} 塊`,
        html: `<svg viewBox="0 0 60 60"><path d="${[1, 2, 4, 8].filter((b) => t.base & b).map((b) => line[b]).join('')}"/></svg>`
      }, () => { s.at = i; rotate(i); }));
      function draw() {
        const f = flow(d, s.rots);
        tiles.forEach((b, i) => {
          b.firstChild.style.transform = `rotate(${s.rots[i] * 90}deg)`;
          b.classList.toggle('live', f.on.has(i));
          b.classList.toggle('at', i === s.at);
        });
        return f;
      }
      function rotate(i) {
        s.rots[i] += 1;
        a.snd('turn');
        const f = draw();
        a.note(`通電 ${f.on.size} 塊`);
        if (!f.done) return;
        a.snd('power');
        a.end(a.left() >= a.limit * 0.3 ? 'perfect' : 'good');
      }
      const move = (dx, dy) => () => {
        const x = (s.at % d.cols) + dx;
        const y = Math.floor(s.at / d.cols) + dy;
        if (x >= 0 && x < d.cols && y >= 0 && y < d.rows) { s.at = y * d.cols + x; draw(); }
      };
      a.key('ArrowLeft', move(-1, 0)); a.key('ArrowRight', move(1, 0)); a.key('ArrowUp', move(0, -1)); a.key('ArrowDown', move(0, 1));
      a.key(' ', () => rotate(s.at));
      a.onTime(() => (flow(d, s.rots).on.size >= d.cols - 1 ? 'ok' : 'fail'));
      a.note('點方塊旋轉，從左邊的接頭開始接');
      draw();
    }
  });
})();
