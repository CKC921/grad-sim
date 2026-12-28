/* C30 半夜打蚊子：房間是黑的，用手電筒的光圈找到蚊子再拍下去 */
GS_MINI.add('C30', {
  time: 26,
  icon: '<circle cx="60" cy="45" r="36" fill="#ffe9a8"/><g transform="translate(60 45)"><ellipse rx="10" ry="5" fill="#33272a"/><ellipse cx="-4" cy="-9" rx="5" ry="10" fill="#8a97a0" transform="rotate(-25)"/><ellipse cx="6" cy="-9" rx="5" ry="10" fill="#8a97a0" transform="rotate(25)"/><path d="M10 0l12 4M-4 5l-6 10M4 5l4 11" stroke="#33272a" stroke-width="3"/></g>',
  sounds: { slap: (S, o) => S.hiss(o, 1500, 0, 0.07, 0.6, 500, 1), buzz: (S, o, up) => S.tone(o, 520 + 160 * up, 0, 0.12, 0.05 + 0.05 * up, 'sawtooth', 560 + 160 * up) },
  start(a) {
    const total = 5;
    const R = 66;
    const s = Object.assign(a.s, { got: 0, x: 0, y: 0, l: [180, 200], t: 0, slaps: 0 });
    const layer = a.svg(`<defs><radialGradient id="beam30"><stop offset="0.7" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="dark30"><rect width="360" height="400" fill="#fff"/><circle class="hole30" r="${R}" fill="url(#beam30)"/></mask></defs>
      <rect width="360" height="400" fill="#d9cfae"/><rect x="20" y="230" width="210" height="150" rx="12" fill="#7a9cc0"/><rect x="30" y="240" width="70" height="50" rx="10" fill="#fff"/><rect x="256" y="190" width="90" height="190" fill="#a07a4e"/><path d="M256 250h90M256 310h90" stroke="#6b4e30" stroke-width="4"/><rect x="40" y="40" width="110" height="90" fill="#24384a" stroke="#fff" stroke-width="7"/><path d="M210 60h110v70H210z" fill="#c8553d"/><text x="265" y="102" text-anchor="middle" font-size="20" fill="#fff">論文加油</text>
      <g class="bug30"><ellipse rx="8" ry="4" fill="#33272a"/><ellipse class="w30" cx="-3" cy="-7" rx="4" ry="8" fill="#5b6a74" transform="rotate(-25)"/><ellipse class="w30" cx="5" cy="-7" rx="4" ry="8" fill="#5b6a74" transform="rotate(25)"/><path d="M8 0l9 3M-3 4l-5 8M3 4l3 9" stroke="#33272a" stroke-width="2.500"/></g><rect width="360" height="400" fill="#06120f" mask="url(#dark30)" opacity=".97"/>`);
    const [hole, bug] = ['.hole30', '.bug30'].map((q) => layer.querySelector(q));
    const far = () => Math.hypot(s.x - s.l[0], s.y - s.l[1]);
    const say = () => a.note(`打到 ${s.got} 隻，共 ${total} 隻　${far() < 60 ? '看到了，拍！' : far() < 130 ? '嗡嗡嗡嗡！' : far() < 200 ? '嗡嗡' : '嗡……'}`);
    function born() { do { s.x = a.int(40, 320); s.y = a.int(40, 360); } while (far() < 130); s.to = [a.int(30, 330), a.int(30, 370)]; }
    function slap() {
      s.slaps += 1;
      if (far() > 40) { a.snd('slap'); s.to = [a.int(30, 330), a.int(30, 370)]; return; }
      a.snd('slap'); a.hit();
      s.got += 1;
      if (s.got === total) return a.end(a.spare(0.35) ? 'perfect' : a.spare(0.1) ? 'good' : 'ok');
      born();
    }
    const area = a.el('<div class="touch"></div>');
    const light = (x, y) => { s.l = [Math.max(0, Math.min(360, x)), Math.max(0, Math.min(400, y))]; };
    area.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; const b = area.getBoundingClientRect(); light(((e.clientX - b.left) / b.width) * 360, ((e.clientY - b.top) / b.height) * 400); });
    // 蚊子要先被照到，點下去才算；點在黑暗裡只是把光移過去
    a.drag(area, { down: (x, y) => { const lit = far() < R; light(x, y); if (lit) slap(); }, move: light });
    a.key(' ', slap);
    a.tick((dt) => {
      const [dx, dy] = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)];
      if (dx || dy) light(s.l[0] + dx * 260 * dt, s.l[1] + dy * 260 * dt);
      const d = Math.hypot(s.to[0] - s.x, s.to[1] - s.y);
      if (d < 8) s.to = [a.int(30, 330), a.int(30, 370)];
      else { const v = (46 + a.level * 14) * dt; s.x += ((s.to[0] - s.x) / d) * v; s.y += ((s.to[1] - s.y) / d) * v; }
      s.t += dt;
      if (s.t > 0.45) { s.t = 0; a.snd('buzz', Math.max(0, 1 - far() / 300)); say(); }
      hole.setAttribute('cx', s.l[0]); hole.setAttribute('cy', s.l[1]);
      bug.setAttribute('transform', `translate(${(s.x + Math.sin(a.time() * 23) * 2).toFixed(1)} ${(s.y + Math.cos(a.time() * 19) * 2).toFixed(1)})`);
    });
    a.onTime(() => (s.got >= 3 ? 'ok' : 'fail'));
    born();
    say();
  }
});
