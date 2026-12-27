/* C6 刮刮樂：刮開看結果，用在爸爸刮刮樂中 500 的電話。沒有評價，也不影響數值 */
GS_MINI.add('C6', {
  time: 20, plain: true, quiet: true,
  icon: '<rect x="14" y="12" width="92" height="66" rx="8" fill="var(--progress)"/><rect x="24" y="32" width="72" height="34" fill="#9aa5a2"/><path d="M34 60l14-22 10 20 14-22 10 18" stroke="var(--silk)" stroke-width="7" fill="none"/>',
  sounds: { rub: (S, o) => S.hiss(o, 2600, 0, 0.07, 0.3, 3400, 1.2) },
  start(a) {
    const prize = a.o.prize || a.pick([100, 200, 500, 500, 1000]);
    const s = Object.assign(a.s, { cols: 10, rows: 5, open: new Set(), x: 60, y: 200, prize });
    a.el('<div class="lotto-card"><b>天天刮</b><span>刮開銀色的地方</span></div>');
    a.el(`<div class="lotto-prize">${prize.toLocaleString('en-US')} 元</div>`);
    const [W, H] = [30, 30];
    const foil = Array.from({ length: 50 }, (_, i) => a.el(`<i class="foil" style="left:${30 + (i % 10) * W}px;top:${130 + Math.floor(i / 10) * H}px"></i>`));
    const coin = a.el('<div class="coin">10</div>');
    const area = a.el('<div class="touch"></div>');
    let t = 0;
    function rub(x, y) {
      [s.x, s.y] = [Math.max(20, Math.min(340, x)), Math.max(110, Math.min(300, y))];
      coin.style.left = s.x - 22 + 'px';
      coin.style.top = s.y - 22 + 'px';
      foil.forEach((f, i) => {
        if (s.open.has(i) || Math.hypot(45 + (i % 10) * W - s.x, 145 + Math.floor(i / 10) * H - s.y) > 27) return;
        s.open.add(i);
        f.style.opacity = 0;
        if (a.time() - t > 0.06) { t = a.time(); a.snd('rub'); }
      });
      if (s.open.size >= 40 && !s.done) { s.done = true; foil.forEach((f) => { f.style.opacity = 0; }); a.note(`中了 ${prize.toLocaleString('en-US')} 元`); a.after(0.9, () => a.end('done')); }
    }
    a.drag(area, { down: rub, move: rub });
    a.tick((dt) => {
      const [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if (dx || dy) rub(s.x + dx * dt * 420, s.y + dy * dt * 260);
    });
    a.onTime(() => 'done');
    a.note('用十元硬幣刮開');
    rub(-60, 340);
    [s.x, s.y] = [60, 145];
  }
});
