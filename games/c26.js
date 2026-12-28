/* C26 找不同：舊版和新版投影片只差幾個地方，全部點出來 */
GS_MINI.add('C26', {
  time: 26,
  icon: '<rect x="6" y="14" width="50" height="60" fill="var(--silk)"/><rect x="64" y="14" width="50" height="60" fill="var(--silk)"/><circle cx="24" cy="34" r="8" fill="var(--favor)"/><circle cx="82" cy="34" r="8" fill="var(--sanity)"/><path d="M16 54h30M74 54h30" stroke="#1d1206" stroke-width="5"/><circle cx="82" cy="34" r="14" fill="none" stroke="#e0523f" stroke-width="4"/>',
  // 12 格圖示，其中幾格改顏色、形狀、大小或方向
  make(rng, level) {
    const int = (n) => Math.floor(rng() * n);
    const old = Array.from({ length: 12 }, () => ({ k: int(8), c: int(5), big: int(2), turn: int(4) }));
    const now = old.map((x) => Object.assign({}, x));
    const diff = GS_MINI.shuffle([...Array(12).keys()], rng).slice(0, level ? 5 : 4);
    diff.forEach((i, n) => {
      const way = (n + int(2)) % 4;
      if (way === 0) now[i].c = (old[i].c + 1 + int(4)) % 5;
      else if (way === 1) now[i].k = (old[i].k + 1 + int(7)) % 8;
      else if (way === 2) now[i].big = 1 - old[i].big;
      else { now[i].k = old[i].k = int(3); now[i].turn = (old[i].turn + 2) % 4; } // 前三種轉半圈看得出來
    });
    return { old, now, diff };
  },
  start(a) {
    const { old, now, diff } = a.data;
    const ART = ['<path d="M0-16l15 28h-30z"/>', '<path d="M-15 12V0h10v12zM-4 12V-8h9v20zM7 12v-28h9v28z"/>', '<path d="M-16 0h16v-12l18 16L0 18V6h-16z"/>', '<circle r="14"/>', '<path d="M-14-14h28v28h-28z"/>', '<path d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>', '<path d="M-5-15H5v10h10V5H5v10H-5V5h-10V-5h10z"/>', '<path d="M-16-4q16-20 32 0v6q-16-10-32 0z"/>'];
    const COLOR = ['#c8553d', '#2d7f9d', '#4f8a3c', '#8a5aa8', '#c98a1e'];
    const s = Object.assign(a.s, { diff, found: [], wrong: 0 });
    const page = (list, y, name) => `<rect x="4" y="${y}" width="352" height="194" rx="6" fill="#f2efe2"/><text x="14" y="${y + 18}" font-size="15" fill="#5d6a58">${name}</text>${list.map((x, i) => `<g transform="translate(${48 + (i % 4) * 88} ${y + 52 + Math.floor(i / 4) * 54}) rotate(${x.turn * 90}) scale(${x.big ? 1.35 : 0.85})" fill="${COLOR[x.c]}">${ART[x.k]}</g>`).join('')}`;
    a.svg(page(old, 2, '上週的') + page(now, 202, '這週的'));
    const rings = a.svg('<g class="r26"></g>').querySelector('g');
    const cell = (p, i) => a.btn({ x: 5 + (i % 4) * 88, y: 27 + p * 200 + Math.floor(i / 4) * 54, w: 86, h: 53, cls: 'clear26', label: `第 ${i + 1} 格` }, () => tap(i));
    old.forEach((_, i) => cell(0, i));
    const low = now.map((_, i) => cell(1, i));
    a.grid(low, 4, tap);
    const draw = () => { rings.innerHTML = s.found.map((i) => [0, 1].map((p) => `<circle cx="${48 + (i % 4) * 88}" cy="${54 + p * 200 + Math.floor(i / 4) * 54}" r="27" fill="none" stroke="#e0523f" stroke-width="5"/>`).join('')).join(''); a.note(`找到 ${s.found.length} 個，共 ${diff.length} 個　點錯 ${s.wrong} 次`); };
    function tap(i) {
      if (s.found.includes(i)) return;
      if (!diff.includes(i)) { s.wrong += 1; a.miss(); return draw(); }
      s.found.push(i);
      a.hit();
      draw();
      if (s.found.length === diff.length) a.end(a.grade(s.wrong + (a.spare(0.2) ? 0 : 1), [0, 2, 9]));
    }
    a.onTime(() => (s.found.length >= diff.length - 1 ? 'ok' : 'fail'));
    draw();
  }
});
