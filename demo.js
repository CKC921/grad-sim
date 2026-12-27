/* 展示模式：網址加參數，直接從某個月份或求職畫面開始，錄影和試玩用。
 *   index.html?demo=1                       只跳過新手引導
 *   index.html?demo=1&month=12&seed=7       從第 12 個月開始（常用 1、12、22）
 *   index.html?demo=1&screen=jobs&seed=7    直接看求職畫面
 *   index.html?demo=1&prof=demon&seed=7     指定教授類型，轉盤一定會抽到
 * 其他參數：gender=male|female、prof=angel|demon、background=rich|middle|self|support、living=rent|family、field=stem|bio|biz|hum（理工資訊、醫藥生農、商管法政、人文社會）
 *   event=代號、call=代號    指定出現某個事件或電話，例如 event=cookie、call=lotto（頭獎）。沒寫 month 就從第 15 個月開始
 *   ?game=S1&seed=7         直接打開一款小遊戲（不用寫 demo=1），seed 指定題目
 * 中途的狀態是自動玩家照正式規則從第 1 個月玩過來的，所以學分、成績、貸款都對得上。 */
globalThis.GS_DEMO = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const K = globalThis.GS_CORE;
  const { PLANS, CHOOSERS, playGame, fit } = globalThis.GS_PLAYERS;
  const TRIES = 300; // 這個種子到不了指定的畫面時，往後找幾個種子

  // 沒有展示參數時回傳 null。month 是 0 又不看求職，代表只跳過引導
  function parse(search) {
    const q = new URLSearchParams(search);
    if (q.get('demo') !== '1') return null;
    const pick = (key, table, other) => (Object.keys(table).includes(q.get(key)) ? q.get(key) : other);
    const force = { event: pick('event', C.events, null), call: pick('call', C.calls, null) };
    const month = Math.round(Number(q.get('month'))) || (force.event || force.call ? 15 : 0);
    return {
      jobs: q.get('screen') === 'jobs', force,
      month: month >= 1 ? Math.min(month, C.time.maxMonth) : 0,
      seed: Math.max(1, Math.round(Number(q.get('seed'))) || 1),
      background: pick('background', C.backgrounds, 'middle'),
      prof: pick('prof', { angel: 1, demon: 1 }, null),
      gender: pick('gender', T.genders, 'male'),
      living: pick('living', C.livings, 'rent'),
      field: pick('field', T.fields, 'stem')
    };
  }

  // 玩到指定月份開始之前，或玩到畢業
  function build(o) {
    for (let i = 0; i < TRIES; i++) {
      const opts = { seed: o.seed + i, background: o.background, living: o.living, field: o.field, prof: o.prof, gender: o.gender };
      if (!o.jobs && o.month <= 1) return K.createGame(Object.assign({ force: o.force }, opts));
      const g = playGame(opts, PLANS.adaptive, CHOOSERS.need, (x) => !o.jobs && !x.running && x.month >= o.month - 1);
      if (o.jobs ? K.canApply(g) : !g.over && !g.resting) {
        if (!g.over) K.setPlan(g, fit(g, PLANS.adaptive(g)));
        g.force = o.force;
        for (const id of Object.values(o.force)) delete g.seenEvents[id]; // 前面遇過的也要能再看一次
        return g;
      }
    }
    return null;
  }

  return { parse, build };
})();
