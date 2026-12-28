/* C32 停機車：控制方向，把機車停進兩台車中間的窄格 */
GS_MINI.add('C32', {
  time: 30,
  icon: '<path d="M14 6v78M106 6v78" stroke="var(--silk)" stroke-width="5"/><rect x="22" y="14" width="18" height="54" rx="8" fill="var(--silk-dim)"/><rect x="80" y="14" width="18" height="54" rx="8" fill="var(--silk-dim)"/><g transform="translate(60 56) rotate(14)"><rect x="-9" y="-26" width="18" height="52" rx="8" fill="var(--favor)"/><path d="M-16-14h32" stroke="var(--silk)" stroke-width="5"/></g>',
  sounds: { bump: (S, o) => { S.tone(o, 120, 0, 0.1, 0.35, 'square', 80); S.hiss(o, 700, 0, 0.08, 0.3, 300, 1); } },
  start(a) {
    const slot = a.int(1, 3);
    const gap = 66;
    const cx = 180 + (slot - 2) * gap;
    const s = Object.assign(a.s, { x: a.pick([70, 180, 290]), y: 262, dir: 0, bumps: 0, stun: 0, slot, cx });
    if (Math.abs(s.x - cx) < 30) s.x = cx > 180 ? 80 : 280; // 不要一開始就對準
    const bike = (c) => `<rect x="-11" y="-34" width="22" height="68" rx="9" fill="${c}" stroke="#1d1206" stroke-width="3"/><path d="M-19-18h38" stroke="#1d1206" stroke-width="5" stroke-linecap="round"/><rect x="-7" y="-4" width="14" height="28" rx="6" fill="#33272a"/><circle cy="-30" r="5" fill="#ffe9a8"/>`;
    const others = [-1, 0, 1, 2, 3, 4, 5].filter((i) => i !== slot).map((i) => 180 + (i - 2) * gap);
    const layer = a.svg(`<rect width="360" height="312" fill="#4a5654"/><rect width="360" height="16" fill="#8f9a8c"/>${[-1, 0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${147 + (i - 2) * gap} 18v96" stroke="#eef2e6" stroke-width="4"/>`).join('')}<rect x="${cx - 31}" y="20" width="62" height="94" fill="#7cab5c" opacity=".45"/>${others.map((x, i) => `<g transform="translate(${x} 66)">${bike(['#5a8fc0', '#9fb0a4', '#d9a93c', '#6b5a8a', '#4f8a3c', '#a07a4e'][i % 6])}</g>`).join('')}<g class="me32">${bike('#c8553d')}</g>`);
    const me = layer.querySelector('.me32');
    const on = { l: false, r: false, f: false, b: false };
    const pad = (x, w, html, k, key) => a.hold({ x, y: 322, w, h: 70, html: `<b>${html}</b>`, key }, (v) => { on[k] = v; });
    pad(4, 80, '左轉', 'l', 'ArrowLeft'); pad(90, 80, '右轉', 'r', 'ArrowRight'); pad(190, 80, '後退', 'b', 'ArrowDown'); pad(276, 80, '前進', 'f', 'ArrowUp');
    const say = () => a.note(`停進綠色的格子　碰到 ${s.bumps} 次`);
    // 車頭、車尾和兩側取六個點，碰到別台車或圍牆就算撞到
    const hit = (x, y, dir) => [[0, -32], [0, 32], [-9, -26], [9, -26], [-9, 26], [9, 26]].some(([p, q]) => {
      const [u, v] = [x + p * Math.cos(dir) - q * Math.sin(dir), y + p * Math.sin(dir) + q * Math.cos(dir)];
      return u < 4 || u > 356 || v < 18 || v > 310 || (v < 100 && others.some((o) => Math.abs(u - o) < 12));
    });
    a.tick((dt) => {
      s.stun = Math.max(0, s.stun - dt);
      const go = s.stun ? 0 : (on.f ? 1 : 0) - (on.b ? 0.8 : 0);
      if (go) {
        const v = (76 + a.level * 14) * go * dt;
        const dir = s.dir + ((on.r ? 1 : 0) - (on.l ? 1 : 0)) * 1.7 * dt * Math.sign(go);
        const [x, y] = [s.x + Math.sin(dir) * v, s.y - Math.cos(dir) * v];
        if (hit(x, y, dir)) { s.bumps += 1; s.stun = 0.35; s.x -= Math.sin(s.dir) * 9 * Math.sign(go); s.y += Math.cos(s.dir) * 9 * Math.sign(go); a.snd('bump'); a.miss(); say(); }
        else Object.assign(s, { x, y, dir });
      }
      me.setAttribute('transform', `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${((s.dir * 180) / Math.PI).toFixed(1)})`);
      if (s.y < 70 && Math.abs(s.x - cx) < 16 && Math.abs(Math.sin(s.dir)) < 0.24) { a.hit(); a.end(a.grade(s.bumps, [0, 2, 5])); }
    });
    a.onTime(() => (s.y < 118 && Math.abs(s.x - cx) < 26 ? 'ok' : 'fail'));
    say();
  }
});
