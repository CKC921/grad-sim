/* M13 搬文件：三份大小不同的文件，大的不能壓小的，全部移到另一堆 */
GS_MINI.add('M13', {
  time: 45,
  icon: '<path d="M10 72h44v12H10zM16 58h32v12H16zM22 44h20v12H22z" fill="var(--copper)"/><path d="M58 40q14-22 30 0m-2-13l4 14-14-1" stroke="var(--money)" stroke-width="5" fill="none"/><path d="M66 84h46" stroke="var(--silk)" stroke-width="5"/>',
  start(a) {
    const [from, to] = a.shuffle([0, 1, 2]);
    const s = Object.assign(a.s, { piles: [0, 1, 2].map((i) => (i === from ? [3, 2, 1] : [])), pick: -1, moves: 0, to });
    const NAME = ['', '便條', '合約', '年報'];
    const COLOR = ['', '#f0c04a', '#6fb7d9', '#e58fb0'];
    const btns = [0, 1, 2].map((i) => a.btn({ x: 6 + i * 118, y: 40, w: 112, h: 300, cls: 'pile13' + (i === to ? ' goal' : ''), label: `第 ${i + 1} 堆` }, () => tap(i)));
    a.el(`<b class="goal13" style="left:${6 + to * 118}px">搬到這裡</b>`);
    [0, 1, 2].forEach((i) => { a.key(String(i + 1), () => tap(i)); a.el(`<b class="no13" style="left:${6 + i * 118}px">${i + 1}</b>`); });
    function draw() {
      btns.forEach((b, i) => {
        b.classList.toggle('on', s.pick === i);
        b.innerHTML = `<svg viewBox="0 0 112 292"><path d="M4 280h104" stroke="#a98458" stroke-width="10"/>${s.piles[i].map((n, k) => { const w = 34 + n * 23; const y = 218 - k * 60 - (s.pick === i && k === s.piles[i].length - 1 ? 22 : 0); return `<rect x="${56 - w / 2}" y="${y}" width="${w}" height="54" rx="4" fill="${COLOR[n]}" stroke="#1d1206" stroke-width="3"/><text x="56" y="${y + 35}" text-anchor="middle" font-size="22" font-weight="700" fill="#1d1206">${NAME[n]}</text>`; }).join('')}</svg>`;
      });
      a.note(`搬了 ${s.moves} 次　最少 7 次`);
    }
    function tap(i) {
      const top = (k) => s.piles[k][s.piles[k].length - 1];
      if (s.pick < 0) { if (s.piles[i].length) { s.pick = i; a.snd('lift'); } return draw(); }
      if (s.pick === i) { s.pick = -1; return draw(); }
      if (s.piles[i].length && top(i) < top(s.pick)) { a.miss(); s.pick = -1; draw(); return a.note('大的不能壓在小的上面'); }
      s.piles[i].push(s.piles[s.pick].pop());
      s.pick = -1;
      s.moves += 1;
      a.hit();
      draw();
      if (s.piles[to].length === 3) a.after(0.3, () => a.end(a.grade(s.moves - 7, [2.9, 7, 999])));
    }
    a.onTime(() => (s.piles[to].includes(3) ? 'ok' : 'fail'));
    draw();
  },
  sounds: { lift: (S, o) => S.hiss(o, 1500, 0, 0.06, 0.3, 2100, 1) }
});
