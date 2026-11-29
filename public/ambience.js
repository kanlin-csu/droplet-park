// 小水滴樂園：氣氛（日夜、天氣與彩虹、營火合唱、每日一句、呼吸練習）
// 全部在自己的瀏覽器算，時間一樣的人看到的天氣一樣，不花伺服器額度
(function () {
  const $ = (id) => document.getElementById(id);
  const S = World.S, A = World.A;
  const C = World.CAMPFIRE;

  // ===== 台灣時間（網址加 ?hour=21 可以預覽晚上） =====
  const forced = Number(new URLSearchParams(location.search).get('hour'));
  function twHour() {
    if (Number.isFinite(forced) && new URLSearchParams(location.search).has('hour')) return forced;
    const d = new Date(Date.now() + 8 * 3600 * 1000);
    return d.getUTCHours() + d.getUTCMinutes() / 60;
  }
  // 0 = 白天，1 = 深夜
  function darkness(h) {
    if (h >= 19 || h < 5) return 1;
    if (h >= 17) return (h - 17) / 2;
    if (h < 7) return 1 - (h - 5) / 2;
    return 0;
  }

  // ===== 天氣：每 40 分鐘一輪，約一半的輪次前 3 分鐘下小雨，接著彩虹 2 分鐘 =====
  const ROUND = 40 * 60 * 1000;
  function weather(now = Date.now()) {
    if (new URLSearchParams(location.search).get('weather') === 'rain') return 'rain';
    if (new URLSearchParams(location.search).get('weather') === 'rainbow') return 'rainbow';
    const r = Math.floor(now / ROUND), into = now - r * ROUND;
    const rainy = (Math.imul(r ^ 0x5bd1e995, 2654435761) >>> 0) % 2 === 0;
    if (!rainy) return 'clear';
    if (into < 3 * 60 * 1000) return 'rain';
    if (into < 5 * 60 * 1000) return 'rainbow';
    return 'clear';
  }

  // ===== 營火合唱：營火邊有三位（含）以上真人時 =====
  function chorusCount() {
    let n = 0;
    for (const p of Game.players.values()) {
      if (p.npc || p.visitor) continue;
      if (Math.hypot(p.x - C.x, p.y - C.y) < 240) n++;
    }
    return n;
  }

  // ===== 繪圖（在點陣層上，所有東西之後） =====
  const shade = document.createElement('canvas');
  const sctx = shade.getContext('2d');
  const drops = Array.from({ length: 140 }, (_, i) => ({ x: (i * 97) % 400, y: (i * 53) % 300, v: 90 + (i % 7) * 12 }));
  const notes = [];
  let lastWeather = null, lastNote = 0;

  function lights() {
    const out = [{ x: C.x, y: C.y, r: 75 }];
    const me = Game.me;
    if (me) out.push({ x: me.x, y: me.y - 20, r: 26 });
    for (const p of World.props) {
      if (p.type === 'tw101') out.push({ x: p.x, y: p.y - 300, r: 40 }, { x: p.x, y: p.y - 60, r: 30 });
      else if (p.type === 'dadaocheng') out.push({ x: p.x, y: p.y - 40, r: 28 });
      else if (p.type === 'grand') out.push({ x: p.x, y: p.y - 60, r: 40 });
      else if (p.type === 'redhouse') out.push({ x: p.x, y: p.y - 30, r: 30 });
      else if (p.type === 'house') out.push({ x: p.x, y: p.y - 30, r: 14 });
    }
    return out;
  }

  Game.overlays.push((ctx, t, now) => {
    const bw = ctx.canvas.width, bh = ctx.canvas.height;
    const ox = Math.floor(Game.cam.x / S), oy = Math.floor(Game.cam.y / S);
    const w = weather();

    // 彩虹：掛在大安森林公園上空
    if (w === 'rainbow') {
      const cx = A(C.x), cy = A(C.y) - 20;
      const cols = ['#ff5d5d', '#ffa64d', '#ffe066', '#7ed957', '#4fc3f7', '#7e6bd6'];
      ctx.globalAlpha = 0.45;
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        const r = 150 - i * 4;
        for (let a = 0; a <= 180; a += 0.6) {
          const th = (a * Math.PI) / 180;
          ctx.fillRect(Math.round(cx + Math.cos(th) * r), Math.round(cy - Math.sin(th) * r * 0.75), 2, 2);
        }
      });
      ctx.globalAlpha = 1;
    }

    // 營火合唱：火變大、飄出音符
    if (chorusCount() >= 3) {
      if (now - lastNote > 500) {
        lastNote = now;
        notes.push({ x: A(C.x) + Math.round((Math.random() - 0.5) * 30), y: A(C.y) - 12, born: now, col: ['#ffd54f', '#ff8a65', '#ffffff'][notes.length % 3] });
      }
      ctx.fillStyle = 'rgba(255,170,80,.18)';
      for (let y = -30; y <= 6; y++) {
        const half = Math.round(Math.sqrt(Math.max(0, 1 - (y / 30) ** 2)) * 24);
        ctx.fillRect(A(C.x) - half, A(C.y) - 6 + y, half * 2, 1);
      }
    }
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i], k = (now - n.born) / 2600;
      if (k >= 1) { notes.splice(i, 1); continue; }
      const x = n.x + Math.round(Math.sin(k * 6 + i) * 4), y = Math.round(n.y - k * 50);
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = n.col; // 點陣音符 ♪
      ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 1, y - 5, 1, 5); ctx.fillRect(x + 2, y - 5, 2, 1);
    }
    ctx.globalAlpha = 1;

    // 雨（畫在畫面座標）
    if (w === 'rain') {
      ctx.fillStyle = 'rgba(200,225,255,.55)';
      for (const d of drops) {
        const x = ox + ((d.x * bw) / 400 + t * 20) % bw, y = oy + ((d.y + t * d.v) % (bh + 10)) - 5;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 3);
      }
    }

    // 天色：深藍色罩上去，在燈的地方挖洞
    const dark = darkness(twHour()) * 0.55 + (w === 'rain' ? 0.12 : 0);
    if (dark > 0.01) {
      if (shade.width !== bw || shade.height !== bh) { shade.width = bw; shade.height = bh; }
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, bw, bh);
      sctx.fillStyle = `rgba(12,22,58,${dark})`;
      sctx.fillRect(0, 0, bw, bh);
      if (darkness(twHour()) > 0.3) {
        sctx.globalCompositeOperation = 'destination-out';
        for (const l of lights()) {
          const x = A(l.x) - ox, y = A(l.y) - oy, r = l.r;
          if (x < -r || y < -r || x > bw + r || y > bh + r) continue;
          const g = sctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          sctx.fillStyle = g;
          sctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      ctx.drawImage(shade, ox, oy);
    }

    if (w !== lastWeather && Game.me) {
      if (w === 'rain' && lastWeather !== null) note('🌧️ 下雨了⋯⋯沒關係，雨會停的');
      if (w === 'rainbow') note('🌈 雨停了，大安森林公園上空出現彩虹！');
      lastWeather = w;
    }
  });

  function note(text) { if (window.Net) Net.system(text); }

  // ===== 進場：早安／晚安、每日一句 =====
  const TASKS = ['給一位小水滴抱抱', '走到河邊吹吹風', '在營火邊坐一下', '跟燈燈說一句話', '打開一個金句寶箱', '對 NPC 比個心'];
  let greeted = false;
  Game.beforeFrame.push(() => {
    if (greeted || !Game.me || !window.Net) return;
    greeted = true;
    setTimeout(() => {
      const h = twHour();
      if (h >= 5 && h < 10) Net.system('☀️ 早安，新的一天開始了。');
      else if (h >= 21 || h < 5) Net.system('🌙 這麼晚還沒睡呀，在這裡休息一下也很好。');
      const day = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
      let seen = null;
      try { seen = localStorage.getItem('droplet:daily'); } catch { /* 忽略 */ }
      if (seen === day || !window.QUOTES) return;
      try { localStorage.setItem('droplet:daily', day); } catch { /* 忽略 */ }
      const n = Number(day.replace(/-/g, ''));
      const q = QUOTES.items[n % QUOTES.items.length];
      const div = document.createElement('div');
      div.className = 'quote';
      const b = document.createElement('b');
      b.textContent = '📅 今日一句';
      const a = document.createElement('a');
      a.href = q.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = `（出處：${q.source}）`;
      div.append(b, document.createTextNode('：「' + q.text + '」'), a);
      Net.push(div);
      Net.system(`今天的小任務：${TASKS[n % TASKS.length]} 💧`);
    }, 1500);
  });

  // ===== 呼吸練習（營火邊） =====
  const breathBtn = $('breathBtn'), panel = $('breathPanel'), ring = $('breathRing'), text = $('breathText');
  Game.beforeFrame.push(() => {
    const me = Game.me;
    breathBtn.hidden = !me || !!document.querySelector('.overlay:not([hidden])') || ((me.x - C.x) / 190) ** 2 + ((me.y - C.y) / 140) ** 2 >= 1; // 營火廣場
  });
  const STEPS = [['吸氣⋯⋯', 4, 1.6], ['停一下', 2, 1.6], ['慢慢吐氣⋯⋯', 6, 0.8]];
  let timers = [];
  function startBreath() {
    panel.hidden = false;
    if (Game.me) Game.me.tx = Game.me.ty = null;
    timers.forEach(clearTimeout); timers = [];
    let at = 0;
    for (let round = 0; round < 3; round++) {
      for (const [label, sec, scale] of STEPS) {
        timers.push(setTimeout(() => {
          text.textContent = `${label}（${round + 1} / 3）`;
          ring.style.transitionDuration = sec + 's';
          ring.style.transform = `scale(${scale})`;
        }, at * 1000));
        at += sec;
      }
    }
    timers.push(setTimeout(() => {
      text.textContent = '做得很好。心情有沒有比較平靜一點？';
      ring.style.transform = 'scale(1)';
      window.dispatchEvent(new CustomEvent('droplet:breathe'));
    }, at * 1000));
  }
  breathBtn.addEventListener('click', startBreath);
  $('breathClose').addEventListener('click', () => { panel.hidden = true; timers.forEach(clearTimeout); });

  window.Ambience = { twHour, weather, darkness };
})();
