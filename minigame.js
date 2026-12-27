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
      tick: (f) => r.ticks.push(f), // f(這一格經過幾秒)
      after(sec, f) { const x = { at: r.t + sec, f }; r.timers.push(x); return x; },
      cancel(x) { r.timers = r.timers.filter((y) => y !== x); },
      note: (text) => { r.root.querySelector('.mini-note').textContent = text; },
      snd: (id, n) => SOUND.play(r.id + id, n),
      hit() { r.streak += 1; SOUND.play('mini-hit', Math.min(r.streak - 1, 10)); },
      miss() { r.streak = 0; SOUND.play('mini-miss'); },
      onTime: (f) => { r.late = f; }, // 時間到時給評價，沒寫就是沒過
      // 數值越小越好，依三個門檻給評價
      grade: (v, [p, g, k]) => (v <= p ? 'perfect' : v <= g ? 'good' : v <= k ? 'ok' : 'fail'),
      end: (g) => { if (r === run && r.state === 'play') finish(g); }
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
      <p class="mini-note" aria-live="polite"></p>
      <div class="mini-stage"><div class="arena" data-quiet></div><div class="mini-cover"></div></div>
      <div class="foot"></div></div>`;
    run = { id, def, text, root, o, level: o.level || 0, seed: o.seed >>> 0, state: 'intro', raf: 0, rate: settings.slow && !def.real ? 1 / 1.5 : 1 };
    fit();
    intro();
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
    r.state = 'intro';
    const slow = r.rate < 1 ? `，${TEXT.slowOn}` : '';
    cover(`${iconOf(r.id)}<p class="mini-how">${r.text.how}</p><p class="mini-keys">${r.text.keys}</p><p class="mini-time">${Math.round(r.def.time / r.rate)} 秒${slow}</p>`);
    foot([['skip', '跳過', false, () => finish('skip')], ['start', '開始', true, countdown]]);
    clock(r.def.time);
  }

  function countdown() {
    const r = run;
    r.state = 'count';
    r.rng = rngOf(r.seed);
    r.data = r.def.make ? r.def.make(r.rng, r.level) : null;
    Object.assign(r, { t: 0, limit: r.def.time, ticks: [], timers: [], keys: {}, held: new Set(), streak: 0, late: null, beeped: 9 });
    r.root.querySelector('.arena').innerHTML = '';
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
      cover('');
      SOUND.play('mini-go');
      r.a = tools(r);
      r.state = 'play';
      r.def.start(r.a);
      playing();
    };
    beat();
  }
  function playing() {
    foot([['pause', '暫停', false, pause]]);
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
    clock(left);
    if (!r.def.quiet && left <= 3 && left > 0 && Math.ceil(left) < r.beeped) { r.beeped = Math.ceil(left); SOUND.play('mini-last'); }
    if (left <= 0) return finish(r.late ? r.late() : 'fail');
    r.raf = requestAnimationFrame(frame);
  }
  function clock(left) {
    const hide = run.def.hideClock && run.state === 'play';
    run.root.querySelector('.mini-clock').textContent = hide ? '' : `${Math.max(0, Math.ceil(left / run.rate))} 秒`;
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
    foot([['skip', '跳過', false, () => finish('skip')], ['go', '繼續', true, () => {
      if (r !== run) return;
      cover('');
      r.state = 'play';
      if (r.a.s.resume) r.a.s.resume();
      playing();
    }]]);
  }

  function finish(grade) {
    const r = run;
    if (!r || r.state === 'done') return; // 一次只給一個評價，不會重複領獎
    r.state = 'done';
    clearTimeout(r.beat);
    cancelAnimationFrame(r.raf);
    r.grade = grade;
    if (RANK.indexOf(grade) > RANK.indexOf(best[r.id] || 'skip')) { best[r.id] = grade; store.set('grad-sim-mini-best', best); }
    const reward = r.o.onGrade ? r.o.onGrade(grade) : '';
    if (grade === 'skip') return close();
    SOUND.play('mini-' + grade);
    r.root.querySelector('.mini-note').textContent = '';
    cover(`<p class="mini-grade ${grade}">${TEXT.grades[grade]}</p><p class="mini-how">${TEXT.lines[grade][r.seed % TEXT.lines[grade].length]}</p>${reward ? `<div class="fx mini-reward">${reward}</div>` : ''}`);
    foot((r.o.again ? [['again', '再玩一次', false, () => play(r.root, r.id, Object.assign({}, r.o, { seed: (r.seed * 31 + 7) >>> 0 }))]] : []).concat([['ok', r.o.done || '繼續', true, close]]));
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
    const k = mobile ? Math.max(0.9, Math.min(box.clientWidth / W, (innerHeight - 230) / H, 1.5)) : 1.72;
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
