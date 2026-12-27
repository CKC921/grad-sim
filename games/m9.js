/* M9 排會議：把長短不同的會議拖進行事曆，不能重疊 */
GS_MINI.add('M9', {
  time: 20,
  // 先把會議排好，再把剩下的格子大多塗滿，所以一定排得進去
  make(rng, level) {
    const days = 3;
    const hours = 6;
    const int = (n) => Math.floor(rng() * n);
    const lens = level ? [3, 2, 2, 1, 1] : [3, 2, 2, 1];
    for (;;) {
      const grid = Array(days * hours).fill(0);
      let ok = true;
      for (const n of lens) {
        const list = [];
        for (let d = 0; d < days; d++) for (let h = 0; h + n <= hours; h++) if ([...Array(n).keys()].every((k) => !grid[d * hours + h + k])) list.push([d, h]);
        if (!list.length) { ok = false; break; }
        const [d, h] = list[int(list.length)];
        for (let k = 0; k < n; k++) grid[d * hours + h + k] = 1;
      }
      if (!ok) continue;
      const free = globalThis.GS_MINI.shuffle(grid.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), rng);
      const busy = Array(days * hours).fill(0);
      free.slice(2).forEach((i) => { busy[i] = 1; });
      return { days, hours, busy, lens };
    }
  },
  icon: '<rect x="12" y="12" width="96" height="70" rx="6" fill="var(--silk)"/><rect x="12" y="12" width="96" height="16" fill="#c0483a"/><rect x="20" y="34" width="24" height="34" fill="var(--sanity)"/><rect x="48" y="34" width="24" height="16" fill="var(--copper)"/><rect x="76" y="50" width="24" height="26" fill="var(--favor)"/>',
  sounds: { put: (S, o) => { S.tone(o, 300, 0, 0.07, 0.28, 'triangle', 220); S.hiss(o, 1500, 0, 0.04, 0.3, 900, 2); } },
  start(a) {
    const { days, hours, busy, lens } = a.data;
    const [CW, CH, X, Y] = [64, 56, 32, 40];
    const names = ['組會', '進度會', '廠商會', '聊一下', '順便聊一下'];
    const s = Object.assign(a.s, { put: lens.map(() => null), pick: -1, day: 0, hour: 0, bad: 0, busy, lens, days, hours });
    ['一', '二', '三'].forEach((d, i) => a.el(`<b class="day" style="left:${X + i * CW}px">週${d}</b>`));
    for (let h = 0; h < hours; h++) a.el(`<span class="hour" style="top:${Y + h * CH}px">${h + 10}</span>`);
    busy.forEach((b, i) => a.el(`<i class="slot9${b ? ' busy' : ''}" style="left:${X + Math.floor(i / hours) * CW}px;top:${Y + (i % hours) * CH}px">${b ? '有事' : ''}</i>`));
    const ghost = a.el('<div class="ghost" hidden></div>');
    const home = [[232, 40], [296, 40], [232, 212], [296, 156], [296, 216]];
    const blocks = lens.map((n, i) => {
      const el = a.el(`<div class="meet9 m${i}" style="height:${n * CH - 4}px"><b>${names[i]}</b><kbd>${i + 1}</kbd></div>`);
      let off = [0, 0];
      let moved = false;
      a.drag(el, {
        down: (x, y) => { const p = at(i); off = [x - p[0], y - p[1]]; moved = false; s.pick = i; draw(); el.classList.add('hold'); },
        move: (x, y) => { moved = true; el.style.left = x - off[0] + 'px'; el.style.top = y - off[1] + 'px'; const t = target(x - off[0], y - off[1]); show(i, t); },
        up: (x, y) => { el.classList.remove('hold'); ghost.hidden = true; if (moved) place(i, target(x - off[0], y - off[1])); else draw(); }
      });
      return el;
    });
    const at = (i) => (s.put[i] ? [X + s.put[i][0] * CW + 2, Y + s.put[i][1] * CH + 2] : home[i]);
    const target = (x, y) => { const [d, h] = [Math.round((x - X) / CW), Math.round((y - Y) / CH)]; return d >= 0 && d < days && h >= 0 && h < hours && x > X - 30 && x < X + days * CW - 30 ? [d, h] : null; };
    const fits = (i, t) => t && t[1] + lens[i] <= hours && [...Array(lens[i]).keys()].every((k) => !busy[t[0] * hours + t[1] + k] && !s.put.some((p, j) => j !== i && p && p[0] === t[0] && t[1] + k >= p[1] && t[1] + k < p[1] + lens[j]));
    function show(i, t) {
      ghost.hidden = !t;
      if (!t) return;
      ghost.className = 'ghost' + (fits(i, t) ? '' : ' no');
      ghost.style.cssText = `left:${X + t[0] * CW + 2}px;top:${Y + t[1] * CH + 2}px;height:${lens[i] * CH - 4}px`;
    }
    function draw() { blocks.forEach((b, i) => { const [x, y] = at(i); b.style.left = x + 'px'; b.style.top = y + 'px'; b.classList.toggle('at', i === s.pick); }); }
    function place(i, t) {
      if (!t) { s.put[i] = null; return draw(); }
      if (!fits(i, t)) { s.bad += 1; a.miss(); a.note('撞到了，換個時間'); return draw(); }
      s.put[i] = t;
      a.snd('put');
      draw();
      const n = s.put.filter(Boolean).length;
      a.note(`排好 ${n}／${lens.length} 場`);
      if (n === lens.length) a.end(a.left() >= a.limit * 0.15 ? 'perfect' : 'good');
    }
    lens.forEach((n, i) => a.key(String(i + 1), () => { s.pick = i; draw(); show(i, [s.day, s.hour]); }));
    const move = (dx, dy) => () => { s.day = Math.max(0, Math.min(days - 1, s.day + dx)); s.hour = Math.max(0, Math.min(hours - 1, s.hour + dy)); if (s.pick >= 0) show(s.pick, [s.day, s.hour]); };
    a.key('ArrowLeft', move(-1, 0)); a.key('ArrowRight', move(1, 0)); a.key('ArrowUp', move(0, -1)); a.key('ArrowDown', move(0, 1));
    a.key(' ', () => { if (s.pick >= 0) { ghost.hidden = true; place(s.pick, [s.day, s.hour]); } });
    a.onTime(() => (s.put.filter(Boolean).length >= lens.length - 1 ? 'ok' : 'fail'));
    a.note('把右邊的會議拖進空格，不能撞到');
    draw();
  }
});
