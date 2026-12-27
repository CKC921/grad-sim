/* B2 顯微鏡找細胞：拖動視野，在大樣本裡找出指定的細胞 */
GS_MINI.add('B2', {
  time: 20,
  icon: '<circle cx="60" cy="45" r="36" fill="#f3e9d6" stroke="var(--copper)" stroke-width="6"/><circle cx="50" cy="38" r="8" fill="#8fbf9f"/><path d="M72 40l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#d9688f"/>',
  sounds: { focus: (S, o) => { S.tone(o, 620, 0, 0.06, 0.14, 'sine', 740); S.tone(o, 740, 0.07, 0.08, 0.14, 'sine'); } },
  start(a) {
    const SIZE = 760; // 樣本的邊長
    const VIEW = 292;
    const shapes = {
      star: '<path d="M0-15l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" fill="#d9688f"/>',
      ring: '<circle r="12" fill="none" stroke="#5a7fd0" stroke-width="7"/>',
      twin: '<circle cx="-8" r="10" fill="#d08a3a"/><circle cx="8" r="10" fill="#d08a3a"/><circle cx="-8" r="3.500" fill="#6b3f0f"/><circle cx="8" r="3.500" fill="#6b3f0f"/>'
    };
    const names = { star: '星形細胞', ring: '環形細胞', twin: '正在分裂的細胞' };
    const kinds = a.shuffle(Object.keys(shapes));
    const spots = [];
    const spot = (gap, edge) => { for (;;) { const p = [a.int(edge, SIZE - edge), a.int(edge, SIZE - edge)]; if (spots.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) { spots.push(p); return p; } } };
    // 三個目標離得夠遠，也不會一開始就在視野中間
    const want = kinds.map((k) => { let p; do { p = [a.int(100, 660), a.int(100, 660)]; } while (Math.hypot(p[0] - 380, p[1] - 380) < 180 || spots.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 220)); spots.push(p); return { k, x: p[0], y: p[1] }; });
    const s = Object.assign(a.s, { x: 380, y: 380, n: 0, want, wrong: 0, sum: 0 });
    const plain = Array.from({ length: 80 }, () => { const [x, y] = spot(42, 20); return `<g transform="translate(${x} ${y})"><circle r="${a.int(10, 15)}" fill="#9cc7a8"/><circle r="4" fill="#4c7a5b"/></g>`; }).join('');
    const layer = a.svg(`<clipPath id="b2"><circle cx="180" cy="196" r="${VIEW / 2}"/></clipPath><g clip-path="url(#b2)"><rect y="40" width="360" height="320" fill="#f3e9d6"/><g class="world"><rect x="-300" y="-300" width="1360" height="1360" fill="#e4d6bd"/><rect width="760" height="760" fill="#f3e9d6"/>
      ${[1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 95} 0v760M0 ${i * 95}h760" stroke="#d9cbb0" stroke-width="2"/>`).join('')}${plain}${want.map((t) => `<g transform="translate(${t.x} ${t.y})">${shapes[t.k]}</g>`).join('')}</g></g>
      <circle cx="180" cy="196" r="${VIEW / 2}" fill="none" stroke="var(--copper)" stroke-width="8"/><rect x="296" y="336" width="56" height="56" fill="#0a1f1b" stroke="var(--line)" stroke-width="2"/><rect class="here" width="16" height="16" fill="none" stroke="var(--progress)" stroke-width="3"/>`);
    const world = layer.querySelector('.world');
    const here = layer.querySelector('.here');
    const sample = a.el('<div class="sample"></div>');
    const draw = () => {
      s.x = Math.max(60, Math.min(SIZE - 60, s.x));
      s.y = Math.max(60, Math.min(SIZE - 60, s.y));
      world.setAttribute('transform', `translate(${180 - s.x} ${196 - s.y})`);
      here.setAttribute('x', 296 + (s.x / SIZE) * 56 - 8);
      here.setAttribute('y', 336 + (s.y / SIZE) * 56 - 8);
    };
    const next = () => {
      const t = want[s.n];
      sample.innerHTML = `找：<svg viewBox="-20 -20 40 40">${shapes[t.k]}</svg>${names[t.k]}`;
      a.note(`第 ${s.n + 1} 個：拖動視野，看到就點它`);
    };
    const pick = (x, y) => {
      const t = want[s.n];
      const d = Math.hypot(x - t.x, y - t.y);
      if (d < 34) { s.n += 1; a.snd('focus'); a.hit(); if (s.n === 3) return a.end(a.left() >= a.limit * 0.15 ? 'perfect' : 'good'); next(); }
    };
    let from = null;
    a.drag(layer, {
      down: (x, y) => { from = [x, y, s.x, s.y, 0]; },
      move: (x, y) => { from[4] = Math.max(from[4], Math.hypot(x - from[0], y - from[1])); s.x = from[2] - (x - from[0]) * 1.8; s.y = from[3] - (y - from[1]) * 1.8; draw(); },
      up: (x, y) => { if (from[4] < 9) pick(s.x + x - 180, s.y + y - 196); }
    });
    a.tick((dt) => {
      const [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if (dx || dy) { s.x += dx * dt * 430; s.y += dy * dt * 430; draw(); }
    });
    // 鍵盤：目標進到視野中間的圈裡再按空白鍵
    a.key(' ', () => { const t = want[s.n]; if (Math.hypot(t.x - s.x, t.y - s.y) < 80) pick(t.x, t.y); });
    a.svg('').innerHTML = '<circle cx="180" cy="196" r="80" fill="none" stroke="var(--copper)" stroke-width="2" stroke-dasharray="6 8" opacity="0.8"/>';
    a.arena.lastElementChild.style.pointerEvents = 'none';
    a.onTime(() => ['fail', 'ok', 'good'][s.n]);
    draw();
    next();
  }
});
