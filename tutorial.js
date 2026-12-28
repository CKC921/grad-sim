/* 新手教學和圖解小百科。文字在 lessons.js，數字從 config.js 帶入。
 *   map      開場的畢業地圖
 *   first    第一個月：照著點一次，點的是真的畫面
 *   pending  第一次遇到才教：主畫面的用標亮；視窗裡的在最上面放一行（lesson）
 *   wiki     「？」裡的小百科
 * 只影響提示，不改規則。看過的記在瀏覽器裡，第二場不再出現。畫面的時間和配置由 ui.js 負責。 */
globalThis.GS_TUTORIAL = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const K = globalThis.GS_CORE;
  const I = globalThis.GS_ICONS;
  const S = globalThis.GS_SCENES;
  const VALUES = Object.assign({
    credits: C.course.credits, midterm: C.course.exams.midterm.at, final: C.course.exams.final.at,
    topic: C.milestones.topic.cap, midway: C.milestones.midterm.cap,
    stressAt: C.stress.warn, stressMax: C.stress.max, sanityAt: C.guide.sanity, lowFrom: C.sanityRate[0].min,
    hand: C.acts.cost, good: C.acts.rate.good, perfect: C.acts.rate.perfect, cardFrom: C.cards.from, comboFrom: C.combos.from, comboMax: C.combos.max,
    wage: C.actions.work.money.toLocaleString('en-US'), self: C.profs.angel.skill.cells, tough: C.profs.demon.skill.month, retry: C.mini.retry.cost, helpAt: C.people.helpAt, fade: C.people.idle
  }, C.time, C.oral);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (all, k) => (o && k in o ? o[k] : k in VALUES ? VALUES[k] : all));
  const T = JSON.parse(fill(JSON.stringify(globalThis.GS_TEXT.guide)));
  const KEY = 'grad-sim-tutorial';
  const W = 1920;
  const H = 1080;
  const $ = (id) => document.getElementById(id);
  const mobile = () => globalThis.GS_VIEW.isMobile();

  /* ---------------- 看過哪些 ---------------- */
  // 舊版只記一個 1：當成看過地圖和第一個月，新的系統還是會教
  let memo = { seen: {}, off: false };
  try {
    const raw = localStorage.getItem(KEY);
    memo = raw === '1' ? { seen: { map: 1, first: 1, semester: 1, exam: 1, event: 1, call: 1, holiday: 1 }, off: false } : Object.assign(memo, JSON.parse(raw || '{}'));
  } catch (e) { /* 存不了就只記到關掉分頁為止 */ }
  if (new URLSearchParams(location.search).get('demo') === '1') memo = { seen: {}, off: true, demo: true };
  function save() {
    if (memo.demo) return;
    try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch (e) { /* 存不了就算了 */ }
  }
  const wants = (id) => !memo.off && !memo.seen[id];
  function mark(id) { memo.seen[id] = 1; save(); }
  function quitAll() { memo.off = true; save(); }
  function reset() { memo = { seen: {}, off: false }; save(); }

  /* ---------------- 示意圖 ---------------- */
  // 三道關卡的地圖，線會從頭跑到尾
  function mapPic() {
    const stops = [C.milestones.topic.cap, C.milestones.midterm.cap, C.oral.progress];
    return `<div class="g-map"><i class="road"><b></b></i>${stops.map((n, i) => `<span style="left:${n * 0.86 + 5}%;--i:${i}"><em>${I.icon(i === 2 ? 'oral' : 'lock')}</em><b>${n}</b><small>${T.map.gates[i]}</small></span>`).join('')}</div>`;
  }
  const ACTIONS = K.FREE;
  const PEOPLE = { senior: ['senior', { senior: 'male', odd: 0 }], mate: ['classmate', { odd: 1 }], family: ['mom', { odd: 0 }] };
  function piece(x) {
    const [id, n] = x.split(':');
    if (id === '+' || id === '=') return `<u>${id === '+' ? '＋' : '＝'}</u>`;
    if (id === '>') return '<u class="go">➜</u>';
    if (id === 'battery') return `<span class="c-sanity big">${I.battery(+n, +n < 40)}</span>`;
    if (id === 'pot') return `<span class="c-stress big">${I.pot(+n, +n > 60)}</span>`;
    if (id === 'angel' || id === 'demon') return `<span class="who">${S.professorPic(id)}</span>`;
    if (PEOPLE[id]) return `<span class="who">${S.caller(...PEOPLE[id])}</span>`;
    if (id === 'slot') return '<span class="cell"></span>';
    if (id === 'hand' || id === 'tap') return `<span class="cell ${id === 'tap' ? 'tap' : 'hot'}">${I.icon('hand')}</span>`;
    if (id === 'card') return `<span class="cell card">${I.icon('luck')}</span>`;
    if (id === 'bolt') return '<span class="sign">⚡</span>';
    if (id === 'up' || id === 'down') return `<span class="sign ${id === 'up' ? 'more' : 'less'}">${id === 'up' ? '▲' : '▼'}</span>`;
    if (id === 'cal') return `<span class="cell cal">${n}<small>月</small></span>`;
    if (id[0] === 'x' && +id.slice(1)) return `<span class="sign more">×${id.slice(1)}</span>`;
    if (ACTIONS.includes(id)) return `<span class="cell">${I.icon(id)}</span>`;
    return `<span class="c-${id} mark">${I.icon(id)}</span>`;
  }
  const pic = (spec) => (spec === 'map' ? mapPic() : spec === 'demo' ? '<div class="g-demo"></div>' : `<div class="g-pic" aria-hidden="true">${spec.split(' ').map(piece).join('')}</div>`);

  /* ---------------- 視窗 ---------------- */
  let watch = 0; // 照著點的時候，隨時量位置
  let keys = null;
  function open(html, cls, free) {
    if (!free) document.querySelectorAll('.screen').forEach((s) => { s.inert = true; });
    $('guide').className = cls;
    $('guide').hidden = false;
    $('guide').innerHTML = html;
  }
  function close() {
    clearInterval(watch);
    if (keys) document.removeEventListener('keydown', keys, true);
    keys = null;
    document.querySelectorAll('.screen').forEach((s) => { s.inert = false; });
    $('guide').hidden = true;
    $('guide').className = '';
    $('guide').innerHTML = '';
  }

  // 開場的畢業地圖
  function map(onDone) {
    const M = T.map;
    open(`<div class="guide-card"><h2>${M.title}</h2>${mapPic()}
      <p class="g-need"><span class="c-favor">${I.icon('favor')}</span>${M.need[0]}<span class="c-credits">${I.icon('credits')}</span>${M.need[1]}</p>
      <p class="g-time">${M.time}</p><p class="story">${I.icon('hand')}${M.how}</p>
      <div class="foot"><button class="btn" id="guide-skip">${T.veteran}</button><button class="btn primary" id="guide-next">${T.start}</button></div></div>`, 'cards');
    $('guide-next').onclick = () => { mark('map'); close(); onDone(); };
    $('guide-skip').onclick = () => { quitAll(); close(); onDone(); };
    $('guide-next').focus({ preventScroll: true });
  }

  /* 標亮一塊。x：{ target 選擇器, title, text, pic, done 有給就要玩家真的去點，回傳 true 才往下走 }
   * 說明放在標亮區塊的旁邊，不蓋住它 */
  function spot(x, o) {
    if (mobile()) globalThis.GS_VIEW.reveal(x.target);
    const act = !!x.done;
    open(`${act ? '<i class="veil"></i>'.repeat(4) : ''}<button class="spot${act ? ' live' : ''}" tabindex="-1" aria-hidden="true"></button>
      <div class="tip" role="dialog" aria-label="${x.title}">${x.pic ? pic(x.pic) : ''}<h2>${x.title}</h2><p>${x.text}</p>
      <div class="foot"><button class="btn" id="guide-skip">${T.skip}</button>${act ? '' : `<button class="btn primary" id="guide-next">${o.last ? T.ok : T.next}</button>`}</div></div>`, act ? 'tour live' : 'tour', act);
    const hole = $('guide').querySelector('.spot');
    const tip = $('guide').querySelector('.tip');
    const veils = $('guide').querySelectorAll('.veil');
    const place = () => {
      const el = document.querySelector(x.target);
      if (!el) return;
      const small = mobile();
      const stage = $('stage').getBoundingClientRect();
      const scale = small ? 1 : stage.width / W;
      const r = el.getBoundingClientRect();
      const pad = act ? 4 : 8;
      const b = { x: (r.left - stage.left) / scale - pad, y: (r.top - stage.top) / scale - pad, w: r.width / scale + pad * 2, h: r.height / scale + pad * 2 };
      Object.assign(hole.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
      if (act) { // 四塊遮罩圍出一個可以點的洞
        const far = 4000;
        [[-far, -far, far * 3, far + b.y], [-far, b.y + b.h, far * 3, far], [-far, b.y, far + b.x, b.h], [b.x + b.w, b.y, far, b.h]].forEach(([left, top, width, height], i) => {
          Object.assign(veils[i].style, { left: left + 'px', top: top + 'px', width: Math.max(0, width) + 'px', height: Math.max(0, height) + 'px' });
        });
      }
      if (small) { // 手機版固定在上面或下面，選離標亮區塊遠的那一邊
        tip.classList.toggle('top', b.y + b.h / 2 > innerHeight / 2);
        return;
      }
      const gap = 24;
      const w = tip.offsetWidth;
      const h = tip.offsetHeight;
      let left = b.x + b.w + gap;
      let top = b.y;
      if (left + w > W - 24) left = b.x - gap - w;
      if (left < 24) { // 左右放不下：先試上面，再試下面
        left = b.x + (b.w - w) / 2;
        top = b.y - gap - h;
        if (top < 24) top = b.y + b.h + gap;
      }
      tip.style.left = Math.max(24, Math.min(left, W - 24 - w)) + 'px';
      tip.style.top = Math.max(24, Math.min(top, H - 24 - h)) + 'px';
    };
    place();
    $('guide-skip').onclick = o.onSkip;
    if (!act) {
      $('guide-next').onclick = o.onNext;
      hole.onclick = o.onNext;
      $('guide-next').focus({ preventScroll: true });
      return;
    }
    // 照著點：只有標亮的地方能操作，鍵盤也一樣
    const inside = () => { const el = document.querySelector(x.target); const now = document.activeElement; return now && ((el && el.contains(now)) || $('guide').contains(now)); };
    keys = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && inside()) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Tab') (document.activeElement === $('guide-skip') ? document.querySelector(x.target) : $('guide-skip')).focus({ preventScroll: true });
    };
    document.addEventListener('keydown', keys, true);
    const target = document.querySelector(x.target);
    if (target) target.focus({ preventScroll: true });
    watch = setInterval(() => {
      if (x.done()) { close(); o.onNext(); return; }
      place();
    }, 90);
  }

  // 依序播放。看完或跳過都呼叫 onDone；按「跳過教學」就全部關掉
  function run(list, onDone) {
    const end = () => { close(); if (mobile()) globalThis.GS_VIEW.reveal('[data-card="plan"]'); onDone(); };
    const go = (i) => {
      const x = list[i];
      if (!x) return end();
      if (x.id) mark(x.id);
      if (x.done && x.done()) return go(i + 1);
      spot(x, { last: i === list.length - 1, onNext: () => { close(); go(i + 1); }, onSkip: () => { quitAll(); end(); } });
    };
    go(0);
  }

  /* ---------------- 第一次遇到才教 ---------------- */
  const used = { month: -1, n: 0, game: null }; // 這個月已經出現幾個提示
  function room(g, month) {
    if (used.game !== g || used.month !== month) Object.assign(used, { game: g, month, n: 0 });
    return used.n < C.guide.perMonth;
  }
  const status = '[data-card="status"]';
  const danger = [
    ['stress', (g) => g.stats.stress > C.stress.warn, status],
    ['sanity', (g) => g.stats.sanity < C.guide.sanity, status],
    ['money', (g) => !g.covered && (!!g.broke || g.stats.money + K.finance(g).net * 2 < 0), '[data-card="wallet"]'],
    ['late', (g) => K.actingMonth(g) > C.time.ontimeMonth, '.timeline'],
    ['favor', (g) => !!g.prof && K.actingMonth(g) >= C.alerts.favorFrom && K.favorForecast(g).favor < C.oral.favor, status]
  ];
  const normal = [
    ['gateTopic', (g) => !g.passed.topic && K.gateOf(g).full, '[data-card="oral"]'],
    ['gateMid', (g) => !!g.passed.topic && !g.passed.midterm && K.gateOf(g).full, '[data-card="oral"]'],
    ['angelSkill', (g) => !!g.prof && g.prof.type === 'angel', '#people .prof'],
    ['demonSkill', (g) => !!g.prof && g.prof.type === 'demon', '#people .prof']
  ];
  const step = (id, target, o) => Object.assign({ id, target, title: T.hints[id].title }, { text: fill((o && o.text) || T.hints[id].text, o), pic: fill(T.hints[id].pic, o) });
  const nameOf = (id) => globalThis.GS_TEXT.actions[id].name;

  // 主畫面停下來等玩家時要教的。第 2、3 個月固定教的不算在每月上限裡
  function pending(g) {
    if (memo.off || g.over || g.resting || wants('first')) return [];
    const month = K.actingMonth(g);
    const list = [];
    if (wants('card') && K.cardId(g, month)) {
      const card = K.cardOf(g, month);
      const up = Object.keys(card.rate || {}).filter((id) => card.rate[id] > 1 && !K.locked(g, id))[0];
      list.push(step('card', '#month-card', up ? { text: T.hints.card.up, action: nameOf(up) } : {}));
    }
    if (month >= C.combos.from && wants('combo')) {
      const [a, b] = !K.locked(g, 'research') && !K.gateOf(g).full ? ['read', 'research'] : ['sleep', 'leisure'];
      list.push(step('combo', '#plan .slots', { a: nameOf(a), b: nameOf(b), ida: a, idb: b }));
    }
    if (month >= C.combos.from && wants('people')) list.push(step('people', '[data-card="people"]'));
    for (const [id, when, target] of danger.concat(normal)) {
      if (!wants(id) || !when(g) || !document.querySelector(target) || !room(g, month)) continue;
      used.n += 1;
      list.push(step(id, target));
    }
    return list;
  }

  // 放在視窗最上面的一行。危險的狀況還沒教時，普通的先讓給它
  function lesson(id, g) {
    const x = T.hints[id];
    if (!x || !wants(id)) return '';
    if (g) {
      const wait = ['event', 'call', 'holiday'].includes(id) && danger.some(([k, when]) => wants(k) && when(g));
      if (wait || !room(g, g.month)) return '';
      used.n += 1;
    }
    mark(id);
    return `<div class="lesson">${pic(x.pic)}<p>${x.text}</p></div>`;
  }

  // 第一個月：真的排一次。o 由 ui.js 給：slot 要點哪一格、at() 現在選哪一格、cell(i) 那格是什麼、hand 要點哪一格上場、left() 走了沒
  function first(o, onDone) {
    const F = T.first;
    run([
      { id: 'first', target: '#stat-sanity', ...F.sanity }, { target: '#stat-stress', ...F.stress },
      { target: `#plan .slot[data-i="${o.slot}"]`, done: () => o.touched() && o.at() === o.slot, ...F.slot },
      { target: `#plan .act[data-id="${o.action}"]`, done: () => o.cell(o.slot) === o.action, ...F.action },
      o.hand === null ? { target: '#plan .hands', ...F.auto } : { target: `#plan [data-hand="${o.hand}"]`, done: () => o.handNow() === o.hand, ...F.hand },
      { target: mobile() ? '#m-go' : '#go', done: o.left, ...F.go }
    ], onDone);
  }
  // 重看帶路：只有說明，不用真的點
  function again(onDone) {
    const F = T.first;
    const old = memo.off;
    run([['#stat-sanity', F.sanity], ['#stat-stress', F.stress], ['#plan .slots', F.slots], ['#plan .hands', F.auto], ['#month-card', T.hints.card], ['[data-card="oral"]', T.hints.gate], ['[data-card="people"]', T.hints.people]]
      .filter(([t]) => { const el = document.querySelector(t); return el && !el.hidden; })
      .map(([target, x]) => ({ target, title: x.title, text: x.text, pic: x.pic })), () => { memo.off = old; save(); onDone(); });
  }

  /* ---------------- 小百科 ---------------- */
  // el 是視窗的盒子。o：{ field, set 設定頁的內容, wire 設定頁的接線, onClose, onReplay }。回傳停止示範用的函式
  function wiki(el, o) {
    const X = T.wiki;
    const games = Object.keys(globalThis.GS_DEMOS.list).filter((id) => id[0] === C.mini.fields[o.field] || id[0] === 'C');
    let pick = Math.floor(Math.random() * games.length); // 只是示範，不影響遊戲
    let stop = null;
    const end = () => { if (stop) stop(); stop = null; };
    function draw(tab, page) {
      end();
      const now = X.tabs.find((t) => t.id === tab);
      const p = now && now.pages[page];
      el.innerHTML = `<div class="wiki"><h2>${X.title}</h2><div class="wiki-tabs" role="tablist">${X.tabs.concat({ id: 'set', name: X.set }).map((t) => `<button class="btn" role="tab" data-tab="${t.id}" aria-selected="${t.id === tab}">${t.name}</button>`).join('')}</div>
        ${p ? `<div class="wiki-page"><h3>${p.title}</h3>${pic(p.pic)}${p.lines.map((x) => `<p>${x}</p>`).join('')}</div>
          <div class="foot"><span class="turn"><button class="btn" id="wiki-prev" ${page ? '' : 'disabled'}>${X.prev}</button><i>${page + 1}/${now.pages.length}</i><button class="btn" id="wiki-next" ${page < now.pages.length - 1 ? '' : 'disabled'}>${X.nextPage}</button></span><button class="btn" id="menu-guide">${X.replay}</button><button class="btn primary" id="ok">${X.back}</button></div>`
          : `<div class="wiki-page set">${o.set}<div class="pick-row"><b>教學</b><div class="view-pick"><button class="btn" id="menu-guide">${X.replay}</button><button class="btn" id="guide-reset">${X.reset}</button></div></div></div><div class="foot"><button class="btn primary" id="ok">${X.back}</button></div>`}</div>`;
      el.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { draw(b.dataset.tab, 0); el.querySelector(`[data-tab="${b.dataset.tab}"]`).focus({ preventScroll: true }); }; });
      const demo = el.querySelector('.g-demo');
      if (demo) {
        const show = () => {
          end();
          const id = games[pick % games.length];
          demo.innerHTML = `<div></div><p>${globalThis.GS_MINI.nameOf(id)}：${globalThis.GS_DEMOS.how(id)}</p><button class="btn small">${X.other}</button>`;
          stop = globalThis.GS_DEMOS.play(demo.firstElementChild, id);
          demo.querySelector('button').onclick = () => { pick += 1; show(); demo.querySelector('button').focus({ preventScroll: true }); };
        };
        show();
      }
      const turn = (id, n) => {
        const b = el.querySelector(id);
        if (b) b.onclick = () => { draw(tab, page + n); const same = el.querySelector(id); (same.disabled ? el.querySelector('#ok') : same).focus({ preventScroll: true }); };
      };
      turn('#wiki-prev', -1);
      turn('#wiki-next', 1);
      if (!p) {
        o.wire(el);
        const r = el.querySelector('#guide-reset');
        r.onclick = () => { reset(); r.textContent = X.resetDone; r.disabled = true; };
      }
      el.querySelector('#menu-guide').onclick = () => { end(); o.onReplay(); };
      el.querySelector('#ok').onclick = () => { end(); o.onClose(); };
    }
    draw(X.tabs[0].id, 0);
    el.querySelector('#ok').focus({ preventScroll: true });
    return end;
  }

  // 只有第一次回傳 true，例如第一次的小動作用簡單版
  const once = (id) => { const x = wants(id); if (x) mark(id); return x; };

  return { wants, once, map, first, again, pending, run, lesson, wiki, isOff: () => memo.off };
})();
