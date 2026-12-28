/* 正式開始前的教學，和「？」裡的圖解小百科。文字在 lessons.js，數字從 config.js 帶入。
 *   ask      按「報到」後先問要不要看教學
 *   start    10 段教學。每一段自己開一個練習用的局，只在這個畫面裡用，結束就丟掉，不存任何紀錄
 *   wiki     「？」裡的小百科
 * 正式遊戲進行中不會呼叫 ask 和 start，所以不會跳出任何教學。 */
globalThis.GS_TUTORIAL = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const K = globalThis.GS_CORE;
  const I = globalThis.GS_ICONS;
  const S = globalThis.GS_SCENES;
  const X = globalThis.GS_TEXT;
  const VALUES = Object.assign({
    credits: C.course.credits, midterm: C.course.exams.midterm.at, final: C.course.exams.final.at,
    topic: C.milestones.topic.cap, midway: C.milestones.midterm.cap, topicMonth: C.milestones.topic.month,
    stressAt: C.stress.warn, stressMax: C.stress.max, lowFrom: C.sanityRate[0].min,
    cardFrom: C.cards.from, comboFrom: C.combos.from, comboMax: C.combos.max, bizFrom: C.profs.when.biz.first, bizTo: C.profs.when.biz.last, humFrom: C.profs.when.hum.first, humTo: C.profs.when.hum.last,
    wage: C.actions.work.money.toLocaleString('en-US'), self: C.profs.angel.skill.cells, tough: C.profs.demon.skill.month, retry: C.mini.retry.cost, retryMax: C.mini.retry.max, helpAt: C.people.helpAt, fade: C.people.idle, heart: C.people.gain
  }, C.time, C.oral);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (all, k) => (o && k in o ? o[k] : k in VALUES ? VALUES[k] : all));
  const T = JSON.parse(fill(JSON.stringify(X.guide)));
  const KEY = 'grad-sim-tutorial';
  const $ = (id) => document.getElementById(id);

  /* ---------------- 看過了沒 ---------------- */
  // 舊版的紀錄（數字 1、{ seen, off }）也當成看過
  let seen = false;
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || 'null');
    seen = !!old && (old === 1 || !!old.done || !!old.off || !!(old.seen && Object.keys(old.seen).length));
  } catch (e) { /* 讀不到就當成沒看過 */ }
  function mark() {
    seen = true;
    try { localStorage.setItem(KEY, '{"done":1}'); } catch (e) { /* 存不了就算了 */ }
  }

  /* ---------------- 示意圖 ---------------- */
  // 三道關卡的地圖，線會從頭跑到尾
  function mapPic() {
    const stops = [C.milestones.topic.cap, C.milestones.midterm.cap, C.oral.progress];
    return `<div class="g-map"><i class="road"><b></b></i>${stops.map((n, i) => `<span style="left:${n * 0.86 + 5}%;--i:${i}"><em>${I.icon(i === 2 ? 'oral' : 'lock')}</em><b>${n}</b><small>${T.gates[i]}</small></span>`).join('')}</div>`;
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
    if (id === 'card') return `<span class="cell card">${I.icon('luck')}</span>`;
    if (id === 'bolt') return '<span class="sign">⚡</span>';
    if (id === 'up' || id === 'down') return `<span class="sign ${id === 'up' ? 'more' : 'less'}">${id === 'up' ? '▲' : '▼'}</span>`;
    if (id === 'cal') return `<span class="cell cal">${n}<small>月</small></span>`;
    if (ACTIONS.includes(id) || id === 'course') return `<span class="cell">${I.icon(id)}</span>`;
    return `<span class="c-${id} mark">${I.icon(id)}</span>`;
  }
  const pic = (spec) => (spec === 'map' ? mapPic() : spec === 'demo' ? '<div class="g-demo"></div>' : `<div class="g-pic" aria-hidden="true">${spec.split(' ').map(piece).join('')}</div>`);

  /* ---------------- 視窗 ---------------- */
  function open(html, cls) {
    document.querySelectorAll('.screen').forEach((s) => { s.inert = true; });
    $('guide').className = cls;
    $('guide').hidden = false;
    $('guide').innerHTML = html;
  }
  function close() {
    if (stop) stop();
    stop = null;
    document.querySelectorAll('.screen').forEach((s) => { s.inert = false; });
    $('guide').hidden = true;
    $('guide').className = '';
    $('guide').innerHTML = '';
  }

  // 按「報到」後先問。看過的人預設直接開始
  function ask(onDone) {
    const go = () => { close(); onDone(); };
    open(`<div class="guide-card ask"><h2>${T.ask.title}</h2><p>${seen ? T.ask.again : T.ask.text}</p>
      <div class="foot"><button class="btn${seen ? '' : ' primary'}" id="guide-learn">${T.ask.learn}</button><button class="btn${seen ? ' primary' : ''}" id="guide-direct">${T.ask.direct}</button></div></div>`, 'cards');
    $('guide-learn').onclick = () => start(go, go);
    $('guide-direct').onclick = go;
    $(seen ? 'guide-direct' : 'guide-learn').focus({ preventScroll: true });
  }

  /* ---------------- 練習局 ---------------- */
  // 只在教學裡用的一局：自己的種子，沒有小遊戲，不讀也不寫任何紀錄
  function lab(more) {
    const g = K.createGame({ seed: 20, background: 'middle', living: 'rent', field: 'stem', prof: 'angel', minis: false });
    K.decide(g, 'accept');
    g.cards = g.cards.map(() => null);
    return Object.assign(g, { month: 8, semesterSeen: 6, holidaySeen: 99 }, more);
  }
  const round = (n) => Math.round(n * 10) / 10;
  const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(round(n)).toLocaleString('en-US');
  const SHOWN = ['progress', 'sanity', 'stress', 'favor', 'money', 'lit', 'exp', 'insight'];
  const fx = (d) => SHOWN.filter((k) => d[k] && round(d[k])).map((k) => `<span class="c-${k}">${I.icon(k)}${X.stats[k]} ${signed(d[k])}</span>`).join('');
  const meter = (k, v, was) => `<div class="t-meter c-${k}"><b>${I.icon(k)}${X.stats[k]}</b><i><u style="width:${k === 'money' ? 100 : v}%"></u></i><em>${Math.round(v).toLocaleString('en-US')}${was === undefined || Math.round(v) === Math.round(was) ? '' : `<small>${signed(Math.round(v) - Math.round(was))}</small>`}</em></div>`;

  // 可以排的 4 格。o：{ g, cells, list 可以選的行動, foot(cells) 下面要顯示什麼 }
  function planner(box, o) {
    let at = Math.max(0, o.cells.indexOf(null));
    const draw = () => {
      box.innerHTML = `<div class="t-slots">${o.cells.map((a, i) => `<button class="slot${a === 'course' ? ' locked' : ''}" data-i="${i}" aria-pressed="${i === at}" ${a === 'course' ? 'disabled' : ''}>${a ? I.icon(a) + X.actions[a].name : `第 ${i + 1} 格`}</button>`).join('')}</div>
        <div class="t-acts">${o.list.map((a) => `<button class="btn" data-a="${a}">${I.icon(a)}${X.actions[a].name}</button>`).join('')}</div><div class="t-sum">${o.foot(o.cells)}</div>`;
      box.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { at = +b.dataset.i; draw(); }; });
      box.querySelectorAll('[data-a]').forEach((b) => {
        b.onclick = () => {
          if (o.cells[at] === 'course') at = o.cells.findIndex((a) => a !== 'course');
          o.cells[at] = b.dataset.a;
          const next = o.cells.indexOf(null);
          at = next < 0 ? (at + 1) % 4 : next;
          draw();
          box.querySelector(`[data-a="${b.dataset.a}"]`).focus({ preventScroll: true });
        };
      });
    };
    draw();
  }
  // 點一個看一個的按鈕
  function tabs(box, list, html, first) {
    let now = first === undefined ? 0 : first;
    const draw = () => {
      box.innerHTML = `<div class="t-tabs">${list.map((x, i) => `<button class="btn" data-i="${i}" aria-pressed="${i === now}">${x}</button>`).join('')}</div><div class="t-out">${html(now)}</div>`;
      box.querySelectorAll('.t-tabs button').forEach((b) => { b.onclick = () => { now = +b.dataset.i; draw(); box.querySelector(`[data-i="${now}"]`).focus({ preventScroll: true }); }; });
    };
    draw();
  }

  let stop = null; // 離開這一段時要停下來的東西
  const STEPS = {
    goal(box) { box.innerHTML = `${mapPic()}<p class="g-need"><span class="c-favor">${I.icon('favor')}</span>${T.need[0]}<span class="c-credits">${I.icon('credits')}</span>${T.need[1]}</p>`; },
    screen(box, t) {
      const v = { sanity: 70, stress: 35, favor: 55, money: 20000 };
      const keys = Object.keys(v);
      tabs(box, keys.map((k) => I.icon(k) + X.stats[k]), (i) => `${pic(t.pics[i])}${meter(keys[i], v[keys[i]])}<p>${t.each[i]}</p>`);
    },
    plan(box, t, room) {
      planner(box, { cells: room.cells, list: K.FREE, foot: (c) => (c.includes(null) ? t.todo : `<b>這個月全部加起來</b><div class="fx">${fx(K.forecast(room.g, c))}</div>`) });
    },
    month(box, t, room) {
      if (room.cells.includes(null)) room.cells.forEach((a, i) => { room.cells[i] = a || ['read', 'research', 'meeting', 'sleep'][i]; });
      const keys = ['progress', 'sanity', 'stress', 'favor', 'money'];
      const s = room.g.stats;
      const draw = (was, base) => {
        box.innerHTML = `<div class="t-slots small">${room.cells.map((a) => `<span class="slot">${I.icon(a)}${X.actions[a].name}</span>`).join('')}</div>
          <div class="t-meters">${keys.map((k) => meter(k, s[k], was && was[k])).join('')}</div>
          <p class="t-sum">${was ? fill(t.after, { n: signed(base) }) : t.before}</p><button class="btn primary" id="t-pass">${was ? t.more : t.go}</button>`;
        box.querySelector('#t-pass').onclick = () => {
          const old = Object.assign({}, s);
          const d = K.forecast(room.g, room.cells);
          const fixed = K.explain(room.g, room.cells).rows.filter((r) => ['year', 'prof', 'living', 'background'].includes(r.id)).reduce((n, r) => n + (r.fx.stress || 0), 0);
          for (const k of keys) s[k] = k === 'money' ? s[k] + d[k] : Math.min(100, Math.max(0, s[k] + d[k]));
          draw(old, fixed);
          box.querySelector('#t-pass').focus({ preventScroll: true });
        };
      };
      draw();
    },
    card(box, t) {
      const g = lab();
      const cells = ['sleep', 'leisure', null, null];
      g.cards = g.cards.map(() => 'library');
      box.innerHTML = `<div class="t-card">${globalThis.GS_SHOW.card('library')}</div><div class="t-plan"></div>`;
      planner(box.querySelector('.t-plan'), {
        cells, list: ['read', 'research', 'meeting'], foot(c) {
          if (c.includes(null)) return t.todo;
          const hit = K.combosOf(g, c, g.month);
          return `${hit.length ? `<b class="t-combo">${hit.map((id) => `⚡${X.combos[id][0]}`).join('　')}</b>` : t.none}<div class="fx">${fx(K.forecast(g, c))}</div>`;
        }
      });
    },
    course(box, t) {
      const E = C.choices.exam;
      const how = Object.keys(E);
      box.innerHTML = `<div class="t-half"><h3>${t.pick}</h3><div class="t-a"></div></div><div class="t-half"><h3>${t.exam}</h3><div class="t-b"></div></div>`;
      const row = (n) => `<div class="t-slots small">${[0, 1, 2, 3].map((i) => `<span class="slot${i < n ? ' locked' : ''}">${i < n ? I.icon('course') + X.actions.course.name : '自由'}</span>`).join('')}</div>`;
      const counts = [0, 1, 2, 3, 4];
      tabs(box.querySelector('.t-a'), counts.map((n) => (n ? `${n} 門` : '不修')), (i) => { const c = C.course.cells[counts[i]] || [0, 0]; return `<p>${t.usual}</p>${row(c[0])}<p>${t.busy}</p>${row(c[1])}`; }, 3);
      const word = (k, v) => (v ? `<span class="c-${k}">${I.icon(k)}${X.stats[k]} ${signed(v)}</span>` : '');
      tabs(box.querySelector('.t-b'), how.map((k) => X.choices.exam.options[k].label), (i) => { const e = E[how[i]]; return `<div class="fx">${word('grade', e.grade) || `<span class="c-grade">${I.icon('grade')}${t.same}</span>`}${word('sanity', e.sanity)}${word('stress', e.stress)}</div><p>${t.each[i]}</p>`; }, 1);
    },
    prof(box, t) {
      const who = ['angel', 'demon'];
      box.innerHTML = '<div class="t-a"></div><div class="t-fields"></div>';
      tabs(box.querySelector('.t-a'), who.map((k) => X.profs[k].name), (i) => `<div class="t-prof">${S.professorPic(who[i])}<ul>${t[who[i]].map((x) => `<li>${x}</li>`).join('')}</ul></div>`);
      box.querySelector('.t-fields').innerHTML = t.fields.map((x) => `<span>${x}</span>`).join('');
    },
    stuck(box, t) {
      const g = lab({ month: 3 });
      g.stats.progress = C.milestones.topic.cap;
      const list = K.gateOf(g).list;
      const say = { progress: t.progress, prof: t.prof, month: t.month };
      box.innerHTML = `${meter('progress', g.stats.progress)}<div class="t-gate"><b>${I.icon('lock')}${T.gates[0]}</b><p>${t.find}</p>${list.map((x) => `<button class="btn" data-k="${x.id}">${say[x.id]}</button>`).join('')}</div><p class="t-sum" role="status"></p>`;
      box.querySelectorAll('[data-k]').forEach((b) => {
        b.onclick = () => {
          const x = list.find((y) => y.id === b.dataset.k);
          b.classList.add(x.ok ? 'ok' : 'miss');
          b.innerHTML = `${I.icon(x.ok ? 'ok' : 'no')}${say[x.id]}`;
          box.querySelector('.t-sum').textContent = x.ok ? t.have : t.lack;
        };
      });
    },
    mini(box, t) {
      const M = globalThis.GS_MINI;
      const idle = (grade) => {
        box.innerHTML = `${pic('demo')}<p class="t-sum">${grade ? fill(t.done, { grade: M.gradeName(grade) }) : ''}</p><button class="btn primary" id="t-play">${grade ? t.again : t.play}</button>`;
        const d = box.querySelector('.g-demo');
        d.innerHTML = `<div></div><p>${M.nameOf(t.game)}：${globalThis.GS_DEMOS.how(t.game)}</p>`;
        const off = globalThis.GS_DEMOS.play(d.firstElementChild, t.game);
        stop = off;
        box.querySelector('#t-play').onclick = () => {
          off();
          stop = () => M.stop();
          box.innerHTML = '<div class="box mini-box t-mini"></div>';
          M.play(box.firstElementChild, t.game, { seed: 11, level: 0, dry: true, done: t.back, onClose: idle });
        };
      };
      idle();
    },
    people(box, t) {
      const who = C.people.who;
      const s = { sanity: 45, stress: 82 };
      const met = {};
      const draw = (say) => {
        box.innerHTML = `<div class="t-people">${who.map((id) => `<button class="btn" data-w="${id}" ${met.id ? 'disabled' : ''}>${S.caller(...PEOPLE[id])}<b>${X.crew[id].name}</b>${I.hearts(met.id === id ? 2.5 : 2)}</button>`).join('')}</div>
          <div class="t-meters">${meter('sanity', s.sanity)}${meter('stress', s.stress)}</div><button class="btn primary" id="t-talk" ${met.talk ? 'disabled' : ''}>${t.talk}</button><p class="t-sum" role="status">${say || t.todo}</p>`;
        box.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { met.id = b.dataset.w; draw(t.met); }; });
        box.querySelector('#t-talk').onclick = () => { met.talk = 1; const h = C.choices.help.counsel; s.stress += h.stress; s.sanity += h.sanity; draw(t.helped); };
      };
      draw();
    }
  };

  // onDone：看完按「正式開始」；onSkip：中途跳過
  function start(onDone, onSkip) {
    const ids = Object.keys(STEPS);
    const room = { g: lab(), cells: [null, null, null, null] }; // 第 3、4 段共用同一份配置
    const leave = (f) => { mark(); close(); f(); };
    function draw(i) {
      if (stop) stop();
      stop = null;
      const id = ids[i];
      if (!id) {
        open(`<div class="guide-card end"><h2>${T.end.title}</h2>${pic('progress > oral > ok')}<p>${T.end.text}</p><div class="foot"><button class="btn" id="guide-back">${T.back}</button><button class="btn primary" id="guide-go">${T.end.go}</button></div></div>`, 'cards');
        $('guide-back').onclick = () => draw(ids.length - 1);
        $('guide-go').onclick = () => leave(onDone);
        $('guide-go').focus({ preventScroll: true });
        return;
      }
      const t = T.steps[id];
      open(`<div class="guide-card step" data-step="${id}"><div class="t-head"><span>${T.practice}</span><i>${i + 1}／${ids.length}</i></div><h2>${t.title}</h2>
        <p class="t-text">${t.text}</p><div class="t-stage"></div>
        <div class="foot"><button class="btn" id="guide-back" ${i ? '' : 'disabled'}>${T.back}</button><button class="btn" id="guide-skip">${T.skip}</button><button class="btn primary" id="guide-next">${T.next}</button></div></div>`, 'cards');
      STEPS[id]($('guide').querySelector('.t-stage'), t, room);
      $('guide-back').onclick = () => draw(i - 1);
      $('guide-next').onclick = () => draw(i + 1);
      $('guide-skip').onclick = () => leave(onSkip);
      $('guide-next').focus({ preventScroll: true });
    }
    draw(0);
  }

  /* ---------------- 小百科 ---------------- */
  // el 是視窗的盒子。o：{ field, set 設定頁的內容, wire 設定頁的接線, onClose }。回傳停止示範用的函式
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
          <div class="foot"><span class="turn"><button class="btn" id="wiki-prev" ${page ? '' : 'disabled'}>${X.prev}</button><i>${page + 1}/${now.pages.length}</i><button class="btn" id="wiki-next" ${page < now.pages.length - 1 ? '' : 'disabled'}>${X.nextPage}</button></span><button class="btn primary" id="ok">${X.back}</button></div>`
          : `<div class="wiki-page set">${o.set}<p class="wiki-note">${X.replay}</p></div><div class="foot"><button class="btn primary" id="ok">${X.back}</button></div>`}</div>`;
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
      }
      el.querySelector('#ok').onclick = () => { end(); o.onClose(); };
    }
    draw(X.tabs[0].id, 0);
    el.querySelector('#ok').focus({ preventScroll: true });
    return end;
  }

  return { ask, start, wiki, seen: () => seen };
})();
