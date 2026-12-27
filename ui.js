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
  const $ = (id) => document.getElementById(id);

  const MONTH_MS = 6000; // 1× 一個月幾毫秒
  const SPEEDS = [1, 2, 4, 8];
  const CARDS = {
    student: '學生證', status: '狀態', skills: '研究能力', log: '碩班紀錄',
    plan: '生活配置', delta: '上個月的變化', oral: '畢業條件', wallet: '荷包', people: '身邊的人'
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
  let teach = null; // 教學中練習改配置 { plan, back }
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
  // 最近 2 場玩過的小遊戲，下一場先挑沒玩過的
  const MINIS_KEY = 'grad-sim-minis-recent';
  const loadMinis = () => { const x = MINI.store.get(MINIS_KEY, []); return Array.isArray(x) ? x.filter(Array.isArray).slice(0, 2) : []; };
  function saveMinis() {
    const now = game.mini.played.filter((x) => x.grade !== 'skip').map((x) => x.id);
    if (older && now.length) MINI.store.set(MINIS_KEY, [now].concat(loadMinis()).slice(0, 2));
  }

  /* ---------------- 格式 ---------------- */
  const num = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US').replace('-', '−');
  const signed = (n) => (n > 0 ? '+' : '') + num(n);
  const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const calendar = K.calendarOf;
  const ORDER = ['progress', 'sanity', 'stress', 'favor', 'money', 'loan', 'lit', 'exp', 'insight', 'social', 'grade', 'slots'];

  function fx(delta) {
    return ORDER.filter((k) => delta && delta[k]).map((k) =>
      `<span class="c-${k}">${T.stats[k]} ${signed(delta[k])}${k === 'slots' ? ' 格' : ''}</span>`).join('');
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
        return `<span class="c-${k}">${T.stats[k]}${signs.join('或')}</span>`;
      }).join('');
    }
    const e = option.effects || {};
    return ORDER.filter((k) => shows(k) && e[k]).map((k) => `<span class="c-${k}">${T.stats[k]}${arrows(k, e[k])}</span>`).join('');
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
        <p>${C.time.gradMonth} 個月可以準時畢業，最多拖到第 ${C.time.maxMonth} 個月。怎麼過，你決定。</p>
        <p class="kind">指導教授：已讀，尚未回覆</p>
      </div>
      <div class="view-pick" role="group" aria-label="${T.view.ask}"><span>${T.view.ask}</span>${viewButtons()}</div>
      <div class="title-foot"><button class="btn primary big" id="enter">報到</button><button class="btn big" id="practice">${MTEXT.room.title}</button><button class="btn big" id="album">${MTEXT.album.title}</button></div>
      <p class="version">${C.version}</p>`;
    wireView($('title-screen'));
    $('practice').onclick = () => showPractice();
    $('album').onclick = () => { show('practice-screen'); ALBUM.start($('practice-screen'), showTitle); };
    $('enter').onclick = () => (GUIDE.needed() ? GUIDE.cards(showOpening, showOpening) : showOpening());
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
    game = o.game || K.createGame({ recent: recentMap(older || []), recentMinis: older ? loadMinis().flat() : [], background: o.background, living: o.living, field: o.field, seed: o.seed, prof: o.prof, gender: o.gender });
    K.setMinis(game, !MINI.settings.off);
    $('gpa-detail').hidden = true;
    setText();
    shown = null;
    loggedCount = 0;
    sceneKey = '';
    speed = 1;
    confirm = false;
    teach = null;
    at = 0;
    onCourse = false;
    closeModal();
    showTab('plan');
    show('play-screen');
    buildStatic();
    render(false);
    const next = () => (GUIDE.needed() ? startTour() : begin());
    if (game.pending) openProfessor(next); // 有些領域開學前就要找好教授
    else next();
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
  // 第一次玩：在開學前逐步標亮，並實際改一次配置
  function startTour() {
    modal = 'guide';
    setPlaying(true);
    GUIDE.tour({
      editPlan: (back) => {
        closeModal();
        at = Math.max(0, game.plan.indexOf(game.prof ? 'meeting' : 'leisure'));
        teach = { plan: game.plan.slice(), back: () => { teach = null; modal = 'guide'; renderPlan(); back(true); } };
        renderPlan();
      },
      onDone: () => { closeModal(); begin(); }
    });
  }

  const pair = (key, on, text) => `<button class="btn" data-pick data-mini="${key}" data-on="${on}" aria-pressed="${!!MINI.settings[key] === on}">${MTEXT.menu[text]}</button>`;
  // 「？」選單：重看教學、換版面、小遊戲設定
  function openMenu() {
    if (modal || !game || game.over) return;
    openModal('menu', `<h2>選單</h2>
      <div class="pick-row"><b>${T.view.title}</b><div class="view-pick">${viewButtons()}</div></div>
      <div class="pick-row"><b>${MTEXT.menu.title}</b><div class="view-pick">${pair('off', false, 'on')}${pair('off', true, 'off')}</div></div>
      <div class="pick-row"><b></b><div class="view-pick">${pair('slow', false, 'normal')}${pair('slow', true, 'slow')}</div></div>
      <div class="pick-row"><b>教學</b><div><button class="btn" id="menu-guide">重看教學</button></div></div>
      <div class="foot"><button class="btn primary" id="ok">回到遊戲</button></div>`, (e) => { if (e.key === 'Escape') resume(); });
    wireView($('modal'));
    const list = $('modal').querySelectorAll('[data-mini]');
    list.forEach((b) => {
      b.onclick = () => {
        MINI.set(b.dataset.mini, b.dataset.on === 'true');
        K.setMinis(game, !MINI.settings.off);
        list.forEach((x) => x.setAttribute('aria-pressed', String(String(MINI.settings[x.dataset.mini]) === x.dataset.on)));
      };
    });
    $('menu-guide').onclick = () => { closeModal(); replayGuide(); };
    $('ok').onclick = resume;
    focusOn('ok');
  }

  // 重看教學：只有說明，不會動到目前的配置
  function replayGuide() {
    if (modal || !game || game.over) return;
    $('money-detail').hidden = true;
    openModal('guide', '');
    $('modal').hidden = true;
    GUIDE.cards(() => GUIDE.tour({ onDone: resume }), resume);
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

  const canRun = () => game && !game.over && !game.pending && !modal && !teach && !$('play-screen').hidden;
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
    if (teach) {
      if (planChanged()) teach.back();
    } else if (game.pending && !planAsked()) openChoice();
    else if (!blocked()) {
      passMonth();
      afterStep();
    }
  }

  // 照目前配置跑到下一個需要抉擇的時候
  function skip() {
    if (modal || teach || !game || game.over) return;
    if (game.pending && !planAsked()) openChoice();
    else if (!blocked()) {
      do passMonth(); while (!game.pending && !game.over);
      afterStep();
    }
  }

  // 每次前進或做完抉擇之後，決定接下來要做什麼
  function afterStep() {
    if (game.slowDown && speed !== 1) setSpeed(1);
    saveRecent();
    saveMinis();
    render(true);
    if (game.month === C.time.gradMonth + 1 && !game.running && !game.pending && !game.over) SOUND.cue('overtime');
    if (game.over) {
      clearTimeout(timer);
      setTimeout(showEnding, 900); // 留一點時間看最後的數值變化
    } else if (game.pending && !planAsked()) openChoice();
    else schedule();
  }

  function setSpeed(n) {
    speed = n;
    $('speeds').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === n)));
    schedule();
  }

  /* ---------------- 主畫面 ---------------- */
  function buildStatic() {
    document.querySelectorAll('.card[data-card]').forEach((card) => {
      if (card.querySelector('.cap')) return;
      const cap = document.createElement('button');
      cap.className = 'cap';
      cap.textContent = CARDS[card.dataset.card];
      cap.setAttribute('aria-expanded', 'true');
      cap.onclick = () => cap.setAttribute('aria-expanded', String(!card.classList.toggle('closed')));
      card.prepend(cap);
    });
    $('status').innerHTML = BAR_STATS.map((k) => `
      <div class="stat c-${k}" id="stat-${k}">
        <div class="head"><span>${k === 'favor' ? '教授好感度' : T.stats[k]}</span><span class="extra"></span><span class="num"></span></div>
        <div class="bar"><div class="fill"></div>${k === 'favor' ? `<div class="mark" style="left:${C.oral.favor}%"></div>` : ''}</div>
        <small>${T.statNotes[k]}</small>
      </div>`).join('');
    $('skills').innerHTML = SKILLS.map((k) => `
      <div class="skill c-${k}" id="stat-${k}"><span>${T.stats[k]}</span><div class="bar"><div class="fill"></div></div><b class="num"></b></div>`).join('') + `<p>${T.skillNote}</p>`;
    $('oral').innerHTML = ['months', 'credits', 'progress', 'favor'].map((k) => `
      <div class="need" id="need-${k}"><span>${{ months: '時間', credits: '學分', progress: '進度', favor: '好感' }[k]}</span>
        <div class="bar ${k === 'months' ? 'c-slots' : k === 'credits' ? 'c-lit' : 'c-' + k}"><div class="fill"></div>${k === 'progress' ? '<div class="mark"></div>' : ''}</div><b></b></div>`).join('') + '<p></p>';
    $('wallet').innerHTML = `
      <div class="total"><span>存款</span><button class="btn small" id="detail" aria-expanded="false">明細</button><button class="btn small" id="shop" hidden>開店</button><span class="num"></span></div>
      <div class="flow"></div>`;
    $('log').innerHTML = '';
    $('money-detail').hidden = true;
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
    $('detail').onclick = () => {
      $('money-detail').hidden = !$('money-detail').hidden;
      renderWallet(false);
    };
  }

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
    for (const k of BAR_STATS.concat(SKILLS)) {
      const box = $('stat-' + k);
      if (k === 'favor') box.querySelector('small').textContent = game.prof ? T.statNotes.favor : T.profs.none;
      if (k === 'favor' && !game.prof) {
        box.querySelector('.fill').style.width = 0;
        box.querySelector('.num').textContent = '—';
        continue;
      }
      box.querySelector('.fill').style.width = s[k] + '%';
      box.classList.toggle('low', (k === 'sanity' && s[k] < C.alerts.sanity) || (k === 'stress' && s[k] >= C.stress.warn));
      change(box, box.querySelector('.num'), k, animate, BAR_STATS.includes(k));
    }
    renderStress();
    renderOral(animate);
    renderWallet(animate);
    renderDelta();
    renderPlan();
    renderPeople();
    renderOngoing();
    renderScene();
    renderLog(animate);
    renderPads();
    renderBar();
    shown = Object.assign({}, s);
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
    showTab(target === '.controls' ? 'log' : target.includes('plan') ? 'plan' : 'status');
    document.querySelector(target).scrollIntoView({ block: 'start' });
  };
  function renderBar() {
    const s = game.stats;
    const m = monthNow();
    const cell = (k, name) => {
      const none = k === 'favor' && !game.prof;
      const low = (k === 'sanity' && s[k] < C.alerts.sanity) || (k === 'stress' && s[k] >= C.stress.warn);
      return `<div class="c-${k}${low ? ' low' : ''}"><span>${name}</span><b>${none ? '—' : num(Math.round(s[k]))}</b>${k === 'money' ? '' : `<div class="bar"><div class="fill" style="width:${none ? 0 : s[k]}%"></div></div>`}</div>`;
    };
    $('m-bar').innerHTML = `<p><b>${game.resting ? '休養中' : ['碩一', '碩二', '碩三'][K.yearOf(m)]}　第 ${m} 個月</b>（${calendar(m)} 月）${vacation(m)}</p>
      <button class="btn" id="m-help" aria-label="選單">？</button>
      <div class="m-stats">${cell('sanity', '精神')}${cell('stress', '壓力')}${cell('favor', '好感')}${cell('money', '存款')}</div>`;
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

  // 上個月從頭到尾的變化，停住時一直看得到
  function renderDelta() {
    const [a, b] = game.history.slice(-2);
    const cap = document.querySelector('[data-card="delta"] .cap');
    if (!b) {
      cap.textContent = '上個月的變化';
      $('delta').innerHTML = '<p>過完第一個月，這裡會顯示變化。</p>';
      return;
    }
    cap.textContent = `${calendar(b.month)} 月的變化`;
    const social = Math.round((b.social - a.social) * 10) / 10;
    const extra = [b.credits > a.credits ? `學分 +${b.credits - a.credits}` : '', social ? `<b class="c-social">人際關係 ${signed(social)}</b>` : ''].filter(Boolean);
    $('delta').innerHTML = `<dl>${['progress', 'lit', 'sanity', 'exp', 'stress', 'insight', 'favor', 'money'].map((k) => {
      if (a[k] === null || b[k] === null) return `<div><dt>${T.stats[k]}</dt><dd>—</dd></div>`;
      const d = Math.round((b[k] - a[k]) * 10) / 10;
      return `<div class="${d ? 'c-' + k : ''}"><dt>${T.stats[k]}</dt><dd>${d ? signed(d) : '0'}</dd></div>`;
    }).join('')}</dl>${extra.length ? `<p>${extra.join('　')}</p>` : ''}`;
  }

  // 壓力分階段提示，並在需要時露出求助按鈕
  function renderStress() {
    const v = game.stats.stress;
    const level = game.resting ? 'rest' : v >= C.stress.urgent ? 'urgent' : v >= C.stress.warn ? 'warn' : v >= C.stress.hint ? 'hint' : '';
    $('stat-stress').querySelector('small').textContent = level ? T.stressNotes[level] : T.statNotes.stress;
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

  function renderStudent() {
    const s = game.stats;
    const mood = s.sanity < 35 || s.stress >= C.stress.warn ? 'tired' : s.sanity >= 65 && s.stress < C.stress.hint ? 'good' : 'plain';
    const sem = game.semester;
    $('student').innerHTML = `
      <div class="photo">${SCENES.avatar(mood, game.gender)}</div>
      <dl>
        <dt>姓名</dt><dd>${esc(player.name)}</dd>
        <dt>領域</dt><dd>${T.fields[game.field].name}</dd>
        <dt>背景</dt><dd>${T.backgrounds[game.background].name}</dd>
        <dt>居住</dt><dd>${T.livings[game.living].name}</dd>
        <dt>學分</dt><dd>${game.credits}/${C.course.credits}${sem ? `，修 ${sem.courses} 門` : ''}</dd>
        <dd class="wide"><span>歷年 GPA</span> ${gpaText(K.gpaOf(game))}<button class="btn small" id="gpa" aria-expanded="false">各學期</button></dd>
      </dl>`;
    $('gpa').onclick = () => { $('gpa-detail').hidden = !$('gpa-detail').hidden; renderGpa(); };
    renderGpa();
  }

  const gpaText = (n) => (n === null || n === undefined ? '—' : n.toFixed(2));
  // 各學期的成績，從學生證打開
  function renderGpa() {
    const box = $('gpa-detail');
    $('gpa').setAttribute('aria-expanded', String(!box.hidden));
    if (box.hidden) return;
    const row = (x) => `<tr><td>${T.terms[x.start]}</td><td>${x.courses} 門${x.failed ? `，被當 ${x.failed}` : ''}</td><td>${num(x.grade)} 分</td><td><b>${gpaText(x.gpa)}</b></td></tr>`;
    box.innerHTML = `<h2>各學期 GPA</h2>${panelClose}${game.grades.length ? `<table>${game.grades.map(row).join('')}</table><p>歷年 <b>${gpaText(K.gpaOf(game))}</b>，依學分加權，滿分 ${C.gpa.max}</p>` : '<p>—　第一次期末考後才有成績</p>'}`;
  }

  function renderOral(animate) {
    const gap = K.oralStatus(game);
    const s = game.stats;
    const fill = {
      months: (game.month / C.time.gradMonth) * 100, credits: (game.credits / C.course.credits) * 100,
      progress: s.progress, favor: game.prof ? (s.favor / C.oral.favor) * 100 : 0
    };
    for (const k of Object.keys(gap)) {
      const row = $('need-' + k);
      row.querySelector('.fill').style.width = Math.min(100, fill[k]) + '%';
      const b = row.querySelector('b');
      b.className = gap[k] ? '' : 'ok';
      b.textContent = k === 'favor' && !game.prof ? '還沒有教授' : gap[k] ? `還差 ${num(gap[k])}${k === 'months' ? ' 個月' : ''}` : '已達標';
    }
    const cap = K.progressCap(game);
    const mark = $('need-progress').querySelector('.mark');
    mark.hidden = cap === 100;
    mark.style.left = cap + '%';
    if (animate && shown && shown.progress !== s.progress) addFloat($('need-progress'), 'progress', s.progress - shown.progress);
    $('oral').querySelector('p').textContent = !game.prof ? `${T.profs.none}，找到以後才能定題目` : cap === 100
      ? '四項都達標，月底口試一定通過'
      : `通過${cap === C.milestones.topic.cap ? '定題目' : '中段報告'}前，進度上限 ${cap}`;
  }

  // 手機版的明細會蓋住打開它的按鈕，要能直接關掉
  const panelClose = '<button class="btn panel-close">關閉</button>';
  for (const [panel, button] of [['money-detail', 'detail'], ['gpa-detail', 'gpa']]) {
    $(panel).addEventListener('click', (e) => { if (e.target.closest('.panel-close')) $(button).click(); });
  }

  function runwayText(f) {
    if (f.runway === Infinity) return f.net < 0 ? '存款變少後，家裡會恢復匯錢' : '收支打平以上';
    return `還能撐約 ${f.runway < 10 ? num(f.runway) : Math.round(f.runway)} 個月`;
  }

  const netLoan = () => fill(T.netLoan, { n: num(game.stats.money - K.loanTotal(game)) });

  function renderWallet(animate) {
    const f = K.finance(game);
    const gap = K.runwayGap(game); // 歸零過一次，要撐到下次開學才安全
    const low = f.runway < C.money.lowRunway || !!gap;
    const total = $('wallet').querySelector('.total');
    const n = total.querySelector('.num');
    n.classList.toggle('warn', low);
    n.classList.toggle('long', game.stats.money >= 1000000); // 中了頭獎，數字變長
    change(total, n, 'money', animate, true);
    total.style.setProperty('--num', Math.max(n.scrollWidth, num(game.stats.money).length * 21) + 'px'); // 浮字放在存款左邊，數字再長也不會疊到
    $('wallet').querySelector('.flow').innerHTML = `
      <span>收入</span><b>${num(f.totalIncome)}</b><span>支出</span><b>${num(f.totalCosts)}</b>
      <span>淨額</span><b>${signed(f.net)}</b><span>學貸</span><b>${num(K.loanTotal(game))}</b>
      ${K.loanTotal(game) ? `<b class="wide">${netLoan()}</b>` : ''}
      <b class="wide ${low ? 'warn' : ''}">${game.broke ? '存款回正前，每月至少 2 格打工' : gap ? `還能撐約 ${num(gap.left)} 個月，離開學 ${gap.next} 個月` : runwayText(f)}</b>`;
    $('shop').hidden = !K.canOpenShop(game);
    renderMoneyDetail(f);
  }

  function renderMoneyDetail(f) {
    const box = $('money-detail');
    $('detail').setAttribute('aria-expanded', String(!box.hidden));
    if (box.hidden) return;
    const grant = K.grantFor(game);
    const row = (x, sign) => `<dt>${T.moneyItems[x.id]}</dt><dd>${x.paused ? T.homePaused : sign + num(x.amount)}</dd>`;
    const own = C.backgrounds[game.background];
    box.innerHTML = `<h2>每月收支明細</h2>${panelClose}<dl>${f.income.map((x) => row(x, '+')).join('')}${f.costs.map((x) => row(x, '−')).join('')}
      <dt class="sum">淨額</dt><dd class="sum">${signed(f.net)}</dd></dl>
      <p>${f.income[0].id === 'aid' ? T.aidNote : T.stipendNote}${game.covered ? T.phone.lotto.wallet : ''}${f.paused ? fill(T.homePausedNote, { stop: num(own.homeStop) }) : ''}</p>
      <p>${!own.tuition ? '學雜費全額減免。' : own.noLoan ? `學雜費每學期 ${num(own.tuition)}，開學時直接繳。` : `學雜費每學期 ${num(own.tuition)}，開學時再決定自己繳或貸款。就學貸款在學期間不用還。`}${K.loanTotal(game) ? `目前貸款：學雜費 ${num(game.studentLoan)}，生活費 ${num(game.livingLoan)}。` : ''}${grant.need ? `家境獎學金每學期 ${num(grant.need)}。` : ''}成績優等（${C.course.grade.merit} 分以上），下學期可申請 ${num(C.money.meritGrant)}。</p>
      <p>開飲料店：存款扣掉學貸 ${num(Math.max(0, game.stats.money - K.loanTotal(game)))}/${num(C.shop.money)}，打工 ${game.tally.cells.work}/${C.shop.workCells} 格。</p>`;
  }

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
    const alert = K.activeAlerts(game)[0];
    if (alert === 'money2') {
      const gap = K.runwayGap(game);
      return `存款還能撐約 ${num(gap.left)} 個月，離開學 ${gap.next} 個月。再歸零就要休學`;
    }
    if (alert) return ALERT_NOTES[alert];
    if (K.trainingAt(game, K.actingMonth(game))) return '這個月要訓練學弟妹，會佔 1 格，按下後再選讓出哪一格';
    const exam = K.examOf(game, K.actingMonth(game));
    if (exam) return `這個月${T.choices.exam[exam].title}，成績${gradeText()}`;
    if (!game.prof) return `${T.profs.none}，先讀論文。方向還沒定，進度會很慢`;
    if (game.semester) return `修 ${game.semester.courses} 門，成績${gradeText()}`;
    if (game.holiday) return `${T.seasons[game.holiday.id]}：${T.choices[game.holiday.id].options[game.holiday.key].label}。沒有修課格，四格都歸你`;
    return '先點格子，再選行動。這個月就生效，之後每月沿用';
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
  const planChanged = () => game.plan.some((a, i) => a !== teach.plan[i]);
  // 有別的抉擇在等、或正在休養時不能改
  const canEdit = () => !game.over && !game.resting && (!modal || modal === 'guide') && (!game.pending || planAsked());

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
    if (teach) return [game.prof ? T.tutorial.example : T.tutorial.exampleAlone, false];
    if (issues.some((x) => x.must)) return [fill(T.planIssues.empty, issues.find((x) => x.must)), true];
    if (skips) return [skipText(skips), true];
    if (game.plan[at] === 'course' && !modal) return ['這格是修課，換掉就算翹課，成績會下降', true];
    if (cash) return [fill(T.planIssues[cash.id], { after: num(cash.after) }), true];
    const note = planNote();
    return [note, game.tired || game.broke || K.activeAlerts(game).length || note.includes('grade fail')];
  }

  const OPENING = { prof: '找教授', semester: '開學', winter: '放寒假', summer: '放暑假' };
  function goLabel(cells) {
    if (teach) return '改好了';
    if (game.pending && !planAsked()) return '回到抉擇';
    if (mode === 'auto' && !confirm && !game.pending) return playing ? '暫停' : '繼續';
    if (K.openingNext(game)) return OPENING[K.openingNext(game)];
    if (Object.keys(skipsNow()).length) return '翹課並過這個月';
    return planAsked() && cells.every(Boolean) ? '就這樣過' : '過這個月';
  }

  // 天使教授：這個月的配置有沒有達到自主
  function autoText(cells) {
    if (!game.prof || game.prof.type !== 'angel' || game.resting) return '';
    return K.autonomous(game, cells) ? '　<b class="c-money">自主：達成</b>' : '　<b class="c-stress">自主：未達成</b>';
  }

  function renderPlan() {
    const card = document.querySelector('[data-card="plan"]');
    const focus = document.activeElement && card.contains(document.activeElement) && document.activeElement.dataset.f;
    const skips = skipsNow();
    const cells = K.monthPlan(game, K.actingMonth(game));
    const edit = canEdit();
    const ready = edit && (teach || confirm || planAsked() || (mode === 'step' && canRun()));
    card.classList.toggle('ready', !!ready);
    if (at >= cells.length || (cells.includes(null) && cells[at])) at = Math.max(0, cells.indexOf(null));
    if (!edit) onCourse = false;
    leaveCourse();
    const [line, warn] = game.resting ? [planNote(), false] : planLine(cells);
    const label = goLabel(cells);
    $('plan').innerHTML = `
      <div class="slots">${cells.map((a, i) => {
        const note = !a ? '<em>待安排</em>' : skips[i] ? '<em>翹課，再點取消</em>' : '';
        return `<button class="slot${!a || skips[i] ? ' bad' : a === 'course' ? ' locked' : ''}" data-f="s${i}" data-i="${i}" aria-pressed="${edit && i === at}" ${edit ? '' : 'disabled'}>${a ? T.actions[a].name : '空著'}${note}</button>`;
      }).join('')}</div>
      <div class="line"><p class="${warn ? 'warn' : ''}">${line}</p><span>文獻存量 ${game.papers}${autoText(cells)}</span></div>
      <div class="acts">${K.FREE.map((id, i) => `
        <button class="act" data-f="a${i}" data-id="${id}" title="${T.actions[id].note}" ${!edit || unusable(id) ? 'disabled' : ''}><b><i>${i + 1} </i>${T.actions[id].name}</b><small class="note">${T.actions[id].note}</small><div class="fx">${K.locked(game, id) ? `<span class="plain">${T.profs.locked}</span>` : actionFx(id)}</div></button>`).join('')}
        <button class="btn primary" id="go" data-f="go" ${game.over || (cells.includes(null) && (planAsked() || !K.openingNext(game))) || (teach && !planChanged()) ? 'disabled' : ''}>${label}</button></div>
      <div class="forecast"><span>${game.resting ? '好好休息，其他的之後再說' : '這個月大約'}</span><div class="fx">${game.resting ? '' : fx(K.forecast(game, cells))}</div></div>`;
    $('plan').querySelectorAll('.slot').forEach((b) => { b.onclick = () => pickSlot(+b.dataset.i); });
    $('plan').querySelectorAll('.act').forEach((b) => { b.onclick = () => assign(b.dataset.id); });
    $('go').onclick = () => {
      if (mode === 'auto' && !confirm && !game.pending && !teach) setPlaying(!playing);
      else go();
      renderPlan();
    };
    renderFoot();
    if (focus) {
      const b = $('plan').querySelector(`[data-f="${focus}"]`);
      if (b && !b.disabled) b.focus({ preventScroll: true });
    }
  }

  // 每格行動的效果，寫在行動按鈕上
  function actionFx(id) {
    const a = C.actions[id];
    const e = {};
    for (const k of ORDER) if (a[k] && k !== 'progress') e[k] = a[k];
    const progress = id === 'research' ? (game.papers > 0 ? '↑↑' : '↑') : a.progress ? ' ' + signed(a.progress) : '';
    return (progress && `<span class="c-progress">進度${progress}</span>`) + fx(e);
  }

  function renderPeople() {
    const s = game.stats;
    const type = game.prof && game.prof.type;
    const mood = { angel: ['有點擔心你', '默默關心', '很放心', '捨不得放人'], demon: ['盯得很緊', '還在考核', '點頭了', '捨不得放人'] };
    const prof = type ? `${T.profs[type].name}，${mood[type][s.favor >= 85 ? 3 : s.favor >= 60 ? 2 : s.favor >= 40 ? 1 : 0]}` : T.profs.none;
    const extra = type === 'demon' ? `抗壓性 ${game.tough}` : type === 'angel' && game.auto !== null ? `上個月${game.auto ? '有' : '沒有'}自主` : '';
    const senior = T.people.senior.moods[s.exp >= 45 ? 2 : s.exp >= 25 ? 1 : 0];
    const mate = game.resting || s.stress >= C.stress.warn ? '很關心你' : s.stress >= C.stress.hint ? '揪你吃飯' : '一起上課';
    const family = game.background === 'support' ? '互相撐著' : game.living === 'family' ? '天天見面' : '每週通話';
    $('people').innerHTML = `<div class="prof-line">${type ? SCENES.professorPic(type) : ''}<p>${prof}${extra ? `<small>${extra}</small>` : ''}</p></div><dl><dt>${T.people.senior.name}</dt><dd>${senior}</dd><dt>同學</dt><dd>${mate}</dd><dt>家人</dt><dd>${family}</dd><dt>${T.people.social}</dt><dd class="social c-social"><div class="bar"><div class="fill" style="width:${s.social}%"></div></div><b>${num(s.social)}</b></dd></dl>`;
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
    const key = [id, o.prof, o.night, o.tired, Math.floor(o.progress / 11)].join();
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
      html += `<i class="${c}${i === C.time.gradMonth ? ' gate' : ''}"></i>`;
    }
    $('pads').style.setProperty('--tick', MONTH_MS / speed + 'ms');
    $('pads').innerHTML = html;
    let terms = '';
    for (let i = 1; i <= game.limit;) {
      const s = K.seasonOf(i);
      const n = Math.min(s.end, game.limit) - i + 1;
      terms += `<span class="${s.id}" style="flex:${n}">${s.id === 'term' ? T.terms[i] : T.seasons[s.id]}</span>`;
      i += n;
    }
    $('pad-terms').innerHTML = terms;
    const at = (m) => ((m - 0.5) / game.limit) * 100;
    const notes = [
      ...(game.prof || !game.month ? [] : [[K.profMonth(game), '找教授', 0]]),
      [K.milestoneMonth(game, 'topic'), '定題目', game.passed.topic], [K.milestoneMonth(game, 'midterm'), '中段報告', game.passed.midterm],
      [C.time.gradMonth, `第 ${C.time.gradMonth} 個月起可口試`, 0], [game.limit - 0.8, '年限', 0]
    ];
    $('pad-notes').innerHTML = notes.map(([m, t, done]) => `<span class="${done ? 'done' : ''}" style="left:${at(m)}%">${done ? '已' : ''}${t}</span>`).join('');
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
    $('scene').classList.toggle('small', list.length > 1); // 讓出高度給碩班紀錄
    $('ongoing').innerHTML = !list.length ? '' : `<h2>${T.ongoing.title}</h2><ul>${list.map((x) => `<li><b>${ongoingName(x)}</b><div class="fx">${x.id === 'ease' ? `<span class="plain">${T.ongoing.easeNote}</span>` : `<span class="plain">${T.ongoing.each}</span>${fx(x.effects)}`}</div><small>${fill(T.ongoing.left, { n: x.left })}</small></li>`).join('')}</ul>`;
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
      text = e.short ? T.shorts[e.short].text : T.monthLines[line];
      if (e.skipped) chosen = `翹課 ${e.skipped} 次，成績下降`;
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
    } else text = fill(T.notes[e.id], e.call ? { who: callerName(e.call) } : e.data || {});
    return `<div class="entry${big ? ' big' : ''}${fresh ? ' new' : ''}"><time>${calendar(e.month)} 月</time><div>
      <p>${text}</p>${chosen ? `<p class="chosen">${chosen}</p>` : ''}<div class="fx">${fx(e.delta)}</div></div></div>`;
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
  }

  function closeModal() {
    SOUND.stop();
    MINI.stop();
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

  // 好感度提醒要帶入目前的預估
  function choiceStory(p, head) {
    if (p.type === 'alert' && p.id === 'money2') {
      const gap = K.runwayGap(game);
      return fill(head.text, { left: num(gap.left), next: gap.next });
    }
    if (p.type === 'event' && p.prev !== null) {
      const before = EVENTS[C.events[p.id].when.after].options[p.prev].label;
      return `<span class="prev">上次你選了「${before}」</span>${head.byPrev[p.prev]}`;
    }
    if (p.type === 'summer' && K.trainingAt(game, game.month + 1)) return head.byYear.stem;
    if (p.type !== 'alert' || p.id !== 'favor') return head.text;
    const f = K.favorForecast(game);
    return fill(head.text, { month: f.month, favor: num(f.favor), one: signed(f.oneCell), none: signed(f.none) });
  }

  function openChoice() {
    const p = game.pending;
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
  function openRing(p) {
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
  }

  /* ---------------- 小遊戲：玩法在 minigame.js 和 games/，這裡只把評價交給核心 ---------------- */
  function openMini(p) {
    let r = null;
    openModal('mini-box', '');
    MINI.play($('modal').querySelector('.box'), p.id, {
      seed: p.seed, level: p.level, prof: p.prof,
      onGrade(grade) {
        r = K.decide(game, grade);
        const m = r.mini || r; // 期末考的考前衝刺，回傳的是考試結果
        return fx(Object.assign({}, m.delta, { grade: m.reward.grade || 0 })) + (m.reward.oral ? `<span>${MTEXT.oral} ${signed(m.reward.oral)}</span>` : '');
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
    const picked = { courses: null, tuition: !p.canLoan ? 'pay' : p.canPay ? null : 'loan', living: p.living.length ? null : 0, grant: p.grant.total > 0 };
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
    openModal('semester', `
      <div class="top"><h2>${T.terms[K.currentSemester(game.month)]}開學</h2><button class="btn" id="hide">先收起來</button></div>
      <p class="story">${p.courses.length ? T.choices.semester.text : T.choices.semester.done}</p>
      ${rows.map(([name, html]) => `<div class="pick-row${name === '選課' ? ' courses' : ''}"><b>${name}</b><div>${html}</div></div>`).join('')}
      <div class="foot"><button class="btn primary" id="apply">確定</button></div>`,
    (e) => {
      const n = p.courses[+e.key - 1];
      if (n !== undefined) set('courses', String(n));
      else if (e.key === 'Escape') hideChoice();
    });
    const ready = () => (!p.courses.length || picked.courses !== null) && (!p.tuition || picked.tuition) && picked.living !== null;
    function set(group, value) {
      picked[group] = group === 'courses' || group === 'living' ? +value : group === 'grant' ? value === 'true' : value;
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
    if (modal) {
      if (modalKeys) modalKeys(e);
      return;
    }
    if (e.key === ' ' && e.target.id === 'mute') return; // 讓喇叭按鈕自己處理
    if (e.key === ' ') {
      SOUND.play('page');
      e.preventDefault(); // 避免同時按到有焦點的按鈕
      if (mode === 'auto' && !confirm && !game.pending && !teach) setPlaying(!playing);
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
  if (MINI.games[direct.get('game')]) showPractice({ game: direct.get('game'), seed: Math.round(Number(direct.get('seed'))) || 0 });
  else if (demo && (demo.month || demo.jobs)) startDemo(demo);
  else showTitle();
})();
