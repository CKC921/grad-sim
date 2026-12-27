/* C8 貼發票：把發票拖進框裡貼齊。一放手就黏住，不能再移 */
GS_MINI.add('C8', {
  time: 18,
  icon: '<rect x="14" y="8" width="92" height="74" fill="var(--silk)"/><rect x="26" y="20" width="40" height="50" fill="none" stroke="var(--mask)" stroke-width="4" stroke-dasharray="7 5"/><rect x="52" y="28" width="40" height="50" fill="var(--copper)" transform="rotate(8 72 53)"/>',
  sounds: { stick: (S, o) => { S.hiss(o, 1000, 0, 0.09, 0.45, 400, 1); S.tone(o, 260, 0.02, 0.07, 0.2, 'triangle'); } },
  start(a) {
    const sizes = [[120, 84], [96, 120], [150, 66], [108, 100]];
    const names = ['碳粉匣', '便當 12 個', '高鐵票根', '延長線'];
    const order = a.shuffle([0, 1, 2, 3]);
    const s = Object.assign(a.s, { n: 0, sum: 0, x: 0, y: 0, gx: 0, gy: 0, total: 3 });
    a.el('<div class="form8"><b>支出憑證黏存單</b></div>');
    const frame = a.el('<div class="frame8"></div>');
    let paper = null;
    const draw = () => { paper.style.left = s.x + 'px'; paper.style.top = s.y + 'px'; };
    function next() {
      s.wait = false;
      const k = order[s.n];
      const [w, h] = sizes[k];
      Object.assign(s, { w, h, x: 180 - w / 2, y: 392 - h, gx: a.int(24, 336 - w), gy: a.int(52, 236 - h) });
      frame.style.cssText = `left:${s.gx}px;top:${s.gy}px;width:${w}px;height:${h}px`;
      paper = a.el(`<div class="bill" style="width:${w}px;height:${h}px"><b>${names[k]}</b><span>發票</span></div>`);
      let off = [0, 0];
      a.drag(paper, {
        down: (x, y) => { if (s.wait) return false; off = [x - s.x, y - s.y]; },
        move: (x, y) => { s.x = Math.max(-20, Math.min(360 - w + 20, x - off[0])); s.y = Math.max(0, Math.min(400 - h, y - off[1])); draw(); },
        up: () => { if (s.y + h < 330) stick(); } // 還沒拖到單子上就不算
      });
      a.note(`第 ${s.n + 1} 張：對齊虛線框，放手就黏住`);
      draw();
    }
    function stick() {
      if (s.wait) return;
      s.wait = true;
      const d = Math.hypot(s.x - s.gx, s.y - s.gy);
      s.sum += Math.min(60, d);
      s.n += 1;
      a.snd('stick');
      a.note(d < 4 ? '會計看了很感動' : `歪了 ${Math.round(d)} 格`);
      const old = paper;
      old.style.pointerEvents = 'none';
      a.after(0.7, () => { old.remove(); if (s.n === s.total) return a.end(a.grade(s.sum / s.total, [7, 15, 32])); next(); });
    }
    a.tick((dt) => {
      const [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if ((!dx && !dy) || s.wait) { s.hold = 0; return; }
      s.hold = Math.min(1, (s.hold || 0) + dt * 1.6); // 按越久移越快，輕點可以微調
      s.x = Math.max(-20, Math.min(380 - s.w, s.x + dx * dt * (40 + 190 * s.hold)));
      s.y = Math.max(0, Math.min(400 - s.h, s.y + dy * dt * (40 + 190 * s.hold)));
      draw();
    });
    a.key('Enter', stick);
    a.onTime(() => a.grade((s.sum + (s.total - s.n) * 60) / s.total, [0, 15, 32]));
    next();
  }
});
