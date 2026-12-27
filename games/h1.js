/* H1 書架找書：依索書號找出指定的書。書照號碼排好，會看的人找得比較快 */
GS_MINI.add('H1', {
  time: 20,
  icon: '<rect x="14" y="14" width="18" height="60" fill="var(--favor)"/><rect x="34" y="8" width="22" height="66" fill="var(--sanity)"/><rect x="58" y="18" width="16" height="56" fill="var(--progress)"/><path d="M80 74l12-60 16 4-12 58z" fill="var(--money)"/><path d="M8 78h104" stroke="var(--copper)" stroke-width="6"/>',
  sounds: { pull: (S, o) => { S.hiss(o, 700, 0, 0.12, 0.45, 1800, 1); S.tone(o, 240, 0.09, 0.07, 0.2, 'triangle'); } },
  start(a) {
    const s = Object.assign(a.s, { n: 0, wrong: 0, at: 0, books: [], want: 0 });
    const count = a.level ? 15 : 12;
    const cols = a.level ? 5 : 4;
    const h = a.level ? 108 : 108;
    const w = 340 / cols;
    const colors = ['#9c4a3c', '#2f6f7e', '#7a5c96', '#4d7a43', '#a07a2c', '#5a6172'];
    const sign = a.el('<p class="call"></p>');
    const shelf = Array.from({ length: count }, (_, i) => a.btn({ x: 10 + (i % cols) * w + 2, y: 66 + Math.floor(i / cols) * h, w: w - 4, h: h - 14, cls: 'book', html: '<b></b>' }, () => { s.at = i; take(i); }));
    [0, 1, 2].slice(0, Math.ceil(count / cols)).forEach((r) => a.el(`<i class="shelf" style="top:${66 + r * h + h - 14}px"></i>`));
    const draw = () => shelf.forEach((b, i) => b.classList.toggle('at', i === s.at));
    function next() {
      const base = a.int(20, 88) * 10; // 大類一樣，差在後面幾碼
      const set = new Set();
      while (set.size < count) set.add(`${base + a.int(0, 3)}.${a.int(1, 9)}${a.int(0, 9)}`);
      s.books = [...set].sort((x, y) => x - y);
      s.want = a.int(0, count - 1);
      shelf.forEach((b, i) => { b.style.setProperty('--c', colors[(i * 5 + s.n) % 6]); b.setAttribute('aria-label', s.books[i]); b.querySelector('b').innerHTML = s.books[i].replace('.', '<br>.'); });
      sign.innerHTML = `找這本：<b>${s.books[s.want]}</b>`;
      a.note(`第 ${s.n + 1} 本，書照號碼從小排到大`);
      draw();
    }
    function take(i) {
      draw();
      if (i !== s.want) { s.wrong += 1; a.miss(); a.note('拿錯了，放回去再找'); return; }
      a.snd('pull');
      s.n += 1;
      if (s.n < 3) return next();
      a.end(s.wrong ? (s.wrong < 3 ? 'good' : 'ok') : a.left() >= a.limit * 0.15 ? 'perfect' : 'good');
    }
    const move = (d) => () => { s.at = (s.at + d + count) % count; draw(); };
    a.key('ArrowLeft', move(-1), { repeat: true }); a.key('ArrowRight', move(1), { repeat: true }); a.key('ArrowUp', move(-cols)); a.key('ArrowDown', move(cols));
    a.key(' ', () => take(s.at));
    a.onTime(() => (s.n >= 2 ? 'ok' : 'fail'));
    next();
  }
});
