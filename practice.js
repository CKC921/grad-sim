/* 練習室：每款小遊戲都能單獨玩，只記最佳評價，不影響正式進度。 */
globalThis.GS_PRACTICE = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const M = globalThis.GS_MINI;
  const TEXT = globalThis.GS_MINI_TEXT;
  const A = globalThis.GS_ACTS;
  const TABS = [['acts', '小動作'], ['C', '共用']].concat(Object.keys(C.mini.fields).map((f) => [C.mini.fields[f], T.fields[f].name]));
  let tab = 'C';
  let root = null;
  let back = null;

  // o.game 直接打開一款，o.seed 指定題目
  function start(el, onBack, o) {
    root = el;
    back = onBack;
    draw();
    if (o && o.act) { tab = 'acts'; draw(); openAct(o.act, o.seed); }
    if (o && o.game) { tab = o.game[0]; draw(); open(o.game, o.seed); }
  }
  function draw() {
    const list = C.mini.ready.filter((id) => id[0] === tab);
    const acts = Object.keys(T.acts);
    root.innerHTML = `
      <div class="room-head"><h1>${TEXT.room.title}</h1><p>${TEXT.room.note}</p><button class="btn" id="room-back">回開頭</button></div>
      <div class="room-tabs" role="group" aria-label="分類">${TABS.map(([id, name]) => `<button class="btn" data-pick data-tab="${id}" aria-pressed="${id === tab}">${name}</button>`).join('')}</div>
      <div class="room${tab === 'acts' ? ' small' : ''}">${tab === 'acts' ? acts.map((id) => `<button data-pick data-act="${id}">${A.iconOf(id)}<b>${T.acts[id][0]}</b><small class="${A.best[id] || ''}">${A.best[id] ? `最佳：${T.hand.grades[A.best[id]]}` : TEXT.room.none}</small></button>`).join('') : list.map((id) => {
    const g = M.best[id];
    return `<button data-pick data-id="${id}">${M.iconOf(id)}<b>${M.nameOf(id)}</b><small class="${g || ''}">${!g ? TEXT.room.none : g === 'done' ? M.gradeName(g) : `最佳：${M.gradeName(g)}`}</small></button>`;
  }).join('')}</div>
      <div class="modal" hidden><div class="box ${tab === 'acts' ? 'act-box' : 'mini-box'}" role="dialog" aria-modal="true"></div></div>`;
    root.querySelector('#room-back').onclick = back;
    root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; draw(); }; });
    root.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => openAct(b.dataset.act); });
    root.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => open(b.dataset.id); });
  }
  function open(id, seed) {
    root.querySelector('.modal').hidden = false;
    M.play(root.querySelector('.box'), id, { seed: seed || Date.now() % 1e9, level: 0, again: true, done: '回練習室', onClose: draw });
  }

  // 小動作：一直玩到按「回練習室」，每次換題目和領域背景
  function openAct(id, seed) {
    const box = root.querySelector('.box');
    const n = seed || Date.now() % 1e9;
    root.querySelector('.modal').hidden = false;
    A.play(box, {
      id, seed: n, level: 0, field: Object.keys(T.fields)[n % 4], quit: '回練習室',
      onDone(grade) {
        box.innerHTML = `<div class="act-end"><h2>${T.acts[id][0]}</h2><p class="mini-grade ${grade}">${T.hand.grades[grade]}</p><div class="foot"><button class="btn" id="act-back">回練習室</button><button class="btn primary" id="act-more">再玩一次</button></div></div>`;
        box.querySelector('#act-back').onclick = draw;
        box.querySelector('#act-more').onclick = () => openAct(id);
        box.querySelector('#act-more').focus({ preventScroll: true });
      }
    });
    box.querySelector('#act-skip').onclick = () => { A.stop(); draw(); };
  }

  return { start };
})();
