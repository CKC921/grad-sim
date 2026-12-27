/* H9 組字：把部件配成正確的字，例如木＋木＝林 */
(function () {
  // 部件用平常看得懂的寫法，例如「人」代表人字旁
  const WORDS = ['木木林', '日月明', '女子好', '田力男', '山石岩', '禾火秋', '日音暗', '門口問', '木目相', '米青精', '言午許', '人木休', '小大尖', '不正歪', '口鳥鳴', '人言信', '宀女安', '豕宀家', '水工江', '田心思', '自心息', '白水泉', '日生星', '木每梅', '門耳聞', '王里理', '言十計', '車侖輪'];
  // 不在題目裡、但組起來也是字的，不能同時出現，免得玩家組對了卻被算錯
  const ALSO = ['口木', '日木', '田木', '口力', '人山', '女口', '木子', '人子', '女木', '日十', '木十', '口十', '山水', '水目', '木白', '人白', '言口', '言人', '門日', '門木', '門人', '門山', '日立', '木寸', '木人', '人十', '人寸', '木工', '水木', '水每', '人每', '木言', '口門', '口目', '口王', '女王', '日王', '日門', '日青', '水青', '言青', '人青', '目青', '木對', '木公', '月月', '口未', '山鳥', '米言', '木里', '人里', '土里', '目心', '每心', '生心', '白心', '水月', '月日', '人二', '木羊', '女每', '女生', '水十', '木山', '山山', '日日', '口口', '火火', '水水', '木火', '人火', '火山', '禾口', '禾日', '禾木', '禾人', '禾女', '禾子', '禾每', '禾生', '禾斤', '禾心', '小心', '小口', '小日', '小土', '大口', '大心', '人大', '大木', '大日', '不口', '不日', '不木', '女不', '木不', '人不', '人正', '山正', '人牛', '口言', '口人', '人人', '人口', '水人', '石水', '石木', '石山', '石人', '木石', '女石', '言工', '力工', '力口', '言心', '言田', '人田', '水田', '水耳', '人耳', '口耳', '女耳', '耳口', '力子', '人目', '王木', '木王', '水王', '王女', '王日', '自水', '自木', '十口', '口大', '木宀', '子宀', '人宀', '豕水', '生宀', '王宀', '石宀', '火宀', '心宀', '口宀', '田宀', '田田', '白日', '白人', '里心', '里口', '里水', '心青', '心水', '口自', '門心', '門王', '門耳', '門音', '耳心', '心音', '王白', '侖人', '侖水', '侖言', '侖木', '午木', '午心', '言每', '米白', '小月', '大力', '月豕', '日十', '正心', '正言', '正宀', '不口', '不女', '音言', '音口', '里日', '工石', '工水', '十宀', '寸宀'];
  const key = (x, y) => [x, y].sort().join('');
  const table = new Map(WORDS.map((w) => [key(w[0], w[1]), w[2]]));
  const also = new Set(ALSO.map((w) => key(w[0], w[1])));

  // 挑幾個字，直到所有部件之間只有題目那幾種配法
  function make(rng, level) {
    const n = level ? 5 : 4;
    for (;;) {
      const pick = globalThis.GS_MINI.shuffle(WORDS, rng).slice(0, n);
      const parts = pick.flatMap((w) => [w[0], w[1]]);
      let ok = true;
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const own = i % 2 === 0 && j === i + 1;
        if (!own && (table.has(key(parts[i], parts[j])) || also.has(key(parts[i], parts[j])))) ok = false;
      }
      if (ok) return { parts: globalThis.GS_MINI.shuffle(parts, rng), words: pick.map((w) => w[2]) };
    }
  }

  GS_MINI.add('H9', {
    time: 20, make, table, key,
    icon: '<rect x="8" y="22" width="40" height="46" rx="5" fill="var(--silk)"/><rect x="72" y="22" width="40" height="46" rx="5" fill="var(--silk)"/><path d="M28 30v30M18 40h20M28 42l-9 12M28 42l9 12M92 30v30M82 40h20M92 42l-9 12M92 42l9 12" stroke="var(--mask)" stroke-width="4"/><path d="M60 38v14M53 45h14" stroke="var(--copper)" stroke-width="5"/>',
    sounds: { tile: (S, o) => S.tone(o, 480, 0, 0.05, 0.22, 'triangle', 380), word: (S, o, up) => [523, 784].forEach((f, i) => S.tone(o, f * up, i * 0.07, 0.14, 0.18, 'triangle')) },
    start(a) {
      const { parts, words } = a.data;
      const n = parts.length;
      const cols = n > 8 ? 5 : 4;
      const w = 344 / cols;
      const s = Object.assign(a.s, { parts, pick: -1, done: [], made: [], wrong: 0, at: 0, cols });
      const made = a.el('<p class="made"></p>');
      const tiles = parts.map((p, i) => a.btn({ x: 8 + (i % cols) * w + 3, y: 130 + Math.floor(i / cols) * 128, w: w - 6, h: 116, cls: 'glyphs', html: `<b>${p}</b>`, label: p }, () => { s.at = i; tap(i); }));
      const draw = () => {
        tiles.forEach((b, i) => { b.classList.toggle('on', i === s.pick); b.classList.toggle('gone', s.done.includes(i)); b.classList.toggle('at', i === s.at); });
        made.innerHTML = words.map((_, i) => `<b>${s.made[i] || '？'}</b>`).join('');
      };
      function tap(i) {
        if (s.done.includes(i)) return;
        a.snd('tile');
        if (s.pick === i) s.pick = -1;
        else if (s.pick < 0) s.pick = i;
        else {
          const word = table.get(key(parts[s.pick], parts[i]));
          if (word) { s.done.push(i, s.pick); s.made.push(word); a.snd('word', s.made.length * 2); a.note(`${parts[s.pick]}＋${parts[i]}＝${word}`); } else { s.wrong += 1; a.miss(); a.note(`${parts[s.pick]}＋${parts[i]}，字典裡沒有`); }
          s.pick = -1;
        }
        draw();
        if (s.done.length === n) a.end(a.grade(s.wrong, [1, 3, 99]));
      }
      const move = (d) => () => { s.at = (s.at + d + n) % n; draw(); };
      a.key('ArrowLeft', move(-1)); a.key('ArrowRight', move(1)); a.key('ArrowUp', move(-cols)); a.key('ArrowDown', move(cols));
      a.key(' ', () => tap(s.at));
      a.onTime(() => (s.made.length >= words.length / 2 ? 'ok' : 'fail'));
      a.note('點兩個部件，組成一個字');
      draw();
    }
  });
})();
