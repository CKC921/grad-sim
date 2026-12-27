/* 依研究領域、教授類型、主角性別和這一局的人物，把文字裡的代號換成對應的說法。
 * 要在所有文字檔（events.js、stories.js、calls.js）之後載入。 */

/* 還沒有指導教授時，只會出現完全沒提到教授、meeting 和研究室的紀錄、事件和電話 */
(function () {
  const about = /教授|meeting|研究室|實驗室|\{lab\}/;
  for (const x of Object.values(globalThis.GS_TEXT.shorts)) x.alone = !about.test(x.text);
  for (const table of [globalThis.GS_EVENTS, globalThis.GS_CALLS]) for (const x of Object.values(table)) x.alone = !about.test(JSON.stringify(x));
})();

/* GS_SET_TEXT(field, prof, who)
 *   prof：angel、demon，沒有教授是 none
 *   who：{ gender, cast }，cast 是 game.js 依種子抽出來的人物。不給就用預設
 * 代號：
 *   {lab} {exp} {aunt} {center} 依領域
 *   {me} 學弟妹怎麼叫主角  {child} 兒子或女兒  {grandchild} 孫子或孫女
 *   {senior} 前輩的完整稱呼  {ta} 前輩的他或她  {sibling} 弟弟或妹妹  {sibTa} 他或她
 *   {f0}、{f1}… 朋友和同學的名字
 * byField 是某個領域專用的說法，byProf 是某種教授專用的說法。結果直接寫回 GS_TEXT、GS_EVENTS、GS_CALLS */
globalThis.GS_SET_TEXT = (function () {
  const raw = JSON.parse(JSON.stringify({ text: globalThis.GS_TEXT, events: globalThis.GS_EVENTS, calls: globalThis.GS_CALLS }));
  let cache = {};
  let person = '';
  let now = '';
  const NOBODY = { gender: 'male', cast: { senior: { gender: 'male', name: raw.text.names.seniors[0] }, sibling: 'male', friends: raw.text.names.friends } };

  function wordsOf(field, who) {
    const c = who.cast;
    const girl = who.gender === 'female';
    const she = c.senior.gender === 'female';
    const sis = c.sibling === 'female';
    return Object.assign({
      me: girl ? '學姊' : '學長', child: girl ? '女兒' : '兒子', grandchild: girl ? '孫女' : '孫子',
      senior: c.senior.name + (she ? '學姊' : '學長'), ta: she ? '她' : '他',
      sibling: sis ? '妹妹' : '弟弟', sibTa: sis ? '她' : '他'
    }, Object.fromEntries(c.friends.map((n, i) => ['f' + i, n])), raw.text.fields[field].words);
  }

  function fill(value, field, prof, words) {
    if (typeof value === 'string') return value.replace(/\{(\w+)\}/g, (all, k) => (k in words ? words[k] : all));
    if (Array.isArray(value)) return value.map((v) => fill(v, field, prof, words));
    if (!value || typeof value !== 'object') return value;
    const own = Object.assign({}, value, value.byField && value.byField[field], value.byProf && value.byProf[prof]);
    delete own.byField;
    delete own.byProf;
    return Object.fromEntries(Object.keys(own).map((k) => [k, fill(own[k], field, prof, words)]));
  }

  return (field, prof, who) => {
    const w = who || NOBODY;
    const id = JSON.stringify([w.gender, w.cast]);
    if (id !== person) { // 換了一局，舊的不用留
      person = id;
      cache = {};
      now = '';
    }
    const key = field + (prof || 'none');
    if (key === now) return;
    now = key;
    if (!cache[key]) cache[key] = fill(raw, field, prof || 'none', wordsOf(field, w));
    Object.assign(globalThis.GS_TEXT, cache[key].text);
    Object.assign(globalThis.GS_EVENTS, cache[key].events);
    Object.assign(globalThis.GS_CALLS, cache[key].calls);
  };
})();
globalThis.GS_SET_TEXT('stem');
