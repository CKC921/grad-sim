/* H8 讀空氣：受訪者的表情一變，快速選出適合的回應 */
GS_MINI.add('H8', {
  time: 20,
  icon: '<circle cx="42" cy="46" r="28" fill="#f2c79e"/><circle cx="33" cy="42" r="3.500"/><circle cx="51" cy="42" r="3.500"/><path d="M32 60q10-8 20 0" stroke="#2a2320" stroke-width="4" fill="none"/><path d="M78 16h34v26H92l-10 10V42h-4z" fill="var(--silk)"/>',
  sounds: { mood: (S, o) => { S.tone(o, 587, 0, 0.07, 0.16, 'sine'); S.tone(o, 494, 0.07, 0.1, 0.16, 'sine'); } },
  start(a) {
    // 表情、適合的回應、不適合的兩個
    const moods = [
      ['累了', 'M150 120q12 8 24 0M186 120q12 8 24 0', 'M162 168h36', '要不要先休息一下？', ['我們再加問十題。', '這題請講仔細一點。']],
      ['開心', 'M150 124q12-14 24 0M186 124q12-14 24 0', 'M152 158q28 30 56 0', '聽起來很有趣，後來呢？', ['這和主題無關。', '時間到，下一題。']],
      ['困惑', 'M150 116h22M188 108l22 6', 'M160 170q10-8 20 0t20 0', '我換個方式問。', ['這題很簡單吧？', '請照題目回答。']],
      ['難過', 'M152 122q10 6 22-4M186 118q12 10 22 4', 'M156 174q24-20 48 0', '慢慢來，不想說也沒關係。', ['可以再講詳細一點嗎？', '先看下一題好了。']],
      ['不耐煩', 'M148 112l26 6M212 112l-26 6', 'M158 168l44-6', '剩最後兩題，謝謝您的時間。', ['我從頭再確認一次。', '您趕時間嗎？我不趕。']],
      ['緊張', 'M160 116v8M200 116v8', 'M158 166q7-8 14 0t14 0 14 0', '沒有標準答案，照您想的說就好。', ['請看鏡頭，正在錄。', '這題答錯會很麻煩。']]
    ];
    const s = Object.assign(a.s, { n: 0, right: 0, slow: 0, order: a.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 5), total: 5 });
    const layer = a.svg('<circle cx="180" cy="130" r="82" fill="#f2c79e"/><path d="M98 112q10-74 82-74t82 74q-36-34-82-34t-82 34z" fill="#8d8d88"/><path class="eyes" stroke="#2a2320" stroke-width="6" stroke-linecap="round" fill="none"/><path class="lips" stroke="#2a2320" stroke-width="6" stroke-linecap="round" fill="none"/>');
    const [eyes, lips] = ['.eyes', '.lips'].map((q) => layer.querySelector(q));
    const name = a.el('<p class="mood"></p>');
    const keys = [0, 1, 2].map((i) => a.btn({ x: 10, y: 226 + i * 58, w: 340, h: 52, cls: 'say', html: '<b></b>', key: String(i + 1) }, () => answer(i)));
    const calmFace = () => { eyes.setAttribute('d', 'M156 118v4M204 118v4'); lips.setAttribute('d', 'M160 164q20 8 40 0'); name.textContent = ''; keys.forEach((k) => { k.disabled = true; k.querySelector('b').textContent = '⋯⋯'; }); s.open = false; };
    function next() {
      calmFace();
      a.note(`第 ${s.n + 1} 位：等表情變化`);
      a.after(0.5 + a.rng() * 0.5, () => {
        const m = moods[s.order[s.n]];
        s.say = a.shuffle([m[3]].concat(m[4]));
        s.good = s.say.indexOf(m[3]);
        eyes.setAttribute('d', m[1]);
        lips.setAttribute('d', m[2]);
        name.textContent = m[0];
        keys.forEach((k, i) => { k.disabled = false; k.querySelector('b').textContent = s.say[i]; });
        a.snd('mood');
        a.note('怎麼回比較好？');
        s.open = true;
        s.from = a.time();
      });
    }
    function answer(i) {
      if (!s.open) return;
      s.open = false;
      if (i === s.good) { s.right += 1; a.hit(); } else a.miss();
      s.n += 1;
      if (s.n === s.total) return a.end(result());
      next();
    }
    const result = () => (s.right === 5 ? 'perfect' : s.right >= 4 ? 'good' : s.right >= 2 ? 'ok' : 'fail');
    a.onTime(result);
    next();
  }
});
