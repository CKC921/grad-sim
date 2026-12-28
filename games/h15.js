/* H15 連連看：把文物連到用途。文物都是虛構 */
GS_MINI.add('H15', {
  time: 36,
  icon: '<circle cx="18" cy="20" r="10" fill="var(--copper)"/><circle cx="18" cy="66" r="10" fill="var(--favor)"/><path d="M92 10h20v20H92zM92 56h20v20H92z" fill="var(--sanity)"/><path d="M28 20l64 46M28 66l64-46" stroke="var(--silk)" stroke-width="5"/>',
  LIST: [
    ['鳴雨鐘', '敲鐘報時', '<path d="M-16 14q2-34 16-34t16 34z"/><circle cy="19" r="5"/>'], ['長嘴陶壺', '倒水', '<path d="M-16-6h24v24h-24zM8 2l16-14v8L8 12zM-16 0q-10 6 0 12" />'], ['雙耳香爐', '燒香', '<path d="M-18-2h36l-6 18h-24zM-8-6q-6-8 0-14M6-6q-6-8 0-14" fill-opacity=".9" stroke-width="3" stroke="currentColor"/>'],
    ['魚形陶哨', '吹出聲音', '<path d="M-20 0Q-4-18 12 0l10-10v20L12 0Q-4 18-20 0z"/>'], ['刻線量斗', '量米', '<path d="M-18-12h36l-6 28h-24z"/><path d="M-12-2h10M-11 6h8" stroke="#1d1206" stroke-width="3"/>'], ['獅鈕石印', '蓋章', '<path d="M-14 4h28v14h-28zM-8 2q-4-20 8-20T8 2z"/>'],
    ['蓮瓣油燈', '照明', '<path d="M-20 4h40q-4 14-20 14T-20 4zM0 0q-9-10 0-20 9 10 0 20z"/>'], ['細齒角梳', '梳頭髮', '<path d="M-20-12h40v10h-40zM-18 0h4v16h-4zM-10 0h4v16h-4zM-2 0h4v16h-4zM6 0h4v16H6zM14 0h4v16h-4z"/>'], ['龜背棋盤', '下棋', '<path d="M-18-18h36v36h-36z"/><path d="M-6-18v36M6-18v36M-18-6h36M-18 6h36" stroke="#1d1206" stroke-width="2.500"/>'],
    ['竹骨針筒', '收針線', '<path d="M-7-18H7v34H-7z"/><path d="M12-14q14 14 0 30" stroke="currentColor" stroke-width="3" fill="none"/>'], ['銅面鏡', '照鏡子', '<circle cy="-5" r="14"/><path d="M-3 9h6v12h-6z"/>'], ['浪紋船錨', '停船', '<path d="M-3-16h6v28h-6zM-12-8h24v5h-24zM-18 4q4 14 18 14T18 4l-6 2q-2 6-12 6T-12 6z"/>']
  ],
  start(a) {
    const LIST = GS_MINI.games.H15.LIST;
    const n = a.level ? 6 : 5;
    const left = a.shuffle(LIST).slice(0, n);
    const right = a.shuffle(left);
    const s = Object.assign(a.s, { left, right, pick: null, done: [], wrong: 0, want: left.map((x) => right.indexOf(x)) });
    const h = Math.floor(392 / n);
    const layer = a.svg('<g class="link15"></g><path class="drag15" stroke="#e39a52" stroke-width="7" stroke-linecap="round"/>');
    const [links, line] = ['.link15', '.drag15'].map((q) => layer.querySelector(q));
    const y = (i) => 4 + i * h + (h - 8) / 2;
    const L = left.map((x, i) => a.el(`<div class="item15" style="left:4px;top:${4 + i * h}px;height:${h - 8}px;width:170px"><svg viewBox="-26 -24 52 48" fill="#e39a52" color="#e39a52">${x[2]}</svg><b>${x[0]}</b><kbd>${i + 1}</kbd></div>`));
    const R = right.map((x, i) => a.el(`<div class="item15 use" style="left:236px;top:${4 + i * h}px;height:${h - 8}px;width:120px"><b>${x[1]}</b><kbd>${i + 1}</kbd></div>`));
    function draw() {
      links.innerHTML = s.done.map((i) => `<path d="M174 ${y(i)}L236 ${y(s.want[i])}" stroke="#a6d874" stroke-width="7" stroke-linecap="round"/>`).join('');
      L.forEach((e, i) => { e.classList.toggle('at', s.pick === i); e.classList.toggle('done', s.done.includes(i)); });
      R.forEach((e, i) => e.classList.toggle('done', s.done.some((k) => s.want[k] === i)));
      a.note(`連好 ${s.done.length} 件，共 ${n} 件　連錯 ${s.wrong} 次`);
    }
    function join(i, j) {
      line.setAttribute('d', '');
      if (s.done.includes(i) || s.done.some((k) => s.want[k] === j)) return;
      s.pick = null;
      if (s.want[i] !== j) { s.wrong += 1; a.miss(); return draw(); }
      s.done.push(i);
      a.hit();
      draw();
      if (s.done.length === n) a.end(a.grade(s.wrong + (a.spare(0.15) ? 0 : 1), [0, 2, 99]));
    }
    const area = a.el('<div class="touch"></div>');
    const row = (py) => Math.max(0, Math.min(n - 1, Math.floor((py - 4) / h)));
    a.drag(area, {
      down: (x, py) => { const i = row(py); if (x < 200) { if (s.done.includes(i)) return false; s.pick = i; draw(); return true; } if (s.pick !== null) join(s.pick, i); return false; },
      move: (x, py) => { if (s.pick !== null) line.setAttribute('d', `M174 ${y(s.pick)}L${x} ${py}`); },
      up: (x, py) => { line.setAttribute('d', ''); if (x > 214 && s.pick !== null) join(s.pick, row(py)); }
    });
    left.forEach((_, i) => a.key(String(i + 1), () => { if (s.pick === null) { if (!s.done.includes(i)) { s.pick = i; draw(); } } else join(s.pick, i); }));
    a.onTime(() => (s.done.length >= n - 2 ? 'ok' : 'fail'));
    draw();
  }
});
