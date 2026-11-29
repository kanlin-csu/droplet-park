// 小水滴樂園：互動（安慰動作、金句寶箱、散步的小水滴、@提及）
(function () {
  const A = World.A;
  const $ = (id) => document.getElementById(id);
  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 無痕模式時忽略 */ } },
  };

  // =====================================================================
  // 散步的小水滴（原創角色，說溫暖的話，不扮演任何真人）
  // 位置由「現在時間」算出來，所以每個人看到的都在同一個地方，不用花連線額度
  // =====================================================================
  // 路線都以地標、路口為基準（地圖是簡化的真實台北）
  const PL = World.PLACES, X = World.CROSS, C = World.CAMPFIRE;
  const RIVER = World.RIVERSIDE;
  const at = (p, pts) => pts.map(([dx, dy]) => [p.x + dx, p.y + dy]);
  const xy = (p) => [p.x, p.y];
  const pingpong = (pts) => pts.concat(pts.slice(1, -1).reverse());
  const NPCS = [
    {
      id: 'npc:nuan', name: '暖暖', look: { hue: 25, sat: 85, light: 60, accessory: 'scarf', accHue: 0, eyes: 'happy', blush: true },
      route: at(C, [[0, 230], [0, 85], [-130, 20], [0, -65], [130, 20], [0, 85]]),
      lines: ['今天辛苦了，先喝口熱茶吧 🍵', '難過的話，在這裡說出來沒關係', '我們都在喔', '營火很暖，過來坐坐吧 🔥'],
    },
    {
      id: 'npc:lang', name: '阿浪', look: { hue: 200, sat: 70, light: 55, accessory: 'headphones', accHue: 190, eyes: 'dot', blush: false },
      route: pingpong(RIVER),
      lines: ['浪退了，還會再來的 🌊', '一滴水很小，但我們是一整片海', '河邊的風很舒服，一起走走嗎？'],
    },
    {
      id: 'npc:qing', name: '小晴', look: { hue: 50, sat: 90, light: 62, accessory: 'star', accHue: 50, eyes: 'sparkle', blush: true },
      route: [xy(X.minquanW), xy(X.minquanE), xy(X.zhongxiaoE), xy(X.zhongxiaoW)],
      lines: ['明天也會有太陽的 ☀️', '記得好好吃飯、好好睡覺喔', '你今天也很努力了'],
    },
    {
      id: 'npc:pao', name: '泡泡', look: { hue: 330, sat: 70, light: 70, accessory: 'bow', accHue: 340, eyes: 'happy', blush: true },
      route: pingpong([xy(X.beitou), xy(X.shilin), xy(X.minquanW), xy(X.zhongxiaoW), xy(X.gongguan)]),
      lines: ['給你一個抱抱 🤗', '累了就坐下來休息一下', '能遇到你真好'],
    },
    {
      id: 'npc:shu', name: '小樹', look: { hue: 120, sat: 50, light: 55, accessory: 'leaf', accHue: 120, eyes: 'sleepy', blush: true },
      route: pingpong([xy(X.gongguan), ...World.ROADS[5].slice(1)]),
      lines: ['慢慢來，沒關係的 🌱', '想哭就哭一下，也沒關係', '一起慢慢走就好'],
    },
    // ---- 各地標的散步小水滴 ----
    {
      id: 'npc:abei', name: '阿北', look: { hue: 30, sat: 30, light: 58, accessory: 'beanie', accHue: 210, eyes: 'happy', blush: false },
      route: pingpong(at(PL.redhouse, [[-110, 55], [110, 55]])), speed: 25,
      lines: ['少年仔，吃飽沒？', '紅樓這裡我走了幾十年，什麼風雨都看過', '日子會過去的，慢慢來'],
    },
    {
      id: 'npc:photo', name: '阿拍', look: { hue: 270, sat: 55, light: 62, accessory: 'headphones', accHue: 280, eyes: 'sparkle', blush: true },
      route: pingpong(at(PL.tw101, [[-125, 60], [125, 60]])), speed: 30,
      lines: ['要不要跟 101 拍張照？📸', '今天的你，也值得被好好記住', '笑一個～不笑也沒關係'],
    },
    {
      id: 'npc:hiker', name: '山山', look: { hue: 95, sat: 55, light: 52, accessory: 'leaf', accHue: 90, eyes: 'dot', blush: true },
      route: pingpong(at(PL.elephant, [[-230, 55], [100, 55]])), speed: 30,
      lines: ['爬山很累，但山頂的風很值得 ⛰️', '一步一步來就好', '累了就停下來喝口水'],
    },
    {
      id: 'npc:fisher', name: '釣叔', look: { hue: 200, sat: 25, light: 55, accessory: 'beanie', accHue: 30, eyes: 'sleepy', blush: false },
      route: pingpong(at(PL.pier, [[-10, 0], [110, 0]])), speed: 15,
      lines: ['釣魚靠的是耐心，人生也是 🎣', '河水一直流，總會流到海裡', '坐下來陪我看看河吧'],
    },
    {
      id: 'npc:grand', name: '圓圓', look: { hue: 0, sat: 75, light: 62, accessory: 'bow', accHue: 45, eyes: 'happy', blush: true },
      route: pingpong(at(PL.grand, [[-150, 50], [100, 50]])), speed: 30,
      lines: ['圓山的夜景很漂亮喔 ✨', '今天也謝謝你來', '給自己一點溫柔吧'],
    },
    {
      id: 'npc:cat', name: '喵空', look: { hue: 35, sat: 70, light: 68, accessory: 'bow', accHue: 330, eyes: 'happy', blush: true },
      route: pingpong(at(PL.maokong, [[-200, 75], [200, 75]])), speed: 35,
      lines: ['喵～搭纜車上山喝杯茶吧 🍵', '喵，抱抱就不難過了', '呼嚕呼嚕……'],
    },
    {
      id: 'npc:run', name: '小跑', look: { hue: 180, sat: 70, light: 55, accessory: 'star', accHue: 55, eyes: 'sparkle', blush: false },
      route: [xy(X.zhongxiaoW), xy(X.zhongxiaoE), xy(X.minquanE), xy(X.minquanW)], speed: 110,
      lines: ['跑起來心情會好一點！🏃', '一起加油，不要停下來喔', '呼、呼，你也要記得運動'],
    },
    {
      id: 'npc:camp1', name: '柴柴', look: { hue: 20, sat: 65, light: 50, accessory: 'scarf', accHue: 140, eyes: 'dot', blush: true },
      route: pingpong(at(C, [[-130, 60], [-80, -90], [80, -90], [130, 60]])), speed: 20,
      lines: ['營火劈哩啪啦，好安心 🔥', '要不要一起烤地瓜？', '在這裡，不用假裝很好'],
    },
    {
      id: 'npc:camp2', name: '星星', look: { hue: 230, sat: 60, light: 66, accessory: 'star', accHue: 50, eyes: 'sparkle', blush: true },
      route: pingpong(at(C, [[130, -50], [0, 85], [-130, -50]])), speed: 18,
      lines: ['晚上抬頭看，星星一直都在 ⭐', '你不是一個人喔', '我們明天也在這裡'],
    },
    {
      id: 'npc:bike', name: '鈴鈴', look: { hue: 150, sat: 65, light: 58, accessory: 'flower', accHue: 0, eyes: 'happy', blush: true },
      route: pingpong(RIVER.map(([x, y]) => [x + 25, y]).reverse()), speed: 80,
      lines: ['叮鈴鈴～河濱騎車最舒服 🚲', '風會把難過吹走一點點', '晚點見！'],
    },
  ];
  const NPC_SPEED = 45; // 世界單位 / 秒
  for (const [k, n] of NPCS.entries()) {
    n.segs = [];
    n.len = 0;
    for (let i = 0; i < n.route.length; i++) {
      const a = n.route[i], b = n.route[(i + 1) % n.route.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      n.segs.push({ a, b, l, s: n.len });
      n.len += l;
    }
    n.offset = k * 997;
  }
  function npcPos(n, T) {
    const sp = n.speed || NPC_SPEED;
    let s = ((T * sp + n.offset * sp) % n.len + n.len) % n.len;
    for (const g of n.segs) {
      if (s <= g.s + g.l) {
        const k = g.l ? (s - g.s) / g.l : 0;
        return { x: g.a[0] + (g.b[0] - g.a[0]) * k, y: g.a[1] + (g.b[1] - g.a[1]) * k, dx: g.b[0] - g.a[0] };
      }
    }
    return { x: n.route[0][0], y: n.route[0][1], dx: 0 };
  }
  const SAY_EVERY = 24; // 秒
  function updateNpcs() {
    const T = Date.now() / 1000;
    for (const [k, n] of NPCS.entries()) {
      let p = Game.players.get(n.id);
      if (!p) {
        p = Game.makePlayer(n.id, n.name, 0, 0);
        p.look = n.look; p.npc = true; p.lines = n.lines;
        Game.players.set(n.id, p);
      }
      const pos = npcPos(n, T);
      p.x = pos.x; p.y = pos.y; p.moving = true;
      if (Math.abs(pos.dx) > 1) p.facing = pos.dx > 0 ? 1 : -1;
      const slot = Math.floor((T + k * 5) / SAY_EVERY);
      if (slot !== n.lastSlot) {
        n.lastSlot = slot;
        if (n.lastSlot !== undefined && performance.now() > 3000) Game.say(p, n.lines[slot % n.lines.length]);
      }
    }
  }
  Game.beforeFrame.push(updateNpcs);

  // =====================================================================
  // 安慰動作
  // =====================================================================
  const EMOTES = {
    hug: { label: '🤗 抱抱', say: '抱抱 🤗', log: (a, b) => b ? `${a} 給 ${b} 一個抱抱 🤗` : `${a} 給大家一個抱抱 🤗`, reply: '謝謝你的抱抱 💕' },
    pat: { label: '✋ 拍拍', say: '拍拍', log: (a, b) => b ? `${a} 拍拍 ${b} 的頭 ✋` : `${a} 拍拍大家 ✋`, reply: '嘿嘿，好溫暖' },
    heart: { label: '💗 比心', say: '比心 💗', log: (a, b) => b ? `${a} 對 ${b} 比心 💗` : `${a} 對大家比心 💗`, reply: '也給你比心 💗' },
    cheer: { label: '✨ 加油', say: '加油！', log: (a, b) => b ? `${a} 幫 ${b} 加油 ✨` : `${a} 幫大家加油 ✨`, reply: '一起加油！' },
  };
  const effects = [];
  const bar = $('emoteBar');
  for (const [kind, e] of Object.entries(EMOTES)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = e.label;
    btn.addEventListener('click', () => doEmote(kind));
    bar.append(btn);
  }

  // 找最近的對象（其他玩家、散步的小水滴、伯洋小水滴）
  function nearest(me) {
    let best = null, bd = 190;
    for (const p of Game.players.values()) {
      if (p === me || p.local) continue; // 只有自己看得到的角色不算
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  let lastEmote = 0;
  function doEmote(kind) {
    const me = Game.me;
    if (!me || performance.now() - lastEmote < 1500) return;
    lastEmote = performance.now();
    const t = nearest(me);
    const tid = t ? (t.remote ? t.id : t.id) : null;
    if (!Net.emote(kind, tid, t ? t.name : null)) {
      onEmote({ id: 'me', name: me.name, kind, target: tid, targetName: t ? t.name : null }, true);
    }
  }

  function onEmote(m, mine) {
    const e = EMOTES[m.kind];
    if (!e) return;
    const actor = mine ? Game.me : Game.players.get(m.id);
    // 被做動作的是自己時，伺服器給的是 serverId，本機玩家則存在 'me'
    const target = !m.target ? null : (Game.me && m.target === Game.me.serverId ? Game.me : Game.players.get(m.target));
    if (!actor) return;
    if (mine && window.Sfx) Sfx.play('chime');
    if (mine && target && target !== Game.me) window.dispatchEvent(new CustomEvent('droplet:comfort', { detail: { id: target.id } }));
    Game.say(actor, e.say);
    const now = performance.now();
    effects.push({ kind: m.kind, actor, target, start: now });
    if (m.kind === 'hug') {
      actor.squishUntil = now + 1400;
      if (target) target.squishUntil = now + 1400;
      if (mine && target) {
        const side = actor.x < target.x ? -1 : 1;
        actor.tx = target.x + side * 36; actor.ty = target.y;
      }
    }
    // 被抱的是散步小水滴或伯洋小水滴：回一句話（每個人畫面上都一樣）
    if (target && (target.npc || target.visitor)) {
      setTimeout(() => Game.say(target, target.visitor ? '💧' : e.reply), 900);
    }
    const div = document.createElement('div');
    div.className = 'emote' + (target === Game.me ? ' to-me' : '');
    div.textContent = e.log(actor === Game.me ? '你' : m.name, target === Game.me ? '你' : (m.targetName || (target && target.name)));
    Net.push(div);
  }

  function drawEffects(ctx, t, now) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const f = effects[i];
      const k = (now - f.start) / 1800;
      if (k >= 1) { effects.splice(i, 1); continue; }
      const a = f.actor, b = f.target || f.actor;
      const ax = A(a.x), ay = A(a.y) - 26, bx = A(b.x), by = A(b.y) - 26;
      const heart = Avatar.icon('heart'), hand = Avatar.icon('hand'), star = Avatar.icon('star'), spark = Avatar.icon('spark');
      switch (f.kind) {
        case 'hug': {
          const mx = Math.round((ax + bx) / 2), my = Math.round(Math.min(ay, by) - 4 - k * 10);
          const sc = k < 0.15 ? 1 : 2;
          ctx.drawImage(heart, mx - 3.5 * sc, my - 3 * sc, 7 * sc, 6 * sc);
          for (let j = 0; j < 4; j++) {
            const kk = (k * 1.5 + j / 4) % 1;
            ctx.globalAlpha = 1 - kk;
            ctx.drawImage(heart, Math.round(mx - 14 + j * 9 + Math.sin(j + t * 3) * 2), Math.round(my + 6 - kk * 18), 7, 6);
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'pat': {
          const bob = Math.floor(now / 120) % 2 ? 0 : 2;
          ctx.drawImage(hand, bx - 3, by - 8 + bob);
          break;
        }
        case 'heart': {
          for (let j = 0; j < 3; j++) {
            const kk = Math.min(1, Math.max(0, k * 1.4 - j * 0.15));
            const x = Math.round(ax + (bx - ax) * kk), y = Math.round(ay + (by - ay) * kk - Math.sin(kk * Math.PI) * 14 - (f.target ? 0 : kk * 16));
            ctx.globalAlpha = kk < 1 ? 1 : 0.6;
            ctx.drawImage(heart, x - 3, y - 3);
          }
          ctx.globalAlpha = 1;
          break;
        }
        case 'cheer': {
          for (let j = 0; j < 8; j++) {
            const ang = (j / 8) * Math.PI * 2 + k;
            const r = 6 + k * 18;
            ctx.globalAlpha = 1 - k * 0.7;
            ctx.drawImage(j % 2 ? star : spark, Math.round(bx + Math.cos(ang) * r) - 2, Math.round(by + 6 + Math.sin(ang) * r * 0.7) - 2);
          }
          ctx.globalAlpha = 1;
          break;
        }
      }
    }
  }
  Game.overlays.push(drawEffects);

  // =====================================================================
  // 金句寶箱：每個寶箱藏一句沈伯洋公開說過的話（附出處）
  // 收集進度只存在你自己的瀏覽器
  // =====================================================================
  const total = QUOTES.items.length;
  World.placeChests(total);
  let found = new Set();
  try { found = new Set(JSON.parse(storage.get('droplet:found') || '[]').filter((i) => i < total)); } catch { /* 忽略 */ }
  const counter = $('chestCount');
  const updateCounter = () => { counter.textContent = `📜 金句 ${found.size} / ${total}`; };
  updateCounter();

  Game.extraDrawables.push((t, visible) => World.chests
    .filter((c) => visible(c.x, c.y, 60))
    .map((c) => ({ y: c.y, draw: (ctx) => drawChestWithSparkle(c, t) })));
  function drawChestWithSparkle(c, t) {
    const ctx = Game.bctx;
    const open = found.has(c.i);
    World.drawChest(ctx, c, open);
    if (!open && Math.floor(t * 3 + c.i) % 4 === 0) {
      ctx.drawImage(Avatar.icon('spark'), A(c.x) + 5, A(c.y) - 16);
    }
  }

  const modal = $('quoteModal');
  let modalOpen = false;
  let near = null;
  function checkChests() {
    const me = Game.me;
    if (!me || modalOpen) return;
    let hit = null;
    for (const c of World.chests) if (Math.hypot(c.x - me.x, c.y - me.y) < 48) hit = c;
    if (hit && hit !== near && !found.has(hit.i)) openChest(hit);
    near = hit;
  }
  Game.beforeFrame.push(checkChests);

  function openChest(c) {
    if (window.Sfx) Sfx.play('chest');
    found.add(c.i);
    storage.set('droplet:found', JSON.stringify([...found]));
    updateCounter();
    const q = QUOTES.items[c.i];
    $('qmText').textContent = `「${q.text}」`;
    const src = $('qmSource');
    src.textContent = `出處：${q.source}`;
    src.href = q.url;
    const done = found.size === total;
    $('qmProgress').textContent = done
      ? `🎉 你收集了全部 ${total} 句！謝謝你一路走到這裡。`
      : `已收集 ${found.size} / ${total} 句，地圖上還有寶箱在發光喔`;
    modal.hidden = false;
    modalOpen = true;
    if (Game.me) Game.me.tx = Game.me.ty = null;
    if (done) Net.system(`${Game.me.name} 收集完所有金句了 🎉`);
  }
  $('qmClose').addEventListener('click', () => { modal.hidden = true; modalOpen = false; });

  // =====================================================================
  // @提及
  // =====================================================================
  const input = $('chatInput');
  const sug = $('mentionList');
  function names() {
    const out = [];
    // 真人玩家排前面，散步小水滴排後面（建議清單最多只顯示 6 個）
    const ps = [...Game.players.values()].filter((p) => p !== Game.me && !p.visitor);
    ps.sort((a, b) => (a.npc ? 1 : 0) - (b.npc ? 1 : 0));
    for (const p of ps) out.push(p.name);
    return [...new Set(out)];
  }
  function refreshSuggest() {
    const m = input.value.match(/@([^\s@]*)$/);
    sug.innerHTML = '';
    if (!m) { sug.hidden = true; return; }
    const list = names().filter((n) => n.includes(m[1])).slice(0, 6);
    if (!list.length) { sug.hidden = true; return; }
    for (const n of list) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = '@' + n;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        input.value = input.value.replace(/@([^\s@]*)$/, '@' + n + ' ');
        sug.hidden = true; input.focus();
      });
      sug.append(b);
    }
    sug.hidden = false;
  }
  input.addEventListener('input', refreshSuggest);
  input.addEventListener('blur', () => setTimeout(() => { sug.hidden = true; }, 150));
  // 點聊天紀錄裡的名字：可以 @ 他，或靜音他
  // 靜音是依「這次連線的玩家 ID」，同名的人不會被一起靜音；重新整理後會重置
  const muted = new Set();
  const isMuted = (id) => !!id && muted.has(id);
  const menu = $('nmMute').parentElement;
  let menuName = null, menuId = null;
  $('chatLog').addEventListener('click', (e) => {
    const b = e.target.closest('.who');
    if (!b || !Game.me) return;
    if (b.dataset.id ? b.dataset.id === Game.me.serverId : b.dataset.name === Game.me.name) return;
    menuName = b.dataset.name;
    menuId = b.dataset.id || null;
    $('nmTitle').textContent = menuName;
    $('nmMute').hidden = !menuId; // 沒有 ID 的舊紀錄只能 @
    $('nmReport').hidden = !menuId || !Game.players.has(menuId) || Game.players.get(menuId).npc;
    $('nmMute').textContent = isMuted(menuId) ? '🔈 取消靜音' : '🔇 靜音（看不到他說的話）';
    const r = b.getBoundingClientRect();
    menu.style.left = Math.min(r.left, innerWidth - 220) + 'px';
    menu.style.top = Math.max(8, r.top - 140) + 'px';
    menu.hidden = false;
    e.stopPropagation();
  });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.hidden = true; });
  $('nmMention').addEventListener('click', () => {
    input.value = (input.value ? input.value.trimEnd() + ' ' : '') + '@' + menuName + ' ';
    menu.hidden = true; input.focus();
  });
  $('nmMute').addEventListener('click', () => {
    if (!menuId) return;
    if (isMuted(menuId)) muted.delete(menuId); else muted.add(menuId);
    for (const el of document.querySelectorAll('#chatLog .who')) {
      if (el.dataset.id === menuId) el.parentElement.classList.toggle('muted', isMuted(menuId));
    }
    const p = Game.players.get(menuId);
    if (p) p.bubble = null;
    Net.system(isMuted(menuId) ? `已靜音 ${menuName}，只有你看不到他說的話` : `已取消靜音 ${menuName}`);
    menu.hidden = true;
  });

  $('nmReport').addEventListener('click', () => {
    if (menuId && Net.report(menuId)) {
      if (!isMuted(menuId)) $('nmMute').click(); // 檢舉的同時，自己先靜音他
    }
    menu.hidden = true;
  });

  const toast = $('toast');
  let toastTimer = 0;
  function mentioned(by) {
    toast.textContent = `💬 ${by} 提到了你`;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
    if (document.hidden) {
      const old = document.title;
      document.title = `💬 ${by} 提到了你`;
      const back = () => { document.title = old; document.removeEventListener('visibilitychange', back); };
      document.addEventListener('visibilitychange', back);
    }
  }

  window.Interact = { onEmote, mentioned, isMuted, NPCS };
})();
