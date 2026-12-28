/* 自動玩家，模擬和展示模式共用。策略只看得到玩家在畫面上看得到的資訊。
 * plan：每月月初決定四格怎麼分配。choose：遇到抉擇時怎麼選。 */
(function () {
const C = globalThis.GS_CONFIG;
const K = globalThis.GS_CORE;

/* ---------- 生活配置：看狀況調整 ---------- */
// 回傳的行動只填沒有被修課鎖住的格子
const freeSlots = (g) => g.plan.filter((a) => a !== 'course').length;
function adaptive(g) {
  const s = g.stats;
  const slots = freeSlots(g);
  const plan = [];
  const add = (id, n) => { for (let i = 0; i < n && plan.length < slots; i++) plan.push(id); };
  const month = g.month + (g.running ? 0 : 1); // 接下來要執行的月份

  // 精神撐不住先睡
  if (s.sanity < 35) add('sleep', s.sanity < 18 ? 2 : 1);

  // 錢：讓月底至少還留著一個月的缺口
  const base = K.finance(g, []).net;
  if (base < 0) add('work', Math.min(3, Math.max(0, Math.ceil((3000 - base - s.money - base) / C.actions.work.money))));

  // 手頭寬裕才花錢放鬆：付完之後，扣掉半年的缺口還留得下一筆錢
  const spare = s.money + C.actions.treat.money - 6 * Math.max(0, -base);
  const relax = spare >= 30000 && !g.broke ? 'treat' : 'leisure';
  if (s.stress >= (spare >= 100000 ? 45 : 55)) add(relax, 1); // 非常寬裕時早一點花
  const target = month > 12 ? C.oral.favor + 8 : 52;
  if (g.prof && s.favor < target) add('meeting', 1);
  if (!plan.includes('sleep') && s.sanity < 62) add('sleep', 1);

  // 剩下的留給論文。卡在里程碑上限時改為養好感度和休息
  const capped = s.progress >= K.progressCap(g) - 1;
  const fill = !g.prof ? ['read', 'read', relax, 'sleep'] : capped ? ['meeting', relax, 'read', 'sleep'] : ['research', 'research', 'research'];
  let papers = g.papers;
  for (let i = 0; plan.length < slots; i++) {
    if (g.prof && !capped && papers <= 0) {
      plan.push('read');
      papers += C.actions.read.papers;
    } else {
      plan.push(fill[i % fill.length]);
      papers -= 1;
    }
  }
  return plan;
}

/* ---------- 其他打法：以「看狀況調整」為底，再偏重某一件事 ---------- */
// 把配置裡的研究格換成別的行動，最多換 n 格
const swap = (plan, to, n) => plan.map((a) => (a === 'research' && n-- > 0 ? to : a));
const healthy = (g) => g.stats.sanity >= 40 && g.stats.stress < 60;

// 只衝研究：累了才睡，好感度到最後才補
function rush(g) {
  const s = g.stats;
  const plan = [];
  const slots = freeSlots(g);
  const add = (id, n) => { for (let i = 0; i < n && plan.length < slots; i++) plan.push(id); };
  const base = K.finance(g, []).net;
  if (base < 0 && s.money + base * 2 < 0) add('work', 2);
  if (s.sanity < 40) add('sleep', 1);
  const stuck = s.progress >= K.progressCap(g) - 1;
  if (s.progress > 80 || stuck) add('meeting', s.favor < C.oral.favor ? 2 : 0);
  while (plan.length < slots) plan.push('research');
  return plan;
}
const reader = (g) => (healthy(g) ? swap(adaptive(g), 'read', 1) : adaptive(g)); // 多讀論文
const talker = (g) => (healthy(g) ? swap(adaptive(g), 'meeting', 1) : adaptive(g)); // 偏重 meeting
const worker = (g) => (healthy(g) ? swap(adaptive(g), 'work', 1) : adaptive(g)); // 固定兼職
const relaxed = (g) => swap(adaptive(g), 'leisure', 1); // 留時間休閒

const PLANS = { adaptive, rush, reader, talker, worker, relaxed };

/* ---------- 抉擇 ---------- */
// 每種數值目前值多少，越缺的越重要
function weights(g) {
  const s = g.stats;
  return {
    progress: 5.5,
    sanity: s.sanity < 40 ? 1.6 : 0.8,
    stress: s.stress > 55 ? -2.4 : -1.2,
    favor: !g.prof ? 0 : s.favor < C.oral.favor ? 4 : 1.5,
    money: K.finance(g).runway < 4 ? 0.004 : 0.0015,
    lit: 1.5, exp: 2, insight: 1.5, social: g.stats.social < 40 ? 2 : 1,
    slots: 15
  };
}

function scoreOption(option, w) {
  const outs = option.outcomes || [{ p: 1, effects: option.effects || {} }];
  return outs.reduce((sum, o) => sum + o.p * Object.keys(o.effects)
    .reduce((t, k) => t + (w[k] || 0) * (typeof o.effects[k] === 'number' ? o.effects[k] : 0), 0), 0);
}

const best = (p, w) => p.options.reduce((a, b) => (scoreOption(b, w) > scoreOption(a, w) ? b : a)).key;

// 依目前需求
function byNeed(g) {
  const p = g.pending;
  switch (p.type) {
    case 'semester': {
      // 繳完還留得住生活費才自己繳
      const gap = Math.max(0, -K.finance(g, []).net);
      const keep = 15000 + 3 * gap;
      // 生活費只借到夠撐這學期（含寒假）
      const lack = gap ? gap * (C.course.months + 1) + 10000 - g.stats.money - p.grant.total : 0;
      const living = lack > 0 ? p.living.find((n) => n >= lack) || p.living[p.living.length - 1] || 0 : 0;
      // 一次修 3 門，平常只佔 1 格
      return ['apply', { courses: p.courses.includes(3) ? 3 : p.courses[0], tuition: !p.canLoan || (p.canPay && g.stats.money - p.tuition >= keep) ? 'pay' : 'loan', living, grant: true }];
    }
    case 'exam': // 狀態好就衝，撐不住又有本錢就放掉
      if (g.stats.sanity >= 55 && g.stats.stress < 50) return ['cram'];
      return [g.stats.sanity < 25 && g.semester.grade >= 80 ? 'slack' : 'normal'];
    case 'mini': return ['skip'];
    case 'act': return ['ok'];
    case 'prof': return ['accept'];
    case 'retain': return ['leave'];
    case 'caught': return ['rest'];
    case 'broke': return ['store'];
    case 'help': return [g.stats.stress >= 90 ? 'clinic' : 'counsel'];
    case 'alert': return ['ignore'];
    case 'call': return [p.stage === 'ring' ? 'answer' : best(p, weights(g))];
    default: return [best(p, weights(g))];
  }
}

// 每學期都借滿：學雜費一律貸款，生活費選最大的金額，其他照需求
function maxLoan(g) {
  const p = g.pending;
  const [key, o] = byNeed(g);
  return p.type !== 'semester' ? [key, o] : [key, Object.assign({}, o, { tuition: p.canLoan ? 'loan' : 'pay', living: Math.max(0, ...p.living) })];
}

// 小遊戲全部完美，其他照需求
const perfect = (g) => (g.pending.type === 'mini' ? ['perfect'] : byNeed(g));

const CHOOSERS = { need: byNeed, maxLoan, perfect };

// 把行動填進沒有被修課鎖住的格子，不夠就讀論文。還沒有教授時不能做的也改成讀論文
function fit(g, list) {
  const rest = list.filter((a) => a && a !== 'course').map((a) => (K.locked(g, a) ? 'read' : a));
  return g.plan.map((a) => (a === 'course' ? a : rest.shift() || 'read'));
}

// 格子被占用時，先犧牲比較不急的
const SPARE = ['leisure', 'treat', 'read', 'work', 'research', 'meeting', 'sleep', 'course'];
function sacrifice(g) {
  const p = g.pending;
  const plan = K.monthPlan(g, g.month);
  const exam = p.items.length && p.items.every((x) => x.id === 'exam'); // 考試不能拿修課格抵
  return plan.map((a, i) => i).filter((i) => !p.fixed.includes(i) && !(exam && plan[i] === 'course'))
    .sort((a, b) => SPARE.indexOf(plan[a]) - SPARE.indexOf(plan[b])).slice(0, p.items.length);
}

// until：每次能停下來時檢查，回傳 true 就提早結束
function playGame(opts, plan, choose, until) {
  const g = K.createGame(opts);
  const windows = {}; // 每個月跳了幾個視窗
  let guard = 0;
  while (!g.over) {
    if (++guard > 2000) throw new Error('遊戲沒有結束，種子 ' + opts.seed);
    if (g.pending) {
      if (!['plan', 'winter', 'summer', 'act'].includes(g.pending.type) && g.pending.stage !== 'talk') windows[g.month] = (windows[g.month] || 0) + 1;
      if (g.pending.type === 'plan') K.decide(g, 'apply', { plan: fit(g, plan(g)) });
      else if (g.pending.type === 'occupy') K.decide(g, 'apply', { cells: sacrifice(g) });
      else if (g.pending.type === 'exam' || g.pending.type === 'training') K.decide(g, choose(g)[0], { cells: sacrifice(g) });
      else if (g.pending.type === 'mini') K.decide(g, choose(g)[0]);
      else K.decide(g, ...choose(g));
      continue;
    }
    if (until && until(g)) return g;
    // 選課後、執行行動前會停一下，所以每次前進前都能重排
    K.setPlan(g, fit(g, plan(g)));
    if (plan.hand) K.setHand(g, K.handState(g) === 'ok' ? plan.hand(g) : null);
    if (plan.meet && K.canMeetPeople(g)) { const who = plan.meet(g); if (who) K.meet(g, who); }
    K.advance(g);
  }
  const counts = [0].concat(Object.values(windows));
  g.maxWindows = Math.max(...counts);
  g.crowded = counts.filter((n) => n > 2).length;
  return g;
}

globalThis.GS_PLAYERS = { PLANS, CHOOSERS, playGame, fit, sacrifice };
if (typeof module !== 'undefined') module.exports = globalThis.GS_PLAYERS;
})();
