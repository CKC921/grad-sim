/* H16 放黑膠：用手畫圓轉唱片，讓速度一直在綠色範圍 */
GS_MINI.add('H16', {
  time: 18,
  icon: '<circle cx="54" cy="46" r="38" fill="#1d1d20" stroke="var(--silk-dim)" stroke-width="3"/><circle cx="54" cy="46" r="24" fill="none" stroke="#555" stroke-width="2"/><circle cx="54" cy="46" r="11" fill="var(--favor)"/><path d="M108 8L84 52" stroke="var(--copper)" stroke-width="6"/>',
  start(a) {
    const [CX, CY] = [180, 176];
    const [LO, HI] = a.level ? [3.0, 4.6] : [2.7, 4.9]; // 每秒轉幾弧度，大約 1.7 秒一圈
    const s = Object.assign(a.s, { w: 0, deg: 0, acc: 0, last: null, out: 0, on: 0, LO, HI });
    const layer = a.svg(`<rect width="360" height="400" fill="#6b4422"/><g class="disc16"><circle cx="${CX}" cy="${CY}" r="158" fill="#1d1d20"/>${[140, 122, 104, 86].map((r) => `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="#45454c" stroke-width="3"/>`).join('')}<circle cx="${CX}" cy="${CY}" r="52" fill="#c8553d"/><text x="${CX}" y="${CY - 18}" text-anchor="middle" font-size="19" font-weight="700" fill="#f2efe2">學士歌</text><circle cx="${CX}" cy="${CY + 112}" r="12" fill="#f0c04a"/></g><circle cx="${CX}" cy="${CY}" r="6" fill="#f2efe2"/><path d="M344 20L262 128" stroke="#cfd8d6" stroke-width="9" stroke-linecap="round"/><rect x="30" y="352" width="300" height="28" rx="14" fill="#10201b"/><rect x="${30 + (LO / 7) * 300}" y="352" width="${((HI - LO) / 7) * 300}" height="28" fill="#4f9a55"/><circle class="pin16" cy="366" r="17" fill="#f2efe2" stroke="#1d1206" stroke-width="4"/>`);
    const [disc, pin] = ['.disc16', '.pin16'].map((q) => layer.querySelector(q));
    const area = a.el('<div class="touch"></div>');
    const ang = (x, y) => Math.atan2(y - CY, x - CX);
    a.drag(area, {
      down: (x, y) => { s.last = ang(x, y); },
      move: (x, y) => { if (Math.hypot(x - CX, y - CY) < 24) return; let d = ang(x, y) - s.last; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; s.acc += d; s.last = ang(x, y); },
      up: () => { s.last = null; }
    });
    a.key(' ', () => {}, { up: true }); // 登記這個鍵，才讀得到按住
    a.tick((dt) => {
      const hand = s.acc / dt;
      s.acc = 0;
      if (a.held('ArrowRight') || a.held(' ')) s.w += dt * 4.2;
      else if (s.last !== null) s.w += (Math.max(-9, Math.min(9, hand)) - s.w) * Math.min(1, dt * 4);
      else s.w *= Math.exp(-dt * 0.55); // 放手以後會慢慢停
      s.w = Math.max(-1, Math.min(7, s.w));
      s.deg += (s.w * dt * 180) / Math.PI;
      const ok = s.w >= LO && s.w <= HI;
      if (a.time() > 2.5) { if (ok) s.on += dt; else s.out += dt; if (s.on > 1.3) { s.on = 0; a.hit(); } }
      disc.setAttribute('transform', `rotate(${s.deg.toFixed(1)} ${CX} ${CY})`);
      pin.setAttribute('cx', (30 + (Math.max(0, s.w) / 7) * 300).toFixed(1));
      const st = ok ? 0 : s.w < LO ? 1 : 2;
      if (st !== s.st) { s.st = st; a.note(['速度剛好', '太慢了，歌都變低音', '太快了，歌手快喘不過來'][st]); }
    });
    a.onTime(() => a.grade(s.out / (a.limit - 2.5), [0.24, 0.42, 0.65]));
  }
});
