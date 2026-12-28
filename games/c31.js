/* C31 拍團體照：五個人輪流眨眼，等大家都睜開眼睛再按快門 */
GS_MINI.add('C31', {
  time: 26,
  icon: '<rect x="8" y="24" width="104" height="54" rx="8" fill="var(--silk-dim)"/><path d="M40 24l6-12h28l6 12z" fill="var(--silk-dim)"/><circle cx="60" cy="52" r="20" fill="#14201d" stroke="var(--silk)" stroke-width="5"/><circle cx="60" cy="52" r="8" fill="var(--sanity)"/><circle cx="96" cy="36" r="5" fill="var(--progress)"/>',
  sounds: { snap: (S, o) => { S.hiss(o, 3200, 0, 0.04, 0.4, 2000, 1); S.hiss(o, 2400, 0.07, 0.05, 0.4, 1200, 1); } },
  start(a) {
    const N = 5;
    const s = Object.assign(a.s, { n: 0, wrong: 0, shut: Array(N).fill(false), all: false, since: 0, flash: 0 });
    const SKIN = ['#f2c79e', '#e6b68c', '#f7d7b5', '#dba679', '#f2c79e'];
    const SHIRT = ['#3f8ea0', '#c8553d', '#6b5a8a', '#4f8a3c', '#c98a1e'];
    const at = [[70, 128], [180, 112], [290, 128], [125, 210], [235, 210]];
    const layer = a.svg('<rect width="360" height="306" fill="#8fc0d6"/><path d="M0 214h360v92H0z" fill="#7cab5c"/><path d="M120 20h120v60H120z" fill="#eee7d2" stroke="#a98458" stroke-width="4"/><text x="180" y="57" text-anchor="middle" font-size="20" fill="#33272a">系館</text><g class="men31"></g><path d="M16 46V16h30M314 16h30v30M344 262v30h-30M46 292H16v-30" stroke="#fff" stroke-width="5" fill="none"/><rect class="flash31" width="360" height="306" fill="#fff" opacity="0"/>');
    const [men, flash] = ['.men31', '.flash31'].map((q) => layer.querySelector(q));
    const draw = () => { men.innerHTML = at.map(([x, y], i) => `<g transform="translate(${x} ${y})"><path d="M-40 84q0-52 40-52t40 52z" fill="${SHIRT[i]}"/><circle r="33" fill="${SKIN[i]}"/><path d="M-33-4q0-34 33-34T33-4q-33-14-66 0z" fill="${['#33272a', '#5b3a28', '#33272a', '#444', '#6b4a2e'][i]}"/>${s.shut[i] ? '<path d="M-19 6h13M6 6h13" stroke="#33272a" stroke-width="5" stroke-linecap="round"/>' : '<circle cx="-12" cy="5" r="7" fill="#fff"/><circle cx="12" cy="5" r="7" fill="#fff"/><circle cx="-12" cy="5" r="4"/><circle cx="12" cy="5" r="4"/>'}<path d="M-9 18q9 8 18 0" stroke="#8a4a3a" stroke-width="3.500" fill="none"/></g>`).join(''); };
    // 先亂眨一陣子，再有一小段大家都睜開。中間有假動作：只剩一個人閉眼
    function blink(left) {
      if (!left) {
        s.shut.fill(false); s.all = true; s.since = a.time(); draw();
        a.after(a.level ? 0.72 : 0.9, () => { s.all = false; blink(a.int(3, 5)); });
        return;
      }
      const n = left === 1 ? 1 : a.int(1, 3);
      const who = a.shuffle([0, 1, 2, 3, 4]).slice(0, n);
      s.shut = s.shut.map((_, i) => who.includes(i));
      draw();
      a.after(a.int(34, 60) / 100, () => blink(left - 1));
    }
    a.btn({ x: 40, y: 316, w: 280, h: 76, cls: 'big on', html: '<b>快門</b>', key: ' ', show: false }, () => {
      if (a.time() < (s.wait || 0)) return;
      s.wait = a.time() + 0.45;
      s.flash = 1;
      a.snd('snap');
      if (s.shut.includes(true)) { s.wrong += 1; a.miss(); a.note(`有 ${s.shut.filter(Boolean).length} 個人閉眼，重拍`); return; }
      s.n += 1;
      a.hit();
      a.note(`拍好 ${s.n} 張，共 4 張`);
      if (s.n === 4) return a.after(0.3, () => a.end(a.grade(s.wrong, [0, 1, 4])));
      s.wait = a.time() + 1; // 同一次睜眼只算一張
    });
    a.tick((dt) => { s.flash = Math.max(0, s.flash - dt * 4); flash.setAttribute('opacity', s.flash.toFixed(2)); });
    a.onTime(() => (s.n === 3 ? 'ok' : 'fail'));
    a.note('五個人都睜眼再按');
    blink(4);
  }
});
