/* M5 話術賓果：主管的話逐句出現，賓果卡上有的才點 */
GS_MINI.add('M5', {
  time: 20,
  icon: [0, 1, 2].map((y) => [0, 1, 2].map((x) => `<rect x="${24 + x * 25}" y="${8 + y * 25}" width="22" height="22" rx="3" fill="${x === y ? 'var(--copper)' : 'var(--silk)'}"/>`).join('')).join(''),
  sounds: { mark: (S, o, up) => { S.tone(o, 523 * up, 0, 0.06, 0.2, 'triangle'); S.hiss(o, 1800, 0.02, 0.06, 0.25, 1000, 1); }, bingo: (S, o) => [784, 988, 1175].forEach((f, i) => S.tone(o, f, i * 0.07, 0.14, 0.18, 'triangle')) },
  start(a) {
    const words = ['對齊', '賦能', '亮點', '滾動調整', '格局', '數位轉型', '無縫接軌', '換位思考', '發散', '收斂', '落地', '痛點', '綜效', '盤點'];
    // 每個詞一句話，詞不會出現在別句裡
    const lines = {
      對齊: '我們先對齊一下', 賦能: '重點是賦能團隊', 亮點: '這頁少了一個亮點', 滾動調整: '時程就滾動調整', 格局: '格局可以再大一點', 數位轉型: '這就是數位轉型', 無縫接軌: '兩邊要無縫接軌',
      換位思考: '你要換位思考一下', 發散: '大家先發散一下', 收斂: '時間到，開始收斂', 落地: '想法要能落地', 痛點: '客戶的痛點呢', 綜效: '兩組合作有綜效', 盤點: '先盤點一下資源'
    };
    const deck = a.shuffle(words);
    const cards = deck.slice(0, 9);
    const off = deck.slice(9, a.level ? 13 : 12); // 卡片上沒有的
    const say = a.shuffle(cards.slice(0, 7).concat(off));
    const pace = 18.6 / say.length;
    const s = Object.assign(a.s, { i: -1, got: 0, wrong: 0, want: 7, cards, say, marked: [] });
    const bubble = a.el('<p class="boss"><b></b></p>');
    const cells = cards.map((w, i) => a.btn({ x: 12 + (i % 3) * 114, y: 118 + Math.floor(i / 3) * 92, w: 108, h: 86, cls: 'bingo', html: `<b>${w}</b>`, key: String(i + 1) }, () => {
      if (s.marked.includes(i)) return;
      if (s.i < 0 || say[s.i] !== w || s.done) { s.wrong += 1; a.miss(); a.note('他沒有講這個'); return; }
      s.done = true;
      s.marked.push(i);
      s.got += 1;
      cells[i].classList.add('on');
      a.snd('mark', s.got);
      a.note(`點中 ${s.got} 個，點錯 ${s.wrong} 次`);
      if (s.got === s.want) { a.snd('bingo'); a.end(result()); }
    }));
    const next = () => {
      s.i += 1;
      if (s.i >= say.length) return a.end(result());
      s.done = false;
      bubble.querySelector('b').textContent = `「${lines[say[s.i]]}」`;
      a.after(pace, next);
    };
    const result = () => a.grade(s.want - s.got + s.wrong, [0, 2, 4]);
    a.onTime(result);
    a.note('聽到卡片上有的詞才點');
    a.after(0.4, next);
  }
});
