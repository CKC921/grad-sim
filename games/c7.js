/* C7 趕公車：跳過路上的障礙物 */
GS_MINI.add('C7', {
  time: 17,
  icon: '<rect x="56" y="18" width="56" height="44" rx="6" fill="var(--sanity)"/><path d="M62 26h20v14H62zM86 26h20v14H86z" fill="var(--mask)"/><circle cx="72" cy="64" r="8" fill="var(--silk-dim)"/><circle cx="98" cy="64" r="8" fill="var(--silk-dim)"/><circle cx="24" cy="26" r="8" fill="#f2c79e"/><path d="M24 34l4 20 12 14M28 54L14 68M25 40l16 4" stroke="var(--copper)" stroke-width="6" fill="none"/>',
  sounds: { jump: (S, o) => S.tone(o, 330, 0, 0.14, 0.2, 'triangle', 700), brake: (S, o) => { S.tone(o, 1900, 0, 0.35, 0.1, 'sine', 1300); S.hiss(o, 900, 0.3, 0.15, 0.4, 2200, 0.8); } },
  start(a) {
    const total = a.level ? 12 : 11;
    const s = Object.assign(a.s, { y: 0, v: 0, list: [], sent: 0, hits: 0, next: 1, stun: 0, jumps: 0, total });
    const pics = {
      水坑: '<ellipse cx="0" cy="-3" rx="28" ry="7" fill="#7fc3e0"/>', 三角錐: '<path d="M-14 0h28M-10 0L0-36 10 0z" fill="#e6733a" stroke="#e6733a" stroke-width="5"/><path d="M-6-14h12" stroke="#fff" stroke-width="6"/>',
      紙箱: '<rect x="-18" y="-30" width="36" height="30" fill="#b98a55"/><path d="M0-30v30" stroke="#8a6236" stroke-width="4"/>', 睡著的狗: '<path d="M-24 0q-2-18 22-18 24 0 24 18z" fill="#c99a5b"/><circle cx="-16" cy="-12" r="9" fill="#c99a5b"/><path d="M-20-12h7" stroke="#4a3216" stroke-width="2.500"/>'
    };
    const layer = a.svg(`<rect width="360" height="270" fill="#a9d3dc"/><g class="town"></g><rect y="270" width="360" height="36" fill="#6b7370"/><path class="road" d="M0 288h720" stroke="#e9efe6" stroke-width="4" stroke-dasharray="26 22"/><g class="things"></g>
      <g class="bus" transform="translate(420 268)"><rect x="-10" y="-92" width="120" height="80" rx="8" fill="#5cd9ec"/><path d="M0-80h30v28H0zM38-80h30v28H38z" fill="#0b2a24"/><circle cx="16" cy="-8" r="11"/><circle cx="84" cy="-8" r="11"/></g>
      <g class="run"><g stroke="#33405a" stroke-width="10" stroke-linecap="round"><path class="l1"/><path class="l2"/></g><rect x="-13" y="-66" width="26" height="36" rx="9" fill="#e6a566"/><circle cx="2" cy="-80" r="15" fill="#f2c79e"/><path d="M-13-80q0-17 16-17 14 0 14 14-16-4-30 3z" fill="#33272a"/></g>`);
    layer.querySelector('.town').innerHTML = [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${i * 104}" y="${130 - (i * 37) % 60}" width="82" height="${140 + (i * 37) % 60}" fill="${['#7ea79b', '#8fb4a8', '#6f9488'][i % 3]}"/>`).join('');
    const [town, road, things, bus, run, l1, l2] = ['.town', '.road', '.things', '.bus', '.run', '.l1', '.l2'].map((q) => layer.querySelector(q));
    const say = () => a.note(s.hits ? `絆到 ${s.hits} 次，司機還在等` : '公車在前面，快');
    const jump = () => { if (s.y < 3 && s.stun <= 0) { s.v = 430; s.y = 3; s.jumps += 1; a.snd('jump'); } };
    a.btn({ x: 60, y: 316, w: 240, h: 76, cls: 'big on', html: '<b>跳</b>', key: ' ', show: '空白鍵' }, jump);
    a.drag(layer, { down: () => { jump(); return false; } });
    const speed = 205 + a.level * 25;
    let dist = 0;
    a.tick((dt) => {
      s.stun -= dt;
      dist += speed * dt;
      s.v -= 1250 * dt;
      s.y = Math.max(0, s.y + s.v * dt);
      if (!s.y) s.v = 0;
      s.next -= dt;
      if (s.next <= 0 && s.sent < total) {
        const kind = a.pick(Object.keys(pics));
        things.insertAdjacentHTML('beforeend', `<g>${pics[kind]}</g>`);
        s.list.push({ x: 400, kind, el: things.lastElementChild });
        s.sent += 1;
        s.next = 0.9 + a.rng() * 0.3;
      }
      for (const t of s.list.slice()) {
        t.x -= speed * dt;
        t.el.setAttribute('transform', `translate(${t.x.toFixed(1)} 270)`);
        if (!t.hit && Math.abs(t.x - 80) < 26 && s.y < 24) { t.hit = true; s.hits += 1; s.stun = 0.25; a.miss(); say(); }
        if (!t.hit && !t.ok && t.x < 50) { t.ok = true; a.hit(); }
        if (t.x < -40) { t.el.remove(); s.list.splice(s.list.indexOf(t), 1); }
      }
      const p = a.time() * 13;
      l1.setAttribute('d', `M-4-32L${(Math.sin(p) * 15 - 4).toFixed(1)} 0`);
      l2.setAttribute('d', `M4-32L${(4 - Math.sin(p) * 15).toFixed(1)} 0`);
      run.setAttribute('transform', `translate(80 ${(270 - s.y).toFixed(1)}) rotate(${s.stun > 0 ? 14 : 4})`);
      road.setAttribute('transform', `translate(${-(dist % 48).toFixed(1)} 0)`);
      town.setAttribute('transform', `translate(${-((dist * 0.25) % 312).toFixed(1)} 0)`);
      if (s.sent === total && !s.list.length) {
        if (!s.bus) { s.bus = a.time(); a.snd('brake'); a.note('趕上了'); }
        const k = Math.min(1, (a.time() - s.bus) / 0.8);
        bus.setAttribute('transform', `translate(${420 - k * 240} 268)`);
        if (k === 1) a.end(result());
      }
    });
    const result = () => a.grade(s.hits, [0, 2, 5]);
    a.onTime(() => a.grade(s.hits + total - s.sent, [0, 2, 5]));
    say();
  }
});
