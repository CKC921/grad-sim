/* B15 丟飼料：拉出角度和力道，把飼料丟進槽裡 */
GS_MINI.add('B15', {
  time: 32,
  icon: '<path d="M16 72Q50-18 92 58" stroke="var(--copper)" stroke-width="5" stroke-dasharray="7 7" fill="none"/><path d="M76 62h34l-6 20H82z" fill="var(--silk-dim)"/><circle cx="18" cy="70" r="9" fill="var(--gold, #f0c04a)"/>',
  start(a) {
    const FROM = [46, 250];
    const G = 520;
    const total = 5;
    const s = Object.assign(a.s, { n: 0, hit: 0, deg: 50, pow: 70, goal: null, ball: null, wind: 0, from: FROM, G });
    const layer = a.svg('<rect width="360" height="400" fill="#a9d3df"/><path d="M0 300q90-24 180 0t180 0v100H0z" fill="#7fae5c"/><g class="cow15"></g><path class="path15" stroke="#1d1206" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" fill="none"/><path class="arrow15" stroke="#e08a3c" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="46" cy="206" r="0"/><g transform="translate(28 300)"><path d="M-14 0v-34M10 0v-34" stroke="#33405a" stroke-width="12"/><rect x="-20" y="-78" width="38" height="48" rx="12" fill="#4b9fb0"/><circle cy="-94" r="17" fill="#f2c79e"/><path d="M-26-96h52M-16-98q16-24 32 0z" stroke="#c9a24a" stroke-width="6" fill="#c9a24a"/></g><circle class="feed15" r="10" fill="#e0a030" stroke="#7a5010" stroke-width="3"/><text class="wind15" x="180" y="30" text-anchor="middle" font-size="19" font-weight="700" fill="#1d1206"></text>');
    const [cow, dots, arrow, feed, wind] = ['.cow15', '.path15', '.arrow15', '.feed15', '.wind15'].map((q) => layer.querySelector(q));
    const speed = () => [Math.cos((s.deg * Math.PI) / 180) * s.pow * 4, -Math.sin((s.deg * Math.PI) / 180) * s.pow * 4];
    const spot = (t) => { const [vx, vy] = speed(); return [FROM[0] + vx * t + 0.5 * s.wind * t * t, FROM[1] + vy * t + 0.5 * G * t * t]; };
    const wide = a.level ? 30 : 36;
    function next() {
      s.goal = [a.int(170, 316), a.pick([200, 250, 292])];
      s.wind = a.level ? a.pick([-60, -35, 35, 60]) : 0;
      s.ball = null;
      cow.innerHTML = `<g transform="translate(${s.goal[0]} ${s.goal[1]})">${s.goal[1] < 280 ? `<path d="M-36 26h72v${300 - s.goal[1]}h-72z" fill="#a98458"/>` : ''}<path d="M${-wide} 0h${wide * 2}l-8 28h${16 - wide * 2}z" fill="#8a5a2f" stroke="#1d1206" stroke-width="3"/><path d="M${-wide + 6} 5h${wide * 2 - 12}" stroke="#f0c04a" stroke-width="6"/></g>`;
      wind.textContent = s.wind ? `風往${s.wind > 0 ? '右 →' : '左 ←'}　${Math.abs(s.wind) > 40 ? '大' : '小'}` : '';
      a.note(`第 ${s.n + 1} 包，共 ${total} 包　拉出箭頭再放手`);
      draw();
    }
    function draw() {
      const r = (s.deg * Math.PI) / 180;
      const [x, y] = [FROM[0] + Math.cos(r) * s.pow * 0.8, FROM[1] - Math.sin(r) * s.pow * 0.8];
      const wing = (d) => `M${x} ${y}L${x - Math.cos(r + d) * 18} ${y + Math.sin(r + d) * 18}`;
      arrow.setAttribute('d', s.ball ? '' : `M${FROM}L${x} ${y}${wing(0.5)}${wing(-0.5)}`);
      dots.setAttribute('d', s.ball ? '' : 'M' + [1, 2, 3, 4, 5, 6, 7].map((k) => spot(k * 0.07).map((v) => v.toFixed(1)).join(' ')).join('L')); // 只給前半段
      if (!s.ball) { feed.setAttribute('cx', FROM[0]); feed.setAttribute('cy', FROM[1]); }
    }
    const aim = (x, y) => { if (s.ball) return; s.deg = Math.max(5, Math.min(86, (Math.atan2(FROM[1] - y, x - FROM[0]) * 180) / Math.PI)); s.pow = Math.max(20, Math.min(130, Math.hypot(x - FROM[0], y - FROM[1]) / 1.4)); draw(); };
    const toss = () => { if (s.ball) return; s.ball = { t: 0, y: FROM[1] }; a.snd('toss'); draw(); };
    const area = a.el('<div class="touch"></div>');
    a.drag(area, { down: (x, y) => { if (s.ball) return false; aim(x, y); }, move: aim, up: toss });
    a.key(' ', toss);
    a.tick((dt) => {
      if (!s.ball) {
        const [dx, dy] = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowUp') ? 1 : 0) - (a.held('ArrowDown') ? 1 : 0)];
        if (dx || dy) { s.pow = Math.max(20, Math.min(130, s.pow + dx * dt * 34)); s.deg = Math.max(5, Math.min(86, s.deg + dy * dt * 32)); draw(); }
        return;
      }
      const b = s.ball;
      if (b.done) return;
      b.t += dt;
      const [x, y] = spot(b.t);
      feed.setAttribute('cx', x.toFixed(1)); feed.setAttribute('cy', y.toFixed(1));
      const into = b.y <= s.goal[1] && y >= s.goal[1] && Math.abs(x - s.goal[0]) <= wide;
      b.y = y;
      if (!into && y < 330 && x < 400 && x > -20) return;
      b.done = true;
      s.n += 1;
      if (into) { s.hit += 1; a.hit(); a.note('丟進去了'); } else { a.miss(); a.note(x > s.goal[0] ? '太遠了' : '太近了'); }
      a.after(0.7, () => (s.n === total ? a.end(a.grade(total - s.hit, [1.2, 2, 3])) : next()));
    });
    a.onTime(() => a.grade(total - s.hit, [0, 2, 3]));
    next();
  },
  sounds: { toss: (S, o) => S.hiss(o, 700, 0, 0.14, 0.4, 1500, 1) }
});
