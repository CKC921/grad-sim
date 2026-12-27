/* M4 湊總額：從發票裡選幾張，剛好湊到指定金額 */
GS_MINI.add('M4', {
  time: 20,
  // 先選好幾張當答案，再補其他張，所以一定湊得出來
  make(rng, level) {
    const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
    return {
      rounds: [2, level ? 3 : 2].map((k, r) => {
        const set = new Set();
        while (set.size < (level && r ? 7 : 6)) set.add(int(3, level ? 19 : 14) * 10);
        const list = [...set];
        return { list: globalThis.GS_MINI.shuffle(list, rng), goal: list.slice(0, k).reduce((x, y) => x + y, 0) };
      })
    };
  },
  icon: '<rect x="16" y="14" width="38" height="58" fill="var(--silk)"/><rect x="66" y="20" width="38" height="58" fill="var(--copper)"/><path d="M22 26h26M22 38h26M72 32h26M72 44h26" stroke="var(--mask)" stroke-width="4"/>',
  sounds: { paper: (S, o) => S.hiss(o, 2600, 0, 0.07, 0.35, 4200, 1), till: (S, o) => { S.tone(o, 1568, 0, 0.08, 0.14, 'square'); S.tone(o, 2093, 0.08, 0.2, 0.12, 'square'); } },
  start(a) {
    const s = Object.assign(a.s, { n: 0, on: [], wrong: 0, rounds: a.data.rounds });
    const goal = a.el('<p class="goal">湊到 <b></b> 元</p>');
    const sum = a.el('<p class="sum">已選 <b>0</b> 元</p>');
    let tickets = [];
    const total = () => s.on.reduce((t, i) => t + s.rounds[s.n].list[i], 0);
    function next() {
      tickets.forEach((b) => b.remove());
      s.on = [];
      const r = s.rounds[s.n];
      goal.querySelector('b').textContent = r.goal;
      const cols = r.list.length > 6 ? 4 : 3;
      const w = 344 / cols;
      tickets = r.list.map((v, i) => a.btn({ x: 8 + (i % cols) * w + 3, y: 150 + Math.floor(i / cols) * 120, w: w - 6, h: 110, cls: 'ticket', html: `<span>發票</span><b>${v}</b>`, key: String(i + 1) }, () => tap(i)));
      a.note(`第 ${s.n + 1} 題：選出剛好 ${r.goal} 元的發票`);
      draw();
    }
    const draw = () => {
      tickets.forEach((b, i) => { b.classList.toggle('on', s.on.includes(i)); b.setAttribute('aria-pressed', String(s.on.includes(i))); });
      sum.querySelector('b').textContent = total();
      sum.classList.toggle('over', total() > s.rounds[s.n].goal);
    };
    function tap(i) {
      if (s.wait) return;
      s.on = s.on.includes(i) ? s.on.filter((x) => x !== i) : s.on.concat(i);
      a.snd('paper');
      draw();
      if (total() > s.rounds[s.n].goal) { s.wrong += 1; a.note('超過了，拿掉幾張'); }
      if (total() !== s.rounds[s.n].goal) return;
      a.snd('till');
      s.n += 1;
      if (s.n === s.rounds.length) { s.n -= 1; return a.end(a.left() >= a.limit * 0.2 ? 'perfect' : 'good'); }
      s.wait = true;
      a.after(0.5, () => { s.wait = false; next(); });
    }
    a.onTime(() => (s.n >= 1 ? 'ok' : 'fail'));
    next();
  }
});
