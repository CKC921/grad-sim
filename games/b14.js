/* B14 蜜蜂採蜜：從蜂窩出發，一條線經過所有的花，每朵只能走一次 */
GS_MINI.add('B14', {
  time: 45,
  icon: '<g fill="var(--favor)"><circle cx="24" cy="24" r="10"/><circle cx="60" cy="24" r="10"/><circle cx="60" cy="66" r="10"/><circle cx="98" cy="66" r="10"/></g><path d="M24 24h36v42h38" stroke="var(--gold, #f0c04a)" stroke-width="6" fill="none"/>',
  // 隨機走一條不重複的路，走過的格子就是花
  make(rng, level) {
    const one = (N, want) => {
      for (;;) {
        const path = [Math.floor(rng() * N * N)];
        let guard = 0;
        const go = () => {
          if (path.length === want) return true;
          if (guard++ > 3000) return false;
          const i = path[path.length - 1];
          for (const j of GS_MINI.shuffle(GS_MINI.games.B14.near(i, N), rng)) if (!path.includes(j)) { path.push(j); if (go()) return true; path.pop(); }
          return false;
        };
        if (go()) return { N, from: path[0], cells: path.slice().sort((p, q) => p - q) };
      }
    };
    return { rounds: level ? [one(5, 17), one(5, 21)] : [one(4, 10), one(4, 13)] };
  },
  near: (i, N) => [i - N, i + N, i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < N * N),
  start(a) {
    const s = Object.assign(a.s, { round: 0, path: [], redo: 0, open: true });
    const layer = a.svg('<rect width="360" height="346" fill="#5f8a4a"/><g class="bed14"></g><path class="fly14b" stroke="#f0c04a" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="bee14"></g>');
    const [bed, line, bee] = ['.bed14', '.fly14b', '.bee14'].map((q) => layer.querySelector(q));
    const d = () => a.data.rounds[s.round];
    const size = () => 340 / d().N;
    const spot = (i) => { const w = size(); return [10 + (i % d().N) * w + w / 2, 3 + Math.floor(i / d().N) * w + w / 2]; };
    function draw() {
      const w = size() / 84;
      bed.innerHTML = [...Array(d().N ** 2).keys()].map((i) => {
        const [x, y] = spot(i);
        const has = d().cells.includes(i);
        const done = s.path.includes(i);
        return `<g transform="translate(${x} ${y}) scale(${w.toFixed(2)})"><rect x="-39" y="-39" width="78" height="78" rx="12" fill="${has ? (done ? '#7fae5c' : '#8fbf6a') : '#4d7239'}"/>${!has ? '<path d="M-14 10q14-34 28 0z" fill="#3c5c2c"/>' : i === d().from ? '<path d="M-22-4L-11-24h22L22-4 11 16h-22z" fill="#e0a030" stroke="#7a5010" stroke-width="4"/>' : `<g fill="${done ? '#f3c9da' : '#e0608f'}"><circle cy="-13" r="11"/><circle cx="12" cy="-3" r="11"/><circle cx="8" cy="11" r="11"/><circle cx="-8" cy="11" r="11"/><circle cx="-12" cy="-3" r="11"/><circle r="8" fill="#f7e08a"/></g>`}</g>`;
      }).join('');
      line.setAttribute('d', 'M' + s.path.map((i) => spot(i).join(' ')).join('L'));
      const [x, y] = spot(s.path[s.path.length - 1]);
      bee.innerHTML = `<g transform="translate(${x} ${y})"><ellipse cx="-4" cy="-13" rx="8" ry="11" fill="#eef6fa" opacity=".9"/><ellipse cx="8" cy="-13" rx="8" ry="11" fill="#eef6fa" opacity=".9"/><ellipse rx="18" ry="12" fill="#f0c04a" stroke="#1d1206" stroke-width="3"/><path d="M-5-11v22M4-11v22" stroke="#1d1206" stroke-width="5"/></g>`;
      a.note(`第 ${s.round + 1} 片，共 2 片　還有 ${d().cells.length - s.path.length} 朵`);
    }
    function visit(i) {
      const p = s.path;
      if (!s.open || i === p[p.length - 1]) return;
      if (i === p[p.length - 2]) { p.pop(); return draw(); } // 往回走就是取消
      if (!d().cells.includes(i) || p.includes(i) || !GS_MINI.games.B14.near(p[p.length - 1], d().N).includes(i)) return;
      p.push(i);
      a.hit();
      draw();
      if (p.length < d().cells.length) return;
      s.open = false;
      a.after(0.5, () => { if (s.round === 1) return a.end(a.spare(0.3) && s.redo < 2 ? 'perfect' : 'good'); s.round = 1; load(); });
    }
    const load = () => { s.path = [d().from]; s.open = true; draw(); };
    const go = (x, y) => { const w = size(); const [c, r] = [Math.floor((x - 10) / w), Math.floor((y - 3) / w)]; if (c < 0 || r < 0 || c >= d().N || r >= d().N) return; const [p, q] = spot(r * d().N + c); if (Math.max(Math.abs(p - x), Math.abs(q - y)) < w * 0.42) visit(r * d().N + c); };
    const area = a.el('<div class="touch" style="bottom:54px"></div>');
    a.drag(area, { down: go, move: go });
    [['ArrowUp', () => -d().N], ['ArrowDown', () => d().N], ['ArrowLeft', () => -1], ['ArrowRight', () => 1]].forEach(([k, f]) => a.key(k, () => visit(s.path[s.path.length - 1] + f())));
    a.btn({ x: 100, y: 350, w: 160, h: 49, html: '<b>重新走</b>', key: 'Backspace', show: false }, () => { if (s.path.length < 2 || !s.open) return; s.redo += 1; a.snd('back'); load(); });
    a.onTime(() => (s.round ? 'ok' : 'fail'));
    load();
  },
  sounds: { back: (S, o) => S.tone(o, 400, 0, 0.1, 0.2, 'triangle', 240) }
});
