/* B4 細胞計數：細胞閃過 2 秒，選出大約有幾個 */
GS_MINI.add('B4', {
  time: 20,
  icon: '<circle cx="60" cy="45" r="38" fill="var(--raised)" stroke="var(--silk-dim)" stroke-width="3"/><circle cx="46" cy="34" r="9" fill="var(--favor)"/><circle cx="72" cy="40" r="9" fill="var(--favor)"/><circle cx="54" cy="62" r="9" fill="var(--favor)"/>',
  sounds: { shutter: (S, o) => { S.hiss(o, 3000, 0, 0.04, 0.4, 1500, 2); S.hiss(o, 1500, 0.07, 0.05, 0.4, 800, 2); } },
  start(a) {
    const s = Object.assign(a.s, { n: 0, right: 0, count: 0, options: [] });
    const layer = a.svg('<circle cx="180" cy="140" r="132" fill="#f3e9d6"/><circle cx="180" cy="140" r="132" fill="none" stroke="var(--line)" stroke-width="8"/><g class="cells"></g>');
    const cells = layer.querySelector('.cells');
    const keys = [0, 1, 2, 3].map((i) => a.btn({ x: 8 + i * 87, y: 310, w: 82, h: 74, cls: 'tile', html: '<b></b>', key: String(i + 1) }, () => answer(i)));
    function next() {
      s.open = false;
      s.count = a.int(8 + s.n * 5, 13 + s.n * 6 + a.level * 6);
      const gap = Math.max(3, Math.round(s.count * 0.28));
      const place = a.int(0, 3);
      s.options = [0, 1, 2, 3].map((i) => s.count + (i - place) * gap);
      if (s.options[0] < 1) s.options = [0, 1, 2, 3].map((i) => s.count + i * gap);
      keys.forEach((b) => { b.disabled = true; b.querySelector('b').textContent = '？'; });
      const spots = [];
      while (spots.length < s.count) { // 不重疊，擠不下時放寬距離
        const [r, t] = [Math.sqrt(a.rng()) * 116, a.rng() * Math.PI * 2];
        const p = [180 + r * Math.cos(t), 140 + r * Math.sin(t)];
        s.tries = (s.tries || 0) + 1;
        if (spots.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 21 - (s.tries % 400) / 40)) spots.push(p);
      }
      cells.innerHTML = spots.map(([x, y]) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="9.500" fill="#d9688f"/><circle r="3.500" fill="#7c2b4d"/></g>`).join('');
      a.snd('shutter');
      a.note(`第 ${s.n + 1} 題：看清楚，只有 2 秒`);
      a.after(2, () => {
        cells.innerHTML = '';
        a.snd('shutter');
        a.note('大約有幾個？');
        keys.forEach((b, i) => { b.disabled = false; b.querySelector('b').textContent = s.options[i]; });
        s.open = true;
      });
    }
    function answer(i) {
      if (!s.open) return;
      s.open = false;
      s.n += 1;
      if (s.options[i] === s.count) { s.right += 1; a.hit(); } else a.miss();
      if (s.n === 3) return a.end(['fail', 'ok', 'good', 'perfect'][s.right]);
      next();
    }
    a.onTime(() => ['fail', 'ok', 'good', 'perfect'][s.right]);
    next();
  }
});
