/* M3 合併儲存格：把相鄰的相同數字合併，做出目標數字 */
GS_MINI.add('M3', {
  time: 20,
  // 從目標數字倒著拆：一個數字拆成兩個一半，放在相鄰的格子。照原路合併回去就有解
  make(rng, level) {
    const N = 4;
    const goal = level ? 64 : 32;
    const int = (n) => Math.floor(rng() * n);
    for (;;) {
      const grid = Array(N * N).fill(0);
      grid[int(N * N)] = goal;
      let cuts = 0;
      for (let t = 0; t < 200 && cuts < (level ? 8 : 6); t++) {
        const i = int(N * N);
        if (grid[i] < 4) continue;
        const x = i % N;
        const near = [i - N, i + N, x ? i - 1 : -1, x < N - 1 ? i + 1 : -1].filter((j) => j >= 0 && j < N * N && !grid[j]);
        if (!near.length) continue;
        const j = near[int(near.length)];
        grid[i] /= 2;
        grid[j] = grid[i];
        cuts += 1;
      }
      if (cuts === (level ? 8 : 6)) return { size: N, goal, grid };
    }
  },
  icon: '<rect x="12" y="24" width="42" height="42" fill="var(--silk)"/><rect x="66" y="24" width="42" height="42" fill="var(--silk)"/><path d="M33 34v22M27 40l6-6M87 34v22M81 40l6-6" stroke="var(--mask)" stroke-width="5"/><path d="M48 45h24m-8-7l8 7-8 7" stroke="#c0483a" stroke-width="5" fill="none"/>',
  sounds: { merge: (S, o, up) => { S.tone(o, 330 * up, 0, 0.07, 0.22, 'triangle'); S.tone(o, 495 * up, 0.06, 0.12, 0.22, 'triangle'); }, undo: (S, o) => S.hiss(o, 2400, 0, 0.09, 0.3, 900, 1) },
  start(a) {
    const { size: N, goal } = a.data;
    const s = Object.assign(a.s, { grid: a.data.grid.slice(), pick: -1, at: a.data.grid.findIndex(Boolean), past: [], undos: 0, N, goal });
    a.el(`<p class="goal small">做出 <b>${goal}</b></p>`);
    const w = 76;
    const board = a.el('<div class="merge"></div>');
    const cells = s.grid.map((_, i) => a.el(`<div class="mcell" style="left:${(i % N) * w}px;top:${Math.floor(i / N) * 64}px"></div>`, board));
    const near = (i, j) => (Math.abs(i - j) === N) || (Math.abs(i - j) === 1 && Math.floor(i / N) === Math.floor(j / N));
    const draw = () => cells.forEach((c, i) => { c.textContent = s.grid[i] || ''; c.className = `mcell${s.grid[i] ? ' v' + Math.min(6, Math.log2(s.grid[i])) : ''}${i === s.pick ? ' on' : ''}${i === s.at ? ' at' : ''}`; });
    function merge(i, j) { // i 併進 j
      if (s.grid[i] !== s.grid[j] || !s.grid[i] || !near(i, j)) { a.miss(); a.note(near(i, j) ? '數字不一樣，不能合併' : '要相鄰才能合併'); s.pick = -1; return draw(); }
      s.past.push(s.grid.slice());
      s.grid[j] *= 2;
      s.grid[i] = 0;
      s.pick = -1;
      s.at = j;
      a.snd('merge', Math.log2(s.grid[j]) * 2);
      draw();
      if (s.grid[j] === goal) return a.end(s.undos <= 1 && a.left() >= a.limit * 0.15 ? 'perfect' : 'good');
      const stuck = !s.grid.some((v, k) => v && s.grid.some((u, m) => u === v && m !== k && near(k, m)));
      a.note(stuck ? '沒有能合併的了，按復原退回去' : `目前最大 ${Math.max(...s.grid)}`);
    }
    const cellAt = (x, y) => { const [c, r] = [Math.floor((x - 28) / w), Math.floor((y - 66) / 64)]; return c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1; };
    let from = -1;
    a.drag(board, {
      down: (x, y) => { from = cellAt(x, y); },
      up: (x, y) => {
        const to = cellAt(x, y);
        if (from < 0 || to < 0) return;
        if (to !== from) { if (s.grid[from] && s.grid[to]) merge(from, to); return; } // 拖過去
        if (!s.grid[to]) return;
        s.at = to;
        if (s.pick < 0) { s.pick = to; draw(); } else if (s.pick === to) { s.pick = -1; draw(); } else merge(s.pick, to); // 點兩下
      }
    });
    const move = (dx, dy) => () => {
      const [x, y] = [(s.at % N) + dx, Math.floor(s.at / N) + dy];
      if (x < 0 || x >= N || y < 0 || y >= N) return;
      const j = y * N + x;
      if (s.pick >= 0) return merge(s.pick, j);
      s.at = j;
      draw();
    };
    a.key('ArrowLeft', move(-1, 0)); a.key('ArrowRight', move(1, 0)); a.key('ArrowUp', move(0, -1)); a.key('ArrowDown', move(0, 1));
    a.key(' ', () => { if (!s.grid[s.at]) return; s.pick = s.pick === s.at ? -1 : s.at; draw(); });
    a.btn({ x: 110, y: 340, w: 140, h: 52, cls: '', html: '<b>復原</b>', key: 'Backspace', show: false }, () => { if (!s.past.length) return; s.grid = s.past.pop(); s.undos += 1; s.pick = -1; a.snd('undo'); draw(); });
    a.onTime(() => (Math.max(...s.grid) >= goal / 2 ? 'ok' : 'fail'));
    a.note('把一格拖到旁邊一樣的數字上');
    draw();
  }
});
