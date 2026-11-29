// 小水滴樂園：心情天氣（名牌旁的小圖示，大家看得到）
(function () {
  const $ = (id) => document.getElementById(id);
  const btn = $('moodBtn'), pick = $('moodPick'), list = $('moodList');
  const NAMES = ['晴天', '晴時多雲', '陰天', '下雨', '打雷'];
  const save = (v) => { try { if (v < 0) localStorage.removeItem('droplet:mood'); else localStorage.setItem('droplet:mood', String(v)); } catch { /* 忽略 */ } };

  Game.MOODS.forEach((icon, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = icon; b.title = NAMES[i];
    b.addEventListener('click', () => set(i));
    list.append(b);
  });
  function paint() {
    const me = Game.me, v = me && Number.isInteger(me.mood) ? me.mood : -1;
    btn.firstChild.textContent = v >= 0 ? Game.MOODS[v] : '🌤️';
    [...list.children].forEach((b, i) => b.classList.toggle('on', i === v));
  }
  function set(v) {
    const me = Game.me;
    if (!me) return;
    me.mood = v;
    save(v);
    Net.mood(v);
    pick.hidden = true;
    paint();
    if (v >= 3) {
      const t = $('toast');
      t.textContent = '下雨天也沒關係。營火邊有燈燈，也可以「呼吸一下」🔥';
      t.hidden = false;
      clearTimeout(set.t); set.t = setTimeout(() => { t.hidden = true; }, 5000);
    }
  }
  btn.addEventListener('click', (e) => { paint(); pick.hidden = !pick.hidden; e.stopPropagation(); });
  $('moodNone').addEventListener('click', () => set(-1));
  document.addEventListener('click', (e) => { if (!pick.contains(e.target) && e.target !== btn) pick.hidden = true; });
  Game.beforeFrame.push(() => { if (Game.me && !paint.done) { paint.done = true; paint(); } });
})();
