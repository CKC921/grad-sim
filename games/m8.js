/* M8 公文輸送帶：文件經過時蓋章，沒簽名的不能蓋 */
GS_MINI.add('M8', {
  time: 17,
  icon: '<rect x="50" y="6" width="22" height="30" rx="8" fill="var(--copper)"/><rect x="38" y="34" width="46" height="14" rx="3" fill="#c0483a"/><rect x="14" y="56" width="92" height="14" fill="var(--line)"/><circle cx="26" cy="76" r="7" fill="var(--silk-dim)"/><circle cx="94" cy="76" r="7" fill="var(--silk-dim)"/>',
  sounds: { stamp: (S, o) => { S.tone(o, 150, 0, 0.12, 0.45, 'triangle', 70); S.hiss(o, 600, 0, 0.06, 0.45, 250, 1); } },
  start(a) {
    const total = 12;
    const blank = a.shuffle([...Array(total).keys()].slice(1)).slice(0, 4);
    const kinds = ['請假單', '核銷單', '採購單', '會議紀錄', '申請表'];
    const s = Object.assign(a.s, { list: [], sent: 0, wrong: 0, got: 0, next: 0, press: 0, total });
    const layer = a.svg('<rect x="0" y="236" width="360" height="26" fill="#2f3f3c"/><path class="belt" d="M0 249h360" stroke="#6f8f86" stroke-width="5" stroke-dasharray="18 16"/><rect x="130" y="62" width="100" height="210" fill="none" stroke="var(--copper)" stroke-width="3" stroke-dasharray="8 7"/>');
    const belt = layer.querySelector('.belt');
    const stamp = a.el('<div class="stamp"><i></i><b>核可</b></div>');
    const say = () => a.note(`蓋對 ${s.got} 份，出錯 ${s.wrong} 次`);
    const speed = 104 + a.level * 20;
    a.btn({ x: 60, y: 292, w: 240, h: 92, cls: 'big on', html: '<b>蓋章</b>', key: ' ', show: '空白鍵' }, () => {
      if (s.press > 0) return;
      s.press = 0.25;
      a.snd('stamp');
      const x = s.list.find((d) => !d.done && Math.abs(d.x - 180) < 52);
      if (!x) return a.note('蓋到輸送帶了');
      x.done = true;
      x.el.querySelector('.seal').textContent = '核可';
      if (x.blank) { s.wrong += 1; a.miss(); a.note('這份還沒簽名'); } else { s.got += 1; a.hit(); say(); }
    });
    a.tick((dt) => {
      s.press -= dt;
      stamp.classList.toggle('down', s.press > 0.1);
      belt.setAttribute('stroke-dashoffset', -a.time() * speed);
      s.next -= dt;
      if (s.next <= 0 && s.sent < total) {
        const no = blank.includes(s.sent);
        s.list.push({ x: -46, blank: no, el: a.el(`<div class="paper"><span>${a.pick(kinds)}</span><em>${no ? '（未簽名）' : '王小研'}</em><b class="seal"></b></div>`) });
        s.sent += 1;
        s.next = 116 / speed;
      }
      for (const d of s.list.slice()) {
        d.x += speed * dt;
        d.el.style.left = d.x - 44 + 'px';
        if (d.x > 232 && !d.done) { d.done = true; if (!d.blank) { s.wrong += 1; a.miss(); a.note('漏了一份'); } }
        if (d.x > 410) { d.el.remove(); s.list.splice(s.list.indexOf(d), 1); }
      }
      if (s.sent === total && s.list.every((d) => d.done)) a.end(result());
    });
    const result = () => a.grade(s.wrong, [0, 2, 4]);
    a.onTime(() => a.grade(s.wrong + total - s.sent, [0, 2, 4]));
    say();
  }
});
