/* M14 搬樣品：把箱子推到指定位置，只能推、不能拉 */
GS_MINI.add('M14', {
  time: 60,
  icon: '<rect x="54" y="38" width="38" height="38" fill="#b8854a" stroke="#1d1206" stroke-width="4"/><path d="M54 57h38M73 38v38" stroke="#1d1206" stroke-width="3"/><circle cx="24" cy="30" r="10" fill="#f2c79e"/><path d="M24 42v22m0-14l24 4" stroke="var(--sanity)" stroke-width="9"/><path d="M98 50h14" stroke="var(--money)" stroke-width="5" stroke-dasharray="4 4"/>',
  make(rng, level) {
    const N = level ? 6 : 5;
    const [lo, hi] = level ? [10, 26] : [7, 18];
    for (;;) {
      const all = GS_MINI.shuffle([...Array(N * N).keys()], rng);
      const walls = all.splice(0, level ? 6 : 4);
      const inner = all.filter((i) => i % N && i % N < N - 1 && i >= N && i < N * N - N); // 箱子不放牆邊，才推得動
      if (inner.length < 2) continue;
      const boxes = inner.slice(0, 2);
      const rest = all.filter((i) => !boxes.includes(i));
      const d = { N, walls, boxes, goals: rest.slice(0, 2), me: rest[2] };
      const way = GS_MINI.games.M14.best(d, hi);
      if (way && way.length >= lo) return Object.assign(d, { best: way.length });
    }
  },
  step(d, me, boxes, dir) {
    const { N } = d;
    const go = (i) => { const [x, y] = [(i % N) + dir[0], Math.floor(i / N) + dir[1]]; return x < 0 || y < 0 || x >= N || y >= N || d.walls.includes(y * N + x) ? -1 : y * N + x; };
    const to = go(me);
    if (to < 0) return null;
    if (!boxes.includes(to)) return [to, boxes];
    const far = go(to);
    if (far < 0 || boxes.includes(far)) return null;
    return [to, boxes.map((b) => (b === to ? far : b)).sort((p, q) => p - q)];
  },
  DIR: [[0, -1], [0, 1], [-1, 0], [1, 0]],
  // 最短的走法，太長就放棄
  best(d, hi) {
    const { step, DIR } = GS_MINI.games.M14;
    const goal = d.goals.slice().sort((p, q) => p - q).join();
    const first = [d.me, d.boxes.slice().sort((p, q) => p - q), null, -1];
    const seen = new Set([first[0] + ':' + first[1]]);
    let now = [first];
    for (let k = 0; k <= hi && now.length; k++) {
      const next = [];
      for (const st of now) {
        if (st[1].join() === goal) { const way = []; for (let x = st; x[2]; x = x[2]) way.unshift(x[3]); return way; }
        DIR.forEach((dir, i) => { const r = step(d, st[0], st[1], dir); if (!r) return; const key = r[0] + ':' + r[1]; if (seen.has(key)) return; seen.add(key); next.push([r[0], r[1], st, i]); });
      }
      now = next;
    }
    return null;
  },
  start(a) {
    const me = GS_MINI.games.M14;
    const d = a.data;
    const w = 318 / d.N;
    const s = Object.assign(a.s, { me: d.me, boxes: d.boxes.slice(), moves: 0, redo: 0, on: 0 });
    const layer = a.svg('<g class="room14"></g>');
    const room = layer.querySelector('.room14');
    const at = (i) => [21 + (i % d.N) * w, 3 + Math.floor(i / d.N) * w];
    function draw() {
      const box = (i) => { const [x, y] = at(i); const ok = d.goals.includes(i); return `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${w - 10}" rx="4" fill="${ok ? '#7fae5c' : '#b8854a'}" stroke="#1d1206" stroke-width="4"/><path d="M${x + 5} ${y + w / 2}h${w - 10}M${x + w / 2} ${y + 5}v${w - 10}" stroke="#1d1206" stroke-width="3"/>`; };
      const [mx, my] = at(s.me);
      room.innerHTML = [...Array(d.N * d.N).keys()].map((i) => { const [x, y] = at(i); return `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${w - 2}" fill="${d.walls.includes(i) ? '#5b6d67' : '#1c4a40'}"/>${d.goals.includes(i) ? `<rect x="${x + 9}" y="${y + 9}" width="${w - 18}" height="${w - 18}" rx="4" fill="none" stroke="#a6d874" stroke-width="4" stroke-dasharray="8 6"/>` : ''}`; }).join('') + s.boxes.map(box).join('') + `<g transform="translate(${mx + w / 2} ${my + w / 2}) scale(${w / 62})"><path d="M-17 26V8Q-17-6 0-6T17 8v18z" fill="#4b9fb0"/><circle cy="-12" r="14" fill="#f2c79e"/><path d="M-15-12q2-17 15-17t15 17q-15-8-30 0z" fill="#33272a"/></g>`;
      a.note(`走了 ${s.moves} 步　${s.on} 箱到位，共 2 箱`);
    }
    function move(i) {
      const r = me.step(d, s.me, s.boxes, me.DIR[i]);
      if (!r) return;
      const push = r[1].join() !== s.boxes.slice().sort((p, q) => p - q).join();
      [s.me, s.boxes] = r;
      s.moves += 1;
      const on = s.boxes.filter((b) => d.goals.includes(b)).length;
      if (on > s.on) a.hit(); else if (push) a.snd('push');
      s.on = on;
      draw();
      if (on === 2) a.after(0.35, () => a.end(a.spare(0.35) && s.redo < 2 ? 'perfect' : 'good'));
    }
    [['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowLeft', '←'], ['ArrowRight', '→']].forEach(([k, t], i) => { const b = a.btn({ x: 4 + i * 66, y: 330, w: 62, h: 64, cls: 'go14', html: `<b>${t}</b>` }, () => move(i)); b.dataset.dir = i; a.key(k, () => move(i), { repeat: true }); });
    a.btn({ x: 272, y: 330, w: 84, h: 64, html: '<b>重來</b>', key: 'Backspace', show: false }, () => { if (!s.moves) return; Object.assign(s, { me: d.me, boxes: d.boxes.slice(), moves: 0, on: 0, redo: s.redo + 1 }); a.snd('push'); draw(); });
    a.onTime(() => (s.on ? 'ok' : 'fail'));
    draw();
  },
  sounds: { push: (S, o) => S.hiss(o, 260, 0, 0.1, 0.4, 180, 1) }
});
