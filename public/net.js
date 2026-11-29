// 小水滴樂園：多人連線（WebSocket）
(function () {
  const logEl = document.getElementById('chatLog');
  const onlineEl = document.getElementById('online');

  const Net = {
    online: false,
    ws: null,
    me: null,
    lastSent: { x: 0, y: 0, moving: false, at: 0 },
    retry: 0,

    connect(me) {
      this.me = me;
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      let ws;
      try { ws = new WebSocket(`${proto}://${location.host}/ws`); } catch { return this.offline(); }
      this.ws = ws;
      ws.onopen = () => {
        this.retry = 0;
        ws.send(JSON.stringify({ t: 'join', name: me.name, x: me.x, y: me.y, title: !!(window.Quests && Quests.done()), pic: me.look.pic || null, mood: Number.isInteger(me.mood) ? me.mood : -1, style: me.style || null }));
      };
      ws.onmessage = (e) => { try { this.handle(JSON.parse(e.data)); } catch { /* 忽略壞訊息 */ } };
      ws.onclose = () => {
        const was = this.online;
        this.online = false;
        for (const id of [...Game.players.keys()]) if (id !== 'me') Game.players.delete(id);
        updateCount();
        if (this.retry === 0 && !was) return this.offline();
        // 斷線自動重連
        const wait = Math.min(15000, 1000 * 2 ** this.retry++);
        system(`連線中斷，${Math.round(wait / 1000)} 秒後重新連線…`);
        setTimeout(() => this.connect(me), wait);
      };
    },

    offline() {
      system('目前是單人模式（沒有連上伺服器）。');
      updateCount();
    },

    handle(m) {
      const P = Game.players;
      switch (m.t) {
        case 'welcome':
          this.online = true;
          this.me.serverId = m.id;
          if (m.name && m.name !== this.me.name) { // 伺服器改了名字（保留字）
            this.me.name = m.name;
            this.me.look = { ...Avatar.styled(Avatar.makeLook(m.name), this.me.style), pic: this.me.look.pic };
            document.getElementById('me').textContent = `💧 ${m.name}`;
          }
          for (const p of m.players) addRemote(p);
          logEl.innerHTML = '';
          for (const h of m.history) if (!(window.Interact && Interact.isMuted(h.id))) line(h.name, h.text, false, true, h.id);
          if (window.Wishes) Wishes.welcome(m);
          system('已連上樂園，大家都在這裡 💧');
          updateCount();
          break;
        case 'join':
          addRemote(m.player);
          system(`${m.player.name} 來了`);
          updateCount();
          break;
        case 'leave': {
          const p = P.get(m.id);
          if (p) { P.delete(m.id); updateCount(); }
          break;
        }
        case 'move': {
          const p = P.get(m.id);
          if (p) { p.rx = m.x; p.ry = m.y; p.facing = m.facing; p.remoteMoving = m.moving; }
          break;
        }
        case 'chat': {
          if (window.Interact && Interact.isMuted(m.id)) break;
          const p = m.id === this.me.serverId ? this.me : P.get(m.id);
          if (p) Game.say(p, m.text);
          line(m.name, m.text, m.id === this.me.serverId, false, m.id);
          break;
        }
        case 'emote':
          if (window.Interact && Interact.isMuted(m.id)) break;
          if (window.Interact) Interact.onEmote(m, m.id === this.me.serverId);
          break;
        case 'visit':
          visit(m.quotes);
          break;
        case 'answer':
          if (window.Guardian) Guardian.onAnswer(m);
          break;
        case 'title': {
          const p = m.id === this.me.serverId ? this.me : P.get(m.id);
          if (p) p.title = true;
          if (m.id !== this.me.serverId) system(`🌊 ${m.name} 完成了任務冊，成為「洋流守護者」！`);
          break;
        }
        case 'lantern': case 'flow': case 'flowMile': case 'bottle': case 'bottleSent':
          if (window.Wishes) Wishes.handle(m);
          break;
        case 'mood': {
          const p = m.id === this.me.serverId ? this.me : P.get(m.id);
          if (!p) break;
          p.mood = m.m;
          const me = this.me;
          if (p !== me && m.m >= 3 && Math.hypot(p.x - me.x, p.y - me.y) < 500 && !(window.Interact && Interact.isMuted(m.id))) {
            system(`${Game.MOODS[m.m]} ${m.name} 的心情在下雨，走過去給他一個抱抱吧`);
          }
          break;
        }
        case 'muted': { // 被很多人檢舉，暫時禁言：自訂圖片也先拿掉
          const p = P.get(m.id);
          if (p && p.look.pic) { p.look = { ...p.look }; delete p.look.pic; }
          break;
        }
        case 'notice':
          system(m.text);
          break;
        case 'notes':
          if (window.Company) Company.notes(m);
          break;
      }
    },

    emote(kind, target, targetName) {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'emote', kind, target, targetName }));
      return true;
    },

    ask(text, history, rid, npc) {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'ask', text, history, rid, npc: npc || undefined }));
      return true;
    },

    lantern(text) {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'lantern', text }));
      return true;
    },
    bottle(text) {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'bottle', text }));
      return true;
    },
    send(obj) { // 小委託、地標留言用
      if (!this.online) return false;
      this.ws.send(JSON.stringify(obj));
      return true;
    },
    pick() {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'pick' }));
      return true;
    },

    mood(v) {
      if (this.online) this.ws.send(JSON.stringify({ t: 'mood', m: v }));
    },
    report(id) {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'report', id }));
      return true;
    },

    title() {
      if (this.online) this.ws.send(JSON.stringify({ t: 'title' }));
    },

    chat(text) {
      if (!this.online) return false;
      this.ws.send(JSON.stringify({ t: 'chat', text }));
      return true;
    },

    // 每 200ms 最多送一次位置（省 Cloudflare 免費額度，畫面靠內插保持順暢）
    tick(now) {
      if (!this.online) return;
      const me = this.me, s = this.lastSent;
      const changed = Math.abs(me.x - s.x) > 3 || Math.abs(me.y - s.y) > 3 || me.moving !== s.moving;
      if (!changed || now - s.at < 200) return;
      this.ws.send(JSON.stringify({ t: 'move', x: Math.round(me.x), y: Math.round(me.y), facing: me.facing, moving: me.moving }));
      Object.assign(s, { x: me.x, y: me.y, moving: me.moving, at: now });
    },
  };

  // ===== 伯洋小水滴（粉絲致敬，只說他公開說過的話） =====
  const VISITOR_ID = 'boyang';
  const VISITOR_LOOK = { hue: 200, sat: 75, light: 58, accessory: 'glasses', accHue: 0, eyes: 'dot', blush: true, size: 1.12 };
  function visit(quoteIdx) {
    if (Game.players.has(VISITOR_ID) || !window.QUOTES) return;
    const C = World.CAMPFIRE;
    const v = Game.makePlayer(VISITOR_ID, '伯洋小水滴（粉絲致敬）', C.x - 260, C.y + 40);
    v.look = VISITOR_LOOK;
    v.visitor = true;
    Game.players.set(VISITOR_ID, v);
    system('伯洋小水滴來營火邊坐坐了 🔥');
    const spots = [[C.x - 120, C.y + 60], [C.x + 110, C.y - 70], [C.x - 60, C.y - 90], [C.x + 140, C.y + 40]];
    const lines = quoteIdx.map((i) => QUOTES.items[i]).filter(Boolean);
    lines.forEach((q, k) => {
      setTimeout(() => {
        if (!Game.players.has(VISITOR_ID)) return;
        [v.tx, v.ty] = spots[k % spots.length];
        setTimeout(() => {
          Game.say(v, q.text);
          quoteLine(q);
        }, 2500);
      }, 1500 + k * 11000);
    });
    const end = 1500 + lines.length * 11000 + 4000;
    setTimeout(() => { v.tx = C.x + 420; v.ty = C.y + 120; }, end);
    setTimeout(() => { Game.players.delete(VISITOR_ID); }, end + 4000);
  }
  function quoteLine(q) {
    const text = q.text;
    const div = document.createElement('div');
    div.className = 'quote';
    const b = document.createElement('b');
    b.textContent = '伯洋小水滴';
    const a = document.createElement('a');
    a.href = q.url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = `（出處：${q.source}）`;
    div.append(b, document.createTextNode('：「' + text + '」'), a);
    push(div);
  }

  function addRemote(p) {
    const r = Game.makePlayer(p.id, p.name, p.x, p.y);
    r.rx = p.x; r.ry = p.y; r.facing = p.facing; r.remote = true; r.title = !!p.title;
    r.style = p.style || null; r.mood = Number.isInteger(p.mood) ? p.mood : -1;
    r.look = Avatar.styled(r.look, r.style);
    if (Avatar.validPic(p.pic)) r.look = { ...r.look, pic: p.pic };
    Game.players.set(p.id, r);
  }

  function updateCount() {
    let n = 0;
    for (const p of Game.players.values()) if (!p.visitor && !p.npc) n++;
    if (!Net.online) n = 1;
    onlineEl.textContent = Net.online ? `🌊 ${n} 滴小水滴在線` : '🌊 單人模式';
  }

  function line(name, text, mine, quiet, id) {
    const div = document.createElement('div');
    div.className = mine ? 'mine' : '';
    const b = document.createElement('b');
    b.textContent = name;
    b.className = 'who';
    b.dataset.name = name;
    if (id) b.dataset.id = id;
    div.append(b, document.createTextNode('：'));
    // @提及：用「目前認得的名字」來比對，名字裡有空白或標點也沒問題
    const meName = Net.me && Net.me.name;
    const known = new Set([meName]);
    for (const p of Game.players.values()) known.add(p.name);
    const names = [...known].filter(Boolean).sort((x, y) => y.length - x.length);
    let rest = text;
    while (rest) {
      const at = rest.indexOf('@');
      if (at < 0) { div.append(document.createTextNode(rest)); break; }
      div.append(document.createTextNode(rest.slice(0, at)));
      const who = names.find((n) => rest.startsWith('@' + n, at));
      if (!who) { div.append(document.createTextNode('@')); rest = rest.slice(at + 1); continue; }
      const span = document.createElement('span');
      span.className = 'mention';
      span.textContent = '@' + who;
      div.append(span);
      if (who === meName && !mine && !quiet) {
        div.classList.add('to-me');
        if (window.Interact) Interact.mentioned(name);
      }
      rest = rest.slice(at + 1 + who.length);
    }
    push(div);
  }
  function system(text) {
    const div = document.createElement('div');
    div.className = 'sys';
    div.textContent = text;
    push(div);
  }
  function push(div) {
    logEl.append(div);
    while (logEl.children.length > 60) logEl.firstChild.remove();
    logEl.scrollTop = logEl.scrollHeight;
    if (chatOff) { unread++; drawChatBtn(); }
  }

  // 聊天室可以收起來：收起時按鈕上顯示有幾則新訊息
  const chatBtn = document.getElementById('chatToggle');
  let chatOff = false, unread = 0;
  try { chatOff = localStorage.getItem('droplet:chatOff') === '1'; } catch { /* 無痕模式 */ }
  function drawChatBtn() {
    document.body.classList.toggle('chat-off', chatOff);
    chatBtn.textContent = chatOff ? (unread ? `💬 ${unread > 99 ? '99+' : unread}` : '💬') : '💬 收起';
    chatBtn.title = chatOff ? '打開聊天室' : '收起聊天室';
    chatBtn.classList.toggle('unread', chatOff && unread > 0);
  }
  chatBtn.addEventListener('click', () => {
    chatOff = !chatOff; unread = 0;
    try { localStorage.setItem('droplet:chatOff', chatOff ? '1' : '0'); } catch { /* 無痕模式 */ }
    drawChatBtn();
    if (!chatOff) logEl.scrollTop = logEl.scrollHeight;
  });
  drawChatBtn();
  // 上方按鈕排在手機上會折成好幾行：聊天紀錄放在按鈕下面，才不會蓋住按鈕
  const topbar = document.getElementById('topbar');
  const fitTop = () => document.documentElement.style.setProperty('--topH', `${Math.ceil(topbar.getBoundingClientRect().bottom)}px`);
  if (window.ResizeObserver) new ResizeObserver(fitTop).observe(topbar);
  window.addEventListener('resize', fitTop);

  Net.system = system;
  Net.push = push;
  window.Net = Net;
})();
