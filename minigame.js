/* 小遊戲的共用外框：說明、倒數、計時、暫停、評價、獎勵、輸入和音效。每一款在 games/ 裡各有自己的檔案。
 * 只負責玩和給評價，不碰遊戲數值。獎勵由 ui.js 交給核心計算。
 *
 *   GS_MINI.add(代號, { time 秒數, icon 小圖, start(a) 開始玩, make(rng, level) 出題, sounds, real 用真實時間, quiet 不出提示音 })，評價給 'done' 代表這款沒有評價
 *   GS_MINI.play(容器, 代號, { seed, level, onGrade(評價) 回傳要顯示的獎勵, onClose(評價) })
 *
 * 場地固定 360×400，再整個縮放，所以每一款只要排一次版。 */
globalThis.GS_MINI = (function () {
  'use strict';
  const TEXT = globalThis.GS_MINI_TEXT;
  const DEMOS = globalThis.GS_DEMOS;
  const SOUND = globalThis.GS_SOUND;
  const VIEW = globalThis.GS_VIEW;
  const W = 360;
  const H = 400;
  const RANK = ['skip', 'done', 'fail', 'ok', 'good', 'perfect'];
  const games = {};
  const store = {
    get(key, other) { try { return JSON.parse(localStorage.getItem(key)) || other; } catch (e) { return other; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 存不了就算了 */ } }
  };
  const settings = Object.assign({ off: false, slow: false }, store.get('grad-sim-mini', {}));
  const known = store.get('grad-sim-mini-known', {}); // 玩過或試玩過的款式，第一次遇到才主動建議試玩
  const best = store.get('grad-sim-mini-best', {}); // 每一款的最佳評價，練習室也算
  let run = null; // 正在玩的這一次

  SOUND.add({
    'mini-beat': (o) => SOUND.tone(o, 520, 0, 0.08, 0.2, 'triangle'),
    'mini-go': (o) => { SOUND.tone(o, 784, 0, 0.08, 0.22, 'triangle'); SOUND.tone(o, 1047, 0.07, 0.18, 0.22, 'triangle'); },
    'mini-hit': (o, up) => SOUND.tone(o, 587 * up, 0, 0.13, 0.22, 'triangle', 880 * up),
    'mini-miss': (o) => SOUND.tone(o, 220, 0, 0.16, 0.22, 'triangle', 150),
    'mini-last': (o) => SOUND.tone(o, 988, 0, 0.05, 0.14, 'triangle'),
    'mini-perfect': (o) => [659, 784, 988, 1319].forEach((f, i) => SOUND.tone(o, f, i * 0.08, 0.2, 0.2, 'triangle')),
    'mini-good': (o) => [523, 659, 784].forEach((f, i) => SOUND.tone(o, f, i * 0.09, 0.18, 0.2, 'triangle')),
    'mini-ok': (o) => [523, 523].forEach((f, i) => SOUND.tone(o, f, i * 0.14, 0.12, 0.18, 'triangle')),
    'mini-done': (o) => [523, 784].forEach((f, i) => SOUND.tone(o, f, i * 0.1, 0.2, 0.18, 'triangle')),
    'mini-fail': (o) => { SOUND.tone(o, 392, 0, 0.14, 0.18, 'triangle', 330); SOUND.tone(o, 311, 0.14, 0.32, 0.18, 'triangle', 196); }
  });

  function add(id, def) {
    games[id] = def;
    if (def.sounds) SOUND.add(Object.fromEntries(Object.entries(def.sounds).map(([k, f]) => [id + k, (o, up) => f(SOUND, o, up)])));
  }
  const iconOf = (id) => `<svg class="mini-icon" viewBox="0 0 120 90" aria-hidden="true">${games[id].icon}</svg>`;

  const say = (text, data) => text.replace(/\{(\w+)\}/g, (_, k) => data[k]);

  /* 試玩：做對一次就結束。大部分款式做對時會叫 a.hit()，其他的在這裡寫哪個音效代表做對、要幾次。
   * NEAR 是看準不準的款式：這一次加的誤差不超過多少才算對 */
  const WIN = { C19: ['yes'], C3: ['nod'], C4: ['block'], C9: ['pull', 2], S2: ['squash'], S4: ['drop', 2], S5: ['fan', 3], S8: ['led'], S9: ['push', 10], S10: ['step', 5], B1: ['drop'], B3: ['fly'], B5: ['spin'], B7: ['step', 6], B8: ['snip'], B9: ['gulp'], C8: ['stick'], H1: ['pull'], H2: ['type'], H4: ['lift'], H5: ['type'], H9: ['word'], H10: ['nail'], M3: ['merge'], M4: ['till'], M5: ['mark'], M6: ['land'], M7: ['snap'], M9: ['put'] };
  const NEAR = { B1: 0.13, C8: 32, H10: 7, M6: 55, M7: 55 };
  // 做對的那一刻可能同時被判錯，所以晚一點點再確認
  function right(r) {
    if (!r.trying || r.won) return;
    const from = r.bad;
    r.timers.push({ at: r.t + 0.08, f() {
      const sum = r.a.s.sum || 0;
      const off = sum - (r.sum || 0);
      r.sum = sum;
      if (r.bad !== from) return;
      if (NEAR[r.id] && off > NEAR[r.id]) return wrong(r);
      r.wins += 1;
      if (r.wins < ((WIN[r.id] || [])[1] || 1)) return;
      r.won = true;
      r.timers.push({ at: r.t + 0.45, f: learned });
    } });
  }
  function wrong(r) {
    r.bad += 1;
    const tip = r.root.querySelector('.mini-tip');
    tip.textContent = say(TEXT.tip, { how: DEMOS.how(r.id) });
    tip.hidden = false;
    clearTimeout(r.tipOff);
    r.tipOff = setTimeout(() => { tip.hidden = true; }, 2600);
  }

  /* ---------------- 給每一款用的工具 ---------------- */
  function tools(r) {
    const arena = r.root.querySelector('.arena');
    const live = (f) => (...x) => { if (r === run && r.state === 'play') f(...x); };
    const spot = (e) => {
      const b = arena.getBoundingClientRect();
      return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H];
    };
    const a = {
      W, H, arena, level: r.level, prof: r.o.prof || null, o: r.o, data: r.data, rng: r.rng,
      calm: !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
      s: {}, // 各款自己的狀態，測試也看這裡
      int: (lo, hi) => lo + Math.floor(r.rng() * (hi - lo + 1)),
      pick: (list) => list[Math.floor(r.rng() * list.length)],
      shuffle: (list) => shuffle(list, r.rng),
      time: () => r.t, left: () => r.limit - r.t, limit: r.limit,
      spare: (k) => r.limit - r.t >= r.limit * (k + (r.level ? 0.1 : 0.03)), // 拿完美要剩下的時間，碩二以後要更快

      // 放一個元素進場地
      el(html, parent) {
        const t = document.createElement('template');
        t.innerHTML = html.trim();
        return (parent || arena).appendChild(t.content.firstElementChild);
      },
      svg: (html) => a.el(`<svg class="layer" viewBox="0 0 ${W} ${H}">${html || ''}</svg>`),
      // 可以點的按鈕。按下去就算，不等放開。key 是電腦版的按鍵
      btn(o, f) {
        const b = a.el(`<button class="${o.cls || ''}" style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px"${o.label ? ` aria-label="${o.label}"` : ''}>${o.html || ''}${o.key && o.show !== false ? `<kbd>${o.show || o.key}</kbd>` : ''}</button>`, o.parent);
        const go = live((e) => { if (!b.disabled) f(b, e); });
        b.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); go(e); } });
        b.addEventListener('click', (e) => { if (!e.detail) go(e); }); // Enter 或空白鍵
        if (o.key) a.key(o.key, () => go());
        return b;
      },
      // 拖動。down 回傳 false 代表不理這一下
      drag(el, o) {
        let on = null;
        el.style.touchAction = 'none';
        el.style.pointerEvents = 'auto'; // 圖層平常不收點擊
        el.addEventListener('pointerdown', live((e) => {
          if (e.button !== 0 || on !== null) return;
          e.preventDefault();
          if (o.down && o.down(...spot(e), e) === false) return;
          on = e.pointerId;
          try { el.setPointerCapture(on); } catch (x) { /* 模擬的事件沒有 id 可以抓 */ }
        }));
        el.addEventListener('pointermove', live((e) => { if (e.pointerId === on && o.move) o.move(...spot(e), e); }));
        const end = (e) => {
          if (e.pointerId !== on) return;
          on = null;
          if (o.up && r === run && r.state === 'play') o.up(...spot(e), e);
        };
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
      },
      // 滑桿
      slider(o, f) {
        const box = a.el(`<label class="slider" style="left:${o.x}px;top:${o.y}px;width:${o.w}px"><span>${o.label}</span><input type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.value}"></label>`);
        const input = box.querySelector('input');
        input.oninput = live(() => f(+input.value));
        return { get: () => +input.value, set(v) { input.value = v; f(+input.value); }, add(d) { this.set(+input.value + d); } };
      },
      // 鍵盤。f(true) 是按下，o.up 會再收到 f(false)；o.repeat 是按住時連續觸發
      key(names, f, o) { [].concat(names).forEach((k) => { r.keys[k] = { f: live(f), o: o || {} }; }); },
      held: (k) => r.held.has(k),
      // 鍵盤游標：方向鍵在 els 之間移動，空白鍵選取。els 照列排好，一列 cols 個
      grid(els, cols, f) {
        a.s.at = 0;
        const show = () => els.forEach((e, i) => e.classList.toggle('at', i === a.s.at));
        const go = (d) => () => { const to = a.s.at + d; if (to < 0 || to >= els.length || (Math.abs(d) === 1 && Math.floor(to / cols) !== Math.floor(a.s.at / cols))) return; a.s.at = to; show(); };
        a.key('ArrowLeft', go(-1), { repeat: true }); a.key('ArrowRight', go(1), { repeat: true });
        if (cols < els.length) { a.key('ArrowUp', go(-cols), { repeat: true }); a.key('ArrowDown', go(cols), { repeat: true }); }
        a.key(' ', () => f(a.s.at));
        return show;
      },
      // 要按住的按鈕。f(true) 按下、f(false) 放開；暫停後當作已經放開
      hold(o, f) {
        const b = a.el(`<div class="hold" style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px">${o.html}</div>`);
        const set = (v) => { b.classList.toggle('down', v); f(v); };
        a.drag(b, { down: () => set(true), up: () => set(false) });
        if (o.key) a.key(o.key, set, { up: true });
        const before = a.s.resume;
        a.s.resume = () => { if (before) before(); set(false); };
        return b;
      },
      tick: (f) => r.ticks.push(f), // f(這一格經過幾秒)
      after(sec, f) { const x = { at: r.t + sec, f }; r.timers.push(x); return x; },
      cancel(x) { r.timers = r.timers.filter((y) => y !== x); },
      note: (text) => { r.root.querySelector('.mini-note').textContent = text; },
      snd(id, n) { SOUND.play(r.id + id, n); if (r.trying && (WIN[r.id] || [])[0] === id && (r.id !== 'S8' || n)) right(r); },
      hit() { r.streak += 1; SOUND.play('mini-hit', Math.min(r.streak - 1, 10)); if (r.trying && !WIN[r.id]) right(r); },
      miss() { r.streak = 0; SOUND.play('mini-miss'); if (r.trying) wrong(r); },
      onTime: (f) => { r.late = f; }, // 時間到時給評價，沒寫就是沒過
      // 數值越小越好，依三個門檻給評價。碩二以後的完美和不錯更嚴格
      grade: (v, [p, g, k]) => (v <= p * (r.level ? 0.7 : 0.85) + 1e-9 ? 'perfect' : v <= g * (r.level ? 0.85 : 1) + 1e-9 ? 'good' : v <= k ? 'ok' : 'fail'),
      end(g) {
        if (r !== run || r.state !== 'play') return;
        if (!r.trying) return finish(g);
        if (r.won || RANK.indexOf(g) >= RANK.indexOf('good')) return learned();
        wrong(r); // 試玩沒做對就換一題再來
        r.seed = (r.seed * 31 + 7) >>> 0;
        clearTimeout(r.beat);
        cancelAnimationFrame(r.raf);
        r.state = 'count';
        r.beat = setTimeout(() => { if (r === run && r.state === 'count') begin(); }, 900);
      }
    };
    return a;
  }
  function shuffle(list, rng) {
    const x = list.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  }
  const rngOf = (seed) => globalThis.GS_CORE.makeRng(seed);

  /* ---------------- 流程：說明 → 倒數 → 玩 → 評價 ---------------- */
  function play(root, id, o) {
    stop();
    const def = games[id];
    const text = TEXT.games[id];
    root.innerHTML = `<div class="mini">
      <div class="mini-top"><h2>${text.name}</h2><span class="mini-clock"></span></div>
      <div class="mini-bar"><i></i></div>
      <p class="mini-note" aria-live="polite"></p><p class="mini-tip" role="status" hidden></p>
      <div class="mini-stage"><div class="arena" data-quiet></div><div class="mini-cover"></div></div>
      <div class="foot"></div></div>`;
    const level = o.level || 0;
    // 碩二以後整體快一點；放寬時間一律照放寬的速度
    run = { id, def, text, root, o, level, seed: o.seed >>> 0, state: 'intro', raf: 0, tries: o.tries || 0, top: o.top || null };
    run.pace = def.real ? 1 : settings.slow ? 1 / 1.5 : level ? 1.1 : 1;
    run.rate = run.pace;
    fit();
    if (run.tries) countdown(); else intro();
    return run;
  }

  function foot(list) {
    const box = run.root.querySelector('.foot');
    box.innerHTML = list.map(([id, label, main]) => `<button class="btn${main ? ' primary' : ''}" id="mini-${id}">${label}</button>`).join('');
    list.forEach(([id, , main, f]) => { const b = box.querySelector('#mini-' + id); b.onclick = f; if (main) setTimeout(() => b.isConnected && b.focus({ preventScroll: true }), run.state === 'done' ? 500 : 0); });
  }
  function cover(html) {
    const c = run.root.querySelector('.mini-cover');
    c.hidden = !html;
    c.innerHTML = html || '';
  }

  function intro() {
    const r = run;
    const first = !known[r.id] && r.id !== 'C6';
    r.state = 'intro';
    r.trying = false;
    r.rate = r.pace;
    r.root.querySelector('.mini-tip').hidden = true;
    r.root.querySelector('.mini-note').textContent = r.o.from || '';
    const slow = r.rate < 1 ? `，${TEXT.slowOn}` : '';
    cover(`<div class="mini-demo"></div><p class="mini-how">${DEMOS.how(r.id)}</p><p class="mini-keys">${r.text.keys}</p><p class="mini-time">${Math.round(r.def.time / r.rate)} 秒${slow}</p>`);
    DEMOS.play(r.root.querySelector('.mini-demo'), r.id);
    foot([['skip', '跳過', false, () => finish('skip')]]
      .concat(r.id === 'C6' ? [] : [['try', first ? TEXT.first : TEXT.try, first, tryout]])
      .concat([['start', first ? TEXT.direct : TEXT.start, !first, countdown]]));
    clock(r.def.time);
  }
  const know = (id) => { if (run.o.dry) return; known[id] = 1; store.set('grad-sim-mini-known', known); }; // dry 是教學用的，不留紀錄

  // 試玩：簡單版、不計時、不計分，做對一次就結束
  function tryout() {
    const r = run;
    know(r.id);
    r.trying = true;
    r.rate = r.def.real ? 1 : Math.min(r.pace, 0.8);
    begin();
  }
  function learned() {
    const r = run;
    if (!r || r.state !== 'play') return;
    r.state = 'learned';
    cancelAnimationFrame(r.raf);
    clearTimeout(r.tipOff);
    r.root.querySelector('.mini-tip').hidden = true;
    r.root.querySelector('.mini-note').textContent = '';
    SOUND.play('mini-good');
    cover(`<p class="mini-grade good">${TEXT.got}</p><p class="mini-how">${TEXT.gotNote}</p>`);
    foot([['try', TEXT.tryAgain, false, tryout], ['start', TEXT.real, true, countdown]]);
  }

  // 出題並開始。試玩一律用簡單版的題目
  function begin() {
    const r = run;
    const level = r.trying ? 0 : r.level;
    r.rng = rngOf(r.seed);
    r.data = r.def.make ? r.def.make(r.rng, level) : null;
    Object.assign(r, { t: 0, limit: r.def.time, ticks: [], timers: [], keys: {}, held: new Set(), streak: 0, late: null, beeped: 9, wins: 0, bad: 0, sum: 0, won: false });
    r.root.querySelector('.arena').innerHTML = '';
    r.root.querySelector('.mini-note').textContent = '';
    cover('');
    r.a = tools(r);
    r.a.level = level;
    r.state = 'play';
    r.def.start(r.a);
    playing();
  }

  function countdown() {
    const r = run;
    know(r.id);
    r.state = 'count';
    r.trying = false;
    r.rate = r.pace;
    r.root.querySelector('.arena').innerHTML = '';
    r.root.querySelector('.mini-tip').hidden = true;
    foot([]);
    let n = 3;
    const beat = () => {
      if (r !== run || r.state !== 'count') return;
      if (n) {
        cover(`<p class="mini-count">${n}</p>`);
        SOUND.play('mini-beat');
        n -= 1;
        r.beat = setTimeout(beat, 420);
        return;
      }
      SOUND.play('mini-go');
      begin();
    };
    beat();
  }
  function playing() {
    foot(run.trying ? [['back', TEXT.back, false, intro], ['start', TEXT.direct, false, countdown]] : [['pause', '暫停', false, pause]]);
    if (run.trying) clock(run.def.time);
    run.last = performance.now();
    cancelAnimationFrame(run.raf);
    run.raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    const r = run;
    if (!r || r.state !== 'play') return;
    const dt = Math.min(0.05, Math.max(0, (now - r.last) / 1000)) * r.rate;
    // 卡頓時一般款式只算 0.05 秒，免得錯過；要真實時間的照實計
    const step = r.def.real ? Math.max(0, (now - r.last) / 1000) : dt;
    r.last = now;
    r.t += step;
    for (const x of r.timers.filter((y) => y.at <= r.t)) {
      r.timers = r.timers.filter((y) => y !== x);
      x.f();
      if (r.state !== 'play') return;
    }
    for (const f of r.ticks) { f(step); if (r !== run || r.state !== 'play') return; }
    const left = r.limit - r.t;
    if (r.trying) { r.raf = requestAnimationFrame(frame); return; }
    clock(left);
    if (!r.def.quiet && left <= 3 && left > 0 && Math.ceil(left) < r.beeped) { r.beeped = Math.ceil(left); SOUND.play('mini-last'); }
    if (left <= 0) return finish(r.late ? r.late() : 'fail');
    r.raf = requestAnimationFrame(frame);
  }
  function clock(left) {
    const hide = run.def.hideClock && run.state === 'play';
    run.root.querySelector('.mini-clock').textContent = hide ? '' : run.trying ? TEXT.trying : `${Math.max(0, Math.ceil(left / run.rate))} 秒`;
    run.root.querySelector('.mini-bar i').style.width = hide ? '0' : `${Math.max(0, (left / run.def.time) * 100)}%`;
  }

  function pause() {
    const r = run;
    if (!r || r.state !== 'play') return;
    r.state = 'pause';
    r.held.clear();
    for (const k of Object.values(r.keys)) k.down = false;
    cancelAnimationFrame(r.raf);
    cover(`<p class="mini-count">暫停</p><p class="mini-how">${r.text.how}</p>`);
    foot([r.trying ? ['back', TEXT.back, false, intro] : ['skip', '跳過', false, () => finish('skip')], ['go', '繼續', true, () => {
      if (r !== run) return;
      cover('');
      r.state = 'play';
      if (r.a.s.resume) r.a.s.resume();
      playing();
    }]]);
  }

  const better = (a, b) => (RANK.indexOf(b) > RANK.indexOf(a || 'skip') ? b : a);
  function finish(grade) {
    const r = run;
    if (!r || r.state === 'done') return; // 一次只給一個評價，不會重複領獎
    r.state = 'done';
    clearTimeout(r.beat);
    cancelAnimationFrame(r.raf);
    r.top = r.tries ? better(r.top, grade) : grade; // 再挑戰時取最好的評價，中途跳過也保留之前的
    r.grade = r.top;
    if (!r.o.dry && RANK.indexOf(grade) > RANK.indexOf(best[r.id] || 'skip')) { best[r.id] = grade; store.set('grad-sim-mini-best', best); }
    const x = r.o.retry;
    const short = x && !['skip', 'perfect', 'done'].includes(r.top) && grade !== 'skip' && r.tries < x.max;
    const again = short && x.can(r.tries);
    // 還能再挑戰時，先給看獎勵，按「收下」才真的算
    const settle = () => (r.o.onGrade ? r.o.onGrade(r.top, r.tries) : '');
    if (grade === 'skip') { settle(); return close(); }
    const reward = again ? x.preview(r.top) : settle();
    SOUND.play('mini-' + grade);
    r.root.querySelector('.mini-note').textContent = '';
    cover(`<p class="mini-grade ${grade}">${TEXT.grades[grade]}</p><p class="mini-how">${TEXT.lines[grade][r.seed % TEXT.lines[grade].length]}</p>${r.top !== grade ? `<p class="mini-time">${say(TEXT.top, { grade: TEXT.grades[r.top] })}</p>` : ''}${reward ? `<div class="fx mini-reward">${reward}</div>` : ''}${short && !again ? `<p class="mini-time">${say(TEXT.tired, { min: x.min })}</p>` : ''}`);
    const next = (more) => play(r.root, r.id, Object.assign({}, r.o, { seed: (r.seed * 31 + 7) >>> 0 }, more));
    const list = [];
    if (r.o.again) list.push(['again', '再玩一次', false, () => next()]);
    if (again) list.push(['retry', say(TEXT.retry, { cost: x.cost, left: x.max - r.tries }), false, () => next({ tries: r.tries + 1, top: r.top })]);
    let paid = !again;
    foot(list.concat([['ok', again ? TEXT.take : r.o.done || '繼續', true, () => { if (run !== r) return; if (!paid) { paid = true; settle(); } close(); }]]));
  }
  function close() {
    const r = run;
    run = null;
    if (r) r.o.onClose(r.grade);
  }
  // 視窗被別的東西關掉時，把計時停下來
  function stop() {
    if (!run) return;
    clearTimeout(run.beat);
    cancelAnimationFrame(run.raf);
    run = null;
  }

  /* ---------------- 輸入 ---------------- */
  document.addEventListener('keydown', (e) => {
    const r = run;
    if (!r || !r.root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); if (r.state === 'play') pause(); return; }
    if (r.state !== 'play') return;
    const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const k = r.keys[name];
    if (/^(Arrow|\s$)/.test(e.key)) e.preventDefault(); // 不要捲動畫面，也不要按到有焦點的按鈕
    if (!k) { if (/^Arrow/.test(e.key)) r.held.add(name); return; }
    e.preventDefault();
    r.held.add(name);
    if (k.down && !(k.o.repeat && e.repeat)) return;
    k.down = true;
    k.f(true);
  }, true);
  document.addEventListener('keyup', (e) => {
    const r = run;
    if (!r || !r.held) return;
    const name = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    r.held.delete(name);
    const k = r.keys[name];
    if (!k || !k.down) return;
    k.down = false;
    if (k.o.up) k.f(false);
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // 場地照可用的寬高縮放。電腦版的整個畫面本來就會縮放，這裡用 1920×1080 的座標
  function fit() {
    if (!run || !run.root.isConnected) return;
    const mobile = VIEW.isMobile();
    const box = run.root.querySelector('.mini-stage');
    const k = mobile ? Math.max(run.o.dry ? 0.6 : 0.9, Math.min(box.clientWidth / W, (innerHeight - (run.o.dry ? 400 : 230)) / H, 1.5)) : run.o.dry ? 1.1 : 1.72; // 教學裡上下還有說明和按鈕，場地小一點
    run.root.querySelector('.arena').style.transform = `scale(${k})`;
    box.style.height = H * k + 'px';
    run.root.querySelector('.arena').style.marginLeft = (box.clientWidth - W * k) / 2 + 'px';
  }
  addEventListener('resize', fit);
  VIEW.onChange(fit);

  function set(key, value) {
    settings[key] = value;
    store.set('grad-sim-mini', settings);
  }

  return {
    add, play, stop, fit, set, settings, best, games, iconOf, shuffle, RANK, store,
    now: () => run, pause,
    gradeName: (g) => TEXT.grades[g], nameOf: (id) => TEXT.games[id].name
  };
})();
