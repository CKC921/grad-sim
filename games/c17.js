/* C17 塗答案卡：照上面的答案塗格子，每格要塗 3 下才夠黑 */
GS_MINI.add('C17', {
  time: 20,
  icon: '<rect x="14" y="8" width="70" height="74" rx="5" fill="var(--silk)"/><g fill="none" stroke="#c0392b" stroke-width="3"><rect x="22" y="18" width="14" height="9"/><rect x="42" y="18" width="14" height="9" fill="#222"/><rect x="62" y="18" width="14" height="9"/><rect x="22" y="38" width="14" height="9" fill="#222"/><rect x="42" y="38" width="14" height="9"/><rect x="62" y="38" width="14" height="9"/></g><path d="M112 24L76 66l-8 14 14-8 38-40z" fill="var(--progress)"/>',
  sounds: { rub: (S, o, up) => S.hiss(o, 2200 * up, 0, 0.05, 0.25, 1500, 1.5) },
  start(a) {
    const total = a.level ? 12 : 10;
    const key = [];
    while (key.length < total) { const k = a.int(0, 3); if (k !== key[key.length - 1] || k !== key[key.length - 2]) key.push(k); }
    const s = Object.assign(a.s, { key, n: 0, dark: 0, wrong: 0 });
    a.svg('<rect width="360" height="400" fill="#f4efe0"/><path d="M0 74h360" stroke="#d88" stroke-width="2"/>');
    const strip = a.el('<div class="key17"></div>');
    const rows = [0, 1, 2, 3].map((r) => ({ no: a.el(`<b class="no17" style="top:${92 + r * 78}px"></b>`), cells: [0, 1, 2, 3].map((k) => a.btn({ x: 62 + k * 74, y: 84 + r * 78, w: 66, h: 58, cls: 'cell17', html: `<i></i><b>${'ABCD'[k]}</b>` }, () => rub(r, k))) }));
    [0, 1, 2, 3].forEach((k) => a.key([String(k + 1), 'abcd'[k]], () => rub(s.n % 4, k)));
    function draw() {
      const from = Math.floor(s.n / 4) * 4;
      strip.innerHTML = `答案　${key.slice(from, from + 4).map((k, i) => `<b class="${from + i === s.n ? 'on' : ''}">${from + i + 1}.${'ABCD'[k]}</b>`).join('')}`;
      rows.forEach((r, i) => {
        const q = from + i;
        r.no.textContent = q < total ? q + 1 : '';
        r.cells.forEach((c, k) => { c.hidden = q >= total; c.classList.toggle('at', q === s.n); c.firstElementChild.style.opacity = q < s.n ? (k === key[q] ? 1 : 0) : q === s.n && k === key[q] ? s.dark / 3 : 0; });
      });
      a.note(`第 ${s.n + 1} 題，共 ${total} 題　塗錯 ${s.wrong} 格`);
    }
    function rub(r, k) {
      if (r !== s.n % 4 || s.n >= total) return;
      if (k !== key[s.n]) { s.wrong += 1; a.miss(); rows[r].cells[k].classList.add('no'); a.after(0.3, () => rows[r].cells[k].classList.remove('no')); return draw(); }
      s.dark += 1;
      a.snd('rub', 0.8 + s.dark * 0.2);
      if (s.dark < 3) return draw();
      s.dark = 0;
      a.hit();
      s.n += 1;
      if (s.n === total) return a.end(a.grade(s.wrong + (a.spare(0.1) ? 0 : 1), [0, 2, 5]));
      draw();
    }
    a.onTime(() => (s.n >= total * 0.7 ? 'ok' : 'fail'));
    draw();
  }
});
