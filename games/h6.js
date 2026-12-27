/* H6 排年代：把虛構的事件卡片依年份拖到正確順序 */
GS_MINI.add('H6', {
  time: 20,
  icon: '<rect x="16" y="8" width="88" height="20" rx="4" fill="var(--silk)"/><rect x="16" y="35" width="88" height="20" rx="4" fill="var(--copper)"/><rect x="16" y="62" width="88" height="20" rx="4" fill="var(--silk)"/>',
  sounds: { slide: (S, o) => S.hiss(o, 1100, 0, 0.07, 0.35, 700, 1.5) },
  start(a) {
    const events = a.shuffle(['柑仔店改賣咖啡', '老戲院最後一場', '第一臺公車進村', '廟口換了新燈籠', '圖書室借出第一本書', '河邊蓋起堤防', '市場搬到新大樓', '鐵道停駛那一天', '小學改名典禮']);
    const n = a.level ? 6 : 5;
    const years = new Set();
    while (years.size < n) years.add(a.int(1935, 2015));
    // 有的寫西元，有的寫民國，所以要換算一下
    const cards = [...years].map((y, i) => ({ y, name: events[i], text: y > 1945 && a.rng() < (a.level ? 0.5 : 0.25) ? `民國 ${y - 1911} 年` : `${y} 年` }));
    const s = Object.assign(a.s, { order: a.shuffle(cards), at: 0, hold: false });
    const sorted = () => s.order.every((c, i) => !i || c.y > s.order[i - 1].y);
    while (sorted()) s.order = a.shuffle(cards);
    const h = Math.floor(324 / n);
    const top = (i) => 6 + i * h;
    const place = () => s.order.forEach((c, i) => { if (c !== s.drag) c.el.style.top = top(i) + 'px'; c.el.classList.toggle('at', i === s.at); c.el.classList.toggle('hold', c === s.drag || (s.hold && i === s.at)); });
    const swap = (i, j) => { if (j < 0 || j >= n) return; [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; a.snd('slide'); };
    s.order.forEach((c) => {
      c.el = a.el(`<div class="event" style="height:${h - 5}px"><b>${c.text}</b><span>${c.name}</span></div>`);
      let grab = 0;
      a.drag(c.el, {
        down: (x, y) => { s.drag = c; s.at = s.order.indexOf(c); grab = y - top(s.at); place(); },
        move: (x, y) => {
          const t = Math.max(0, Math.min(top(n - 1), y - grab));
          c.el.style.top = t + 'px';
          const to = Math.max(0, Math.min(n - 1, Math.round((t - 6) / h)));
          while (s.at !== to) { const d = to > s.at ? 1 : -1; swap(s.at, s.at + d); s.at += d; }
          place();
        },
        up: () => { s.drag = null; place(); }
      });
    });
    const move = (d) => () => {
      const j = Math.max(0, Math.min(n - 1, s.at + d));
      if (s.hold && j !== s.at) swap(s.at, j);
      s.at = j;
      place();
    };
    a.key('ArrowUp', move(-1)); a.key('ArrowDown', move(1));
    a.key(' ', () => { s.hold = !s.hold; place(); });
    // 有幾對前後順序是反的
    const result = (late) => {
      let bad = 0;
      s.order.forEach((c, i) => s.order.slice(i + 1).forEach((d) => { if (d.y < c.y) bad += 1; }));
      const g = a.grade(bad, [0, 1, 3]);
      return late && g === 'perfect' ? 'good' : g;
    };
    a.btn({ x: 90, y: 338, w: 180, h: 56, cls: 'main', html: '<b>確定</b>', key: 'Enter', show: false }, () => a.end(result()));
    a.onTime(() => result(true));
    a.note('最早的放最上面。民國年加 1911 就是西元');
    place();
  }
});
