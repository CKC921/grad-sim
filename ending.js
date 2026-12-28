/* 結局之後的畫面：結局 → 求職 → 畢業結算 → 碩班履歷卡。
 * 「先照顧自己」只有一頁溫和的文字，不打分數，也不顯示履歷卡和貸款。 */
globalThis.GS_ENDING = (function () {
  'use strict';
  const C = globalThis.GS_CONFIG;
  const T = globalThis.GS_TEXT;
  const K = globalThis.GS_CORE;
  const SKILLS = ['lit', 'exp', 'insight'];
  const LINES = ['progress', 'sanity', 'stress', 'favor', 'money'];
  const num = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US').replace('-', '−');
  const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  let root = null;
  let game = null;
  let player = null;
  let replay = null;
  let round = 1;
  let job = null;

  function start(el, o) {
    root = el;
    game = o.game;
    player = o.player;
    replay = o.onReplay;
    round = 1;
    job = null;
    if (o.jobs) offers(); // 展示模式直接看求職畫面
    else story();
  }

  // 每一頁只有一個主要按鈕
  function page(html, onNext) {
    root.innerHTML = html;
    const next = root.querySelector('#next');
    if (!next) return;
    next.onclick = onNext;
    const again = root.querySelector('#again');
    if (again) again.onclick = () => replay(false);
    next.focus({ preventScroll: true });
  }
  // 再玩一次：沿用出身，或重新開局
  const AGAIN = '<div class="again"><button class="btn primary big" id="next">同樣出身再玩一次</button><button class="btn big" id="again">重新開局</button></div>';
  const same = () => replay(true);

  const picture = () => globalThis.GS_SCENES.ending(game.ending, game.gender);

  /* ---------------- 結局 ---------------- */
  function story() {
    const e = T.endings[game.ending];
    globalThis.GS_SOUND.cue({ ontime: 'graduate', late: 'graduate', care: 'soft', phd: 'good', shop: 'good' }[game.ending] || 'bad');
    if (game.ending === 'care') {
      page(`<div class="care">${picture()}<div><h1>${e.title}</h1><p class="story">${e.text}</p><p class="hotline">${T.hotline}</p>${AGAIN}</div></div>`, same);
      return;
    }
    const apply = K.canApply(game);
    page(`<div class="finale">${picture()}<div>
      <p class="when">第 ${game.month} 個月</p><h1>${e.title}</h1><p class="story">${e.text}</p>
      <button class="btn primary big" id="next">${apply ? '開始求職' : T.memoir.title}</button></div></div>`, apply ? offers : memoir);
  }

  /* ---------------- 求職 ---------------- */
  const gpaText = () => (K.gpaOf(game) === null ? '—' : K.gpaOf(game).toFixed(2));
  const percent = (rate) => `${rate > 0 ? '+' : rate < 0 ? '−' : ''}${Math.abs(Math.round(rate * 100))}%`;
  // 沒有錄取的原因
  const reason = (x) => (x.lost ? T.jobs.lost : x.gpaOk ? `沒有錄取，差 ${Math.max(1, Math.ceil(x.gap))} 分` : 'GPA 沒到門檻，沒有進面試');

  function offers() {
    const list = K.jobPosts(game, K.jobOffers(game, round));
    const got = list.filter((x) => x.offer).length;
    const text = T.jobs;
    globalThis.GS_SOUND.cue(got ? 'offer' : 'reject');
    page(`<div class="jobs">${globalThis.GS_TUTORIAL.lesson('jobs')}
      <h1>${got ? `拿到 ${got} 個 offer` : text.none.title}</h1>
      <p class="story">${got ? (round === 2 ? text.second : text.lead) : text.none.text}</p>
      <p class="grade-line">歷年 GPA：<b>${gpaText()}</b>　起薪加成：<b>${percent(K.raiseOf(game))}</b>　人際關係：<b>${num(game.stats.social)}</b>${K.profPerk(game, 'job', 0) ? `　${T.profSkill.demon.name}：每一家都加 ${K.profPerk(game, 'job', 0)} 分` : ''}</p>
      <div class="job-list">${list.map((x) => `
        <button class="job ${x.quality}" data-i="${x.index}" ${x.offer ? '' : 'disabled'}>
          <span class="tag">${text.quality[x.quality].name}</span>
          <b>${x.company}</b><span class="role">${x.role}</span>
          <span class="pay">月薪 ${num(x.salary)}</span>
          <small class="c-${x.type}">主要看${T.stats[x.type]}</small>
          ${x.gpaNeed ? `<small class="${x.gpaOk ? 'c-money' : 'warn'}">GPA 要 ${x.gpaNeed.toFixed(1)}</small>` : ''}
          <small>${x.offer ? x.line || text.quality[x.quality].line : reason(x)}</small>
          <em>${x.offer ? '選這個' : '感謝函'}</em>
        </button>`).join('')}</div>
      <div class="job-foot"><p>${text.fiction}</p>${got ? '' : '<button class="btn primary big" id="next">先休息，再投一輪</button>'}</div></div>`,
    () => { round = 2; offers(); });
    root.querySelectorAll('.job:not(:disabled)').forEach((b) => {
      b.onclick = () => {
        job = Object.assign({ offers: got }, list[+b.dataset.i]);
        settle();
      };
    });
  }

  /* ---------------- 畢業結算 ---------------- */
  function settle() {
    const loan = K.loanTotal(game);
    const months = loan / job.salary;
    page(`<div class="settle">
      <p class="when">畢業結算</p>
      <h1>在${job.company}擔任${/^[A-Z]/.test(job.role) ? ' ' : ''}${job.role}</h1>
      <dl>
        <div><dt>月薪</dt><dd>${num(job.salary)}</dd><small>基本月薪 ${num(job.base)}<br>GPA 加成 ${percent(job.raise)}</small></div>
        <div><dt>存款</dt><dd>${num(game.stats.money)}</dd>${loan ? `<small>${T.netLoan.replace('{n}', num(game.stats.money - loan))}</small>` : ''}</div>
        <div><dt>學雜費貸款</dt><dd>${num(game.studentLoan)}</dd></div>
        <div><dt>生活費貸款</dt><dd>${num(game.livingLoan)}</dd></div>
      </dl>
      <p class="story">${loan ? `貸款共 ${num(loan)}，約等於 <b>${num(months)}</b> 個月薪水。${T.jobs.loan}` : T.jobs.noLoan}</p>
      ${game.covered ? `<p class="story lotto-note">${T.phone.lotto.settle}</p>` : ''}
      <p class="fiction">${T.jobs.fiction}</p>
      <button class="btn primary big" id="next">${T.memoir.title}</button></div>`, memoir);
  }

  /* ---------------- 碩班回憶錄 ---------------- */
  const memoir = () => globalThis.GS_MEMOIR.play(root, game, picture(), resume);

  /* ---------------- 碩班履歷卡 ---------------- */
  function honor() {
    const s = game.stats;
    const graduated = K.canApply(game);
    if (!graduated) return game.ending;
    if (game.month <= C.time.oralMonth) return 'early';
    if (game.ending === 'ontime' && job.offers >= 4) return 'legend';
    if (game.tally.restMonths) return 'rested';
    if (game.tally.cells.work >= 24) return 'worker';
    if (game.prof.type === 'demon' && K.profLevel(game) === 3) return 'trained';
    const top = SKILLS.reduce((a, b) => (s[b] > s[a] ? b : a));
    if (s[top] >= 65) return top;
    if (s.favor >= 88) return 'trusted';
    return game.ending;
  }

  const WEIGHT = ['caught', 'retain', 'topic', 'midterm', 'broke', 'help'];
  function keyChoices() {
    const list = game.keyChoices.slice()
      .sort((a, b) => WEIGHT.indexOf(a.type) - WEIGHT.indexOf(b.type)).slice(0, 5)
      .sort((a, b) => a.month - b.month);
    if (!list.length) return '<li>一路照著配置走，沒有遇到岔路</li>';
    return list.map((c) => `<li><time>第 ${c.month} 個月</time>${T.choices[c.type].options[c.key].label}</li>`).join('');
  }

  function chart() {
    const W = 1000, H = 292, L = 20, R = 20, B = 40, Y = 14;
    const h = game.history;
    const span = Math.max(1, h[h.length - 1].month);
    const top = Math.max(1, ...h.map((p) => p.money));
    const x = (m) => L + (m / span) * (W - L - R);
    const y = (v) => Y + (1 - Math.min(100, Math.max(0, v)) / 100) * (H - Y - B);
    let grid = '';
    for (let i = 0; i <= 4; i++) grid += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(i * 25)}" y2="${y(i * 25)}"/>`;
    for (let m = 0; m <= span; m += 6) {
      grid += `<line class="grid" x1="${x(m)}" x2="${x(m)}" y1="${Y}" y2="${H - B}"/><text x="${x(m)}" y="${H - 11}" text-anchor="${m === 0 ? 'start' : m === span ? 'end' : 'middle'}">${m}</text>`;
    }
    const paths = LINES.map((k) =>
      `<path pathLength="1" stroke="var(--${k})" d="${h.filter((p) => p[k] !== null).map((p, i) => `${i ? 'L' : 'M'}${x(p.month).toFixed(1)} ${y(k === 'money' ? (p.money / top) * 100 : p[k]).toFixed(1)}`).join('')}"/>`).join('');
    return `<svg class="scope" viewBox="0 0 ${W} ${H}" role="img" aria-label="數值每月走勢">${grid}${paths}</svg>`;
  }

  function resume() {
    const s = game.stats;
    const t = T.honors[honor()];
    page(`<div class="resume">
      <div class="resume-left">
        <p class="when">碩班履歷卡</p>
        <div class="id"><div class="photo">${globalThis.GS_SCENES.avatar(K.canApply(game) ? 'good' : 'plain', game.gender)}</div>
          <p><b>${esc(player.name)}</b><br>${T.fields[game.field].name}<br>${T.backgrounds[game.background].name}，${T.livings[game.living].name}<br>第 ${game.month} 個月，${T.endings[game.ending].title}<br>${game.prof ? `${T.profs[game.prof.type].name}，${T.profSkill[game.prof.type].name} ${game.skill}` : T.profs.none}<br>開局：${T.modes[player.mode].name}</p></div>
        <h1>${t.name}</h1>
        <p class="story">${t.line}</p>
        ${AGAIN}
      </div>
      <div class="resume-right">
        <div class="resume-top">
          <section><h2>三項能力</h2>${SKILLS.map((k) => `
            <div class="skill c-${k}"><span>${T.stats[k]}</span><div class="bar"><div class="fill" style="width:${s[k]}%"></div></div><b>${num(s[k])}</b></div>`).join('')}<p>歷年 GPA ${gpaText()}，人際關係 ${num(s.social)}</p></section>
          <section><h2>${job ? '第一份工作' : '離開時'}</h2>
            ${job ? `<p>${job.company}，${job.role}</p><p>月薪 ${num(job.salary)}，拿到 ${job.offers} 個 offer</p>` : `<p>學分 ${game.credits}/${C.course.credits}，論文進度 ${num(s.progress)}</p><p>打工 ${game.tally.cells.work} 格</p>`}
            <p>存款 ${num(s.money)}，貸款 ${num(K.loanTotal(game))}</p>${game.livingLoan ? `<p>學雜費 ${num(game.studentLoan)}，生活費 ${num(game.livingLoan)}</p>` : ''}</section>
        </div>
        <section><h2>關鍵選擇</h2><ul class="keys">${keyChoices()}</ul>${C.people.who.filter((id) => game.people[id].story).map((id) => `<p class="crew-story">${globalThis.GS_ICONS.hearts(1, 1)}${T.crew[id].name}：${T.crew[id].storyTitle}</p>`).join('')}</section>
        <section>
          <div class="legend">${LINES.map((k) => `<span class="c-${k}">${T.stats[k]}</span>`).join('')}<small>橫軸是月份，存款以本局最高點為滿格</small></div>
          ${chart()}
        </section>
      </div></div>`, same);
  }

  return { start };
})();
