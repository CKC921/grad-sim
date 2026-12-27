/* B9 白血球追細菌：帶著白血球吃掉細菌。細菌會逃，追到牆邊比較好抓 */
GS_MINI.add('B9', {
  time: 16,
  icon: '<path d="M48 14q26-8 34 16 14 22-8 36-26 14-42-4-18-20-2-38 8-8 18-10z" fill="#e9efe6"/><circle cx="56" cy="44" r="11" fill="#bda4ff"/><rect x="90" y="54" width="20" height="10" rx="5" fill="var(--money)" transform="rotate(-24 100 59)"/>',
  sounds: { gulp: (S, o, up) => { S.tone(o, 260 * up, 0, 0.08, 0.3, 'sine', 520 * up); S.tone(o, 180 * up, 0.07, 0.09, 0.22, 'sine', 120 * up); } },
  start(a) {
    const total = a.level ? 11 : 10;
    const s = Object.assign(a.s, { x: 180, y: 200, to: null, got: 0, germs: [], total });
    const layer = a.svg('<rect width="360" height="400" fill="#5a2230"/><path d="M0 70q90 30 180 0t180 0M0 330q90-30 180 0t180 0" stroke="#743041" stroke-width="22" fill="none"/>');
    for (let i = 0; i < total; i++) {
      let p;
      do { p = [a.int(24, 336), a.int(24, 376)]; } while (Math.hypot(p[0] - 180, p[1] - 200) < 80);
      layer.insertAdjacentHTML('beforeend', '<g><rect x="-13" y="-7" width="26" height="14" rx="7" fill="#90e070"/><circle cx="6" cy="-1" r="2.500" fill="#14391c"/><path d="M-13 0q-6-5-10 0" stroke="#90e070" stroke-width="3" fill="none"/></g>');
      const t = a.rng() * 6.28;
      s.germs.push({ x: p[0], y: p[1], t, el: layer.lastElementChild });
    }
    layer.insertAdjacentHTML('beforeend', '<g class="cell"><circle r="28" fill="#e9efe6" opacity="0.94"/><circle cx="-6" cy="4" r="11" fill="#bda4ff"/><circle cx="8" cy="-4" r="9" fill="#a58be6"/></g>');
    const cell = layer.lastElementChild;
    const say = () => a.note(`吃掉 ${s.got}／${total}`);
    a.drag(layer, { down: (x, y) => { s.to = [x, y]; }, move: (x, y) => { s.to = [x, y]; }, up: () => { s.to = null; } });
    a.tick((dt) => {
      let [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if (!dx && !dy && s.to) { dx = s.to[0] - s.x; dy = s.to[1] - s.y; }
      const len = Math.hypot(dx, dy);
      if (len > 0.5) { const v = Math.min(s.to ? len / dt : 999, 235); s.x += (dx / len) * v * dt; s.y += (dy / len) * v * dt; }
      s.x = Math.max(24, Math.min(336, s.x));
      s.y = Math.max(24, Math.min(376, s.y));
      cell.setAttribute('transform', `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`);
      for (const g of s.germs.slice()) {
        const d = Math.hypot(g.x - s.x, g.y - s.y);
        if (d < 36) { s.germs.splice(s.germs.indexOf(g), 1); g.el.remove(); s.got += 1; a.snd('gulp', Math.min(10, s.got)); say(); continue; }
        if (d < 105) g.t = Math.atan2(g.y - s.y, g.x - s.x) + Math.sin(a.time() * 5 + g.x) * 0.4; // 被追就逃
        else g.t += (a.rng() - 0.5) * dt * 6;
        const v = d < 105 ? 88 + a.level * 16 : 34;
        g.x += Math.cos(g.t) * v * dt;
        g.y += Math.sin(g.t) * v * dt;
        if (g.x < 18 || g.x > 342) { g.x = Math.max(18, Math.min(342, g.x)); g.t = Math.PI - g.t; }
        if (g.y < 18 || g.y > 382) { g.y = Math.max(18, Math.min(382, g.y)); g.t = -g.t; }
        g.el.setAttribute('transform', `translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) rotate(${((g.t * 180) / Math.PI).toFixed(0)})`);
      }
      if (!s.germs.length) a.end('perfect');
    });
    a.onTime(() => (s.got >= total - 2 ? 'good' : s.got >= total / 2 ? 'ok' : 'fail'));
    say();
  }
});
