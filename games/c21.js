/* C21 誰說的：判斷這句話是教授說的，還是詐騙說的 */
GS_MINI.add('C21', {
  time: 38,
  icon: '<path d="M8 12h62v34H34L22 58V46H8z" fill="var(--silk)"/><path d="M20 24h38M20 34h24" stroke="#1d1206" stroke-width="4"/><path d="M88 34q0-12 12-12t12 12q0 7-8 10-4 2-4 8m0 10v3" fill="none" stroke="var(--progress)" stroke-width="6"/>',
  start(a) {
    const PROF = ['這個很簡單，你今天弄一下就好。', '不急，明天早上給我就可以。', '你先做，做完我們再討論要不要做。', '我等一下寄給你。（三週前）', '這個機會很難得，我第一個想到你。', '再補兩個實驗，應該就差不多了。', '你有空嗎？只要五分鐘。', '這張圖可以再漂亮一點嗎？', '上次那個版本好像比較好。', '你最近都在忙什麼？', '這週大家簡單報告一下就好。', '題目可以改小一點，也可以改大一點。', '我沒有要給你壓力，只是問問進度。', '計畫下週截止，我們今天開始寫。'];
    const SCAM = ['您的包裹地址不完整，請點連結補填。', '我換號碼了，先借我五千，明天還你。', '保證獲利，老師帶你一起飛。', '帳戶異常，請到提款機前操作。', '恭喜中獎，請先付手續費。', '今晚十二點前沒回覆，帳號就會停用。', '在家打字，一天輕鬆賺八千。', '你被設成分期付款了，我幫你取消。', '不要告訴別人，這是內部消息。', '把驗證碼念給我，我幫你處理。', '先買三張點數卡，拍序號給我。', '投稿保證刊登，匯款後三天上線。', '您的貸款已核准，只差一筆保證金。', '加這個群組，每天報明牌。'];
    const total = 9;
    const n = a.int(4, 5);
    const list = a.shuffle(a.shuffle(PROF).slice(0, n).map((t) => [t, 0]).concat(a.shuffle(SCAM).slice(0, total - n).map((t) => [t, 1])));
    const s = Object.assign(a.s, { list, n: 0, wrong: 0, open: true });
    const card = a.el('<div class="quote21"></div>');
    const btns = ['教授', '詐騙'].map((t, i) => a.btn({ x: 10 + i * 174, y: 270, w: 166, h: 116, cls: 'who21 ' + (i ? 'scam21' : 'real21'), html: `<b>${t}</b>`, key: i ? 'ArrowRight' : 'ArrowLeft', show: i ? '→' : '←' }, () => pick(i)));
    const draw = () => { s.open = true; card.className = 'quote21'; card.innerHTML = `<b>「${list[s.n][0]}」</b>`; a.note(`${s.n + 1}／${total}　這句是誰說的？`); };
    function pick(i) {
      if (!s.open) return;
      s.open = false;
      const ok = list[s.n][1] === i;
      if (ok) a.hit(); else { s.wrong += 1; a.miss(); a.note(list[s.n][1] ? '這是詐騙，先不要回' : '這真的是教授說的'); }
      card.classList.add(ok ? 'yes' : 'no');
      btns[i].classList.add('at');
      s.n += 1;
      a.after(ok ? 0.35 : 1, () => { btns[i].classList.remove('at'); if (s.n === total) a.end(a.grade(s.wrong, [0, 1, 3])); else draw(); });
    }
    a.onTime(() => a.grade(s.wrong + total - s.n, [0, 1, 3]));
    draw();
  }
});
