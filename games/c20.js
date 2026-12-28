/* C20 跟著雷射筆：教授的紅點到處亂晃，讓你的圈圈一直套住它 */
GS_MINI.add('C20', {
  time: 15,
  icon: '<rect x="10" y="10" width="100" height="60" rx="4" fill="var(--silk)"/><path d="M24 58l22-24 18 12 28-26" fill="none" stroke="var(--silk-dim)" stroke-width="4"/><circle cx="72" cy="38" r="6" fill="#e0523f"/><circle cx="72" cy="38" r="14" fill="none" stroke="var(--copper)" stroke-width="4"/>',
  start(a) {
    const r = 36;
    const s = Object.assign(a.s, { x: 180, y: 200, me: [180, 200], off: 0, on: 0, ph: [a.rng() * 6, a.rng() * 6, a.rng() * 6] });
    const layer = a.svg(`<rect x="8" y="8" width="344" height="384" rx="8" fill="#f2efe2"/><path d="M40 60h200M40 90h260M40 120h160M50 330V200M50 330h240M80 330v-50M130 330v-90M180 330v-70M230 330v-110" stroke="#c9c6b4" stroke-width="12"/><circle class="ring20" r="${r}" fill="none" stroke="var(--copper)" stroke-width="6"/><circle class="laser20" r="9" fill="#ff3b2e"/>`);
    const [ring, dot] = ['.ring20', '.laser20'].map((q) => layer.querySelector(q));
    const area = a.el('<div class="touch"></div>');
    a.drag(area, { down: (x, y) => { s.to = [x, y]; }, move: (x, y) => { s.to = [x, y]; } });
    area.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; const b = area.getBoundingClientRect(); s.to = [((e.clientX - b.left) / b.width) * 360, ((e.clientY - b.top) / b.height) * 400]; });
    const keep = (v, hi) => Math.max(24, Math.min(hi, v));
    a.tick((dt) => {
      const t = a.time() * (1 + a.level * 0.18);
      const [p, q, w] = s.ph;
      s.x = 180 + 88 * Math.sin(t * 1.1 + p) + 52 * Math.sin(t * 2.3 + q);
      s.y = 200 + 96 * Math.sin(t * 0.9 + w) + 58 * Math.sin(t * 1.9 + p);
      const [dx, dy] = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)];
      if (dx || dy) { s.to = null; s.me = [keep(s.me[0] + dx * 290 * dt, 336), keep(s.me[1] + dy * 290 * dt, 376)]; }
      if (s.to) s.me = [keep(s.to[0], 336), keep(s.to[1], 376)];
      const ok = Math.hypot(s.me[0] - s.x, s.me[1] - s.y) <= r;
      if (a.time() > 1) { if (ok) { s.on += dt; if (s.on > 1.2) { s.on = 0; a.hit(); } } else s.off += dt; }
      ring.setAttribute('stroke', ok ? '#4f9a55' : '#d9534f');
      ring.setAttribute('cx', s.me[0]); ring.setAttribute('cy', s.me[1]);
      dot.setAttribute('cx', s.x.toFixed(1)); dot.setAttribute('cy', s.y.toFixed(1));
      if (s.was !== ok) a.note(ok ? '跟住了' : '「你有在看嗎？」快跟上');
      s.was = ok;
    });
    a.onTime(() => a.grade(s.off / a.limit, [0.14, 0.32, 0.6]));
  }
});
