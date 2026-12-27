/* 練習室：每款小遊戲都能單獨玩，只記最佳評價，不影響正式進度。 */
globalThis.GS_PRACTICE = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const M = globalThis.GS_MINI;
  const TEXT = globalThis.GS_MINI_TEXT;
  const TABS = [['C', '共用']].concat(Object.keys(C.mini.fields).map((f) => [C.mini.fields[f], T.fields[f].name]));
  let tab = 'C';
  let root = null;
  let back = null;

  // o.game 直接打開一款，o.seed 指定題目
  function start(el, onBack, o) {
    root = el;
    back = onBack;
    draw();
    if (o && o.game) { tab = o.game[0]; draw(); open(o.game, o.seed); }
  }
  function draw() {
    const list = C.mini.ready.filter((id) => id[0] === tab);
    root.innerHTML = `
      <div class="room-head"><h1>${TEXT.room.title}</h1><p>${TEXT.room.note}</p><button class="btn" id="room-back">回開頭</button></div>
      <div class="room-tabs" role="group" aria-label="分類">${TABS.map(([id, name]) => `<button class="btn" data-pick data-tab="${id}" aria-pressed="${id === tab}">${name}</button>`).join('')}</div>
      <div class="room">${list.map((id) => {
    const g = M.best[id];
    return `<button data-pick data-id="${id}">${M.iconOf(id)}<b>${M.nameOf(id)}</b><small class="${g || ''}">${!g ? TEXT.room.none : g === 'done' ? M.gradeName(g) : `最佳：${M.gradeName(g)}`}</small></button>`;
  }).join('')}</div>
      <div class="modal" hidden><div class="box mini-box" role="dialog" aria-modal="true"></div></div>`;
    root.querySelector('#room-back').onclick = back;
    root.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { tab = b.dataset.tab; draw(); }; });
    root.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => open(b.dataset.id); });
  }
  function open(id, seed) {
    root.querySelector('.modal').hidden = false;
    M.play(root.querySelector('.box'), id, { seed: seed || Date.now() % 1e9, level: 0, again: true, done: '回練習室', onClose: draw });
  }

  return { start };
})();
