/* M6 滑名片：控制力道把名片滑過桌面，停在客戶面前。往後拉越多，滑得越遠 */
GS_MINI.add('M6', {
  time: 20,
  icon: '<path d="M22 86L38 6h44l16 80z" fill="#8a5a2f"/><rect x="48" y="58" width="24" height="15" fill="var(--silk)"/><path d="M60 52V22m-7 8l7-9 7 9" stroke="var(--copper)" stroke-width="5" fill="none"/>',
  sounds: { slide: (S, o) => S.hiss(o, 1400, 0, 0.35, 0.35, 500, 0.8), land: (S, o, up) => S.tone(o, 520 * up, 0, 0.09, 0.2, 'triangle') },
  start(a) {
    const s = Object.assign(a.s, { n: 0, sum: 0, pull: 0, y: 270, goal: 0, sliding: false });
    const START = 270;
    const layer = a.svg(`<rect width="360" height="400" fill="#33413d"/><path d="M40 400L70 20h220l30 380z" fill="#8a5a2f"/><path d="M70 20h220" stroke="#b07a45" stroke-width="8"/><g class="zone"><rect x="86" y="-26" width="188" height="52" rx="8" fill="var(--money)" opacity="0.28"/><path d="M92 0h176" stroke="var(--money)" stroke-width="4" stroke-dasharray="10 8"/><circle cx="312" cy="-6" r="17" fill="#f2c79e"/><path d="M295-8q2-20 17-20t17 20q-17-8-34 0z" fill="#33272a"/><path d="M292 34q0-22 20-22t20 22z" fill="#4a5a86"/></g>
      <path class="band" stroke="var(--copper)" stroke-width="5" stroke-dasharray="3 7" fill="none"/>`);
    const [zone, band] = ['.zone', '.band'].map((q) => layer.querySelector(q));
    const card = a.el('<div class="namecard"><b>王小研</b><span>碩士生</span></div>');
    const FAR = 2.6; // 往後拉 1 格，前進幾格
    const draw = () => {
      card.style.top = s.y + (s.sliding ? 0 : s.pull) - 26 + 'px';
      band.setAttribute('d', s.pull && !s.sliding ? `M180 ${START}V${START + s.pull}` : '');
    };
    const setPull = (v) => { s.pull = Math.max(0, Math.min(100, v)); if (s.pull) a.note(`力道 ${Math.round(s.pull)}`); draw(); };
    function next() {
      s.pull = 0; s.y = START; s.sliding = false;
      let g;
      do { g = a.int(44, 196); } while (Math.abs(g - s.goal) < 45);
      s.goal = g;
      zone.setAttribute('transform', `translate(0 ${g})`);
      a.note(`第 ${s.n + 1} 張：把名片往後拉，再放手`);
      draw();
    }
    function shoot() {
      if (s.sliding || s.pull < 6) return;
      s.sliding = true;
      s.to = START - s.pull * FAR; // 停下的位置
      s.from = START;
      s.t = 0;
      a.snd('slide');
    }
    let grab = 0;
    a.drag(card, { down: (x, y) => { if (s.sliding) return false; grab = y - s.pull; }, move: (x, y) => { if (!s.sliding) setPull(y - grab); }, up: shoot });
    a.key('Enter', shoot);
    a.tick((dt) => {
      if (!s.sliding) { const d = a.held('ArrowDown') - a.held('ArrowUp'); if (d) setPull(s.pull + d * dt * 45); return; }
      if (s.t >= 1) return;
      s.t = Math.min(1, s.t + dt / 0.9);
      s.y = s.from + (s.to - s.from) * (1 - (1 - s.t) ** 2.2);
      draw();
      if (s.t < 1) return;
      const off = Math.abs(s.y - s.goal);
      s.sum += Math.min(90, off);
      s.n += 1;
      a.snd('land', off < 12 ? 9 : 0);
      a.note(off < 8 ? '剛好停在面前' : s.y < s.goal ? `多滑了 ${Math.round(off)} 格` : `少滑了 ${Math.round(off)} 格`);
      a.after(0.8, () => (s.n === 3 ? a.end(a.grade(s.sum / 3, [14, 28, 55])) : next()));
    });
    a.onTime(() => a.grade((s.sum + (3 - s.n) * 90) / 3, [0, 28, 55]));
    next();
  }
});
