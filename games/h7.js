/* H7 田野抓拍：主角走進框裡時按快門。路人和主角的帽子不一樣 */
GS_MINI.add('H7', {
  time: 18,
  icon: '<rect x="14" y="24" width="92" height="56" rx="8" fill="var(--panel)" stroke="var(--silk)" stroke-width="4"/><circle cx="60" cy="52" r="18" fill="var(--sanity)"/><rect x="40" y="12" width="30" height="12" fill="var(--silk)"/>',
  sounds: { shutter: (S, o) => { S.hiss(o, 3400, 0, 0.03, 0.5, 1800, 2); S.hiss(o, 1700, 0.06, 0.05, 0.5, 900, 2); } },
  start(a) {
    const shots = 4;
    const s = Object.assign(a.s, { n: 0, sum: 0, got: 0, people: [], next: 0.2, sent: 0, flash: 0, half: 46 });
    const layer = a.svg(`<rect width="360" height="300" fill="#b9d9d2"/><path d="M0 120h70v-50h60v40h80v-60h70v70h80v180H0z" fill="#7ea79b"/><path d="M20 160h90v90H20zM240 150h100v100H240z" fill="#d9a066"/><path d="M14 160l51-30 51 30zM232 150l58-32 58 32z" fill="#a4573f"/><rect y="250" width="360" height="50" fill="#c9b38a"/><g class="people"></g>
      <g fill="none" stroke="#fff" stroke-width="6"><path d="M134 130v-24h24M202 106h24v24M226 260v24h-24M158 284h-24v-24"/></g><rect class="flash" width="360" height="300" fill="#fff" opacity="0"/>`);
    const people = layer.querySelector('.people');
    const flash = layer.querySelector('.flash');
    const person = (hero, c) => `<g><circle cy="-58" r="14" fill="#f2c79e"/>${hero ? '<path d="M-24-62h48l-14-16h-20z" fill="#e0b93a" stroke="#7a5a10" stroke-width="2"/>' : '<path d="M-14-62q0-14 14-14t14 14z" fill="#3a2f33"/>'}<rect x="-13" y="-44" width="26" height="38" rx="8" fill="${c}"/><path class="legs" d="M-6-8v24M6-8v24" stroke="#33405a" stroke-width="8"/></g>`;
    const say = (t) => a.note(`${t || '只拍戴斗笠的主角'}（拍好 ${s.got}／${shots}）`);
    a.btn({ x: 60, y: 312, w: 240, h: 80, cls: 'big on', html: '<b>按快門</b>', key: ' ', show: '空白鍵' }, () => {
      if (s.flash > 0) return;
      s.flash = 0.35;
      a.snd('shutter');
      const hero = s.people.find((p) => p.hero && !p.shot && Math.abs(p.x - 180) < s.half);
      if (!hero) { s.n += 1; a.miss(); say('主角不在框裡'); return s.n > 5 ? a.end(result()) : undefined; }
      hero.shot = true;
      const d = Math.abs(hero.x - 180) / s.half;
      const other = s.people.some((p) => !p.hero && Math.abs(p.x - 180) < s.half);
      s.sum += (d < 0.5 ? 1 : 0.6) - (other ? 0.2 : 0);
      s.got += 1;
      a.hit();
      say(other ? '路人也入鏡了' : d < 0.5 ? '構圖很好' : '有點偏');
      if (s.got === shots) a.end(result());
    });
    a.tick((dt) => {
      s.flash -= dt;
      flash.setAttribute('opacity', a.calm ? 0 : Math.max(0, s.flash * 1.6));
      s.next -= dt;
      if (s.next <= 0 && s.sent < 14) {
        const hero = s.sent % 2 === 0;
        const dir = a.rng() < 0.5 ? 1 : -1;
        people.insertAdjacentHTML('beforeend', person(hero, hero ? '#c94f4f' : a.pick(['#5a7fa8', '#6f8f5a', '#8a6fa0'])));
        s.people.push({ hero, dir, x: dir > 0 ? -30 : 390, v: 105 + a.rng() * 50 + a.level * 30, t: 0, el: people.lastElementChild });
        s.sent += 1;
        s.next = hero ? 0.9 : 1.2;
      }
      for (const p of s.people.slice()) {
        p.t += dt;
        p.x += p.dir * p.v * dt;
        p.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(262 - Math.abs(Math.sin(p.t * 8)) * 4).toFixed(1)})`);
        if (p.x < -40 || p.x > 400) { p.el.remove(); s.people.splice(s.people.indexOf(p), 1); }
      }
      if (s.sent === 14 && !s.people.length) a.end(result());
    });
    const result = () => { const v = s.sum - s.n * 0.4; return v >= 3.3 ? 'perfect' : v >= 2.3 ? 'good' : v >= 1 ? 'ok' : 'fail'; };
    a.onTime(result);
    say();
  }
});
