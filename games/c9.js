/* C9 印表機卡紙：照箭頭方向滑動，把紙抽出來 */
GS_MINI.add('C9', {
  time: 15,
  icon: '<rect x="16" y="36" width="88" height="36" rx="6" fill="var(--silk-dim)"/><path d="M34 36l6-28h42l-8 14 10 14z" fill="var(--silk)"/><path d="M42 58h36v24H42z" fill="var(--silk)"/><circle cx="92" cy="48" r="4" fill="#e0523f"/>',
  sounds: { pull: (S, o, up) => S.hiss(o, 1300 * up, 0, 0.12, 0.4, 2600 * up, 1), jam: (S, o) => [0, 0.07, 0.14].forEach((t) => S.tone(o, 140, t, 0.05, 0.24, 'square')), out: (S, o) => S.hiss(o, 1000, 0, 0.3, 0.4, 3800, 0.8) },
  start(a) {
    const DIR = { ArrowUp: [0, -1, 0, '上'], ArrowRight: [1, 0, 90, '右'], ArrowDown: [0, 1, 180, '下'], ArrowLeft: [-1, 0, 270, '左'] };
    const total = a.level ? 13 : 11;
    const keys = Object.keys(DIR);
    const seq = [];
    while (seq.length < total) { const k = a.pick(keys); if (k !== seq[seq.length - 1]) seq.push(k); }
    const s = Object.assign(a.s, { seq, n: 0, wrong: 0, dx: 0, dy: 0 });
    const layer = a.svg(`<g class="sheet9"><path d="M120 236l8-60 12 18 14-26 16 30 18-28 14 24 18-22 20 64z" fill="#fff"/><rect x="120" y="230" width="120" height="150" fill="#fff"/><path d="M134 250h92M134 268h92M134 286h60M134 304h92M134 322h76" stroke="#a9b6ab" stroke-width="5"/></g>
      <rect x="40" y="150" width="280" height="96" rx="14" fill="#5f6d69"/><rect x="40" y="224" width="280" height="22" fill="#3b4744"/><rect x="104" y="230" width="152" height="10" fill="#14201d"/><circle class="lamp" cx="290" cy="178" r="8" fill="#e0523f"/><text x="66" y="186" font-size="17" fill="#eef2e6">卡紙：第 ？ 區</text>
      <g class="arrow"><circle r="58" fill="var(--copper)"/><path d="M0-36l30 34H13v34h-26V-2h-17z" fill="#1d1206"/></g>`);
    const [sheet, arrow, lamp] = ['.sheet9', '.arrow', '.lamp'].map((q) => layer.querySelector(q));
    const draw = () => {
      if (s.n < total) arrow.setAttribute('transform', `translate(180 78) rotate(${DIR[seq[s.n]][2]})`);
      sheet.setAttribute('transform', `translate(0 ${-120 + (s.n / total) * 126})`);
      a.note(s.n < total ? `往${DIR[seq[s.n]][3]}滑　抽出 ${Math.round((s.n / total) * 100)}%` : '抽出來了');
    };
    function swipe(k) {
      if (s.n >= total) return;
      if (k !== seq[s.n]) { s.wrong += 1; a.snd('jam'); a.miss(); a.note('方向不對，又捲進去一點'); s.n = Math.max(0, s.n - (s.wrong > 2 ? 1 : 0)); return draw(); }
      s.n += 1;
      a.snd('pull', s.n * 0.8);
      draw();
      if (s.n < total) return;
      lamp.setAttribute('fill', '#90e070');
      a.snd('out');
      a.after(0.35, () => a.end(a.grade(s.wrong, [0, 2, 99])));
    }
    let from = null;
    const area = a.el('<div class="touch"></div>');
    a.drag(area, {
      down: (x, y) => { from = [x, y]; },
      move: (x, y) => { // 滑夠遠就算一次，要放手才能滑下一次
        if (!from) return;
        const [dx, dy] = [x - from[0], y - from[1]];
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 34) return;
        from = null;
        swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp');
      }
    });
    keys.forEach((k) => a.key(k, () => swipe(k)));
    a.onTime(() => (s.n >= total * 0.6 ? 'ok' : 'fail'));
    draw();
  }
});
