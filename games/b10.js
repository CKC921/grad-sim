/* B10 標籤配對：翻牌找出成對的樣本標籤 */
GS_MINI.add('B10', {
  time: 20,
  icon: '<rect x="14" y="14" width="40" height="60" rx="6" fill="var(--silk)"/><rect x="66" y="14" width="40" height="60" rx="6" fill="var(--silk)"/><circle cx="34" cy="38" r="10" fill="var(--favor)"/><circle cx="86" cy="38" r="10" fill="var(--favor)"/>',
  sounds: { flip: (S, o) => S.hiss(o, 1600, 0, 0.09, 0.4, 3400, 1.2) },
  start(a) {
    const pairs = a.level ? 6 : 5;
    const looks = a.shuffle([['A-07', '#e8788f'], ['B-12', '#5bbfd0'], ['C-03', '#e6c54a'], ['D-19', '#8fd06a'], ['E-25', '#b79af0'], ['F-31', '#e6a15c']]).slice(0, pairs);
    const s = Object.assign(a.s, { cards: a.shuffle([...looks, ...looks].map((x) => x[0])), open: [], done: [], wrong: 0, at: 0, lock: true });
    const cols = a.level ? 4 : 5;
    const rows = Math.ceil(s.cards.length / cols);
    const [w, h] = [340 / cols, a.level ? 126 : 150];
    const cards = s.cards.map((id, i) => a.btn({
      x: 10 + (i % cols) * w + 3, y: (400 - rows * h) / 2 + Math.floor(i / cols) * h + 3, w: w - 6, h: h - 6, cls: 'card3', label: `第 ${i + 1} 張`,
      html: `<span class="front" style="--c:${looks.find((x) => x[0] === id)[1]}"><i></i>${id}</span>`
    }, () => { s.at = i; flip(i); }));
    const draw = () => cards.forEach((b, i) => {
      b.classList.toggle('up', s.peek || s.open.includes(i) || s.done.includes(i));
      b.classList.toggle('ok', s.done.includes(i));
      b.classList.toggle('at', i === s.at);
    });
    function flip(i) {
      if (s.lock || s.open.includes(i) || s.done.includes(i)) return;
      a.snd('flip');
      s.open.push(i);
      if (s.open.length === 2) {
        const [x, y] = s.open;
        if (s.cards[x] === s.cards[y]) { s.done.push(x, y); s.open = []; a.hit(); } else {
          s.lock = true;
          s.wrong += 1;
          a.after(0.55, () => { s.open = []; s.lock = false; draw(); });
        }
      }
      draw();
      a.note(`找到 ${s.done.length / 2} 對，翻錯 ${s.wrong} 次`);
      if (s.done.length === s.cards.length) a.end(a.grade(s.wrong, [2, 5, 99]));
    }
    const move = (d) => () => { s.at = (s.at + d + cards.length) % cards.length; draw(); };
    a.key('ArrowLeft', move(-1)); a.key('ArrowRight', move(1)); a.key('ArrowUp', move(-cols)); a.key('ArrowDown', move(cols));
    a.key(' ', () => flip(s.at));
    s.peek = true;
    draw();
    a.note('先看一眼');
    a.after(1.8, () => { s.peek = false; s.lock = false; a.note('翻開兩張一樣的標籤'); draw(); });
    a.onTime(() => (s.done.length / 2 >= Math.ceil(pairs / 2) ? 'ok' : 'fail'));
  }
});
