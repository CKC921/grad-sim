/* C28 洗衣服分色：把衣服拖進白色、深色、彩色的籃子 */
GS_MINI.add('C28', {
  time: 20,
  icon: '<path d="M30 16l14-8q16 10 32 0l14 8 12 18-14 8-4-6v32H36V36l-4 6-14-8z" fill="var(--sanity)"/><path d="M20 72h80l-6 14H26z" fill="var(--copper)"/>',
  start(a) {
    const SHIRT = '<path d="M-20-18l12-6q8 6 16 0l12 6 9 14-10 6-4-5v25h-30v-25l-4 5-10-6z" stroke="#1d1206" stroke-width="2.500"/>';
    const PANTS = '<path d="M-15-22h30l5 44H5L0-4l-5 26h-15z" stroke="#1d1206" stroke-width="2.500"/>';
    const SOCK = '<path d="M-8-22H8V2l14 10q2 10-8 10H-2L-8 12z" stroke="#1d1206" stroke-width="2.500"/>';
    const COLORS = [['#ffffff', '#f6f3ea', '#eef4f7'], ['#1f2430', '#28324a', '#3a3a3a', '#3b2a2a'], ['#e0523f', '#f0b429', '#4fa35a', '#e58fb0', '#4a9fd0', '#f08a3c']];
    const NAMES = ['白色', '深色', '彩色'];
    const n = a.level ? 12 : 10;
    const s = Object.assign(a.s, { wrong: 0, done: 0, list: [] });
    a.svg(`<rect width="360" height="400" fill="#cfd8cf"/>${[0, 1, 2].map((i) => `<path d="M${8 + i * 118} 300h108l-10 92h-88z" fill="${['#fdfdfd', '#39424e', '#f0b429'][i]}" stroke="#6b5a48" stroke-width="4"/><path d="M${10 + i * 118} 322h104" stroke="#6b5a48" stroke-width="3" opacity=".4"/>`).join('')}`);
    NAMES.forEach((t, i) => a.el(`<b class="bin28" style="left:${8 + i * 118}px;color:${i === 1 ? '#fff' : '#1d1206'}">${t}<small>${i + 1}</small></b>`));
    const kinds = [0, 1, 2].concat(Array.from({ length: n - 3 }, () => a.int(0, 2)));
    const spots = a.shuffle(Array.from({ length: 12 }, (_, i) => [50 + (i % 4) * 87, 48 + Math.floor(i / 4) * 92]));
    a.shuffle(kinds).forEach((k, i) => {
      const x = { k, home: [spots[i][0] + a.int(-6, 6), spots[i][1] + a.int(-8, 8)] };
      x.el = a.el(`<div class="wear28"><svg viewBox="-34 -30 68 60"><g transform="rotate(${a.int(-24, 24)})" fill="${a.pick(COLORS[k])}">${a.pick([SHIRT, SHIRT, PANTS, SOCK])}</g></svg></div>`);
      const move = (px, py) => { x.x = px; x.y = py; x.el.style.left = px - 37 + 'px'; x.el.style.top = py - 33 + 'px'; };
      x.reset = () => move(...x.home);
      a.drag(x.el, { down: (px, py) => { x.off = [x.x - px, x.y - py]; x.el.style.zIndex = 5; }, move: (px, py) => move(px + x.off[0], py + x.off[1]), up: () => { x.el.style.zIndex = ''; if (x.y < 276) return x.reset(); put(x, Math.max(0, Math.min(2, Math.floor((x.x - 3) / 118)))); } });
      x.reset();
      s.list.push(x);
    });
    const mark = () => s.list.forEach((x, i) => x.el.classList.toggle('at', i === 0));
    function put(x, bin) {
      if (!s.list.includes(x)) return;
      if (bin !== x.k) { s.wrong += 1; a.miss(); a.note(x.k === 0 ? '白色的會被染色' : '這件不是這一籃'); return x.reset(); }
      s.list.splice(s.list.indexOf(x), 1);
      x.el.remove();
      s.done += 1;
      a.hit();
      mark();
      a.note(`分好 ${s.done} 件，共 ${n} 件　放錯 ${s.wrong} 次`);
      if (s.done === n) a.end(a.grade(s.wrong + (a.spare(0.1) ? 0 : 1), [0, 2, 9]));
    }
    [0, 1, 2].forEach((b) => a.key(String(b + 1), () => { if (s.list[0]) put(s.list[0], b); }));
    a.onTime(() => (s.done >= n * 0.7 ? 'ok' : 'fail'));
    mark();
    a.note('拖進對的籃子');
  }
});
