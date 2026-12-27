/* M1 報表找錯：找出加總不對的那一格 */
GS_MINI.add('M1', {
  time: 20,
  icon: '<rect x="14" y="8" width="92" height="74" rx="5" fill="var(--silk)"/><path d="M14 32h92M14 57h92M48 8v74M78 8v74" stroke="var(--mask)" stroke-width="3"/><circle cx="92" cy="45" r="13" stroke="#e0523f" stroke-width="5" fill="none"/>',
  sounds: { print: (S, o) => [0, 0.05, 0.1].forEach((t) => S.hiss(o, 1900, t, 0.035, 0.3, 1500, 3)) },
  start(a) {
    const s = Object.assign(a.s, { n: 0, right: 0, wrong: 0 });
    const names = ['影印費', '便當費', '差旅費', '文具費', '雜支', '郵資', '場地費'];
    const box = a.el('<div class="sheet"></div>');
    const top = Array.from({ length: 4 }, (_, i) => a.btn({ x: 262, y: 80 + i * 74, w: 84, h: 62, cls: 'cell', html: '<b></b>', key: String(i + 1) }, () => answer(i)));
    function next() {
      s.bad = a.int(0, 3);
      const list = a.shuffle(names).slice(0, 4);
      const lim = a.level ? 48 : 28;
      box.innerHTML = '<p><span>項目</span><span>上半年</span><span>下半年</span><span>合計</span></p>' + list.map((name, i) => {
        const [x, y] = [a.int(6, lim), a.int(6, lim)];
        const off = a.pick([-10, -2, -1, 1, 2, 10]);
        top[i].querySelector('b').textContent = x + y + (i === s.bad ? (x + y + off > 0 ? off : 10) : 0);
        return `<p><span>${name}</span><span>${x}</span><span>${y}</span><span></span></p>`;
      }).join('');
      a.snd('print');
      a.note(`第 ${s.n + 1} 張：哪一個合計加錯了？`);
    }
    function answer(i) {
      if (i === s.bad) { s.right += 1; a.hit(); } else { s.wrong += 1; a.miss(); }
      s.n += 1;
      if (s.n === 3) return a.end(['fail', 'ok', 'good', 'perfect'][s.right]);
      next();
    }
    a.onTime(() => ['fail', 'ok', 'good', 'perfect'][s.right]);
    next();
  }
});
