/* C12 遞加簽單：教授寫黑板時按住往前走，一回頭就要停住 */
GS_MINI.add('C12', {
  time: 22,
  icon: '<rect x="8" y="10" width="104" height="44" rx="4" fill="#2f6b4f"/><path d="M20 26h40M20 38h26" stroke="#fff" stroke-width="4"/><circle cx="84" cy="44" r="10" fill="#f2c79e"/><path d="M70 82q0-26 14-26t14 26z" fill="var(--favor)"/><rect x="22" y="62" width="24" height="20" fill="var(--silk)"/>',
  sounds: { chalk: (S, o) => S.hiss(o, 2600, 0, 0.05, 0.12, 1800, 2), turn: (S, o) => S.tone(o, 330, 0, 0.14, 0.22, 'triangle', 220) },
  start(a) {
    const s = Object.assign(a.s, { x: 0, look: false, warn: false, move: false, caught: 0, safe: 0 });
    const layer = a.svg(`<rect width="360" height="400" fill="#d8dccb"/><rect x="20" y="20" width="320" height="130" rx="6" fill="#2f6b4f" stroke="#8a6b48" stroke-width="8"/><path class="line12" d="M50 56h180M50 84h140M50 112h160" stroke="#fff" stroke-width="5" stroke-dasharray="500" stroke-dashoffset="200"/><path d="M0 300h360" stroke="#b3b8a2" stroke-width="4"/>
      <g class="prof12"><path d="M-26 88q0-54 26-54t26 54z" fill="#6b5a8a"/><circle r="26" cy="10" fill="#f2c79e"/><g class="back12"><circle r="27" cy="8" fill="#5b5148"/></g><g class="face12"><path d="M-27 6q0-26 27-26T27 6q-27-12-54 0z" fill="#5b5148"/><circle cx="-9" cy="10" r="4"/><circle cx="9" cy="10" r="4"/><path d="M-9 24q9-6 18 0" stroke="#000" stroke-width="3" fill="none"/></g><text class="hm12" y="-32" text-anchor="middle" font-size="26" font-weight="700" fill="#c0392b">！</text></g>
      <g class="me12"><path d="M-20 60q0-36 20-36t20 36z" fill="#3f8ea0"/><circle r="17" cy="10" fill="#f2c79e"/><path d="M-17 8q0-20 17-20T17 8q-17-10-34 0z" fill="#33272a"/><rect x="14" y="24" width="24" height="30" fill="#fff" stroke="#888"/></g>`);
    const q = (x) => layer.querySelector(x);
    const [prof, me, back, face, hm, line] = ['.prof12', '.me12', '.back12', '.face12', '.hm12', '.line12'].map(q);
    prof.setAttribute('transform', 'translate(296 168)');
    a.hold({ x: 40, y: 326, w: 280, h: 66, html: '<b>按住往前走</b>', key: ' ' }, (v) => { s.move = v; });
    const say = () => a.note(s.look ? '停住！' : s.warn ? '粉筆停了……' : `他在寫黑板　被看到 ${s.caught} 次`);
    const draw = () => { back.style.display = s.look ? 'none' : ''; face.style.display = s.look ? '' : 'none'; hm.style.display = s.warn || s.look ? '' : 'none'; say(); };
    function write() {
      Object.assign(s, { look: false, warn: false, from: s.x });
      draw();
      a.after(a.int(10, 24) / 10, () => { s.warn = true; a.snd('turn'); draw(); a.after(a.level ? 0.42 : 0.55, stare); });
    }
    function stare() {
      Object.assign(s, { warn: false, look: true, seen: false, went: s.x > s.from });
      draw();
      a.after(a.int(8, 15) / 10, () => { if (!s.seen && s.went) a.hit(); write(); });
    }
    a.tick((dt) => {
      if (s.move && s.look && !s.seen) { s.seen = true; s.caught += 1; s.x = Math.max(0, s.x - 0.14); a.miss(); a.note('「那位同學，有事嗎？」'); }
      if (s.move && !s.look) { s.x += dt / 7; if (a.time() % 0.4 < dt) a.snd('chalk'); }
      if (!s.look && !s.warn) line.setAttribute('stroke-dashoffset', 200 - ((a.time() * 60) % 200));
      me.setAttribute('transform', `translate(${(34 + s.x * 200).toFixed(1)} ${(238 + (s.move && !s.look ? Math.sin(a.time() * 18) * 3 : 0)).toFixed(1)})`);
      if (s.x >= 1) a.end(a.grade(s.caught, [0, 1, 3]));
    });
    a.onTime(() => (s.x > 0.8 ? 'ok' : 'fail'));
    write();
  }
});
