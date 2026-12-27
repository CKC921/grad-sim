/* B8 修剪枝葉：滑動切掉枯葉，別切到花。枯葉是咖啡色、垂下來、有缺口，不只靠顏色分辨 */
GS_MINI.add('B8', {
  time: 15,
  icon: '<path d="M60 84V20M60 60q-24 0-30-18M60 46q22 0 30-20" stroke="var(--money)" stroke-width="6" fill="none"/><path d="M34 44q-18 2-18-14 14-4 18 14z" fill="#a8793f"/><circle cx="92" cy="22" r="9" fill="var(--favor)"/><path d="M14 74L106 60" stroke="var(--silk)" stroke-width="4" stroke-dasharray="8 6"/>',
  sounds: { snip: (S, o, up) => { S.hiss(o, 3600, 0, 0.04, 0.5, 2400, 3); S.tone(o, 900 * up, 0.02, 0.05, 0.12, 'triangle'); } },
  start(a) {
    const s = Object.assign(a.s, { list: [], wrong: 0, x: 180, y: 200, dead: a.level ? 10 : 8 });
    const stems = [[90, 392, 70, 60], [180, 392, 190, 40], [272, 392, 290, 70]];
    const layer = a.svg(`${stems.map(([x0, y0, x1, y1]) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#4d8a4a" stroke-width="9" stroke-linecap="round"/>`).join('')}<path d="M20 392h320" stroke="#7a5333" stroke-width="16"/><g class="items"></g><path class="cut" stroke="var(--silk)" stroke-width="4" stroke-linecap="round" fill="none"/><g class="aim" opacity="0"><circle r="22" fill="none" stroke="var(--copper)" stroke-width="4"/><path d="M-9-9L9 9M9-9L-9 9" stroke="var(--copper)" stroke-width="4"/></g>`);
    const items = layer.querySelector('.items');
    const pics = {
      dead: '<path d="M0 0q8 6 14 26-3 12-10 14l-3-9-6 7q-10-18 5-38z" fill="#a8793f"/><path d="M1 4q4 14 3 28" stroke="#6e4b20" stroke-width="2.500" fill="none"/>',
      leaf: '<path d="M0 0q20-18 38-4-16 18-38 4z" fill="#6cc46a"/><path d="M2 0h30" stroke="#3c7a3a" stroke-width="2.500"/>',
      flower: '<g fill="#f594bd"><circle cx="0" cy="-11" r="9"/><circle cx="11" cy="-2" r="9"/><circle cx="7" cy="10" r="9"/><circle cx="-7" cy="10" r="9"/><circle cx="-11" cy="-2" r="9"/></g><circle r="7" fill="#f7d74a"/>'
    };
    // 沿著三根莖排位置，左右交錯
    const spots = a.shuffle(stems.flatMap(([x0, y0, x1, y1], k) => [0, 1, 2, 3, 4, 5].map((i) => { const t = 0.14 + i * 0.16; const side = (i + k) % 2 ? 1 : -1; return { x: x0 + (x1 - x0) * t + side * 24, y: y0 + (y1 - y0) * t, side }; })));
    spots.forEach((p, i) => {
      const kind = i < s.dead ? 'dead' : i < s.dead + 4 ? 'flower' : 'leaf';
      items.insertAdjacentHTML('beforeend', `<g transform="translate(${p.x} ${p.y})${kind === 'leaf' && p.side < 0 ? ' scale(-1 1)' : ''}">${pics[kind]}</g>`);
      s.list.push({ kind, x: p.x + (kind === 'leaf' ? p.side * 18 : kind === 'dead' ? 4 : 0), y: p.y + (kind === 'dead' ? 20 : 0), el: items.lastElementChild });
    });
    const left = () => s.list.filter((x) => x.kind === 'dead').length;
    const say = () => a.note(`剩 ${left()} 片枯葉，切錯 ${s.wrong} 次`);
    const seg = (p, x0, y0, x1, y1) => { const [dx, dy] = [x1 - x0, y1 - y0]; const t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.y - y0) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - x0 - t * dx, p.y - y0 - t * dy); };
    function cut(x0, y0, x1, y1) {
      for (const p of s.list.slice()) {
        if (seg(p, x0, y0, x1, y1) > 13) continue;
        s.list.splice(s.list.indexOf(p), 1);
        p.fall = 0;
        s.falling = (s.falling || []).concat(p);
        a.snd('snip', s.dead - left());
        if (p.kind !== 'dead') { s.wrong += 1; a.miss(); }
        say();
      }
      if (!left()) a.end(a.grade(s.wrong, [0, 1, 3]));
    }
    let last = null;
    const line = layer.querySelector('.cut');
    a.drag(layer, {
      down: (x, y) => { last = [x, y]; line.setAttribute('d', ''); cut(x, y, x, y); },
      move: (x, y) => { line.setAttribute('d', `M${last[0]} ${last[1]}L${x} ${y}`); const l = last; last = [x, y]; cut(l[0], l[1], x, y); },
      up: () => line.setAttribute('d', '')
    });
    const aim = layer.querySelector('.aim');
    a.key(' ', () => { const p = s.list.slice().sort((m, n) => Math.hypot(m.x - s.x, m.y - s.y) - Math.hypot(n.x - s.x, n.y - s.y))[0]; if (p && Math.hypot(p.x - s.x, p.y - s.y) < 26) cut(p.x, p.y, p.x, p.y); });
    a.tick((dt) => {
      const [dx, dy] = [a.held('ArrowRight') - a.held('ArrowLeft'), a.held('ArrowDown') - a.held('ArrowUp')];
      if (dx || dy) { s.x = Math.max(8, Math.min(352, s.x + dx * dt * 290)); s.y = Math.max(8, Math.min(392, s.y + dy * dt * 290)); aim.setAttribute('opacity', 1); aim.setAttribute('transform', `translate(${s.x} ${s.y})`); }
      for (const p of s.falling || []) { p.fall += dt; p.el.style.transform = `translate(${p.x}px, ${p.y + p.fall * p.fall * 900}px) rotate(${p.fall * 200}deg)`; if (p.fall > 0.8) p.el.style.display = 'none'; }
    });
    a.onTime(() => a.grade(left() + s.wrong, [0, 1, 4]));
    say();
  }
});
