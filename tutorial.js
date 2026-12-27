/* 新手引導：開局前的四張卡片，和開學前的逐步標亮教學。
 * 只管自己的畫面。暫停時間、打開配置視窗由 ui.js 負責。
 * 看完或跳過後記在瀏覽器裡，下次不再自動出現；頂列的「？」可以重看。 */
globalThis.GS_TUTORIAL = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  // 文字裡的數字從 config.js 帶入，改平衡時不用改教學
  const VALUES = Object.assign({ credits: C.course.credits, midterm: C.course.exams.midterm.at, final: C.course.exams.final.at }, C.time, C.oral);
  const T = JSON.parse(JSON.stringify(globalThis.GS_TEXT.tutorial).replace(/\{(\w+)\}/g, (all, k) => VALUES[k]));
  const KEY = 'grad-sim-tutorial';
  const W = 1920;
  const H = 1080;
  const $ = (id) => document.getElementById(id);

  // 有些瀏覽器不讓本機檔案存資料，存不了就只記到關掉分頁為止
  let seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { /* 存不了就算了 */ }
  const demo = new URLSearchParams(location.search).get('demo') === '1';

  function finish() {
    seen = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* 存不了就算了 */ }
    close();
  }

  // 引導開著時，後面的畫面不能點也不能用 Tab 跳過去
  function open(html, cls) {
    document.querySelectorAll('.screen').forEach((s) => { s.inert = true; });
    $('guide').className = cls;
    $('guide').hidden = false;
    $('guide').innerHTML = html;
  }
  function close() {
    document.querySelectorAll('.screen').forEach((s) => { s.inert = false; });
    $('guide').hidden = true;
    $('guide').innerHTML = '';
  }

  const foot = (i, n, next) => `<div class="foot"><button class="btn" id="guide-skip">跳過教學</button>
    <span class="count">${i + 1}/${n}</span><button class="btn primary" id="guide-next">${next}</button></div>`;
  function wire(next, skip) {
    $('guide-next').onclick = next;
    $('guide-skip').onclick = skip;
    $('guide-next').focus({ preventScroll: true });
  }

  // 前情提要。看完呼叫 onDone，跳過呼叫 onSkip
  function cards(onDone, onSkip) {
    const list = T.cards;
    const draw = (i) => {
      const c = list[i];
      open(`<div class="guide-card"><h2>${c.title}</h2><p class="story">${c.text}</p>
        ${c.list ? `<ul>${c.list.map(([a, how, b]) => `<li><span>${a}</span><em>${how}</em><b>${b}</b></li>`).join('')}</ul>` : ''}
        ${foot(i, list.length, i < list.length - 1 ? '下一張' : '知道了')}</div>`, 'cards');
      wire(() => { if (i < list.length - 1) draw(i + 1); else { close(); onDone(); } }, () => { finish(); onSkip(); });
    };
    draw(0);
  }

  // 標亮一個區塊，說明放在旁邊
  function spot(step, i, n, next, skip) {
    const last = i === n - 1;
    const mobile = globalThis.GS_VIEW.isMobile();
    if (mobile) globalThis.GS_VIEW.reveal(step.target);
    open(`<button class="spot" tabindex="-1" aria-hidden="true"></button>
      <div class="tip" role="dialog" aria-label="${step.title}"><h2>${step.title}</h2><p>${step.text}</p>${foot(i, n, step.button || (last ? '開始' : '下一步'))}</div>`, 'tour');
    const stage = $('stage').getBoundingClientRect();
    const scale = mobile ? 1 : stage.width / W;
    const r = document.querySelector(step.target).getBoundingClientRect();
    const box = { x: (r.left - stage.left) / scale - 8, y: (r.top - stage.top) / scale - 8, w: r.width / scale + 16, h: r.height / scale + 16 };
    const hole = $('guide').querySelector('.spot');
    Object.assign(hole.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' });
    hole.onclick = next;
    const tip = $('guide').querySelector('.tip');
    if (mobile) { // 說明固定在上面或下面，不擋到標亮區塊的開頭
      tip.classList.toggle('top', box.y > innerHeight / 2);
      wire(next, skip);
      return;
    }
    const gap = 28;
    let x = box.x + box.w + gap;
    let y = box.y;
    if (box.h < 90) { // 頂列：說明放下面
      x = box.x + box.w - tip.offsetWidth;
      y = box.y + box.h + gap;
    } else if (x + tip.offsetWidth > W - 30) {
      x = box.x - gap - tip.offsetWidth;
      if (x < 30) { // 左右都放不下：說明放上面
        x = box.x + (box.w - tip.offsetWidth) / 2;
        y = box.y - gap - tip.offsetHeight;
      }
    }
    tip.style.left = Math.max(30, x) + 'px';
    tip.style.top = Math.max(30, Math.min(y, H - 30 - tip.offsetHeight)) + 'px';
    wire(next, skip);
  }

  /* 逐步教學。editPlan(back) 讓玩家在主畫面實際改一格，改好後呼叫 back(true)。
   * 重看時不給 editPlan，就只有說明 */
  function tour(o) {
    const steps = T.steps.map((s) => (o.editPlan && s.practice ? Object.assign({}, s, s.practice) : s));
    const end = () => {
      finish();
      globalThis.GS_VIEW.reveal('[data-card="plan"]'); // 手機版回到配置頁
      o.onDone();
    };
    const go = (i) => {
      const next = () => {
        if (o.editPlan && steps[i].practice) {
          close();
          o.editPlan((changed) => go(changed ? i + 1 : i));
        } else if (i < steps.length - 1) go(i + 1);
        else end();
      };
      spot(steps[i], i, steps.length, next, end);
    };
    go(0);
  }

  return { cards, tour, needed: () => !seen && !demo };
})();
