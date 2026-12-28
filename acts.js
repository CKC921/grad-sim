/* 親自上場的小動作：約 5 秒，只有點、按住、滑動，畫面只顯示一個動詞。
 * 這裡只負責玩和給評價（ok 普通、good 不錯、perfect 完美），好處由核心計算。
 *
 *   GS_ACTS.play(容器, { id, seed, level 0–2, field, tired, tense, simple, streak, onDone(評價) })
 *   GS_ACTS.add(代號, start(a))。a.v 是 0–3 的變化，a.k 是速度倍率，a.s 是狀態（測試也看這裡）
 *
 * 場地固定 360×300，再整個縮放。計分：a.need 是全部做對的次數，a.good() 加一，a.bad() 扣半次。 */
globalThis.GS_ACTS = (function () {
  'use strict';
  const T = globalThis.GS_TEXT;
  const C = globalThis.GS_CONFIG;
  const SOUND = globalThis.GS_SOUND;
  const VIEW = globalThis.GS_VIEW;
  const MINI = globalThis.GS_MINI;
  const { icon } = globalThis.GS_ICONS;
  const W = 360;
  const H = 300;
  const TIME = 5;
  const defs = {};
  const add = (id, start) => { defs[id] = start; };
  const best = MINI.store.get('grad-sim-act-best', {});
  const settings = Object.assign({ auto: false }, MINI.store.get('grad-sim-acts', {}));
  const RANK = ['ok', 'good', 'perfect'];
  const actionOf = (id) => Object.keys(C.acts.of).find((k) => C.acts.of[k] === id[0]);
  let run = null;

  SOUND.add({
    'act-hit': (o, up) => SOUND.tone(o, 523 * up, 0, 0.1, 0.22, 'triangle', 784 * up),
    'act-bad': (o) => { SOUND.tone(o, 233, 0, 0.09, 0.2, 'sawtooth', 150); SOUND.hiss(o, 700, 0.02, 0.1, 0.3, 300, 1); },
    'act-streak': (o) => [523, 659, 784, 1047, 1319].forEach((f, i) => SOUND.tone(o, f, i * 0.07, 0.18, 0.2, 'triangle'))
  });

  // 依領域換的背景、道具和用詞
  const FIELD = {
    stem: { bg: '#10352f', art: 'M20 40h40v30h40M260 250h50v-40M300 60a14 14 0 1 0 .1 0M60 240l20-20 20 20-20 20z', words: ['電壓', '雜訊', '接地', '頻寬'], junk: ['廣告', '的的', '圖 0', '亂碼'], errors: ['記憶體不足', '找不到檔案', '連線逾時', '除以零'], goods: ['螺絲', '電線', '電池'] },
    bio: { bg: '#153a2c', art: 'M40 40v40l-16 30h52L60 80V40M290 60a18 18 0 1 0 .1 0M280 230c20-20 30 20 50 0M50 240a10 10 0 1 0 .1 0M80 226a7 7 0 1 0 .1 0', words: ['基因', '濃度', '對照', '樣本'], junk: ['灰塵', '的的', '氣泡', '口水'], errors: ['離心機沒關', '溫度過高', '標籤脫落', '樣本不見了'], goods: ['手套', '試管', '酒精'] },
    biz: { bg: '#1c3340', art: 'M20 90l30-30 20 20 40-45M270 250v-40h16v40M294 250v-60h16v60M318 250v-26h16v26M300 40h40v30h-40z', words: ['毛利', '市占', '迴歸', '需求'], junk: ['口號', '的的', '贅字', '夢想'], errors: ['公式錯誤', '循環參照', '欄位空白', '檔案被鎖定'], goods: ['紙箱', '名片', '型錄'] },
    hum: { bg: '#3a2f26', art: 'M30 30h44v56H30zM40 44h24M40 58h24M290 40c30 10 0 40 30 50M280 220h50v40h-50zM60 230c10-20 30-20 40 0', words: ['脈絡', '史料', '訪談', '論述'], junk: ['嗯嗯', '的的', '那個', '然後'], errors: ['註腳跑掉', '引文缺頁', '錄音沒聲音', '字型不見'], goods: ['舊書', '卷軸', '相框'] }
  };
  const OOPS = ['哎呀', '手滑', '喔不', '差一點', '假裝沒事'];
  const YEAH = ['+1', '好！', '漂亮', '讚'];

  function shuffle(list, rng) { return MINI.shuffle(list, rng); }

  function tools(r) {
    const arena = r.root.querySelector('.act-arena');
    const live = (f) => (...x) => { if (r === run && r.state === 'play') f(...x); };
    const spot = (e) => { const b = arena.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H]; };
    const a = {
      W, H, arena, v: r.v, k: r.k, level: r.level, rng: r.rng, f: FIELD[r.o.field] || FIELD.stem, simple: !!r.o.simple, prof: r.o.prof !== false, s: {}, need: 1, got: 0, wrong: 0,
      int: (lo, hi) => lo + Math.floor(r.rng() * (hi - lo + 1)),
      num: (lo, hi) => lo + r.rng() * (hi - lo),
      pick: (list) => list[Math.floor(r.rng() * list.length)],
      shuffle: (list) => shuffle(list, r.rng),
      time: () => r.t,
      el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return arena.appendChild(t.content.firstElementChild); },
      svg: (html) => a.el(`<svg class="layer" viewBox="0 0 ${W} ${H}">${html || ''}</svg>`),
      put(el, x, y) { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; },
      // 可以點的東西，中心在 (x, y)
      btn(o, f) {
        const b = a.el(`<button class="act-btn ${o.cls || ''}" style="left:0;top:0;width:${o.w}px;height:${o.h || o.w}px"${o.label ? ` aria-label="${o.label}"` : ''}>${o.html || ''}</button>`);
        a.put(b, o.x, o.y);
        b.addEventListener('pointerdown', (e) => { if (e.button === 0) { e.preventDefault(); e.stopPropagation(); live(f)(b); } });
        b.addEventListener('click', (e) => { if (!e.detail) live(f)(b); });
        if (o.key) a.key(o.key, () => { if (b.isConnected) f(b); });
        return b;
      },
      // 點任何地方，或按空白鍵
      tap(f) { arena.addEventListener('pointerdown', live((e) => { if (e.button === 0) { e.preventDefault(); f(...spot(e)); } })); a.key(' ', () => f(W / 2, H / 2, true)); },
      // 按住和放開
      hold(on) {
        let down = 0;
        const set = (n) => { if (!!down !== !!n) { down = n; on(!!n); } };
        arena.addEventListener('pointerdown', live((e) => { if (e.button === 0) { e.preventDefault(); set(1); } }));
        for (const t of ['pointerup', 'pointercancel']) r.off.push([t, () => set(0)]);
        a.key(' ', () => set(1), () => set(0));
        r.lift = () => set(0);
      },
      // 滑動。down 回傳 false 代表這一下不算
      drag(o) {
        let id = null;
        arena.addEventListener('pointerdown', live((e) => { if (e.button !== 0 || id !== null) return; e.preventDefault(); const p = spot(e); if (o.down && o.down(...p) === false) return; id = e.pointerId; try { arena.setPointerCapture(id); } catch (x) { /* 模擬的事件抓不到 */ } }));
        arena.addEventListener('pointermove', live((e) => { if (e.pointerId === id) o.move(...spot(e)); }));
        for (const t of ['pointerup', 'pointercancel']) arena.addEventListener(t, (e) => { if (e.pointerId !== id) return; id = null; if (o.up) live(o.up)(...spot(e)); });
      },
      key(names, f, up) { [].concat(names).forEach((k) => { r.keys[k] = { f: live(f), up: up && live(up) }; }); },
      held: (k) => r.held.has(k),
      tick: (f) => r.ticks.push(f),
      after(sec, f) { r.timers.push({ at: r.t + sec, f }); },
      say(x, y, text, cls) { const p = a.el(`<b class="act-pop ${cls || ''}">${text}</b>`); p.style.left = Math.max(40, Math.min(320, x)) + 'px'; p.style.top = Math.max(26, y) + 'px'; setTimeout(() => p.remove(), 700); },
      good(x, y, n, text) {
        a.got += n || 1;
        r.combo += 1;
        SOUND.play('act-hit', Math.min(10, r.combo - 1));
        a.say(x === undefined ? 180 : x, y === undefined ? 90 : y, text || YEAH[r.combo % YEAH.length]);
        if (a.got >= a.need - 1e-6 && !a.stay) a.after(0.28, () => finish());
      },
      bad(x, y, text) {
        a.wrong += 1;
        r.combo = 0;
        SOUND.play('act-bad');
        a.say(x === undefined ? 180 : x, y === undefined ? 90 : y, text || OOPS[a.wrong % OOPS.length], 'bad');
        arena.classList.remove('shake'); void arena.offsetWidth; arena.classList.add('shake');
      },
      end: () => finish()
    };
    return a;
  }

  /* ---------------- 流程：動詞 → 玩 → 評價 ---------------- */
  const gradeOf = (a) => { const v = (a.got - a.wrong * 0.5) / a.need; return v >= 0.94 ? 'perfect' : v >= 0.58 ? 'good' : 'ok'; };
  function play(root, o) {
    stop();
    const rng = globalThis.GS_CORE.makeRng(o.seed >>> 0);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slow = MINI.settings.slow;
    const easy = slow || calm || o.simple;
    // 碩一慢、碩二快、碩三再快一點；壓力高時稍快。放寬時間或減少動態時不套用狀態
    const k = (o.simple ? 0.75 : [1, 1.18, 1.32][o.level || 0]) * (o.tense && !easy ? 1.1 : 1) * (slow ? 1 / 1.5 : 1);
    root.innerHTML = `<div class="act-run ${o.tired && !easy ? 'tired' : ''}"><div class="act-head"><b class="act-verb">${T.acts[o.id][1]}</b><i class="act-time"><u></u></i></div>
      <div class="act-stage"><div class="act-arena" data-quiet style="background:${(FIELD[o.field] || FIELD.stem).bg}"></div><div class="lids" aria-hidden="true"></div><div class="act-cover" aria-live="polite"></div></div>
      <div class="foot"><button class="btn small" id="act-pause">暫停</button><button class="btn small" id="act-skip">${o.quit || '自動過'}</button></div></div>`;
    run = { root, o, id: o.id, rng, v: o.v === undefined ? Math.floor(rng() * 4) : o.v, k, level: o.level || 0, limit: TIME * (slow || o.simple ? 1.5 : 1), t: 0, state: 'ready', ticks: [], timers: [], keys: {}, held: new Set(), off: [], combo: 0, raf: 0 };
    const r = run;
    root.querySelector('#act-skip').onclick = () => { if (r === run) done('ok', true); };
    root.querySelector('#act-pause').onclick = () => (r.state === 'pause' ? resume() : pause());
    fit();
    r.a = tools(r);
    r.a.svg(`<path d="${r.a.f.art}" fill="none" stroke="#fff" stroke-width="3" opacity=".09"/>`);
    defs[o.id](r.a);
    r.a.need = Math.max(0.001, r.a.need);
    cover(`<b class="go">${T.acts[o.id][1]}</b>`);
    r.wait = setTimeout(() => { if (r !== run || r.state !== 'ready') return; cover(''); SOUND.play('mini-go'); start(); }, 550);
    return r;
  }
  function cover(html) { const c = run.root.querySelector('.act-cover'); c.innerHTML = html; c.hidden = !html; }
  function start() {
    run.state = 'play';
    run.last = performance.now();
    run.raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    const r = run;
    if (!r || r.state !== 'play') return;
    const dt = Math.min(0.05, Math.max(0, (now - r.last) / 1000));
    r.last = now;
    r.t += dt;
    for (const x of r.timers.filter((y) => y.at <= r.t)) {
      r.timers = r.timers.filter((y) => y !== x);
      x.f();
      if (r !== run || r.state !== 'play') return;
    }
    for (const f of r.ticks) { f(dt * r.k, dt); if (r !== run || r.state !== 'play') return; }
    r.root.querySelector('.act-time u').style.width = Math.max(0, 100 - (r.t / r.limit) * 100) + '%';
    if (r.t >= r.limit) return finish();
    r.raf = requestAnimationFrame(frame);
  }
  function pause() {
    const r = run;
    if (!r || r.state !== 'play') return;
    r.state = 'pause';
    r.held.clear();
    cancelAnimationFrame(r.raf);
    if (r.lift) { r.state = 'play'; r.lift(); r.state = 'pause'; }
    cover('<b class="go">暫停</b>');
    r.root.querySelector('#act-pause').textContent = '繼續';
  }
  function resume() {
    if (!run || run.state !== 'pause') return;
    cover('');
    run.root.querySelector('#act-pause').textContent = '暫停';
    start();
  }
  function finish() {
    const r = run;
    if (!r || r.state !== 'play') return;
    if (r.a.last) r.a.last(); // 時間到時補算
    done(gradeOf(r.a));
  }
  // 一次只給一個評價，不會重複計算
  function done(grade, quick) {
    const r = run;
    if (!r || r.state === 'done') return;
    r.state = 'done';
    r.grade = grade;
    clearTimeout(r.wait);
    cancelAnimationFrame(r.raf);
    if (!quick && !r.o.simple && RANK.indexOf(grade) > RANK.indexOf(best[r.id])) { best[r.id] = grade; MINI.store.set('grad-sim-act-best', best); }
    const n = grade === 'perfect' ? (r.o.streak || 0) + 1 : 0;
    const big = T.hand.streaks[n];
    if (!quick) {
      SOUND.play(big ? 'act-streak' : 'mini-' + grade);
      cover(`<b class="go ${grade}">${T.hand.grades[grade]}</b>${n > 1 ? `<span class="act-streak${big ? ' big' : ''}">${T.hand.streak.replace('{n}', n)}${big ? `<br>${big}` : ''}</span>` : ''}`);
    }
    r.wait = setTimeout(() => close(r), quick ? 0 : big ? 1300 : 650);
    r.root.querySelector('.act-stage').addEventListener('pointerdown', () => { clearTimeout(r.wait); close(r); });
  }
  function close(r) {
    if (r !== run) return;
    clearTimeout(r.wait);
    run = null;
    r.o.onDone(r.grade);
  }
  function stop() {
    if (!run) return;
    clearTimeout(run.wait);
    cancelAnimationFrame(run.raf);
    run = null;
  }

  const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  document.addEventListener('keydown', (e) => {
    const r = run;
    if (!r || !r.root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (r.state === 'pause') resume(); else pause(); return; }
    if (r.state === 'pause' || e.key === 'Tab') return;
    if (/^(Arrow|\s$)/.test(e.key) || r.keys[keyOf(e)]) { e.preventDefault(); e.stopPropagation(); }
    if (r.state !== 'play' || e.repeat) return;
    r.held.add(keyOf(e));
    const k = r.keys[keyOf(e)];
    if (k) k.f();
  }, true);
  document.addEventListener('keyup', (e) => { const r = run; if (!r) return; r.held.delete(keyOf(e)); const k = r.keys[keyOf(e)]; if (k && k.up) k.up(); }, true);
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => { const r = run; if (r && r.state === 'play') r.off.filter(([x]) => x === t).forEach(([, f]) => f()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function fit() {
    if (!run || !run.root.isConnected) return;
    const box = run.root.querySelector('.act-stage');
    const k = VIEW.isMobile() ? Math.min(box.clientWidth / W, (innerHeight - 170) / H, 1.9) : 2.5;
    const arena = run.root.querySelector('.act-arena');
    arena.style.transform = `scale(${k})`;
    arena.style.marginLeft = (box.clientWidth - W * k) / 2 + 'px';
    box.style.height = H * k + 'px';
  }
  addEventListener('resize', fit);

  /* ======================================================================
   * 28 種小動作
   * ====================================================================== */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const tag = (text, cls) => `<span class="tagx ${cls || ''}">${text}</span>`;
  const move = (a, f, lo, hi, speed) => { // 左右移動：滑動或方向鍵
    a.drag({ down: (x) => f(clamp(x, lo, hi)), move: (x) => f(clamp(x, lo, hi)) });
    a.tick((dt, real) => { const d = (a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0); if (d) f(clamp(a.s.x + d * speed * real, lo, hi)); });
  };

  /* ---- 讀論文 ---- */
  // 接住落下的關鍵字。變化：一次一個、會飄、書比較小、夾雜廢話
  add('R1', (a) => {
    const w = a.v === 2 ? 62 : 84;
    const s = Object.assign(a.s, { x: 180, list: [], sent: 0, w });
    const total = a.simple ? 3 : 5;
    a.need = total;
    const book = a.el(`<div class="book" style="width:${w}px"></div>`);
    const set = (x) => { s.x = x; a.put(book, x, 262); };
    set(180);
    move(a, set, 40, 320, 420);
    let next = 0;
    let n = 0;
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total) {
        const junk = a.v === 3 && n % 3 === 2;
        n += 1;
        if (!junk) s.sent += 1;
        const e = a.el(tag(a.pick(junk ? a.f.junk : a.f.words), junk ? 'junk' : ''));
        const x = clamp((s.list.length ? s.list[s.list.length - 1].x : 180) + (a.rng() < 0.5 ? -1 : 1) * a.num(75, 130), 50, 310);
        s.list.push({ x, x0: x, y: -10, junk, el: e });
        next = junk ? 0.34 : 0.62;
      }
      for (const o of s.list.slice()) {
        o.y += 190 * dt;
        if (a.v === 1) o.x = o.x0 + Math.sin(o.y / 34) * 26;
        a.put(o.el, o.x, o.y);
        const in_ = Math.abs(o.x - s.x) < w / 2 + 12;
        if (o.y > 246 && (in_ || o.y > 292)) {
          s.list.splice(s.list.indexOf(o), 1);
          o.el.remove();
          if (o.junk) { if (in_) a.bad(o.x, 220, '這句是廢話'); } else if (in_) a.good(o.x, 220); else a.say(o.x, 230, '漏掉了', 'bad');
        }
      }
    });
  });
  // 眼皮快闔上時翻頁。變化：忽快忽慢、範圍小、眨兩次、越來越快
  add('R2', (a) => {
    const s = Object.assign(a.s, { v: 0, zone: a.v === 1 ? 0.2 : 0.28, n: 0, rate: 0.75 });
    a.need = a.simple ? 2 : a.v === 2 ? 3 : 4;
    const l = a.svg(`<rect x="60" y="150" width="240" height="120" rx="8" fill="#eef3ea"/><path d="M180 150v120" stroke="#9db0a4" stroke-width="3"/><g class="ln" stroke="#9db0a4" stroke-width="5">${[172, 192, 212, 232].map((y) => `<path d="M78 ${y}h84M198 ${y}h84"/>`).join('')}</g>
      <ellipse cx="180" cy="72" rx="66" ry="42" fill="#fff"/><circle cx="180" cy="76" r="18" fill="#2a2320"/><path class="lid" fill="#f2c79e"/><rect x="316" y="34" width="16" height="200" rx="8" fill="#0b2a24"/><rect x="316" y="${234 - 200}" width="16" height="${200 * s.zone}" rx="8" fill="var(--money)"/><rect class="mk" x="308" width="32" height="6" rx="3" fill="var(--copper)"/>`);
    const [lid, mk, ln] = ['.lid', '.mk', '.ln'].map((q) => l.querySelector(q));
    const next = () => { s.v = 0; s.rate = 0.62 + (a.v === 0 ? a.num(0, 0.32) : a.v === 3 ? s.n * 0.13 : 0.1); };
    next();
    const flip = (why) => { ln.style.opacity = 0.3; a.after(0.1, () => { ln.style.opacity = 1; }); s.n += 1; next(); void why; };
    a.tap(() => { if (s.v >= 1 - s.zone) { a.good(180, 130, 1, '翻！'); flip(); } else a.bad(180, 130, '還沒讀完'); });
    a.tick((dt) => {
      s.v += dt * s.rate * (a.v === 2 && s.v > 0.4 && s.v < 0.55 ? 0.3 : 1);
      if (s.v >= 1.06) { a.bad(180, 60, 'Zzz'); flip(); }
      const y = 30 + Math.min(1, s.v) * 84;
      lid.setAttribute('d', `M110 26h140v${(y - 26).toFixed(1)}q-70 14-140 0z`);
      mk.setAttribute('y', 231 - Math.min(1, s.v) * 200);
    });
  });
  // 螢光筆滑過重點。變化：長短不一、有虛線的廢話、斜的、分散
  add('R3', (a) => {
    const s = Object.assign(a.s, { list: [], pen: false });
    const n = a.simple ? 2 : 4;
    a.need = n;
    const rows = a.shuffle([60, 110, 160, 210, 256]).slice(0, n);
    a.el('<div class="sheetx"></div>');
    rows.forEach((y, i) => {
      const w = a.v === 0 ? a.int(90, 220) : 130;
      const x = a.int(36, 324 - w);
      const el = a.el(`<div class="mark ${a.v === 2 ? 'tilt' : ''}" style="left:${x}px;top:${y - 13}px;width:${w}px"><u></u>${a.f.words[i % 4]}</div>`);
      s.list.push({ x, y, w, to: 0, el });
    });
    if (a.v === 1) for (const y of [60, 110, 160, 210, 256].filter((v) => !rows.includes(v))) a.el(`<div class="mark junk" style="left:90px;top:${y - 13}px;width:170px">${a.pick(a.f.junk)}${a.pick(a.f.junk)}</div>`);
    const at = (x, y) => {
      for (const m of s.list) {
        if (m.done || Math.abs(y - m.y) > 24 || x < m.x - 24 || x > m.x + m.w + 24) continue;
        const v = clamp((x - m.x) / m.w, 0, 1);
        if (m.from === undefined) { if (v > 0.35 && v < 0.65) return; m.from = v < 0.5 ? 0 : 1; }
        m.to = Math.max(m.to, Math.abs(v - m.from));
        m.el.firstElementChild.style.cssText = m.from ? `right:0;width:${m.to * 100}%` : `left:0;width:${m.to * 100}%`;
        if (m.to > 0.88) { m.done = true; m.el.classList.add('done'); a.good(m.x + m.w / 2, m.y - 16); }
      }
    };
    a.drag({ down: at, move: at });
    let auto = null;
    a.key([' ', 'ArrowRight'], () => { auto = auto || s.list.find((m) => !m.done); }); // 鍵盤：按住空白鍵，一條一條劃
    a.tick((dt, real) => { if (!auto || !(a.held(' ') || a.held('ArrowRight'))) return; at(auto.x + auto.w * Math.min(1, (auto.go = (auto.go || 0) + real * 2.4)), auto.y); if (auto.done) auto = s.list.find((m) => !m.done); });
  });
  // 照順序點頁碼。變化：連號、跳號、五張、歪的
  add('R4', (a) => {
    const n = a.simple ? 3 : a.v === 2 ? 6 : 5;
    const from = a.int(1, 40);
    const nums = [];
    for (let i = 0, x = from; i < n; i++) { nums.push(x); x += a.v === 1 ? a.int(2, 9) : 1; }
    const s = Object.assign(a.s, { want: 0, nums, btn: [] });
    a.need = n;
    const spots = a.shuffle([[70, 80], [180, 70], [290, 80], [70, 210], [180, 220], [290, 210]]).slice(0, n);
    nums.forEach((x, i) => {
      const b = a.btn({ x: spots[i][0], y: spots[i][1], w: 76, h: 96, cls: 'page', html: `<b>${x}</b>` }, () => {
        if (b.disabled) return;
        if (i !== s.want) return a.bad(spots[i][0], spots[i][1] - 50, '頁碼不對');
        s.want += 1;
        b.disabled = true;
        a.good(spots[i][0], spots[i][1] - 50);
      });
      if (a.v === 3) b.style.rotate = a.int(-24, 24) + 'deg';
      s.btn.push(b);
    });
    const order = spots.map((p, i) => i).sort((x, y) => (spots[x][1] > 150) - (spots[y][1] > 150) || spots[x][0] - spots[y][0]);
    order.forEach((i, k) => { s.btn[i].insertAdjacentHTML('beforeend', `<kbd>${k + 1}</kbd>`); a.key(String(k + 1), () => s.btn[i].dispatchEvent(new MouseEvent('click'))); });
  });

  /* ---- 做研究 ---- */
  // 圈圈縮到按鍵大小時敲。變化：四種節奏
  add('D1', (a) => {
    const beats = [[0.7, 1.4, 2.1, 2.8, 3.5], [0.7, 1.1, 2, 2.4, 3.3], [0.7, 1.5, 1.9, 2.3, 3.1], [0.6, 1.2, 1.7, 2.1, 2.4]][a.v].slice(0, a.simple ? 3 : 5);
    const s = Object.assign(a.s, { t: 0, list: beats.map((t, i) => ({ t: t + 0.25, x: 50 + i * 65 })) });
    a.need = beats.length;
    a.svg('<rect x="14" y="120" width="332" height="96" rx="12" fill="#0b2a24"/>');
    s.list.forEach((o) => { o.key = a.el('<div class="keycap"></div>'); a.put(o.key, o.x, 168); o.ring = a.el('<i class="ring"></i>'); });
    const hit = () => {
      const o = s.list.find((x) => !x.done && Math.abs(x.t - s.t) < 0.3);
      if (!o) return a.bad(180, 90, '按太多');
      o.done = true; o.ring.remove(); o.key.classList.add('on');
      const off = Math.abs(o.t - s.t);
      a.good(o.x, 110, off < 0.17 ? 1 : 0.6, off < 0.17 ? '剛好' : s.t < o.t ? '早一點' : '晚一點');
    };
    a.tap(hit);
    a.tick((dt) => {
      s.t += dt;
      for (const o of s.list) {
        if (o.done) continue;
        const left = o.t - s.t;
        o.ring.style.opacity = left < 0.8 ? 1 : 0;
        o.ring.style.width = o.ring.style.height = 48 + Math.max(0, left) * 110 + 'px';
        a.put(o.ring, o.x, 168);
        if (left < -0.3) { o.done = true; o.ring.remove(); o.key.classList.add('off'); }
      }
      if (s.list.every((o) => o.done) && a.got < a.need) a.after(0.2, a.end);
    });
  });
  // 關掉錯誤訊息。變化：會動、關閉鈕換邊、夾一個「存檔成功」、越跳越快
  add('D2', (a) => {
    const total = a.simple ? 3 : 6;
    const s = Object.assign(a.s, { list: [], sent: 0, wins: 0 });
    a.need = total;
    let next = 0;
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total && s.list.length < 4) {
        const fine = a.v === 2 && s.wins === 0 && s.sent === 2;
        if (fine) s.wins = 1; else s.sent += 1;
        const o = { x: a.int(90, 270), y: a.int(60, 240), vx: a.v === 0 ? a.num(-60, 60) : 0, fine };
        const left = a.v === 1 && a.rng() < 0.5;
        o.el = a.el(`<div class="popup ${fine ? 'fine' : ''} ${left ? 'left' : ''}"><span>${fine ? '存檔成功' : a.pick(a.f.errors)}</span><button aria-label="關閉">✕</button></div>`);
        a.put(o.el, o.x, o.y);
        o.hit = () => { if (!s.list.includes(o)) return; s.list.splice(s.list.indexOf(o), 1); o.el.remove(); if (fine) a.bad(o.x, o.y, '那個是好消息'); else a.good(o.x, o.y); };
        o.el.querySelector('button').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); o.hit(); });
        s.list.push(o);
        next = a.v === 3 ? 0.62 - s.sent * 0.05 : 0.5;
        if (fine) a.after(1.6, () => { if (s.list.includes(o)) { s.list.splice(s.list.indexOf(o), 1); o.el.remove(); } });
      }
      for (const o of s.list) if (o.vx) { o.x += o.vx * dt; if (o.x < 84 || o.x > 276) o.vx *= -1; a.put(o.el, o.x, o.y); }
    });
    a.key([' ', 'Enter'], () => { const o = s.list.find((x) => !x.fine); if (o) o.hit(); else a.bad(180, 150); });
  });
  // 曲線走到頂點時按下。變化：單峰、偏斜、雙峰（要按高的）、抖動
  add('D3', (a) => {
    const s = Object.assign(a.s, { n: 0, x: 0, peak: 0 });
    const total = a.simple ? 2 : 3;
    a.need = total;
    const l = a.svg('<path d="M30 40v220h300" stroke="#8fb5a8" stroke-width="4" fill="none"/><path class="c" fill="none" stroke="var(--progress)" stroke-width="6" stroke-linejoin="round"/><circle class="d" r="10" fill="var(--copper)"/>');
    const [c, d] = ['.c', '.d'].map((q) => l.querySelector(q));
    const bell = (x, m, w) => Math.exp(-(((x - m) / w) ** 2));
    const next = () => {
      s.x = 0; s.wait = false; s.m = a.num(0.42, 0.72); s.jit = a.num(0, 9);
      const m2 = s.m > 0.57 ? s.m - 0.34 : s.m + 0.3;
      s.f = (x) => (a.v === 1 ? (x < s.m ? bell(x, s.m, 0.34) : bell(x, s.m, 0.12)) : a.v === 2 ? Math.max(bell(x, s.m, 0.12), 0.62 * bell(x, m2, 0.1)) : bell(x, s.m, 0.2)) + (a.v === 3 ? Math.sin(x * 60 + s.jit) * 0.025 : 0);
    };
    next();
    const go = (ok, why) => { if (s.wait) return; s.wait = true; s.n += 1; const [x, y] = [30 + s.x * 300, 250 - s.f(s.x) * 190]; if (ok) a.good(x, y - 24, ok, ok === 1 ? '最高點' : '差一點'); else a.bad(x, y - 24, why); a.after(0.35, () => (s.n >= total ? a.end() : next())); };
    a.tap(() => { const off = Math.abs(s.x - s.m); go(off < 0.055 ? 1 : off < 0.11 ? 0.6 : 0, s.x < s.m ? '還沒到' : '過頭了'); });
    a.tick((dt) => {
      if (!s.wait) s.x += dt * 0.82;
      if (s.x >= 1) { s.x = 1; go(0, '忘了按'); }
      let p = '';
      for (let x = 0; x <= s.x; x += 0.02) p += `${p ? 'L' : 'M'}${(30 + x * 300).toFixed(1)} ${(250 - s.f(x) * 190).toFixed(1)}`;
      c.setAttribute('d', p || 'M30 250');
      d.setAttribute('cx', 30 + s.x * 300); d.setAttribute('cy', 250 - s.f(s.x) * 190);
    });
  });
  // 按住存檔，被打斷時要重按。變化：打斷幾次、什麼時候、假的打斷、最後才斷
  add('D4', (a) => {
    const cut = [[0.35, 0.7], [0.55], [0.25, 0.5, 0.75], [0.88]][a.v].slice(0, a.simple ? 1 : 3);
    const s = Object.assign(a.s, { v: 0, on: false, cut: cut.slice(), stuck: false });
    a.need = 1;
    a.stay = true;
    const bar = a.el('<div class="savebar"><u></u><b>0%</b></div>');
    const face = a.el('<div class="savebtn">存檔</div>');
    const cat = a.svg('<g class="cat" opacity="0"><ellipse cx="180" cy="232" rx="50" ry="26" fill="#d59a5a"/><circle cx="226" cy="212" r="20" fill="#d59a5a"/><path d="M212 200l4-16 10 10zM230 194l10-10 4 18z" fill="#d59a5a"/><path d="M130 232q-30-20-18-44" stroke="#d59a5a" stroke-width="10" fill="none" stroke-linecap="round"/></g>').firstElementChild;
    a.hold((on) => { s.on = on; face.classList.toggle('on', on); if (on && s.stuck) { s.stuck = false; cat.setAttribute('opacity', 0); face.textContent = '存檔'; } });
    a.tick((dt) => {
      if (s.on && !s.stuck) s.v += dt * 0.34;
      else if (!s.on && !s.stuck && s.v > 0 && s.v < 1) s.v = Math.max(0, s.v - dt * 0.05);
      if (s.cut.length && s.v >= s.cut[0]) { s.cut.shift(); s.stuck = true; cat.setAttribute('opacity', 1); face.textContent = '重按！'; SOUND.play('act-bad'); a.say(240, 180, '喵', 'bad'); }
      if (s.v >= 1 && !s.end) { s.end = true; a.good(180, 60, a.time() < 4.4 / Math.min(1, a.k) ? 1 : 0.75, '已儲存'); a.after(0.3, a.end); }
      bar.firstElementChild.style.width = Math.min(1, s.v) * 100 + '%';
      bar.querySelector('b').textContent = Math.floor(Math.min(1, s.v) * 100) + '%';
    });
    a.last = () => { if (s.v < 1) a.got = s.v * 0.75; };
  });

  /* ---- 準備 meeting ---- */
  // 躲開落下的「為什麼」。變化：直直落、斜的、大的、追著你
  add('G1', (a) => {
    const s = Object.assign(a.s, { x: 180, list: [], sent: 0, passed: 0 });
    const total = a.simple ? 4 : 7;
    a.need = total;
    const me = a.el('<div class="me"><i></i></div>');
    const set = (x) => { s.x = x; a.put(me, x, 252); };
    set(180);
    move(a, set, 30, 330, 400);
    const asks = ['為什麼？', '然後呢？', '貢獻是？', '你確定？'];
    let next = 0;
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total) {
        const big = a.v === 2 && s.sent % 2;
        const x = a.v === 3 || s.sent % 3 === 0 ? s.x : a.int(50, 310);
        const o = { x: clamp(x, 45, 315), y: -16, vx: a.v === 1 ? a.num(-50, 50) : 0, w: big ? 62 : 40, el: a.el(tag(a.pick(asks), 'ask' + (big ? ' big' : ''))) };
        s.list.push(o); s.sent += 1; next = 0.52;
      }
      for (const o of s.list.slice()) {
        o.y += 200 * dt; o.x = clamp(o.x + o.vx * dt, 40, 320);
        a.put(o.el, o.x, o.y);
        const hit = o.y > 214 && o.y < 276 && Math.abs(o.x - s.x) < o.w;
        if (!hit && o.y < 286) continue;
        s.list.splice(s.list.indexOf(o), 1); o.el.remove();
        if (hit) a.bad(s.x, 200, '呃⋯⋯'); else a.good(o.x, 262, 1, '閃');
      }
      if (s.sent === total && !s.list.length && a.got < a.need) a.end();
    });
  });
  // 刪掉塞太滿的投影片，留下清楚的。變化：數量不同、會洗牌、有「謝謝聆聽」、很像
  add('G2', (a) => {
    const n = a.simple ? 6 : 9;
    const kill = a.simple ? 2 : [3, 4, 4, 5][a.v];
    const s = Object.assign(a.s, { btn: [] });
    a.need = kill;
    const full = a.shuffle([...Array(n).keys()]).slice(0, kill);
    const wall = `<svg viewBox="0 0 90 64">${Array.from({ length: a.v === 3 ? 6 : 8 }, (_, i) => `<path d="M8 ${10 + i * (a.v === 3 ? 9 : 7)}h${70 + (i % 3) * 3}" stroke="#7b3a34" stroke-width="4"/>`).join('')}</svg>`;
    const tidy = ['<svg viewBox="0 0 90 64"><path d="M14 16h40" stroke="#2b6b58" stroke-width="7"/><path d="M14 50l18-16 16 9 26-22" stroke="#2b6b58" stroke-width="6" fill="none"/></svg>', '<svg viewBox="0 0 90 64"><circle cx="45" cy="34" r="19" fill="#2b6b58"/><path d="M20 9h50" stroke="#2b6b58" stroke-width="5"/></svg>'];
    const at = (i) => [70 + (i % 3) * 110, 60 + Math.floor(i / 3) * 92];
    for (let i = 0; i < n; i++) {
      const bad = full.includes(i);
      const [x, y] = at(i);
      const b = a.btn({ x, y, w: 98, h: 72, cls: 'slide', html: (bad ? wall : a.v === 2 && i % 2 ? '<b>謝謝聆聽</b>' : tidy[i % 2]) + `<kbd>${i + 1}</kbd>`, key: String(i + 1), label: bad ? '太滿' : '清楚' }, () => {
        if (b.disabled) return;
        if (!bad) return a.bad(x, y - 20, '這張要留');
        b.disabled = true; b.classList.add('gone'); a.good(x, y - 20);
      });
      b.dataset.bad = bad ? 1 : '';
      s.btn.push(b);
    }
    if (a.v === 1) a.after(1.8, () => { const p = a.shuffle([...Array(n).keys()]); s.btn.forEach((b, i) => a.put(b, ...at(p[i]))); });
  });
  // 教授轉過來時按住坐直，轉走就放開。變化：間隔不同、假動作、看很久、連看兩次
  add('G3', (a) => {
    const plan = [[0.8, 0.9, 0.8, 0.9], [0.6, 0.7, 1.1, 0.8, 0.4, 0.6], [0.7, 2.2], [0.7, 0.6, 0.3, 0.8, 0.8, 0.6]][a.v].slice(0, a.simple ? 2 : 6);
    const s = Object.assign(a.s, { on: false, look: false, i: 0, left: plan[0], ok: 0, late: 0, idle: 0 });
    let watch = 0;
    plan.forEach((t, i) => { if (i % 2) watch += t; });
    a.need = 1;
    a.stay = true;
    const l = a.svg('<g class="p" style="transition:transform .12s"><circle cx="180" cy="78" r="46" fill="#f2c79e"/><path d="M134 66q6-42 46-42t46 42q-20-18-46-18t-46 18z" fill="#d8d8d2"/><g class="eye"><circle cx="164" cy="80" r="6" fill="#2a2320"/><circle cx="196" cy="80" r="6" fill="#2a2320"/><path d="M166 102h28" stroke="#2a2320" stroke-width="5"/></g></g><path d="M40 210h280v80H40z" fill="#6b4a32"/><g class="y"><circle cx="180" cy="188" r="24" fill="#f2c79e"/><path d="M156 184q0-26 24-26t24 26z" fill="#2a2320"/><path d="M146 262q0-48 34-48t34 48z" fill="var(--sanity)"/></g>');
    const [p, eye, y] = ['.p', '.eye', '.y'].map((q) => l.querySelector(q));
    a.hold((on) => { s.on = on; });
    a.tick((dt) => {
      s.left -= dt;
      if (s.left <= 0) { s.i += 1; if (s.i >= plan.length) { a.got = clamp(s.ok / watch - Math.max(0, s.idle - 0.7) * 0.25, 0, 1); a.end(); return; } s.left = plan[s.i]; s.look = s.i % 2 === 1; s.late = 0; }
      if (a.v === 1 && !s.look) p.setAttribute('transform', `rotate(${s.left < 0.35 && s.left > 0.15 ? 8 : 0} 180 78)`); // 假動作
      if (s.look) { s.late += dt; if (s.on || s.late < 0.34) s.ok += dt; else if (!s.told) { s.told = true; a.bad(180, 140, '坐好！'); a.wrong -= 1; } } else { s.told = false; if (s.on) s.idle += dt; }
      eye.style.opacity = s.look ? 1 : 0;
      p.style.transform = s.look ? 'scale(1.06)' : ''; p.style.transformOrigin = '180px 78px';
      y.setAttribute('transform', s.on ? 'translate(0 -16)' : 'translate(0 14)');
    });
    a.last = () => { a.got = clamp(s.ok / watch, 0, 1); };
  });
  // 杯子要倒了，趕快接。變化：輪流、同時兩杯、假搖晃、越來越快
  add('G4', (a) => {
    const total = a.simple ? 3 : 5;
    const s = Object.assign(a.s, { cups: [], sent: 0 });
    a.need = total;
    a.svg('<rect y="196" width="360" height="104" fill="#6b4a32"/><path d="M118 280h124l-12-62H130z" fill="#26302e"/><path d="M138 226h84" stroke="#7fd3c8" stroke-width="22"/>');
    [70, 180, 290].forEach((x, i) => {
      const c = { x, t: -1, fake: false };
      c.b = a.btn({ x, y: 150, w: 88, h: 100, cls: 'cup', html: '<svg viewBox="0 0 88 100"><path d="M18 24h46l-6 62H24z" fill="#f3efe4"/><path d="M62 38q18 0 14 18t-18 14" stroke="#f3efe4" stroke-width="6" fill="none"/><path d="M21 34h40l-1 10H22z" fill="#6b3f22"/></svg>' + `<kbd>${i + 1}</kbd>`, key: String(i + 1), label: `第 ${i + 1} 杯` }, () => { if (c.t >= 0 && !c.fake) { c.t = -1; a.good(x, 90); } else a.bad(x, 90, '它沒事'); });
      s.cups.push(c);
    });
    let next = 0.2;
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total) {
        const free = s.cups.filter((c) => c.t < 0);
        for (const c of a.shuffle(free).slice(0, a.v === 1 && s.sent % 2 ? 2 : 1)) { if (s.sent >= total) break; c.t = 0; c.fake = a.v === 2 && a.rng() < 0.35; if (!c.fake) s.sent += 1; }
        next = a.v === 3 ? 0.85 - s.sent * 0.08 : a.v === 2 ? 0.55 : 0.8;
      }
      for (const c of s.cups) {
        if (c.t >= 0) c.t += dt;
        const deg = c.t < 0 ? 0 : c.fake ? Math.sin(c.t * 22) * 5 : Math.min(80, c.t * c.t * 78 + Math.sin(c.t * 20) * 5);
        c.b.firstElementChild.style.transform = `rotate(${deg}deg)`;
        if (c.t > (c.fake ? 0.7 : 1.02)) { if (!c.fake) a.bad(c.x, 90, '筆電！'); c.t = -1; }
      }
      if (s.sent === total && s.cups.every((c) => c.t < 0) && a.got < a.need) a.after(0.2, a.end);
    });
  });

  /* ---- 打工 ---- */
  const DRINK = [['#8a5a34', '奶茶'], ['#7fb069', '抹茶'], ['#e3a73f', '果茶'], ['#c25b6e', '莓果']];
  const glass = (c) => `<svg viewBox="0 0 50 60"><path d="M10 12h30l-4 44H14z" fill="${c}"/><path d="M8 12h34M27 12L33 0" stroke="#fff" stroke-width="4"/></svg>`;
  // 飲料送到想喝的客人手上。變化：三位、四位、會換位子、只看字
  add('W1', (a) => {
    const n = a.v === 1 && !a.simple ? 4 : 3;
    const total = a.simple ? 3 : 6;
    const s = Object.assign(a.s, { want: a.shuffle([0, 1, 2, 3]).slice(0, n), now: 0, btn: [] });
    a.need = total;
    const tray = a.el('<div class="tray"></div>');
    const xs = Array.from({ length: n }, (_, i) => 360 / n * (i + 0.5));
    const draw = () => { s.now = a.pick(s.want.filter((x) => x !== s.now) || s.want); tray.innerHTML = a.v === 3 ? `<b>${DRINK[s.now][1]}</b>` : glass(DRINK[s.now][0]) + `<b>${DRINK[s.now][1]}</b>`; };
    s.want.forEach((w, i) => s.btn.push(a.btn({ x: xs[i], y: 92, w: 360 / n - 12, h: 140, cls: 'guest', html: `<span>${a.v === 3 ? `<b>${DRINK[w][1]}</b>` : glass(DRINK[w][0])}</span><i></i><kbd>${i + 1}</kbd>`, key: String(i + 1), label: DRINK[w][1] }, () => {
      if (s.want[i] !== s.now) return a.bad(xs[i], 60, '我點的不是這杯');
      a.good(xs[i], 60, 1, '謝謝'); draw();
      if (a.v === 2 && a.got % 2 === 0 && a.got < a.need) { s.want = a.shuffle(s.want); s.btn.forEach((b, k) => { b.querySelector('span').innerHTML = glass(DRINK[s.want[k]][0]); }); }
    })));
    draw();
  });
  // 點對金額。變化：加總、找零、打折、買兩份
  add('W2', (a) => {
    const total = a.simple ? 2 : 4;
    const s = Object.assign(a.s, { n: 0, ans: 0 });
    a.need = total;
    const bill = a.el('<div class="billx"></div>');
    const ask = () => {
      const [x, y] = [a.int(2, 9) * 10, a.int(1, 6) * 5];
      const [text, ans] = a.v === 0 ? [`${x}＋${y}`, x + y] : a.v === 1 ? [`付 100，花 ${x}`, 100 - x] : a.v === 2 ? [`${x + 40} 折 10 元`, x + 30] : [`${x}×2`, x * 2];
      bill.innerHTML = `<small>${a.v === 1 ? '找多少？' : '收多少？'}</small><b>${text}</b>`;
      s.ans = ans;
      const list = a.shuffle([ans, ans + 10, Math.max(5, ans - (a.rng() < 0.5 ? 10 : 5))]);
      s.btn = list.map((v, i) => a.btn({ x: 66 + i * 114, y: 226, w: 102, h: 96, cls: 'coin', html: `<b>${v}</b><kbd>${i + 1}</kbd>`, key: String(i + 1) }, () => {
        if (s.wait) return;
        if (v !== s.ans) return a.bad(66 + i * 114, 160, '客人在看你');
        s.wait = true; s.n += 1; a.good(66 + i * 114, 160, 1, '叮');
        a.after(0.12, () => { s.wait = false; s.btn.forEach((b) => b.remove()); if (s.n < total) ask(); });
      }));
    };
    ask();
  });
  // 貨物左右晃，對準時放下。變化：越來越窄、越來越快、箱子大小不同、從兩邊來
  add('W3', (a) => {
    const total = a.simple ? 2 : 3;
    const s = Object.assign(a.s, { n: 0, x: 60, dir: 1, at: 180, w: 104, y: 60 });
    a.need = total;
    a.svg('<rect y="272" width="360" height="28" fill="#6b4a32"/>');
    const base = a.el(`<div class="crate base" style="width:120px">${a.f.goods[0]}</div>`);
    a.put(base, 180, 250);
    let box = null;
    const next = () => { s.w = a.v === 0 ? 104 - s.n * 18 : a.v === 2 ? a.int(66, 116) : 96; s.wait = false; s.y = 46; s.dir = a.v === 3 && s.n % 2 ? -1 : 1; s.x = s.dir > 0 ? 50 : 310; box = a.el(`<div class="crate" style="width:${s.w}px">${a.f.goods[(s.n + 1) % 3]}</div>`); a.put(box, s.x, s.y); };
    next();
    a.tap(() => {
      if (s.wait) return;
      s.wait = true;
      const off = Math.abs(s.x - s.at);
      const y = 250 - (s.n + 1) * 44;
      const ok = off < s.w * 0.42;
      a.put(box, s.x, ok ? y : 250);
      if (ok) { a.good(s.x, y - 30, off < 15 ? 1 : 0.7, off < 15 ? '穩' : '有點歪'); s.at = s.x; } else { box.style.rotate = '24deg'; a.bad(s.x, 200, '砰'); a.after(0.25, () => box.remove()); }
      if (ok) s.n += 1;
      s.miss = (s.miss || 0) + (ok ? 0 : 1);
      a.after(0.3, () => (s.n >= total || s.miss > 2 ? a.end() : next()));
    });
    a.tick((dt) => { if (s.wait) return; s.x += s.dir * dt * (230 + (a.v === 1 ? s.n * 60 : 0)); if (s.x > 310) s.dir = -1; if (s.x < 50) s.dir = 1; a.put(box, s.x, s.y); });
  });
  // 來回擦掉髒污。變化：很多小的、兩塊大的、會冒出新的、黏的
  add('W4', (a) => {
    const n = a.simple ? 2 : [5, 3, 4, 3][a.v];
    const tough = a.v === 3 ? 260 : a.v === 1 ? 210 : 130;
    const s = Object.assign(a.s, { list: [], x: 180, y: 150 });
    a.need = n;
    a.svg('<rect x="14" y="14" width="332" height="272" rx="20" fill="#8a6242"/><path d="M30 80h300M30 160h300M30 230h300" stroke="#79543a" stroke-width="4"/>');
    const spot = () => { let p; let k = 0; do p = [a.int(60, 300), a.int(60, 240)]; while (k++ < 30 && s.list.some((o) => Math.hypot(o.x - p[0], o.y - p[1]) < 84)); const r = a.v === 1 ? 44 : 30; const el = a.el(`<div class="stain" style="width:${r * 2}px;height:${r * 1.7}px"></div>`); a.put(el, ...p); s.list.push({ x: p[0], y: p[1], r, left: tough, el }); };
    const first = a.v === 2 && !a.simple ? 2 : n;
    for (let i = 0; i < first; i++) spot();
    if (first < n) { a.after(0.9, spot); a.after(1.7, spot); }
    const cloth = a.el('<div class="cloth"></div>');
    a.put(cloth, 180, 150);
    const rub = (x, y) => {
      const d = Math.hypot(x - s.x, y - s.y);
      s.x = x; s.y = y; a.put(cloth, x, y);
      for (const o of s.list) {
        if (o.left <= 0 || Math.hypot(o.x - x, o.y - y) > o.r + 26) continue;
        o.left -= Math.min(70, d);
        o.el.style.opacity = Math.max(0, o.left / tough) * 0.8 + 0.1;
        if (o.left <= 0) { o.el.remove(); a.good(o.x, o.y, 1, '亮'); }
      }
    };
    a.drag({ down: (x, y) => { s.x = x; s.y = y; a.put(cloth, x, y); }, move: rub });
    // 鍵盤：方向鍵移動，空白鍵連按擦
    a.tick((dt, real) => { const d = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)]; if (d[0] || d[1]) rub(clamp(s.x + d[0] * 420 * real, 20, 340), clamp(s.y + d[1] * 420 * real, 20, 280)); });
    a.key(' ', () => { const o = s.list.find((q) => q.left > 0); if (o) { rub(o.x - 20, o.y); s.x = o.x - 90; rub(o.x + 20, o.y); } });
  });

  /* ---- 睡覺 ---- */
  // 關掉正在響的鬧鐘。變化：會跳、三個輪流、按了又響、很小
  add('Z1', (a) => {
    const total = a.simple ? 3 : 5;
    const s = Object.assign(a.s, { list: [], on: 0 });
    a.need = total;
    const n = a.v === 1 ? 3 : 1;
    const size = a.v === 3 ? 66 : 88;
    const pic = '<svg viewBox="0 0 88 88"><path d="M16 22L30 10M72 22L58 10" stroke="#ff8f7d" stroke-width="9" stroke-linecap="round"/><circle cx="44" cy="48" r="32" fill="#ff8f7d"/><circle cx="44" cy="48" r="24" fill="#fff"/><path d="M44 32v17l12 7" stroke="#2a2320" stroke-width="5" fill="none"/></svg>';
    const place = (o) => { let p; let k = 0; do p = [a.int(60, 300), a.int(60, 240)]; while (k++ < 20 && Math.hypot(p[0] - o.x, p[1] - o.y) < 90); [o.x, o.y] = p; a.put(o.b, ...p); };
    for (let i = 0; i < n; i++) {
      const o = { x: n === 3 ? 70 + i * 110 : 180, y: 150 };
      o.b = a.btn({ x: o.x, y: o.y, w: size, cls: 'clock', html: pic + (n > 1 ? `<kbd>${i + 1}</kbd>` : ''), key: n > 1 ? String(i + 1) : ' ', label: '鬧鐘' }, () => {
        if (s.on !== i || s.wait) return a.bad(o.x, o.y - 50, '它沒在響');
        a.good(o.x, o.y - 50, 1, '安靜');
        s.wait = true; o.b.classList.remove('ring');
        a.after(a.v === 2 ? 0.32 : 0.14, () => { s.wait = false; s.on = n > 1 ? a.pick([0, 1, 2].filter((x) => x !== i)) : 0; if (n === 1) place(o); s.list[s.on].b.classList.add('ring'); SOUND.play('mini-last'); });
      });
      s.list.push(o);
    }
    s.on = n > 1 ? a.int(0, 2) : 0;
    s.list[s.on].b.classList.add('ring');
    if (a.v === 0) { let t = 0; a.tick((dt) => { t += dt; if (t > 0.95 && !s.wait) { t = 0; place(s.list[0]); } }); }
  });
  const sheep = '<svg viewBox="0 0 70 54"><path d="M22 40v12M46 40v12" stroke="#2a2320" stroke-width="5"/><ellipse cx="34" cy="28" rx="24" ry="17" fill="#fff"/><circle cx="58" cy="22" r="10" fill="#2a2320"/></svg>';
  // 羊跳過柵欄時點。變化：等速、忽快忽慢、連續兩隻、混進一隻教授
  add('Z2', (a) => {
    const total = a.simple ? 3 : 4;
    const s = Object.assign(a.s, { list: [], sent: 0 });
    a.need = total;
    a.svg('<path d="M0 250h360v50H0z" fill="#29513b"/><path d="M166 196v60M194 196v60M156 212h48M156 234h48" stroke="#e8dcc0" stroke-width="8"/><circle cx="312" cy="50" r="22" fill="#f6e7a8"/><path d="M40 50v.1M110 30v.1M210 60v.1M260 26v.1" stroke="#fff" stroke-width="5" stroke-linecap="round"/>');
    let next = 0;
    let k = 0;
    a.tap(() => {
      const o = s.list.find((x) => !x.done && Math.abs(x.x - 180) < 52);
      if (!o) return a.bad(180, 130, '還沒跳');
      o.done = true;
      if (o.prof) return a.bad(180, 110, '那不是羊');
      const off = Math.abs(o.x - 180);
      a.good(180, 110, off < 34 ? 1 : 0.6, `${++s.count || (s.count = 1)} 隻`);
    });
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total) {
        const prof = a.v === 3 && k === 1;
        k += 1;
        if (!prof) s.sent += 1;
        s.list.push({ x: -30, v: a.v === 1 ? a.num(210, 330) : 250, prof, el: a.el(`<div class="sheep">${prof ? '<svg viewBox="0 0 70 54"><circle cx="35" cy="26" r="20" fill="#f2c79e"/><path d="M15 22q2-20 20-20t20 20q-10-8-20-8t-20 8z" fill="#d8d8d2"/><circle cx="28" cy="28" r="3"/><circle cx="42" cy="28" r="3"/></svg>' : sheep}</div>`) });
        next = a.v === 2 ? (s.sent % 2 ? 0.52 : 1.15) : 0.88;
      }
      for (const o of s.list.slice()) {
        o.x += o.v * dt;
        const d = Math.abs(o.x - 180);
        a.put(o.el, o.x, 226 - (d < 80 ? Math.cos((d / 80) * (Math.PI / 2)) * 78 : 0));
        if (o.x > 400) { s.list.splice(s.list.indexOf(o), 1); o.el.remove(); if (!s.list.length && s.sent === total && a.got < a.need) { a.end(); return; } }
      }
    });
  });
  // 把訊息滑掉。變化：往哪邊都行、箭頭指定方向、很重的群組、越來越多
  add('Z3', (a) => {
    const total = a.simple ? 3 : 5;
    const s = Object.assign(a.s, { list: [], sent: 0, now: null });
    a.need = total;
    a.el('<div class="phonex"></div>');
    const names = a.prof ? ['研究室群組', '貼圖 +99', '教授：在嗎', '外送優惠', '系辦公告', '同學：睡了嗎'] : ['同學群組', '貼圖 +99', '系學會：缺人', '外送優惠', '系辦公告', '同學：睡了嗎'];
    const put = () => { const i = s.sent; s.sent += 1; const o = { x: 180, y: 0, dir: a.v === 1 ? (a.rng() < 0.5 ? -1 : 1) : 0, heavy: a.v === 2 && i % 2 }; o.el = a.el(`<div class="msg ${o.heavy ? 'heavy' : ''}">${o.dir < 0 ? '← ' : ''}${names[i % 6]}${o.dir > 0 ? ' →' : ''}</div>`); s.list.push(o); };
    for (let i = 0; i < Math.min(3, total); i++) put();
    const lay = () => s.list.forEach((o, i) => { o.y = 66 + i * 62; a.put(o.el, o.x, o.y); });
    lay();
    const off = (o, dir) => {
      if (!s.list.includes(o)) return;
      if (o.dir && o.dir !== dir) { o.x = 180; lay(); return a.bad(180, o.y, '另一邊'); }
      s.list.splice(s.list.indexOf(o), 1); o.el.remove(); a.good(180 + dir * 110, o.y, 1, '咻');
      if (s.sent < total) put();
      lay();
    };
    let sx = 0;
    a.drag({
      down: (x, y) => { s.now = s.list.find((o) => Math.abs(o.y - y) < 32); sx = x; return !!s.now; },
      move: (x) => { const o = s.now; if (!o || !s.list.includes(o)) return; o.x = 180 + (x - sx) * (o.heavy ? 0.6 : 1); lay(); if (Math.abs(o.x - 180) > 74) { s.now = null; off(o, Math.sign(o.x - 180)); } },
      up: () => { if (s.now) { s.now.x = 180; s.now = null; lay(); } }
    });
    a.key('ArrowLeft', () => s.list[0] && off(s.list[0], -1));
    a.key('ArrowRight', () => s.list[0] && off(s.list[0], 1));
  });
  // 趕走從雲裡冒出來的教授。變化：一個一個、兩個、混進羊、很快縮回去
  add('Z4', (a) => {
    const total = a.simple ? 3 : a.v === 2 ? 5 : 6;
    const s = Object.assign(a.s, { holes: [], sent: 0 });
    a.need = total;
    const prof = '<svg viewBox="0 0 80 80"><circle cx="40" cy="42" r="28" fill="#f2c79e"/><path d="M12 36q2-30 28-30t28 30q-12-12-28-12t-28 12z" fill="#d8d8d2"/><circle cx="31" cy="44" r="4"/><circle cx="49" cy="44" r="4"/><path d="M32 58h16" stroke="#2a2320" stroke-width="4"/></svg>';
    [[70, 80], [180, 80], [290, 80], [70, 210], [180, 210], [290, 210]].forEach(([x, y], i) => {
      const h = { x, y, t: 0, kind: '' };
      h.b = a.btn({ x, y, w: 100, cls: 'dream', html: `<span></span><kbd>${i + 1}</kbd>`, key: String(i + 1), label: `第 ${i + 1} 朵雲` }, () => {
        if (!h.kind) return a.bad(x, y - 40, '只是雲');
        const k = h.kind; h.kind = ''; draw(h);
        if (k === 'sheep') a.bad(x, y - 40, '咩？'); else a.good(x, y - 40, 1, '明天再說');
      });
      s.holes.push(h);
    });
    const draw = (h) => { h.b.querySelector('span').innerHTML = h.kind === 'prof' ? prof : h.kind ? sheep : ''; h.b.classList.toggle('up', !!h.kind); };
    let next = 0.1;
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total) {
        const free = a.shuffle(s.holes.filter((h) => !h.kind)).slice(0, a.v === 1 ? 2 : 1);
        for (const h of free) { if (s.sent >= total) break; h.kind = a.v === 2 && a.rng() < 0.35 ? 'sheep' : 'prof'; if (h.kind === 'prof') s.sent += 1; h.t = a.v === 3 ? 0.75 : 1.05; draw(h); }
        next = a.v === 1 ? 1.05 : a.v === 2 ? 0.44 : 0.6;
      }
      for (const h of s.holes) if (h.kind && (h.t -= dt) <= 0) { if (h.kind === 'prof') a.say(h.x, h.y - 40, '下週見', 'bad'); h.kind = ''; draw(h); }
      if (s.sent === total && s.holes.every((h) => !h.kind) && a.got < a.need) a.after(0.2, a.end);
    });
  });

  /* ---- 休閒 ---- */
  // 箭頭指到垃圾桶時投。變化：桶子位置不同、桶子會動、箭頭快、有風
  add('L1', (a) => {
    const total = a.simple ? 2 : 3;
    const s = Object.assign(a.s, { n: 0, deg: -50, dir: 1, bin: 180 });
    a.need = total;
    const bin = a.el('<div class="bin"></div>');
    const l = a.svg('<g class="ar"><path d="M0 0V-96" stroke="var(--copper)" stroke-width="7" stroke-dasharray="12 8"/><path d="M0-112l-12 20h24z" fill="var(--copper)"/></g>');
    const ar = l.querySelector('.ar');
    const ball = a.el('<div class="ball"></div>');
    const wind = a.v === 3 ? 24 : 0;
    if (wind) a.el('<b class="windx">風 →</b>');
    const next = () => { s.wait = false; s.bin = a.int(80, 280); s.vx = a.v === 1 ? (a.rng() < 0.5 ? -40 : 40) : 0; a.put(ball, 180, 264); };
    next();
    const land = () => 180 + Math.tan((s.deg * Math.PI) / 180) * 204 + wind;
    s.land = land;
    a.tap(() => {
      if (s.wait) return;
      s.wait = true; s.n += 1;
      const x = land();
      const off = Math.abs(x - s.bin);
      ball.style.transition = 'transform .25s'; a.put(ball, x, 62);
      if (off < 36) a.good(s.bin, 100, off < 24 ? 1 : 0.7, off < 24 ? '進！' : '擦邊'); else a.bad(clamp(x, 40, 320), 100, '撿回來');
      a.after(0.4, () => { ball.style.transition = ''; if (s.n >= total) a.end(); else next(); });
    });
    a.tick((dt) => {
      if (!s.wait) { s.deg += s.dir * dt * (a.v === 2 ? 74 : 56); if (s.deg > 34) s.dir = -1; if (s.deg < -34) s.dir = 1; s.bin = clamp(s.bin + s.vx * dt, 60, 300); if (s.bin <= 60 || s.bin >= 300) s.vx *= -1; }
      a.put(bin, s.bin, 62);
      ar.setAttribute('transform', `translate(180 250) rotate(${s.deg})`);
    });
  });
  // 讓逗貓棒跟著貓的目光。變化：左右、繞圈、會停頓、八字
  add('L2', (a) => {
    const s = Object.assign(a.s, { x: 180, y: 90, tx: 180, ty: 90, ok: 0, all: 0, p: 0 });
    a.need = 1;
    a.stay = true;
    const l = a.svg('<g class="cat2"><ellipse cx="180" cy="270" rx="62" ry="40" fill="#d59a5a"/><circle cx="180" cy="218" r="38" fill="#d59a5a"/><path d="M148 200l4-34 24 20zM212 200l-4-34-24 20z" fill="#d59a5a"/><circle cx="166" cy="214" r="9" fill="#fff"/><circle cx="194" cy="214" r="9" fill="#fff"/><circle class="e1" r="5"/><circle class="e2" r="5"/><path d="M174 230l6 5 6-5" stroke="#2a2320" stroke-width="3" fill="none"/></g><circle class="aim" r="44" fill="none" stroke="var(--money)" stroke-width="4" stroke-dasharray="10 8"/><path class="rod" stroke="#c9b98c" stroke-width="5" fill="none"/><circle class="toy" r="13" fill="var(--favor)"/>');
    const [e1, e2, aim, rod, toy] = ['.e1', '.e2', '.aim', '.rod', '.toy'].map((q) => l.querySelector(q));
    const set = (x, y) => { s.x = clamp(x, 14, 346); s.y = clamp(y, 14, 200); };
    a.drag({ down: set, move: set });
    a.tick((dt, real) => {
      const d = [(a.held('ArrowRight') ? 1 : 0) - (a.held('ArrowLeft') ? 1 : 0), (a.held('ArrowDown') ? 1 : 0) - (a.held('ArrowUp') ? 1 : 0)];
      if (d[0] || d[1]) set(s.x + d[0] * 260 * real, s.y + d[1] * 260 * real);
      s.p += dt * (a.v === 2 && Math.floor(s.p / 1.6) % 2 ? 0.45 : 1) * 1.35;
      const p = s.p;
      [s.tx, s.ty] = a.v === 1 ? [180 + Math.sin(p) * 100, 94 - Math.cos(p) * 42] : a.v === 3 ? [180 + Math.sin(p) * 116, 90 + Math.sin(p * 2) * 38] : [180 + Math.sin(p) * 118, 90];
      const near = Math.hypot(s.x - s.tx, s.y - s.ty) < 44;
      if (a.time() > 0.5) { s.all += real; if (near) s.ok += real; }
      aim.setAttribute('cx', s.tx); aim.setAttribute('cy', s.ty); aim.setAttribute('stroke', near ? 'var(--money)' : 'var(--insight)');
      toy.setAttribute('cx', s.x); toy.setAttribute('cy', s.y); rod.setAttribute('d', `M${s.x} ${s.y}Q${s.x + 40} 20 356 6`);
      const k = [(s.x - 180) / 60, (s.y - 214) / 60];
      e1.setAttribute('cx', 166 + k[0]); e1.setAttribute('cy', 214 + k[1]); e2.setAttribute('cx', 194 + k[0]); e2.setAttribute('cy', 214 + k[1]);
    });
    a.last = () => { a.got = clamp((s.ok / Math.max(0.1, s.all)) * 1.18, 0, 1); };
  });
  // 戳泡泡。變化：大小不同、會飄、有刺的不要戳、很快
  add('L3', (a) => {
    const total = a.simple ? 4 : 8;
    const s = Object.assign(a.s, { list: [], sent: 0 });
    a.need = total;
    let next = 0;
    a.tick((dt) => {
      next -= dt;
      if (next <= 0 && s.sent < total) {
        const spike = a.v === 2 && a.rng() < 0.28;
        if (!spike) s.sent += 1;
        const w = a.v === 0 ? a.int(54, 92) : 72;
        const o = { x: a.int(50, 310), y: 330, w, spike, p: a.num(0, 6) };
        o.b = a.btn({ x: o.x, y: o.y, w, cls: spike ? 'bubble spike' : 'bubble', html: spike ? '<b>刺</b>' : '', label: spike ? '有刺' : '泡泡' }, () => o.hit());
        o.hit = () => { if (!s.list.includes(o)) return; s.list.splice(s.list.indexOf(o), 1); o.b.remove(); if (spike) a.bad(o.x, o.y, '好痛'); else a.good(o.x, o.y, 1, '啵'); };
        s.list.push(o);
        next = 0.4;
      }
      for (const o of s.list.slice()) {
        o.y -= dt * (a.v === 3 ? 185 : 140);
        o.p += dt * 3;
        a.put(o.b, o.x + (a.v === 1 ? Math.sin(o.p) * 30 : 0), o.y);
        if (o.y < -40) { s.list.splice(s.list.indexOf(o), 1); o.b.remove(); }
      }
      if (s.sent === total && !s.list.length && a.got < a.need) a.end();
    });
    a.key(' ', () => { const o = s.list.filter((x) => !x.spike && x.y < 290).sort((x, y) => x.y - y.y)[0]; if (o) o.hit(); else a.bad(180, 150); });
  });
  // 按住往上、放開往下，保持在框裡。變化：框會動、陣風、框比較窄、忽上忽下
  add('L4', (a) => {
    const s = Object.assign(a.s, { y: 180, v: 0, on: false, zone: 130, h: a.v === 2 ? 76 : 100, ok: 0, all: 0, p: a.num(0, 6) });
    a.need = 1;
    a.stay = true;
    const l = a.svg('<path d="M0 262q90-20 180 0t180 0v40H0z" fill="#29513b"/><rect class="z" x="60" width="240" rx="14" fill="var(--money)" opacity=".28"/><path class="str" stroke="#fff" stroke-width="2" fill="none"/><g class="kite"><path d="M0-32l24 32-24 38-24-38z" fill="var(--copper)"/><path d="M0-32v70M-24 0h48" stroke="#1d1206" stroke-width="3"/></g>');
    const [z, str, kite] = ['.z', '.str', '.kite'].map((q) => l.querySelector(q));
    a.hold((on) => { s.on = on; });
    a.tick((dt, real) => {
      s.p += dt;
      s.zone = a.v === 0 ? 130 + Math.sin(s.p * 1.3) * 52 : a.v === 3 ? 130 + (Math.floor(s.p / 1.3) % 2 ? 48 : -40) * 1 : 130;
      const gust = a.v === 1 ? Math.sin(s.p * 4) * 170 : 0;
      s.v += ((s.on ? -330 : 300) + gust) * dt;
      s.v *= 1 - Math.min(1, dt * 2.2);
      s.y = clamp(s.y + s.v * dt, 24, 270);
      if (s.y <= 24 || s.y >= 270) s.v = 0;
      const near = Math.abs(s.y - s.zone) < s.h / 2 + 8;
      if (a.time() > 0.6) { s.all += real; if (near) s.ok += real; }
      z.setAttribute('y', s.zone - s.h / 2); z.setAttribute('height', s.h); z.setAttribute('fill', near ? 'var(--money)' : 'var(--insight)');
      kite.setAttribute('transform', `translate(180 ${s.y}) rotate(${clamp(s.v / 8, -20, 20)})`);
      str.setAttribute('d', `M180 ${s.y}Q150 ${s.y + 90} 40 290`);
    });
    a.last = () => { a.got = clamp((s.ok / Math.max(0.1, s.all)) * (a.v === 3 ? 1.6 : 1.15), 0, 1); };
  });

  /* ---- 花錢放鬆 ---- */
  // 爪子到娃娃正上方時按。變化：娃娃大小、娃娃會動、爪子快、三隻裡挑發光的
  add('F1', (a) => {
    const total = a.simple ? 1 : 2;
    const s = Object.assign(a.s, { n: 0, x: 40, dir: 1, tx: 180, y: 50 });
    a.need = total;
    const l = a.svg('<path d="M0 24h360" stroke="#c9b98c" stroke-width="8"/><g class="dolls"></g><g class="claw"><path d="M0-30V0" stroke="#d8d8d2" stroke-width="5"/><path d="M0 0l-22 14v22M0 0l22 14v22" stroke="#d8d8d2" stroke-width="7" fill="none" stroke-linejoin="round"/></g>');
    const [dolls, claw] = ['.dolls', '.claw'].map((q) => l.querySelector(q));
    const bear = (x, c, k) => `<g transform="translate(${x} 246) scale(${k})"><circle cx="-16" cy="-28" r="9" fill="${c}"/><circle cx="16" cy="-28" r="9" fill="${c}"/><circle cy="-14" r="22" fill="${c}"/><ellipse cy="18" rx="24" ry="22" fill="${c}"/><circle cx="-7" cy="-16" r="3"/><circle cx="7" cy="-16" r="3"/></g>`;
    const next = () => { s.wait = false; s.y = 50; s.tx = a.int(90, 280); s.vx = a.v === 1 ? 50 : 0; s.size = a.v === 0 ? [1, 0.8][s.n % 2] : 0.95; };
    next();
    a.tap(() => { if (!s.wait) { s.wait = true; s.drop = 1; } });
    a.tick((dt) => {
      if (!s.wait) { s.x += s.dir * dt * (a.v === 2 ? 240 : 180); if (s.x > 330) s.dir = -1; if (s.x < 30) s.dir = 1; }
      s.tx += s.vx * dt; if (s.tx < 70 || s.tx > 290) s.vx *= -1;
      if (s.drop === 1) { s.y += dt * 620; if (s.y > 190) { s.drop = 2; s.n += 1; const off = Math.abs(s.x - s.tx); s.got = off < 34; if (s.got) a.good(s.x, 150, off < 22 ? 1 : 0.7, '夾到了'); else a.bad(s.x, 150, '空氣'); } } else if (s.drop === 2) { s.y -= dt * 420; if (s.got) s.tx = s.x; if (s.y < 60) { s.drop = 0; if (s.n >= total + (a.got < s.n && s.n < 3 ? 1 : 0)) { a.end(); return; } next(); } }
      const up = s.drop === 2 && s.got ? 190 - s.y : 0;
      dolls.innerHTML = (a.v === 3 ? [s.tx - 90, s.tx + 90].filter((x) => x > 30 && x < 330).map((x) => bear(x, '#5d6a68', 0.8)).join('') : '') + `<g transform="translate(0 ${-up})">${bear(s.tx, 'var(--favor)', s.size)}</g>`;
      claw.setAttribute('transform', `translate(${s.x} ${s.y})`);
    });
  });
  // 刀子來回走，在等分的地方切。變化：切 2、3、4 份、從右邊來
  add('F2', (a) => {
    const parts = a.simple ? 2 : [3, 4, 3, 4][a.v];
    const s = Object.assign(a.s, { x: 0, dir: 1, cuts: [], left: Array.from({ length: parts - 1 }, (_, i) => (i + 1) / parts) });
    a.need = parts - 1;
    const rate = [0.42, 0.42, 0.56, 0.5][a.v];
    if (a.v === 2) { s.x = 1; s.dir = -1; }
    const l = a.svg(`<rect x="40" y="130" width="280" height="96" rx="12" fill="#f3d9b1"/><rect x="40" y="120" width="280" height="34" rx="12" fill="#f4a9b8"/>${[60, 120, 180, 240, 300].map((x) => `<circle cx="${x}" cy="114" r="9" fill="#d9434e"/>`).join('')}<g class="cut"></g><g class="kn"><path d="M-6-60h12v44l-6 12-6-12z" fill="#e6eceb"/><path d="M-6-90h12v30H-6z" fill="#6b4a32"/></g><text x="180" y="272" text-anchor="middle" font-size="26" font-weight="700" fill="#fff">切成 ${parts} 份</text>`);
    const [cut, kn] = ['.cut', '.kn'].map((q) => l.querySelector(q));
    a.tap(() => {
      if (!s.left.length) return;
      const to = s.left.reduce((p, q) => (Math.abs(q - s.x) < Math.abs(p - s.x) ? q : p));
      const off = Math.abs(to - s.x);
      if (off > 0.13) return a.bad(40 + s.x * 280, 90, '太偏');
      s.left.splice(s.left.indexOf(to), 1);
      cut.innerHTML += `<path d="M${40 + s.x * 280} 118v110" stroke="#7b4b2a" stroke-width="5"/>`;
      a.good(40 + s.x * 280, 90, off < 0.045 ? 1 : 0.6, off < 0.045 ? '一樣大' : '差不多');
      if (!s.left.length && a.got < a.need) a.after(0.25, a.end);
    });
    a.tick((dt) => { s.x += s.dir * dt * rate; if (s.x > 1) { s.x = 1; s.dir = -1; } if (s.x < 0) { s.x = 0; s.dir = 1; } kn.setAttribute('transform', `translate(${40 + s.x * 280} 128)`); });
  });
  // 上下滑動對準音高。變化：四段旋律
  add('F3', (a) => {
    const tune = [[2, 1, 3, 2, 0], [0, 1, 2, 3, 2], [3, 1, 3, 1, 2], [1, 3, 0, 2, 3]][a.v];
    const yOf = (n) => 230 - n * 56;
    const s = Object.assign(a.s, { y: 150, x: 0, ok: 0, all: 0, want: 150 });
    a.need = 1;
    a.stay = true;
    const l = a.svg(`${[0, 1, 2, 3].map((n) => `<path d="M0 ${yOf(n)}h360" stroke="#fff" opacity=".12" stroke-width="3"/>`).join('')}<g class="bars">${tune.map((n, i) => `<rect x="${i * 130}" y="${yOf(n) - 14}" width="118" height="28" rx="14" fill="var(--sanity)"/>`).join('')}</g><path d="M90 20v250" stroke="var(--copper)" stroke-width="3" stroke-dasharray="8 8"/><circle class="me2" cx="90" r="16" fill="var(--copper)" stroke="#fff" stroke-width="4"/>`);
    const [bars, me] = ['.bars', '.me2'].map((q) => l.querySelector(q));
    const set = (x, y) => { s.y = clamp(y, 30, 260); };
    a.drag({ down: set, move: set });
    a.key('ArrowUp', () => set(0, s.y - 56)); a.key('ArrowDown', () => set(0, s.y + 56));
    const v = 130 / (0.92 / 1);
    a.tick((dt, real) => {
      s.x += dt * v;
      const i = Math.floor((s.x - 60) / 130);
      const n = tune[i];
      bars.setAttribute('transform', `translate(${150 - s.x} 0)`);
      if (n !== undefined) { s.want = yOf(n); s.all += real; const into = s.x - 60 - i * 130; if (Math.abs(s.y - s.want) < 30 || into < 26) s.ok += real; if (Math.floor(s.p || -1) !== i) { s.p = i; SOUND.tone && SOUND.play('mini-last'); } } else if (i < 0) s.want = yOf(tune[0]); else { a.last(); a.end(); return; }
      me.setAttribute('cy', s.y);
      me.setAttribute('fill', Math.abs(s.y - s.want) < 30 ? 'var(--money)' : 'var(--insight)');
    });
    a.last = () => { a.got = clamp((s.ok / Math.max(0.1, s.all)) * 1.05, 0, 1); };
  });
  // 肉變成剛好的顏色時撈起來。變化：一片一片、一起下、熟得快慢不同、會漂
  add('F4', (a) => {
    const total = a.simple ? 2 : 4;
    const s = Object.assign(a.s, { list: [] });
    a.need = total;
    a.svg('<ellipse cx="180" cy="160" rx="166" ry="124" fill="#5b2a1e"/><ellipse cx="180" cy="154" rx="150" ry="108" fill="#c4572f"/><path d="M110 120q10-12 20 0t20 0M210 200q10-12 20 0t20 0" stroke="#e98a55" stroke-width="5" fill="none"/>');
    const spots = a.shuffle([[100, 110], [250, 104], [110, 206], [246, 204]]);
    for (let i = 0; i < total; i++) {
      const o = { x: spots[i][0], y: spots[i][1], t: 0, at: a.v === 1 ? i * 0.35 : i * 0.62, rate: a.v === 2 ? a.num(0.45, 0.85) : 0.62, i };
      o.b = a.btn({ x: o.x, y: o.y, w: 92, h: 70, cls: 'meat', html: `<kbd>${i + 1}</kbd>`, key: String(i + 1), label: `第 ${i + 1} 片肉` }, () => {
        if (o.done || o.t <= 0) return;
        o.done = true; o.b.remove();
        if (o.t < 0.5) a.bad(o.x, o.y, '還是生的'); else if (o.t > 1) a.bad(o.x, o.y, '像橡皮'); else a.good(o.x, o.y, 1, '剛好');
      });
      o.b.style.visibility = 'hidden';
      s.list.push(o);
    }
    a.tick((dt) => {
      for (const o of s.list) {
        if (o.done) continue;
        if (o.at > 0) { o.at -= dt; continue; }
        o.b.style.visibility = '';
        o.t += dt * o.rate;
        o.b.style.background = o.t < 0.5 ? '#e0525f' : o.t <= 1 ? '#c98a62' : '#5d5148';
        o.b.classList.toggle('ready', o.t >= 0.5 && o.t <= 1);
        if (a.v === 3) a.put(o.b, o.x + Math.sin(o.t * 6 + o.i) * 16, o.y);
        if (o.t > 1.35) { o.done = true; o.b.remove(); a.say(o.x, o.y, '煮不見了', 'bad'); }
      }
      if (s.list.every((o) => o.done) && a.got < a.need) a.end();
    });
  });

  const set = (key, value) => { settings[key] = value; MINI.store.set('grad-sim-acts', settings); };
  return { add, play, stop, pause, resume, fit, defs, best, settings, set, actionOf, now: () => run, nameOf: (id) => T.acts[id][0], iconOf: (id) => icon(actionOf(id), 'big') };
})();
