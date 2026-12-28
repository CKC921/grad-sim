/* M17 記住客戶：記住每張臉叫什麼名字，等一下要叫對 */
GS_MINI.add('M17', {
  time: 40,
  icon: '<circle cx="36" cy="34" r="18" fill="#f2c79e"/><path d="M17 34q2-24 19-24t19 24q-19-12-38 0z" fill="#33272a"/><path d="M12 82q0-26 24-26t24 26z" fill="var(--sanity)"/><path d="M70 22h42v28H88l-10 10V50h-8z" fill="var(--silk)"/><path d="M78 36h26" stroke="#1d1206" stroke-width="4"/>',
  start(a) {
    const n = a.level ? 5 : 4;
    const NAMES = ['方經理', '柳經理', '田經理', '巫經理', '白經理', '江經理', '葉經理', '石經理'];
    const HAIR = ['#33272a', '#8a5a2f', '#b9b2a6', '#c8553d', '#5a5a8a'];
    const s = Object.assign(a.s, { list: [], ask: [], i: 0, wrong: 0, show: true, open: false, opts: [] });
    const names = a.shuffle(NAMES).slice(0, n);
    const [hair, style, extra, shirt] = [a.shuffle(HAIR), a.shuffle([0, 1, 2, 3, 4]), a.shuffle([0, 1, 2, 3, 4]), a.shuffle(['#4b9fb0', '#c98a1e', '#7a6a9a', '#4f8a3c', '#b0506a'])];
    names.forEach((name, i) => s.list.push({ name, art: face(hair[i], style[i], extra[i], shirt[i]) }));
    function face(h, st, ex, sh) {
      const top = ['<path d="M-31-6q0-36 31-36t31 36q-31-18-62 0z"/>', '<path d="M-33 26V-8q0-34 33-34t33 34v34h-11V-6q-22-12-44 0v32z"/>', '<path d="M-31-6l4-30 10 8 8-14 9 12 10-12 8 14 9-8 4 30q-31-18-62 0z"/>', '<path d="M-31-4q0-36 31-36t31 36q-14-22-34-20-20 0-28 20z"/><circle cy="-46" r="13"/>', '<path d="M-31-6q-6-32 22-36 40 0 40 36-20-4-34-18-10 14-28 18z"/>'][st];
      const plus = ['<g fill="none" stroke="#1d1206" stroke-width="3.500"><circle cx="-11" r="9"/><circle cx="11" r="9"/><path d="M-2 0h4"/></g>', '<path d="M-12 14q12-8 24 0-12 7-24 0z" fill="#33272a"/>', '<circle cx="-29" cy="12" r="5" fill="#f0c04a"/><circle cx="29" cy="12" r="5" fill="#f0c04a"/>', '<circle cx="13" cy="13" r="3" fill="#5a3a28"/>', '<path d="M-20-26h40v7h-40z" fill="#e0523f"/>'][ex];
      return `<svg viewBox="-50 -62 100 116"><path d="M-44 54q0-26 44-26t44 26z" fill="${sh}"/><circle r="30" fill="#f2c79e"/><g fill="${h}">${top}</g><circle cx="-11" r="3"/><circle cx="11" r="3"/><path d="M-7 20q7 5 14 0" stroke="#1d1206" stroke-width="3" fill="none"/>${plus}</svg>`;
    }
    const wall = a.el('<div class="wall17"></div>');
    wall.innerHTML = s.list.map((x) => `<div>${x.art}<b>${x.name}</b></div>`).join('');
    a.note(`記住 ${n} 位客戶`);
    let btns = [];
    a.after(a.level ? 7 : 6.5, () => { s.show = false; s.ask = a.shuffle(s.list.map((_, i) => i)); ask(); });
    function ask() {
      const x = s.list[s.ask[s.i]];
      btns.forEach((b) => b.remove());
      s.opts = a.shuffle([x.name].concat(a.shuffle(names.filter((m) => m !== x.name)).slice(0, 3)));
      wall.className = 'wall17 one';
      wall.innerHTML = `<div>${x.art}</div>`;
      btns = s.opts.map((m, i) => a.btn({ x: 8 + (i % 2) * 176, y: 238 + Math.floor(i / 2) * 80, w: 168, h: 72, html: `<b>${m}</b><kbd>${i + 1}</kbd>` }, () => pick(i)));
      s.want = s.opts.indexOf(x.name);
      s.open = true;
      a.note(`第 ${s.i + 1} 位，共 ${n} 位：他是誰？`);
    }
    function pick(i) {
      if (!s.open || i >= btns.length) return;
      s.open = false;
      btns[s.want].classList.add('yes');
      if (i === s.want) a.hit(); else { s.wrong += 1; btns[i].classList.add('no'); a.miss(); a.note(`這位是${s.opts[s.want]}`); }
      s.i += 1;
      a.after(i === s.want ? 0.4 : 1, () => (s.i === n ? a.end(a.grade(s.wrong, [0, 1, 2])) : ask()));
    }
    for (let i = 0; i < 4; i++) a.key(String(i + 1), () => pick(i));
    a.onTime(() => a.grade(s.wrong + n - s.i, [0, 1, 2]));
  }
});
