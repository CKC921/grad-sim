/* B17 理順根系：拖動節點，讓所有的線都不再交叉 */
GS_MINI.add('B17', {
  time: 45,
  icon: '<path d="M20 16L98 74M98 18L22 72M20 16h78" stroke="#c9a26a" stroke-width="6"/><g fill="var(--money)"><circle cx="20" cy="16" r="9"/><circle cx="98" cy="18" r="9"/><circle cx="22" cy="72" r="9"/><circle cx="98" cy="74" r="9"/></g>',
  // 先在紙上畫好不交叉的圖，再把節點排成一圈打亂
  make(rng, level) {
    const n = level ? 8 : 6;
    const { cross } = GS_MINI.games.B17;
    const SPOT = [[60, 50], [180, 40], [300, 60], [110, 140], [250, 140], [50, 240], [180, 230], [310, 240], [110, 330], [250, 330]];
    for (;;) {
      const sol = GS_MINI.shuffle(SPOT, rng).slice(0, n).map(([x, y]) => [x + Math.floor(rng() * 25) - 12, y + Math.floor(rng() * 25) - 12]);
      const pairs = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) pairs.push([j, i]);
      const edges = [];
      const near = (e) => sol.some((p, k) => { if (e.includes(k)) return false; const [A, B] = [sol[e[0]], sol[e[1]]]; const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * (B[0] - A[0]) + (p[1] - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2))); return Math.hypot(A[0] + t * (B[0] - A[0]) - p[0], A[1] + t * (B[1] - A[1]) - p[1]) < 24; });
      for (const e of GS_MINI.shuffle(pairs, rng)) if (edges.length < n + 2 && !near(e) && !edges.some((f) => cross(sol, e, f))) edges.push(e);
      if (edges.length < n + 2 || sol.some((_, i) => edges.filter((e) => e.includes(i)).length < 2)) continue;
      const ring = GS_MINI.shuffle([...Array(n).keys()], rng);
      const start = ring.map((k) => [Math.round(180 + 130 * Math.cos((k / n) * 6.283)), Math.round(196 + 140 * Math.sin((k / n) * 6.283))]);
      let bad = 0;
      edges.forEach((e, i) => edges.slice(0, i).forEach((f) => { if (cross(start, e, f)) bad += 1; }));
      if (bad >= (level ? 5 : 3)) return { start, edges, sol };
    }
  },
  // 兩條線有沒有交叉。共用一個節點的不算，除非疊在一起
  cross(p, e, f) {
    const side = (A, B, C) => (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const [A, B, C, D] = [p[e[0]], p[e[1]], p[f[0]], p[f[1]]];
    if (e.some((x) => f.includes(x))) return false;
    return side(A, B, C) * side(A, B, D) < 0 && side(C, D, A) * side(C, D, B) < 0;
  },
  start(a) {
    const { start, edges } = a.data;
    const { cross } = GS_MINI.games.B17;
    const s = Object.assign(a.s, { p: start.map((x) => x.slice()), pick: 0, moves: 0, open: true, bad: 99 });
    const layer = a.svg('<rect width="360" height="400" fill="#4a3626"/><g class="root17"></g>');
    const g = layer.querySelector('.root17');
    const count = () => { const bad = new Set(); let n = 0; edges.forEach((e, i) => edges.forEach((f, j) => { if (j < i && cross(s.p, e, f)) { bad.add(i).add(j); n += 1; } })); return { bad, n }; };
    function draw() {
      const { bad, n } = count();
      g.innerHTML = edges.map(([p, q], i) => `<path d="M${s.p[p]}L${s.p[q]}" stroke="${bad.has(i) ? '#ff8f7d' : '#c9e2a0'}" stroke-width="7" stroke-linecap="round"/>`).join('') + s.p.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="22" fill="${i === s.pick ? '#e39a52' : '#7fae5c'}" stroke="#1d1206" stroke-width="4"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#1d1206">${i + 1}</text>`).join('');
      a.note(n ? `還有 ${n} 處交叉` : '全部理順了');
      return n;
    }
    // 放手才算，拖到一半不會突然結束
    function drop() {
      const n = count().n;
      s.moves += 1;
      if (n < s.bad) a.hit();
      s.bad = Math.min(s.bad, n);
      if (n || !s.open) return;
      s.open = false;
      a.after(0.5, () => a.end(a.spare(0.35) ? 'perfect' : 'good'));
    }
    s.bad = draw();
    const set = (x, y) => { s.p[s.pick] = [Math.max(24, Math.min(336, x)), Math.max(24, Math.min(376, y))]; draw(); };
    const area = a.el('<div class="touch"></div>');
    a.drag(area, { down: (x, y) => { const far = s.p.map(([p, q]) => Math.hypot(p - x, q - y)); const i = far.indexOf(Math.min(...far)); if (far[i] > 36 || !s.open) return false; s.pick = i; draw(); }, move: (x, y) => { if (s.open) set(x, y); }, up: drop });
    start.forEach((_, i) => a.key(String(i + 1), () => { s.pick = i; draw(); }));
    a.tick((dt) => {
      const [dx, dy] = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)];
      if (!s.open) return;
      if (dx || dy) { s.keys = true; set(s.p[s.pick][0] + dx * dt * 240, s.p[s.pick][1] + dy * dt * 240); } else if (s.keys) { s.keys = false; drop(); }
    });
    a.onTime(() => (s.bad <= 1 ? 'ok' : 'fail'));
  }
});
