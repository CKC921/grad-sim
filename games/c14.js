/* C14 二手書比價：四個賣家寫法都不同，算出最便宜的 */
GS_MINI.add('C14', {
  time: 32,
  icon: '<path d="M22 14h40v62H22z" fill="var(--favor)"/><path d="M62 14h8v62h-8z" fill="var(--silk)"/><path d="M74 40l22-10 14 14-22 26-22-14z" fill="var(--progress)"/><circle cx="98" cy="42" r="4"/><path d="M30 28h24M30 38h16" stroke="#1d1206" stroke-width="4"/>',
  // 每題四種寫法，最便宜的至少比第二名便宜 6%
  make(rng, level) {
    const int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
    const ways = [
      (v) => ({ text: `${v} 元`, note: '一口價', value: v }),
      (v) => { const off = int(4, 8); const full = Math.round(v / off) * 10; return { text: `${full} 元打 ${off} 折`, note: '近全新', value: (full * off) / 10 }; },
      (v) => { const ship = [40, 60, 80][int(0, 2)]; return { text: `${v - ship} 元`, note: `＋運費 ${ship}`, value: v }; },
      (v) => ({ text: `2 本 ${v * 2} 元`, note: '可拆賣，算一本', value: v })
    ];
    const rounds = [];
    while (rounds.length < 5) {
      const base = int(18, 40) * 10;
      const list = GS_MINI.shuffle(ways, rng).map((f, i) => f(Math.round((base * (1 + i * (level ? 0.13 : 0.2) + rng() * 0.05)) / 10) * 10));
      const sorted = list.map((x) => x.value).sort((x, y) => x - y);
      if (sorted[0] * 1.06 > sorted[1]) continue;
      rounds.push(GS_MINI.shuffle(list, rng));
    }
    return { rounds };
  },
  start(a) {
    const books = ['統計學', '研究方法', '微積分', '學術英文', '普通物理', '社會學', '經濟學', '論文寫作'];
    const names = a.shuffle(books);
    const s = Object.assign(a.s, { n: 0, wrong: 0, open: true, want: 0 });
    const title = a.el('<div class="title14"></div>');
    const cards = [0, 1, 2, 3].map((i) => a.btn({ x: 10, y: 66 + i * 82, w: 340, h: 74, cls: 'row14', key: String(i + 1), show: false }, () => pick(i)));
    const cheap = (r) => r.map((x) => x.value).indexOf(Math.min(...r.map((x) => x.value)));
    function draw() {
      const r = a.data.rounds[s.n];
      s.want = cheap(r);
      s.open = true;
      title.innerHTML = `《${names[s.n]}》哪一本最便宜？`;
      cards.forEach((c, i) => { c.className = 'row14'; c.innerHTML = `<kbd>${i + 1}</kbd><b>${r[i].text}</b><small>${r[i].note}</small>`; });
      a.note(`第 ${s.n + 1} 本，共 5 本`);
    }
    function pick(i) {
      if (!s.open) return;
      const r = a.data.rounds[s.n];
      s.open = false;
      cards[s.want].classList.add('yes');
      if (i === s.want) a.hit(); else { s.wrong += 1; cards[i].classList.add('no'); a.miss(); a.note(`算起來是 ${r[i].value} 元，貴了 ${Math.round(r[i].value - r[s.want].value)}`); }
      s.n += 1;
      a.after(i === s.want ? 0.35 : 1, () => (s.n === 5 ? a.end(a.grade(s.wrong, [0, 1, 2])) : draw()));
    }
    a.onTime(() => a.grade(s.wrong + 5 - s.n, [0, 1, 2]));
    draw();
  }
});
