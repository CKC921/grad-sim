/* C13 搶座位：找出指定類型、而且沒有人坐的位子 */
GS_MINI.add('C13', {
  time: 24,
  icon: '<path d="M30 14h40v34H30zM26 50h50v10H26zM30 60v22M72 60v22" stroke="var(--silk)" stroke-width="6" fill="var(--copper)"/><path d="M92 20v14m8-14v14M86 34h20v8q0 8-10 8t-10-8z" stroke="var(--progress)" stroke-width="4" fill="none"/>',
  start(a) {
    const ART = { plug: ['有插座的', '<path d="M-6-14v8M6-14v8M-11-6h22v6q0 9-11 9t-11-9zM0 9v7" stroke="#8a5a12" stroke-width="4" fill="#ffd97a"/>'], window: ['靠窗的', '<path d="M-13-14h26v26h-26zM0-14v26M-13-1h26" stroke="#2d6a8a" stroke-width="4" fill="#bfe6f5"/>'], fan: ['吹得到冷氣的', '<path d="M-15-10h30v9h-30zM-9 4v9M0 4v9M9 4v9" stroke="#3a6b5c" stroke-width="4" fill="#d6f0e4"/>'], door: ['靠門好溜的', '<path d="M-9-14h18v28h-18z" stroke="#7a4a2a" stroke-width="4" fill="#d9a878"/><circle cx="4" r="2.500" fill="#7a4a2a"/>'] };
    const kinds = Object.keys(ART);
    const rounds = 7;
    const s = Object.assign(a.s, { n: 0, wrong: 0, want: 0, open: false });
    const seats = Array.from({ length: 20 }, (_, i) => a.btn({ x: 6 + (i % 5) * 70, y: 8 + Math.floor(i / 5) * 98, w: 66, h: 92, cls: 'seat13' }, () => sit(i)));
    a.grid(seats, 5, sit);
    let bye = null;
    function next() {
      const kind = a.pick(kinds);
      const same = a.shuffle([...Array(20).keys()]);
      s.want = same[0];
      seats.forEach((b, i) => {
        const k = same.indexOf(i);
        const own = k < 1 || (k < 6) ? kind : a.pick(kinds.filter((x) => x !== kind)); // 五個同類的都有人坐，剩下的是別種
        const taken = k > 0 && (k < 6 || k < 11);
        b.className = 'seat13' + (taken ? ' taken' : '') + (i === s.at ? ' at' : '');
        b.innerHTML = `<svg viewBox="-24 -24 48 80"><g transform="translate(0 -4)">${ART[own][1]}</g>${taken ? '<circle cy="28" r="11" fill="#f2c79e"/><path d="M-11 27q0-13 11-13t11 13q-11-6-22 0z" fill="#33272a"/><path d="M-17 56q0-17 17-17t17 17z" fill="#5a7fa0"/>' : '<path d="M-13 22h26v18h-26zM-16 44h32v8h-32z" fill="#c98b52"/>'}</svg>`;
      });
      a.note(`${s.n + 1}／${rounds}　找${ART[kind][0]}空位`);
      s.open = true;
      bye = a.after(a.level ? 3 : 3.8, () => { s.open = false; s.wrong += 1; a.miss(); a.note('被別人坐走了'); seats[s.want].classList.add('no'); step(); });
    }
    function step() { s.n += 1; a.after(0.35, () => (s.n === rounds ? a.end(a.grade(s.wrong, [0, 2, 4])) : next())); }
    function sit(i) {
      if (!s.open) return;
      if (i !== s.want) { s.wrong += 1; a.miss(); seats[i].classList.add('no'); return; }
      s.open = false;
      a.cancel(bye);
      seats[i].classList.add('yes');
      a.hit();
      step();
    }
    a.onTime(() => a.grade(s.wrong + rounds - s.n, [0, 2, 4]));
    next();
  }
});
