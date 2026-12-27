/* 核心邏輯：不碰畫面、不碰時間。畫面（ui.js）和模擬腳本用的是同一份。
 *
 * 用法：
 *   const g = createGame({ seed, background, living, field, gender });
 *   advance(g)            前進到「這個月結束」或「需要抉擇」為止
 *   decide(g, key, opts)  回答 g.pending
 *   setPlan(g, plan)      改生活配置，下一次執行行動時生效
 * 播放速度只決定多久呼叫一次 advance，所以不會影響結果。 */
globalThis.GS_CORE = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const ACTIONS = ['course', 'read', 'research', 'meeting', 'work', 'sleep', 'leisure', 'treat'];
  const FREE = ACTIONS.filter((a) => a !== 'course'); // 玩家可以自由安排的行動
  const PERCENT = ['progress', 'sanity', 'stress', 'favor', 'lit', 'exp', 'insight', 'social'];
  const SKILLS = ['lit', 'exp', 'insight'];

  const round1 = (n) => Math.round(n * 10) / 10;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const rateOf = (table, value) => table.find((r) => value >= r.min).rate;

  // mulberry32，狀態存在 g.rngState，整局只用這一個亂數來源
  function nextRandom(state) {
    const a = (state + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return { state: a, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  }
  function rand(g) {
    const r = nextRandom(g.rngState);
    g.rngState = r.state;
    return r.value;
  }
  function makeRng(seed) {
    let state = seed >>> 0;
    return () => {
      const r = nextRandom(state);
      state = r.state;
      return r.value;
    };
  }
  function pickByChance(list, r) {
    let left = r;
    const i = list.findIndex((x) => (left -= x.p) < 0);
    return i < 0 ? list.length - 1 : i;
  }

  const AVERAGE_LUCK = { id: 'normal', rate: C.researchLuck.reduce((t, x) => t + x.p * x.rate, 0) };

  // 這一局身邊的人：前輩、弟弟或妹妹、朋友和同學的名字。由種子另外產生，不影響遊戲亂數
  function castOf(seed) {
    const rng = makeRng(seed + 15485863);
    const names = globalThis.GS_TEXT.names;
    const pick = (list) => list[Math.floor(rng() * list.length)];
    const friends = names.friends.slice();
    for (let i = friends.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [friends[i], friends[j]] = [friends[j], friends[i]];
    }
    return { senior: { gender: rng() < 0.5 ? 'male' : 'female', name: pick(names.seniors) }, sibling: rng() < 0.5 ? 'male' : 'female', friends };
  }

  // 這一局哪幾個月會有電話，會不會中頭獎。由種子另外產生
  function phonePlan(seed, background) {
    const P = C.phone;
    const rng = makeRng(seed + 49979687);
    const n = P.count[Math.floor(rng() * P.count.length)];
    const gap = (P.to - P.from + 1) / n;
    const months = Array.from({ length: n }, (_, i) => Math.floor(P.from + gap * (i + rng() * 0.8))).concat(P.extra).slice(0, P.max);
    const win = rng() < P.lotto[background];
    return { months, lotto: win ? months[1 + Math.floor(rng() * (n - 1))] : 0 };
  }
  // 前輩交辦的月份
  function dutyPlan(seed) {
    const D = C.duty;
    const rng = makeRng(seed + 67867967);
    const half = (D.to - D.from + 1) / 2;
    return [D.from + Math.floor(rng() * half)].concat(rng() < D.second ? D.from + Math.floor(half + rng() * (half - 1)) : []);
  }

  /* ---------------- 建立一局 ---------------- */
  function createGame(opts) {
    const o = opts || {};
    const seed = (o.seed === undefined ? Math.floor(Math.random() * 1e9) : o.seed) >>> 0;
    const background = o.background || 'middle';
    const living = o.living || 'rent';
    const g = {
      seed, rngState: seed, background, living,
      field: o.field || 'stem', // 研究領域
      gender: o.gender === 'female' ? 'female' : 'male', // 只影響外觀和稱呼
      recent: o.recent || {}, // 最近幾場看過的事件 { id: 幾場以前 }。模擬、展示和指定種子時是空的
      force: o.force || {}, // 展示模式指定要出現的 { event, call }
      cast: castOf(seed), // 這一局身邊的人
      prof: null, // 指導教授 { type, month }，month 是找到教授的月份
      profAsked: 0, profForced: o.prof || null, // 抽過幾次。forced 是展示和測試指定的類型
      tough: 0, // 抗壓性，只有魔鬼教授會累積
      auto: null, // 上個月有沒有達到自主，只有天使教授有
      month: 0, limit: C.time.maxMonth, extended: 0,
      stats: Object.assign({ money: C.backgrounds[background].savings }, C.start),
      papers: 0, credits: 0,
      plan: C.defaultPlan.slice(),
      semester: null, // { start, courses, grade, skipped }
      skips: null, // 只影響一個月的翹課 { month, cells: { 第幾格: 行動 } }
      semesterSeen: 0, lastGrade: null,
      grades: [], // 各學期成績 { start, courses, grade, failed, gpa }
      holiday: null, holidaySeen: 0, // 寒暑假的主題 { id, key, start }
      training: null, // 暑訓怎麼帶學弟妹
      passed: { topic: 0, midterm: 0 }, // 通過的月份，0 是還沒過
      missed: { topic: false, midterm: false },
      busy: [], // 下個月被占用的格子，記來源 { type, id, key }
      tired: false, // 精神歸零，下個月要補眠
      override: null, // 只影響一個月的配置 { month, cells, marks }
      resting: 0,
      studentLoan: 0, // 就學貸款的學雜費部分，在學期間不用還
      livingLoan: 0, // 就學貸款的生活費部分
      broke: null, // 存款歸零後還沒回正 { month, cells }
      brokeCount: 0, recovered: null, // 剛回正 { month, broke }
      cashAsked: 0, examLines: {}, eventKeys: {}, retentionUsed: false,
      easeUntil: 0, // 在這個月（含）以前，沒準備 meeting 不扣分
      stressStage: 0, lastWarn: -99, lastAsk: -99, hinted: false,
      alertsActive: [], // 已經提醒過、而且還沒解除的狀況
      alertsSeen: {}, // 每種提醒上次停下來的月份
      alertsSince: {}, // 還沒輪到的提醒，從哪個月開始等
      slowDown: false,
      running: false, step: 0, stopped: false, stops: [],
      pending: null, over: false, ending: null,
      seenEvents: {}, seenShorts: {}, // 事件和電話共用
      phone: phonePlan(seed, background), duties: dutyPlan(seed), missedCall: null,
      lasting: [], // 影響好幾個月的事 { until, effects }
      covered: false, // 中了頭獎，生活費由家裡負擔
      lastPay: null, // 上次開學怎麼繳費，修完課以後沿用
      homeOff: false, homeMonth: 0, // 存款太多，家裡暫停匯錢。homeMonth 是哪個月的月初決定的
      lastStory: 0, // 上一個事件或電話在哪個月
      // 小遊戲：on 是有沒有開，played 是玩過的 { month, id, grade }，slots 是已經用掉的時段，oral 是口試加到求職的分數
      mini: { on: o.minis !== false, recent: o.recentMinis || [], played: [], slots: [], last: -9, oral: 0 },
      log: [], history: [], keyChoices: [],
      lastMoney: null,
      tally: {
        cells: Object.fromEntries(ACTIONS.map((a) => [a, 0])),
        events: 0, calls: 0, helps: 0, missedCalls: 0, duties: 0, stops: 0, windows: 0, failed: 0, restMonths: 0, luck: { smooth: 0, normal: 0, stuck: 0 }
      }
    };
    if (C.profs.when[g.field].first) g.plan = C.alonePlan.slice();
    g.history.push(snapshot(g));
    const p = profAsk(g, 0); // 有些領域開學前就要找好教授
    if (p) ask(g, p);
    return g;
  }

  /* ---------------- 學年曆 ---------------- */
  // 某個月屬於哪個學期或假期，回傳 { id, start, end }。超過三年的部分沒有學期
  function seasonOf(month) {
    if (month > C.time.maxMonth) return { id: 'extra', start: C.time.maxMonth + 1, end: Infinity };
    const at = (m) => C.calendar[(m - 1) % 12];
    const id = at(month);
    let start = month;
    let end = month;
    while (start > 1 && at(start - 1) === id) start -= 1;
    while (end < C.time.maxMonth && at(end + 1) === id) end += 1;
    return { id, start, end };
  }

  const snapshot = (g) => Object.assign({ month: g.month, credits: g.credits }, g.stats, g.prof ? {} : { favor: null });
  const yearOf = (month) => clamp(Math.floor((Math.max(1, month) - 1) / 12), 0, 2);

  function progressCap(g) {
    if (!g.passed.topic) return C.milestones.topic.cap;
    if (!g.passed.midterm) return C.milestones.midterm.cap;
    return 100;
  }

  // 套用效果並回傳實際變化。progress 受里程碑上限限制，能力超過軟上限後成長變慢，沒有教授就沒有好感度
  function apply(g, fx) {
    const s = g.stats;
    const delta = {};
    for (const k of PERCENT) {
      if (!fx[k] || (k === 'favor' && !g.prof)) continue;
      const before = s[k];
      let gain = fx[k];
      let top = 100;
      if (k === 'progress') top = Math.max(before, progressCap(g));
      if (SKILLS.includes(k) && gain > 0 && before >= C.skillSoftCap.above) gain *= C.skillSoftCap.rate;
      s[k] = round1(clamp(before + gain, 0, top));
      if (s[k] !== before) delta[k] = round1(s[k] - before);
    }
    if (fx.money) {
      s.money = Math.round(s.money + fx.money);
      delta.money = Math.round(fx.money);
    }
    if (fx.slots) {
      delta.slots = fx.slots; // 由 decide 記下來源
    }
    return delta;
  }

  function merge(a, b) {
    const out = Object.assign({}, a);
    for (const k of Object.keys(b)) out[k] = round1((out[k] || 0) + b[k]);
    return out;
  }

  function addLog(g, entry) {
    g.log.push(Object.assign({ month: g.month }, entry));
  }

  function ask(g, pending) {
    g.pending = pending;
    g.stopped = true;
    g.stops.push(pending.type);
    g.tally.stops += 1;
    if (!INLINE.includes(pending.type)) g.tally.windows += 1;
  }
  const INLINE = ['plan', 'winter', 'summer']; // 在主畫面選，不跳視窗

  function finish(g, ending) {
    g.over = true;
    g.ending = ending;
    g.pending = null;
    pushHistory(g);
  }

  function pushHistory(g) {
    const last = g.history[g.history.length - 1];
    if (last.month === g.month) g.history[g.history.length - 1] = snapshot(g);
    else g.history.push(snapshot(g));
  }

  const optionsOf = (table) => Object.keys(table).map((key) => ({ key, effects: table[key] }));

  /* ---------------- 金錢 ---------------- */
  // 存款太多，家裡這個月不匯錢。月初決定，之後整個月不變；還沒到的月份用目前的存款預估
  function homeStopped(g, money) {
    const stop = C.backgrounds[g.background].homeStop;
    return !!stop && !g.covered && !g.resting && money >= stop;
  }
  const homeOffAt = (g, month) => (g.homeMonth === month ? g.homeOff : homeStopped(g, g.stats.money));
  function checkHome(g) {
    const off = homeStopped(g, g.stats.money);
    if (off !== g.homeOff) addLog(g, { kind: 'note', id: off ? 'homeStop' : 'homeBack' });
    g.homeOff = off;
    g.homeMonth = g.month;
  }

  // 照這樣下去，存款還能撐幾個月。家裡暫停匯錢時，存款降到標準以下就會恢復，一起算進去
  function runwayOf(g, net, home) {
    const money = Math.max(0, g.stats.money);
    if (net >= 0) return Infinity;
    if (!home) return money / -net;
    const spare = Math.floor((money - C.backgrounds[g.background].homeStop) / -net) + 1;
    return net + home >= 0 ? Infinity : spare + (money + net * spare) / -(net + home);
  }

  // cells 沒給時，用目前的生活配置估算。month 是哪個月的收支，不給就是接下來要過的月份
  function finance(g, cells, month) {
    const list = cells || (g.resting ? [] : planCells(g));
    const least = !cells && !g.resting && g.broke ? C.money.brokeCells : 0;
    const work = Math.max(least, list.filter((a) => a === 'work').length);
    const home = C.backgrounds[g.background].home[g.living];
    const off = home > 0 && homeOffAt(g, month || actingMonth(g));
    // 還沒有教授時，同一筆錢由系上發
    const income = [{ id: g.prof || !C.profs.when[g.field].first ? 'stipend' : 'aid', amount: C.money.stipend }];
    const costs = [];
    if (home > 0) income.push(off ? { id: 'home', amount: 0, paused: true } : { id: 'home', amount: home });
    if (work) income.push({ id: 'work', amount: work * C.actions.work.money });
    if (!g.covered) for (const [id, amount] of Object.entries(C.livings[g.living].costs)) costs.push({ id, amount });
    if (home < 0 && !g.covered) costs.push({ id: 'giveHome', amount: -home });
    const treat = list.filter((a) => a === 'treat').length;
    if (treat) costs.push({ id: 'treat', amount: -treat * C.actions.treat.money });
    const trip = holidayFx(g).money || 0;
    if (trip > 0) income.push({ id: 'holiday', amount: trip });
    if (trip < 0) costs.push({ id: 'trip', amount: -trip });
    const sum = (list) => list.reduce((t, x) => t + x.amount, 0);
    // 休養期間不夠的生活費由急難救助金補上，求助不該讓人破產
    if (g.resting && sum(costs) > sum(income)) income.push({ id: 'relief', amount: sum(costs) - sum(income) });
    const net = sum(income) - sum(costs);
    return {
      income, costs, net,
      totalIncome: sum(income), totalCosts: sum(costs),
      paused: off,
      runway: runwayOf(g, net, off ? home : 0)
    };
  }

  // 存款歸零後，任何收入讓存款大於 0，就馬上解除打工的規定
  function recover(g) {
    if (!g.broke || g.stats.money <= 0) return;
    g.recovered = { month: g.month, broke: g.broke };
    g.broke = null;
    addLog(g, { kind: 'note', id: 'recovered' });
    const tight = runwayGap(g);
    if (tight) addLog(g, { kind: 'note', id: 'recoveredTight', data: tight });
  }

  // 距離下次開學（可以再貸款）還有幾個月。之後沒有學期了就算到修業年限
  function monthsToTerm(g) {
    const from = actingMonth(g);
    return (C.course.starts.find((s) => s > from) || g.limit + 1) - from;
  }
  // 歸零過一次的人，存款撐不到下次開學時，回傳還能撐幾個月、離開學幾個月
  function runwayGap(g) {
    if (!g.brokeCount || g.broke || g.resting) return null;
    const left = finance(g).runway;
    const next = monthsToTerm(g);
    return left < next ? { left: round1(left), next } : null;
  }

  const loanTotal = (g) => g.studentLoan + g.livingLoan;

  function grantFor(g) {
    const need = C.backgrounds[g.background].needGrant;
    const merit = g.lastGrade === 'A' ? C.money.meritGrant : 0;
    return { need, merit, total: need + merit };
  }

  /* ---------------- 生活配置 ---------------- */
  // 接下來要執行行動的月份。月初的抉擇還沒做完時，就是這個月
  const actsNow = (g) => g.running && g.step <= ACT;
  const actingMonth = (g) => (actsNow(g) ? g.month : g.month + 1);

  // 某個月的配置：平常的配置，加上這個月要翹掉的課。存款歸零時，花錢放鬆自動改成休閒
  function monthPlan(g, month) {
    const plan = g.plan.slice();
    if (g.skips && g.skips.month === month) for (const i of Object.keys(g.skips.cells)) plan[i] = g.skips.cells[i];
    return g.broke ? plan.map((a) => (a === 'treat' ? 'leisure' : a)) : plan;
  }

  // 實際會執行的格子。被占用和還空著的格不會執行
  function planCells(g, month) {
    const m = month || actingMonth(g);
    const o = g.override;
    return (o && o.month === m ? o.cells : monthPlan(g, m)).filter(Boolean);
  }

  /* ---------------- 指導教授 ---------------- */
  // 沒有教授時不能做研究，也沒有 meeting 可以準備
  const NEED_PROF = ['research', 'meeting'];
  const locked = (g, action) => !g.prof && NEED_PROF.includes(action);
  const profRule = (g) => (g.prof ? C.profs[g.prof.type] : null);
  const autonomous = (g, cells) => cells.filter((a) => a === 'read' || a === 'research').length >= C.profs.angel.autoCells;

  // 第幾次抽就看第幾個亂數，由種子另外產生，不影響遊戲進行
  function drawProf(g) {
    if (g.profForced) return g.profForced;
    const rng = makeRng(g.seed + 104729);
    for (let i = 0; i < g.profAsked; i++) rng();
    return rng() < C.profs.angelChance ? 'angel' : 'demon';
  }
  function profAsk(g, month) {
    const w = C.profs.when[g.field];
    const last = month >= w.last;
    if (g.prof || g.resting || month < w.first || (g.profAsked && !last)) return null;
    return { type: 'prof', last, draw: drawProf(g), options: [{ key: 'accept' }].concat(last ? [] : [{ key: 'later' }]) };
  }
  function stepProf(g) {
    const p = profAsk(g, g.month);
    if (p) ask(g, p);
  }
  // 找到教授的月份。還沒找到時，用下一次機會估算
  const profMonth = (g) => (g.prof ? g.prof.month : C.profs.when[g.field][g.profAsked ? 'last' : 'first']);
  const milestoneMonth = (g, id) => Math.max(C.milestones[id].month, profMonth(g) + C.profs.delay[id]);

  /* ---------------- 寒暑假 ---------------- */
  // 假期主題這個月的效果，沒有放假或正在休養就是空的
  const holidayFx = (g) => (g.holiday && !g.resting ? C.choices[g.holiday.id][g.holiday.key] : {});
  function holidayAsk(g, month) {
    const s = seasonOf(month);
    if (g.resting || !C.choices[s.id] || g.holidaySeen === s.start) return null;
    // 沒有指導教授就沒有進度可以趕，寒假留校改成讀論文
    const hidden = g.prof ? 'read' : 'stay';
    return { type: s.id, months: s.end - month + 1, options: optionsOf(C.choices[s.id]).filter((o) => s.id !== 'winter' || o.key !== hidden) };
  }
  function stepHoliday(g) {
    const p = holidayAsk(g, g.month);
    if (!p) return;
    g.holidaySeen = seasonOf(g.month).start;
    ask(g, p);
  }

  /* ---------------- 暑訓學弟妹 ---------------- */
  const trainingAt = (g, month) => !g.resting && C.training.fields.includes(g.field) && C.training.months.includes(month);

  /* ---------------- 延後生效的效果：只供畫面和紀錄說明，實際計入在 stepActions 和 finance ---------------- */
  // 某個月會計入哪些持續中的影響 [{ id, key, effects, left 還剩幾個月（含這個月） }]
  function ongoing(g, month) {
    const m = month || actingMonth(g);
    const seen = (e) => (g.prof ? e : Object.fromEntries(Object.entries(e).filter(([k]) => k !== 'favor'))); // 還沒有教授就沒有好感度
    if (g.resting) return [{ id: 'rest', effects: { sanity: C.rest.sanityPerMonth, stress: C.rest.stressPerMonth }, left: g.resting - (g.running && m > g.month ? 1 : 0) }].filter((x) => x.left > 0);
    const list = [];
    const end = g.holiday ? seasonOf(g.holiday.start).end : 0;
    if (end >= m) list.push({ id: g.holiday.id, key: g.holiday.key, effects: seen(holidayFx(g)), left: end - m + 1 });
    if (g.training && trainingAt(g, m)) list.push({ id: 'training', key: g.training, effects: C.training.monthly, left: C.training.months.filter((x) => x >= m).length });
    for (const x of g.lasting) if (m <= x.until) list.push({ id: 'call', key: x.id, effects: seen(x.effects), left: x.until - m + 1 });
    if (m <= g.easeUntil) list.push({ id: 'ease', effects: {}, left: g.easeUntil - m + 1 });
    return list;
  }
  // 選完以後，除了當下的 delta，之後還會發生什麼 [{ id, n 幾個月, effects }]
  function laterOf(r) {
    if (r.type === 'winter' || r.type === 'summer') return [{ id: r.months > 1 ? r.type : 'month', n: r.months, effects: C.choices[r.type][r.key] }];
    if (r.type === 'training') return [{ id: 'training', n: C.training.months.length, effects: C.training.monthly }, { id: 'trainingEnd', effects: C.training.reward[r.key] }];
    if (r.key === 'rest' && (r.type === 'help' || r.type === 'caught')) return [{ id: 'rest', n: C.rest.months, effects: { sanity: C.rest.sanityPerMonth, stress: C.rest.stressPerMonth } }];
    if (r.type === 'help' && C.choices.help[r.key].easeMonths) return [{ id: 'ease', n: C.choices.help[r.key].easeMonths, effects: {} }];
    if (r.type === 'call' && r.key !== 'ignore' && r.key !== 'answer') {
      const x = C.calls[r.id].lasting;
      return (x ? [{ id: 'lasting', n: x.months, effects: x.effects }] : []).concat(r.id === 'lotto' ? [{ id: 'covered', effects: {} }] : []);
    }
    return [];
  }

  // 帶完最後一個月，拿到一點回報
  function stepTraining(g) {
    if (!g.training || !trainingAt(g, g.month) || g.month < Math.max(...C.training.months)) return;
    addLog(g, { kind: 'note', id: 'trained_' + g.training, delta: apply(g, C.training.reward[g.training]) });
  }

  /* ---------------- 修課 ---------------- */
  function examOf(g, month) {
    if (!g.semester) return null;
    const k = month - g.semester.start + 1;
    return Object.keys(C.course.exams).find((id) => C.course.exams[id].at === k) || null;
  }
  const usualCells = (g) => (g.semester ? C.course.cells[g.semester.courses][0] : 0);
  const courseCells = (g, month) => (g.semester ? C.course.cells[g.semester.courses][examOf(g, month) ? 1 : 0] : 0);

  function gradeState(g) {
    const s = C.course.grade;
    if (!g.semester) return null;
    return g.semester.grade >= s.safe ? 'safe' : g.semester.grade >= s.pass ? 'risk' : 'fail';
  }

  // 選課後鎖定格子：先用空出來的，再從前面開始換
  function lockCourses(g, n) {
    const free = g.plan.map((a, i) => (a && a !== 'course' ? null : i)).filter((i) => i !== null);
    const order = free.concat(g.plan.map((a, i) => i).filter((i) => !free.includes(i)));
    const locked = order.slice(0, n);
    g.plan = g.plan.map((a, i) => (locked.includes(i) ? 'course' : a === 'course' ? null : a));
  }
  function unlockCourses(g) {
    g.plan = g.plan.map((a) => (a === 'course' ? null : a));
    g.skips = null;
  }

  // 配置有什麼問題。must 代表一定要處理，cells 是有問題的格子
  function planIssues(g, plan) {
    const cells = plan || monthPlan(g, actingMonth(g));
    const list = [];
    const empty = cells.map((a, i) => (a ? -1 : i)).filter((i) => i >= 0);
    if (empty.length) list.push({ id: 'empty', cells: empty, n: empty.length, must: true });
    if (!g.broke) {
      const after = g.stats.money + finance(g, cells).net;
      if (after <= 0) list.push({ id: g.brokeCount ? 'cash2' : 'cash', cells: [], after });
    }
    return list;
  }

  // 考試、被占用、補眠：算出要犧牲幾格。配置裡已經有的睡覺和打工算數，不用再換
  function demands(g) {
    const plan = monthPlan(g, g.month);
    const fixed = [];
    const items = [];
    const claim = (action, n, id) => {
      const have = plan.map((a, i) => (a === action ? i : -1)).filter((i) => i >= 0).slice(0, n);
      fixed.push(...have);
      for (let i = have.length; i < n; i++) items.push({ id, action });
    };
    const room = () => fixed.length + items.length < C.time.slots;
    if (trainingAt(g, g.month)) items.push({ id: 'training', action: null });
    if (g.tired) claim('sleep', C.exhausted.forcedSleep, 'exhausted');
    if (g.broke) claim('work', Math.min(C.money.brokeCells, C.time.slots - fixed.length - items.length), 'broke');
    // 考試月多佔的格子。真的排不下就算沒去上課
    for (let i = usualCells(g); i < courseCells(g, g.month); i++) if (room()) items.push({ id: 'exam', action: 'course' });
    for (const from of g.busy) if (room()) items.push({ id: 'busy', action: null, from });
    return { fixed, items };
  }

  // 把選好的格子分給各項需求，回傳的順序和 items 相同。考試要佔的格子不能是本來就在上課的
  function matchCells(g, items, cells) {
    const plan = monthPlan(g, g.month);
    const left = cells.slice();
    const take = (i) => (i < 0 ? undefined : left.splice(i, 1)[0]);
    const out = items.map((x) => (x.id === 'exam' ? take(left.findIndex((c) => plan[c] !== 'course')) : null));
    return out.map((c) => (c === null ? left.shift() : c));
  }

  // 修課格不能直接改，要用 skips（{ 第幾格: 行動 }）翹課，只影響接下來那個月
  function setPlan(g, plan, skips) {
    const ok = plan.length === C.time.slots && plan.every((a, i) =>
      (a === 'course') === (g.plan[i] === 'course') && (a === null || (ACTIONS.includes(a) && !locked(g, a))));
    const cells = skips || {};
    if (!ok || Object.keys(cells).some((i) => g.plan[i] !== 'course' || !FREE.includes(cells[i]) || locked(g, cells[i]))) throw new Error('生活配置不正確');
    g.plan = plan.slice();
    g.skips = Object.keys(cells).length ? { month: actingMonth(g), cells: Object.assign({}, cells) } : null;
  }

  // 照某個配置過一個月的預估，運氣取平均，不影響正式的亂數
  function forecast(g, plan) {
    const c = JSON.parse(JSON.stringify(Object.assign({}, g, { log: [], history: [], pending: null })));
    c.average = true;
    c.plan = plan.slice();
    c.skips = null;
    if (!c.running) c.month += 1;
    stepActions(c);
    const delta = { money: finance(c, c.cells, c.month).net };
    for (const k of PERCENT) delta[k] = round1(c.stats[k] - g.stats[k]);
    if (g.semester) delta.grade = c.semester.grade - g.semester.grade;
    return delta;
  }

  /* ---------------- 每月步驟 ---------------- */
  function currentSemester(month) {
    return C.course.starts.find((s) => month >= s && month < s + C.course.months) || 0;
  }

  function courseChoices(g) {
    const left = Math.ceil((C.course.credits - g.credits) / C.course.creditsPer);
    if (left <= 0) return [];
    return C.course.choices.filter((n) => n <= left).concat(0);
  }

  // 這學期能加貸多少生活費。why 是不能借的原因：family 住家裡不符合、high 存款太多。amounts 空的代表沒有這項貸款
  function livingLoanFor(g) {
    const table = C.backgrounds[g.background].livingLoan;
    if (g.covered || !Object.keys(table).length) return { amounts: [], why: null, below: 0 };
    const own = table[g.living];
    if (!own) return { amounts: table.rent.amounts, why: 'family', below: 0 };
    return { amounts: own.amounts, why: g.stats.money < own.below ? null : 'high', below: own.below };
  }

  // 1. 開學：選課、學雜費、獎學金一次問完
  function semesterAsk(g, month) {
    const start = currentSemester(month);
    if (g.resting || !start || g.semesterSeen === start) return null;
    if (start + C.course.months - month < C.course.minMonths) return null; // 休養回來只剩一兩個月，等下學期
    const courses = courseChoices(g);
    const grant = grantFor(g);
    const tuition = C.backgrounds[g.background].tuition;
    const loan = livingLoanFor(g);
    if (!courses.length && !tuition && !grant.total && !loan.amounts.length) return null;
    // 不能辦貸款的就直接繳，存款不夠也一樣
    const canLoan = !C.backgrounds[g.background].noLoan;
    const p = { type: 'semester', courses, grant, tuition, living: loan.why ? [] : loan.amounts, loan, canLoan, canPay: !canLoan || g.stats.money >= tuition, options: [{ key: 'apply' }] };
    p.auto = courses.length ? null : samePay(g, p);
    return p;
  }
  // 學分修完以後，繳費方式沿用上學期，不再跳視窗。照舊會撐不到下次開學、又還能多借時才問
  function samePay(g, p) {
    const last = g.lastPay;
    if (!last || (last.living && p.loan.why)) return null; // 上次有借、這次不能借，要讓玩家知道
    const o = { courses: 0, tuition: !p.canLoan || (last.tuition === 'pay' && p.canPay) ? 'pay' : 'loan', living: p.living.includes(last.living) ? last.living : 0, grant: last.grant && p.grant.total > 0 };
    const cash = g.stats.money + o.living + (o.grant ? p.grant.total : 0) - (o.tuition === 'pay' ? p.tuition : 0);
    const short = cash + finance(g).net * (C.course.months + 1) <= 0;
    return short && o.living < Math.max(0, ...p.living) ? null : o;
  }
  function stepSemester(g) {
    const p = semesterAsk(g, g.month);
    if (!g.resting) g.semesterSeen = currentSemester(g.month) || g.semesterSeen;
    if (!p) return;
    if (!p.auto) {
      ask(g, p);
      return;
    }
    const result = { type: 'semester', key: 'apply', outcome: 0, month: g.month, grant: p.auto.grant ? p.grant.total : 0, same: true };
    const entry = { kind: 'choice', month: g.month, result };
    g.log.push(entry);
    result.delta = entry.delta = HANDLERS.semester(g, p, null, p.auto, result);
    recover(g);
  }
  // 下個月一開始會先問什麼事：prof 找教授、semester 開學、winter 寒假、summer 暑假
  function openingNext(g) {
    if (g.running || g.over) return null;
    const term = semesterAsk(g, g.month + 1);
    const p = profAsk(g, g.month + 1) || (term && !term.auto ? term : null) || holidayAsk(g, g.month + 1);
    return p && p.type;
  }

  // o：{ courses, tuition: 'pay' 或 'loan', living 加貸的生活費, grant }，沒有問的項目可以不給
  const validSemester = (p, o) => (!p.courses.length || p.courses.includes(o.courses)) &&
    (!p.tuition || !p.canLoan || o.tuition === 'loan' || (o.tuition === 'pay' && p.canPay)) &&
    (!o.living || p.living.includes(o.living));

  // 2. 配置檢查：有格子空出來、或月底會沒錢，就停下來
  function stepPlanCheck(g) {
    if (g.resting) return;
    const issues = planIssues(g).filter((x) => !x.id.startsWith('cash') || g.cashAsked !== g.month);
    if (issues.some((x) => x.id.startsWith('cash'))) g.cashAsked = g.month;
    if (issues.length) ask(g, { type: 'plan', issues, options: [{ key: 'apply' }] });
  }

  // 3. 有格子被占用時，由玩家決定犧牲哪幾格。考試月連同怎麼準備一起問，而且不抽隨機事件
  function stepOccupy(g) {
    if (g.resting) return;
    const d = demands(g);
    const exam = examOf(g, g.month);
    if (exam) {
      const x = C.course.exams[exam];
      const p = { type: 'exam', id: exam, fixed: d.fixed, items: d.items, stress: x.base + x.perCourse * g.semester.courses, options: optionsOf(C.choices.exam) };
      ask(g, p);
      return;
    }
    // 暑訓第一個月，連同怎麼帶一起問
    if (!g.training && trainingAt(g, g.month)) {
      ask(g, { type: 'training', fixed: d.fixed, items: d.items, options: optionsOf(C.choices.training) });
      return;
    }
    // 打工還沒回正時，沿用上次選的格子，不必每個月再問。會變成翹課時要重新問
    const last = g.broke && g.broke.cells;
    if (last && d.items.every((x) => x.id === 'broke') && validCells(g, d, last) && last.every((i) => g.plan[i] !== 'course')) {
      occupy(g, d.items, last);
      return;
    }
    if (d.items.length) ask(g, { type: 'occupy', fixed: d.fixed, items: d.items, options: [{ key: 'apply' }] });
  }

  // cells[i] 是 items[i] 要換掉的格子
  const validCells = (g, p, cells) => Array.isArray(cells) && cells.length === p.items.length &&
    new Set(cells).size === cells.length &&
    cells.every((i) => i >= 0 && i < C.time.slots && !p.fixed.includes(i)) &&
    matchCells(g, p.items, cells).every((i) => i !== undefined);

  // 回傳每一格原本是什麼。quiet 是不寫紀錄
  function occupy(g, items, chosen, quiet) {
    const cells = matchCells(g, items, chosen);
    const plan = monthPlan(g, g.month);
    const o = { month: g.month, cells: plan.slice(), marks: {} };
    items.forEach((item, n) => {
      o.cells[cells[n]] = item.action;
      o.marks[cells[n]] = item;
    });
    g.override = o;
    if (g.broke && items.some((x) => x.id === 'broke')) g.broke.cells = cells.filter((c, n) => items[n].id === 'broke');
    const used = items.filter((x) => x.id === 'busy').map((x) => x.from);
    g.busy = g.busy.filter((b) => !used.includes(b));
    const lost = items.map((x, n) => Object.assign({ was: plan[cells[n]] }, x));
    if (quiet || (items.every((x) => x.id === 'broke') && g.month > g.broke.month + 1)) return lost; // 連續打工只記第一次
    addLog(g, { kind: 'occupy', items: lost });
    return lost;
  }

  // 考試的分數：目前成績＋準備方式＋精神和壓力的影響
  function examGrade(g, key) {
    const s = C.course.grade;
    const mood = rateOf(s.sanity, g.stats.sanity) + rateOf(s.stress, g.stats.stress);
    return clamp(g.semester.grade + mood + (C.choices.exam[key].grade || 0), 0, 100);
  }

  // 4. 鎖定倍率、執行行動、meeting 檢查、每月固定變化
  function stepActions(g) {
    g.before = snapshot(g);
    g.monthLuck = [];
    g.skipped = 0;
    if (g.resting) {
      g.cells = [];
      apply(g, { stress: C.rest.stressPerMonth, sanity: C.rest.sanityPerMonth });
      g.tally.restMonths += 1;
      return;
    }
    const s = g.stats;
    const y = C.yearly[yearOf(g.month)];
    const sr = rateOf(C.sanityRate, s.sanity);
    const tr = rateOf(C.stressRate, s.stress);
    const cells = planCells(g, g.month);
    const money = finance(g, cells, g.month);
    const prof = profRule(g);
    const total = { sanity: y.sanity, stress: y.stress, favor: y.favorDecay };
    const add = (k, v) => { total[k] = (total[k] || 0) + v; };
    for (const x of [C.livings[g.living].monthly, C.backgrounds[g.background].monthly]) for (const k of Object.keys(x)) add(k, x[k]);
    const trip = holidayFx(g); // 錢的部分算在收支裡
    for (const k of PERCENT) if (trip[k]) add(k, trip[k]);
    if (trainingAt(g, g.month)) for (const k of Object.keys(C.training.monthly)) add(k, C.training.monthly[k]);
    for (const x of g.lasting) if (g.month <= x.until) for (const k of Object.keys(x.effects)) add(k, x.effects[k]);
    g.cells = cells;
    g.auto = prof && prof.autoGrow ? autonomous(g, cells) : null;
    const grow = !prof ? 1 : g.auto ? prof.autoGrow : prof.grow;
    if (prof) {
      for (const k of Object.keys(prof.monthly)) add(k, prof.monthly[k]);
      if (prof.tough) g.tough = Math.min(100, g.tough + prof.tough + (cells.includes('meeting') ? prof.toughMeeting : 0));
    }
    g.tired = false;
    if (g.semester) { // 該上課卻沒去的格數就是翹課
      const need = g.average ? usualCells(g) : courseCells(g, g.month);
      g.skipped = Math.max(0, need - cells.filter((a) => a === 'course').length);
      g.semester.skipped += g.skipped;
      g.semester.grade = clamp(g.semester.grade + g.skipped * C.course.grade.skip, 0, 100);
    }

    // 依 ACTIONS 的順序處理，所以格子的排列不影響結果，讀論文也一定先於做研究
    for (const id of ACTIONS) {
      const a = C.actions[id];
      const count = cells.filter((c) => c === id).length;
      g.tally.cells[id] += count;
      const before = id === 'leisure' ? cells.filter((c) => c === 'treat').length : 0; // 兩種放鬆一起算遞減，花錢的先算
      for (let i = 0; i < count; i++) {
        if (C.repeat[id]) {
          add('sanity', a.sanity * C.repeat[id][before + i] * tr);
          add('stress', a.stress * C.repeat[id][before + i]);
          continue;
        }
        add('sanity', a.sanity);
        const learn = sr * tr * grow * C.skill.repeat[i]; // 累的時候、同樣的事做太多次，學到的比較少
        if (id === 'read') {
          add('lit', a.lit * learn);
          add('progress', a.progress);
          g.papers = Math.min(C.papersMax, g.papers + a.papers);
        } else if (id === 'research') {
          const luck = g.average ? AVERAGE_LUCK : C.researchLuck[pickByChance(C.researchLuck, rand(g))];
          const paperRate = g.papers > 0 ? 1 : C.noPapersRate;
          g.papers = Math.max(0, g.papers + a.papers);
          add('progress', a.progress * paperRate * sr * tr * (1 + s.exp / C.expDivisor) * luck.rate);
          add('exp', a.exp * learn * (paperRate < 1 ? C.skill.noPapers : 1));
          g.tally.luck[luck.id] += 1;
          g.monthLuck.push(luck.id);
        } else if (id === 'meeting') {
          add('favor', a.favor);
          add('insight', a.insight * learn);
        }
      }
    }

    if (prof && !cells.includes('meeting') && g.month > g.easeUntil) {
      add('favor', y.missFavor * prof.miss);
      add('stress', y.missStress * prof.miss);
    }
    if (!prof && total.progress) total.progress *= C.profs.aloneProgress; // 還沒有方向，只是亂讀
    const x = C.extraStress;
    if (money.runway < C.money.lowRunway) add('stress', x.lowRunway);
    if (s.sanity < x.lowSanityBelow) add('stress', x.lowSanity);
    apply(g, total);

    if (s.sanity <= 0) {
      g.tired = true;
      addLog(g, { kind: 'note', id: 'exhausted', delta: apply(g, { stress: C.exhausted.stress }) });
    }
  }

  // 5. 收支，並寫下這個月的紀錄
  function stepMoney(g) {
    const m = finance(g, g.cells, g.month);
    g.stats.money += m.net;
    g.lastMoney = m;
    const back = g.broke && g.stats.money > 0;
    const delta = {};
    for (const k of PERCENT.concat('money')) {
      if (g.before[k] === null) continue; // 還沒有教授，不算好感度
      const d = round1(g.stats[k] - g.before[k]);
      if (d) delta[k] = d;
    }
    addLog(g, {
      kind: 'month', id: g.resting ? 'rest' : null, short: drawShort(g),
      luck: g.monthLuck.slice(), cells: g.cells.slice(), skipped: g.skipped, delta
    });
    // 持續中的影響已經算在上面的變化裡，另外寫清楚是哪些
    for (const x of g.resting ? [] : ongoing(g, g.month)) {
      if (x.id !== 'ease') addLog(g, { kind: 'ongoing', id: x.id, key: x.key, delta: x.effects });
      else if (!g.cells.includes('meeting')) addLog(g, { kind: 'ongoing', id: 'ease', delta: {} });
    }
    if (back) recover(g);
  }

  const calendarOf = (m) => ((m + 7) % 12) + 1; // 幾月：第 1 個月是 9 月
  function matches(g, rule) {
    const r = rule || {};
    return (!r.from || g.month >= r.from) && (!r.to || g.month <= r.to) && (!r.months || r.months.includes(calendarOf(g.month))) &&
      (!r.background || r.background.includes(g.background)) &&
      (!r.living || r.living.includes(g.living)) &&
      (!r.field || r.field.includes(g.field)) &&
      (!r.enrolled || !!g.semester) && (!r.home || (!g.covered && !homeOffAt(g, g.month))) &&
      (!r.prof || (!!g.prof && g.prof.type === r.prof)) &&
      (!r.afterKey || r.afterKey.includes(+g.eventKeys[r.after])) &&
      (!r.after || (g.eventKeys[r.after] !== undefined && g.eventKeys[r.after] !== 'ignore' && g.month - g.seenEvents[r.after] >= C.followUpAfter));
  }

  function drawShort(g) {
    const shorts = globalThis.GS_TEXT.shorts;
    const r = rand(g);
    if (g.resting || r >= C.shortChance) return null;
    const pool = Object.keys(shorts).filter((id) => !g.seenShorts[id] && (g.prof || shorts[id].alone) && matches(g, shorts[id].when));
    if (!pool.length) return null;
    const id = pool[Math.floor(rand(g) * pool.length)];
    g.seenShorts[id] = g.month;
    return id;
  }

  // 6. 學期末。提早結算（休養）時，已經上過的月份照比例給學分，不算被當
  function settleSemester(g, early) {
    const sem = g.semester;
    const s = C.course.grade;
    const failed = early ? 0 : failedCourses(sem.courses, sem.grade);
    const done = early ? Math.floor((sem.courses * (g.month - sem.start + 1)) / C.course.months) : sem.courses - failed;
    const credits = done * C.course.creditsPer;
    g.credits += credits;
    g.lastGrade = early ? null : failed ? 'C' : sem.grade >= s.merit ? 'A' : 'B';
    g.tally.failed += failed;
    g.semester = null;
    unlockCourses(g);
    const gpa = early ? null : termGpa(sem.courses, sem.grade);
    if (!early) g.grades.push({ start: sem.start, courses: sem.courses, grade: sem.grade, failed, gpa });
    const delta = apply(g, failed ? { stress: failed * C.course.failStress } : {});
    addLog(g, { kind: 'semester', id: early ? 'early' : g.lastGrade, passed: done, failed, credits, delta, grade: early ? null : sem.grade, gpa, average: gpaOf(g) });
  }

  const round2 = (n) => Math.round(n * 100 + 1e-6) / 100; // 加一點點，避免 1.275 這種數被捨去
  function failedCourses(courses, grade) {
    const s = C.course.grade;
    return grade >= s.pass ? 0 : Math.min(courses, Math.floor((s.pass - grade) / s.failStep) + 1);
  }
  // 一學期的 GPA。被當的課是 0 分但照算學分，同學期沒被當的課以剛好及格計算
  function termGpa(courses, grade) {
    const failed = failedCourses(courses, grade);
    const passed = C.gpa.table.find((r) => Math.max(grade, C.course.grade.pass) >= r.min).gpa;
    return round2(((courses - failed) * passed) / courses);
  }
  // 歷年 GPA：依學分加權（每門學分相同）。還沒有成績時是 null
  function gpaOf(g) {
    const n = g.grades.reduce((t, x) => t + x.courses, 0);
    return n ? round2(g.grades.reduce((t, x) => t + x.courses * x.gpa, 0) / n) : null;
  }
  // 起薪加成，沒有成績就不加不減
  const raiseOf = (g) => (gpaOf(g) === null ? 0 : rateOf(C.gpa.raise, gpaOf(g)));

  function stepSemesterEnd(g) {
    if (g.semester && g.month >= g.semester.start + C.course.months - 1) settleSemester(g, false);
  }

  const windowsNow = (g) => g.stops.filter((x) => !INLINE.includes(x)).length; // 這個月跳過幾個視窗
  const MAX_WINDOWS = C.stops.perMonth; // 超過就把能延後的留到下個月

  // 依權重抽一個。最近幾場看過的比較不容易再出現
  function pickWeighted(g, table, list) {
    const weight = (id) => (table[id].weight || 1) * (g.recent[id] ? C.recentRate[g.recent[id] - 1] : 1);
    let left = rand(g) * list.reduce((t, id) => t + weight(id), 0);
    return list.find((id) => (left -= weight(id)) < 0) || list[list.length - 1];
  }
  const canMeet = (g, table, texts, id) => (!g.seenEvents[id] || table[id].once === false) && (g.prof || texts[id].alone) &&
    (!table[id].fields || table[id].fields.includes(g.field)) && matches(g, table[id].when);

  // 等一下會被接住，或存款見底要去打工
  function urgentNow(g, more) {
    if (g.stats.stress >= C.stress.max || (g.stats.money <= 0 && !g.broke)) return true;
    const room = C.stops.room;
    return windowsNow(g) + (more || 0) > 0 && (g.stats.stress >= room.stress || (g.stats.money <= room.money && !g.broke));
  }

  // 7. 里程碑。開學那個月不排
  function stepMilestone(g) {
    if (g.resting || g.stops.includes('semester') || windowsNow(g) >= MAX_WINDOWS) return;
    if (urgentNow(g)) return; // 這個月還有更要緊的，里程碑下個月再說
    const id = !g.passed.topic ? 'topic' : !g.passed.midterm ? 'midterm' : null;
    if (!id || !g.prof || g.month < milestoneMonth(g, id)) return;
    const need = C.milestones[id].need;
    if (Object.keys(need).every((k) => g.stats[k] >= need[k])) {
      ask(g, { type: id, options: optionsOf(C.choices[id]) });
    } else if (!g.missed[id]) {
      g.missed[id] = true;
      ask(g, { type: id + 'Miss', options: optionsOf(C.choices[id + 'Miss']) });
    } else {
      addLog(g, { kind: 'note', id: id + 'Again', delta: apply(g, C.milestoneMiss) });
    }
  }

  /* ---------------- 小遊戲 ----------------
   * 核心只決定什麼時候出現哪一款，玩的過程在畫面層，最後把評價交回來：
   * perfect 完美、good 不錯、ok 普通、fail 沒過、skip 跳過。只有完美和不錯有獎勵 */
  const GRADES = ['perfect', 'good', 'ok', 'fail', 'skip'];
  const miniReady = (g, id) => g.mini.on && C.mini.ready.includes(id) && g.mini.played.length < C.mini.max && !g.mini.played.some((x) => x.id === id);
  const miniRng = (g, salt) => makeRng(g.seed + 86028121 + g.month * 7907 + (salt || 0)); // 種子＋月份，不碰遊戲的亂數
  function askMini(g, id, more) {
    ask(g, Object.assign({ type: 'mini', id, level: g.month > 12 ? 1 : 0, seed: Math.floor(miniRng(g, 1)() * 1e9), options: GRADES.map((key) => ({ key })) }, more));
  }
  // 領域或共用的下一款：沒玩過的裡面，先挑最近兩場沒玩過的
  function pickMini(g, kind) {
    const list = (kind === 'field' ? C.mini.ready.filter((id) => id[0] === C.mini.fields[g.field]) : C.mini.common)
      .filter((id) => miniReady(g, id) && (id !== 'C5' || g.cells.includes('work')) && (id !== 'C7' || g.living === 'family'));
    const fresh = list.filter((id) => !g.mini.recent.includes(id));
    const pool = fresh.length ? fresh : list;
    return pool[Math.floor(miniRng(g)() * pool.length)];
  }
  // 這個月要不要排小遊戲，在抽事件之前決定
  function stepMini(g) {
    const M = C.mini;
    const since = g.month - g.mini.last;
    if (!g.mini.on || g.resting || since < M.apart || g.force.event || g.force.call || urgentNow(g) || windowsNow(g) >= MAX_WINDOWS || oralReady(g) || noticeDue(g)) return;
    if (g.prof && g.month >= M.nodFrom && g.cells.includes('meeting') && miniReady(g, 'C3')) return askMini(g, 'C3', { prof: g.prof.type });
    const free = (m) => !!examOf(g, m); // 考試月本來就不抽事件
    if (g.month >= C.time.gradMonth && g.stats.progress >= C.oral.progress - M.nearOral && miniReady(g, 'C4')) return; // 這個月可能就口試，留給 C4
    const now = g.stops.some((x) => NO_EVENT.includes(x));
    // 一般事件落後時，當月最後一個視窗留給事件，小遊戲寧可少出現
    if (!now && (windowsNow(g) === MAX_WINDOWS - 1 || urgentNow(g, 1)) && g.tally.events < g.month * M.eventPace) return;
    for (let i = 0; i < M.slots.length; i++) {
      const s = M.slots[i];
      if (g.mini.slots.includes(i) || g.month < s.from || g.month > s.to + M.late) continue;
      let wait = false; // 時段裡後面還有考試月，就先把這個月留給事件
      for (let m = g.month + 1; m <= s.to; m++) if (free(m)) wait = true;
      if (wait && !now && since < M.gap) continue;
      const id = pickMini(g, s.kind);
      if (!id) continue;
      g.mini.slots.push(i);
      return askMini(g, id);
    }
  }
  function miniReward(g, id, grade) {
    const M = C.mini;
    const x = (M.rewards[id] || M.rewards.field)[grade];
    if (!x) return {};
    const fx = Object.assign({}, x);
    if (fx.skill) { fx[M.skill[id]] = fx.skill; delete fx.skill; }
    if (fx.progress && !g.prof) { fx.lit = (fx.lit || 0) + fx.progress; delete fx.progress; }
    return fx;
  }

  // 8. 隨機事件：不和考試、里程碑同月，一個月也不超過兩個視窗；已達口試條件就不再抽。
  // 該提醒求助或好感度的月份，也先讓給提醒
  const NO_EVENT = ['exam', 'topic', 'topicMiss', 'midterm', 'midtermMiss'];
  const quiet = (g) => g.resting || urgentNow(g) || windowsNow(g) >= MAX_WINDOWS || oralReady(g) || noticeDue(g);
  const optionList = (list) => list.map((o, i) => Object.assign({ key: String(i) }, o));
  function stepEvent(g) {
    if (g.mini.last !== g.month) stepMini(g);
    if (g.pending) return;
    if (g.mini.last === g.month && g.mini.played[g.mini.played.length - 1].id !== 'C3' && g.tally.events >= g.month * C.mini.eventPace) return; // 小遊戲取代這個月的事件
    if (g.resting || g.stops.some((x) => NO_EVENT.includes(x))) return;
    const force = g.force.event;
    if (force && C.events[force] && !g.seenEvents[force] && windowsNow(g) < MAX_WINDOWS) return showEvent(g, force);
    if (quiet(g)) return;
    const pool = Object.keys(C.events).filter((id) => canMeet(g, C.events, globalThis.GS_EVENTS, id));
    const duties = pool.filter((id) => C.events[id].duty);
    if (duties.length && g.tally.duties < g.duties.length && g.month >= g.duties[g.tally.duties]) {
      g.tally.duties += 1;
      showEvent(g, pickWeighted(g, C.events, duties));
      return;
    }
    if (rand(g) >= C.eventChance[yearOf(g.month)] && g.month - g.lastStory <= C.eventGap) return;
    const due = pool.filter((id) => (C.events[id].when || {}).after); // 有後續劇情在等就先演
    const list = due.length ? due : pool.filter((id) => !C.events[id].duty);
    if (list.length) showEvent(g, pickWeighted(g, C.events, list));
  }
  function showEvent(g, id) {
    const after = (C.events[id].when || {}).after;
    const prev = after && C.events[after] ? +(g.eventKeys[after] || 0) : null; // 展示模式直接指定後續劇情時，當成選了第一項
    g.seenEvents[id] = g.month;
    g.tally.events += 1;
    g.lastStory = g.month;
    ask(g, { type: 'event', id, prev, options: optionList(C.events[id].options) });
  }

  // 9. 來電：先響，接了才知道內容。考試月不來電
  function stepCall(g) {
    if (g.missedCall && g.month > g.missedCall.month) { // 沒接到的熟人，偶爾會補一則訊息
      addLog(g, { kind: 'note', id: 'missed_' + g.missedCall.kind, call: g.missedCall.id });
      g.missedCall = null;
    }
    if (g.resting || g.stops.includes('exam')) return;
    const force = g.force.call;
    if (force && C.calls[force] && !g.seenEvents[force] && windowsNow(g) < MAX_WINDOWS) return ring(g, force);
    if (quiet(g)) return;
    if (g.phone.lotto && g.month >= g.phone.lotto && !g.seenEvents.lotto) return ring(g, 'lotto');
    if (g.tally.calls >= g.phone.months.length || g.month < g.phone.months[g.tally.calls]) return;
    const good = rand(g) < C.phone.good;
    const pool = Object.keys(C.calls).filter((id) => id !== 'lotto' && canMeet(g, C.calls, globalThis.GS_CALLS, id));
    const list = pool.filter((id) => C.calls[id].good === good);
    if (pool.length) ring(g, pickWeighted(g, C.calls, list.length ? list : pool));
  }
  function ring(g, id) {
    g.seenEvents[id] = g.month;
    g.tally.calls += 1;
    g.lastStory = g.month;
    ask(g, { type: 'call', id, stage: 'ring', options: [{ key: 'answer' }, { key: 'ignore', effects: KNOWN.includes(C.calls[id].caller) ? C.phone.miss : {} }] });
  }
  const FAMILY = ['mom', 'dad', 'grandma', 'grandpa', 'sibling'];
  const KNOWN = FAMILY.concat('friend', 'classmate', 'senior'); // 不接會影響人際關係的熟人

  // 10. 判定結局：畢業 → 壓力 → 存款 → 年限
  function stepJudge(g) {
    if (!g.resting) {
      if (oralReady(g)) {
        if (g.retentionUsed || g.stats.favor < C.retention.favor) {
          if (miniReady(g, 'C4') && windowsNow(g) < MAX_WINDOWS && g.mini.last !== g.month) return askMini(g, 'C4'); // 口試當天，不影響能不能通過
          finish(g, g.month <= C.time.gradMonth ? 'ontime' : 'late');
          return;
        }
        g.retentionUsed = true;
        ask(g, { type: 'retain', options: [{ key: 'stay' }, { key: 'leave', effects: { favor: C.retention.refuseFavor } }] });
        return;
      }
      if (g.stats.stress >= C.stress.max && windowsNow(g) < MAX_WINDOWS) { // 這個月已經兩個視窗，就下個月再來
        ask(g, { type: 'caught', options: [{ key: 'rest' }, { key: 'care' }] });
        return;
      }
    }
    // 存款歸零：第一次去打工直到回正，回正後再歸零就休學
    if (g.stats.money > 0) {
      recover(g);
    } else if (!g.broke && g.recovered && g.recovered.month === g.month) {
      g.broke = g.recovered.broke; // 同一個月內回正又見底，還算同一次，不休學
      addLog(g, { kind: 'note', id: 'relapse' });
    } else if (!g.broke && !g.resting) {
      if (g.brokeCount) {
        finish(g, 'debt');
        return;
      }
      g.brokeCount = 1;
      g.broke = { month: g.month, cells: null };
      ask(g, { type: 'broke', options: optionsOf(C.choices.broke) });
      return;
    }
    if (g.month >= g.limit) finish(g, 'expired');
  }

  // 11. 壓力警訊與狀況提醒
  // 論文進度的參考線，里程碑順延時跟著往後移
  function paceAt(g, month) {
    const topic = milestoneMonth(g, 'topic');
    const midterm = milestoneMonth(g, 'midterm');
    const p = C.alerts.pace.map(([m, v]) => [m === C.milestones.topic.month ? topic : m === C.milestones.midterm.month ? midterm : m, v]);
    for (let i = 1; i < p.length; i++) {
      if (month <= p[i][0]) {
        const t = (month - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
        return p[i - 1][1] + t * (p[i][1] - p[i - 1][1]);
      }
    }
    return 100;
  }

  // 好感度一個月的實際變化：meeting 的加分扣掉自然下滑
  function favorPerMonth(g, meetings, month) {
    if (!g.prof) return 0;
    const y = C.yearly[yearOf(month)];
    return y.favorDecay + (meetings ? meetings * C.actions.meeting.favor : month > g.easeUntil ? y.missFavor * profRule(g).miss : 0);
  }

  // 照目前配置，到可以口試的月份好感度會是多少
  function favorForecast(g) {
    const meetings = g.plan.filter((a) => a === 'meeting').length;
    const end = Math.max(C.time.gradMonth, g.month + 3);
    let favor = g.stats.favor;
    for (let m = g.month + 1; m <= end; m++) favor = clamp(favor + favorPerMonth(g, meetings, m), 0, 100);
    return { month: end, favor: round1(favor), oneCell: favorPerMonth(g, 1, g.month + 1), none: favorPerMonth(g, 0, g.month + 1) };
  }

  function activeAlerts(g) {
    const list = [];
    if (g.resting) return list;
    if (g.stats.sanity < C.alerts.sanity) list.push('sanity');
    if (runwayGap(g)) list.push('money2');
    else if (!g.broke && !g.brokeCount && finance(g).runway < C.money.lowRunway) list.push('money');
    if (g.prof && g.month >= C.alerts.paceFrom && g.stats.progress < paceAt(g, g.month) - C.alerts.paceGap) list.push('pace');
    if (g.prof && g.month >= C.alerts.favorFrom && favorForecast(g).favor < C.oral.favor) list.push('favor');
    return list;
  }

  function helpOptions(g) {
    return optionsOf(C.choices.help).filter((o) => (o.key !== 'rest' || g.stats.stress >= C.stress.warn) && (o.key !== 'prof' || g.prof));
  }

  const LOUD = ['money2', 'favor']; // 再不處理就畢不了業的，才跳視窗
  // 壓力到了該提醒求助的時候：1 是有點撐，2 是先停一下，0 是還不用
  function helpDue(g) {
    const s = g.stats.stress;
    const stage = s >= C.stress.urgent ? 2 : s >= C.stress.warn ? 1 : 0;
    const waited = g.month - g.lastWarn >= C.stress.warnCooldown;
    return stage && (waited || (stage === 2 && g.stressStage < 2)) ? stage : 0;
  }
  const noticeDue = (g) => {
    const now = activeAlerts(g);
    return !g.stopped && (helpDue(g) > 0 || now.some((id) => LOUD.includes(id) && !g.alertsSeen[id]) || favorOverdue(g, now));
  };

  function stepAlerts(g) {
    if (g.resting) return;
    const s = g.stats.stress;
    if (s < C.stress.clear) g.stressStage = 0;
    if (s >= C.stress.hint && !g.hinted) {
      g.hinted = true;
      addLog(g, { kind: 'note', id: 'stressHint' });
    }
    const now = activeAlerts(g);
    for (const id of Object.keys(g.alertsSince)) if (!now.includes(id)) delete g.alertsSince[id];
    for (const id of now) if (!g.alertsSeen[id] && !g.alertsSince[id]) g.alertsSince[id] = g.month;
    // 這個月停過了，警訊留到下個月。但等了幾個月都沒輪到的就不再讓
    const starved = now.find((id) => LOUD.includes(id) && !g.alertsSeen[id] && g.month - g.alertsSince[id] >= C.alerts.maxWait);
    const overdue = favorOverdue(g, now);
    if (g.stopped) {
      if ((starved || overdue) && windowsNow(g) < MAX_WINDOWS) showAlert(g, starved || 'favor');
      return;
    }
    const stage = helpDue(g);
    if (stage) {
      g.stressStage = stage;
      g.lastWarn = g.month;
      g.tally.helps += 1;
      ask(g, { type: 'help', id: stage === 2 ? 'urgent' : 'warn', options: helpOptions(g) });
      return;
    }
    // 一個月最多停下來提醒一種。這次沒輪到的不能記成已提醒，留到之後補
    g.alertsActive = g.alertsActive.filter((id) => now.includes(id));
    const fresh = now.filter((id) => !g.alertsActive.includes(id));
    const first = fresh.find((id) => LOUD.includes(id) && !g.alertsSeen[id]) || (overdue ? 'favor' : null);
    for (const id of fresh) {
      if (id === first || (LOUD.includes(id) && !g.alertsSeen[id])) continue;
      g.slowDown = true; // 其他的只寫紀錄，配置卡片會用橘字提醒，並請畫面降回 1×
      g.alertsActive.push(id);
      addLog(g, { kind: 'note', id: 'alert_' + id });
    }
    if (first) showAlert(g, first);
  }
  function showAlert(g, id) {
    g.alertsSeen[id] = g.month;
    delete g.alertsSince[id];
    if (!g.alertsActive.includes(id)) g.alertsActive.push(id);
    ask(g, { type: 'alert', id, options: [{ key: 'adjust' }, { key: 'ignore' }] });
  }
  // 可以口試之後，好感度一直不夠就固定再提醒
  const favorOverdue = (g, now) => now.includes('favor') && g.month >= C.time.gradMonth &&
    g.month - g.alertsSeen.favor >= C.alerts.favorEvery;

  // 12. 月底
  function stepEnd(g) {
    if (g.resting) {
      g.resting -= 1;
      if (!g.resting) {
        g.stressStage = 0;
        g.alertsActive = [];
      }
    }
    if (g.holiday && g.month >= seasonOf(g.holiday.start).end) g.holiday = null;
    pushHistory(g);
  }

  const STEPS = [stepProf, stepSemester, stepHoliday, stepPlanCheck, stepOccupy, stepActions, stepMoney, stepTraining, stepSemesterEnd, stepMilestone, stepEvent, stepCall, stepJudge, stepAlerts, stepEnd];
  const JUDGE = STEPS.indexOf(stepJudge);
  const EVENT = STEPS.indexOf(stepEvent);
  const ACT = STEPS.indexOf(stepActions);
  const CHECK = STEPS.indexOf(stepPlanCheck);
  const OPENING = ['prof', 'semester', 'winter', 'summer']; // 月初先問的事，答完要讓玩家看過配置

  function advance(g) {
    if (g.over || g.pending) return g;
    if (!g.running) {
      g.running = true;
      g.step = 0;
      g.stopped = false;
      g.stops = [];
      g.slowDown = false;
      g.month += 1;
      checkHome(g);
    }
    while (g.step < STEPS.length) {
      STEPS[g.step++](g);
      if (g.pending || g.over) return g;
    }
    g.running = false;
    return g;
  }

  /* ---------------- 抉擇 ---------------- */
  function startRest(g) {
    const more = Math.min(C.rest.months, C.time.maxExtension - g.extended);
    g.extended += more;
    g.limit += more;
    g.resting = C.rest.months + (g.running ? 1 : 0); // 這個月的月底會先扣掉 1
    g.busy = [];
    g.tired = false;
    if (g.semester) settleSemester(g, true);
  }

  const applyOption = (g, p, opt) => apply(g, opt.effects);
  const passMilestone = (id) => (g, p, opt) => {
    g.passed[id] = g.month;
    return merge(apply(g, C.milestones[id].reward), apply(g, opt.effects));
  };

  function startHoliday(g, p, opt, o, result) {
    g.holiday = { id: p.type, key: opt.key, start: g.month };
    result.months = p.months;
    return {};
  }

  const HANDLERS = {
    semester(g, p, opt, o, result) {
      const courses = p.courses.length ? o.courses : 0;
      const fx = { money: 0 };
      Object.assign(result, { asked: p.courses.length > 0, courses, tuition: !p.tuition ? null : p.canLoan ? o.tuition : 'pay', living: o.living || 0 });
      if (courses) {
        g.semester = { start: currentSemester(g.month), courses, grade: C.course.grade.start, skipped: 0 };
        lockCourses(g, usualCells(g));
      }
      g.lastPay = { tuition: result.tuition || (g.lastPay && g.lastPay.tuition), living: result.living, grant: !!result.grant || !p.grant.total };
      if (result.grant) Object.assign(fx, C.money.grantCost, { money: result.grant });
      if (result.tuition === 'pay') fx.money -= p.tuition;
      fx.money += result.living;
      const delta = apply(g, fx);
      const tuition = result.tuition === 'loan' ? p.tuition : 0;
      g.studentLoan += tuition;
      g.livingLoan += result.living;
      if (tuition + result.living) delta.loan = tuition + result.living;
      return delta;
    },
    topic: passMilestone('topic'),
    midterm: passMilestone('midterm'),
    exam(g, p, opt, o, result) {
      const before = g.semester.grade;
      const used = p.id + opt.key;
      result.lost = p.items.length ? occupy(g, p.items, o.cells, true) : [];
      result.line = g.seed + (g.examLines[used] || 0); // 同一局不重複的文案
      g.examLines[used] = (g.examLines[used] || 0) + 1;
      result.before = before;
      result.courses = g.semester.courses;
      result.bonus = o.bonus || 0; // 考前衝刺小遊戲
      result.grade = g.semester.grade = clamp(examGrade(g, opt.key) + result.bonus, 0, 100);
      const delta = apply(g, Object.assign({}, opt.effects, { stress: opt.effects.stress + p.stress }));
      return Object.assign(delta, { grade: g.semester.grade - before });
    },
    topicMiss: applyOption,
    midtermMiss: applyOption,
    // wish 是玩家轉轉盤之前選的，只記錄下來，不影響結果
    prof(g, p, opt, o, result) {
      g.profAsked += 1;
      Object.assign(result, { draw: p.draw, wish: o.wish || null });
      if (opt.key === 'accept') g.prof = { type: p.draw, month: g.month };
      return {};
    },
    training(g, p, opt, o, result) {
      g.training = opt.key;
      result.lost = occupy(g, p.items, o.cells, true);
      return apply(g, opt.effects);
    },
    winter: startHoliday,
    summer: startHoliday,
    call(g, p, opt, o, result) {
      const x = C.calls[p.id];
      if (p.stage === 'ring') {
        if (opt.key === 'answer') { // 接起來，同一個視窗接著看內容
          g.pending = { type: 'call', id: p.id, stage: 'talk', options: optionList(x.options) };
          return {};
        }
        g.tally.missedCalls += 1;
        g.eventKeys[p.id] = 'ignore';
        const kind = FAMILY.includes(x.caller) ? 'family' : KNOWN.includes(x.caller) ? 'friend' : null;
        if (p.id === 'lotto') { // 這通一定會再打來
          delete g.seenEvents.lotto;
          g.phone.lotto = g.month + 1;
        }
        if (kind && (p.id === 'lotto' || rand(g) < C.phone.message)) g.missedCall = { month: g.month, kind, id: p.id };
        return apply(g, opt.effects);
      }
      g.eventKeys[p.id] = opt.key;
      if (x.lasting) g.lasting.push({ id: p.id, until: g.month + x.lasting.months, effects: x.lasting.effects });
      const delta = apply(g, opt.effects);
      if (p.id !== 'lotto') return delta;
      const loan = loanTotal(g);
      g.studentLoan = g.livingLoan = 0;
      g.covered = true;
      return Object.assign(delta, loan ? { loan: -loan } : {});
    },
    event(g, p, opt, o, result) {
      g.eventKeys[p.id] = opt.key;
      if (!opt.outcomes) return apply(g, opt.effects);
      result.outcome = pickByChance(opt.outcomes, rand(g));
      return apply(g, opt.outcomes[result.outcome].effects);
    },
    retain(g, p, opt) {
      if (opt.key === 'leave') return apply(g, opt.effects);
      finish(g, 'phd');
      return {};
    },
    caught(g, p, opt) {
      if (opt.key === 'care') finish(g, 'care');
      else startRest(g);
      return {};
    },
    broke: applyOption,
    help(g, p, opt) {
      if (opt.key === 'rest') startRest(g);
      if (opt.effects.easeMonths) g.easeUntil = g.month + opt.effects.easeMonths;
      return apply(g, opt.effects);
    },
    alert: () => ({}),
    plan(g, p, opt, o) {
      setPlan(g, o.plan, o.skips);
      return {};
    },
    occupy(g, p, opt, o) {
      occupy(g, p.items, o.cells);
      return {};
    }
  };

  const KEY_TYPES = ['topic', 'midterm', 'broke', 'retain', 'caught', 'help'];

  const setMinis = (g, on) => { g.mini.on = !!on; };
  // 小遊戲的評價。期末考的 C2 會接著算考試成績，回傳的是考試結果
  function decideMini(g, p, grade) {
    const played = { month: g.month, id: p.id, grade };
    g.mini.played.push(played);
    g.mini.last = g.month;
    g.pending = null;
    const fx = miniReward(g, p.id, grade);
    const result = { type: 'mini', id: p.id, key: grade, month: g.month, reward: fx };
    if (p.id === 'C1' && fx.grade && g.semester) g.semester.grade += fx.grade;
    if (fx.oral) g.mini.oral += fx.oral;
    result.delta = apply(g, fx);
    if (p.id !== 'C2' && fx.grade) result.delta.grade = fx.grade;
    if (grade !== 'skip') addLog(g, { kind: 'mini', id: p.id, grade, delta: result.delta });
    recover(g);
    if (p.then) {
      g.pending = p.then.pending;
      const r = decide(g, p.then.key, Object.assign({}, p.then.opts, { bonus: fx.grade || 0 }));
      return Object.assign(r, { mini: result });
    }
    if (!g.running) return result;
    if (p.opening) return openingDone(g, result);
    if (p.id !== 'C4') g.step = EVENT; // 回去看這個月還要不要抽事件
    if (p.id === 'C4') g.step = JUDGE;
    advance(g);
    return result;
  }
  // 月初的事都問完後馬上檢查配置。沒問題就先交還控制權，讓玩家有機會改
  function openingDone(g, result) {
    while (g.step < CHECK && !g.pending) STEPS[g.step++](g);
    if (!g.pending) stepPlanCheck(g);
    return result;
  }

  // 回答目前的抉擇。月底的抉擇答完後，會接著把這個月剩下的步驟跑完
  function decide(g, key, opts) {
    const p = g.pending;
    if (!p) throw new Error('目前沒有抉擇');
    const opt = p.options.find((o) => o.key === String(key));
    if (!opt) throw new Error('沒有這個選項：' + key);
    if (p.type === 'mini') return decideMini(g, p, opt.key);
    const o = opts || {};
    if (p.type === 'semester' && !validSemester(p, o)) throw new Error('選課或學雜費還沒決定');
    if (p.type === 'plan' && planIssues(g, o.plan).some((x) => x.must)) throw new Error('還有格子沒有安排');
    if ((p.type === 'occupy' || p.type === 'training' || (p.type === 'exam' && p.items.length)) && !validCells(g, p, o.cells)) throw new Error('犧牲的格子不正確');
    // 第一次期末考先玩考前衝刺，評價加進這次成績。選放給它爛就留到下次
    if (p.type === 'exam' && p.id === 'final' && opt.key !== 'slack' && o.bonus === undefined && miniReady(g, 'C2') && windowsNow(g) < MAX_WINDOWS) {
      askMini(g, 'C2', { then: { pending: p, key: opt.key, opts: o } });
      return { type: 'wait', month: g.month, delta: {} };
    }
    const result = {
      type: p.type, id: p.id, key: opt.key, outcome: 0, month: g.month,
      grant: o.grant && p.grant ? p.grant.total : 0
    };
    const entry = { kind: 'choice', month: g.month, result };
    g.pending = null;
    if (p.type !== 'plan' && p.type !== 'occupy' && opt.key !== 'answer') g.log.push(entry); // 先放進紀錄，確保順序在後續步驟之前
    result.delta = entry.delta = HANDLERS[p.type](g, p, opt, o, result);
    recover(g); // 貸款、獎學金、事件收入都算
    if (result.delta.slots && g.busy.length < C.time.maxBusy) g.busy.push({ type: p.type, id: p.id, key: opt.key });
    if (KEY_TYPES.includes(p.type) && opt.key !== 'later') {
      g.keyChoices.push({ month: g.month, type: p.type, key: opt.key });
    }
    if (g.over || !g.running) return result;
    if (p.type === 'semester' && result.courses && miniReady(g, 'C1')) { // 第一次選課就搶課
      askMini(g, 'C1', { opening: true });
      return result;
    }
    if (OPENING.includes(p.type)) return openingDone(g, result);
    if (['retain', 'caught', 'broke'].includes(p.type)) g.step = JUDGE; // 還有其他結局條件要判
    advance(g);
    return result;
  }

  // 玩家主動找人聊聊，只能在兩個月份之間
  function canAskHelp(g) {
    return !g.over && !g.pending && !g.running && !g.resting && g.month > 0 &&
      g.stats.stress >= C.stress.hint && g.month - g.lastAsk >= C.stress.askCooldown;
  }
  function askHelp(g) {
    if (!canAskHelp(g)) throw new Error('現在不能求助');
    g.lastAsk = g.month;
    g.pending = { type: 'help', id: 'ask', options: helpOptions(g) };
  }

  const canOpenShop = (g) => !g.over && !g.pending && !g.resting &&
    g.stats.money - loanTotal(g) >= C.shop.money && g.tally.cells.work >= C.shop.workCells;
  function openShop(g) {
    if (!canOpenShop(g)) throw new Error('還不能開店');
    finish(g, 'shop');
  }

  /* ---------------- 求職 ---------------- */
  // 五個職缺和結果。亂數由種子另外產生，重看不會變，也不影響遊戲進行
  function jobOffers(g, round) {
    const J = C.jobs;
    const rng = makeRng(g.seed + 7919);
    const s = g.stats;
    const weakest = Math.min(...SKILLS.map((k) => s[k])); // 偏科會吃虧
    const gpa = gpaOf(g);
    const people = J.social.find((r) => s.social >= r.min);
    const bonus = (gpa === null ? 0 : (gpa - C.gpa.score.base) * C.gpa.score.rate) + g.tough * J.tough + people.score + g.mini.oral;
    const raise = raiseOf(g);
    const cut = people.lost ? g.seed % J.posts.length : -1; // 人際關係太低，少一家面試
    const types = SKILLS.concat(SKILLS[Math.floor(rng() * 3)], SKILLS[Math.floor(rng() * 3)]);
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    const list = J.posts.map((quality, i) => {
      const type = types[i];
      const score = s[type] * J.main + weakest * (1 - J.main) + bonus + (rng() * 2 - 1) * J.luck;
      const need = J.need[quality] - (round === 2 ? J.secondRound : 0);
      const gpaNeed = J.gpaNeed[i] || 0;
      const gpaOk = (gpa || 0) >= gpaNeed;
      const lost = i === cut;
      const base = J.salary[quality];
      return { index: i, type, quality, base, raise, salary: Math.round(base * (1 + raise)), gap: need - score, gpaNeed, gpaOk, lost, offer: score >= need && gpaOk && !lost };
    });
    if (round === 2 && !list.some((x) => x.offer)) list.filter((x) => x.gpaOk && !x.lost).reduce((m, x) => (x.gap < m.gap ? x : m)).offer = true;
    return list;
  }
  // 替每個職缺配上公司和職稱，每局隨機、不重複。惡搞名只會是好缺和普通，屎缺一律用純虛構的公司
  function jobPosts(g, list) {
    const f = globalThis.GS_TEXT.jobs.fields[g.field];
    const rng = makeRng(g.seed + 32452843);
    const take = (pool, test) => {
      const fit = pool.filter(test);
      return pool.splice(pool.indexOf(fit[Math.floor(rng() * fit.length)]), 1)[0];
    };
    const own = f.companies.slice();
    const parody = f.parody.slice();
    return list.map((x) => {
      const match = (c) => c.type === x.type;
      const famous = rng() < C.jobs.parody && x.quality !== 'poor' && parody.some(match);
      const c = famous ? take(parody, match) : { name: take(own, () => true), role: f.roles[x.type], line: '' };
      return Object.assign({}, x, { company: c.name, role: c.role, line: c.line });
    });
  }
  const canApply = (g) => g.over && (g.ending === 'ontime' || g.ending === 'late');

  /* ---------------- 口試條件 ---------------- */
  function oralStatus(g) {
    return {
      months: Math.max(0, C.time.gradMonth - g.month),
      credits: Math.max(0, C.course.credits - g.credits),
      progress: round1(Math.max(0, C.oral.progress - g.stats.progress)),
      favor: round1(Math.max(0, C.oral.favor - g.stats.favor))
    };
  }
  const oralReady = (g) => Object.values(oralStatus(g)).every((gap) => gap === 0);

  return {
    ACTIONS, FREE, createGame, advance, decide, setPlan, monthPlan, planCells, planIssues, demands, matchCells, actsNow, actingMonth,
    locked, autonomous, trainingAt, milestoneMonth, profMonth, ongoing, laterOf,
    openingNext, seasonOf, termGpa, gpaOf, raiseOf, castOf, examOf, examGrade, usualCells, courseCells, gradeState,
    favorPerMonth, favorForecast, forecast, finance, loanTotal, grantFor, runwayGap,
    oralStatus, oralReady, progressCap, activeAlerts, paceAt, yearOf, currentSemester,
    canAskHelp, askHelp, KNOWN, calendarOf, canOpenShop, openShop, jobOffers, jobPosts, canApply, makeRng, rateOf, GRADES, setMinis
  };
})();
