/* C11 找教室：走廊每到岔路，看三塊路標決定往哪走。先找棟、再找樓層、再找號碼 */
GS_MINI.add('C11', {
  time: 24,
  icon: '<path d="M10 86L48 40h24l38 46z" fill="var(--raised)"/><path d="M60 40V14" stroke="var(--silk)" stroke-width="5"/><path d="M60 12h34l10 8-10 8H60zM60 32H28l-10-7 10-7h32z" fill="var(--copper)"/>',
  start(a) {
    const s = Object.assign(a.s, { n: 0, wrong: 0, want: 0, open: false, room: '' });
    const layer = a.svg('<rect width="360" height="400" fill="#cfd8cf"/><path d="M0 400L130 150h100l130 250z" fill="#e8e6d8"/><path d="M130 150L0 60M230 150l130-90M130 150h100V96H130z" stroke="#9fb0a4" stroke-width="4" fill="#b9c6ba"/><g class="run11"></g>');
    const walk = layer.querySelector('.run11');
    const head = a.el('<div class="card11"></div>');
    const signs = [0, 1, 2].map((i) => a.btn({ x: 8 + i * 118, y: 196, w: 110, h: 128, cls: 'sign11', html: '', key: ['ArrowLeft', 'ArrowUp', 'ArrowRight'][i], show: false }, () => pick(i)));
    a.el('<p class="tip11">左　　　　　中　　　　　右</p>');
    let list = [];
    function next() {
      const step = s.n % 3;
      if (!step) s.now = { b: a.pick(['A', 'B', 'C', 'D', 'E']), f: a.int(1, 7), r: a.int(1, 18) };
      const { b, f, r } = s.now;
      s.room = `${b}${f}${String(r).padStart(2, '0')}`;
      head.innerHTML = `<small>下一堂在</small><b>${s.room}</b>`;
      if (!step) list = [b].concat(a.shuffle(['A', 'B', 'C', 'D', 'E'].filter((x) => x !== b)).slice(0, 2)).map((x) => [x + ' 棟', '']);
      else if (step === 1) list = [f].concat(a.shuffle([1, 2, 3, 4, 5, 6, 7].filter((x) => x !== f)).slice(0, 2)).map((x) => [x + ' 樓', b + ' 棟']);
      else { const p = (k) => `${f}${String(k * 6 + 1).padStart(2, '0')}–${f}${String(k * 6 + 6).padStart(2, '0')}`; const own = Math.floor((r - 1) / 6); list = [own].concat([0, 1, 2].filter((k) => k !== own)).map((k) => [p(k), f + ' 樓']); }
      const order = a.shuffle([0, 1, 2]);
      s.want = order.indexOf(0);
      signs.forEach((e, i) => { e.className = 'sign11'; e.innerHTML = `<small>${list[order[i]][1]}</small><b>${list[order[i]][0]}</b>`; });
      walk.innerHTML = `<path d="M150 ${166 + step * 3}h60M120 188h120" stroke="#b7bda8" stroke-width="4"/>`;
      a.note(`第 ${Math.floor(s.n / 3) + 1} 間教室，走錯 ${s.wrong} 次`);
      s.open = true;
    }
    function pick(i) {
      if (!s.open) return;
      if (i !== s.want) { s.wrong += 1; signs[i].classList.add('no'); a.miss(); a.note('這邊是廁所，再看一次路標'); return; }
      s.open = false;
      signs[i].classList.add('yes');
      a.hit();
      s.n += 1;
      a.after(0.28, () => (s.n === 9 ? a.end(a.grade(s.wrong, [0, 2, 4])) : next()));
    }
    a.onTime(() => (s.n >= 7 && s.wrong < 4 ? 'ok' : 'fail'));
    next();
  }
});
