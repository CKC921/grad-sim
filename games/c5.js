/* C5 飲料店出杯：記住甜度、冰塊、配料再出杯 */
GS_MINI.add('C5', {
  time: 20,
  icon: '<path d="M36 22h48l-7 60H43z" fill="var(--silk)"/><path d="M39 44h42l-4 34H43z" fill="#b9814a"/><circle cx="52" cy="70" r="4"/><circle cx="63" cy="73" r="4"/><circle cx="71" cy="67" r="4"/><path d="M66 22L76 2" stroke="var(--favor)" stroke-width="6"/>',
  sounds: { ice: (S, o) => [0, 0.05, 0.11].forEach((t, i) => S.tone(o, 1700 + i * 260, t, 0.05, 0.12, 'triangle')), seal: (S, o) => { S.tone(o, 160, 0, 0.12, 0.35, 'triangle', 90); S.hiss(o, 2200, 0.1, 0.12, 0.3, 900, 1); } },
  start(a) {
    const rows = [['全糖', '半糖', '無糖'], ['正常冰', '少冰', '去冰'], ['珍珠', '椰果', '仙草']];
    const s = Object.assign(a.s, { n: 0, right: 0, pick: [-1, -1, -1], want: [], open: false });
    const slip = a.el('<div class="slip"></div>');
    const keys = rows.map((r, y) => r.map((t, x) => a.btn({ x: 8 + x * 116, y: 128 + y * 66, w: 110, h: 60, cls: 'tile pick3', html: `<b>${t}</b>`, key: String(y * 3 + x + 1) }, () => { if (!s.open) return; s.pick[y] = x; a.snd('ice'); draw(); })));
    const serve = a.btn({ x: 70, y: 332, w: 220, h: 60, cls: 'main', html: '<b>封膜，出杯</b>', key: 'Enter', show: false }, () => {
      if (!s.open || s.pick.includes(-1)) return;
      s.open = false;
      a.snd('seal');
      const ok = s.pick.every((x, i) => x === s.want[i]);
      if (ok) { s.right += 1; a.hit(); } else a.miss();
      s.n += 1;
      slip.innerHTML = ok ? '<b>客人說謝謝</b>' : `<b>重做一杯</b><span>${s.want.map((x, i) => rows[i][x]).join('、')}</span>`;
      a.after(0.6, () => (s.n === 3 ? a.end(['fail', 'ok', 'good', 'perfect'][s.right]) : next()));
    });
    const draw = () => { keys.forEach((r, y) => r.forEach((b, x) => { b.classList.toggle('on', s.pick[y] === x); b.disabled = !s.open; })); serve.disabled = !s.open || s.pick.includes(-1); };
    function next() {
      s.pick = [-1, -1, -1];
      s.want = [0, 1, 2].map(() => a.int(0, 2));
      slip.innerHTML = `<b>${s.want.map((x, i) => rows[i][x]).join('、')}</b><span>第 ${s.n + 1} 杯</span>`;
      a.note('記住點單');
      draw();
      a.after(a.level ? 1.4 : 1.7, () => { slip.innerHTML = '<b>？？？</b><span>單子被收走了</span>'; s.open = true; a.note('照剛才的點單做'); draw(); });
    }
    a.onTime(() => ['fail', 'ok', 'good', 'perfect'][s.right]);
    next();
  }
});
