/* S16 找短路：數字是旁邊八格裡有幾處短路，把安全的格子都點開 */
GS_MINI.add('S16', {
  time: 55,
  icon: '<rect x="20" y="6" width="80" height="78" fill="var(--raised)" stroke="var(--silk)" stroke-width="4"/><path d="M47 6v78M73 6v78M20 32h80M20 58h80" stroke="var(--silk)" stroke-width="3"/><path d="M62 36l-9 11h8l-4 9 11-13h-8l4-7z" fill="#f0c04a"/><path d="M30 26V13l6 0M82 71h9" stroke="var(--money)" stroke-width="4" fill="none"/>',
  // 只用推理就能全部點開的盤面才會出
  make(rng, level) {
    const N = 6;
    const count = level ? 7 : 5;
    const near = GS_MINI.games.S16.near;
    for (;;) {
      const mines = GS_MINI.shuffle([...Array(N * N).keys()], rng).slice(0, count);
      const num = [...Array(N * N).keys()].map((i) => near(i, N).filter((j) => mines.includes(j)).length);
      const zero = GS_MINI.shuffle([...Array(N * N).keys()].filter((i) => !num[i] && !mines.includes(i)), rng)[0];
      if (zero === undefined) continue;
      const d = { N, mines, num, first: zero };
      if (GS_MINI.games.S16.solve(d)) return d;
    }
  },
  near(i, N) { const [x, y] = [i % N, Math.floor(i / N)]; const l = []; for (let q = y - 1; q <= y + 1; q++) for (let p = x - 1; p <= x + 1; p++) if (p >= 0 && q >= 0 && p < N && q < N && (p !== x || q !== y)) l.push(q * N + p); return l; },
  open(d, set, i) { const go = [i]; while (go.length) { const k = go.pop(); if (set.has(k)) continue; set.add(k); if (!d.num[k] && !d.mines.includes(k)) go.push(...GS_MINI.games.S16.near(k, d.N)); } return set; },
  // 從打開的數字推出哪些一定安全、哪些一定短路
  think(d, open) {
    const { near } = GS_MINI.games.S16;
    const [bad, safe] = [new Set(), new Set()];
    for (let again = true; again;) {
      again = false;
      const facts = [...open].map((i) => { const c = near(i, d.N).filter((j) => !open.has(j) && !safe.has(j)); return { c: c.filter((j) => !bad.has(j)), n: d.num[i] - c.filter((j) => bad.has(j)).length }; }).filter((f) => f.c.length);
      const mark = (set, list) => list.forEach((j) => { if (!set.has(j)) { set.add(j); again = true; } });
      for (const f of facts) { if (f.n === 0) mark(safe, f.c); else if (f.n === f.c.length) mark(bad, f.c); }
      if (again) continue;
      for (const f of facts) for (const g of facts) if (f !== g && f.c.every((j) => g.c.includes(j))) { const rest = g.c.filter((j) => !f.c.includes(j)); if (!rest.length) continue; if (g.n === f.n) mark(safe, rest); else if (g.n - f.n === rest.length) mark(bad, rest); }
    }
    return { safe, bad };
  },
  solve(d) {
    const me = GS_MINI.games.S16;
    const open = me.open(d, new Set(), d.first);
    let steps = 0;
    while (open.size < d.N * d.N - d.mines.length) { const { safe } = me.think(d, open); if (!safe.size) return 0; safe.forEach((i) => { if (!open.has(i)) { me.open(d, open, i); steps += 1; } }); }
    return steps;
  },
  start(a) {
    const me = GS_MINI.games.S16;
    const d = a.data;
    const s = Object.assign(a.s, { open: me.open(d, new Set(), d.first), flag: new Set(), mark: false, wrong: 0, d });
    const COLOR = ['', '#8fd0ea', '#a6d874', '#ff9d85', '#f0c04a', '#e58fb0', '#fff', '#fff', '#fff'];
    const cells = d.num.map((_, i) => a.btn({ x: 8 + (i % 6) * 57.5, y: 2 + Math.floor(i / 6) * 57.5, w: 55, h: 55, cls: 'mine16', label: `第 ${i + 1} 格` }, () => tap(i)));
    a.grid(cells, 6, (i) => tap(i));
    const mode = a.btn({ x: 60, y: 349, w: 240, h: 50, key: 'f', show: false }, () => { s.mark = !s.mark; draw(); });
    const left = () => 36 - d.mines.length - s.open.size;
    function draw() {
      cells.forEach((b, i) => {
        const o = s.open.has(i);
        b.classList.toggle('open', o);
        b.innerHTML = s.boom === i ? '<b>⚡</b>' : o ? (d.num[i] ? `<b style="color:${COLOR[d.num[i]]}">${d.num[i]}</b>` : '') : s.flag.has(i) ? '<svg viewBox="-15 -15 30 30"><path d="M-7 13V-12L10-5-7 2" stroke="#ff8f7d" stroke-width="4" fill="#ff8f7d"/></svg>' : '';
      });
      mode.classList.toggle('on', s.mark);
      mode.innerHTML = `<b>${s.mark ? '現在：做記號' : '現在：點開'}</b>`;
      a.note(`短路 ${d.mines.length} 處　還有 ${left()} 格安全的　點錯 ${s.wrong} 次`);
    }
    function tap(i) {
      if (s.open.has(i)) return;
      if (s.mark) { if (s.flag.has(i)) s.flag.delete(i); else s.flag.add(i); a.snd('mark'); return draw(); }
      if (s.flag.has(i)) return;
      if (d.mines.includes(i)) { s.wrong += 1; s.flag.add(i); s.boom = i; a.miss(); draw(); s.boom = -1; if (s.wrong > 2) a.end('fail'); return; }
      me.open(d, s.open, i);
      a.hit();
      draw();
      if (!left()) a.end(a.grade(s.wrong + (a.spare(0.2) ? 0 : 1), [0, 1, 9]));
    }
    a.onTime(() => (left() <= 5 && s.wrong < 2 ? 'ok' : 'fail'));
    draw();
  },
  sounds: { mark: (S, o) => S.tone(o, 520, 0, 0.05, 0.18, 'triangle', 600) }
});
