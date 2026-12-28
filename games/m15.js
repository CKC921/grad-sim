/* M15 談判拉鋸：對方放鬆時趕快拉，對方用力時先停 */
GS_MINI.add('M15', {
  time: 24,
  icon: '<path d="M4 44h112" stroke="var(--copper)" stroke-width="7"/><path d="M60 34v22" stroke="var(--favor)" stroke-width="7"/><circle cx="18" cy="30" r="10" fill="#f2c79e"/><circle cx="102" cy="30" r="10" fill="#f2c79e"/><path d="M18 42v32M102 42v32" stroke="var(--silk)" stroke-width="9"/>',
  start(a) {
    const s = Object.assign(a.s, { pos: 0.35, tense: false, warn: false, left: 1.6, slip: 0, n: 0 });
    const layer = a.svg('<rect width="360" height="288" fill="#1c4a40"/><rect x="24" y="24" width="312" height="26" rx="13" fill="#10201b"/><rect class="pos15" x="24" y="24" height="26" rx="13" fill="#a6d874"/><path d="M336 14v46" stroke="#f0c04a" stroke-width="6"/><path d="M0 206h360" stroke="#c9a24a" stroke-width="12"/><g class="knot15"><path d="M0 186v40" stroke="#e0523f" stroke-width="12"/></g><g transform="translate(54 276)"><path d="M-24 0v-46q0-24 24-24t24 24V0z" fill="#4b9fb0"/><path d="M10-58L48-70" stroke="#4b9fb0" stroke-width="14"/><circle cy="-92" r="24" fill="#f2c79e"/><path d="M-25-92q2-28 25-28t25 28q-25-14-50 0z" fill="#33272a"/></g><g class="foe15" transform="translate(306 276)"></g>');
    const [bar, knot, foe] = ['.pos15', '.knot15', '.foe15'].map((q) => layer.querySelector(q));
    const say = a.el('<div class="say15"></div>');
    const big = a.btn({ x: 30, y: 298, w: 300, h: 92, cls: 'big on', html: '<b>拉！</b>', key: ' ', show: false }, () => {
      if (s.tense) { s.pos = Math.max(0, s.pos - 0.05); s.slip += 1; a.miss(); return draw(); }
      s.pos += a.level ? 0.032 : 0.036;
      s.n += 1;
      if (s.n % 3 === 0) a.hit(); else a.snd('tug');
      draw();
      if (s.pos >= 1) a.end(a.grade(s.slip + (a.spare(0.2) ? 0 : 2), [2.4, 5, 999]));
    });
    function draw() {
      bar.setAttribute('width', (312 * Math.min(1, s.pos)).toFixed(1));
      knot.setAttribute('transform', `translate(${(250 - s.pos * 130).toFixed(1)} 0)`);
    }
    function face() {
      const t = s.tense;
      const c = t ? '#d9534f' : s.warn ? '#e0a030' : '#7a6a9a';
      foe.innerHTML = `<g transform="rotate(${t ? 14 : 0})"><path d="M-24 0v-46q0-24 24-24t24 24V0z" fill="${c}"/><path d="M-10-58L-48-70" stroke="${c}" stroke-width="14"/><circle cy="-92" r="24" fill="${t ? '#f0a08a' : '#f2c79e'}"/><path d="M-25-92q2-28 25-28t25 28q-25-14-50 0z" fill="#5a5a5a"/>${t ? '<path d="M-14-94l10 5M14-94l-10 5M-8-76h16" stroke="#1d1206" stroke-width="4"/>' : '<circle cx="-8" cy="-88" r="3"/><circle cx="8" cy="-88" r="3"/><path d="M-7-78q7 6 14 0" stroke="#1d1206" stroke-width="3" fill="none"/>'}</g>`;
      say.innerHTML = t ? '<b>「這價錢不行！」</b><small>先停手</small>' : s.warn ? '<b>「等一下……」</b><small>他要用力了</small>' : '<b>「我再想想……」</b><small>快拉</small>';
      big.classList.toggle('on', !t);
    }
    a.tick((dt) => {
      s.left -= dt;
      if (s.tense) { s.pos = Math.max(0, s.pos - dt * 0.02); draw(); }
      const w = !s.tense && s.left < 0.55;
      if (w !== s.warn) { s.warn = w; face(); }
      if (s.left > 0) return;
      s.tense = !s.tense;
      s.warn = false;
      s.left = s.tense ? 1 + a.rng() * 0.9 : 1.5 + a.rng() * 1.4;
      face();
    });
    a.onTime(() => (s.pos >= 0.7 ? 'ok' : 'fail'));
    a.note('把紅色繩結拉到自己這邊');
    face();
    draw();
  },
  sounds: { tug: (S, o) => S.hiss(o, 600, 0, 0.05, 0.3, 420, 1) }
});
