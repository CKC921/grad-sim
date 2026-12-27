/* S6 開關湊數：切換標著 1、2、4、8、16 的開關，湊出目標數字 */
GS_MINI.add('S6', {
  time: 20,
  // 連續三題，每題的目標都不一樣，也不會跟目前的數字相同
  make(rng, level) {
    const list = [];
    while (list.length < 3) {
      const n = (level ? 5 : 3) + Math.floor(rng() * (level ? 27 : 27));
      if (n <= 31 && !list.includes(n)) list.push(n);
    }
    return { list };
  },
  icon: '<rect x="16" y="14" width="24" height="60" rx="12" fill="var(--money)"/><circle cx="28" cy="27" r="9" fill="var(--mask)"/><rect x="48" y="14" width="24" height="60" rx="12" fill="var(--line)"/><circle cx="60" cy="61" r="9" fill="var(--silk)"/><rect x="80" y="14" width="24" height="60" rx="12" fill="var(--money)"/><circle cx="92" cy="27" r="9" fill="var(--mask)"/>',
  sounds: { flip: (S, o) => { S.hiss(o, 2800, 0, 0.03, 0.5, 1500, 3); S.tone(o, 330, 0.01, 0.05, 0.16, 'square'); } },
  start(a) {
    const bits = [16, 8, 4, 2, 1];
    const s = Object.assign(a.s, { n: 0, on: [0, 0, 0, 0, 0], list: a.data.list, extra: 0 });
    const goal = a.el('<p class="goal">湊出 <b></b></p>');
    const sum = a.el('<p class="sum">目前 <b>0</b></p>');
    const total = () => bits.reduce((t, b, i) => t + b * s.on[i], 0);
    const keys = bits.map((b, i) => a.btn({ x: 8 + i * 70, y: 190, w: 64, h: 180, cls: 'switch', html: `<i></i><b>${b}</b>`, key: String(i + 1) }, () => {
      if (s.wait) return;
      s.on[i] = 1 - s.on[i];
      s.moves = (s.moves || 0) + 1;
      a.snd('flip');
      draw();
      if (total() !== s.list[s.n]) return;
      s.extra += s.moves - s.need;
      s.n += 1;
      a.hit();
      if (s.n === 3) return a.end(a.left() >= a.limit * 0.25 ? 'perfect' : 'good');
      s.wait = true;
      a.after(0.35, () => { s.wait = false; next(); });
    }));
    function draw() {
      keys.forEach((k, i) => { k.classList.toggle('on', !!s.on[i]); k.setAttribute('aria-pressed', String(!!s.on[i])); });
      sum.querySelector('b').textContent = total();
    }
    function next() {
      s.moves = 0;
      s.need = bits.filter((b, i) => !!(s.list[s.n] & b) !== !!s.on[i]).length;
      goal.querySelector('b').textContent = s.list[s.n];
      a.note(`第 ${s.n + 1} 題：打開的開關加起來要等於 ${s.list[s.n]}`);
      draw();
    }
    a.onTime(() => ['fail', 'ok', 'ok'][s.n]);
    next();
  }
});
