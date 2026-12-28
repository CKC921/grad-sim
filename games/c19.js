/* C19 教授說：有「教授說」開頭才照做，其他人說的不要動 */
GS_MINI.add('C19', {
  time: 27,
  icon: '<circle cx="34" cy="34" r="16" fill="#f2c79e"/><path d="M10 82q0-30 24-30t24 30z" fill="var(--favor)"/><path d="M58 14h52v34H76l-12 12v-12h-6z" fill="var(--silk)"/><path d="M68 26h32M68 36h20" stroke="#1d1206" stroke-width="4"/>',
  sounds: { yes: (S, o, up) => S.tone(o, 587 * up, 0, 0.13, 0.22, 'triangle', 880 * up) },
  start(a) {
    const acts = ['點頭', '抄筆記', '舉手', '看投影片'];
    const art = ['<circle cy="-4" r="13" fill="#f2c79e"/><path d="M20-14v24m-6-7l6 8 6-8" stroke="var(--progress)" stroke-width="4" fill="none"/>', '<path d="M-16-14h24v30h-24z" fill="#fff"/><path d="M-10-5h12M-10 3h12M20-12L8 12" stroke="#7a4a2a" stroke-width="4"/>', '<path d="M-5 16v-28q5-6 10 0v28zM-12 16h24" fill="#f2c79e" stroke="#c98b52" stroke-width="3"/>', '<path d="M-20-14h40v24h-40zM0 10v8" fill="#cfe3dc" stroke="#6f8f86" stroke-width="4"/>'];
    const total = 11;
    const others = ['同學說', '助教說', '廣播說', '旁邊的人說', ''];
    const s = Object.assign(a.s, { n: 0, wrong: 0, real: false, act: 0, open: false });
    const real = a.shuffle([...Array(total).keys()].map((i) => i < 7));
    a.svg('<rect width="360" height="190" fill="#24564a"/><g transform="translate(62 120)"><path d="M-34 70q0-54 34-54t34 54z" fill="#6b5a8a"/><circle r="28" fill="#f2c79e"/><path d="M-28-4q0-28 28-28T28-4q-28-10-56 0z" fill="#5b5148"/><circle cx="-9" cy="4" r="3"/><circle cx="9" cy="4" r="3"/></g>');
    const say = a.el('<div class="say19"></div>');
    const btns = acts.map((t, i) => a.btn({ x: 8 + (i % 2) * 176, y: 202 + Math.floor(i / 2) * 98, w: 168, h: 90, cls: 'act19', html: `<svg viewBox="-26 -22 52 44">${art[i]}</svg><b>${t}</b>`, key: String(i + 1) }, () => press(i)));
    let bye = null;
    function next() {
      s.real = real[s.n];
      s.act = a.int(0, 3);
      const who = s.real ? '教授說' : a.pick(others);
      say.innerHTML = `${who ? `<small>${who}：</small>` : ''}<b>${acts[s.act]}${who ? '' : '！'}</b>`;
      say.className = 'say19';
      s.open = true;
      a.note(`${s.n + 1}／${total}　做錯 ${s.wrong} 次`);
      bye = a.after(a.level ? 1.6 : 1.95, () => { if (!s.open) return; if (s.real) bad('教授說的要照做'); else good(); });
    }
    function good() { s.open = false; if (s.real) a.snd('yes', 1 + s.n * 0.06); else a.hit(); say.classList.add('yes'); done(0.3); }
    function bad(t) { s.open = false; s.wrong += 1; a.miss(); say.classList.add('no'); a.note(t); done(0.7); }
    function done(sec) { a.cancel(bye); s.n += 1; a.after(sec, () => (s.n === total ? a.end(a.grade(s.wrong, [0, 2, 4])) : next())); }
    function press(i) {
      if (!s.open) return;
      if (!s.real) return bad('這不是教授說的');
      if (i !== s.act) return bad('動作不對');
      btns[i].classList.add('yes');
      a.after(0.25, () => btns[i].classList.remove('yes'));
      good();
    }
    a.onTime(() => a.grade(s.wrong + total - s.n, [0, 2, 4]));
    next();
  }
});
