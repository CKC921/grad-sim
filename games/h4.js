/* H4 毛筆臨摹：沿著筆畫描，不要超出去 */
GS_MINI.add('H4', {
  time: 20,
  icon: '<rect x="20" y="8" width="66" height="74" fill="#f1e8d2"/><path d="M30 40h46M53 18v54" stroke="#c9b38a" stroke-width="10" stroke-linecap="round"/><path d="M30 40h30" stroke="#2a2320" stroke-width="8" stroke-linecap="round"/><path d="M62 38L104 6" stroke="#8a5a2f" stroke-width="7" stroke-linecap="round"/>',
  sounds: { brush: (S, o) => S.hiss(o, 1200, 0, 0.1, 0.16, 800, 0.7), lift: (S, o, up) => S.tone(o, 440 * up, 0, 0.1, 0.16, 'sine', 660 * up) },
  start(a) {
    // 每一筆是幾個點，照書寫順序
    const chars = a.level
      ? [['大', [[70, 150], [290, 150]], [[180, 60], [176, 170], [70, 330]], [[180, 170], [220, 260], [296, 330]]],
        ['木', [[64, 140], [296, 140]], [[180, 50], [180, 340]], [[172, 150], [130, 230], [62, 290]], [[188, 150], [230, 230], [298, 290]]],
        ['天', [[90, 90], [270, 90]], [[64, 180], [296, 180]], [[180, 94], [168, 220], [70, 335]], [[184, 190], [230, 280], [298, 335]]]]
      : [['十', [[64, 180], [296, 180]], [[180, 60], [180, 330]]],
        ['土', [[90, 150], [270, 150]], [[180, 60], [180, 310]], [[60, 314], [300, 314]]],
        ['上', [[170, 60], [170, 310]], [[174, 170], [274, 170]], [[60, 314], [300, 314]]],
        ['工', [[84, 90], [276, 90]], [[180, 94], [180, 306]], [[60, 310], [300, 310]]]];
    const [name, ...strokes] = a.pick(chars);
    const dense = strokes.map((p) => { const out = []; for (let i = 1; i < p.length; i++) { const n = Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 8); for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n]); } return out; });
    const s = Object.assign(a.s, { n: 0, i: 0, ink: 0, off: 0, x: dense[0][0][0], y: dense[0][0][1], dense, step: 0 });
    const d = (p) => 'M' + p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L');
    const layer = a.svg(`<rect x="24" y="14" width="312" height="372" fill="#f1e8d2"/><path d="M180 14v372M24 200h312" stroke="#dccdaa" stroke-width="2" stroke-dasharray="8 8"/>
      ${dense.map((p) => `<path d="${d(p)}" stroke="#d8c69c" stroke-width="42" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`).join('')}<path class="now" stroke="#e6a566" stroke-width="42" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.75"/><g class="ink"></g>
      <g class="start"><circle r="15" fill="#c0483a"/><text y="6" text-anchor="middle" font-size="18" font-weight="700" fill="#fff"></text></g><g class="tip"><path d="M0 0l10-24 12 6-14 22z" fill="#2a2320"/><path d="M14-24L46-92" stroke="#8a5a2f" stroke-width="9" stroke-linecap="round"/></g>`);
    const [now, ink, start, tip] = ['.now', '.ink', '.start', '.tip'].map((q) => layer.querySelector(q));
    let line = [];
    let path = null;
    const ready = () => {
      const p = dense[s.n];
      now.setAttribute('d', d(p));
      start.setAttribute('transform', `translate(${p[0][0]} ${p[0][1]})`);
      start.querySelector('text').textContent = s.n + 1;
      start.style.display = '';
      [s.x, s.y, s.i] = [p[0][0], p[0][1], 0];
      path = null;
      a.note(`「${name}」第 ${s.n + 1} 筆：從紅點描到底`);
      tip.setAttribute('transform', `translate(${s.x} ${s.y})`);
    };
    // 筆走到一個新的位置
    function draw(x, y) {
      const p = dense[s.n];
      const step = Math.hypot(x - s.x, y - s.y);
      if (!path) { ink.insertAdjacentHTML('beforeend', '<path stroke="#2a2320" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'); path = ink.lastElementChild; line = []; start.style.display = 'none'; }
      line.push([x, y]);
      path.setAttribute('d', d(line.length > 1 ? line : [line[0], line[0]]));
      const far = Math.min(...p.map((q) => Math.hypot(q[0] - x, q[1] - y)));
      s.ink += step;
      if (far > 21) s.off += step;
      s.step += step;
      if (s.step > 46) { s.step = 0; a.snd('brush'); }
      [s.x, s.y] = [x, y];
      tip.setAttribute('transform', `translate(${x} ${y})`);
      for (let k = 0; k < 14 && s.i < p.length - 1 && Math.hypot(p[s.i + 1][0] - x, p[s.i + 1][1] - y) < 26; k++) s.i += 1;
      if (s.i < p.length - 1) return;
      s.n += 1;
      s.pen = false;
      a.snd('lift', s.n * 2);
      if (s.n === dense.length) return a.end(result());
      ready();
    }
    const result = () => a.grade(s.off / (s.ink || 1), [0.07, 0.2, 0.4]);
    a.drag(layer, {
      down: (x, y) => { const p = dense[s.n]; if (Math.hypot(p[s.i][0] - x, p[s.i][1] - y) > 40) { a.note('從紅點開始，或接著剛才的地方'); return false; } [s.x, s.y] = [x, y]; s.pen = true; path = null; draw(x, y); },
      move: (x, y) => { if (s.pen) draw(x, y); }, up: () => { s.pen = false; }
    });
    a.tick((dt) => {
      const [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if (!dx && !dy) return;
      const k = (dt * 135) / Math.hypot(dx, dy);
      draw(s.x + dx * k, s.y + dy * k);
    });
    a.onTime(() => (s.n >= dense.length / 2 ? 'ok' : 'fail'));
    ready();
  }
});
