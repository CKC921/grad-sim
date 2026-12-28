/* H14 皮影戲：拖動手腳，擺出和左邊一樣的姿勢 */
GS_MINI.add('H14', {
  time: 45,
  icon: '<rect x="8" y="6" width="104" height="66" fill="#f0d9a0"/><circle cx="60" cy="22" r="9"/><path d="M60 30v22M60 34L36 22M60 34l26 10M60 52L46 70M60 52l18 16" stroke="#1d1206" stroke-width="7"/><path d="M34 88V24M88 88V46" stroke="var(--copper)" stroke-width="3"/>',
  start(a) {
    // 四肢：接在哪裡、可以轉的範圍（度，0 是往下，往畫面右邊為正）
    const LIMB = [[[-15, -46], [-170, -10]], [[15, -46], [10, 170]], [[-10, 6], [-80, 10]], [[10, 6], [-10, 80]]];
    const LEN = 62;
    const s = Object.assign(a.s, { n: 0, goal: [], now: [-45, 45, -20, 20], pick: 0, sum: 0, open: true });
    const layer = a.svg('<rect x="4" y="4" width="352" height="306" rx="8" fill="#6b4422"/><rect x="14" y="14" width="160" height="286" fill="#f0d9a0"/><rect x="186" y="14" width="160" height="286" fill="#fbeecb"/><g class="want14"></g><g class="mine14"></g>');
    a.el('<b class="tag14" style="left:14px">照這個</b>');
    a.el('<b class="tag14" style="left:186px">你的</b>');
    const [want, mine] = ['.want14', '.mine14'].map((q) => layer.querySelector(q));
    const tip = (i, deg) => { const r = (deg * Math.PI) / 180; const [x, y] = LIMB[i][0]; return [x + Math.sin(r) * LEN, y + Math.cos(r) * LEN]; };
    const body = (list, color, hands) => `<g stroke="${color}" stroke-width="17" stroke-linecap="round">${list.map((d, i) => `<path d="M${LIMB[i][0]}L${tip(i, d)}"/>`).join('')}</g><path d="M-20-54h40l-6 66h-28z" fill="${color}"/><circle cy="-80" r="21" fill="${color}"/><path d="M-22-92l44 0-10-16h-24z" fill="${color}"/>${hands ? list.map((d, i) => { const [x, y] = tip(i, d); return `<circle cx="${x}" cy="${y}" r="14" fill="${i === s.pick ? '#e39a52' : '#4b9fb0'}" stroke="#1d1206" stroke-width="3"/>`; }).join('') : ''}`;
    const draw = () => { want.innerHTML = `<g transform="translate(94 168)">${body(s.goal, '#2a1a10')}</g>`; mine.innerHTML = `<g transform="translate(266 168)">${body(s.now, '#8a3a2a', true)}</g>`; };
    const set = (i, d) => { s.now[i] = Math.max(LIMB[i][1][0], Math.min(LIMB[i][1][1], d)); draw(); };
    function next() {
      s.goal = LIMB.map(([, [lo, hi]], i) => { let d; do { d = a.int(lo, hi); } while (Math.abs(d - s.now[i]) < 22); return d; });
      s.open = true;
      a.note(`第 ${s.n + 1} 個姿勢，共 3 個　拖動手和腳`);
      draw();
    }
    const area = a.el('<div class="touch" style="left:180px;bottom:90px"></div>');
    a.drag(area, {
      down: (x, y) => { if (!s.open) return false; const far = s.now.map((d, i) => { const [p, q] = tip(i, d); return Math.hypot(p + 266 - x, q + 168 - y); }); const i = far.indexOf(Math.min(...far)); if (far[i] > 46) return false; s.pick = i; draw(); },
      move: (x, y) => { const [px, py] = LIMB[s.pick][0]; let d = (Math.atan2(x - 266 - px, y - 168 - py) * 180) / Math.PI; const [lo, hi] = LIMB[s.pick][1]; const mid = (lo + hi) / 2; while (d - mid > 180) d -= 360; while (d - mid < -180) d += 360; set(s.pick, d); }
    });
    [0, 1, 2, 3].forEach((i) => a.key(String(i + 1), () => { s.pick = i; draw(); }));
    a.tick((dt) => { const d = (a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0); if (d && s.open) set(s.pick, s.now[s.pick] + d * dt * 95); });
    a.btn({ x: 60, y: 322, w: 240, h: 68, cls: 'main', html: '<b>就是這樣</b>', key: 'Enter', show: false }, () => {
      if (!s.open) return;
      s.open = false;
      const off = s.goal.reduce((t, g, i) => t + Math.abs(g - s.now[i]), 0) / 4;
      s.sum += Math.min(60, off);
      s.n += 1;
      if (off < 16) a.hit(); else a.miss();
      a.note(off < 10 ? '一模一樣' : off < 20 ? '很像了' : `平均差 ${Math.round(off)} 度`);
      a.after(0.8, () => (s.n === 3 ? a.end(a.grade(s.sum / 3, [13, 22, 36])) : next()));
    });
    a.onTime(() => a.grade((s.sum + (3 - s.n) * 60) / 3, [0, 22, 36]));
    next();
  }
});
