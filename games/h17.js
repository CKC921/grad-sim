/* H17 展場打光：轉動三盞燈，照亮所有展品 */
GS_MINI.add('H17', {
  time: 40,
  icon: '<path d="M22 4L4 84h40zM98 4L76 84h40z" fill="#f0e08a" opacity=".6"/><path d="M14 2h16v12H14zM90 2h16v12H90z" fill="var(--silk)"/><path d="M16 66h16v18H16zM88 66h16v18H88z" fill="var(--copper)"/><path d="M52 66h16v18H52z" fill="var(--silk-dim)"/>',
  LAMP: [[60, 34], [180, 26], [300, 34]],
  // 先決定三盞燈的答案，再把展品放在光裡面
  make(rng, level) {
    const { LAMP, angle } = GS_MINI.games.H17;
    const HALF = level ? 9 : 11;
    const need = level ? [2, 2, 2] : [2, 1, 2];
    for (;;) {
      const sol = LAMP.map(([x]) => { const lo = Math.max(-55, (Math.atan2(30 - x, 250) * 180) / Math.PI); const hi = Math.min(55, (Math.atan2(330 - x, 250) * 180) / Math.PI); return lo + rng() * (hi - lo); });
      const list = [];
      let guard = 0;
      LAMP.forEach(([x, y], i) => { for (let k = 0; k < need[i] && guard < 200;) { guard++; const t = ((sol[i] + (rng() - 0.5) * HALF) * Math.PI) / 180; const r = 130 + rng() * 170; const p = [Math.round(x + Math.sin(t) * r), Math.round(y + Math.cos(t) * r)]; if (p[0] < 28 || p[0] > 332 || p[1] < 130 || p[1] > 300 || list.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 54)) continue; list.push(p); k++; } });
      if (list.length < need[0] + need[1] + need[2]) continue;
      const start = sol.map((v) => Math.max(-58, Math.min(58, v > 0 ? v - 38 - rng() * 12 : v + 38 + rng() * 12)));
      const lit = (l) => list.filter((p) => LAMP.some((q, i) => Math.abs(angle(q, p) - l[i]) <= HALF - 0.5)).length;
      if (lit(sol) === list.length && lit(start) <= 2) return { list, start, HALF };
    }
  },
  angle: (l, p) => (Math.atan2(p[0] - l[0], p[1] - l[1]) * 180) / Math.PI,
  start(a) {
    const { LAMP, angle } = GS_MINI.games.H17;
    const { list, start, HALF } = a.data;
    const s = Object.assign(a.s, { deg: start.slice(), pick: 0, lit: 0, hold: 0, open: true });
    const ART = ['<path d="M-12 16h24l-4-14q10-10-2-20h-12q-12 10-2 20z"/>', '<path d="M-14 16h28v-8h-6v-20h-16v20h-6zM-12-12L0-20l12 8z"/>', '<circle cy="-6" r="12"/><path d="M-12 16h24l-6-12h-12z"/>'];
    const COLOR = ['#f0c04a', '#6fb7d9', '#e58fb0'];
    const layer = a.svg('<rect width="360" height="322" fill="#141c26"/><path d="M0 14h360" stroke="#4b5d57" stroke-width="10"/><g class="beam17"></g><g class="show17"></g><g class="lamp17"></g>');
    const [beam, show, lamp] = ['.beam17', '.show17', '.lamp17'].map((q) => layer.querySelector(q));
    const on = (p) => LAMP.some((l, i) => Math.abs(angle(l, p) - s.deg[i]) <= HALF);
    const btns = LAMP.map((_, i) => a.btn({ x: 6 + i * 118, y: 330, w: 112, h: 64, cls: 'lampb17', html: `<b style="color:${COLOR[i]}">燈 ${i + 1}</b>`, key: String(i + 1), show: false }, () => { s.pick = i; draw(); }));
    function draw() {
      const ray = (l, d, r) => { const t = (d * Math.PI) / 180; return `${(l[0] + Math.sin(t) * r).toFixed(1)} ${(l[1] + Math.cos(t) * r).toFixed(1)}`; };
      beam.innerHTML = LAMP.map((l, i) => `<path d="M${l}L${ray(l, s.deg[i] - HALF, 330)}L${ray(l, s.deg[i] + HALF, 330)}z" fill="${COLOR[i]}" opacity="${i === s.pick ? 0.5 : 0.3}"/>`).join('');
      show.innerHTML = list.map((p, i) => { const ok = on(p); return `<g transform="translate(${p})"><circle r="25" fill="${ok ? '#fff6d0' : '#26323d'}" stroke="${ok ? '#a6d874' : '#5b6d77'}" stroke-width="4"/><g fill="${ok ? '#8a5a2f' : '#5b6d77'}">${ART[i % 3]}</g></g>`; }).join('');
      lamp.innerHTML = LAMP.map((l, i) => `<g transform="translate(${l}) rotate(${-s.deg[i]})"><path d="M-13-16h26l6 28h-38z" fill="${COLOR[i]}" stroke="${i === s.pick ? '#fff' : '#1d1206'}" stroke-width="4"/></g>`).join('');
      btns.forEach((b, i) => b.classList.toggle('on', i === s.pick));
      const n = list.filter(on).length;
      if (n > s.lit) a.hit();
      s.lit = n;
      a.note(`照亮 ${n} 件，共 ${list.length} 件`);
    }
    const aim = (d) => { if (!s.open) return; s.deg[s.pick] = Math.max(-62, Math.min(62, d)); draw(); };
    const area = a.el('<div class="touch" style="bottom:78px"></div>');
    a.drag(area, { down: (x, y) => { if (y < 78) { s.pick = Math.min(2, Math.floor(x / 120)); draw(); return true; } aim(angle(LAMP[s.pick], [x, y])); return true; }, move: (x, y) => { if (y > 70) aim(angle(LAMP[s.pick], [x, y])); } });
    a.tick((dt) => {
      const d = (a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0);
      if (d) aim(s.deg[s.pick] + d * dt * 48);
      s.hold = s.lit === list.length ? s.hold + dt : 0;
      if (s.hold > 0.5 && s.open) { s.open = false; a.end(a.spare(0.35) ? 'perfect' : 'good'); }
    });
    a.onTime(() => (s.lit >= list.length - 1 ? 'ok' : 'fail'));
    draw();
  }
});
