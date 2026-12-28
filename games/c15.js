/* C15 抄黑板：重點散在黑板各處，照 1、2、3 的順序點 */
GS_MINI.add('C15', {
  time: 24,
  icon: '<rect x="8" y="10" width="104" height="70" rx="5" fill="#2f6b4f" stroke="#8a6b48" stroke-width="5"/><g fill="#fff" font-size="22" font-weight="700"><text x="22" y="40">3</text><text x="56" y="66">1</text><text x="84" y="36">2</text></g>',
  start(a) {
    const words = ['必考', '重要', '定義', '公式', '比較', '圖 2', '舉例', '假設', '限制', '結論', '期中', '畫線', '三點', '背', '名詞', '加分'];
    const rows = a.level ? 5 : 4;
    const total = rows * 4;
    const s = Object.assign(a.s, { n: 0, wrong: 0, order: a.shuffle([...Array(total).keys()]) });
    a.svg('<rect width="360" height="400" fill="#2f6b4f"/><rect x="3" y="3" width="354" height="394" rx="6" fill="none" stroke="#8a6b48" stroke-width="6"/>');
    const high = 384 / rows;
    const btns = s.order.map((v, i) => {
      const [x, y] = [10 + (i % 4) * 86 + a.int(0, 12), 8 + Math.floor(i / 4) * high + a.int(0, high - 62)];
      return a.btn({ x, y, w: 72, h: 58, cls: 'chalk15', html: `<b>${v + 1}</b><small>${words[v % words.length]}</small>` }, () => tap(i));
    });
    a.grid(btns, 4, tap);
    const say = () => a.note(`下一個 ${Math.min(total, s.n + 1)}　抄錯 ${s.wrong} 次`);
    function tap(i) {
      if (s.order[i] < s.n) return;
      if (s.order[i] !== s.n) { s.wrong += 1; a.miss(); return say(); }
      s.n += 1;
      btns[i].classList.add('done');
      a.hit();
      say();
      if (s.n === total) a.end(a.grade(s.wrong + (a.spare(0.15) ? 0 : 1), [0, 2, 9]));
    }
    a.onTime(() => (s.n >= total * 0.75 ? 'ok' : 'fail'));
    say();
  }
});
