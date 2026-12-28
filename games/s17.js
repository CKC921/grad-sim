/* S17 塗散熱膏：把晶片塗滿，不要塗到外面 */
GS_MINI.add('S17', {
  time: 24,
  icon: '<rect x="28" y="12" width="64" height="64" fill="var(--raised)" stroke="var(--silk)" stroke-width="4"/><path d="M36 22h46q6 9-4 12H40q-8 6 2 11h38" stroke="#cfd8d6" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M84 50l18 26" stroke="var(--copper)" stroke-width="9"/>',
  start(a) {
    const [X, Y, CELL, N, R] = [70, 86, 10, 22, 19];
    const s = Object.assign(a.s, { x: X + 24, y: Y + 24, done: 0, out: 0, pen: false });
    const layer = a.svg(`<rect width="360" height="400" fill="#1c4a38"/><g stroke="#c9a24a" stroke-width="4">${[...Array(11).keys()].map((i) => `<path d="M${80 + i * 20} 60v276M44 ${96 + i * 20}h272"/>`).join('')}</g><rect x="${X - 14}" y="${Y - 14}" width="248" height="248" rx="6" fill="#2a2f33"/><rect x="${X}" y="${Y}" width="220" height="220" fill="#7d8a90"/><g class="paint17"></g><rect x="${X}" y="${Y}" width="220" height="220" fill="none" stroke="#f0c04a" stroke-width="3" stroke-dasharray="9 7"/><circle class="tip17" r="${R}" fill="none" stroke="#e39a52" stroke-width="4"/>`);
    const [paint, tip] = ['.paint17', '.tip17'].map((q) => layer.querySelector(q));
    const cell = new Map();
    for (let y = -4; y < N + 4; y++) for (let x = -4; x < N + 4; x++) cell.set(`${x},${y}`, { cx: X + x * CELL + 5, cy: Y + y * CELL + 5, inside: x >= 0 && y >= 0 && x < N && y < N, on: false });
    const list = [...cell.values()];
    const say = () => a.note(`塗了 ${Math.floor((s.done / (N * N)) * 100)}%　超出 ${s.out} 格`);
    function dab(x, y) {
      for (const c of list) {
        if (c.on || Math.hypot(c.cx - x, c.cy - y) >= R) continue;
        c.on = true;
        paint.insertAdjacentHTML('beforeend', `<rect x="${c.cx - 6}" y="${c.cy - 6}" width="12" height="12" rx="3" fill="${c.inside ? '#e4ebe9' : '#ff8f7d'}"/>`);
        if (c.inside) s.done += 1; else s.out += 1;
      }
      const part = Math.floor((s.done / (N * N)) * 5);
      if (part > (s.part || 0)) { s.part = part; a.hit(); }
      say();
      if (s.done / (N * N) >= 0.97) a.end(a.grade(s.out, [16, 48, 999]));
    }
    // 兩點之間補滿，滑快也不會斷線
    function go(x, y) {
      const n = Math.max(1, Math.ceil(Math.hypot(x - s.x, y - s.y) / 8));
      const [x0, y0] = [s.x, s.y];
      for (let i = 1; i <= n; i++) if (s.pen) dab(x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n);
      s.x = x; s.y = y;
      tip.setAttribute('cx', x); tip.setAttribute('cy', y);
    }
    const area = a.el('<div class="touch"></div>');
    a.drag(area, { down: (x, y) => { s.pen = false; go(x, y); s.pen = true; go(x, y); }, move: go, up: () => { s.pen = false; } });
    a.tick((dt) => {
      const [dx, dy] = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)];
      if (!dx && !dy) return;
      s.pen = true;
      go(Math.max(20, Math.min(340, s.x + dx * dt * 260)), Math.max(40, Math.min(360, s.y + dy * dt * 260)));
      s.pen = false;
    });
    a.onTime(() => (s.done / (N * N) > 0.8 ? 'ok' : 'fail'));
    go(s.x, s.y);
    say();
  }
});
