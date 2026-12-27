/* B1 滴管定量：按住吸取，到刻度放開 */
GS_MINI.add('B1', {
  time: 18,
  icon: '<path d="M50 30h20v40l-10 14-10-14z" fill="var(--panel)" stroke="var(--silk)" stroke-width="3"/><path d="M52 52h16v17l-8 11-8-11z" fill="var(--sanity)"/><rect x="46" y="8" width="28" height="22" rx="10" fill="var(--favor)"/>',
  sounds: { drop: (S, o) => { S.tone(o, 900, 0, 0.09, 0.25, 'sine', 420); S.tone(o, 1300, 0.08, 0.08, 0.14, 'sine', 700); } },
  start(a) {
    const s = Object.assign(a.s, { n: 0, sum: 0, v: 0, on: false, mark: 0, speed: 0.4 });
    const layer = a.svg(`<rect x="146" y="6" width="68" height="60" rx="26" fill="var(--favor)"/><path d="M150 62h60v230l-30 36-30-36z" fill="var(--panel)" stroke="var(--silk)" stroke-width="4"/>
      <clipPath id="b1"><path d="M152 64h56v227l-28 34-28-34z"/></clipPath><rect class="fluid" clip-path="url(#b1)" x="150" width="60" height="340" fill="var(--sanity)"/>
      <g class="mark"><path d="M140 0h80" stroke="#ff6b5e" stroke-width="4"/><path d="M136 0l-14-8v16z" fill="#ff6b5e"/></g>${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<path d="M194 ${290 - i * 25}h16" stroke="var(--silk-dim)" stroke-width="2"/>`).join('')}`);
    const [fluid, mark] = ['.fluid', '.mark'].map((q) => layer.querySelector(q));
    const y = (v) => 290 - v * 220;
    const next = () => {
      s.v = 0; s.on = false; s.wait = false;
      s.mark = 0.35 + a.rng() * 0.55;
      s.speed = 0.38 + a.rng() * 0.2 + a.level * 0.12;
      mark.setAttribute('transform', `translate(0 ${y(s.mark)})`);
      a.note(`第 ${s.n + 1} 管：按住不放，到紅線就放開`);
    };
    const down = () => { if (!s.wait) s.on = true; };
    const up = () => {
      if (!s.on) return;
      s.on = false; s.wait = true;
      const off = Math.abs(s.v - s.mark);
      s.sum += Math.min(0.3, off);
      s.n += 1;
      a.snd('drop');
      a.note(off <= 0.02 ? '剛剛好' : `${s.v > s.mark ? '多' : '少'}了 ${Math.round(off * 100)}%`);
      a.after(0.8, () => (s.n === 3 ? a.end(a.grade(s.sum / 3, [0.03, 0.06, 0.13])) : next()));
    };
    a.s.resume = () => { if (s.on) up(); }; // 暫停時手已經放開了
    const b = a.el('<div class="hold" style="left:60px;top:334px;width:240px;height:60px"><b>按住吸取</b></div>');
    a.drag(b, { down, up });
    a.drag(layer, { down, up });
    a.key(' ', (on) => (on ? down() : up()), { up: true });
    a.tick((dt) => { if (s.on) { s.v = Math.min(1.05, s.v + dt * s.speed); if (s.v >= 1.05) up(); } fluid.setAttribute('y', y(s.v)); });
    a.onTime(() => a.grade((s.sum + (3 - s.n) * 0.3) / 3, [0.03, 0.06, 0.13]));
    next();
  }
});
