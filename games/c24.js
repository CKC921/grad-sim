/* C24 一筆畫架構圖：一筆走完所有的線，每條只能走一次 */
GS_MINI.add('C24', {
  time: 36,
  icon: '<path d="M20 76V34L60 8l40 26v42H20l80-42H20l80 42" fill="none" stroke="var(--silk)" stroke-width="5" stroke-linejoin="round"/><circle cx="20" cy="76" r="8" fill="var(--copper)"/>',
  // 從一個起點隨機走，走過的路就是題目，所以一定畫得完
  make(rng, level) {
    const DOTS = [[60, 60], [180, 40], [300, 60], [60, 180], [180, 160], [300, 180], [60, 295], [180, 312], [300, 295]];
    const int = (n) => Math.floor(rng() * n);
    const one = (dots, lines) => {
      for (;;) {
        const use = GS_MINI.shuffle(DOTS.map((_, i) => i), rng).slice(0, dots);
        const path = [use[int(dots)]];
        const edges = [];
        const has = (p, q) => edges.some((e) => (e[0] === p && e[1] === q) || (e[0] === q && e[1] === p));
        // 不能穿過別的點
        const clear = (p, q) => !use.some((k) => { if (k === p || k === q) return false; const [A, B, P] = [DOTS[p], DOTS[q], DOTS[k]]; const t = ((P[0] - A[0]) * (B[0] - A[0]) + (P[1] - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2); return t > 0 && t < 1 && Math.hypot(A[0] + t * (B[0] - A[0]) - P[0], A[1] + t * (B[1] - A[1]) - P[1]) < 34; });
        for (let guard = 0; edges.length < lines && guard < 60; guard++) { const p = path[path.length - 1]; const q = use[int(dots)]; if (q !== p && !has(p, q) && clear(p, q)) { edges.push([p, q]); path.push(q); } }
        if (edges.length === lines && new Set(path).size === dots) return { dots: use.map((i) => DOTS[i]), edges: GS_MINI.shuffle(edges, rng).map(([p, q]) => [use.indexOf(p), use.indexOf(q)]) };
      }
    };
    return { rounds: level ? [one(5, 7), one(6, 9)] : [one(4, 5), one(5, 7)] };
  },
  start(a) {
    const s = Object.assign(a.s, { round: 0, used: [], at: -1, redo: 0 });
    const layer = a.svg('<rect width="360" height="350" fill="#f2efe2"/><g class="g24"></g>');
    const g = layer.querySelector('.g24');
    const area = a.el('<div class="touch" style="bottom:52px"></div>');
    const data = () => a.data.rounds[s.round];
    const starts = () => { const deg = data().dots.map((_, i) => data().edges.filter((e) => e.includes(i)).length); const odd = deg.map((d, i) => (d % 2 ? i : -1)).filter((i) => i >= 0); return odd.length ? odd : deg.map((_, i) => i); };
    function draw() {
      const { dots, edges } = data();
      const glow = s.at < 0 && !a.level ? starts() : [];
      g.innerHTML = edges.map(([p, q], i) => `<path d="M${dots[p]}L${dots[q]}" stroke="${s.used.includes(i) ? '#e08a3c' : '#9fb0a4'}" stroke-width="${s.used.includes(i) ? 11 : 8}" stroke-linecap="round"/>`).join('') +
        dots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="23" fill="${i === s.at ? '#e08a3c' : glow.includes(i) ? '#ffd97a' : '#24564a'}" stroke="#1d1206" stroke-width="3"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${i === s.at || glow.includes(i) ? '#1d1206' : '#fff'}">${i + 1}</text>`).join('');
      a.note(`第 ${s.round + 1} 張，共 2 張　還有 ${edges.length - s.used.length} 條線`);
    }
    function visit(i) {
      if (s.at < 0) { s.at = i; a.hit(); return draw(); }
      if (i === s.at) return;
      const e = data().edges.findIndex((x, k) => !s.used.includes(k) && x.includes(i) && x.includes(s.at));
      if (e < 0) return;
      s.used.push(e);
      s.at = i;
      a.hit();
      draw();
      if (s.used.length < data().edges.length) return;
      if (s.round === 1) return a.end(a.grade(s.redo, [1, 4, 99]));
      a.after(0.4, () => { s.round += 1; s.used = []; s.at = -1; draw(); });
    }
    function again() { if (!s.used.length && s.at < 0) return; s.redo += 1; s.used = []; s.at = -1; a.miss(); draw(); }
    const near = (x, y) => data().dots.findIndex(([p, q]) => Math.hypot(p - x, q - y) < 30);
    const go = (x, y) => { const i = near(x, y); if (i >= 0) visit(i); };
    a.drag(area, { down: go, move: go });
    a.btn({ x: 100, y: 349, w: 160, h: 50, html: '<b>擦掉重畫</b>', key: 'Backspace', show: false }, again);
    for (let i = 1; i <= 6; i++) a.key(String(i), () => { if (i <= data().dots.length) visit(i - 1); });
    a.onTime(() => (s.round ? 'ok' : 'fail'));
    draw();
  }
});
