/* C22 投影機接頭：把每條線的接頭，拖到形狀一樣的孔 */
GS_MINI.add('C22', {
  time: 20,
  icon: '<rect x="6" y="16" width="50" height="34" rx="5" fill="var(--silk-dim)"/><path d="M16 26h30l-5 14H21z" fill="#1d1206"/><path d="M72 40h30l-5 14H77z" fill="var(--copper)"/><path d="M87 54v14q0 12-24 12" stroke="var(--copper)" stroke-width="6" fill="none"/>',
  sounds: { plug: (S, o) => { S.tone(o, 240, 0, 0.05, 0.3, 'square'); S.tone(o, 480, 0.05, 0.08, 0.2, 'triangle'); } },
  start(a) {
    const SHAPES = ['M-20-12h40l-7 24h-26z', 'M-20 12h40l-7-24h-26z', 'M-20-12h40v24h-40z', 'M-20-12h28q12 0 12 12T8 12h-28z', 'M20-12H-8q-12 0-12 12T-8 12h28z', 'M-20 0l10-13h20l10 13-10 13h-20z', 'M-14-14h28v28h-28z', 'M-20-12h40v24H4v-9h-8v9h-16z'];
    const n = a.level ? 6 : 5;
    const kinds = a.shuffle(SHAPES.map((_, i) => i)).slice(0, n);
    const holes = a.shuffle(kinds);
    const s = Object.assign(a.s, { wrong: 0, done: 0, at: 0, pick: 0, kinds, holes });
    const cols = 3;
    const pos = (i, y) => [62 + (i % cols) * 118, y + Math.floor(i / cols) * 84];
    const COLOR = ['#e39a52', '#6fb7d9', '#a6d874', '#e58fb0', '#d9c15a', '#b39ddb'];
    a.svg(`<rect x="6" y="6" width="348" height="176" rx="12" fill="#5f6d69"/>${holes.map((k, i) => { const [x, y] = pos(i, 52); return `<g transform="translate(${x} ${y})"><rect x="-48" y="-34" width="96" height="68" rx="8" fill="#3b4744"/><path d="${SHAPES[k]}" fill="#10201b" stroke="#a9b6ab" stroke-width="3" transform="scale(1.3)"/></g>`; }).join('')}`);
    const mark = a.el('<div class="mark22"></div>');
    const plugs = kinds.map((k, i) => {
      const [x, y] = pos(i, 254);
      const p = { k, i, home: [x, y], x, y, done: false, el: a.el(`<div class="plug22"><svg viewBox="-48 -34 96 68"><path d="${SHAPES[k]}" transform="scale(1.3)" fill="${COLOR[i]}" stroke="#1d1206" stroke-width="3"/></svg></div>`) };
      a.drag(p.el, {
        down: (mx, my) => { if (p.done) return false; s.pick = i; p.off = [p.x - mx, p.y - my]; p.el.style.zIndex = 5; show(); },
        move: (mx, my) => move(p, mx + p.off[0], my + p.off[1]),
        up: () => { p.el.style.zIndex = ''; const h = holes.findIndex((_, j) => { const [hx, hy] = pos(j, 52); return Math.abs(hx - p.x) < 52 && Math.abs(hy - p.y) < 42; }); if (h < 0) return move(p, ...p.home); put(p, h); }
      });
      return p;
    });
    function move(p, x, y) { p.x = x; p.y = y; p.el.style.left = x - 48 + 'px'; p.el.style.top = y - 34 + 'px'; }
    function show() { const [x, y] = pos(s.at, 52); mark.style.left = x - 50 + 'px'; mark.style.top = y - 36 + 'px'; plugs.forEach((p) => p.el.classList.toggle('at', p.i === s.pick && !p.done)); }
    function put(p, h) {
      if (holes[h] !== p.k) { s.wrong += 1; a.miss(); a.note('形狀不合，換一個孔'); return move(p, ...p.home); }
      p.done = true;
      s.done += 1;
      a.snd('plug'); a.hit();
      move(p, ...pos(h, 52));
      s.pick = Math.max(0, plugs.findIndex((q) => !q.done));
      show();
      a.note(`接好 ${s.done} 條，共 ${n} 條`);
      if (s.done === n) a.end(a.grade(s.wrong + (a.spare(0.2) ? 0 : 1), [0, 1, 9]));
    }
    const step = (d) => () => { s.at = (s.at + d + n) % n; show(); };
    a.key('ArrowLeft', step(-1)); a.key('ArrowRight', step(1)); a.key(['ArrowUp', 'ArrowDown'], step(cols));
    a.key(' ', () => { if (!plugs[s.pick].done) put(plugs[s.pick], s.at); });
    plugs.forEach((p) => { move(p, ...p.home); a.key(String(p.i + 1), () => { if (!p.done) { s.pick = p.i; show(); } }); });
    a.note(`把 ${n} 條線接上去`);
    show();
    a.onTime(() => (s.done >= n - 1 ? 'ok' : 'fail'));
  }
});
