// 小水滴樂園：營火邊的 AI 陪伴者「燈燈」
// 燈燈是原創的 AI 角色，不扮演任何真人。對話只在你和伺服器之間，伺服器不保存。
(function () {
  const $ = (id) => document.getElementById(id);
  const C = World.CAMPFIRE;
  const ID = 'npc:guardian';
  const NAME = '燈燈・AI陪伴';
  const POS = { x: C.x + 60, y: C.y + 20 };
  const LOOK = { hue: 32, sat: 90, light: 62, accessory: 'star', accHue: 45, eyes: 'happy', blush: true };
  const LINES = ['想聊聊的話，走過來找我 🔥', '今天過得怎麼樣？', '營火邊很暖，坐一下吧'];
  const NEAR = 150;
  const CRISIS = ['想死', '不想活', '自殺', '輕生', '結束生命', '活不下去', '傷害自己', '割腕', '跳樓', '了結自己', '去死', '消失就好'];
  const HOTLINE = '如果你很難受，現在就可以打 1925 安心專線（24 小時、免費），或 1995 生命線；有立即危險請打 119。你不是一個人 🫂';
  const CRISIS_REPLY = '聽到你這麼說，燈燈很擔心你。你願意的話，現在就打個電話，跟專人聊聊好嗎？';
  const OFFLINE = [
    '燈燈在這裡聽你說。難過是因為你很在乎，這份在乎很珍貴 🔥',
    '謝謝你願意說出來。今天先對自己好一點，好嗎？',
    '先在營火邊坐一下吧，不用急著好起來 🌙',
  ];

  const btn = $('talkBtn'), panel = $('aiPanel'), log = $('aiLog'), form = $('aiForm'), input = $('aiInput');
  // 跟每個角色的對話分開記，只存在這個分頁的記憶體裡，關掉就沒了
  const chats = new Map(); // id → { history: [], log: [[cls, text], …] }
  let who = ID, history = [], saved = [];
  let waiting = null, lastSay = 0, rid = 0; // rid：每句話的編號，逾時後才到的舊回覆會被略過
  const NPC_OFFLINE = ['謝謝你跟我說這些，我在這裡聽 💧', '今天辛苦了，慢慢來就好', '先深呼吸一下，我們一起待一會兒'];
  const NPC_CRISIS = '聽到你這麼說，我很擔心你。你願意的話，現在就打個電話，跟專人聊聊好嗎？';

  function place() {
    let g = Game.players.get(ID);
    if (!g) {
      g = Game.makePlayer(ID, NAME, POS.x, POS.y);
      g.look = LOOK; g.npc = true; g.ai = true; g.facing = -1;
      Game.players.set(ID, g);
    }
    g.x = POS.x; g.y = POS.y; g.moving = false;
    const now = performance.now();
    if (now - lastSay > 30000 && now > 5000) {
      lastSay = now;
      Game.say(g, LINES[Math.floor(now / 30000) % LINES.length]);
    }
    const me = Game.me;
    btn.hidden = !me || !!document.querySelector('.overlay:not([hidden])') || Math.hypot(me.x - POS.x, me.y - POS.y) > NEAR;
  }
  Game.beforeFrame.push(place);

  function bubble(cls, text, keep = true) {
    if (keep && cls !== 'a wait') saved.push([cls, text]);
    const div = document.createElement('div');
    div.className = cls;
    div.textContent = text;
    log.append(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  // 打開跟某個角色的對話（預設是燈燈）
  function open(id = ID) {
    const npc = id === ID ? null : Game.players.get(id);
    if (id !== ID && !npc) return;
    if (waiting) { clearTimeout(waiting.timer); waiting.remove(); waiting = null; rid++; }
    who = id;
    if (!chats.has(id)) chats.set(id, { history: [], log: [] });
    ({ history, log: saved } = chats.get(id));
    const name = id === ID ? NAME : npc.name;
    $('aiTitle').textContent = id === ID ? '🔥 燈燈・AI 陪伴' : `💬 ${name}・AI`;
    $('aiNote').textContent = `${id === ID ? '燈燈' : name}是 AI 扮演的原創角色，不是真人，也不是沈伯洋。只有你看得到這段對話，伺服器不會保存。不要留下電話、地址等個人資料。`;
    log.innerHTML = '';
    for (const [cls, text] of saved) bubble(cls, text, false);
    if (!saved.length) {
      const hello = id === ID ? '嗨，我是燈燈，營火邊的 AI 陪伴者。想說什麼都可以，我在這裡聽 🔥' : `嗨，我是${name}！${(npc.lines && npc.lines[0]) || ''}`;
      bubble('a', hello);
    }
    panel.hidden = false;
    if (Game.me) Game.me.tx = Game.me.ty = null;
    setTimeout(() => input.focus(), 50);
  }
  btn.addEventListener('click', () => open(ID));
  // 點地圖上的 NPC（散步小水滴、燈燈、遷遷）就跟它聊天；伯洋小水滴只說公開原句，不能聊
  Game.tapHandlers.push((wx, wy) => {
    let best = null, bd = Infinity;
    for (const p of Game.players.values()) {
      if (!p.npc || p.visitor || p.local) continue; // 只有自己看得到的夥伴、委託角色不能聊
      const dx = Math.abs(wx - p.x), dy = wy - p.y;
      if (dx > 36 || dy > 14 || dy < -78) continue; // 小水滴的身體範圍
      const d = dx + Math.abs(dy + 30);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) return false;
    open(best.id);
    return true;
  });
  $('aiClose').addEventListener('click', () => { panel.hidden = true; });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || waiting) return;
    input.value = '';
    bubble('u', text);
    if (who === ID) window.dispatchEvent(new CustomEvent('droplet:talk')); // 任務冊：跟燈燈說說話
    rid++;
    const sent = Net.ask(text, history.slice(-10), rid, who === ID ? null : who);
    history.push({ r: 'u', c: text });
    if (sent) {
      waiting = bubble('a wait', '燈燈想一下…');
      // 太久沒回就先放一句，避免一直等
      const hit = CRISIS.some((w) => text.includes(w));
      const calm = who === ID ? OFFLINE[0] : NPC_OFFLINE[0], worry = who === ID ? CRISIS_REPLY : NPC_CRISIS;
      waiting.timer = setTimeout(() => { onAnswer({ text: hit ? worry : calm, ai: false, local: true, hotline: hit ? HOTLINE : null }); rid++; }, 20000);
    } else {
      // 單人模式：沒有 AI，給一句溫暖的話
      const hit = CRISIS.some((w) => text.includes(w));
      const pool = who === ID ? OFFLINE : NPC_OFFLINE;
      onAnswer({ text: hit ? (who === ID ? CRISIS_REPLY : NPC_CRISIS) : pool[history.length % pool.length], ai: false, local: true, hotline: hit ? HOTLINE : null });
    }
  });

  function onAnswer(m) {
    // 伺服器的回覆要對得上目前等待的那一句，不然就是逾時後才到的舊回覆
    if (m && !m.local && (!waiting || m.rid !== rid)) return;
    if (waiting) { clearTimeout(waiting.timer); waiting.remove(); waiting = null; }
    if (!m || typeof m.text !== 'string') return;
    bubble('a', m.text);
    if (!m.slow) history.push({ r: 'a', c: m.text });
    if (m.hotline) bubble('h', m.hotline);
  }

  window.Guardian = { onAnswer, open, ID };
})();
