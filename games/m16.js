/* M16 安排座位：照三條規則，把四位來賓排好 */
GS_MINI.add('M16', {
  time: 60,
  icon: '<path d="M10 46h100v12H10z" fill="var(--copper)"/><g fill="#f2c79e"><circle cx="22" cy="28" r="10"/><circle cx="48" cy="28" r="10"/><circle cx="74" cy="28" r="10"/></g><circle cx="100" cy="28" r="10" fill="none" stroke="var(--silk)" stroke-width="4" stroke-dasharray="5 4"/><path d="M16 66h60M16 76h40" stroke="var(--silk)" stroke-width="4"/>',
  // 每條規則是 [種類, 甲, 乙]。三條加起來只有一種坐法，少一條就不只一種
  make(rng) {
    const { test, all } = GS_MINI.games.M16;
    const one = () => {
      for (;;) {
        const seat = GS_MINI.shuffle([0, 1, 2, 3], rng);
        const pool = [];
        for (let p = 0; p < 4; p++) { pool.push(['end', p], ['mid', p]); for (let q = 0; q < 4; q++) if (p !== q) { pool.push(['left', p, q]); if (p < q) pool.push(['near', p, q], ['far', p, q]); if (p !== q) pool.push(['next', p, q]); } }
        const rules = GS_MINI.shuffle(pool.filter((r) => test(r, seat)), rng).slice(0, 3);
        const fits = (list) => all().filter((x) => list.every((r) => test(r, x))).length;
        if (fits(rules) === 1 && rules.every((r) => fits(rules.filter((x) => x !== r)) > 1)) return { rules };
      }
    };
    return { rounds: [one(), one()] };
  },
  all() { const out = []; for (let i = 0; i < 256; i++) { const x = [i & 3, (i >> 2) & 3, (i >> 4) & 3, i >> 6]; if (new Set(x).size === 4) out.push(x); } return out; },
  // seat[i] 是第 i 個位子坐誰
  test([k, p, q], seat) { const [x, y] = [seat.indexOf(p), seat.indexOf(q)]; return { end: x === 0 || x === 3, mid: x === 1 || x === 2, left: x < y, near: Math.abs(x - y) === 1, far: Math.abs(x - y) > 1, next: x === y - 1 }[k]; },
  start(a) {
    const { test } = GS_MINI.games.M16;
    const WHO = [['廠長', '#e39a52'], ['店長', '#6fb7d9'], ['主編', '#a6d874'], ['隊長', '#e58fb0']];
    const s = Object.assign(a.s, { round: 0, seat: [null, null, null, null], pick: null, wrong: 0, open: true });
    const card = a.el('<div class="rules16"></div>');
    a.svg('<rect x="6" y="272" width="348" height="26" rx="6" fill="#8a5a2f"/>');
    const chip = (p) => `<svg viewBox="-34 -34 68 68"><circle cy="-6" r="19" fill="#f2c79e"/><path d="M-20-6q2-22 20-22T20-6Q0-18-20-6z" fill="#33272a"/><path d="M-27 34q0-22 27-22t27 22z" fill="${WHO[p][1]}"/></svg><b>${WHO[p][0]}</b>`;
    const seats = [0, 1, 2, 3].map((i) => a.btn({ x: 6 + i * 88, y: 162, w: 84, h: 106, cls: 'seat16', label: `第 ${i + 1} 個位子` }, () => sit(i)));
    const people = [0, 1, 2, 3].map((p) => a.btn({ x: 6 + p * 88, y: 302, w: 84, h: 94, cls: 'seat16', label: WHO[p][0] }, () => { if (!s.open) return; s.pick = s.pick === p ? null : p; draw(); }));
    [0, 1, 2, 3].forEach((i) => a.key(String(i + 1), () => { if (s.pick === null) people[i].dispatchEvent(new MouseEvent('click')); else sit(i); }));
    const say = ([k, p, q]) => { const n = (x) => x === undefined ? '' : `<b style="color:${WHO[x][1]}">${WHO[x][0]}</b>`; return { end: `${n(p)}坐最旁邊`, mid: `${n(p)}坐中間兩格`, left: `${n(p)}在${n(q)}的左邊`, near: `${n(p)}和${n(q)}相鄰`, far: `${n(p)}和${n(q)}不能相鄰`, next: `${n(p)}緊鄰${n(q)}的左邊` }[k]; };
    const rules = () => a.data.rounds[s.round].rules;
    function draw() {
      const full = !s.seat.includes(null);
      card.innerHTML = rules().map((r, i) => `<p class="${full ? (test(r, s.seat) ? 'ok' : 'bad') : ''}">${i + 1}. ${say(r)}</p>`).join('');
      seats.forEach((b, i) => { b.innerHTML = s.seat[i] === null ? `<b class="dim16">${i + 1}</b>` : chip(s.seat[i]); });
      people.forEach((b, p) => { b.innerHTML = chip(p) + `<kbd>${p + 1}</kbd>`; b.classList.toggle('on', s.pick === p); b.classList.toggle('used', s.seat.includes(p)); });
      a.note(`第 ${s.round + 1} 桌，共 2 桌　${s.pick === null ? '先點一位來賓' : '再點一個位子'}`);
    }
    function sit(i) {
      if (!s.open) return;
      if (s.pick === null) { if (s.seat[i] !== null) { s.pick = s.seat[i]; draw(); } return; }
      const old = s.seat.indexOf(s.pick);
      if (old >= 0) s.seat[old] = s.seat[i]; // 已經坐好的，兩個人交換
      s.seat[i] = s.pick;
      s.pick = null;
      a.snd('sit');
      draw();
      if (s.seat.includes(null)) return;
      if (!rules().every((r) => test(r, s.seat))) { s.wrong += 1; a.miss(); return a.note('紅色的規則還沒符合，可以交換'); }
      s.open = false;
      a.hit();
      a.after(0.7, () => { if (s.round === 1) return a.end(a.grade(s.wrong + (a.spare(0.25) ? 0 : 2), [2.9, 6, 999])); Object.assign(s, { round: 1, seat: [null, null, null, null], pick: null, open: true }); draw(); });
    }
    a.onTime(() => (s.round ? 'ok' : 'fail'));
    draw();
  },
  sounds: { sit: (S, o) => S.tone(o, 340, 0, 0.06, 0.22, 'triangle', 280) }
});
