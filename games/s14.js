/* S14 無人機穿越走廊：按住上升、放開下降，不要撞到牆 */
GS_MINI.add('S14', {
  time: 18,
  icon: '<path d="M0 0h120v16l-40 12-40-10-40 12zM0 90h120V68l-40-8-40 12-40-10z" fill="var(--silk-dim)"/><path d="M36 38h16m16 0h16M44 38v8h32v-8" stroke="var(--copper)" stroke-width="5" fill="none"/><rect x="50" y="42" width="20" height="14" rx="4" fill="var(--sanity)"/>',
  start(a) {
    const s = Object.assign(a.s, { y: 170, v: 0, up: false, hits: 0, safe: 1.5, good: 0, far: 0, ph: [a.rng() * 6, a.rng() * 6] });
    const layer = a.svg('<rect width="360" height="330" fill="#10302a"/><path class="top14" fill="#4b5d57"/><path class="low14" fill="#4b5d57"/><g class="fly14"><path d="M-26-9h20M6-9h20M-16-9v8h32v-8" stroke="#dfe9e4" stroke-width="5" fill="none"/><rect x="-13" y="-6" width="26" height="17" rx="5" fill="#6fb7d9"/><circle cx="6" cy="3" r="4" fill="#1d1206"/></g>');
    const [top, low, fly] = ['.top14', '.low14', '.fly14'].map((q) => layer.querySelector(q));
    a.hold({ x: 20, y: 336, w: 320, h: 60, html: '<b>按住上升</b>', key: ' ' }, (v) => { s.up = v; });
    // 走廊中心和一半的高度，x 是往前飛的距離
    s.mid = (x) => 166 + Math.min(1, x / 300) * (62 * Math.sin(x / 150 + s.ph[0]) + 26 * Math.sin(x / 67 + s.ph[1]));
    s.half = (x) => 86 - Math.min(1, x / 900) * (a.level ? 26 : 16);
    a.tick((dt) => {
      s.far += dt * (a.level ? 125 : 105);
      s.v = Math.max(-150, Math.min(150, s.v + (s.up ? -330 : 290) * dt));
      s.y += s.v * dt;
      s.safe -= dt;
      const [m, h] = [s.mid(s.far), s.half(s.far)];
      const out = Math.abs(s.y - m) > h - 11;
      if (out && s.safe <= 0) { s.hits += 1; s.safe = 1.2; a.miss(); a.note(`碰到牆 ${s.hits} 次`); if (s.hits > 4) return a.end('fail'); }
      if (out) { s.y = Math.max(m - h + 12, Math.min(m + h - 12, s.y)); s.v *= -0.3; }
      s.good = out ? 0 : s.good + dt;
      if (s.good > 2) { s.good = 0; a.hit(); }
      const xs = [...Array(25).keys()].map((i) => i * 15);
      const at = (x) => s.far + x - 90;
      top.setAttribute('d', 'M0 0' + xs.map((x) => `L${x} ${(s.mid(at(x)) - s.half(at(x))).toFixed(1)}`).join('') + 'L360 0z');
      low.setAttribute('d', 'M0 330' + xs.map((x) => `L${x} ${(s.mid(at(x)) + s.half(at(x))).toFixed(1)}`).join('') + 'L360 330z');
      fly.setAttribute('transform', `translate(90 ${s.y.toFixed(1)}) rotate(${(s.v / 14).toFixed(1)})`);
      fly.setAttribute('opacity', s.safe > 0 && s.hits ? 0.55 : 1);
    });
    a.onTime(() => a.grade(s.hits, [0, 1, 3]));
    a.note('按住上升，放開下降');
  }
});
