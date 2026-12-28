/* 碩班回憶錄：結束時、履歷卡之前，用這一場真的發生過的事拼成約 20 秒的回顧。
 * lines(g) 只看紀錄，沒有發生的事不會寫。文字在 months.js 的 memoir，秒數在 config.js。
 * 「先照顧自己」的結局不播 */
globalThis.GS_MEMOIR = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const K = globalThis.GS_CORE;
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (x, k) => (k in o ? o[k] : x));
  const num = (n) => Math.round(n).toLocaleString('en-US').replace('-', '−');
  const inner = (s) => s.replace(/「/g, '『').replace(/」/g, '』'); // 引號裡面的引號

  function lines(g) {
    const M = T.memoir;
    const months = g.log.filter((e) => e.kind === 'month');
    const cells = g.tally.cells;
    const luck = g.tally.luck;
    const out = [];
    const broke = g.ending === 'debt'; // 因為存款歸零而休學，不能說撐過來了
    const add = (id, icon, data, variant) => out.push({ id, icon, text: fill(variant ? M[id][variant] : M[id], data || {}) });

    // 研究
    const tries = luck.smooth + luck.normal + luck.stuck;
    if (tries) add('research', 'research', { n: tries, a: luck.smooth }, luck.smooth ? 'some' : 'none');
    // 睡眠：不算休養的月份
    const awake = months.filter((e) => e.id !== 'rest' && !e.cells.includes('sleep')).length;
    if (awake >= 3) add('awake', 'sleep', { n: awake });
    // 家人的電話：接了幾通、沒接幾通
    const calls = Object.keys(C.calls).filter((id) => id in g.seenEvents);
    const from = (list) => calls.filter((id) => list.includes(C.calls[id].caller));
    const took = (list) => list.filter((id) => g.eventKeys[id] !== undefined && g.eventKeys[id] !== 'ignore').length;
    const mom = from(['mom']);
    const home = from(['mom', 'dad', 'grandma', 'grandpa', 'sibling']);
    if (mom.length >= 2) add('calls', 'social', { who: T.callers.mom, n: mom.length, a: took(mom) }, took(mom) === mom.length ? 'all' : took(mom) ? 'some' : 'none');
    else if (home.length) add('calls', 'social', { who: M.home, n: home.length, a: took(home) }, home.length === 1 && took(home) ? 'one' : took(home) === home.length ? 'all' : took(home) ? 'some' : 'none');
    // 最累的一個月，還有那個月做了什麼
    const low = g.history.filter((h) => h.month).reduce((a, b) => (!a || b.sanity - b.stress < a.sanity - a.stress ? b : a), null);
    const then = low && months.find((e) => e.month === low.month);
    if (then && low.sanity < 45) {
      const did = ['research', 'read', 'work', 'meeting', 'course', 'sleep', 'leisure', 'treat'].find((id) => then.cells.includes(id));
      if (did && then.id !== 'rest') add('worst', 'sanity', { m: low.month, a: num(low.sanity) }, did);
    }
    // 兩件選過的事
    const chosen = g.log.filter((e) => e.kind === 'choice' && e.result.type === 'event');
    const rng = K.makeRng(g.seed + 611953);
    const two = chosen.map((e) => [rng() + (C.events[e.result.id].mood === 'warm' ? 0.5 : 0), e]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1]).sort((a, b) => a.month - b.month);
    for (const e of two) add('event', 'info', { m: e.month, title: inner(globalThis.GS_EVENTS[e.result.id].title), label: inner(globalThis.GS_EVENTS[e.result.id].options[+e.result.key].label) });
    // 其他，有發生才寫，依重要的順序
    if (g.tally.helps) add('help', 'ok', { n: g.tally.helps });
    if (g.tally.restMonths && months.some((e) => e.id !== 'rest' && e.month > months.find((x) => x.id === 'rest').month)) add('rest', 'sleep', { n: g.tally.restMonths });
    if (g.month > C.time.ontimeMonth) add('late', 'goal', { n: g.month - C.time.ontimeMonth });
    const metTop = C.people.who.map((id) => [g.people[id].met, id]).sort((a, b) => b[0] - a[0])[0];
    if (metTop[0] >= 3) add('met', 'social', { n: metTop[0], who: T.crew[metTop[1]].name });
    if (cells.work >= 8) add('work', 'work', { n: cells.work }, broke ? 'debt' : 'ok');
    const poor = g.history.reduce((a, b) => (b.money < a.money ? b : a));
    // 結束時存款真的回來了，才能說「過來了」
    if (poor.money < 10000 && poor.month) add('poor', 'money', { m: poor.month, a: num(poor.money) }, broke ? 'debt' : g.stats.money >= 10000 ? 'over' : ['shop', 'expired'].includes(g.ending) ? 'plain' : 'still');
    if (g.passed.topic) add('topic', 'grade', { m: g.passed.topic });
    const perfect = g.mini.played.filter((x) => x.grade === 'perfect').length;
    if (perfect >= 2) add('perfect', 'grade', { n: perfect });
    if (cells.read) add('read', 'read', { n: cells.read });
    if (cells.meeting) add('meeting', 'meeting', { n: cells.meeting });

    // 前面的一定放，後面的補到滿；依原本的順序播
    const list = out.slice(0, C.memoir.lines);
    list.push({ id: 'end', icon: 'graduate', text: M.end[g.ending] || M.end.late });
    return list;
  }

  // 播放。點一下看下一句，也可以整段跳過；減少動態時一次全部列出
  let timer = 0;
  function play(root, g, picture, onDone) {
    clearTimeout(timer);
    const list = lines(g);
    const M = T.memoir;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pic = (id) => (id === 'graduate' ? globalThis.GS_ICONS.icon('oral') : globalThis.GS_ICONS.icon(id));
    root.innerHTML = `<div class="memoir${still ? ' still' : ''}"><p class="when">${M.title}</p><div class="memoir-pic">${picture}</div>
      <ol>${list.map((x) => `<li class="m-${x.id}">${pic(x.icon)}<span>${x.text}</span></li>`).join('')}</ol>
      <div class="memoir-foot"><i class="dots">${list.map(() => '<b></b>').join('')}</i><button class="btn big" id="next">${M.skip}</button></div></div>`;
    const box = root.querySelector('.memoir');
    const items = [...box.querySelectorAll('li')];
    const dots = [...box.querySelectorAll('.dots b')];
    const next = box.querySelector('#next');
    let at = -1;
    let since = 0;
    const finish = () => { clearTimeout(timer); onDone(); };
    function show(i) {
      clearTimeout(timer);
      at = i;
      since = performance.now();
      items.forEach((li, j) => li.classList.toggle('on', still || j === i));
      dots.forEach((d, j) => d.classList.toggle('on', j <= i));
      if (i >= items.length - 1) { next.textContent = M.next; next.classList.add('primary'); return; }
      timer = setTimeout(() => { if (box.isConnected) show(i + 1); }, C.memoir.seconds * 1000);
    }
    next.onclick = finish;
    box.onclick = (e) => { if (!e.target.closest('button') && at < items.length - 1 && performance.now() - since > 250) show(at + 1); };
    next.focus({ preventScroll: true });
    show(still ? items.length - 1 : 0);
  }

  return { lines, play };
})();
