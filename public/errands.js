// 小水滴樂園：小委託（NPC 隨機求助 + 每日三個小委託）
// 每個委託的主題，都是沈伯洋參選台北市長時提出的市政政策（依新聞報導整理，不是他的原話，附出處）
// 進度存在自己的瀏覽器；做完跟伺服器說一聲，幫今日洋流加 2 滴
(function () {
  const $ = (id) => document.getElementById(id);
  const A = World.A, PL = World.PLACES, X = World.CROSS;
  const KEY = 'droplet:errands';
  const twDay = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const st = Object.assign({ day: '', today: [], ever: [], friends: {}, total: 0, trees: [], active: null }, load());
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* 無痕模式 */ } };
  const play = (n) => window.Sfx && Sfx.play(n);
  const overlayOpen = () => !!document.querySelector('.overlay:not([hidden])');

  // ---- 出處（新聞報導） ----
  const SRC = {
    bw: ['商業周刊，2026-11-27', 'https://www.businessweekly.com.tw/focus/blog/3023601'],
    udn: ['聯合報，2026-08-11', 'https://udn.com/news/story/124652/9683613'],
    rti: ['中央廣播電臺，2026-11-14', 'https://www.rti.org.tw/news?uid=3&pid=1051521'],
    ltn: ['自由時報，2026-11-02', 'https://news.ltn.com.tw/news/politics/breakingnews/5627154'],
  };

  // 找最近一塊可以走的地
  function land(x, y) {
    if (World.walkable(x, y)) return { x, y };
    for (let r = 20; r < 500; r += 20) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (World.walkable(px, py)) return { x: Math.round(px), y: Math.round(py) };
      }
    }
    return { x, y };
  }
  const geo = (lon, lat) => { const [x, y] = World.G(lon, lat); return land(x, y); };
  const off = (p, dx, dy) => land(p.x + dx, p.y + dy);
  const LOOK = (name, o) => Object.assign(Avatar.makeLook(name), o);

  // ---- 委託清單 ----
  // steps: go 走到、escort 陪誰走到、stay 待一會兒、collect 撿東西、plant 種樹、give 送東西給誰
  const ERRANDS = [
    { id: 'bridge', npc: 'npc:bike', title: '去看看基隆河兩岸', ask: '我想騎車從迎風河濱過河到港墘，可是沒有橋…你可以幫我去兩邊看看嗎？',
      steps: [{ k: 'go', at: () => geo(121.553, 25.0765), label: '迎風河濱' }, { k: 'go', at: () => geo(121.5755, 25.0785), label: '港墘' }],
      thanks: '要是這裡有一座自行車橋，上班上學都好近！', policy: '迎風到港墘的自行車橋，串起民生社區和內湖科技園區。', src: ['bw'] },
    { id: 'school', npc: 'npc:qing', title: '陪小小水滴走去上學', ask: '小小水滴第一次自己上學，有點怕過馬路，可以陪他走到學校路口嗎？',
      steps: [{ k: 'escort', who: ['小小水滴', { accessory: 'bow', eyes: 'sparkle' }], at: () => geo(121.5435, 25.0265), label: '學校路口' }],
      thanks: '有人陪著走，路就不可怕了。', policy: '八年改善 150 所以上國小周邊約 150 公尺的通學路（行人庇護島、抬高路口、交通寧靜）。', src: ['bw', 'rti'] },
    { id: 'youbike', npc: 'npc:run', title: '騎 YouBike 去河濱', ask: '下班了好想去河邊吹風！幫我從台北車站騎車到大稻埕碼頭看看好嗎？',
      steps: [{ k: 'go', at: () => geo(121.517, 25.048), label: '台北車站租車' }, { k: 'go', at: () => off(PL.pier, 60, 0), label: '大稻埕碼頭' }],
      thanks: '風好舒服！通勤也能這麼輕鬆就好了。', policy: 'YouBike 2.0E 電輔車尖峰時段前 30 分鐘免費（試辦）。', src: ['bw', 'rti'] },
    { id: 'station', npc: 'npc:run', title: '跑完步去捷運站換衣服', ask: '跑完步滿身汗，想直接搭捷運去上班…陪我去市政府站看看？',
      steps: [{ k: 'go', at: () => off(PL.tw101, 0, 120), label: '信義路跑一段' }, { k: 'go', at: () => geo(121.5655, 25.041), label: '市政府站' }],
      thanks: '要是捷運站能寄物、換衣服、沖個澡，每天都想運動！', policy: '在捷運站設「運動驛站」，可以寄物、更衣、沖洗。', src: ['udn', 'rti'] },
    { id: 'bus', npc: 'npc:abei', title: '送熱茶給公車司機', ask: '公車司機開了一整天的車，幫我把這杯熱茶送去台北車站給他，好不好？',
      steps: [{ k: 'give', who: ['司機大哥', { accessory: 'beanie', accHue: 210, eyes: 'sleepy' }], at: () => geo(121.519, 25.0465), label: '台北車站公車站', gift: '🍵' }],
      thanks: '司機休息夠了，大家坐車也安心。', policy: '改善公車司機的休息空間、班表和座椅，營運補助也看服務準點和司機勞動條件。', src: ['bw'] },
    { id: 'oldhouse', npc: 'npc:abei', title: '幫萬華老公寓敲敲門', ask: '萬華那邊的老公寓沒電梯，水管也舊了。幫我去三戶看看大家還好嗎？',
      steps: [{ k: 'collect', at: () => geo(121.506, 25.036), n: 3, icon: '🚪', label: '萬華老公寓的三扇門' }],
      thanks: '老房子也能住得安心，阿嬤就不用搬走了。', policy: '「老宅延壽」：成立行動服務團，協助沒有電梯的老公寓修管線、消防、外牆和無障礙。', src: ['udn', 'bw'] },
    { id: 'family', npc: 'npc:pao', title: '帶小朋友去動物園', ask: '泡泡的小表弟好想看動物！可以陪他走去動物園嗎？',
      steps: [{ k: 'escort', who: ['小表弟', { accessory: 'star', eyes: 'happy' }], at: () => land(X.zoo.x, X.zoo.y), label: '動物園' }],
      thanks: '一家人一起出門，好開心 💗', policy: '「親子同行卡」：0 到 18 歲的孩子每月有點數，可以用在文化、運動、閱讀和親子活動。', src: ['bw'] },
    { id: 'elder', npc: 'npc:grand', title: '陪阿嬤坐一下', ask: '圓山那邊的阿嬤一個人在家，家人要晚點才回來。你可以陪她坐一會兒嗎？',
      steps: [{ k: 'stay', who: ['阿嬤', { hue: 0, sat: 15, light: 72, accessory: 'scarf', accHue: 340, eyes: 'happy' }], at: () => off(PL.grand, -60, 90), sec: 30, label: '陪阿嬤坐 30 秒' }],
      thanks: '有人陪，阿嬤笑得好開心。', policy: '臨時托老券、居家醫療，擴大敬老卡用途和社區共照據點。', src: ['bw', 'udn'] },
    { id: 'forest', npc: 'npc:shu', title: '種三棵小樹', ask: '公園邊有幾塊空地…幫我種三棵小樹好不好？慢慢來就好。',
      steps: [{ k: 'plant', at: () => off(World.CAMPFIRE, 0, 300), n: 3, label: '在公園南邊種樹' }],
      thanks: '以後這裡會有一片小森林 🌳', policy: '增加樹冠和公園綠地，打造「都市微森林」。', src: ['udn', 'rti'] },
    { id: 'river', npc: 'npc:fisher', title: '撿河邊的垃圾', ask: '河邊被人丟了好多垃圾…幫我撿四個好嗎？',
      steps: [{ k: 'collect', at: () => off(PL.pier, 120, 0), n: 4, icon: '🥫', label: '大稻埕河邊的垃圾' }],
      thanks: '河乾淨了，魚也回來了。', policy: '「兩河流域計畫」：淡水河、基隆河一起清淤，讓大家更親近河岸。', src: ['udn'] },
    { id: 'trail', npc: 'npc:hiker', title: '從象山走到貓空', ask: '我想把城市邊的山路走成一條線！先到象山，再一路走去貓空，一起嗎？',
      steps: [{ k: 'go', at: () => off(PL.elephant, 0, 60), label: '象山' }, { k: 'go', at: () => off(PL.maokong, 0, 80), label: '貓空' }],
      thanks: '一步一步，就走到了 ⛰️', policy: '「台北山徑計畫」：串連城市邊緣的登山步道。', src: ['udn'] },
    { id: 'shezi', npc: 'npc:lang', title: '去社子島看夕陽', ask: '社子島被兩條河抱著，很多人在那裡等了好久好久。陪我去看看？',
      steps: [{ k: 'go', at: () => geo(121.503, 25.103), label: '社子島' }],
      thanks: '希望這裡的人，等待都有結果。', policy: '沈伯洋說，當選的話會把社子島開發放在優先。', src: ['ltn'] },
    { id: 'night', npc: 'npc:camp2', title: '晚上陪朋友回家', ask: '朋友在西門町逛到很晚，一個人回家有點怕。你可以陪她走到中山嗎？',
      steps: [{ k: 'go', at: () => off(PL.redhouse, 40, 60), label: '西門紅樓接朋友' },
        { k: 'escort', who: ['晚歸的朋友', { accessory: 'headphones', accHue: 300, eyes: 'dot' }], at: () => geo(121.522, 25.0525), label: '中山的家' }],
      thanks: '安全到家了，晚安 🌙', policy: '設「夜間市長」，跨局處統籌夜間經濟、女性安全和環境清潔。', src: ['udn'] },
    { id: 'counsel', npc: 'npc:nuan', title: '陪難過的朋友去營火邊', ask: '有一滴小水滴今天心情很差，不太想說話。可以陪她走到營火邊，一起坐一下嗎？',
      steps: [{ k: 'escort', who: ['心情不好的小水滴', { hue: 210, sat: 40, light: 60, accessory: 'scarf', accHue: 200, eyes: 'sleepy' }], at: () => off(World.CAMPFIRE, 60, 40), label: '營火邊' },
        { k: 'stay', at: () => off(World.CAMPFIRE, 60, 40), sec: 15, label: '一起坐 15 秒' }],
      thanks: '她說：「謝謝你沒有問什麼，只是陪著我。」', policy: '15 到 65 歲市民免費心理諮商。', src: ['bw'] },
    { id: 'culture', npc: 'npc:photo', title: '走一條文化散步路線', ask: '我想拍一組台北老街的照片！紅樓、大稻埕、圓山，一起走一圈？',
      steps: [{ k: 'go', at: () => off(PL.redhouse, 0, 70), label: '西門紅樓' }, { k: 'go', at: () => off(PL.pier, 80, 0), label: '大稻埕' }, { k: 'go', at: () => off(PL.grand, 0, 90), label: '圓山' }],
      thanks: '每一站都有故事，拍得好開心 📷', policy: '「城市文化徑」：把台北的文化地點串成散步路線。', src: ['udn'] },
  ];
  const BY = Object.fromEntries(ERRANDS.map((e) => [e.id, e]));
  const npcName = (id) => (Game.players.get(id) || {}).name || '小水滴';

  // ---- 每日三個委託（台灣日期決定，每個人一樣） ----
  function dailyIds(day) {
    let h = 0;
    for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const pool = ERRANDS.map((e) => e.id), out = [];
    while (out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
    return out;
  }
  function rollDay() {
    const d = twDay();
    if (st.day !== d) { st.day = d; st.today = []; save(); }
    return dailyIds(d);
  }

  // ---- 本機的臨時角色（只有自己看得到） ----
  function spawn(key, name, look, x, y) {
    const id = 'local:' + key;
    let p = Game.players.get(id);
    if (!p) { p = Game.makePlayer(id, name, x, y); Game.players.set(id, p); }
    p.look = LOOK(name, look); p.npc = true; p.local = true; p.x = x; p.y = y; p.moving = false;
    return p;
  }
  const despawn = (key) => Game.players.delete('local:' + key);
  function follow(p, tx, ty, dt, speed = 170) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    p.moving = d > 6;
    if (d > 4) {
      const k = Math.min(1, (speed * dt) / d);
      p.x += dx * k; p.y += dy * k;
      if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
    }
  }

  // ---- 進行中的委託 ----
  let run = null; // { e, i, pts, sec, who, items }
  function startStep() {
    const e = run.e, s = e.steps[run.i], me = Game.me;
    run.pt = s.at(); run.sec = 0; run.items = null;
    if (s.who && !run.who) run.who = spawn('helper', s.who[0], s.who[1], s.k === 'escort' ? me.x - 40 : run.pt.x + 30, s.k === 'escort' ? me.y + 10 : run.pt.y);
    if (run.who && s.who && s.k !== 'escort') { run.who.x = run.pt.x + 30; run.who.y = run.pt.y; run.who.facing = -1; }
    if (s.k === 'collect' || s.k === 'plant') {
      run.items = [];
      for (let j = 0; j < s.n; j++) {
        const a = (j / s.n) * Math.PI * 2 + 0.6;
        run.items.push({ ...land(run.pt.x + Math.cos(a) * 110, run.pt.y + Math.sin(a) * 70), got: false });
      }
    }
    if (run.who && s.k === 'escort') Game.say(run.who, '我跟在你後面喔！');
    if (run.who && s.k === 'give') Game.say(run.who, '咦？是要給我的嗎？');
    renderNow();
  }
  function accept(id) {
    if (run) quit(true);
    const e = BY[id];
    if (!e || !Game.me) return;
    run = { e, i: 0, who: null };
    st.active = id; save();
    startStep();
    const g = Game.players.get(e.npc);
    if (g) Game.say(g, '謝謝你！我在這裡等你的好消息 💧');
    play('chime');
    closeOffer();
  }
  function quit(silent) {
    if (!run) return;
    despawn('helper');
    run = null; st.active = null; save();
    if (!silent) toast('委託先放著，想做的時候再來 💧');
    renderNow();
  }
  function stepDone() {
    const e = run.e, s = e.steps[run.i];
    play('chest');
    if (run.who && s.k === 'escort') Game.say(run.who, '到了！謝謝你陪我 💗');
    if (run.who && s.k === 'give') Game.say(run.who, `${s.gift || ''} 好溫暖，謝謝！`);
    if (run.who && s.k === 'stay') Game.say(run.who, '有你陪真好 💗');
    run.i++;
    if (run.i < e.steps.length) {
      const nk = e.steps[run.i].k;
      if (run.who && nk !== 'stay' && nk !== 'escort') { setTimeout(() => despawn('helper'), 2500); run.who = null; }
      startStep(); return;
    }
    finish();
  }
  function finish() {
    const e = run.e;
    const helper = run.who;
    run = null; st.active = null;
    if (helper) setTimeout(() => despawn('helper'), 4000);
    if (!st.today.includes(e.id)) st.today.push(e.id);
    if (!st.ever.includes(e.id)) st.ever.push(e.id);
    st.friends[e.npc] = (st.friends[e.npc] || 0) + 1;
    st.total++;
    save();
    if (window.Net && Net.send({ t: 'errand' })) { /* 伺服器幫今日洋流加 2 滴 */ }
    const g = Game.players.get(e.npc);
    if (g) Game.say(g, e.thanks);
    Net.system(`🧭 你完成了${npcName(e.npc)}的委託「${e.title}」！${npcName(e.npc)}記住你了 💧`);
    Net.system(`📌 這個委託的主題：${e.policy}（沈伯洋參選台北市長時提出的政見，出處見 🧭 委託）`);
    toast(`🧭 完成「${e.title}」！今日洋流 +2`, 4000);
    play('done');
    renderNow();
    if (!panel.hidden) renderPanel();
  }

  let lastT = 0;
  Game.beforeFrame.push((t, now) => {
    const me = Game.me;
    if (!me) return;
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;
    if (!run && st.active && BY[st.active]) { run = { e: BY[st.active], i: 0, who: null }; startStep(); }
    if (run) {
      const s = run.e.steps[run.i], d = Math.hypot(me.x - run.pt.x, me.y - run.pt.y);
      if (s.k === 'escort' && run.who) {
        const behind = Math.hypot(me.x - run.who.x, me.y - run.who.y);
        if (behind > 600) { run.who.x = me.x - 40; run.who.y = me.y + 10; } // 走太快就跟上（搭洋流也一樣）
        follow(run.who, me.x - me.facing * 38, me.y + 8, dt, 200);
        if (d < 80 && behind < 120) stepDone();
      } else if (s.k === 'go' || s.k === 'give') {
        if (d < 75) stepDone();
      } else if (s.k === 'stay') {
        if (run.who) { run.who.moving = false; run.who.facing = me.x > run.who.x ? 1 : -1; }
        if (d < 100 && !me.moving) {
          run.sec += dt;
          if (run.who && Math.floor(run.sec) % 10 === 5 && Math.floor(run.sec - dt) % 10 !== 5) Game.say(run.who, ['今天風好舒服…', '謝謝你來 💗', '我們就這樣坐著就好'][Math.floor(run.sec / 10) % 3]);
        }
        if (run.sec >= s.sec) stepDone();
      } else if (run.items) {
        for (const it of run.items) {
          if (!it.got && Math.hypot(me.x - it.x, me.y - it.y) < 34) {
            it.got = true; play('chime');
            if (s.k === 'plant') { st.trees.push([Math.round(it.x), Math.round(it.y)]); while (st.trees.length > 60) st.trees.shift(); save(); Game.say(me, '🌱 種好了！'); }
            else Game.say(me, s.icon === '🚪' ? '叩叩，您好嗎？' : '撿起來了！');
          }
        }
        if (run.items.every((it) => it.got)) stepDone();
      }
    }
    offerTick(now);
    friendTick(now);
    if (Math.floor(now / 500) !== Math.floor((now - dt * 1000) / 500)) renderNow();
  });

  // ---- 畫在地圖上：目標光圈、撿東西的點、種下的樹 ----
  const TREE = ['..gg..', '.gGGg.', 'gGGGGg', '.gGGg.', '..tt..', '..tt..'];
  Game.overlays.push((ctx, t) => {
    for (const [x, y] of st.trees) {
      const gx = A(x) - 3, gy = A(y) - 6;
      TREE.forEach((row, j) => { for (let i = 0; i < 6; i++) { const c = row[i]; if (c === '.') continue; ctx.fillStyle = c === 'g' ? '#3f8a3c' : c === 'G' ? '#66bb6a' : '#7a5235'; ctx.fillRect(gx + i, gy + j, 1, 1); } });
    }
    if (!run) return;
    const pulse = Math.floor(t * 4) % 2;
    if (run.items) {
      for (const it of run.items) {
        if (it.got) continue;
        ctx.fillStyle = run.e.steps[run.i].k === 'plant' ? '#8d6e63' : '#fff59d';
        ctx.fillRect(A(it.x) - 2, A(it.y) - 1 - pulse, 5, 3);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(A(it.x), A(it.y) - 4 - pulse, 1, 2);
      }
    } else {
      const x = A(run.pt.x), y = A(run.pt.y), r = 8 + pulse * 2;
      ctx.fillStyle = 'rgba(255,213,79,.85)';
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.5), 1, 1); }
    }
  });
  // 目標的方向箭頭、撿東西的圖示、NPC 頭上的驚嘆號
  Game.textOverlays.push((ctx, nowMs, visible) => {
    const me = Game.me;
    if (!me) return;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (offer) {
      const g = Game.players.get(offer.npc);
      if (g && visible(g.x, g.y, 60)) {
        const bob = Math.floor(nowMs / 300) % 2 ? 0 : -3;
        ctx.font = `bold 22px ${Game.FONT}`; ctx.fillStyle = '#ffd54f'; ctx.strokeStyle = '#12323f'; ctx.lineWidth = 4;
        ctx.strokeText('❗', g.x, g.y - 128 + bob); ctx.fillText('❗', g.x, g.y - 128 + bob);
      }
    }
    if (!run) return;
    const s = run.e.steps[run.i];
    if (run.items) {
      ctx.font = `16px ${Game.FONT}`;
      for (const it of run.items) if (!it.got && visible(it.x, it.y, 30)) ctx.fillText(s.k === 'plant' ? '🌱' : s.icon, it.x, it.y - 26);
    }
    const tgt = run.items ? run.items.find((it) => !it.got) || run.pt : run.pt;
    const dx = tgt.x - me.x, dy = tgt.y - me.y, d = Math.hypot(dx, dy);
    if (d > 160) {
      const ux = dx / d, uy = dy / d, ax = me.x + ux * 90, ay = me.y - 30 + uy * 90;
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(uy, ux));
      ctx.fillStyle = '#ffd54f'; ctx.strokeStyle = '#12323f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  });

  // ---- NPC 隨機求助 ----
  let offer = null, nextOffer = performance.now() + 60000 + Math.random() * 60000;
  const offerBar = $('errandOffer');
  function offerTick(now) {
    if (offer && now > offer.until) closeOffer();
    if (run || offer || now < nextOffer || overlayOpen()) return;
    nextOffer = now + 150000 + Math.random() * 120000;
    const me = Game.me;
    let best = null, bd = 520;
    for (const e of ERRANDS) {
      if (st.today.includes(e.id)) continue;
      const g = Game.players.get(e.npc);
      if (!g) continue;
      const d = Math.hypot(g.x - me.x, g.y - me.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) showOffer(best.id);
  }
  function showOffer(id) {
    const e = BY[id];
    offer = { id, npc: e.npc, until: performance.now() + 90000 };
    const g = Game.players.get(e.npc);
    if (g) Game.say(g, '可以幫我一個忙嗎？');
    $('eoText').textContent = `❗ ${npcName(e.npc)}：「${e.ask}」`;
    offerBar.hidden = false;
    play('chime');
  }
  function closeOffer() { offer = null; offerBar.hidden = true; }
  $('eoYes').addEventListener('click', () => offer && accept(offer.id));
  $('eoNo').addEventListener('click', () => {
    const g = offer && Game.players.get(offer.npc);
    if (g) Game.say(g, '沒關係，下次喔 💧');
    closeOffer();
  });
  // 點有驚嘆號的 NPC，就是答應幫忙（排在聊天前面）
  Game.tapHandlers.unshift((wx, wy) => {
    if (!offer) return false;
    const g = Game.players.get(offer.npc);
    if (!g || Math.abs(wx - g.x) > 36 || wy - g.y > 14 || wy - g.y < -78) return false;
    offerBar.hidden = false;
    return true;
  });

  // ---- 幫過的 NPC 會記得你 ----
  const FRIEND_LINES = ['上次謝謝你幫忙 💧', '又見到你了，真好！', '你來了！今天還好嗎？', '我一直記得你喔'];
  const greeted = {};
  function friendTick(now) {
    const me = Game.me;
    for (const id of Object.keys(st.friends)) {
      const g = Game.players.get(id);
      if (!g || now - (greeted[id] || 0) < 240000) continue;
      if (Math.hypot(g.x - me.x, g.y - me.y) < 120) {
        greeted[id] = now;
        Game.say(g, `${me.name}！${FRIEND_LINES[(st.friends[id] + Math.floor(now / 60000)) % FRIEND_LINES.length]}`);
      }
    }
  }

  // ---- 介面 ----
  const toast = (text, ms = 3500) => {
    const el = $('toast'); el.textContent = text; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms);
  };
  const nowEl = $('errandNow');
  let lastNow = '';
  function renderNow() {
    const me = Game.me;
    if (!run || !me) { nowEl.hidden = true; lastNow = ''; return; }
    const s = run.e.steps[run.i];
    let txt = `🧭 ${s.label}`;
    if (s.k === 'stay') txt += `（${Math.floor(run.sec)}/${s.sec} 秒）`;
    else if (run.items) txt += `（${run.items.filter((i) => i.got).length}/${run.items.length}）`;
    const d = Math.hypot(me.x - run.pt.x, me.y - run.pt.y) * 5.4; // 1 世界單位約 5.4 公尺
    if (d > 300 && !(s.k === 'stay' && d < 540)) txt += ` · ${d >= 1000 ? (d / 1000).toFixed(1) + ' 公里' : Math.round(d / 10) * 10 + ' 公尺'}`;
    if (txt !== lastNow) { nowEl.textContent = txt; lastNow = txt; }
    nowEl.hidden = overlayOpen();
  }
  nowEl.addEventListener('click', () => openPanel());

  const panel = $('errandPanel');
  function srcLinks(e) {
    return e.src.map((k) => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]}</a>`).join('、');
  }
  function item(e, daily) {
    const done = st.today.includes(e.id), active = run && run.e.id === e.id;
    const btn = done ? '<span class="ok">✓ 今天做過了</span>' : active ? '<button type="button" data-quit>放棄</button>' : `<button type="button" data-go="${e.id}">${daily ? '接下' : '幫忙'}</button>`;
    return `<li class="${done ? 'done' : ''}${active ? ' on' : ''}"><b>${npcName(e.npc)}：${e.title}</b>${btn}
      <span>${e.ask}</span><span class="pol">📌 ${e.policy}<br>出處：${srcLinks(e)}</span></li>`;
  }
  function renderPanel() {
    const ids = rollDay();
    $('erDaily').innerHTML = ids.map((id) => item(BY[id], true)).join('');
    $('erStat').textContent = `今天做了 ${st.today.length} 個委託，總共幫過 ${st.total} 次，${Object.keys(st.friends).length} 滴小水滴記得你。`;
    $('erAll').innerHTML = ERRANDS.filter((e) => !ids.includes(e.id)).map((e) => item(e, false)).join('');
    $('erAllN').textContent = `${st.ever.length}/${ERRANDS.length}`;
  }
  function openPanel() { renderPanel(); panel.hidden = false; if (Game.me) Game.me.tx = Game.me.ty = null; }
  $('errandBtn').addEventListener('click', openPanel);
  $('erClose').addEventListener('click', () => { panel.hidden = true; });
  panel.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.go) { accept(b.dataset.go); panel.hidden = true; }
    else if (b.hasAttribute('data-quit')) { quit(); renderPanel(); }
  });

  window.Errands = { ERRANDS, accept, quit, showOffer, get active() { return run && run.e.id; }, dailyIds, SRC,
    _dbg() { if (!run) return null; const s = run.e.steps[run.i]; return { k: s.k, pt: run.pt, sec: s.sec, items: run.items && run.items.filter((i) => !i.got) }; } };
})();
