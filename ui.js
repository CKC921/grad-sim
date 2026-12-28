/* 畫面與時間控制。只呼叫 GS_CORE 的公開函式，不自己改遊戲數值。 */
(function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const EVENTS = globalThis.GS_EVENTS;
  const K = globalThis.GS_CORE;
  const SCENES = globalThis.GS_SCENES;
  const GUIDE = globalThis.GS_TUTORIAL;
  const PROFESSOR = globalThis.GS_PROFESSOR;
  const VIEW = globalThis.GS_VIEW;
  const SOUND = globalThis.GS_SOUND;
  const MINI = globalThis.GS_MINI;
  const MTEXT = globalThis.GS_MINI_TEXT;
  const ALBUM = globalThis.GS_ALBUM;
  const ACTS = globalThis.GS_ACTS;
  const SHOW = globalThis.GS_SHOW;
  const DECOR = globalThis.GS_DECOR;
  const { icon, hearts, battery, pot } = globalThis.GS_ICONS;
  const $ = (id) => document.getElementById(id);

  const MONTH_MS = 6000; // 1× 一個月幾毫秒
  const SPEEDS = [1, 2, 4, 8];
  const CARDS = {
    student: '學生證', status: '狀態', skills: '研究能力', log: '碩班紀錄',
    plan: '生活配置', delta: '上個月的變化', oral: '畢業關卡', wallet: '荷包', people: '身邊的人'
  };
  const BAR_STATS = ['sanity', 'stress', 'favor'];
  const SKILLS = ['lit', 'exp', 'insight'];

  let game = null;
  let player = { name: '小研' };
  let origin = null; // 這一局的開局選擇，再玩一次時可以沿用
  let playing = false; // 只有自動前進時有意義
  let speed = 1;
  let confirm = false; // 自動前進時，剛選完課要先等玩家看過配置
  let at = 0; // 生活配置裡選到第幾格
  let onCourse = false; // 玩家自己點了修課格。沒有點過就不會選到，免得誤翹課
  let timer = 0;
  let shown = null; // 畫面上目前的數值，動畫從這裡開始
  let loggedCount = 0;
  let sceneKey = '';
  let modal = null; // null 或視窗種類，'guide' 是新手引導
  let modalKeys = null; // 目前視窗的鍵盤處理

  // 前進方式：step 逐月確認、auto 自動前進。記住玩家上次的選擇，存不了就用預設
  const MODE_KEY = 'grad-sim-mode';
  const MODES = { step: '逐月確認', auto: '自動前進' };
  let mode = 'step';
  try { mode = localStorage.getItem(MODE_KEY) === 'auto' ? 'auto' : 'step'; } catch (e) { /* 存不了就算了 */ }

  /* 最近 3 場看過的事件和電話，讓下一場比較不會重複。存不了就算了。
   * 指定種子和展示模式不讀也不寫，結果才能重現 */
  const RECENT_KEY = 'grad-sim-recent';
  let older = null; // 之前幾場 [[id, …], …]，由近到遠。null 是這一局不記
  function loadRecent() {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY));
      return Array.isArray(list) ? list.filter(Array.isArray).slice(0, C.recentRate.length) : [];
    } catch (e) { return []; }
  }
  const recentMap = (list) => list.reduceRight((o, ids, i) => { ids.forEach((id) => { o[id] = i + 1; }); return o; }, {});
  function saveRecent() {
    const now = older && Object.keys(game.seenEvents);
    if (!now || !now.length) return;
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([now].concat(older).slice(0, C.recentRate.length))); } catch (e) { /* 存不了就算了 */ }
  }
  // 最近幾場玩過的小遊戲，照順序記，下一場先挑沒玩過的
  const MINIS_KEY = 'grad-sim-minis-recent';
  const loadMinis = () => { const x = MINI.store.get(MINIS_KEY, []); return Array.isArray(x) ? x.filter(Array.isArray).slice(0, C.mini.recent) : []; };
  function saveMinis() {
    const now = game.mini.played.filter((x) => x.grade !== 'skip').map((x) => x.id);
    if (older && now.length) MINI.store.set(MINIS_KEY, [now].concat(loadMinis()).slice(0, C.mini.recent));
  }

  // 小動作也一樣，記最近幾場
  const ACTS_KEY = 'grad-sim-acts-recent';
  const loadActs = () => { const x = MINI.store.get(ACTS_KEY, []); return Array.isArray(x) ? x.filter(Array.isArray).slice(0, C.acts.recent) : []; };
  let oldActs = []; // 這一局之前的紀錄
  function saveActs() {
    if (older) MINI.store.set(ACTS_KEY, [[...new Set(game.acts.played.map((x) => x.id))]].concat(oldActs).slice(0, C.acts.recent));
  }

  /* ---------------- 格式 ---------------- */
  const num = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US').replace('-', '−');
  const signed = (n) => (n > 0 ? '+' : '') + num(n);
  const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const calendar = K.calendarOf;
  const ORDER = ['progress', 'sanity', 'stress', 'favor', 'money', 'loan', 'lit', 'exp', 'insight', 'social', 'grade', 'slots'];

  // 圖示＋數字。short 是不寫名稱，滑鼠移上去看得到
  const chip = (k, text, short) => `<span class="c-${k}" title="${T.stats[k]}">${icon(k)}${short ? `<span class="sr">${T.stats[k]}</span>` : `${T.stats[k]} `}${text}</span>`;
  function fx(delta, short) {
    return ORDER.filter((k) => delta && delta[k]).map((k) => chip(k, signed(delta[k]) + (k === 'slots' ? ' 格' : ''), short)).join('');
  }

  // 選擇前只給方向，不給數字
  const BIG = { progress: 3, sanity: 12, stress: 10, favor: 5, money: 5000, loan: 1, lit: 4, exp: 4, insight: 5, social: 5, grade: 10, slots: 2 };
  function arrows(k, v) {
    return (v > 0 ? '↑' : '↓').repeat(Math.abs(v) >= BIG[k] ? 2 : 1);
  }
  const shows = (k) => k !== 'favor' || !game || game.prof; // 還沒有教授就不提好感度
  function hints(option, text) {
    if (text && text.hint) return `<span class="plain">${text.hint}</span>`;
    if (option.outcomes) {
      const keys = ORDER.filter((k) => shows(k) && option.outcomes.some((o) => o.effects[k]));
      return '<span class="plain">看運氣</span>' + keys.map((k) => {
        const signs = [...new Set(option.outcomes.map((o) => o.effects[k]).filter(Boolean).map((v) => (v > 0 ? '↑' : '↓')))];
        return chip(k, signs.join('或'));
      }).join('');
    }
    const e = option.effects || {};
    return ORDER.filter((k) => shows(k) && e[k]).map((k) => chip(k, arrows(k, e[k]))).join('');
  }

  /* ---------------- 畫面切換 ---------------- */
  function show(screen) {
    for (const id of ['title-screen', 'opening-screen', 'practice-screen', 'play-screen', 'end-screen']) $(id).hidden = id !== screen;
  }

  function showTitle() {
    show('title-screen');
    $('title-screen').innerHTML = `
      <div class="cover">
        <p class="kind">碩士論文（撰寫中）</p>
        <h1>碩士生模擬器</h1>
        <p>${C.time.ontimeMonth} 個月內畢業算準時，最多拖到第 ${C.time.maxMonth} 個月。怎麼過，你決定。</p>
        <p class="kind">指導教授：已讀，尚未回覆</p>
      </div>
      <div class="view-pick" role="group" aria-label="${T.view.ask}"><span>${T.view.ask}</span>${viewButtons()}</div>
      <div class="title-foot"><button class="btn primary big" id="enter">報到</button><button class="btn big" id="practice">${MTEXT.room.title}</button><button class="btn big" id="album">${MTEXT.album.title}</button></div>
      <p class="version">${C.version}</p>`;
    wireView($('title-screen'));
    $('practice').onclick = () => showPractice();
    $('album').onclick = () => { show('practice-screen'); ALBUM.start($('practice-screen'), showTitle); };
    $('enter').onclick = () => (GUIDE.wants('map') ? GUIDE.map(showOpening) : showOpening());
  }

  function showPractice(o) {
    show('practice-screen');
    globalThis.GS_PRACTICE.start($('practice-screen'), showTitle, o);
  }

  /* ---------------- 電腦版和手機版：開頭和選單都能切換，不動到進度 ---------------- */
  const viewButtons = () => ['desktop', 'mobile'].map((id) => `<button class="btn" data-pick data-view="${id}" aria-pressed="${VIEW.get() === id}">${T.view[id]}</button>`).join('');
  function wireView(box) {
    const list = box.querySelectorAll('[data-view]');
    list.forEach((b) => {
      b.onclick = () => {
        VIEW.set(b.dataset.view);
        list.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      };
    });
  }

  function showOpening() {
    show('opening-screen');
    globalThis.GS_OPENING.start($('opening-screen'), startGame);
  }

  function startGame(o) {
    origin = o;
    player = { name: o.name, mode: o.mode };
    older = o.game || o.seed !== undefined ? null : loadRecent();
    oldActs = older ? loadActs() : [];
    choice = { month: 0 };
    staged = null;
    passed = '';
    game = o.game || K.createGame({ recentActs: oldActs, recent: recentMap(older || []), recentMinis: older ? loadMinis() : [], background: o.background, living: o.living, field: o.field, seed: o.seed, prof: o.prof, gender: o.gender });
    K.setMinis(game, !MINI.settings.off);
    closePop();
    setText();
    shown = null;
    loggedCount = 0;
    heard.log = game.log.length;
    staged = game.replay;
    $('toast').hidden = true;
    sceneKey = '';
    speed = 1;
    confirm = false;
    at = 0;
    onCourse = false;
    closeModal();
    showTab('plan');
    show('play-screen');
    buildStatic();
    render(false);
    if (game.pending) openProfessor(begin); // 有些領域開學前就要找好教授
    else begin();
  }

  // 文字跟著領域和教授類型換。看舊紀錄時，用當時的教授狀態
  const setText = (month) => globalThis.GS_SET_TEXT(game.field, game.prof && (month === undefined || month >= game.prof.month) ? game.prof.type : 'none', game);

  function begin() {
    setPlaying(true);
    if (!game.month) go(); // 第一個月一定是開學，直接選課
  }

  /* ---------------- 展示模式：參數說明在 demo.js ---------------- */
  function startDemo(o) {
    const g = globalThis.GS_DEMO.build(o);
    if (!g) return showTitle();
    if (g.seed !== o.seed) console.info(`種子 ${o.seed} 到不了這個畫面，改用種子 ${g.seed}`);
    startGame({ background: o.background, living: o.living, field: o.field, gender: o.gender, name: '小研', mode: 'custom', prof: o.prof, game: g, demo: true });
    delete origin.game; // 再玩一次時從頭開始
    if (o.jobs) showEnding(true);
  }

  /* ---------------- 新手引導：進行中時間停住 ---------------- */
  const pair = (key, on, text) => `<button class="btn" data-pick data-mini="${key}" data-on="${on}" aria-pressed="${!!MINI.settings[key] === on}">${MTEXT.menu[text]}</button>`;
  // 「？」：圖解小百科，最後一頁是設定
  function openMenu() {
    if (modal || !game || game.over) return;
    openModal('menu', '', (e) => { if (e.key === 'Escape') $('ok').click(); });
    const end = GUIDE.wiki($('modal').querySelector('.box'), { field: game.field, set: settingsHtml(), wire: wireSettings, onClose: () => { end(); resume(); }, onReplay: () => { end(); closeModal(); replayGuide(); } });
  }
  const settingsHtml = () => `<div class="pick-row"><b>${T.view.title}</b><div class="view-pick">${viewButtons()}</div></div>
      <div class="pick-row"><b>${MTEXT.menu.title}</b><div class="view-pick">${pair('off', false, 'on')}${pair('off', true, 'off')}</div></div>
      <div class="pick-row"><b></b><div class="view-pick">${pair('slow', false, 'normal')}${pair('slow', true, 'slow')}</div></div>
      <div class="pick-row"><b>小動作</b><div class="view-pick">${[false, true].map((v) => `<button class="btn" data-pick data-auto="${v}" aria-pressed="${ACTS.settings.auto === v}">${v ? '全部自動' : '親自上場'}</button>`).join('')}</div></div>`;
  function wireSettings() {
    wireView($('modal'));
    const list = $('modal').querySelectorAll('[data-mini]');
    list.forEach((b) => {
      b.onclick = () => {
        MINI.set(b.dataset.mini, b.dataset.on === 'true');
        K.setMinis(game, !MINI.settings.off);
        list.forEach((x) => x.setAttribute('aria-pressed', String(String(MINI.settings[x.dataset.mini]) === x.dataset.on)));
      };
    });
    $('modal').querySelectorAll('[data-auto]').forEach((b) => {
      b.onclick = () => {
        ACTS.set('auto', b.dataset.auto === 'true');
        choice = { month: 0 };
        $('modal').querySelectorAll('[data-auto]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      };
    });
  }

  // 重看教學：只有說明，不會動到目前的配置
  function replayGuide() {
    if (modal || !game || game.over) return;
    openModal('guide', '');
    $('modal').hidden = true;
    GUIDE.again(resume);
  }

  /* ---------------- 時間 ---------------- */
  function setPlaying(on) {
    playing = on;
    $('play').textContent = on ? '暫停' : '繼續';
    schedule();
    renderPlan(); // 配置卡上的按鈕要和頂部一致
  }

  function setMode(id) {
    mode = id;
    try { localStorage.setItem(MODE_KEY, id); } catch (e) { /* 存不了就算了 */ }
    drawMode();
    if (game) {
      setPlaying(true);
    }
  }
  function drawMode() {
    $('modes').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
    $('play').hidden = $('speeds').hidden = mode !== 'auto';
  }

  const canRun = () => game && !game.over && !game.pending && !modal && !$('play-screen').hidden;
  const autoRunning = () => mode === 'auto' && playing && !confirm && canRun();
  const planAsked = () => !!(game && game.pending && game.pending.type === 'plan');

  function schedule() {
    clearTimeout(timer);
    renderPads();
    if (autoRunning()) timer = setTimeout(go, MONTH_MS / speed);
  }

  // 照目前的配置過這個月。配置有問題時，按第二次才算確認
  function passMonth() {
    confirm = false;
    onCourse = false;
    if (planAsked()) K.decide(game, 'apply', { plan: game.plan, skips: skipsNow() });
    else K.advance(game);
  }
  const blocked = () => planAsked() && K.planIssues(game).some((x) => x.must);

  function go() {
    if (modal || !game || game.over) return;
    if (game.pending && !planAsked()) openChoice();
    else if (!blocked()) {
      passMonth();
      afterStep();
    }
  }

  // 照目前配置跑到下一個需要抉擇的時候
  function skip() {
    if (modal || !game || game.over) return;
    if (game.pending && !planAsked()) openChoice();
    else if (!blocked()) {
      do { K.setHand(game, null); passMonth(); } while (!game.pending && !game.over); // 快轉的月份都自動過
      staged = game.replay;
      afterStep();
    }
  }

  // 每次前進或做完抉擇之後，決定接下來要做什麼
  const heard = { log: 0 };
  function tellNews() {
    const news = game.log.slice(heard.log).filter((e) => (e.kind === 'people' && e.id.startsWith('help_')) || (e.kind === 'note' && String(e.id).startsWith('up_')) || e.kind === 'quest');
    heard.log = game.log.length;
    const gift = news.some((e) => e.kind === 'quest') && game.quest ? game.quest.gift : null;
    if (gift && !origin.demo) DECOR.add(gift);
    $('toast').hidden = !news.length;
    if (!news.length || game.over) { $('toast').hidden = true; return; }
    $('toast').innerHTML = news.slice(0, 2).map((e) => (e.kind === 'quest' ? `<div class="unbox">${gift ? DECOR.pic(gift) : icon('goal')}<p><b>${fill(T.questUi.done, { name: T.quests[e.id][0] })}</b><br>${gift ? fill(T.questUi.open, { name: DECOR.LIST[gift][0] }) + DECOR.LIST[gift][1] : ''}</p></div>` : e.kind === 'note' ? `<div class="up">${SCENES.professorPic(game.prof.type)}<p>${T.notes[e.id]}</p></div>`
      : `<div>${crewPic(e.who, 'good')}<p><b>${T.crew[e.who].help}</b><br>${fill(T.crew[e.who].helpNote, { title: e.data ? EVENTS[e.data.event].title : '' })}</p></div>`)).join('');
    SOUND.play(news.some((e) => e.kind !== 'people') ? 'mini-perfect' : 'good');
    clearTimeout(heard.timer);
    heard.timer = setTimeout(() => { $('toast').hidden = true; }, 5000);
  }

  function afterStep() {
    if (game.pending && game.pending.type === 'act') return openAct(game.pending);
    if (game.replay && game.replay !== staged) { // 這個月剛過完，先演一遍再更新畫面
      staged = game.replay;
      if (canStage()) return playMonth(game.replay, afterStep);
    }
    if (game.slowDown && speed !== 1) setSpeed(1);
    saveRecent();
    saveMinis();
    render(true);
    tellNews();
    if (game.month === C.time.ontimeMonth + 1 && !game.running && !game.pending && !game.over) SOUND.cue('overtime');
    if (game.over) {
      clearTimeout(timer);
      setTimeout(() => (K.canApply(game) && passed !== 'oral' ? (passed = 'oral', game.mini.played.some((x) => x.id === 'C4' && x.month === game.month) || !MINI.settings.off ? SHOW.party($('stage'), showEnding) : SHOW.boss($('stage'), 'oral', game.prof.type, () => SHOW.party($('stage'), showEnding))) : showEnding()), 700); // 留一點時間看最後的數值變化
    } else if (game.pending && !planAsked()) openChoice();
    else coach();
  }

  /* ---------------- 新手教學：停下來等玩家時才出現 ---------------- */
  let touched = false; // 第一個月照著點時，有沒有真的點過格子
  function coach() {
    if (modal || game.over || GUIDE.isOff()) return schedule();
    const done = () => { if (modal === 'guide') modal = null; if (!game.pending || planAsked()) { renderPlan(); schedule(); } };
    if (GUIDE.wants('first') && K.handState(game) === 'ok') {
      if (mode === 'auto') setMode('step');
      const cells = cellsNow();
      const slot = Math.max(0, cells[at] && cells[at] !== 'course' && cells[at] !== 'sleep' ? at : cells.findIndex((a) => a !== 'course' && a !== 'sleep'));
      const hands = cells.map((a, i) => i).filter((i) => i !== slot && K.canHand(cells[i]) && !(game.hand && game.hand.i === i));
      touched = false;
      const from = game.month;
      clearTimeout(timer);
      return GUIDE.first({
        slot, action: 'sleep', hand: hands.length ? hands[0] : null, touched: () => touched, at: () => at,
        cell: (i) => cellsNow()[i], handNow: () => (game.hand ? game.hand.i : null), left: () => game.month !== from || !!game.pending && !planAsked() || !!modal
      }, done);
    }
    const list = GUIDE.pending(game);
    if (!list.length) return schedule();
    modal = 'guide';
    clearTimeout(timer);
    renderPlan();
    GUIDE.run(list, done);
  }

  /* ---------------- 親自上場 ---------------- */
  let choice = { month: 0 }; // 這個月選了哪一格 { month, i }，i 是 null 代表這個月自動
  let staged = null; // 已經演過的月份
  let passed = ''; // 已經登場過的關卡
  // 沒有特別選的時候，先幫忙選一格
  function syncHand(cells) {
    const month = K.actingMonth(game);
    if (K.handState(game) !== 'ok' || game.over) { game.hand = null; return; }
    if (choice.month !== month) {
      const auto = ACTS.settings.auto || mode === 'auto' || ($('play-screen').dataset.hand === 'off');
      const ok = cells.map((a, i) => i).filter((i) => K.canHand(cells[i]));
      choice = { month, i: auto || !ok.length ? null : K.suggestHand(game, cells), auto, mine: false };
    }
    if (choice.i !== null && !K.canHand(cells[choice.i])) { // 那一格改成修課或空著，換下一格
      const next = cells.findIndex((a) => K.canHand(a));
      if (next < 0) { game.hand = null; return; }
      choice.i = next;
    }
    K.setHand(game, choice.i);
  }
  function pickHand(i) {
    if (!canEdit()) return;
    choice = { month: K.actingMonth(game), i: choice.i === i ? null : i, mine: true };
    edited();
  }
  function handsHtml(cells, edit) {
    const state = K.handState(game);
    if (state === 'rest') return '';
    if (state === 'mini') return `<div class="hands"><p>${icon('goal')}${T.hand.mini}</p></div>`;
    return `<div class="hands">${cells.map((a, i) => {
      const on = game.hand && game.hand.i === i;
      return `<button data-hand="${i}" data-f="h${i}" aria-pressed="${!!on}" aria-label="第 ${i + 1} 格${T.hand.on}" ${edit && K.canHand(a) ? '' : 'disabled'}>${on ? (C.acts.free.includes(a) ? '上場中' : `上場中 ${T.hand.cost}`) : T.hand.on}</button>`;
    }).join('')}</div>`;
  }

  function openAct(p) {
    openModal('act-box', '');
    const s = game.stats;
    ACTS.play($('modal').querySelector('.box'), {
      id: p.id, seed: p.seed, v: p.v, level: p.level, field: game.field, streak: game.acts.streak, simple: GUIDE.once('act'),
      tired: s.sanity < C.sanityRate[0].min, tense: s.stress > C.stress.warn, prof: !!game.prof,
      onDone(grade) {
        if (game.pending !== p) return;
        K.decide(game, grade);
        saveActs();
        closeModal();
        afterStep();
      }
    });
  }

  // 過月動畫：每格亮一下、數字飛到指標，最後喊出組合技。全部 2 秒內，點一下就跳到結果
  const canStage = () => mode === 'step' && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden && !game.resting && (!VIEW.isMobile() || $('play-screen').dataset.tab === 'plan');
  function flyTarget(k) {
    return [...document.querySelectorAll(`#m-bar [data-info="${k}"], #stat-${k} .num, ${k === 'progress' ? '#oral .num' : k === 'money' ? '#wallet .num' : '#none'}`)].find((e) => e.getBoundingClientRect().width > 0);
  }
  function playMonth(r, done) {
    clearTimeout(timer);
    closePop();
    modal = 'replay';
    const stage = $('stage');
    const base = stage.getBoundingClientRect();
    const k = VIEW.isMobile() ? 1 : base.width / 1920;
    const at_ = (el) => { const b = el.getBoundingClientRect(); return [(b.left + b.width / 2 - base.left) / k, (b.top + b.height / 2 - base.top) / k]; };
    const slots = [...$('plan').querySelectorAll('.slot')];
    const extra = [];
    const timers = [];
    const put = (cls, html, x, y) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px'; stage.append(e); extra.push(e); return e; };
    const fly = (fxs, x, y) => Object.keys(fxs).filter((id) => Math.abs(fxs[id]) >= 0.5 || id === 'progress').slice(0, 3).forEach((id, i) => {
      const e = put('flyer c-' + id, icon(id) + signed(fxs[id]), x - 50, y - 60 - i * (VIEW.isMobile() ? 26 : 44));
      const to = flyTarget(id);
      if (!to) return;
      const [tx, ty] = at_(to);
      e.animate([{ transform: 'none', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1, offset: 0.5 }, { transform: `translate(${tx - x}px,${ty - y + 60 + i * 44}px) scale(.6)`, opacity: 0.2 }], { duration: 760, easing: 'ease-in', fill: 'forwards' });
    });
    let t = 0;
    const later = (f, ms) => { timers.push(setTimeout(f, t)); t += ms; };
    const used = [];
    const order = r.cells.map((c) => { const b = slots.find((s) => !used.includes(s) && s.dataset.a === c.id) || slots.find((s) => !used.includes(s)); used.push(b); return [c, b]; });
    for (const [c, b] of order) later(() => {
      slots.forEach((s) => s.classList.remove('playing'));
      b.classList.add('playing', 'played');
      const [x, y] = at_(b);
      fly(c.fx, x, y);
      SOUND.play('card');
      if (c.luck === 'smooth' || c.luck === 'stuck') { const e = put('shout' + (c.luck === 'stuck' ? ' bad' : ''), T.hand[c.luck], x, y + (VIEW.isMobile() ? 30 : 46)); setTimeout(() => e.remove(), 620); }
    }, 290);
    for (const c of r.combos) later(() => {
      extra.filter((e) => e.classList.contains('shout')).forEach((e) => e.remove());
      const [x, y] = at_($('plan'));
      const known = ALBUM.seen.combos.includes(c.id);
      put('shout', `${T.combos[c.id][0]}！<small>${known ? T.combos[c.id][1] : '新招式！收進圖鑑'}</small>`, x, y - (VIEW.isMobile() ? 20 : 60));
      SOUND.play('mini-good');
      if (!origin.demo) ALBUM.combo(c.id);
    }, 470);
    const end = () => {
      if (modal !== 'replay') return;
      timers.forEach(clearTimeout);
      extra.forEach((e) => e.remove());
      document.removeEventListener('pointerdown', end, true);
      document.removeEventListener('keydown', key, true);
      if (!origin.demo) r.combos.forEach((c) => ALBUM.combo(c.id));
      modal = null;
      done();
    };
    const key = (e) => { if (e.key !== 'Tab' && !e.repeat) { e.preventDefault(); e.stopPropagation(); end(); } };
    timers.push(setTimeout(end, t + 180));
    setTimeout(() => { if (modal === 'replay') { document.addEventListener('pointerdown', end, true); document.addEventListener('keydown', key, true); } }, 120); // 同一下點擊不算
  }

  /* ---------------- 本月狀況 ---------------- */
  let cardMonth = -1;
  function renderCard() {
    const m = K.actingMonth(game);
    const id = game.over ? null : K.cardId(game, m);
    const box = $('month-card');
    box.hidden = !id;
    $('scene').classList.toggle('half', !!id);
    if (!id) { box.innerHTML = ''; cardMonth = m; return; }
    if (cardMonth === m && box.dataset.id === id) return;
    box.dataset.id = id;
    box.innerHTML = SHOW.card(id);
    box.classList.remove('flip');
    if (cardMonth !== m) { void box.offsetWidth; box.classList.add('flip'); }
    cardMonth = m;
  }
  $('month-card').onclick = (e) => { const id = $('month-card').dataset.id; pop(() => `<h2>${T.cards[id][0]}</h2><p>${T.cards[id][1]}</p><p class="fx">${SHOW.effectHtml(id)}</p><p>${T.cardNote}</p>`, e.currentTarget); };

  function setSpeed(n) {
    speed = n;
    $('speeds').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === n)));
    schedule();
  }

  /* ---------------- 主畫面 ---------------- */
  function buildStatic() {
    document.querySelectorAll('.card[data-card]').forEach((card) => {
      if (card.querySelector('.cap')) return;
      const fixed = card.dataset.card === 'student'; // 學生證不收合
      const cap = document.createElement(fixed ? 'div' : 'button');
      cap.className = 'cap' + (fixed ? ' fixed' : '');
      cap.textContent = CARDS[card.dataset.card];
      if (!fixed) {
        cap.setAttribute('aria-expanded', 'true');
        cap.title = '收合或展開';
        cap.onclick = () => cap.setAttribute('aria-expanded', String(!card.classList.toggle('closed')));
      }
      card.prepend(cap);
    });
    $('status').innerHTML = BAR_STATS.map((k) => `
      <div class="stat c-${k}" id="stat-${k}">
        <button class="gauge" data-info="${k}" aria-label="${T.stats[k]}，看說明">${k === 'favor' ? icon('favor') : ''}</button>
        <div class="head"><button data-info="${k}">${T.stats[k]}</button><span class="extra"></span><span class="num"></span></div>
        <div class="bar"><div class="fill"></div>${k === 'favor' ? `<div class="mark" style="left:${C.oral.favor}%"></div>` : ''}</div>
        <small></small>
      </div>`).join('');
    $('skills').innerHTML = SKILLS.map((k) => `
      <button class="skill c-${k}" id="stat-${k}" data-info="${k}">${icon(k)}<span>${T.stats[k]}</span><div class="bar"><div class="fill"></div></div><b class="num"></b></button>`).join('');
    const at = [C.milestones.topic.cap, C.milestones.midterm.cap, C.oral.progress];
    $('oral').innerHTML = `<button class="road c-progress" data-info="progress" aria-label="${T.stats.progress}，看說明"><div class="bar"><div class="fill"></div></div>${['topic', 'midterm', 'oral'].map((id, i) => `<i class="flag" data-gate="${id}" style="--at:${at[i] / 100}"></i>`).join('')}<b class="num"></b></button><div class="gate"></div>`;
    $('wallet').innerHTML = `
      <div class="total"><button class="c-money" data-info="money" aria-label="存款，看說明">${icon('money')}</button><span class="num"></span><button class="btn small" id="detail" aria-expanded="false">明細</button><button class="btn small" id="shop" hidden>開店</button></div>
      <div class="flow"></div>`;
    $('log').innerHTML = '';
    $('log').classList.remove('all');
    if (!$('log-all')) {
      const more = document.createElement('button');
      more.id = 'log-all';
      more.className = 'btn small';
      more.textContent = '全部';
      more.onclick = () => { more.textContent = $('log').classList.toggle('all') ? '看重點' : '全部'; };
      document.querySelector('[data-card="log"]').append(more);
    }
    $('log-all').textContent = '全部';
    const talk = document.createElement('button');
    talk.id = 'talk';
    talk.className = 'btn small';
    talk.textContent = '找人聊聊';
    talk.onclick = () => {
      if (modal || !K.canAskHelp(game)) return;
      K.askHelp(game);
      openChoice();
    };
    $('stat-stress').querySelector('.extra').append(talk);
    $('shop').onclick = askShop;
    $('detail').onclick = (e) => pop(moneyHtml, e.currentTarget);
  }

  /* ---------------- 小卡片：說明、明細、身邊的人都用這一個。點旁邊或按 Esc 關掉 ---------------- */
  let popNow = null; // { html 產生內容的函式, from 從哪個元素打開, wire }
  function pop(html, from, wire) {
    const same = popNow && popNow.key && popNow.key === from.dataset.pop;
    closePop();
    if (same) return;
    popNow = { html, from, wire, key: from.dataset.pop || from.id || '', box: from.getBoundingClientRect() };
    drawPop();
  }
  function closePop() {
    popNow = null;
    $('pop').hidden = true;
  }
  function drawPop() {
    if (!popNow) return;
    const p = $('pop');
    p.hidden = false;
    p.innerHTML = popNow.html() + '<button class="btn small pop-close">關閉</button>';
    p.querySelector('.pop-close').onclick = closePop;
    if (popNow.wire) popNow.wire(p);
    if (VIEW.isMobile()) { p.style.left = p.style.top = ''; return; }
    const stage = $('stage').getBoundingClientRect();
    const k = stage.width / 1920;
    const r = popNow.box;
    const [x, y, w] = [(r.left - stage.left) / k, (r.top - stage.top) / k, r.width / k];
    const left = x + w + 16 + p.offsetWidth < 1900 ? x + w + 16 : x - p.offsetWidth - 16;
    p.style.left = Math.max(20, left) + 'px';
    p.style.top = Math.max(20, Math.min(y - 20, 1060 - p.offsetHeight)) + 'px';
  }
  document.addEventListener('pointerdown', (e) => { if (popNow && !e.target.closest('#pop') && !popNow.from.contains(e.target)) closePop(); });

  // 「這是什麼、有什麼影響、怎麼提高」。數字從 config 帶入
  const INFO = {
    topic: C.milestones.topic.cap, midterm: C.milestones.midterm.cap, progress: C.oral.progress, favor: C.oral.favor,
    tired: C.sanityRate[0].min, weary: C.extraStress.lowSanityBelow, hint: C.stress.hint, credits: C.course.credits, per: C.course.creditsPer, gpa: C.gpa.max, papers: C.actions.read.papers
  };
  function infoHtml(k) {
    const x = T.info[k];
    const name = k === 'gpa' ? '歷年 GPA' : k === 'credits' ? '學分' : k === 'papers' ? '文獻存量' : T.stats[k];
    return `<h2 class="c-${k}">${icon(k === 'gpa' ? 'grade' : k)}${name}</h2><dl class="info"><dt>這是什麼</dt><dd>${x[0]}</dd><dt>有什麼影響</dt><dd>${fill(x[1], INFO)}</dd><dt>怎麼提高</dt><dd>${fill(x[2], INFO)}</dd></dl>${k === 'gpa' ? gpaHtml() : ''}`.replace('怎麼提高', k === 'stress' ? '怎麼降低' : '怎麼提高');
  }
  $('play-screen').addEventListener('click', (e) => {
    const b = e.target.closest('[data-info]');
    if (b && game) pop(() => infoHtml(b.dataset.info), b);
  });

  // 同時有好幾個數值變動時，只播一個代表的音效
  let hush = false; // 求助相關的結果不播
  function soundOf(was, now) {
    const d = (k) => now[k] - was[k];
    const mood = d('progress') * 2 + d('favor') + d('lit') + d('exp') + d('insight') + d('social') + d('sanity') * 0.5 - d('stress') * 0.8;
    if (d('money') >= 5000) SOUND.cue('money');
    else if (Math.abs(mood) >= 1) SOUND.cue(mood > 0 ? 'up' : 'down');
  }

  function render(animate) {
    setText();
    const s = game.stats;
    if (animate && shown && !hush) soundOf(shown, s);
    hush = false;
    const m = monthNow();
    $('month-label').textContent = `${game.resting ? '休養中' : ['碩一', '碩二', '碩三'][K.yearOf(m)]}　第 ${m} 個月（${calendar(m)} 月）${vacation(m)}`;
    renderStudent();
    renderGoal();
    for (const k of BAR_STATS.concat(SKILLS)) {
      const box = $('stat-' + k);
      if (k === 'favor' && !game.prof) {
        box.querySelector('.fill').style.width = 0;
        box.querySelector('.num').textContent = '—';
        continue;
      }
      box.querySelector('.fill').style.width = s[k] + '%';
      const low = isLow(k);
      box.classList.toggle('low', low);
      if (k === 'sanity') box.querySelector('.gauge').innerHTML = battery(s[k], low);
      if (k === 'stress') box.querySelector('.gauge').innerHTML = pot(s[k], low);
      change(box, box.querySelector('.num'), k, animate, BAR_STATS.includes(k));
    }
    renderStress();
    renderOral(animate);
    renderWallet(animate);
    renderDelta();
    renderCard();
    renderPlan();
    renderPeople();
    renderOngoing();
    renderScene();
    renderLog(animate);
    renderPads();
    renderBar();
    drawPop();
    shown = Object.assign({}, s);
  }
  const isLow = (k) => (k === 'sanity' && game.stats.sanity < C.alerts.sanity + 10) || (k === 'stress' && game.stats.stress >= C.stress.warn);

  /* 現在的目標：一行字，由急到緩 */
  const profGoal = () => { const n = K.profMonth(game); return n > 0 ? fill(T.goals.prof, { n }) : T.goals.profNow; }; // 開學前就要選的領域沒有月份可以寫
  function goalText() {
    const t = T.goals;
    if (game.resting) return t.rest;
    if (game.broke) return t.broke;
    const g = K.gateOf(game);
    const of = (id) => g.list.find((x) => x.id === id) || { ok: true, left: 0 };
    if (!game.prof) return profGoal();
    if (!g.full) return fill(t.fill, { cap: g.cap, n: num(of('progress').left) });
    for (const k of ['favor', 'credits']) if (!of(k).ok) return fill(t[k], { n: num(of(k).left) });
    if (!of('month').ok) return fill(t.wait, { m: of('month').need, n: of('month').left, gate: T.gates[g.id] });
    return g.id === 'oral' ? t.oral : fill(t.ready, { gate: T.gates[g.id] });
  }
  const questChip = () => {
    const q = K.questState(game);
    return q ? `<small class="quest${q.done ? ' done' : ''}">${T.questUi.row}：${q.done ? T.quests[q.id][0] + ' ✓' : fill(T.questUi.chip, { name: T.quests[q.id][0], a: q.n, b: q.need })}</small>` : '';
  };
  function renderGoal() {
    $('goal').innerHTML = `${icon('goal')}<b>目標</b><span>${goalText()}</span>${questChip()}`;
  }

  /* ---------------- 手機版：上方狀態列、三個分頁、下方按鈕 ---------------- */
  const TABS = { plan: '配置', status: '狀態', log: '紀錄' };
  function showTab(id) {
    $('play-screen').dataset.tab = id;
    $('m-tabs').innerHTML = Object.keys(TABS).map((k) => `<button data-tab="${k}" aria-pressed="${k === id}">${TABS[k]}</button>`).join('');
    $('m-tabs').querySelectorAll('button').forEach((b) => { b.onclick = () => showTab(b.dataset.tab); });
    document.querySelector('.board').scrollTop = 0;
  }
  // 教學要指的東西在哪一頁
  VIEW.reveal = (target) => {
    if (!VIEW.isMobile()) return;
    const el = document.querySelector(target);
    // 一頁一頁翻，翻到看得見它為止
    for (const id of Object.keys(TABS)) { showTab(id); if (el.getClientRects().length) break; }
    el.scrollIntoView({ block: 'start' });
  };
  function renderBar() {
    const s = game.stats;
    const m = monthNow();
    const cell = (k, name) => {
      const none = k === 'favor' && !game.prof;
      return `<button data-info="${k}" data-pop="m-${k}" class="c-${k}${isLow(k) ? ' low' : ''}"><span>${icon(k)}${name}</span><b>${none ? '—' : num(Math.round(s[k]))}</b>${k === 'money' ? '' : `<div class="bar"><div class="fill" style="width:${none ? 0 : s[k]}%"></div></div>`}</button>`;
    };
    $('m-bar').innerHTML = `<p><b>${game.resting ? '休養中' : ['碩一', '碩二', '碩三'][K.yearOf(m)]}　第 ${m} 個月</b>（${calendar(m)} 月）${vacation(m)}</p>
      <button class="btn" id="m-help" aria-label="選單">？</button>
      <div class="m-stats">${cell('sanity', '精神')}${cell('stress', '壓力')}${cell('favor', '好感')}${cell('money', '存款')}</div>
      <p class="m-goal">${icon('goal')}${goalText()}${questChip()}</p>`;
    $('m-help').onclick = openMenu;
  }
  // 下方按鈕跟配置卡上的是同一個
  function renderFoot() {
    const b = $('go');
    $('m-go').textContent = b.textContent;
    $('m-go').disabled = b.disabled;
  }

  const vacation = (m) => { const s = K.seasonOf(m); return s.id === 'winter' || s.id === 'summer' ? T.seasons[s.id] : ''; };

  // 正在過的月份：上個月結束後，畫面就換到下個月
  const monthNow = () => (game.running || game.over ? game.month : game.month + 1);

  // 上個月從頭到尾的變化，只列有變動的
  function renderDelta() {
    const [a, b] = game.history.slice(-2);
    const cap = document.querySelector('[data-card="delta"] .cap');
    cap.textContent = b ? `${calendar(b.month)} 月的變化` : '上個月的變化';
    if (!b) {
      $('delta').innerHTML = '<p>過完第一個月才有</p>';
      return;
    }
    const keys = ['progress', 'sanity', 'stress', 'favor', 'money', 'social', 'lit', 'exp', 'insight', 'credits'];
    const list = keys.filter((k) => a[k] !== null && b[k] !== null && b[k] !== a[k]).map((k) => {
      const d = Math.round((b[k] - a[k]) * 10) / 10;
      const good = k === 'stress' ? d < 0 : d > 0;
      return `<li class="c-${k}" title="${k === 'credits' ? '學分' : T.stats[k]}">${icon(k)}<span>${k === 'credits' ? '學分' : T.stats[k]}</span><b class="${good ? 'good' : 'bad'}">${signed(d)}</b></li>`;
    });
    $('delta').innerHTML = list.length ? `<ul class="${list.length > 5 ? 'many' : ''}">${list.join('')}</ul>` : '<p>什麼都沒變。這也是一種研究結果。</p>';
  }

  // 壓力分階段提示，並在需要時露出求助按鈕
  function renderStress() {
    const v = game.stats.stress;
    const level = game.resting ? 'rest' : v >= C.stress.urgent ? 'urgent' : v >= C.stress.warn ? 'warn' : v >= C.stress.hint ? 'hint' : '';
    $('stat-stress').querySelector('small').textContent = level ? T.stressNotes[level] : '';
    $('stat-sanity').querySelector('.extra').textContent = isLow('sanity') ? T.statNotes.sanity : '';
    $('stat-favor').querySelector('small').textContent = game.prof ? '' : T.profs.none;
    $('talk').hidden = !K.canAskHelp(game);
  }

  // 數字跳動加上浮字
  function change(box, el, k, animate, float) {
    const now = game.stats[k];
    const was = animate && shown ? shown[k] : now;
    box.classList.remove('hit');
    if (was === now) {
      el.token = (el.token || 0) + 1;
      el.textContent = num(now);
      return;
    }
    tween(el, was, now);
    void box.offsetWidth; // 讓連續兩次變化都能重播動畫
    box.classList.add('hit');
    if (float) addFloat(box, k, now - was);
  }

  function addFloat(box, k, d) {
    box.querySelectorAll('.float').forEach((f) => f.remove());
    const f = document.createElement('span');
    f.className = 'float c-' + k;
    f.textContent = signed(d);
    box.appendChild(f);
    setTimeout(() => f.remove(), 1950);
  }

  function tween(el, from, to) {
    const token = (el.token = (el.token || 0) + 1);
    const time = Math.min(800, (MONTH_MS / speed) * 0.8);
    const start = performance.now();
    const step = (now) => {
      if (el.token !== token) return;
      const t = Math.min(1, Math.max(0, (now - start) / time));
      const v = from + (to - from) * (1 - Math.pow(1 - t, 3));
      el.textContent = num(Math.abs(to - from) > 100 ? Math.round(v) : v);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    // 視窗在背景時 requestAnimationFrame 會停，用計時器確保停在正確數字
    setTimeout(() => { if (el.token === token) { el.token += 1; el.textContent = num(to); } }, time + 60);
  }

  // 主角的表情跟著精神和壓力變
  function moodNow() {
    const s = game.stats;
    if (s.sanity < 20) return 'empty';
    if (s.stress >= C.stress.warn) return 'tense';
    if (s.sanity < 40) return 'tired';
    if (s.sanity >= 75 && s.stress < 30) return 'great';
    return s.sanity >= 60 && s.stress < C.stress.hint ? 'good' : 'plain';
  }
  function renderStudent() {
    $('student').innerHTML = `
      <button class="photo" data-pop="me" aria-label="我的資料">${SCENES.avatar(moodNow(), game.gender)}</button>
      <div><b>${esc(player.name)}</b>
        <button data-info="gpa" id="gpa">${icon('grade')}<span>GPA</span><b>${gpaText(K.gpaOf(game))}</b></button>
        <button data-info="credits">${icon('credits')}<span>學分</span><b>${game.credits}/${C.course.credits}</b></button></div>`;
    $('student').querySelector('.photo').onclick = (e) => pop(meHtml, e.currentTarget);
  }
  const meHtml = () => `<h2>${esc(player.name)}</h2><dl class="info"><dt>領域</dt><dd>${T.fields[game.field].name}</dd><dt>背景</dt><dd>${T.backgrounds[game.background].name}</dd><dt>居住</dt><dd>${T.livings[game.living].name}</dd>${game.semester ? `<dt>修課</dt><dd>${game.semester.courses} 門</dd>` : ''}</dl>`;

  const gpaText = (n) => (n === null || n === undefined ? '—' : n.toFixed(2));
  // 各學期的成績
  function gpaHtml() {
    const row = (x) => `<tr><td>${T.terms[x.start]}</td><td>${x.courses} 門${x.failed ? `，被當 ${x.failed}` : ''}</td><td>${num(x.grade)} 分</td><td><b>${gpaText(x.gpa)}</b></td></tr>`;
    return game.grades.length ? `<table>${game.grades.map(row).join('')}</table>` : '<p>第一次期末考後才有成績</p>';
  }

  /* 三道關卡：進度條上的鎖頭，和現在這一關還缺什麼 */
  function condText(x) {
    const t = T.gates;
    if (x.id === 'month') return (x.need === C.milestones.topic.month ? t.winter : fill(t.month, { n: x.need })) + (x.ok ? '' : fill(t.left, { n: x.left }));
    return fill(t[x.id], { n: x.need }) + (x.ok || x.id === 'prof' ? '' : fill(t.short, { n: num(x.left) }));
  }
  function renderOral(animate) {
    const s = game.stats;
    const g = K.gateOf(game);
    const box = $('oral');
    box.querySelector('.fill').style.width = s.progress + '%';
    const road = box.querySelector('.road');
    change(road, road.querySelector('.num'), 'progress', animate, true);
    const order = ['topic', 'midterm', 'oral'];
    box.querySelectorAll('.flag').forEach((f) => {
      const done = order.indexOf(f.dataset.gate) < order.indexOf(g.id);
      const now = f.dataset.gate === g.id;
      f.className = `flag${done ? ' done' : now ? ' now' : ''}${now && g.full ? ' full' : ''}`;
      f.innerHTML = icon(done ? 'ok' : now && g.list.every((x) => x.ok) ? 'open' : 'lock');
    });
    const cond = (x) => `<li class="${x.ok ? 'ok' : ''}">${icon(x.ok ? 'ok' : 'no')}${condText(x)}</li>`;
    const later = g.id === 'oral' ? '' : `<p>${T.gates.oral}還要 <span class="c-favor">${icon('favor')}${C.oral.favor}</span> <span class="c-lit">${icon('credits')}${C.course.credits}</span></p>`;
    box.querySelector('.gate').innerHTML = `<b>${T.gates[g.id]}</b><ul>${g.list.map(cond).join('')}</ul>${later}`;
  }

  function runwayText(f) {
    if (f.runway === Infinity) return f.net < 0 ? '存款變少後，家裡會恢復匯錢' : '收支打平以上';
    return `還能撐約 ${f.runway < 10 ? num(f.runway) : Math.round(f.runway)} 個月`;
  }

  function renderWallet(animate) {
    const f = K.finance(game);
    const gap = K.runwayGap(game); // 歸零過一次，要撐到下次開學才安全
    const low = f.runway < C.money.lowRunway || !!gap;
    const total = $('wallet').querySelector('.total');
    const n = total.querySelector('.num');
    n.classList.toggle('warn', low);
    n.classList.toggle('long', game.stats.money >= 1000000); // 中了頭獎，數字變長
    change(total, n, 'money', animate, true);
    const loan = K.loanTotal(game);
    $('wallet').querySelector('.flow').innerHTML = `<span>每月 <b class="${f.net < 0 ? 'warn' : ''}">${signed(f.net)}</b></span>${loan ? `<span class="c-loan">${icon('loan')}學貸 <b>${num(loan)}</b></span>` : ''}
      ${f.net < 0 || game.broke || gap ? `<b class="wide ${low ? 'warn' : ''}">${game.broke ? '回正前，每月至少 2 格打工' : gap ? `還能撐 ${num(gap.left)} 個月，離開學 ${gap.next} 個月` : runwayText(f)}</b>` : ''}`;
    $('shop').hidden = !K.canOpenShop(game);
  }

  function moneyHtml() {
    const f = K.finance(game);
    const grant = K.grantFor(game);
    const row = (x, sign) => `<dt>${T.moneyItems[x.id]}</dt><dd>${x.paused ? T.homePaused : sign + num(x.amount)}</dd>`;
    const own = C.backgrounds[game.background];
    return `<h2 class="c-money">${icon('money')}每月收支</h2><dl class="sums">${f.income.map((x) => row(x, '+')).join('')}${f.costs.map((x) => row(x, '−')).join('')}
      <dt class="sum">淨額</dt><dd class="sum">${signed(f.net)}</dd></dl>
      <p>${f.income[0].id === 'aid' ? T.aidNote : T.stipendNote}${game.covered ? T.phone.lotto.wallet : ''}${f.paused ? fill(T.homePausedNote, { stop: num(own.homeStop) }) : ''}</p>
      <p>${!own.tuition ? '學雜費全額減免。' : own.noLoan ? `學雜費每學期 ${num(own.tuition)}，開學時直接繳。` : `學雜費每學期 ${num(own.tuition)}，可以自己繳或貸款，在學期間不用還。`}${K.loanTotal(game) ? `目前貸款：學雜費 ${num(game.studentLoan)}，生活費 ${num(game.livingLoan)}。` : ''}${grant.need ? `家境獎學金每學期 ${num(grant.need)}。` : ''}成績 ${C.course.grade.merit} 分以上，下學期可申請 ${num(C.money.meritGrant)}。</p>
      <p>開飲料店：存款扣掉學貸 ${num(Math.max(0, game.stats.money - K.loanTotal(game)))}/${num(C.shop.money)}，打工 ${game.tally.cells.work}/${C.shop.workCells} 格。</p>`;
  }

  // 這個月的變化從哪裡來。每一直行加起來等於合計
  function explainHtml() {
    const cells = K.monthPlan(game, K.actingMonth(game));
    const { delta, rows } = K.explain(game, cells);
    const name = (r) => (T.actions[r.id] ? T.actions[r.id].name + (r.n > 1 ? ` ×${r.n}` : '') : sourceName(r.id));
    return `<h2>這個月全部加起來</h2><ul class="rows">${rows.map((r) => `<li><b>${name(r)}</b><div class="fx">${fx(r.fx, true)}</div></li>`).join('')}
      <li class="sum"><b>合計</b><div class="fx">${fx(delta, true)}</div></li></ul><p>做研究看手氣，這裡用平均估算。</p>`;
  }
  const sourceName = (id) => (id === 'trip' && game.holiday ? T.seasons[game.holiday.id] : id === 'prof' && game.prof ? T.profs[game.prof.type].name
    : id === 'living' ? T.livings[game.living].name : id === 'background' ? T.backgrounds[game.background].name : fill(T.sources[id], { year: ['碩一', '碩二', '碩三'][K.yearOf(monthNow())] }));

  const ALERT_NOTES = { sanity: '精神過低，建議放睡覺', money: '快沒錢了，建議放打工', pace: '進度落後，建議放研究', favor: '好感度會不夠口試，建議放 meeting' };

  const gradeText = () => {
    const k = K.gradeState(game);
    return `<span class="grade ${k}">${T.grades[k]}（${num(game.semester.grade)} 分）</span>`;
  };

  function planNote() {
    if (game.resting) return '休養中，配置會在回來後繼續';
    if (game.tired) return '精神歸零，這個月至少 2 格補眠，按下後再選要換哪幾格';
    if (game.broke) return '存款歸零，每月至少 2 格打工';
    if (game.busy.length) return `這個月會占用 ${game.busy.length} 格：${game.busy.map(busyText).join('、')}`;
    if (game.prof && K.gateId(game) !== 'oral' && K.gateOf(game).full && cellsNow().includes('research')) return T.gates.full;
    const alert = K.activeAlerts(game)[0];
    if (alert === 'money2') {
      const gap = K.runwayGap(game);
      return `存款還能撐約 ${num(gap.left)} 個月，離開學 ${gap.next} 個月。再歸零就要休學`;
    }
    if (alert) return ALERT_NOTES[alert];
    if (K.trainingAt(game, K.actingMonth(game))) return '這個月要訓練學弟妹，會佔 1 格，按下後再選讓出哪一格';
    const exam = K.examOf(game, K.actingMonth(game));
    if (exam) return `${T.choices.exam[exam].title}，成績${gradeText()}`;
    if (!game.prof) return '還沒有教授，進度會很慢';
    if (game.semester) return `修 ${game.semester.courses} 門，成績${gradeText()}`;
    return '';
  }

  // 占用格子的原因
  function busyText(from) {
    const option = from.type === 'event' ? EVENTS[from.id].options[+from.key] : T.choices[from.type].options[from.key];
    return option.busy;
  }
  const reasonText = (item) => (item.id === 'busy' ? T.occupy.busy.replace('{what}', busyText(item.from)) : T.occupy[item.id]);
  const shortReason = (item) => (item.id === 'busy' ? busyText(item.from) : { broke: '打工', exam: '準備考試', exhausted: '補眠', training: '帶學弟妹' }[item.id]);

  /* ---------------- 生活配置：直接在主畫面改，改了就算數 ---------------- */
  const skipsNow = () => (game.skips && game.skips.month === K.actingMonth(game) ? Object.assign({}, game.skips.cells) : {});
  // 有別的抉擇在等、或正在休養時不能改
  const canEdit = () => K.canEditPlan(game) && (!modal || modal === 'guide');

  const unusable = (id) => (id === 'treat' && !!game.broke) || K.locked(game, id);

  function assign(id) {
    if (!canEdit() || unusable(id)) return;
    leaveCourse();
    const plan = game.plan.slice();
    const skips = skipsNow();
    if (plan[at] === 'course') skips[at] = id;
    else plan[at] = id;
    K.setPlan(game, plan, skips);
    // 跳到下一個要安排的格子，不會自動跳到修課格
    if (plan.includes(null)) at = plan.indexOf(null);
    else do at = (at + 1) % plan.length; while (plan[at] === 'course');
    onCourse = false;
    edited();
  }
  // 選到修課格，但不是玩家自己點的，就換到第一個不是修課的格子
  function leaveCourse() {
    if (!onCourse && game.plan[at] === 'course') at = Math.max(0, game.plan.findIndex((a) => a !== 'course'));
  }
  function pickSlot(i) {
    if (!canEdit()) return;
    touched = true;
    at = i;
    onCourse = game.plan[i] === 'course';
    const skips = skipsNow();
    if (skips[i]) { // 再點一次翹掉的課，就恢復上課
      delete skips[i];
      K.setPlan(game, game.plan, skips);
    }
    edited();
  }
  // 自動前進時，動手改配置就先暫停
  function edited() {
    if (autoRunning()) setPlaying(false);
    renderWallet(false);
    renderPlan();
  }

  // 配置下方的一行字，由急到緩
  function planLine(cells) {
    const issues = K.planIssues(game, cells);
    const skips = Object.keys(skipsNow()).length;
    const cash = issues.find((x) => x.id.startsWith('cash'));
    if (issues.some((x) => x.must)) return [fill(T.planIssues.empty, issues.find((x) => x.must)), true];
    if (skips) return [skipText(skips), true];
    if (game.plan[at] === 'course' && !modal) return ['這格是修課，換掉就算翹課，成績會下降', true];
    if (cash) return [fill(T.planIssues[cash.id], { after: num(cash.after) }), true];
    const note = planNote();
    return [note, game.tired || game.broke || K.activeAlerts(game).length || note.includes('grade fail')];
  }

  const OPENING = { prof: '找教授', semester: '開學', winter: '放寒假', summer: '放暑假' };
  function goLabel(cells) {
    if (game.pending && !planAsked()) return '回到抉擇';
    if (mode === 'auto' && !confirm && !game.pending) return playing ? '暫停' : '繼續';
    if (K.openingNext(game)) return OPENING[K.openingNext(game)];
    if (Object.keys(skipsNow()).length) return '翹課並過這個月';
    return planAsked() && cells.every(Boolean) ? '就這樣過' : '過這個月';
  }

  const cellsNow = () => K.monthPlan(game, K.actingMonth(game));
  // 天使教授：這個月的配置會讓自主加還是減
  function autoText(cells) {
    if (!game.prof || game.prof.type !== 'angel' || game.resting) return '';
    const n = K.skillGain(game, cells, K.actingMonth(game));
    return n ? `　<b class="${n > 0 ? 'c-money' : 'warn'}">${T.profSkill.angel.name} ${signed(n)}</b>` : '';
  }

  function renderPlan() {
    const card = document.querySelector('[data-card="plan"]');
    const focus = document.activeElement && card.contains(document.activeElement) && document.activeElement.dataset.f;
    const skips = skipsNow();
    const cells = K.monthPlan(game, K.actingMonth(game));
    const edit = canEdit();
    const ready = edit && (confirm || planAsked() || (mode === 'step' && canRun()));
    card.classList.toggle('ready', !!ready);
    if (at >= cells.length || (cells.includes(null) && cells[at])) at = Math.max(0, cells.indexOf(null));
    if (!edit) onCourse = false;
    leaveCourse();
    syncHand(cells);
    const off = game.resting && !game.over; // 休養中不看配置，空著的格子回來後再補
    const card_ = game.resting || game.over ? null : K.cardId(game, K.actingMonth(game));
    const combos = !off && cells.every(Boolean) ? K.combosOf(game, cells) : [];
    const [line, warn] = game.resting ? [planNote(), false] : planLine(cells);
    const label = goLabel(cells);
    const full = game.prof && K.gateId(game) !== 'oral' && K.gateOf(game).full;
    const others = cells.filter((a, i) => i !== at); // 選到的這格換成某個行動時，實際會有的效果
    $('plan').innerHTML = `
      ${combos.length ? `<p class="combo-hint">${combos.map((id) => `<span>⚡${ALBUM.seen.combos.includes(id) ? T.combos[id][0] : '？？？'}</span>`).join('')}</p>` : ''}
      <div class="slots">${cells.map((a, i) => {
        if (off) return `<button class="slot off" data-f="s${i}" data-i="${i}" disabled>${icon('sleep')}休養中</button>`;
        const note = !a ? '<em>待安排</em>' : skips[i] ? '<em>翹課，再點取消</em>' : '';
        return `<button class="slot${!a || skips[i] ? ' bad' : a === 'course' ? ' locked' : ''}" data-f="s${i}" data-i="${i}" data-a="${skips[i] || a || ''}" aria-pressed="${edit && i === at}" ${edit ? '' : 'disabled'}>${a ? icon(a) + T.actions[a].name : '空著'}${note}</button>`;
      }).join('')}</div>
      ${handsHtml(cells, edit)}
      <div class="line"><p class="${warn ? 'warn' : ''}">${line}</p><span><button data-info="papers">${icon('papers')}存量 ${game.papers}</button>${autoText(cells)}</span></div>
      <div class="acts">${K.FREE.map((id, i) => {
        const stuck = full && id === 'research';
        return `<div class="act-box"><button class="act${stuck ? ' stuck' : ''}" data-f="a${i}" data-id="${id}" ${!edit || unusable(id) ? 'disabled' : ''}>${icon(id, 'big')}<b><i>${i + 1} </i>${T.actions[id].name}</b><div class="fx">${K.locked(game, id) ? `<span class="plain">${T.profs.locked}</span>` : stuck ? `<span class="warn">${icon('lock')}${T.gates.pass}</span>` : fx(K.nextCell(game, others.filter(Boolean), id), true)}</div></button><button class="tip-dot" data-act="${id}" data-pop="act-${id}" aria-label="${T.actions[id].name}的說明">i</button>${card_ ? SHOW.mark(card_, id) : ''}</div>`;
      }).join('')}
        <button class="btn primary" id="go" data-f="go" ${K.goOff(game) ? 'disabled' : ''}>${label}</button></div>
      <div class="forecast"><span>${game.resting ? '好好休息，其他的之後再說' : '這個月全部加起來'}</span><div class="fx">${game.resting ? '' : fx(K.forecast(game, cells), true)}</div>${game.resting ? '' : '<button class="btn small" id="explain">明細</button>'}${game.resting || K.handState(game) !== 'ok' ? '' : `<button class="btn small" id="auto-month" data-f="auto" aria-pressed="${choice.i === null}" ${edit ? '' : 'disabled'}>${T.hand.auto}</button>`}</div>`;
    $('plan').querySelectorAll('.tip-dot').forEach((b) => {
      const id = b.dataset.act;
      b.onclick = () => pop(() => `<h2>${icon(id)}${T.actions[id].name}</h2><p>${T.actions[id].note}</p><p>${T.actions[id].more}</p><div class="fx">${fx(K.nextCell(game, others.filter(Boolean), id))}</div>`, b);
    });
    if ($('explain')) $('explain').onclick = (e) => pop(explainHtml, e.currentTarget);
    $('plan').querySelectorAll('.slot').forEach((b) => { b.onclick = () => pickSlot(+b.dataset.i); });
    $('plan').querySelectorAll('[data-hand]').forEach((b) => { b.onclick = () => pickHand(+b.dataset.hand); });
    if ($('auto-month')) $('auto-month').onclick = () => pickHand(choice.i === null ? Math.max(0, cells.findIndex((a) => K.canHand(a))) : choice.i);
    $('plan').querySelectorAll('.act').forEach((b) => { b.onclick = () => assign(b.dataset.id); });
    $('go').onclick = () => {
      if (mode === 'auto' && !confirm && !game.pending) setPlaying(!playing);
      else go();
      renderPlan();
    };
    renderFoot();
    if (focus) {
      const b = $('plan').querySelector(`[data-f="${focus}"]`);
      if (b && !b.disabled) b.focus({ preventScroll: true });
    }
  }

  /* ---------------- 身邊的人 ---------------- */
  const CREW = C.people.who;
  const crewPic = (id, mood) => SCENES.caller(id === 'mate' ? 'classmate' : id === 'family' ? 'mom' : 'senior', { senior: game.cast.senior.gender, odd: game.seed % 2, mood });
  // 每個月說一句，全部輪過才會重複。碩三換成另一組
  function crewLine(id) {
    const m = monthNow();
    const t = T.crew[id];
    const list = m > C.time.ontimeMonth ? t.late : t.lines;
    const order = MINI.shuffle(list.map((x, i) => i), K.makeRng(game.seed + CREW.indexOf(id) * 97 + (list === t.late ? 1 : 0)));
    return list[order[m % list.length]];
  }
  // 有事時的「！」
  function crewNews(id) {
    const x = game.people[id];
    const P = C.people;
    if (x.heart < P.storyAt && x.heart + P.gain >= P.storyAt) return 'near5';
    if (x.heart < P.helpAt && x.heart + P.gain >= P.helpAt) return 'near3';
    return x.heart && monthNow() - x.last >= P.idle ? 'fade' : '';
  }
  function crewMood(id) {
    const s = game.stats;
    if (s.stress >= C.stress.warn || s.sanity < 30) return 'worry'; // 你不好的時候，大家看得出來
    const h = game.people[id].heart;
    return h >= 4 ? 'great' : h >= 2 ? 'good' : 'plain';
  }
  function renderPeople() {
    const type = game.prof && game.prof.type;
    const can = K.canMeetPeople(game);
    const talker = CREW.find(crewNews) || CREW[monthNow() % CREW.length]; // 泡泡一次只顯示一個人的話，其他人點開看
    $('people').innerHTML = `<div class="crew">
      <button class="face prof" data-pop="p-prof">${type ? SCENES.professorPic(type) : icon('no')}<b>${T.crew.prof.name}</b>${type ? levelBar(true) : '<small>還沒有</small>'}</button>
      ${CREW.map((id) => `<button class="face${can ? ' can' : ''}" data-pop="p-${id}" data-who="${id}">${crewPic(id, crewMood(id))}<b>${T.crew[id].name}</b>${hearts(game.people[id].heart, C.people.max)}${crewNews(id) ? '<i class="bang">！</i>' : ''}</button>`).join('')}</div>
      <p class="say">${T.crew[talker].name}：${crewLine(talker)}</p>`;
    $('people').querySelector('.prof').onclick = (e) => pop(profHtml, e.currentTarget);
    $('people').querySelectorAll('[data-who]').forEach((b) => { b.onclick = () => pop(() => crewHtml(b.dataset.who), b, wireCrew); });
  }
  function crewHtml(id) {
    const t = T.crew[id];
    const x = game.people[id];
    const news = crewNews(id);
    const can = K.canMeetPeople(game);
    return `<div class="crew-head">${crewPic(id, crewMood(id))}<div><h2>${t.name}<small>${t.who}</small></h2>${hearts(x.heart, C.people.max)}</div></div>
      <p class="say">${crewLine(id)}</p>${news ? `<p class="warn">${T.crew.next[news]}</p>` : ''}
      <p>${t.perk}</p><p>${C.people.storyAt} 顆心：一段小故事</p>
      <button class="btn primary" id="meet" data-who="${id}" ${can ? '' : 'disabled'}>${t.act}<span class="fx">${fx(K.meetFx(game, id), true)}</span></button><p>${can ? T.crew.once : T.crew.met}</p>`;
  }
  function wireCrew(p) {
    p.querySelector('#meet').onclick = (e) => {
      const id = e.currentTarget.dataset.who;
      if (modal || !K.canMeetPeople(game)) return;
      const r = K.meet(game, id);
      SOUND.play('good');
      closePop();
      render(true);
      if (r.story) return showStory(id);
      pop(() => `<div class="crew-head">${crewPic(id, 'great')}<div><h2>${T.crew[id].name}</h2>${hearts(r.heart, C.people.max)}</div></div><p>${T.crew[id].done}</p><div class="fx">${fx(r.delta)}</div>`, $('people').querySelector(`[data-who="${id}"]`));
    };
  }
  // 五顆心的小故事
  function showStory(id) {
    const t = T.crew[id];
    if (!origin.demo) ALBUM.story(id);
    openModal('result', `<div class="crew-head">${crewPic(id, 'great')}<div><h2>${t.storyTitle}</h2>${hearts(C.people.max, C.people.max)}</div></div><p class="story">${t.story}</p><div class="foot"><button class="btn primary" id="ok">繼續</button></div>`);
    $('ok').onclick = resume;
    focusOn('ok');
  }

  // 教授的專屬能力：三格進度條
  function levelBar(small) {
    const type = game.prof.type;
    const x = C.profs[type].skill;
    const level = K.profLevel(game);
    const cells = x.levels.map((n, i) => {
      const from = i ? x.levels[i - 1] : 0;
      return `<i class="${level > i ? 'on' : ''}"><u style="width:${Math.max(0, Math.min(100, ((game.skill - from) / (n - from)) * 100))}%"></u></i>`;
    }).join('');
    const up = game.profUp && game.profUp.month === game.month && game.month && !game.over;
    return `<span class="levels${up ? ' up' : ''}" aria-label="${T.profSkill[type].name} ${level} 級">${cells}</span>${small ? `<small>${T.profSkill[type].name} ${level}</small>` : ''}`;
  }
  function profHtml() {
    if (!game.prof) return `<h2>${T.profs.none}</h2><p>${profGoal()}</p>`;
    const type = game.prof.type;
    const x = C.profs[type].skill;
    const t = T.profSkill[type];
    const level = K.profLevel(game);
    return `<div class="crew-head">${SCENES.professorPic(type)}<div><h2>${T.profs[type].name}</h2>${levelBar()}<p><b>${t.name} ${game.skill}</b>　${level < x.levels.length ? fill(T.profSkill.next, { n: x.levels[level], perk: t.perks[level] }) : T.profSkill.full}</p></div></div>
      ${PROFESSOR.compare(type)}`;
  }

  function pickScene() {
    const s = game.stats;
    const cells = K.planCells(game, monthNow());
    const count = (...ids) => cells.filter((a) => ids.includes(a)).length;
    if (game.resting || s.sanity < 20 || count('sleep', 'leisure', 'treat') >= 3) return game.living;
    if (s.stress >= 55 || s.sanity < 45 || count('research') >= 3) return 'night';
    if (count('sleep', 'leisure', 'treat') >= 2) return game.living;
    return 'day';
  }

  function renderScene() {
    const id = pickScene();
    const o = { field: game.field, gender: game.gender, night: game.stats.sanity < 50, tired: game.stats.sanity < 40, progress: game.stats.progress, prof: game.prof && game.prof.type };
    o.mates = SCENES.matesAt(monthNow() - C.time.ontimeMonth);
    o.shelf = DECOR.shelf();
    const key = [DECOR.own().length, id, o.prof, o.night, o.tired, Math.floor(o.progress / 11), o.mates].join();
    if (key === sceneKey) return;
    sceneKey = key;
    $('scene').innerHTML = SCENES.draw(id, o);
  }

  function renderPads() {
    if (!game) return;
    const running = autoRunning();
    const now = monthNow();
    let html = '';
    for (let i = 1; i <= game.limit; i++) {
      const c = i < now ? 'past' : i > now ? '' : running ? 'loading' : 'now';
      html += `<i class="${c}${i === C.time.ontimeMonth ? ' gate' : ''}"></i>`;
    }
    $('pads').style.setProperty('--tick', MONTH_MS / speed + 'ms');
    $('pads').innerHTML = html;
    let terms = '';
    for (let i = 1; i <= game.limit;) {
      const s = K.seasonOf(i);
      const n = Math.min(s.end, game.limit) - i + 1;
      terms += `<span class="${s.id}" style="flex:${n}">${s.id === 'term' ? T.terms[i].replace(/^.*下$/, '下') : T.seasons[s.id][0]}</span>`;
      i += n;
    }
    $('pad-terms').innerHTML = terms;
    const at = (m) => ((m - 0.5) / game.limit) * 100;
    const gate = (id) => [game.passed[id] || K.gateFrom(game, id), T.gates[id], game.passed[id]];
    const notes = [...(game.prof || !game.month ? [] : [[K.profMonth(game), '找教授', 0]]), gate('topic'), gate('midterm'),
      ...(['topic', 'midterm'].some((id) => Math.abs(gate(id)[0] - C.time.oralMonth) < 4) ? [] : [[C.time.oralMonth, '可口試', 0]]), [C.time.ontimeMonth + 0.6, '準時', 0], [game.limit - 0.8, '年限', 0]];
    const kept = []; // 太近的字會疊在一起，只留前面比較重要的
    for (const x of notes) if (x[0] <= game.limit && kept.every((y) => Math.abs(y[0] - x[0]) >= 2)) kept.push(x);
    $('pad-notes').innerHTML = kept.map(([m, t, done]) => `<span class="${done ? 'done' : ''}" style="left:${at(m)}%">${done ? icon('ok') : ''}${t}</span>`).join('');
  }

  /* ---------------- 延後生效的效果 ---------------- */
  // 結果視窗：當下的變化以外，之後還會有什麼
  const laterHtml = (r) => K.laterOf(r).map((x) => {
    const e = fx(Object.assign({}, x.effects, game.prof ? {} : { favor: 0 }));
    return `<div class="later"><span>${fill(T.ongoing.later[x.id], { n: x.n })}${e ? '：' : ''}</span>${e ? `<div class="fx">${e}</div>` : ''}</div>`;
  }).join('');

  const ongoingName = (x) => (x.id === 'call' ? CALLS[x.key].tag : T.ongoing.names[x.id] || T.choices[x.id].options[x.key].label);
  function renderOngoing() {
    const list = K.ongoing(game);
    $('ongoing').hidden = !list.length;
    $('ongoing').innerHTML = !list.length ? '' : `<ul title="${T.ongoing.title}">${list.map((x) => `<li><b>${ongoingName(x)}</b><small>${fill(T.ongoing.left, { n: x.left })}</small><div class="fx">${x.id === 'ease' ? `<span class="plain">${T.ongoing.easeNote}</span>` : fx(x.effects, true)}</div></li>`).join('')}</ul>`;
  }

  /* ---------------- 碩班紀錄 ---------------- */
  const CALLS = globalThis.GS_CALLS;
  const callerName = (id) => CALLS[id].who || T.callers[C.calls[id].caller];
  const callerPic = (id) => SCENES.caller(C.calls[id].caller, { prof: game.prof && game.prof.type, sibling: game.cast.sibling, senior: game.cast.senior.gender, odd: Object.keys(CALLS).indexOf(id) % 2 });

  function choiceText(r) {
    if (r.type === 'call') {
      const title = fill(T.phone.title, { who: callerName(r.id) });
      if (r.key === 'ignore') return { title, label: T.phone.missed, result: T.phone.ignored[K.KNOWN.includes(C.calls[r.id].caller) ? 'known' : 'other'] };
      const o = CALLS[r.id].options[+r.key];
      return { title: `${title}：${CALLS[r.id].tag}`, label: o.label, result: o.result };
    }
    if (r.type === 'event') {
      const ev = EVENTS[r.id];
      return { title: ev.title, label: ev.options[+r.key].label, result: [].concat(ev.options[+r.key].result)[r.outcome] };
    }
    if (r.type === 'prof') {
      const who = T.profs[r.draw].name;
      return { title: T.profs.title, label: r.key === 'accept' ? `跟著${who}` : `抽到${who}，${T.profs.laterLog}`, result: '' };
    }
    const c = T.choices[r.type];
    const head = c.title ? c : c[r.id];
    if (r.type === 'semester') {
      const n = r.courses;
      const parts = [
        r.asked && (n ? `修 ${n} 門，${n * C.course.creditsPer} 學分` : '這學期不修課'),
        r.tuition && (r.tuition === 'pay' ? '自己繳學雜費' : '學雜費辦貸款'), r.living && `加貸生活費 ${num(r.living)}`, r.grant && '申請獎學金'
      ].filter(Boolean);
      return {
        title: `${T.terms[K.currentSemester(r.month)]}開學`,
        label: (r.same ? '照上學期，' : '') + (parts.join('，') || '沒有要辦的事'),
        result: n
          ? `整學期每月固定佔 ${C.course.cells[n][0]} 格，期中、期末月佔 ${C.course.cells[n][1]} 格。`
          : r.asked ? '課表一片空白，美得像還沒開始的論文。' : '手續辦完了。承辦人員請你下學期再來一次。'
      };
    }
    if (r.type === 'exam') {
      const lines = head.results[r.key];
      const lost = r.lost.length ? `，讓出${r.lost.map((x) => T.actions[x.was].name).join('、')}` : '';
      return { title: head.title, label: `${r.same ? '照上次的方式，' : ''}${c.options[r.key].label}${lost}（${num(r.before)} → ${num(r.grade)} 分）`, result: lines[r.line % lines.length] };
    }
    const lost = r.type === 'training' && r.lost.length ? `，讓出${r.lost.map((x) => T.actions[x.was].name).join('、')}` : '';
    return { title: head.title, label: c.options[r.key].label + lost, result: c.options[r.key].result };
  }

  function entryHtml(e, fresh) {
    let text = '';
    let chosen = '';
    let big = false;
    if (e.kind === 'choice') {
      const c = choiceText(e.result);
      text = c.title;
      chosen = `選了：${c.label}`;
      big = true;
    } else if (e.kind === 'month') {
      const count = (id) => e.cells.filter((a) => a === id).length;
      const line = e.id === 'rest' ? 'rest'
        : e.luck.length ? (e.luck.includes('smooth') ? 'smooth' : e.luck.includes('normal') ? 'normal' : 'stuck')
          : count('course') ? 'course' : count('read') ? 'read' : count('work') ? 'work' : 'plain';
      const late = e.id !== 'rest' && T.lateLines[e.month - C.time.ontimeMonth - 1];
      text = late || (e.short ? T.shorts[e.short].text : T.monthLines[line]);
      chosen = [e.skipped ? `翹課 ${e.skipped} 次，成績下降` : '', (e.combos || []).map((id) => `⚡${T.combos[id][0]}`).join('　')].filter(Boolean).join('　');
    } else if (e.kind === 'semester') {
      text = T.semesterLines[e.id];
      chosen = `拿到 ${e.credits} 學分${e.failed ? `，被當 ${e.failed} 門` : ''}${e.grade === null ? '' : `，這學期 ${num(e.grade)} 分，GPA ${gpaText(e.gpa)}，歷年 ${gpaText(e.average)}`}`;
    } else if (e.kind === 'occupy') {
      text = [...new Set(e.items.map(shortReason))].join('、');
      chosen = `犧牲了：${e.items.map((x) => T.actions[x.was].name).join('、')}`;
    } else if (e.kind === 'mini') {
      text = fill(MTEXT.log, { name: MINI.nameOf(e.id) });
      chosen = `評價：${MINI.gradeName(e.grade)}`;
    } else if (e.kind === 'ongoing') {
      text = e.id === 'ease' ? T.ongoing.easeLog : fill(T.ongoing.log, { name: ongoingName(e) });
    } else if (e.kind === 'people') {
      const t = T.crew[e.who];
      const saved = e.id.startsWith('help_');
      text = saved ? t.help : `${t.name}：${t.act}`;
      if (saved) chosen = fill(t.helpNote, { title: e.data ? EVENTS[e.data.event].title : '' });
      big = saved;
    } else if (e.kind === 'quest') {
      text = fill(T.questUi.done, { name: T.quests[e.id][0] });
      big = true;
    } else text = fill(T.notes[e.id], e.call ? { who: callerName(e.call) } : e.data || {});
    const minor = ['month', 'ongoing', 'occupy'].includes(e.kind) || (e.kind === 'note' && !e.delta && !String(e.id).startsWith('up_')) || (e.kind === 'people' && e.id.startsWith('meet_')); // 平常只看重點
    return `<div class="entry${big ? ' big' : ''}${minor ? ' minor' : ''}${fresh ? ' new' : ''}"><time>${calendar(e.month)} 月</time><div>
      <p>${text}</p>${chosen ? `<p class="chosen">${chosen}</p>` : ''}<div class="fx">${fx(e.delta, true)}</div></div></div>`;
  }

  function renderLog(animate) {
    const fresh = game.log.slice(loggedCount);
    loggedCount = game.log.length;
    if (!fresh.length) return;
    $('log').querySelectorAll('.new').forEach((n) => n.classList.remove('new'));
    $('log').insertAdjacentHTML('afterbegin', fresh.reverse().map((e) => { setText(e.month); return entryHtml(e, animate); }).join(''));
    setText();
    $('log').scrollTop = 0;
  }

  /* ---------------- 視窗 ---------------- */
  function openModal(kind, html, keys, gentle) {
    clearTimeout(timer);
    closePop();
    SOUND.stop();
    if (gentle) SOUND.cue('soft');
    else if (kind === 'exam') SOUND.cue('exam');
    else if (['choice', 'semester', 'occupy', 'shop', 'mini-box'].includes(kind)) SOUND.cue('popup');
    modal = kind;
    modalKeys = keys || null;
    $('waiting').hidden = true;
    $('modal').hidden = false;
    $('modal').innerHTML = `<div class="box ${kind}${gentle ? ' gentle' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    renderPads();
    renderPlan();
    const x = LESSON[kind === 'choice' && game && game.pending ? game.pending.type : kind];
    if (x) teachIn(x);
  }
  // 第一次遇到某種視窗，在最上面放一行說明
  const LESSON = { event: 'event', winter: 'holiday', summer: 'holiday', topic: 'gate', midterm: 'gate', help: 'help', training: 'training', semester: 'semester', exam: 'exam', occupy: 'occupy', ring: 'call' };
  function teachIn(id, where) {
    const box = where || $('modal').querySelector('.box');
    const html = box && !box.querySelector('.lesson') ? GUIDE.lesson(id, game) : '';
    if (html) box.insertAdjacentHTML('afterbegin', html);
  }

  function closeModal() {
    SOUND.stop();
    MINI.stop();
    ACTS.stop();
    modal = null;
    modalKeys = null;
    $('modal').hidden = true;
    $('modal').innerHTML = '';
    $('waiting').hidden = true;
  }

  // 關閉視窗後接著走：還有抉擇就打開，否則時間繼續
  function resume() {
    if (!origin.demo) ALBUM.record(game);
    closeModal();
    afterStep();
  }

  function focusOn(id) {
    $(id).focus({ preventScroll: true });
  }

  function choiceHead(p) {
    if (p.type === 'event') return EVENTS[p.id];
    const c = T.choices[p.type];
    return c.title ? c : c[p.id];
  }

  const fill = (text, o) => text.replace(/\{(\w+)\}/g, (all, k) => (k in o ? o[k] : all));

  // 這次用第幾種開場，由種子和事件決定，同一局重開還是一樣
  const second = (p) => K.makeRng(game.seed + Object.keys(C.events).indexOf(p.id) * 7919 + 3)() < 0.5;

  // 好感度提醒要帶入目前的預估
  function choiceStory(p, head) {
    if (p.type === 'alert' && p.id === 'money2') {
      const gap = K.runwayGap(game);
      return fill(head.text, { left: num(gap.left), next: gap.next });
    }
    if (p.type === 'event' && p.prev !== null) {
      const before = EVENTS[C.events[p.id].when.after].options[p.prev].label;
      return `<span class="prev">上次你選了「${before}」</span>${second(p) && head.altPrev ? head.altPrev[p.prev] : head.byPrev[p.prev]}`;
    }
    if (p.type === 'summer' && K.trainingAt(game, game.month + 1)) return head.byYear.stem;
    if (p.type === 'event' && head.alt && second(p)) return head.alt;
    if (p.type !== 'alert' || p.id !== 'favor') return head.text;
    const f = K.favorForecast(game);
    return fill(head.text, { month: f.month, favor: num(f.favor), one: signed(f.oneCell), none: signed(f.none) });
  }

  function openChoice() {
    const p = game.pending;
    if (p.type === 'act') return openAct(p);
    // 關卡和口試先登場，再打開
    const gate = p.type === 'topic' || p.type === 'midterm' ? p.type : p.type === 'mini' && p.id === 'C4' && game.month >= C.time.oralMonth ? 'oral' : '';
    if (gate && passed !== gate + game.month) {
      passed = gate + game.month;
      openModal('boss-wait', '');
      return SHOW.boss($('modal'), gate, game.prof.type, () => { closeModal(); openChoice(); });
    }
    if (['occupy', 'exam', 'training'].includes(p.type)) return openOccupy();
    if (p.type === 'semester') return openSemester();
    if (p.type === 'call') return p.stage === 'ring' ? openRing(p) : openTalk(p);
    if (p.type === 'prof') return openProfessor();
    if (p.type === 'mini') return openMini(p);
    const head = choiceHead(p);
    const items = p.options.map((o) => {
      if (p.type === 'event') return { label: EVENTS[p.id].options[+o.key].label, hint: hints(o) };
      const text = T.choices[p.type].options[o.key];
      return { label: text.label, hint: (HOLIDAYS.includes(p.type) && p.months > 1 ? '<span class="plain">每個月</span>' : '') + hints(o, text) };
    });
    openModal('choice', `
      <div class="top"><h2>${head.title}</h2><button class="btn" id="hide">先收起來</button></div>
      <p class="story">${choiceStory(p, head)}</p>
      <div class="options">${items.map((x, i) => `
        <button class="option" data-i="${i}"><kbd>${i + 1}</kbd><b>${x.label}</b><div class="fx">${x.hint}</div></button>`).join('')}</div>
      ${choiceFooter(p)}`,
    (e) => {
      const i = +e.key - 1;
      if (p.options[i]) choose(i);
      else if (e.key === 'Escape') hideChoice();
    }, CARE_TYPES.includes(p.type));
    $('hide').onclick = hideChoice;
    $('modal').querySelectorAll('.option').forEach((b) => { b.onclick = () => choose(+b.dataset.i); });
  }

  const HOLIDAYS = ['winter', 'summer'];
  /* ---------------- 來電：先響，接了才知道是什麼事 ---------------- */
  function openRing(p) { // 第一次響的時候，上面有一行說明
    const cost = fx(p.options[1].effects);
    openModal('ring', `
      <p class="when">${T.phone.ringing}</p>
      <div class="caller">${callerPic(p.id)}</div>
      <h2>${callerName(p.id)}</h2>
      <p class="story">${T.phone.hint}</p>
      <div class="ring-keys">
        <button class="btn yes" data-i="0"><kbd>1</kbd>${T.phone.answer}</button>
        <button class="btn no" data-i="1"><kbd>2</kbd>${T.phone.ignore}${cost ? `<small class="fx">${cost}</small>` : ''}</button>
      </div>`,
    (e) => { if (p.options[+e.key - 1]) choose(+e.key - 1); });
    SOUND.ring();
    $('modal').querySelectorAll('.ring-keys button').forEach((b) => { b.onclick = () => choose(+b.dataset.i); });
  }

  function openTalk(p) {
    const x = CALLS[p.id];
    const win = p.id === 'lotto';
    SOUND.cue(win ? 'jackpot' : C.calls[p.id].good ? 'good' : 'bad');
    openModal(win ? 'lotto' : 'talk', `
      ${win ? `<div class="balls" aria-hidden="true">${['碩', '士', '也', '會', '中', '獎'].map((t, i) => `<i style="--i:${i}">${t}</i>`).join('')}</div>` : ''}
      <div class="talk-head">${win ? '' : `<div class="caller">${callerPic(p.id)}</div>`}<div>
        <h2>${win ? T.phone.lotto.title : `${callerName(p.id)}<span class="tag ${C.calls[p.id].good ? 'good' : 'bad'}">${x.tag}</span>`}</h2>
        <p class="story">${x.text}</p>${win ? `<p class="prize">${T.phone.lotto.line}</p>` : ''}</div></div>
      <div class="options">${p.options.map((o, i) => `
        <button class="option" data-i="${i}"><kbd>${i + 1}</kbd><b>${x.options[i].label}</b><div class="fx">${hints(o)}</div></button>`).join('')}</div>`,
    (e) => { if (p.options[+e.key - 1]) choose(+e.key - 1); });
    $('modal').querySelectorAll('.option').forEach((b) => { b.onclick = () => choose(+b.dataset.i); });
  }

  /* ---------------- 找指導教授：整個畫面，流程在 professor.js ---------------- */
  // after 只有開局時會給：選完接著看教學或開學
  function openProfessor(after) {
    const p = game.pending;
    openModal('professor', '');
    PROFESSOR.start($('modal').querySelector('.box'), p, game.month, (key, wish) => {
      K.decide(game, key, { wish });
      if (after) {
        closeModal();
        render(false);
        after();
        return;
      }
      confirm = true; // 能做的事變了，先讓玩家看過配置
      resume();
    });
    teachIn('professor');
  }

  /* ---------------- 小遊戲：玩法在 minigame.js 和 games/，這裡只把評價交給核心 ---------------- */
  function openMini(p) {
    let r = null;
    openModal('mini-box', '');
    const prize = (delta, reward) => fx(Object.assign({}, delta, { grade: reward.grade || 0 })) + (reward.oral ? `<span>${MTEXT.oral} ${signed(reward.oral)}</span>` : '');
    MINI.play($('modal').querySelector('.box'), p.id, {
      seed: p.seed, level: p.level, prof: p.prof, lesson: (id) => GUIDE.lesson(id, id === 'retry' ? null : game),
      from: p.guest ? fill(MTEXT.guest, { field: T.fields[Object.keys(C.mini.fields).find((f) => C.mini.fields[f] === p.id[0])].name }) : '',
      retry: Object.assign({ can: (n) => K.canRetry(game, n), preview: (grade) => { const x = K.miniReward(game, p.id, grade, p.guest); return prize(x, x); } }, C.mini.retry),
      onGrade(grade, tries) {
        r = K.decide(game, grade, { tries });
        const m = r.mini || r; // 期末考的考前衝刺，回傳的是考試結果
        return prize(m.delta, m.reward);
      },
      onClose() {
        if (p.opening) confirm = true;
        if (r.type !== 'exam') return resume();
        openModal('exam', `<div class="top"><h2>${T.choices.exam[r.id].title}</h2><button id="hide" hidden></button></div><div class="after"></div>`);
        showExam(r);
      }
    });
  }

  // 爸爸的刮刮樂：接起來先一起刮，刮完才聽他說。只是好玩，不影響數值，也不算次數
  function openScratch() {
    openModal('mini-box', '');
    MINI.play($('modal').querySelector('.box'), 'C6', { seed: game.seed, prize: 500, onClose: resume });
  }

  // 壓力相關的視窗都附上求助資訊
  const CARE_TYPES = ['help', 'caught'];
  function choiceFooter(p) {
    return CARE_TYPES.includes(p.type) ? `<p class="hotline">${T.hotline}</p>` : '';
  }

  function hideChoice() {
    closeModal();
    $('waiting').hidden = false;
    renderPads();
    renderPlan();
  }

  function choose(i) {
    const p = game.pending;
    const r = K.decide(game, p.options[i].key);
    if (p.type === 'alert') {
      confirm = r.key === 'adjust'; // 自動前進時停下來讓玩家改
      resume();
      return;
    }
    if (r.key === 'answer' && p.id === 'scratch' && !MINI.settings.off) return openScratch();
    if (game.over || r.key === 'answer' || (p.type === 'help' && r.key === 'later')) {
      resume();
      return;
    }
    showResult(p, r);
  }

  function showResult(p, r) {
    if (HOLIDAYS.includes(p.type)) confirm = true; // 自動前進時，先讓玩家看過放假的配置
    hush = CARE_TYPES.includes(p.type);
    render(true);
    const c = choiceText(r);
    openModal('result', `
      <h2>${c.label}</h2>
      <p class="story">${c.result}</p>
      ${fx(r.delta) ? `<div class="result-fx fx">${fx(r.delta)}</div>` : ''}
      ${laterHtml(r)}
      ${choiceFooter(p)}
      <div class="foot"><button class="btn primary" id="ok">繼續</button></div>`, null, CARE_TYPES.includes(p.type));
    $('ok').onclick = resume;
    if (p.type === 'topic' || p.type === 'midterm') SHOW.stamp($('modal'));
    focusOn('ok');
  }

  /* ---------------- 開學：選課、學雜費、獎學金在同一個視窗 ---------------- */
  function courseCellsText(n) {
    const [usual, exam] = C.course.cells[n];
    const left = (k) => C.time.slots - k;
    return `每月佔 ${usual}，剩 ${left(usual)}<br>考試月佔 ${exam}，剩 ${left(exam)}`;
  }

  function openSemester() {
    const p = game.pending;
    const picked = { courses: null, tuition: !p.canLoan ? 'pay' : p.canPay ? null : 'loan', living: p.living.length ? null : 0, grant: p.grant.total > 0, quest: null };
    const cost = fx(C.money.grantCost);
    const pick = (group, value, label, note, extra) =>
      `<button class="pick" data-group="${group}" data-value="${value}" ${extra || ''}>${label}<small>${note}</small></button>`;
    const rows = [];
    if (p.courses.length) {
      rows.push(['選課', p.courses.map((n, i) => pick('courses', n, `<kbd>${i + 1}</kbd>${n ? `修 ${n} 門` : '不修課'}`,
        n ? `${n * C.course.creditsPer} 學分<br>${courseCellsText(n)}` : '四格都歸你')).join('')]);
    }
    if (p.tuition) {
      rows.push([`學雜費 <br>${num(p.tuition)}`,
        pick('tuition', 'pay', '自己繳', p.canPay ? `存款剩 ${num(game.stats.money - p.tuition)}` : '存款不夠', p.canPay ? '' : 'disabled') +
        pick('tuition', 'loan', '辦就學貸款', p.canLoan ? `在學不用還，累計 ${num(game.studentLoan + p.tuition)}` : T.loanNotes.income, p.canLoan ? '' : 'disabled')]);
    }
    if (p.loan.amounts.length) { // 不能借的時候也列出來，寫明原因
      const why = p.loan.why && fill(T.loanNotes[p.loan.why], { below: num(p.loan.below) });
      rows.push(['生活費貸款', [0].concat(p.loan.amounts).map((n) => pick('living', n, n ? `借 ${num(n)}` : '不借',
        n ? why || `在學不用還，累計 ${num(game.livingLoan + n)}` : why || !p.loan.below ? '這學期先不借' : `存款低於 ${num(p.loan.below)} 才能借`, n && why ? 'disabled' : '')).join('')]);
    }
    if (p.grant.total) {
      const kinds = [p.grant.need ? '家境' : '', p.grant.merit ? '成績' : ''].filter(Boolean).join('＋');
      rows.push([`獎學金 <br>${num(p.grant.total)}`, pick('grant', 'true', `申請（${kinds}）`, `<span class="fx">${cost}</span>`) + pick('grant', 'false', '不申請', '什麼都不變')]);
    }
    const gifts = DECOR.gifts(p.quests.length, game.seed + game.month);
    if (p.quests.length) {
      rows.push([`${T.questUi.row}`, p.quests.map((id, i) => pick('quest', id, `${gifts[i] ? DECOR.pic(gifts[i]) : ''}${T.quests[id][0]}`,
        `${fill(T.quests[id][1], { n: C.quests.list[id].n, x: C.quests.list[id].below || C.quests.list[id].above })}<br>${gifts[i] ? fill(T.questUi.gift, { name: DECOR.LIST[gifts[i]][0] }) : T.questUi.none}`)).join(''), T.questUi.free]);
    }
    openModal('semester', `
      <div class="top"><h2>${T.terms[K.currentSemester(game.month)]}開學</h2><button class="btn" id="hide">先收起來</button></div>
      <p class="story">${p.courses.length ? T.choices.semester.text : T.choices.semester.done}</p>
      ${rows.map(([name, html, note]) => `<div class="pick-row${name === '選課' ? ' courses' : note ? ' quests' : ''}"><b>${name}${note ? `<small>${note}</small>` : ''}</b><div>${html}</div></div>`).join('')}
      <div class="foot"><button class="btn primary" id="apply">確定</button></div>`,
    (e) => {
      const n = p.courses[+e.key - 1];
      if (n !== undefined) set('courses', String(n));
      else if (e.key === 'Escape') hideChoice();
    });
    const ready = () => (!p.courses.length || picked.courses !== null) && (!p.tuition || picked.tuition) && picked.living !== null;
    function set(group, value) {
      picked[group] = group === 'quest' ? (picked.quest === value ? null : value) : group === 'courses' || group === 'living' ? +value : group === 'grant' ? value === 'true' : value;
      draw();
    }
    function draw() {
      $('modal').querySelectorAll('.pick').forEach((b) => {
        b.setAttribute('aria-pressed', String(String(picked[b.dataset.group]) === b.dataset.value));
      });
      $('apply').disabled = !ready();
      if (ready()) focusOn('apply');
    }
    $('modal').querySelectorAll('.pick').forEach((b) => { b.onclick = () => set(b.dataset.group, b.dataset.value); });
    $('hide').onclick = hideChoice;
    $('apply').onclick = () => {
      K.decide(game, 'apply', picked);
      if (picked.quest && game.quest) game.quest.gift = gifts[p.quests.indexOf(picked.quest)] || null;
      confirm = true; // 修課佔了格子，先讓玩家看過配置再過這個月
      resume();
    };
    draw();
  }

  // 翹課前的警告
  function skipText(n) {
    const g = C.course.grade;
    const after = game.semester.grade + n * g.skip;
    const state = after >= g.safe ? 'safe' : after >= g.pass ? 'risk' : 'fail';
    return `翹課 ${n} 次：成績 ${num(game.semester.grade)} → ${num(after)} 分（${T.grades[state]}），只影響這一次。`;
  }

  /* ---------------- 被占用的格子：由玩家決定犧牲哪幾格。
   * 考試月同時選怎麼準備，暑訓同時選怎麼帶，結果也在同一個視窗 ---------------- */
  function openOccupy() {
    const p = game.pending;
    const n = p.items.length;
    const exam = p.type === 'exam' ? T.choices.exam : null;
    const train = p.type === 'training' ? T.choices.training : null;
    const how = exam || train; // 下半部要選的做法
    const month = K.monthPlan(game, game.month);
    const picked = [];
    let prep = null;
    const lead = exam && p.items.every((x) => x.id === 'exam') ? T.occupy.leadExam : train && n === 1 ? T.occupy.leadTraining : game.broke ? T.occupy.leadBroke : T.occupy.lead;
    const g = C.course.grade;
    openModal(how ? 'exam' : p.type, `
      <div class="top"><h2>${train ? train.title : exam ? exam[p.id].title : fill(T.occupy.title, { n })}</h2><button class="btn" id="hide">先收起來</button></div>
      ${exam ? `<p class="story">${fill(exam.text, { n: game.semester.courses, grade: num(game.semester.grade), gpa: gpaText(K.termGpa(game.semester.courses, game.semester.grade)), pass: g.pass, merit: g.merit })}<small>${fill(exam.worth, { pass: g.pass, merit: g.merit })}</small></p>` : ''}
      ${train ? `<p class="story">${train.text}</p>` : ''}
      ${n ? `${lead === T.occupy.leadExam || lead === T.occupy.leadTraining ? '' : `<ul class="reasons">${[...new Set(p.items.map(reasonText))].map((t) => `<li>${t}</li>`).join('')}</ul>`}
      <p class="lead">${fill(lead, { n })}</p>
      <div class="slots"></div>
      <p class="skip-note warn"></p>` : ''}
      ${how ? `<p class="lead">${how.prep}</p><div class="preps"></div>` : ''}
      <div class="after"><div class="foot"><button class="btn primary" id="apply">就這樣</button></div></div>`,
    (e) => {
      const i = +e.key - 1;
      if (n && i >= 0 && i < C.time.slots) toggle(i);
      else if (how && p.options[i - (n ? C.time.slots : 0)]) choosePrep(p.options[i - (n ? C.time.slots : 0)].key);
      else if (e.key === 'Escape') hideChoice();
    });

    const examOnly = p.items.every((x) => x.id === 'exam');
    function toggle(i) {
      if (p.fixed.includes(i) || (examOnly && month[i] === 'course')) return;
      const at = picked.indexOf(i);
      if (at >= 0) picked.splice(at, 1);
      else {
        if (picked.length === n) picked.shift();
        picked.push(i);
      }
      draw();
    }
    function choosePrep(key) {
      prep = key;
      draw();
    }
    function draw() {
      const used = K.matchCells(game, p.items, picked);
      const skips = picked.filter((i) => month[i] === 'course').length;
      if (n) {
        const slots = $('modal').querySelector('.slots');
        slots.innerHTML = month.map((a, i) => {
          const item = p.items[used.indexOf(i)];
          const on = picked.includes(i);
          const note = p.fixed.includes(i) ? '本來就有，算在內' : a === 'course' && examOnly ? '正在上課' : item ? `→ ${shortReason(item)}` : a === 'course' ? '換掉算翹課' : VIEW.isMobile() ? '選這格' : `按 ${i + 1}`;
          return `<button class="slot tall" data-i="${i}" aria-pressed="${on}" ${p.fixed.includes(i) || (a === 'course' && examOnly) ? 'disabled' : ''}>${T.actions[a].name}<small>${note}</small></button>`;
        }).join('');
        slots.querySelectorAll('.slot').forEach((b) => { b.onclick = () => toggle(+b.dataset.i); });
        $('modal').querySelector('.skip-note').textContent = skips ? skipText(skips) : '';
      }
      if (how) {
        const box = $('modal').querySelector('.preps');
        box.innerHTML = p.options.map((o, i) => {
          const key = `data-key="${o.key}" aria-pressed="${o.key === prep}"><kbd>${i + 1 + (n ? C.time.slots : 0)}</kbd><b>${how.options[o.key].label}</b>`;
          if (train) return `<button class="option" ${key}<div class="fx">${fx(o.effects)}</div></button>`;
          const score = Math.max(0, K.examGrade(game, o.key) + skips * g.skip);
          const state = score >= g.safe ? 'safe' : score >= g.pass ? 'risk' : 'fail';
          const e = Object.assign({}, o.effects, { stress: o.effects.stress + p.stress });
          delete e.grade;
          return `<button class="option" ${key}
            <p class="grade ${state}">約 ${num(score)} 分<span>GPA ${gpaText(K.termGpa(game.semester.courses, score))}</span></p><div class="fx">${fx(e)}</div></button>`;
        }).join('');
        box.querySelectorAll('.option').forEach((b) => { b.onclick = () => choosePrep(b.dataset.key); });
      }
      const ready = picked.length === n && !used.includes(undefined) && (!how || prep);
      $('apply').disabled = !ready;
      if (ready) focusOn('apply');
    }
    $('hide').onclick = hideChoice;
    $('apply').onclick = () => {
      const r = K.decide(game, how ? prep : 'apply', { cells: picked });
      if (r.type === 'wait') resume(); // 先玩考前衝刺，再看成績
      else if (how) showExam(r);
      else resume();
    };
    draw();
  }

  // 考試和暑訓的結果直接寫在同一個視窗下方
  function showExam(r) {
    modalKeys = null;
    render(true);
    const c = choiceText(r);
    $('hide').hidden = true;
    $('modal').querySelectorAll('.slot, .option').forEach((b) => { b.disabled = true; });
    const g = C.course.grade;
    const state = r.grade >= g.safe ? 'safe' : r.grade >= g.pass ? 'risk' : 'fail';
    const grade = r.type === 'exam' ? `<span class="grade ${state}">${num(r.before)} → ${num(r.grade)} 分（${T.grades[state]}），GPA ${gpaText(K.termGpa(r.courses, r.grade))}</span>` : '';
    // 期末考完學期就結算了，直接在這裡說明成績的用處
    const term = r.id === 'final' && game.log.slice().reverse().find((e) => e.kind === 'semester' && e.month === r.month);
    const settled = term ? fill(T.choices.exam.settled, {
      grade: num(term.grade), gpa: gpaText(term.gpa), average: gpaText(term.average), line: fill(T.choices.exam.lines[term.id], { failed: term.failed })
    }) : '';
    $('modal').querySelector('.after').innerHTML = `
      <p class="story">${c.result}${settled && `<small>${settled}</small>`}</p>${laterHtml(r)}
      <div class="foot"><div class="fx">${grade}${fx(Object.assign({}, r.delta, { grade: 0 }))}</div>
      <button class="btn primary" id="ok">繼續</button></div>`;
    $('ok').onclick = resume;
    focusOn('ok');
    if (VIEW.isMobile()) $('modal').querySelector('.after .story').scrollIntoView({ block: 'center' });
  }

  /* ---------------- 結局：後續畫面在 ending.js ---------------- */
  function showEnding(jobs) {
    closeModal();
    if (!origin.demo) ALBUM.record(game);
    setText();
    show('end-screen');
    $('end-screen').classList.toggle('gentle', game.ending === 'care');
    globalThis.GS_ENDING.start($('end-screen'), { game, player, jobs: jobs === true, onReplay: (same) => (same ? startGame(origin) : showOpening()) });
  }

  // 開飲料店：達成條件後荷包才會出現按鈕，按下去再確認一次
  function askShop() {
    if (modal || !K.canOpenShop(game)) return;
    const t = T.choices.shop;
    openModal('shop', `
      <h2>${t.title}</h2><p class="story">${t.text}</p>
      <div class="foot"><button class="btn" id="cancel">${t.no}</button><button class="btn primary" id="apply">${t.yes}</button></div>`,
    (e) => { if (e.key === 'Escape') resume(); });
    $('cancel').onclick = resume;
    $('apply').onclick = () => {
      K.openShop(game);
      resume();
    };
    focusOn('cancel');
  }

  /* ---------------- 啟動 ---------------- */
  function fit() {
    if (VIEW.isMobile()) { // 手機版用正常的排版，不縮放
      $('stage').style.transform = '';
      $('turn').hidden = turned || innerWidth < innerHeight || innerHeight > 500;
      return;
    }
    $('turn').hidden = true;
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $('stage').style.transform = `scale(${s}) translate(-50%, -50%)`;
  }

  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.target.tagName === 'INPUT' || $('play-screen').hidden || !game || game.over) return;
    if (popNow && e.key === 'Escape') return closePop();
    if (modal) {
      if (modalKeys) modalKeys(e);
      return;
    }
    if (e.key === ' ' && e.target.id === 'mute') return; // 讓喇叭按鈕自己處理
    if (e.key === ' ') {
      SOUND.play('page');
      closePop();
      e.preventDefault(); // 避免同時按到有焦點的按鈕
      if (mode === 'auto' && !confirm && !game.pending) setPlaying(!playing);
      else go();
    } else if (K.FREE[+e.key - 1]) assign(K.FREE[+e.key - 1]);
  });
  // 空白鍵在 keyup 才觸發按鈕，這裡一起擋掉
  document.addEventListener('keyup', (e) => {
    if (e.key === ' ' && !modal && !$('play-screen').hidden && e.target.id !== 'mute') e.preventDefault();
  });

  $('play').onclick = () => {
    if (confirm || game.pending) go();
    else setPlaying(!playing);
  };
  $('skip').onclick = skip;
  $('help').onclick = openMenu;
  $('m-go').onclick = () => $('go').click();
  let turned = false; // 關掉過橫拿的提示
  $('turn-ok').onclick = () => { turned = true; fit(); };
  SOUND.addButton($('mute'));
  VIEW.onChange(() => {
    fit();
    if (game) renderPlan();
  });
  $('waiting').onclick = openChoice;
  $('speeds').innerHTML = SPEEDS.map((n) => `<button data-n="${n}" aria-pressed="${n === 1}">${n}×</button>`).join('');
  $('speeds').querySelectorAll('button').forEach((b) => { b.onclick = () => setSpeed(+b.dataset.n); });
  $('modes').innerHTML = Object.keys(MODES).map((id) => `<button data-m="${id}">${MODES[id]}</button>`).join('');
  $('modes').querySelectorAll('button').forEach((b) => { b.onclick = () => setMode(b.dataset.m); });
  drawMode();
  addEventListener('resize', fit);
  fit();
  const demo = globalThis.GS_DEMO.parse(location.search);
  const direct = new URLSearchParams(location.search); // game=S1 直接打開一款，錄影用。seed 可以指定題目
  if (ACTS.defs[direct.get('act')]) showPractice({ act: direct.get('act'), seed: Math.round(Number(direct.get('seed'))) || 0 });
  else if (MINI.games[direct.get('game')]) showPractice({ game: direct.get('game'), seed: Math.round(Number(direct.get('seed'))) || 0 });
  else if (demo && (demo.month || demo.jobs)) startDemo(demo);
  else showTitle();
})();
