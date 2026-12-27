/* M7 拉趨勢線：拖動直線兩端，盡量貼近所有的點 */
GS_MINI.add('M7', {
  time: 20,
  icon: '<path d="M12 8v72h98" stroke="var(--silk)" stroke-width="4" fill="none"/><path d="M20 70L104 18" stroke="var(--copper)" stroke-width="5"/><circle cx="34" cy="54" r="5" fill="var(--sanity)"/><circle cx="54" cy="54" r="5" fill="var(--sanity)"/><circle cx="72" cy="34" r="5" fill="var(--sanity)"/><circle cx="92" cy="30" r="5" fill="var(--sanity)"/>',
  sounds: { snap: (S, o) => { S.tone(o, 440, 0, 0.06, 0.2, 'triangle', 660); S.hiss(o, 3000, 0.03, 0.04, 0.2, 2000, 3); } },
  start(a) {
    const s = Object.assign(a.s, { n: 0, sum: 0, at: 0, l: 0, r: 0, dots: [] });
    const layer = a.svg('<rect x="24" y="16" width="312" height="300" fill="#0a1f1b" stroke="var(--line)" stroke-width="2"/><path d="M24 91h312M24 166h312M24 241h312" stroke="var(--line)" opacity="0.6"/><g class="dots"></g><path class="line" stroke="var(--copper)" stroke-width="5"/>');
    const dots = layer.querySelector('.dots');
    const line = layer.querySelector('.line');
    const ends = [24, 336].map((x) => a.el(`<i class="grab" style="left:${x === 24 ? 0 : 310}px"></i>`));
    // 最小平方法的答案，比較玩家的線多了多少誤差
    const fit = () => {
      const n = s.dots.length;
      const [mx, my] = [0, 1].map((k) => s.dots.reduce((t, d) => t + d[k], 0) / n);
      const k = s.dots.reduce((t, d) => t + (d[0] - mx) * (d[1] - my), 0) / s.dots.reduce((t, d) => t + (d[0] - mx) ** 2, 0);
      return [my + k * (24 - mx), my + k * (336 - mx)];
    };
    const off = () => (Math.abs(s.l - s.best[0]) + Math.abs(s.r - s.best[1])) / 2; // 平均差幾格
    const draw = () => {
      line.setAttribute('d', `M24 ${s.l}L336 ${s.r}`);
      ends.forEach((e, i) => { e.style.top = (i ? s.r : s.l) - 25 + 'px'; e.classList.toggle('at', i === s.at); });
    };
    const set = (i, y) => { const v = Math.max(18, Math.min(314, y)); if (i) s.r = v; else s.l = v; s.at = i; draw(); };
    ends.forEach((e, i) => a.drag(e, { down: () => { if (s.wait) return false; s.at = i; draw(); }, move: (x, y) => set(i, y) }));
    a.key('ArrowLeft', () => { s.at = 0; draw(); });
    a.key('ArrowRight', () => { s.at = 1; draw(); });
    a.tick((dt) => { const d = a.held('ArrowDown') - a.held('ArrowUp'); if (d && !s.wait) set(s.at, (s.at ? s.r : s.l) + d * dt * 130); });
    function next() {
      const [y0, y1] = [a.int(50, 280), a.int(50, 280)];
      s.dots = Array.from({ length: 11 }, (_, i) => { const x = 44 + i * 27; return [x, Math.max(24, Math.min(308, y0 + ((y1 - y0) * (x - 24)) / 312 + (a.rng() - 0.5) * (56 + a.level * 24)))]; });
      s.best = fit();
      dots.innerHTML = s.dots.map(([x, y]) => `<circle cx="${x}" cy="${y.toFixed(1)}" r="6" fill="var(--sanity)"/>`).join('');
      s.l = s.best[0] > 165 ? 40 : 290;
      s.r = s.best[1] > 165 ? 40 : 290;
      a.note(`第 ${s.n + 1} 張圖：拖兩端的圓點，讓線穿過點的中間`);
      draw();
    }
    a.btn({ x: 90, y: 332, w: 180, h: 58, cls: 'main', html: '<b>就這條</b>', key: 'Enter', show: false }, () => {
      if (s.wait) return;
      const d = off();
      s.sum += Math.min(120, d);
      s.n += 1;
      s.wait = true;
      a.snd('snap');
      layer.insertAdjacentHTML('beforeend', `<path class="best" d="M24 ${s.best[0]}L336 ${s.best[1]}" stroke="var(--money)" stroke-width="3" stroke-dasharray="8 7"/>`);
      a.note(`平均差 ${Math.round(d)} 格`);
      a.after(0.9, () => {
        if (s.n === 2) return a.end(a.grade(s.sum / 2, [14, 28, 55]));
        s.wait = false;
        layer.querySelector('.best').remove();
        next();
      });
    });
    a.onTime(() => a.grade((s.sum + (2 - s.n) * Math.min(120, off())) / 2, [0, 28, 55]));
    next();
  }
});
