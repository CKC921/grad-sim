/* C25 拿捏分寸：長條沒有刻度，憑感覺拖到指定的百分比 */
GS_MINI.add('C25', {
  time: 24,
  icon: '<rect x="8" y="36" width="104" height="18" rx="9" fill="var(--silk-dim)"/><rect x="8" y="36" width="66" height="18" rx="9" fill="var(--copper)"/><circle cx="74" cy="45" r="13" fill="var(--silk)"/><text x="60" y="26" text-anchor="middle" font-size="20" font-weight="700" fill="var(--progress)">65%</text>',
  start(a) {
    const ASK = ['把握度講到', '進度報到', '誠實到', '自信露出', '缺點承認', '功勞分給別人', '未來展望畫大餅到', '看起來很累到'];
    const asks = a.shuffle(ASK);
    const s = Object.assign(a.s, { n: 0, sum: 0, v: 0, want: 0, open: false });
    const layer = a.svg('<rect width="360" height="400" fill="#174439"/><g class="bar25"></g>');
    const g = layer.querySelector('.bar25');
    const head = a.el('<div class="card11"></div>');
    const area = a.el('<div class="touch" style="top:120px;bottom:90px"></div>');
    function draw(show) {
      const { x, w } = s;
      g.innerHTML = `<rect x="${x}" y="196" width="${w}" height="38" rx="8" fill="#0d2f28" stroke="#6f8f86" stroke-width="3"/><rect x="${x}" y="196" width="${(w * s.v).toFixed(1)}" height="38" rx="8" fill="#e39a52"/><circle cx="${(x + w * s.v).toFixed(1)}" cy="215" r="25" fill="#eef2e6" stroke="#1d1206" stroke-width="3"/>${show ? `<path d="M${x + (w * s.want) / 100} 180v70" stroke="#a6d874" stroke-width="6"/><text x="180" y="290" text-anchor="middle" font-size="24" font-weight="700" fill="#eef2e6">你拉到 ${Math.round(s.v * 100)}%</text>` : ''}`;
    }
    const set = (px) => { if (!s.open) return; s.v = Math.max(0, Math.min(1, (px - s.x) / s.w)); draw(); };
    a.drag(area, { down: set, move: set });
    const nudge = (d) => () => { if (s.open) { s.v = Math.max(0, Math.min(1, s.v + d)); draw(); } };
    a.key('ArrowLeft', nudge(-0.01), { repeat: true }); a.key('ArrowRight', nudge(0.01), { repeat: true });
    a.key('ArrowDown', nudge(-0.1), { repeat: true }); a.key('ArrowUp', nudge(0.1), { repeat: true });
    a.btn({ x: 90, y: 326, w: 180, h: 64, cls: 'main', html: '<b>就這樣</b>', key: 'Enter', show: false }, () => {
      if (!s.open) return;
      s.open = false;
      const off = Math.abs(s.v * 100 - s.want);
      s.sum += off;
      if (off <= 7) a.hit(); else a.miss();
      draw(true);
      s.n += 1;
      a.after(0.9, () => (s.n === 4 ? a.end(a.grade(s.sum / 4, [4, 7, 13])) : next()));
    });
    function next() {
      s.w = a.int(180, 300);
      s.x = a.int(30, 330 - s.w);
      const old = s.want;
      do s.want = a.int(12, 90); while (Math.abs(s.want - old) < 12 || s.want % 25 === 0);
      s.v = 0;
      s.open = true;
      head.innerHTML = `<small>${asks[s.n]}</small><b>${s.want}%</b>`;
      a.note(`第 ${s.n + 1} 題，共 4 題`);
      draw();
    }
    a.onTime(() => (s.n >= 3 && s.sum / s.n <= 13 ? 'ok' : 'fail'));
    next();
  }
});
