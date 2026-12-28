/* C27 過馬路買宵夜：看準車流的空檔，一步一步走過去再走回來 */
GS_MINI.add('C27', {
  time: 26,
  icon: '<path d="M0 22h120v46H0z" fill="#4a5654"/><path d="M6 45h16m12 0h16m12 0h16m12 0h16" stroke="var(--silk)" stroke-width="4"/><rect x="66" y="28" width="38" height="14" rx="5" fill="var(--favor)"/><circle cx="30" cy="56" r="7" fill="#f2c79e"/><path d="M22 74q0-12 8-12t8 12z" fill="var(--sanity)"/>',
  sounds: { step: (S, o) => S.tone(o, 330, 0, 0.05, 0.16, 'triangle'), honk: (S, o) => { S.tone(o, 392, 0, 0.12, 0.2, 'square'); S.tone(o, 392, 0.15, 0.16, 0.2, 'square'); } },
  start(a) {
    const rowY = [286, 230, 174, 118, 62]; // 0 是宿舍這邊，4 是宵夜攤
    const lanes = [1, 2, 3].map((r, i) => {
      const dir = i % 2 ? -1 : 1;
      const v = 84 + a.int(0, 30) + a.level * 22;
      const gap = Math.round(v * (1.85 - a.level * 0.25)) + 66; // 兩台車之間大約有兩秒的空檔
      const list = [];
      for (let x = 0; x < 360 + gap; x += gap + a.int(0, 70)) list.push(x);
      return { r, dir, v, list, span: list[list.length - 1] + gap, color: ['#c8553d', '#d9a93c', '#5a8fc0'][i] };
    });
    const s = Object.assign(a.s, { row: 0, back: false, hits: 0, stun: 0, lanes });
    const layer = a.svg(`<rect width="360" height="320" fill="#1c2f38"/><rect y="90" width="360" height="168" fill="#3c4745"/><path d="M0 146h360M0 202h360" stroke="#c9cfc0" stroke-width="3" stroke-dasharray="22 16"/><rect y="258" width="360" height="62" fill="#5f6d69"/><rect y="34" width="360" height="56" fill="#5f6d69"/><rect x="120" y="4" width="120" height="44" fill="#c8553d"/><path d="M112 4h136v12H112z" fill="#ffd97a"/><text x="180" y="38" text-anchor="middle" font-size="19" font-weight="700" fill="#fff">鹹酥雞</text><g class="cars27"></g><g class="me27"><circle cy="-13" r="12" fill="#f2c79e"/><path d="M-12-14q0-14 12-14t12 14q-12-8-24 0z" fill="#33272a"/><path d="M-15 18q0-20 15-20t15 20z" fill="#3f8ea0"/><g class="bag27"><path d="M12 0h14v16H12z" fill="#fff"/></g></g>`);
    const [cars, me, bag] = ['.cars27', '.me27', '.bag27'].map((q) => layer.querySelector(q));
    const say = () => a.note(s.back ? `買到了，走回來　被按喇叭 ${s.hits} 次` : `走到對面買宵夜　被按喇叭 ${s.hits} 次`);
    const at = (l, x) => { const p = (((x + l.v * a.time()) % l.span) + l.span) % l.span - 66; return l.dir > 0 ? p : 360 - p - 60; };
    s.at = at;
    function step(d) {
      if (s.stun > 0) return;
      const to = Math.max(0, Math.min(4, s.row + d));
      if (to === s.row) return;
      s.row = to;
      a.snd('step');
      if (!s.back && to === 4) { s.back = true; a.hit(); say(); }
      else if (s.back && to === 0) a.end(a.grade(s.hits, [0, 1, 3]));
    }
    a.btn({ x: 8, y: 326, w: 168, h: 66, cls: 'big on', html: '<b>↑</b>', key: 'ArrowUp', show: false }, () => step(1));
    a.btn({ x: 184, y: 326, w: 168, h: 66, cls: 'big on', html: '<b>↓</b>', key: 'ArrowDown', show: false }, () => step(-1));
    a.tick((dt) => {
      s.stun = Math.max(0, s.stun - dt);
      cars.innerHTML = lanes.map((l) => l.list.map((x) => { const p = at(l, x); return p < -62 || p > 360 ? '' : `<g transform="translate(${p.toFixed(1)} ${rowY[l.r] - 16})"><rect width="60" height="32" rx="9" fill="${l.color}"/><rect x="14" y="5" width="32" height="22" rx="5" fill="#cfe3dc"/></g>`; }).join('')).join('');
      const l = lanes.find((y) => y.r === s.row);
      if (l && l.list.some((x) => { const p = at(l, x); return p < 192 && p + 60 > 168; })) {
        s.hits += 1; s.stun = 0.5; s.row = s.back ? 4 : 0;
        a.snd('honk'); a.miss(); a.note('叭——！退回路邊');
        a.after(0.7, say);
      }
      bag.style.display = s.back ? '' : 'none';
      me.setAttribute('transform', `translate(180 ${rowY[s.row]})${s.stun ? ' rotate(8)' : ''}`);
    });
    a.onTime(() => (s.back ? 'ok' : 'fail'));
    say();
  }
});
