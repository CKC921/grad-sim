/* S4 疊伺服器：方塊左右移動，按下時落下，疊越準越高 */
GS_MINI.add('S4', {
  time: 20,
  icon: '<rect x="30" y="62" width="60" height="16" fill="var(--sanity)"/><rect x="34" y="44" width="56" height="16" fill="var(--money)"/><rect x="36" y="26" width="50" height="16" fill="var(--progress)"/><rect x="58" y="6" width="50" height="14" fill="var(--favor)"/>',
  sounds: { drop: (S, o, up) => { S.tone(o, 120 * up, 0, 0.1, 0.3, 'triangle', 80 * up); S.tone(o, 1200, 0.06, 0.04, 0.1, 'square'); } },
  start(a) {
    const goal = 8;
    const H = 36;
    const colors = ['#5cd9ec', '#90e070', '#f7d74a', '#f594bd', '#bda4ff', '#e6a566', '#8fc0ff', '#7fe0bd'];
    const s = Object.assign(a.s, { n: 0, x: 110, w: 140, mx: 0, dir: 1, streak: 0 });
    const layer = a.svg('<rect x="90" y="372" width="180" height="28" fill="#3b4a46"/><text x="180" y="391" text-anchor="middle" font-size="15" fill="#eef2e6">機櫃底座</text>');
    const box = (x, y, w, i) => `<g><rect x="${x}" y="${y}" width="${w}" height="${H - 3}" rx="3" fill="${colors[i % 8]}"/>${w > 26 ? `<circle cx="${x + 10}" cy="${y + 16}" r="3" fill="#14391c"/><path d="M${x + 18} ${y + 16}h${Math.max(0, w - 28)}" stroke="#14391c" stroke-width="3" stroke-dasharray="6 4"/>` : ''}</g>`;
    const y = () => 372 - (s.n + 1) * H;
    let el = null;
    const next = () => {
      s.mx = a.rng() < 0.5 ? 0 : 360 - s.w;
      s.dir = s.mx ? -1 : 1;
      layer.insertAdjacentHTML('beforeend', box(0, y(), s.w, s.n));
      el = layer.lastElementChild;
      a.note(`疊好 ${s.n} 層，目標 ${goal} 層`);
    };
    const drop = () => {
      if (s.wait) return;
      const left = Math.max(s.x, s.mx);
      const right = Math.min(s.x + s.w, s.mx + s.w);
      el.remove();
      if (right - left < 6) { a.miss(); return a.end(result()); }
      const off = Math.abs(s.mx - s.x);
      s.streak = off <= 5 ? s.streak + 1 : 0;
      if (off > 5) { s.x = left; s.w = right - left; } // 夠準就不扣寬度
      layer.insertAdjacentHTML('beforeend', box(s.x, y(), s.w, s.n));
      s.n += 1;
      a.snd('drop', s.streak);
      if (s.n === goal) return a.end(s.w >= (a.level ? 112 : 100) ? 'perfect' : 'good');
      next();
    };
    a.btn({ x: 0, y: 0, w: 360, h: 400, cls: 'clear', label: '放下', key: ' ', show: false }, drop);
    a.tick((dt) => {
      s.mx += s.dir * dt * (150 + s.n * 14 + a.level * 40);
      if (s.mx > 360 - s.w) { s.mx = 360 - s.w; s.dir = -1; } else if (s.mx < 0) { s.mx = 0; s.dir = 1; }
      el.setAttribute('transform', `translate(${s.mx} 0)`);
    });
    const result = () => (s.n >= 6 ? 'good' : s.n >= 3 ? 'ok' : 'fail');
    a.onTime(result);
    next();
  }
});
