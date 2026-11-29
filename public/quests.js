// 小水滴樂園：任務冊（台北集章、寶箱、安慰、燈燈、營火），全部完成有驚喜
// 進度只存在自己的瀏覽器（localStorage），不花伺服器額度
(function () {
  const $ = (id) => document.getElementById(id);
  const KEY = 'droplet:quests';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const st = Object.assign({ stamps: [], comforted: [], talked: false, fireSec: 0, cleared: [], done: false, eggs: [] }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* 無痕模式時忽略 */ } };

  const STAMPS = [
    ['tw101', '台北 101'], ['elephant', '象山'], ['grand', '圓山大飯店'], ['redhouse', '西門紅樓'],
    ['pier', '大稻埕碼頭'], ['maokong', '貓空纜車'], ['campfire', '大安森林公園'],
  ];
  const totalChests = () => (window.QUOTES ? QUOTES.items.length : 19);
  const chestsFound = () => { try { return JSON.parse(localStorage.getItem('droplet:found') || '[]').length; } catch { return 0; } };

  const QUESTS = [
    { id: 'stamps', title: '🗺️ 台北集章', hint: '走到七個地標，各蓋一個章', have: () => st.stamps.length, need: STAMPS.length },
    { id: 'chests', title: '📜 找齊金句寶箱', hint: '地圖上發光的寶箱', have: () => Math.min(chestsFound(), totalChests()), need: totalChests() },
    { id: 'comfort', title: '🤗 安慰三滴小水滴', hint: '對三位不同的小水滴抱抱、拍拍、比心或加油', have: () => st.comforted.length, need: 3 },
    { id: 'talk', title: '🔥 跟燈燈說說話', hint: '營火邊的 AI 陪伴者', have: () => (st.talked ? 1 : 0), need: 1 },
    { id: 'fire', title: '🪵 在營火邊坐一分鐘', hint: '什麼都不做也沒關係', have: () => Math.min(60, Math.floor(st.fireSec)), need: 60 },
  ];
  const isDone = (q) => q.have() >= q.need;

  // 隱藏彩蛋：任務冊只給提示，找到才知道是什麼
  const PL = World.PLACES;
  const [yx, yy] = World.G(121.545, 25.128);
  const EGGS = [
    { id: 'yangming', name: '陽明山頂', hint: '山最高的地方', x: yx, y: yy,
      say: '⛰️ 彩蛋：你爬上陽明山了！整個台北都在腳下，每一盞燈都是一個人。' },
    { id: 'pier', name: '碼頭盡頭', hint: '河上最遠的那塊木板', x: PL.pier.x - 18, y: PL.pier.y,
      say: '🌊 彩蛋：你走到碼頭最遠的地方，河上的光點都游過來了。' },
    { id: 'tea', name: '貓空茶園', hint: '纜車旁邊，有茶香的地方', x: PL.maokong.x + 200, y: PL.maokong.y - 30,
      say: '🍵 彩蛋：貓空的茶還溫溫的，坐下來喝一杯吧。' },
  ];
  const allDone = () => QUESTS.every(isDone);

  // ---- 提示訊息 ----
  const toast = $('toast');
  let toastTimer = 0;
  function show(text, ms = 3500) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, ms);
  }

  // ---- 煙火（只有自己看得到） ----
  const parts = [];
  let showUntil = 0, nextBurst = 0;
  const COLORS = ['#ffd54f', '#ff8a65', '#4fc3f7', '#f06292', '#aed581', '#ffffff', '#b39ddb'];
  function burst(x, y, n, speed) {
    const col = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, v = speed * (0.7 + Math.random() * 0.5);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: performance.now(), life: 1100 + Math.random() * 500, col });
    }
  }
  function fireworks(seconds) {
    showUntil = performance.now() + seconds * 1000;
    nextBurst = 0;
  }
  function sparkle() { // 完成一項任務：自己頭上小小的星星
    const me = Game.me;
    if (me) burst(World.A(me.x), World.A(me.y) - 30, 14, 18);
  }
  let lastT = 0;
  Game.overlays.push((ctx, t, now) => {
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
    lastT = now;
    const me = Game.me;
    if (me && now < showUntil && now > nextBurst) {
      nextBurst = now + 450 + Math.random() * 400;
      window.Sfx && Sfx.play('boom');
      burst(World.A(me.x) + Math.round((Math.random() - 0.5) * 140), World.A(me.y) - 70 - Math.round(Math.random() * 50), 26, 34);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      const k = (now - p.born) / p.life;
      if (k >= 1) { parts.splice(i, 1); continue; }
      p.vy += 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.985; p.vy *= 0.985;
      ctx.globalAlpha = 1 - k * k;
      ctx.fillStyle = p.col;
      const s = k < 0.5 ? 2 : 1;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
    ctx.globalAlpha = 1;
  });

  // ---- 碰到伯洋小水滴：洋流漣漪＋水滴＋愛心（每次出現只觸發一次） ----
  const ripples = [];
  let touchedVisit = null;
  Game.beforeFrame.push((t, now) => {
    const me = Game.me, v = Game.players.get('boyang');
    if (!me || !v) { if (!v) touchedVisit = null; return; }
    if (touchedVisit === v || Math.hypot(me.x - v.x, me.y - v.y) > 55) return;
    touchedVisit = v;
    const cx = World.A((me.x + v.x) / 2), cy = World.A((me.y + v.y) / 2) - 8;
    for (let i = 0; i < 4; i++) ripples.push({ x: cx, y: cy + 8, born: now + i * 260 });
    burst(cx, cy - 20, 32, 40);
    setTimeout(() => burst(cx, cy - 26, 24, 26), 350);
    Game.say(v, '💧');
    v.squishUntil = now + 1200; me.squishUntil = now + 1200;
    show('🌊 你碰到了伯洋小水滴！一滴一滴，匯成洋流', 4500);
    window.Sfx && Sfx.play('splash');
  });
  Game.overlays.push((ctx, t, now) => {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i], k = (now - r.born) / 1400;
      if (k < 0) continue;
      if (k >= 1) { ripples.splice(i, 1); continue; }
      const rx = Math.round(6 + k * 40), ry = Math.round(3 + k * 16);
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = k < 0.5 ? '#4fc3f7' : '#b3e5fc';
      for (let a = 0; a < 48; a++) {
        const th = (a / 48) * Math.PI * 2;
        ctx.fillRect(Math.round(r.x + Math.cos(th) * rx), Math.round(r.y + Math.sin(th) * ry), 1, 1);
      }
      if (k < 0.6) { const h = Avatar.icon('heart'); ctx.drawImage(h, r.x - 3, Math.round(r.y - 30 - k * 30)); }
    }
    ctx.globalAlpha = 1;
  });

  // ---- 進度追蹤 ----
  window.addEventListener('droplet:comfort', (e) => {
    const id = e.detail && e.detail.id;
    if (id && !st.comforted.includes(id) && st.comforted.length < 3) { st.comforted.push(id); save(); check(); }
  });
  window.addEventListener('droplet:talk', () => { if (!st.talked) { st.talked = true; save(); check(); } });

  let lastFrame = 0, lastSave = 0;
  Game.beforeFrame.push((t, now) => {
    const dt = lastFrame ? Math.min(2, (now - lastFrame) / 1000) : 0; // 用真實經過的時間，慢的裝置也公平
    lastFrame = now;
    const me = Game.me;
    if (!me) return;
    if (st.done) me.title = true;
    for (const [key, name] of STAMPS) {
      const p = World.PLACES[key];
      if (!st.stamps.includes(key) && Math.hypot(me.x - p.x, me.y - p.y) < 200) {
        st.stamps.push(key); save();
        window.Sfx && Sfx.play('stamp');
        show(`🗺️ 蓋章：${name}（${st.stamps.length} / ${STAMPS.length}）`);
        check();
      }
    }
    for (const egg of EGGS) {
      if (!st.eggs.includes(egg.id) && Math.hypot(me.x - egg.x, me.y - egg.y) < 70) {
        st.eggs.push(egg.id); save();
        show(egg.say, 6000);
        if (window.Net) Net.system(egg.say);
        burst(World.A(me.x), World.A(me.y) - 30, 36, 44);
        setTimeout(() => burst(World.A(me.x), World.A(me.y) - 40, 28, 30), 300);
        window.Sfx && Sfx.play('splash');
      }
    }
    if (st.fireSec < 60 && ((me.x - World.CAMPFIRE.x) / 190) ** 2 + ((me.y - World.CAMPFIRE.y) / 140) ** 2 < 1) { // 營火廣場（長凳圍起來的範圍）
      st.fireSec += dt;
      if (now - lastSave > 3000 || st.fireSec >= 60) { lastSave = now; save(); }
      if (st.fireSec >= 60) check();
    }
  });
  setInterval(() => { if (Game.me) check(); }, 1500); // 寶箱數量從寶箱那邊的紀錄讀

  function check() {
    for (const q of QUESTS) {
      if (isDone(q) && !st.cleared.includes(q.id)) {
        st.cleared.push(q.id); save();
        show(`✅ 任務完成：${q.title}`);
        window.Sfx && Sfx.play('chime');
        sparkle();
      }
    }
    if (!st.done && allDone()) {
      st.done = true; save();
      if (Game.me) Game.me.title = true;
      Net.title();
      setTimeout(() => {
        show('🎆 任務冊全部完成！你是「洋流守護者」了', 6000);
        fireworks(14);
        window.Sfx && Sfx.play('done');
        Net.system('🌊 你完成了任務冊：名牌多了「洋流守護者」，金句冊也打開了。謝謝你一路走到這裡。');
      }, 1200);
    }
    updateButton();
  }

  // ---- 任務冊畫面 ----
  const btn = $('questBtn'), modal = $('questModal'), list = $('qList'), book = $('qBook'), bookList = $('qBookList');
  function updateButton() {
    btn.textContent = st.done ? '📖 任務冊 🌊' : `📖 任務 ${QUESTS.filter(isDone).length} / ${QUESTS.length}`;
  }
  function render() {
    list.innerHTML = '';
    for (const q of QUESTS) {
      const li = document.createElement('li');
      if (isDone(q)) li.className = 'done';
      const h = document.createElement('b');
      h.textContent = (isDone(q) ? '✅ ' : '') + q.title;
      const p = document.createElement('span');
      p.textContent = `${q.hint}（${Math.min(q.have(), q.need)} / ${q.need}${q.id === 'fire' ? ' 秒' : ''}）`;
      li.append(h, p);
      if (q.id === 'stamps') {
        const row = document.createElement('div');
        row.className = 'stamps';
        for (const [key, name] of STAMPS) {
          const s = document.createElement('i');
          s.textContent = name;
          if (st.stamps.includes(key)) s.className = 'got';
          row.append(s);
        }
        li.append(row);
      }
      list.append(li);
    }
    const eggLi = document.createElement('li');
    const eh = document.createElement('b');
    eh.textContent = `🥚 隱藏彩蛋（${st.eggs.length} / ${EGGS.length}）`;
    eggLi.append(eh);
    for (const egg of EGGS) {
      const sp = document.createElement('span');
      sp.textContent = st.eggs.includes(egg.id) ? `✨ ${egg.name}` : `？？？ 提示：${egg.hint}`;
      eggLi.append(sp);
    }
    if (st.eggs.length === EGGS.length) eggLi.className = 'done';
    list.append(eggLi);
    book.hidden = !st.done;
    $('qLocked').hidden = st.done;
    if (st.done && window.QUOTES) {
      bookList.innerHTML = '';
      let found = [];
      try { found = JSON.parse(localStorage.getItem('droplet:found') || '[]'); } catch { /* 忽略 */ }
      for (const i of [...found].sort((a, b) => a - b)) {
        const q = QUOTES.items[i];
        if (!q) continue;
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = q.url; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = `（${q.source}）`;
        li.append(document.createTextNode(`「${q.text}」`), a);
        bookList.append(li);
      }
    }
  }
  btn.addEventListener('click', () => { render(); modal.hidden = false; if (Game.me) Game.me.tx = Game.me.ty = null; });
  $('qClose').addEventListener('click', () => { modal.hidden = true; });
  $('qFire').addEventListener('click', () => { modal.hidden = true; fireworks(10); });
  updateButton();

  window.Quests = { done: () => st.done, check, EGGS };
})();
