/* 人生開局：先選模式，命運轉盤用抽的，自訂人生自己選。名字和研究領域都由玩家決定。
 * 轉盤的結果先抽好，動畫只是轉到那一格，所以跳過動畫不影響結果。 */
globalThis.GS_OPENING = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const K = globalThis.GS_CORE;
  const SPIN_MS = 2600;
  const COLORS = ['#e6a566', '#5cd9ec', '#90e070', '#f594bd'];
  const WHEELS = {
    background: { title: '家庭背景', keys: Object.keys(C.backgrounds), text: T.backgrounds },
    living: { title: '居住方式', keys: Object.keys(C.livings), text: T.livings }
  };
  const num = (n) => n.toLocaleString('en-US').replace('-', '−');
  const signed = (n) => (n > 0 ? '+' : '') + num(n);

  let root = null;
  let done = null;
  let name = '小研';
  let field = '';
  let result = null;
  let turns = { background: 0, living: 0 };
  let timer = 0;
  let mode = 'custom';
  let gender = ''; // 選過以後，換模式也會記得

  // 第一次玩推薦自訂人生，免得一開始就抽到最難的開局
  const KEY = 'grad-sim-played';
  let played = false;
  try { played = localStorage.getItem(KEY) === '1'; } catch (e) { /* 存不了就算了 */ }
  const FIRST = { background: 'middle', living: 'family' };

  // 難度依模擬畢業率分級，資料在 config.js
  function level(o) {
    const [grad, ontime] = C.difficulty.rates[o.living][o.background];
    const id = C.difficulty.levels.find((x) => grad >= x.grad && ontime >= x.ontime).id;
    return `<span class="level ${id}">${T.difficulty[id]}</span>`;
  }

  function wheelSvg(id) {
    const w = WHEELS[id];
    const n = w.keys.length;
    const slice = 360 / n;
    const point = (deg, r) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return `${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`;
    };
    const parts = w.keys.map((k, i) => {
      const from = i * slice - slice / 2;
      return `<path fill="${COLORS[i]}" d="M200 200L${point(from, 190)}A190 190 0 0 1 ${point(from + slice, 190)}z"/>` +
        `<text transform="rotate(${i * slice} 200 200)" x="200" y="${n > 2 ? 78 : 92}" text-anchor="middle">${w.text[k].name}</text>`;
    }).join('');
    return `<svg viewBox="0 0 400 400" id="wheel-${id}" class="wheel" aria-hidden="true">${parts}
      <circle cx="200" cy="200" r="190" fill="none" stroke="#15191a" stroke-width="10"/><circle cx="200" cy="200" r="30" fill="#15191a"/></svg>`;
  }

  function start(el, onDone) {
    root = el;
    done = onDone;
    chooseGender();
  }

  function chooseGender() {
    clearTimeout(timer);
    root.innerHTML = `<h1>你是誰</h1><p class="opening-sub">${T.genderNote}</p><div class="genders">${Object.keys(T.genders).map((id) =>
      `<button class="gender" data-id="${id}" aria-pressed="${gender === id}">${globalThis.GS_SCENES.avatar('good', id)}<b>${T.genders[id].name}</b></button>`).join('')}</div>`;
    root.querySelectorAll('.gender').forEach((b) => { b.onclick = () => { gender = b.dataset.id; chooseMode(); }; });
  }

  function chooseMode() {
    clearTimeout(timer);
    const card = (id, first) => `<button class="mode${first ? ' first' : ''}" data-id="${id}">
      ${first ? '<em>第一次玩推薦</em>' : ''}<b>${T.modes[id].name}</b><span>${T.modes[id].text}</span>${first ? `<span class="hint">${T.modes.first}</span>` : ''}</button>`;
    root.innerHTML = `<div class="opening-head"><h1>人生開局</h1><button class="btn" id="gender">換角色</button></div><div class="modes">${card('wheel')}${card('custom', !played)}</div>`;
    root.querySelector('#gender').onclick = chooseGender;
    root.querySelectorAll('.mode').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.id;
        if (mode === 'wheel') showWheel();
        else showCustom();
      };
    });
    if (!played) root.querySelector('.mode.first').focus({ preventScroll: true });
  }

  // 兩種模式共用的底列：名字、研究領域、開始
  const foot = (extra) => `
      <div class="opening-foot">
        <span class="me">${globalThis.GS_SCENES.avatar('good', gender)}</span>
        <label>名字<input id="name" maxlength="8" autocomplete="off"></label>
        <span class="label">研究領域</span>
        <div class="fields" role="group" aria-label="研究領域">${Object.keys(T.fields).map((id) => `<button data-id="${id}">${T.fields[id].name}</button>`).join('')}</div>
        <span class="grow"></span>
        ${extra}
        <button class="btn primary big" id="begin">開始碩班</button>
      </div>`;
  const head = (id) => `<div class="opening-head"><h1>${T.modes[id].name}</h1><button class="btn" id="mode">換模式</button></div>`;

  function wireFoot() {
    root.querySelector('#name').value = name;
    root.querySelector('#name').oninput = (e) => { name = e.target.value.trim() || '小研'; };
    root.querySelector('#begin').onclick = begin;
    root.querySelector('#mode').onclick = chooseMode;
    root.querySelectorAll('.fields button').forEach((b) => { b.onclick = () => { field = b.dataset.id; drawFields(); }; });
    drawFields();
  }

  /* ---------------- 自訂人生 ---------------- */
  function showCustom() {
    result = Object.assign({}, FIRST);
    root.innerHTML = `${head('custom')}
      <div class="opening custom">
        <div class="choices">${Object.keys(WHEELS).map((id) => `<h2>${WHEELS[id].title}</h2><div class="cards ${id}"></div>`).join('')}</div>
        <div id="brief" class="card"></div>
      </div>${foot('')}`;
    wireFoot();
    drawCustom();
  }

  function drawCustom() {
    for (const id of Object.keys(WHEELS)) {
      const w = WHEELS[id];
      const box = root.querySelector('.cards.' + id);
      box.innerHTML = w.keys.map((k) => {
        const o = Object.assign({}, result, { [id]: k });
        return `<button class="origin" data-k="${k}" aria-pressed="${result[id] === k}"><b>${w.text[k].name}</b>${level(o)}
          <span>每月 ${signed(K.finance(K.createGame(Object.assign({ seed: 0 }, o)), []).net)}</span></button>`;
      }).join('');
      box.querySelectorAll('.origin').forEach((b) => {
        b.onclick = () => {
          result[id] = b.dataset.k;
          drawCustom();
          root.querySelector(`.cards.${id} [data-k="${result[id]}"]`).focus({ preventScroll: true });
        };
      });
    }
    root.querySelector('#brief').innerHTML = brief();
  }

  /* ---------------- 命運轉盤 ---------------- */
  function showWheel() {
    result = null;
    turns = { background: 0, living: 0 };
    root.innerHTML = `${head('wheel')}
      <div class="opening">
        ${Object.keys(WHEELS).map((id) => `
          <div class="wheel-box"><h2>${WHEELS[id].title}</h2><div class="wheel-frame">${wheelSvg(id)}</div><p id="got-${id}"></p></div>`).join('')}
        <div id="brief" class="card"></div>
      </div>${foot('<button class="btn big" id="spin"></button>')}`;
    wireFoot();
    draw('ready');
  }

  function drawFields() {
    root.querySelectorAll('.fields button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === field)));
    const begin = root.querySelector('#begin');
    begin.disabled = !field;
    begin.textContent = field ? '開始碩班' : '先選研究領域';
  }

  function draw(state) {
    const spin = root.querySelector('#spin');
    const begin = root.querySelector('#begin');
    spin.textContent = { ready: '轉動', spinning: '跳過動畫', settled: '重抽' }[state];
    spin.onclick = state === 'spinning' ? settle : roll;
    spin.classList.toggle('primary', state === 'ready');
    begin.hidden = state !== 'settled';
    root.querySelector('#brief').innerHTML = state === 'settled' ? brief() : `
      <div class="brief-body"><h2>${state === 'ready' ? '先看看你拿到什麼牌' : '轉盤轉動中'}</h2>
      <p>家裡的狀況和住在哪裡，會決定每個月的收入和開銷。不滿意可以重抽，現實裡沒有這個按鈕。</p></div>`;
    for (const id of Object.keys(WHEELS)) {
      root.querySelector('#got-' + id).textContent = state === 'settled' ? WHEELS[id].text[result[id]].name : '';
    }
  }

  const pick = (keys) => keys[Math.floor(Math.random() * keys.length)];

  function roll() {
    result = { background: pick(WHEELS.background.keys), living: pick(WHEELS.living.keys) };
    for (const id of Object.keys(WHEELS)) {
      const keys = WHEELS[id].keys;
      const slice = 360 / keys.length;
      const target = -keys.indexOf(result[id]) * slice + (Math.random() - 0.5) * slice * 0.6;
      const base = Math.ceil(turns[id] / 360) * 360 + 360 * 5; // 至少多轉五圈
      turns[id] = base + target;
      const el = root.querySelector('#wheel-' + id);
      el.style.transition = `transform ${id === 'living' ? SPIN_MS : SPIN_MS - 500}ms cubic-bezier(0.12, 0.7, 0.14, 1)`;
      el.style.transform = `rotate(${turns[id]}deg)`;
    }
    draw('spinning');
    globalThis.GS_SOUND.spin(SPIN_MS);
    clearTimeout(timer);
    timer = setTimeout(settle, SPIN_MS + 100);
  }

  function settle() {
    clearTimeout(timer);
    globalThis.GS_SOUND.stop();
    globalThis.GS_SOUND.play('stop');
    for (const id of Object.keys(WHEELS)) root.querySelector('#wheel-' + id).style.transition = 'none';
    draw('settled');
  }

  function brief() {
    const g = K.createGame({ seed: 0, background: result.background, living: result.living });
    const f = K.finance(g, []);
    const need = C.backgrounds[result.background].needGrant;
    const tuition = C.backgrounds[result.background].tuition;
    const loan = C.backgrounds[result.background].livingLoan[result.living];
    const line = (x, sign) => `<dt>${T.moneyItems[x.id]}</dt><dd>${sign}${num(x.amount)}</dd>`;
    const monthly = {}; // 家庭背景和居住方式每月固定的狀態變化，加在一起寫
    for (const x of [C.backgrounds[result.background].monthly, C.livings[result.living].monthly]) for (const k of Object.keys(x)) monthly[k] = (monthly[k] || 0) + x[k];
    const mood = Object.keys(monthly).filter((k) => monthly[k]).map((k) => `${T.stats[k]} ${signed(monthly[k])}`).join('、');
    return `<div class="brief-body">
      <h2>${T.backgrounds[result.background].name}，${T.livings[result.living].name}${level(result)}<small>${T.difficultyNote}</small></h2>
      <p>${T.backgrounds[result.background].text}</p>
      <p>${T.livings[result.living].text}</p>
      <dl>${f.income.map((x) => line(x, '+')).join('')}${f.costs.map((x) => line(x, '−')).join('')}
        <dt class="wide sum">每月淨額</dt><dd class="sum ${f.net < 0 ? 'warn' : 'c-money'}">${signed(f.net)}</dd>
        <dt class="wide">起始存款</dt><dd>${num(g.stats.money)}</dd></dl>
      <p class="brief-note">${[
        tuition ? `學雜費每學期 ${num(tuition)}，${C.backgrounds[result.background].noLoan ? T.loanNotes.income + '，不能貸款' : '可以辦就學貸款'}` : '學雜費全額減免',
        f.net < 0 ? `不打工的話，存款約可撐 ${(g.stats.money / -f.net).toFixed(1)} 個月` : '不打工也過得去',
        loan ? `開學時存款低於 ${num(loan.below)}，可以加貸生活費，最多 ${num(Math.max(...loan.amounts))}` : '',
        need ? `每學期可申請家境獎學金 ${num(need)}` : '',
        mood ? `每月固定變化是${mood}` : ''
      ].filter(Boolean).join('。')}。</p></div>`;
  }

  function begin() {
    played = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* 存不了就算了 */ }
    done({ background: result.background, living: result.living, name, field, mode, gender });
  }

  return { start };
})();
