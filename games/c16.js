/* C16 盯住考卷：考卷裝進信封後交換位置，找出它在哪 */
GS_MINI.add('C16', {
  time: 32,
  icon: '<g fill="var(--silk)" stroke="var(--copper)" stroke-width="3"><path d="M6 40h32v24H6zM44 40h32v24H44zM82 40h32v24H82z"/><path d="M6 40l16 13 16-13M44 40l16 13 16-13M82 40l16 13 16-13" fill="none"/></g><path d="M24 32q34-30 70 0m-10-4l10 4 2-11" fill="none" stroke="var(--progress)" stroke-width="4"/>',
  sounds: { swap: (S, o) => S.hiss(o, 1200, 0, 0.09, 0.22, 2200, 1) },
  start(a) {
    const n = a.level ? 4 : 3;
    const w = n === 4 ? 82 : 104;
    const gap = 360 / n;
    const s = Object.assign(a.s, { round: 0, right: 0, paper: 0, open: false, spot: [] }); // spot[i] 是第 i 個信封現在的位置
    a.svg('<rect y="230" width="360" height="90" fill="#8a6b48"/><rect y="222" width="360" height="12" fill="#a98458"/>');
    const env = Array.from({ length: n }, () => a.el(`<div class="env16" style="width:${w}px"><i>考卷</i><svg viewBox="0 0 100 70"><path d="M0 0h100v70H0z" fill="#e9d9b0"/><path d="M0 0l50 40L100 0" fill="none" stroke="#b08d4a" stroke-width="4"/></svg></div>`));
    const btns = env.map((_, i) => a.btn({ x: i * gap + 4, y: 326, w: gap - 8, h: 66, cls: 'main', html: '<b>這個</b>', key: String(i + 1) }, () => pick(i)));
    const at = (i, x, y) => { env[i].style.left = x + 'px'; env[i].style.top = (y === undefined ? 160 : y) + 'px'; };
    const home = (k) => k * gap + (gap - w) / 2;
    const lock = (v) => { s.open = v; btns.forEach((b) => { b.disabled = !v; }); };
    function start() {
      s.spot = env.map((_, i) => i);
      s.paper = a.int(0, n - 1);
      env.forEach((e, i) => { at(i, home(i)); e.classList.toggle('show', i === s.paper); });
      lock(false);
      a.note(`第 ${s.round + 1} 次，共 3 次：看好考卷在哪`);
      a.after(1, () => { env[s.paper].classList.remove('show'); a.after(0.3, () => swap(5 + s.round + a.level)); });
    }
    function swap(left) {
      if (!left) { lock(true); a.note('考卷在哪一個信封？'); return; }
      const [i, j] = a.shuffle(s.spot.map((_, k) => k)).slice(0, 2);
      const [p, q] = [s.spot[i], s.spot[j]];
      const long = 0.46 - s.round * 0.05 - a.level * 0.04;
      s.move = { i, j, p, q, t: 0, long, left };
      a.snd('swap');
    }
    a.tick((dt) => {
      const m = s.move;
      if (!m) return;
      m.t = Math.min(1, m.t + dt / m.long);
      const k = m.t * m.t * (3 - 2 * m.t);
      const arc = Math.sin(m.t * Math.PI) * 74;
      at(m.i, home(m.p) + (home(m.q) - home(m.p)) * k, 160 - arc);
      at(m.j, home(m.q) + (home(m.p) - home(m.q)) * k, 160 + arc * 0.7);
      if (m.t < 1) return;
      [s.spot[m.i], s.spot[m.j]] = [m.q, m.p];
      s.move = null;
      a.after(0.07, () => swap(m.left - 1));
    });
    function pick(k) {
      if (!s.open) return;
      lock(false);
      const i = s.spot.indexOf(k);
      env[i].classList.add('show');
      env[s.paper].classList.add('show');
      env[i].querySelector('i').textContent = i === s.paper ? '考卷' : '菜單';
      if (i === s.paper) { s.right += 1; a.hit(); } else a.miss();
      s.round += 1;
      a.after(0.9, () => { env.forEach((e) => { e.classList.remove('show'); e.querySelector('i').textContent = '考卷'; }); if (s.round === 3) a.end(['fail', 'ok', 'good', 'perfect'][s.right]); else start(); });
    }
    a.onTime(() => ['fail', 'ok', 'good', 'perfect'][s.right]);
    start();
  }
});
