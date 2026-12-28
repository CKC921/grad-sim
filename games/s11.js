/* S11 雷射反射：點鏡子轉方向，讓光打到感測器 */
GS_MINI.add('S11', {
  time: 40,
  icon: '<path d="M8 66h52V20h44" stroke="#ff5a4a" stroke-width="5" fill="none"/><path d="M46 80l28-28M46 6l28 28" stroke="var(--silk)" stroke-width="8"/><circle cx="106" cy="20" r="9" fill="var(--money)"/>',
  // 先走出一條轉幾次彎的光路，再放幾面用不到的鏡子，最後把方向打亂
  make(rng, level) {
    const N = 5;
    const int = (n) => Math.floor(rng() * n);
    const one = (turns, extra) => {
      for (;;) {
        const row = int(N);
        const mirrors = {};
        const seen = new Set();
        let [x, y, dx, dy, ok] = [-1, row, 1, 0, true];
        for (let k = 0; k < turns && ok; k++) {
          const far = [];
          for (let i = 1; ; i++) { const [p, q] = [x + dx * i, y + dy * i]; if (p < 0 || q < 0 || p >= N || q >= N || mirrors[q * N + p] !== undefined) break; if (!seen.has(q * N + p)) far.push(i); }
          if (!far.length) { ok = false; break; }
          const go = far[int(far.length)];
          for (let i = 0; i < go; i++) { x += dx; y += dy; seen.add(y * N + x); }
          const m = int(2);
          mirrors[y * N + x] = m;
          [dx, dy] = m ? [dy, dx] : [-dy, -dx];
        }
        while (ok) { x += dx; y += dy; if (x < 0 || y < 0 || x >= N || y >= N) break; if (mirrors[y * N + x] !== undefined) ok = false; seen.add(y * N + x); }
        if (!ok || (x === -1 && y === row)) continue;
        const free = GS_MINI.shuffle([...Array(N * N).keys()].filter((i) => !seen.has(i)), rng).slice(0, extra);
        free.forEach((i) => { mirrors[i] = int(2); });
        const now = {};
        let same = 0;
        Object.keys(mirrors).forEach((i) => { now[i] = int(2); if (!free.includes(+i) && now[i] === mirrors[i]) same += 1; });
        if (same > turns - 2) continue; // 至少要轉兩面
        const d = { N, row, goal: [x, y], mirrors: now };
        const t = GS_MINI.games.S11.trace(d, now);
        if (t.end[0] === x && t.end[1] === y) continue;
        return d;
      }
    };
    return { rounds: level ? [one(4, 2), one(5, 3)] : [one(3, 1), one(4, 2)] };
  },
  // 光走過的格子和最後離開的位置。0 是「／」，1 是「＼」
  trace(d, now) {
    let [x, y, dx, dy] = [-1, d.row, 1, 0];
    const path = [[x, y]];
    for (let i = 0; i < 80; i++) {
      x += dx; y += dy;
      path.push([x, y]);
      if (x < 0 || y < 0 || x >= d.N || y >= d.N) break;
      const m = now[y * d.N + x];
      if (m !== undefined) [dx, dy] = m ? [dy, dx] : [-dy, -dx];
    }
    return { path, end: [x, y] };
  },
  start(a) {
    const s = Object.assign(a.s, { round: 0, now: {}, open: true });
    const at = (x, y) => [60 + x * 60, 62 + y * 60];
    const layer = a.svg('<rect x="30" y="32" width="300" height="300" fill="#10302a"/><path d="M30 92h300M30 152h300M30 212h300M30 272h300M90 32v300M150 32v300M210 32v300M270 32v300" stroke="#24564a" stroke-width="2"/><g class="aim11"></g><path class="beam11" stroke="#ff5a4a" stroke-width="5" fill="none" stroke-linejoin="round"/>');
    const [aim, beam] = ['.aim11', '.beam11'].map((q) => layer.querySelector(q));
    const cells = [...Array(25).keys()].map((i) => a.btn({ x: 32 + (i % 5) * 60, y: 34 + Math.floor(i / 5) * 60, w: 56, h: 56, cls: 'clear mir11', label: `第 ${i + 1} 格` }, () => turn(i)));
    a.grid(cells, 5, (i) => turn(i));
    function draw() {
      const d = a.data.rounds[s.round];
      const t = GS_MINI.games.S11.trace(d, s.now);
      const done = t.end[0] === d.goal[0] && t.end[1] === d.goal[1];
      const edge = ([x, y]) => { const [p, q] = at(x, y); return [Math.max(14, Math.min(346, p)), Math.max(16, Math.min(348, q))]; };
      cells.forEach((b, i) => { b.innerHTML = s.now[i] === undefined ? '' : `<svg viewBox="-28 -28 56 56"><path d="${s.now[i] ? 'M-19-19L19 19' : 'M-19 19L19-19'}" stroke="#dfe9e4" stroke-width="9" stroke-linecap="round"/></svg>`; });
      const [gx, gy] = edge(d.goal);
      const [lx, ly] = edge([-1, d.row]);
      aim.innerHTML = `<rect x="${lx - 14}" y="${ly - 13}" width="28" height="26" rx="5" fill="#c8553d"/><circle cx="${gx}" cy="${gy}" r="14" fill="${done ? '#a6d874' : '#10201b'}" stroke="#a6d874" stroke-width="5"/>`;
      beam.setAttribute('d', 'M' + t.path.map(edge).join('L'));
      a.note(`第 ${s.round + 1} 關，共 2 關　把紅光轉到綠色圓圈`);
      return done;
    }
    function turn(i) {
      if (!s.open || s.now[i] === undefined) return;
      s.now[i] = 1 - s.now[i];
      a.snd('turn');
      if (!draw()) return;
      s.open = false;
      a.hit();
      a.after(0.7, () => { if (s.round === 1) return a.end(a.spare(0.35) ? 'perfect' : 'good'); s.round = 1; load(); });
    }
    const load = () => { s.now = Object.assign({}, a.data.rounds[s.round].mirrors); s.open = true; draw(); };
    a.onTime(() => (s.round ? 'ok' : 'fail'));
    load();
  },
  sounds: { turn: (S, o) => S.tone(o, 620, 0, 0.05, 0.2, 'triangle', 760) }
});
