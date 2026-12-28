/* H12 猜受訪者：問特徵，把不符合的人刪掉，找出是哪一位。人物都是虛構 */
GS_MINI.add('H12', {
  time: 50,
  icon: '<g fill="#f2c79e"><circle cx="24" cy="30" r="14"/><circle cx="60" cy="30" r="14"/><circle cx="96" cy="30" r="14"/></g><path d="M12 18l24 24m0-24L12 42M84 18l24 24m0-24L84 42" stroke="#e0523f" stroke-width="5"/><path d="M50 62q0-9 10-9t10 9-10 10v5m0 6v2" stroke="var(--copper)" stroke-width="5" fill="none"/>',
  // 12 個人，每人五種特徵（1 有、0 沒有），兩兩都不同
  make(rng, level) {
    const n = 12;
    const all = GS_MINI.shuffle([...Array(32).keys()], rng);
    for (;;) {
      const list = GS_MINI.shuffle(all, rng).slice(0, n);
      const half = [0, 1, 2, 3, 4].every((b) => { const k = list.filter((x) => x & (1 << b)).length; return k >= 4 && k <= 8; });
      if (half) return { list, who: Math.floor(rng() * n), hide: !!level };
    }
  },
  start(a) {
    const { list, who, hide } = a.data;
    const ASK = ['戴眼鏡', '戴帽子', '長頭髮', '有鬍子', '圍圍巾'];
    const s = Object.assign(a.s, { asked: [], out: new Set(), wrong: 0, open: true, list, who });
    const face = (m, i) => `<svg viewBox="-34 -40 68 74"><path d="M-28 34q0-16 28-16t28 16z" fill="${['#4b9fb0', '#c98a1e', '#7a6a9a', '#4f8a3c'][i % 4]}"/>${m & 4 ? '<path d="M-24 24V-4q0-24 24-24T24-4v28z" fill="#33272a"/>' : ''}<circle r="20" fill="#f2c79e"/><path d="M-21-2q0-24 21-24T21-2Q0-14-21-2z" fill="#33272a"/>${m & 2 ? '<path d="M-28-14h56v5h-56zM-17-14q0-20 17-20t17 20z" fill="#c8553d"/>' : ''}<circle cx="-7" cy="1" r="2"/><circle cx="7" cy="1" r="2"/>${m & 1 ? '<g fill="none" stroke="#1d1206" stroke-width="2.500"><circle cx="-8" cy="1" r="6.500"/><circle cx="8" cy="1" r="6.500"/></g>' : ''}${m & 8 ? '<path d="M-12 8q12-5 24 0-2 13-12 13T-12 8z" fill="#6b4a34"/>' : '<path d="M-5 11q5 4 10 0" stroke="#1d1206" stroke-width="2" fill="none"/>'}${m & 16 ? '<path d="M-19 18q19 9 38 0v8q-19 9-38 0z" fill="#e0b04a"/><path d="M8 24h10v12H8z" fill="#e0b04a"/>' : ''}</svg>`;
    const cards = list.map((m, i) => a.btn({ x: 4 + (i % 4) * 89, y: 2 + Math.floor(i / 4) * 86, w: 85, h: 82, cls: 'face12', html: face(m, i), label: `第 ${i + 1} 位` }, () => guess(i)));
    a.grid(cards, 4, (i) => guess(i));
    const asks = ASK.map((t, b) => a.btn({ x: 4 + (b % 3) * 119, y: 264 + Math.floor(b / 3) * 68, w: 114, h: 62, cls: 'ask12', key: String(b + 1), show: false }, () => ask(b)));
    const fits = (i) => s.asked.every((b) => !!(list[i] & (1 << b)) === !!(list[who] & (1 << b)));
    s.fits = fits;
    function draw() {
      cards.forEach((c, i) => c.classList.toggle('out', s.out.has(i) || (!hide && !fits(i))));
      asks.forEach((b, i) => { const done = s.asked.includes(i); const yes = !!(list[who] & (1 << i)); b.className = 'ask12' + (done ? (yes ? ' yes' : ' no') : ''); b.innerHTML = `<b>${ASK[i]}</b><small>${done ? (yes ? '有' : '沒有') : '問這個'}</small>`; });
      a.note(`問了 ${s.asked.length} 題　猜錯 ${s.wrong} 次　知道是誰就點他`);
    }
    function ask(b) { if (!s.open || s.asked.includes(b)) return; s.asked.push(b); a.snd('ask'); draw(); }
    function guess(i) {
      if (!s.open || s.out.has(i)) return;
      if (i === who) { s.open = false; cards[i].classList.add('yes'); a.hit(); return a.after(0.6, () => a.end(a.grade(s.wrong * 2 + Math.max(0, s.asked.length - 4), [1.2, 2, 6]))); }
      s.wrong += 1;
      s.out.add(i);
      a.miss();
      draw();
      a.note(fits(i) ? '也符合，但不是這位，再問一題' : '這位和線索不符');
      if (s.wrong > 3) a.end('fail');
    }
    a.onTime(() => 'fail');
    draw();
  },
  sounds: { ask: (S, o) => S.tone(o, 480, 0, 0.09, 0.22, 'triangle', 640) }
});
