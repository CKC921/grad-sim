/* H11 成語接龍：選出可以接下去的成語。上一句的最後一個字，要和下一句的第一個字一樣 */
GS_MINI.add('H11', {
  time: 32,
  icon: '<path d="M6 24h44v34H6zM70 32h44v34H70z" fill="var(--silk)"/><path d="M50 41h20" stroke="var(--copper)" stroke-width="7"/><path d="M36 32v18M28 41h16M84 40v18M76 49h16" stroke="#c8553d" stroke-width="5"/>',
  LIST: ['一鳴驚人', '人山人海', '海闊天空', '空前絕後', '後來居上', '上行下效', '人定勝天', '天長地久', '久別重逢', '逢凶化吉', '吉人天相', '相提並論', '論功行賞', '賞心悅目', '目不轉睛', '目中無人', '心直口快', '快馬加鞭', '鞭長莫及', '火上加油', '油腔滑調', '調虎離山', '山明水秀', '秀外慧中', '中流砥柱', '無中生有', '有口無心', '心花怒放', '放虎歸山', '盡善盡美', '美中不足', '足智多謀', '名副其實', '實事求是', '是非分明', '明察秋毫', '毫無疑問', '問心無愧', '大同小異', '異口同聲', '聲東擊西', '不可思議', '日新月異', '全力以赴', '自由自在', '半途而廢', '廢寢忘食', '東張西望', '一心一意', '意氣風發', '發揚光大', '大器晚成', '成人之美', '力爭上游', '游刃有餘', '眼明手快', '百發百中', '一目了然', '四通八達', '五花八門', '井井有條', '津津有味', '得心應手', '手忙腳亂', '滔滔不絕', '絕無僅有', '七上八下', '下筆成章', '分秒必爭', '爭先恐後'],
  start(a) {
    const LIST = GS_MINI.games.H11.LIST;
    const total = a.level ? 9 : 8;
    const s = Object.assign(a.s, { n: 0, wrong: 0, want: 0, open: false, opts: [], now: '', seen: [] });
    const after = (x) => LIST.filter((y) => y[0] === x[3] && y !== x && !s.seen.includes(y));
    const strip = a.el('<div class="idiom11"></div>');
    const btns = [0, 1, 2].map((i) => a.btn({ x: 14, y: 190 + i * 69, w: 332, h: 63, cls: 'say11', key: String(i + 1), show: false }, () => pick(i)));
    function next() {
      let from = s.now && after(s.now).length ? s.now : a.pick(LIST.filter((x) => !s.seen.includes(x) && after(x).length));
      if (!s.seen.includes(from)) s.seen.push(from);
      s.now = from;
      const right = a.pick(after(from));
      const others = a.shuffle(LIST.filter((x) => x[0] !== from[3] && !s.seen.includes(x)));
      const trap = others.filter((x) => x.includes(from[3])).slice(0, a.level); // 有那個字，但不在第一個
      s.opts = a.shuffle([right].concat(trap, others.filter((x) => !trap.includes(x)).slice(0, 2 - trap.length)));
      s.want = s.opts.indexOf(right);
      strip.innerHTML = `<b>${from.slice(0, 3)}<i>${from[3]}</i></b><span>↓</span><b><i>${from[3]}</i>＿＿＿</b>`;
      btns.forEach((b, i) => { b.className = 'say11'; b.innerHTML = `<kbd>${i + 1}</kbd><b>${s.opts[i]}</b>`; });
      s.open = true;
      a.note(`接了 ${s.n} 句，共 ${total} 句　接錯 ${s.wrong} 次`);
    }
    function pick(i) {
      if (!s.open) return;
      s.open = false;
      btns[s.want].classList.add('yes');
      if (i === s.want) a.hit(); else { s.wrong += 1; btns[i].classList.add('no'); a.miss(); }
      s.now = s.opts[s.want];
      s.n += 1;
      a.after(i === s.want ? 0.35 : 1, () => (s.n === total ? a.end(a.grade(s.wrong, [0, 1, 3])) : next()));
    }
    a.onTime(() => a.grade(s.wrong + total - s.n, [0, 1, 3]));
    next();
  }
});
