/* B7 小鼠走迷宮：帶牠走到出口。牆的位元：1 上、2 右、4 下、8 左，有開才走得過去 */
GS_MINI.add('B7', {
  time: 20,
  // 路太長或轉太多彎的重出，不然時間不夠
  make(rng, level) {
    for (;;) {
      const d = this.carve(rng, level);
      const [steps, turns] = this.walk(d);
      if (steps >= d.cols + d.rows && steps * 0.12 + turns * 0.45 <= 13) return d;
    }
  },
  walk({ cols, open, goal }) {
    const from = { 0: 0 };
    const q = [0];
    while (q.length) { const i = q.shift(); for (const [b, d] of [[1, -cols], [2, 1], [4, cols], [8, -1]]) if (open[i] & b && !(i + d in from)) { from[i + d] = i; q.push(i + d); } }
    let [steps, turns, last] = [0, 0, 0];
    for (let i = goal; i; i = from[i]) { if (i - from[i] !== last) turns += 1; last = i - from[i]; steps += 1; }
    return [steps, turns];
  },
  carve(rng, level) {
    const cols = level ? 8 : 7;
    const rows = level ? 8 : 7;
    const open = Array(cols * rows).fill(0);
    const DIR = [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]];
    const seen = new Set([0]);
    const stack = [0];
    while (stack.length) { // 隨機深度優先，每一格都走得到
      const i = stack[stack.length - 1];
      const x = i % cols;
      const y = (i - x) / cols;
      const next = DIR.filter(([, dx, dy]) => x + dx >= 0 && x + dx < cols && y + dy >= 0 && y + dy < rows && !seen.has((y + dy) * cols + x + dx));
      if (!next.length) { stack.pop(); continue; }
      const [b, dx, dy, back] = next[Math.floor(rng() * next.length)];
      const j = (y + dy) * cols + x + dx;
      open[i] |= b;
      open[j] |= back;
      seen.add(j);
      stack.push(j);
    }
    return { cols, rows, open, goal: cols * rows - 1 };
  },
  icon: '<path d="M10 10h100v70H10zM36 10v44M62 80V36M88 10v44" stroke="var(--silk)" stroke-width="5" fill="none"/><ellipse cx="24" cy="30" rx="8" ry="6" fill="#d8d8d2"/><path d="M94 74l12-10v10z" fill="var(--progress)"/>',
  sounds: { step: (S, o) => S.tone(o, 1100, 0, 0.03, 0.1, 'triangle', 900), squeak: (S, o) => { S.tone(o, 1500, 0, 0.07, 0.16, 'sine', 2100); S.tone(o, 1700, 0.09, 0.08, 0.16, 'sine', 2300); } },
  start(a) {
    const { cols, rows, open, goal } = a.data;
    const w = 336 / cols;
    const h = 376 / rows;
    // 從出口往回算每一格還要走幾步
    const far = Array(open.length).fill(-1);
    const q = [goal];
    far[goal] = 0;
    const near = (i) => [[1, -cols], [2, 1], [4, cols], [8, -1]].filter(([b]) => open[i] & b).map(([, d]) => i + d);
    while (q.length) { const i = q.shift(); for (const j of near(i)) if (far[j] < 0) { far[j] = far[i] + 1; q.push(j); } }
    const s = Object.assign(a.s, { at: 0, to: null, wait: 0, far, trail: [0], cols });
    const cx = (i) => 12 + ((i % cols) + 0.5) * w;
    const cy = (i) => 12 + (Math.floor(i / cols) + 0.5) * h;
    let walls = 'M12 12h336v376H12z';
    open.forEach((b, i) => { const [x, y] = [12 + (i % cols) * w, 12 + Math.floor(i / cols) * h]; if (!(b & 2)) walls += `M${x + w} ${y}v${h}`; if (!(b & 4)) walls += `M${x} ${y + h}h${w}`; });
    const layer = a.svg(`<rect width="360" height="400" fill="#efe6d0"/><path class="trail" stroke="#e6a566" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="none" opacity="0.6"/><path d="${walls}" stroke="#2f5f54" stroke-width="6" stroke-linecap="round" fill="none"/>
      <g transform="translate(${cx(goal)} ${cy(goal)})"><path d="M-14 8l26-16v16z" fill="#f0c33c"/><circle cx="4" cy="3" r="2.500" fill="#c99a1e"/><circle cx="-3" cy="5" r="1.800" fill="#c99a1e"/></g>
      <g class="mouse"><ellipse rx="13" ry="9" fill="#9a9fa3"/><circle cx="11" cy="-5" r="5" fill="#c4a0a8"/><circle cx="11" cy="5" r="5" fill="#c4a0a8"/><circle cx="17" r="2.500" fill="#2a2320"/><path d="M-13 0q-10 0-12 8" stroke="#c4a0a8" stroke-width="3" fill="none"/></g>`);
    const mouse = layer.querySelector('.mouse');
    const trail = layer.querySelector('.trail');
    const draw = (d) => { mouse.setAttribute('transform', `translate(${cx(s.at)} ${cy(s.at)}) rotate(${d})`); trail.setAttribute('d', 'M' + s.trail.map((i) => `${cx(i)} ${cy(i)}`).join('L')); };
    const step = (b) => {
      const [bit, d, deg] = { up: [1, -cols, -90], right: [2, 1, 0], down: [4, cols, 90], left: [8, -1, 180] }[b];
      if (!(open[s.at] & bit)) return false;
      s.at += d;
      s.wait = 0.075;
      if (s.trail[s.trail.length - 2] === s.at) s.trail.pop(); else s.trail.push(s.at);
      a.snd('step');
      draw(deg);
      a.note(`離出口還有 ${far[s.at]} 步`);
      if (s.at === goal) { a.snd('squeak'); a.end(a.left() >= a.limit * 0.3 ? 'perfect' : 'good'); }
      return true;
    };
    for (const [k, b] of [['ArrowUp', 'up'], ['ArrowRight', 'right'], ['ArrowDown', 'down'], ['ArrowLeft', 'left']]) a.key(k, () => step(b), { repeat: true });
    a.drag(layer, { down: (x, y) => { s.to = [x, y]; }, move: (x, y) => { s.to = [x, y]; }, up: () => { s.to = null; } });
    a.s.resume = () => { s.to = null; };
    a.tick((dt) => { // 跟著手指走：先走差比較多的方向，被擋住再走另一個
      s.wait -= dt;
      if (!s.to || s.wait > 0) return;
      const [dx, dy] = [s.to[0] - cx(s.at), s.to[1] - cy(s.at)];
      const go = [[Math.abs(dx) / w, dx > 0 ? 'right' : 'left'], [Math.abs(dy) / h, dy > 0 ? 'down' : 'up']].filter((o) => o[0] > 0.6).sort((p, r) => r[0] - p[0]);
      for (const [, b] of go) if (step(b)) return;
    });
    a.onTime(() => (far[s.at] <= far[0] / 2 ? 'ok' : 'fail'));
    a.note('按住小鼠，拖著牠走到起司那裡');
    draw(0);
  }
});
