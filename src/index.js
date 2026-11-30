// 小水滴樂園後端：Cloudflare Worker + Durable Object（一個共用的樂園房間）
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 300;
const NAME_MAX = 12;
const CHAT_MAX = 80;
const HISTORY = 40;
const WORLD = { W: 4125, H: 4358 }; // 要跟 public/world.js 的地圖大小一致
// 伯洋小水滴多久出現一次（毫秒）
const VISIT_MIN = 3 * 60 * 1000, VISIT_MAX = 8 * 60 * 1000;
const QUOTE_COUNT = 19; // 對應 public/quotes.js 的語錄數量

// 很簡單的髒話過濾，之後可以再補
const EMOTES = ['hug', 'pat', 'heart', 'cheer'];
const BAD_WORDS = ['幹你娘', '操你媽', '去死', '三小', '智障', '腦殘', '白痴', '垃圾'];
const clean = (s) => BAD_WORDS.reduce((t, w) => t.split(w).join('＊'.repeat([...w].length)), s);
const PIC_RE = /^[df][0-9a-f.]{480}$/;
const cut = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, n).join('');
// 保留名字：避免有人冒充沈伯洋本人、伯洋小水滴或樂園裡的散步小水滴
const RESERVED = ['沈伯洋', '伯洋', 'puma', '粉絲致敬', '官方', '管理員', '暖暖', '阿浪', '小晴', '泡泡', '小樹', '阿北', '阿拍', '山山', '釣叔', '圓圓', '喵空', '小跑', '柴柴', '星星', '鈴鈴', '燈燈', '遷遷', '高嘉瑜', '嘉瑜'];
const isReserved = (name) => RESERVED.some((w) => name.toLowerCase().includes(w));
const MAX_PER_IP = 5;
// ===== 營火邊的 AI 陪伴者「燈燈」 =====
const ASK_MAX = 120;
const AI_MODEL = '@cf/google/gemma-3-12b-it';
const AI_DAILY_CAP = 300; // 免費額度每天 10,000 neurons，一次對話大約 20～30
// 提到這些字，不管 AI 有沒有回應，伺服器一定附上求助專線
const CRISIS = ['想死', '不想活', '自殺', '輕生', '結束生命', '活不下去', '傷害自己', '割腕', '跳樓', '了結自己', '去死', '消失就好'];
const HOTLINE = '如果你很難受，現在就可以打 1925 安心專線（24 小時、免費），或 1995 生命線；有立即危險請打 119。你不是一個人 🫂';
// 大家共用的規則；每個角色只換開頭的自我介紹
const RULES = `規則：
- 一律用台灣繁體中文，口語、溫暖、簡短，每次不超過 80 個字。
- 先聽、先接住對方的感受，再輕輕回應。不說教、不給診斷或醫療建議。
- 你是 AI 扮演的原創角色，不是真人。絕對不假裝是沈伯洋或任何真實人物，也不替任何人發言或轉述他們沒說過的話。
- 不評論、不攻擊任何政黨或政治人物，不討論作票或陰謀論；可以肯定對方的參與和付出。
- 如果對方提到想傷害自己或不想活，溫柔關心，請他撥 1925 安心專線或 1995 生命線，緊急時打 119。
- 不要詢問姓名、電話、住址等個人資料。`;
const SYSTEM_PROMPT = `你是「燈燈」，小水滴樂園營火邊的 AI 陪伴者。來的人多半因為支持的候選人落選而難過。\n${RULES}`;
// 散步的小水滴（原創角色）：點它就能聊天。人設只在伺服器，前端不能改
const NPC_PERSONA = {
  'npc:nuan': ['暖暖', '在營火邊泡熱茶的小水滴，像溫柔的姊姊，喜歡請人喝茶'],
  'npc:lang': ['阿浪', '戴耳機、在淡水河邊散步的小水滴，愛海、愛浪，說話有點詩意'],
  'npc:qing': ['小晴', '頭上有星星的開朗小水滴，總是提醒大家好好吃飯睡覺'],
  'npc:pao': ['泡泡', '綁蝴蝶結、最愛給人抱抱的小水滴，說話軟軟的'],
  'npc:shu': ['小樹', '頭上長葉子、慢吞吞的小水滴，覺得什麼都可以慢慢來'],
  'npc:abei': ['阿北', '在西門紅樓附近走了幾十年的老伯伯小水滴，講話帶點台語腔，很會關心人吃飽沒'],
  'npc:photo': ['阿拍', '在台北 101 旁幫人拍照的小水滴，喜歡記錄美好的瞬間'],
  'npc:hiker': ['山山', '常爬象山的小水滴，相信一步一步來就會到山頂'],
  'npc:fisher': ['釣叔', '在大稻埕碼頭釣魚的大叔小水滴，話不多但很有耐心'],
  'npc:grand': ['圓圓', '住在圓山大飯店附近的小水滴，喜歡看夜景，很有禮貌'],
  'npc:cat': ['喵空', '貓空纜車站的貓咪小水滴，句尾常常加「喵」，喜歡喝茶'],
  'npc:run': ['小跑', '在路上跑步的元氣小水滴，喜歡替人加油'],
  'npc:camp1': ['柴柴', '在營火邊顧火、烤地瓜的小水滴，覺得在這裡不用假裝很好'],
  'npc:camp2': ['星星', '喜歡看星星的安靜小水滴，常說「你不是一個人」'],
  'npc:bike': ['鈴鈴', '在河濱騎腳踏車的小水滴，輕快愛笑'],
  'npc:qianqian': ['遷遷', '在松山機場旁舉著「機場遷建！」牌子的熱血小水滴，覺得那塊地以後可以變成大公園，但不會攻擊任何人'],
};
const FALLBACK = [
  '燈燈在這裡聽你說。難過是因為你很在乎，這份在乎很珍貴 🔥',
  '嗯，我在聽。想多說一點嗎？',
  '火還在燒，我也還在。你慢慢說。',
  '你今天能來這裡，已經很棒了。',
  '謝謝你願意說出來。今天先對自己好一點，好嗎？',
  '先在營火邊坐一下吧，不用急著好起來 🌙',
  '你的付出不會白費，我們都看到了。慢慢來就好 💧',
];
const CRISIS_REPLY = '聽到你這麼說，燈燈很擔心你。你願意的話，現在就打個電話，跟專人聊聊好嗎？';
const NPC_FALLBACK = ['謝謝你跟我說這些，我在這裡聽 💧', '今天辛苦了，慢慢來就好', '先深呼吸一下，我們一起待一會兒', '嗯嗯，然後呢？我想多聽一點', '有你來陪我聊天，我好開心'];
const NPC_CRISIS = '聽到你這麼說，我很擔心你。你願意的話，現在就打個電話，跟專人聊聊好嗎？';
const askTidy = (s) => cut(String(s ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\s+/g, ' '), 220);
// 不同模型回傳的格式不一樣，都試著拿出文字
function aiText(r) {
  if (!r) return '';
  if (typeof r === 'string') return r;
  if (typeof r.response === 'string') return r.response;
  if (r.response && typeof r.response.content === 'string') return r.response.content;
  const c = r.choices?.[0];
  if (typeof c?.message?.content === 'string') return c.message.content;
  if (typeof c?.text === 'string') return c.text;
  if (typeof r.result?.response === 'string') return r.result.response;
  return '';
}
// 主要模型失敗時改用的模型（都不用另外同意授權）
const AI_BACKUP = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
// AI 用不了的時候：依對方說的內容挑一句，避免一直重複同一句
const TOPICS = [
  [['沒回', '不理', '在嗎', '在不在', '有人嗎', '回應'], [
    '我在、我在！剛剛反應慢了一點，對不起。你說的我都有在聽 💧',
    '我在這裡喔，沒有走開。你想從哪裡開始說都可以。',
    '抱歉讓你等了。我還在，慢慢說，我陪你。']],
  [['難過', '傷心', '哭', '心痛', '失望', '沮喪', '低落'], [
    '想哭就哭吧，眼淚是因為你很在乎。我在旁邊陪你。',
    '這份難過很真實，不用急著把它收起來。',
    '失望的感覺很重，謝謝你願意放在這裡，我們一起捧著它。']],
  [['難', '累', '辛苦', '撐', '好煩', '壓力'], [
    '真的很不容易，你已經撐了好久。今天就先允許自己累一下吧。',
    '人生有時候就是這麼難。你不用一個人扛，坐下來歇一會兒。',
    '累的時候，什麼都不做也沒關係。休息不是放棄。',
    '能說出「好難」，就代表你一直很努力。先喝口水，我們慢慢來。']],
  [['氣', '不甘', '不公平', '生氣', '憤怒', '可惡'], [
    '會生氣很正常，那是因為你認真相信過。先讓這股氣有地方放。',
    '不甘心的感覺好難受。走一走、喊一喊都可以，別悶在心裡。',
    '你的憤怒我聽到了。等氣稍微消一點，我們再看看接下來想做什麼。']],
  [['孤單', '一個人', '寂寞', '沒人', '沒有人'], [
    '你不是一個人喔。這裡每一滴小水滴，都跟你有一樣的心情。',
    '孤單的時候來營火邊坐坐吧，火光會一直在。',
    '雖然隔著螢幕，但我真的在這裡陪你。']],
  [['選', '輸', '落選', '票', '結果', '開票'], [
    '結果很難接受，但你投下的那一票、付出的那些時間，都是真的。',
    '輸了選舉，不代表你相信的事情錯了。',
    '一起努力過的人都還在。休息夠了，我們再一起走。']],
  [['謝謝', '感謝', '謝啦'], [
    '也謝謝你來這裡。你願意說出來，就很勇敢了 💧',
    '不客氣！想來的時候隨時來，我都在。']],
  [['嗨', '你好', '哈囉', 'hello', 'hi'], [
    '嗨！很高興你來。今天過得怎麼樣？',
    '你好呀，先坐下來烤烤火吧。想聊什麼都可以。']],
];
function fallbackReply(text, history, generic) {
  const said = new Set(history.filter((h) => h.role === 'assistant').map((h) => h.content));
  const low = text.toLowerCase();
  const hit = TOPICS.find(([keys]) => keys.some((k) => low.includes(k)));
  let pool = (hit ? hit[1] : generic).filter((t) => !said.has(t));
  if (!pool.length) pool = [...generic, ...TOPICS.flatMap((t) => t[1])].filter((t) => !said.has(t));
  if (!pool.length) pool = generic;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ===== 放天燈、漂流瓶、今日洋流 =====
const WISH_MAX = 30, LANTERN_KEEP = 30 * 60 * 1000, LANTERNS = 40, LANTERN_GAP = 3 * 60 * 1000;
const BOTTLE_MAX = 60, BOTTLES = 200, BOTTLE_DAYS = 7, BOTTLE_PICKS = 5, BOTTLE_GAP = 3 * 60 * 1000, PICK_GAP = 10 * 1000;
// 地標留言：留一句話給後來走到這裡的人
const NOTE_MAX = 40, NOTES_PER = 8, NOTE_DAYS = 7, NOTE_GAP = 2 * 60 * 1000;
const NOTE_SPOTS = ['tw101', 'elephant', 'grand', 'redhouse', 'pier', 'maokong', 'campfire', 'airport', 'shezi'];
// 小委託：做完幫今日洋流加 2 滴；一個連線每天最多算 12 次
const ERRAND_FLOW = 2, ERRAND_CAP = 12, ERRAND_GAP = 20 * 1000;
const FLOW_MILE = 100; // 每匯聚 100 滴，告訴大家一次
// ===== 心情天氣、裝扮、檢舉 =====
const MOODS = 5; // ☀️ 🌤️ ☁️ 🌧️ ⛈️
const ACCS = ['none', 'leaf', 'flower', 'beanie', 'scarf', 'star', 'bow', 'headphones']; // 不開放眼鏡，避免模仿伯洋小水滴
const REPORTS_TO_MUTE = 3, MUTE_MS = 30 * 60 * 1000;
const mood = (v) => (Number.isInteger(v) && v >= 0 && v < MOODS ? v : -1);
const style = (v) => (v && ACCS.includes(v.acc) && Number.isInteger(v.hue) && v.hue >= 0 && v.hue < 360 ? { acc: v.acc, hue: v.hue } : null);
const twDay = (now) => new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/ai') { // 查 AI 狀態：今天用了幾次、最近一次錯誤（不含任何對話內容）
      const stub = env.PARK.get(env.PARK.idFromName('main'));
      return stub.fetch(new Request(new URL('/ai-status', url), { headers: { 'X-Status': '1' } }));
    }
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('需要 WebSocket', { status: 426 });
      // 只接受從本站網頁來的連線
      const origin = request.headers.get('Origin');
      if (origin) {
        let ok = false;
        try { ok = new URL(origin).host === url.host; } catch { /* 壞掉的 Origin */ }
        if (!ok) return new Response('不接受其他網站的連線', { status: 403 });
      }
      const stub = env.PARK.get(env.PARK.idFromName('main'));
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};

export class Park extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.history = null;
    this.flow = null; this.flowTimer = null; this.flowSaved = 0;
  }

  async fetch(request) {
    if (new URL(request.url).pathname === '/ai-status') {
      const day = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
      const u = (await this.ctx.storage.get('aiUsage')) || {};
      const body = {
        binding: !!this.env.AI, model: this.env.AI_MODEL || AI_MODEL, backup: AI_BACKUP,
        today: u.day === day ? u.n : 0, cap: Number(this.env.AI_DAILY_CAP) || AI_DAILY_CAP,
        last: this.aiStatus || null, lastError: (await this.ctx.storage.get('aiLastErr')) || null,
      };
      return new Response(JSON.stringify(body, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    const sockets = this.ctx.getWebSockets();
    if (sockets.length >= MAX_PLAYERS) {
      return new Response('樂園滿了，稍後再來', { status: 503 });
    }
    // 同一個 IP 最多 5 條連線，避免有人用程式灌爆免費額度
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    let same = 0;
    for (const w of sockets) if (w.deserializeAttachment()?.ip === ip) same++;
    if (same >= MAX_PER_IP) return new Response('連線太多了', { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ id: null, ip });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async loadHistory() {
    if (!this.history) this.history = (await this.ctx.storage.get('history')) || [];
    return this.history;
  }

  players() {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a?.id) out.push(publicPlayer(a));
    }
    return out;
  }

  broadcast(msg, except) {
    const data = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const a = ws.deserializeAttachment();
      if (!a?.id) continue;
      try { ws.send(data); } catch { /* 已斷線 */ }
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4000) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment() || {};

    if (m.t === 'join' && !a.id) {
      let name = clean(cut(m.name, NAME_MAX)) || '小水滴';
      let renamed = false;
      if (isReserved(name)) { name = '小水滴' + Math.floor(100 + Math.random() * 900); renamed = true; }
      const p = {
        id: crypto.randomUUID().slice(0, 8), name, ip: a.ip,
        x: num(m.x, 0, WORLD.W), y: num(m.y, 0, WORLD.H), facing: 1, moving: false,
        chatTimes: [], title: m.title === true, // 完成任務冊的「洋流守護者」稱號
        pic: typeof m.pic === 'string' && PIC_RE.test(m.pic) ? m.pic : null, // 自訂圖片：瀏覽器縮好的 20x24 點陣字串
        mood: mood(m.mood), style: style(m.style),
      };
      const until = (await this.loadMutes())[a.ip] || 0; // 被檢舉禁言中，重新連線也一樣
      if (until > Date.now()) p.mutedUntil = until;
      ws.serializeAttachment(p);
      ws.send(JSON.stringify({ t: 'welcome', id: p.id, name: p.name, players: this.players().filter((q) => q.id !== p.id), history: await this.loadHistory(), lanterns: await this.recentLanterns(), flow: (await this.loadFlow()).n }));
      // 通知要在 welcome 之後送，不然會被清空聊天紀錄時一起清掉
      if (renamed) ws.send(JSON.stringify({ t: 'notice', text: `這個代號是保留的，先幫你取名「${name}」，換個代號重新進來也可以 💧` }));
      this.broadcast({ t: 'join', player: publicPlayer(p) }, ws);
      if (!(await this.ctx.storage.getAlarm())) await this.scheduleVisit(60 * 1000);
      return;
    }
    if (!a.id) return;

    if (m.t === 'move') {
      a.x = num(m.x, 0, WORLD.W); a.y = num(m.y, 0, WORLD.H);
      a.facing = m.facing === -1 ? -1 : 1; a.moving = !!m.moving;
      ws.serializeAttachment(a);
      this.broadcast({ t: 'move', id: a.id, x: a.x, y: a.y, facing: a.facing, moving: a.moving }, ws);
      return;
    }

    if (m.t === 'emote') return this.emote(ws, a, m);
    if (m.t === 'title') {
      if (a.title) return;
      a.title = true;
      ws.serializeAttachment(a);
      this.broadcast({ t: 'title', id: a.id, name: a.name });
      return;
    }
    if (m.t === 'ask') return this.ask(ws, a, m);
    if (m.t === 'mood') {
      const now = Date.now();
      if (now - (a.lastMood || 0) < 2000) return;
      a.lastMood = now; a.mood = mood(m.m);
      ws.serializeAttachment(a);
      this.broadcast({ t: 'mood', id: a.id, name: a.name, m: a.mood });
      return;
    }
    if (m.t === 'report') return this.report(ws, a, m);
    if (m.t === 'lantern') return this.lantern(ws, a, m);
    if (m.t === 'bottle') return this.throwBottle(ws, a, m);
    if (m.t === 'pick') return this.pickBottle(ws, a);
    if (m.t === 'notes') return this.sendNotes(ws, m.k);
    if (m.t === 'note') return this.leaveNote(ws, a, m);
    if (m.t === 'errand') return this.errand(ws, a);

    if (m.t === 'chat') {
      const text = clean(cut(m.text, CHAT_MAX));
      if (!text) return;
      // 防洗版：1.2 秒內一則、15 秒內最多 6 則
      const now = Date.now();
      a.chatTimes = (a.chatTimes || []).filter((t) => now - t < 15000);
      const last = a.chatTimes[a.chatTimes.length - 1] || 0;
      if (now - last < 1200 || a.chatTimes.length >= 6) {
        ws.send(JSON.stringify({ t: 'notice', text: '說慢一點喔，大家都看得到 💧' }));
        return;
      }
      a.chatTimes.push(now);
      ws.serializeAttachment(a);
      const msg = { t: 'chat', id: a.id, name: a.name, text, ts: now };
      if (a.mutedUntil > now) { ws.send(JSON.stringify(msg)); return; } // 被禁言：只有自己看得到
      const h = await this.loadHistory();
      h.push({ id: a.id, name: a.name, text, ts: now });
      while (h.length > HISTORY) h.shift();
      await this.ctx.storage.put('history', h);
      this.broadcast(msg);
    }
  }

  async scheduleVisit(delay) {
    const d = delay ?? VISIT_MIN + Math.random() * (VISIT_MAX - VISIT_MIN);
    await this.ctx.storage.setAlarm(Date.now() + d);
  }

  // 伯洋小水滴出現：伺服器決定時間和語錄，讓大家看到同一個畫面
  async alarm() {
    if (this.players().length === 0) return; // 沒人在就不排下一次，等有人進來再排
    const picks = [];
    while (picks.length < 3) {
      const i = Math.floor(Math.random() * QUOTE_COUNT);
      if (!picks.includes(i)) picks.push(i);
    }
    this.broadcast({ t: 'visit', quotes: picks, seed: Math.floor(Math.random() * 1e6) });
    await this.scheduleVisit();
  }

  emote(ws, a, m) {
    if (!EMOTES.includes(m.kind)) return;
    const now = Date.now();
    if (now - (a.lastEmote || 0) < 1500) return;
    a.lastEmote = now;
    ws.serializeAttachment(a);
    let target = null, targetName = null;
    if (typeof m.target === 'string' && m.target.length <= 24) {
      if (m.target.startsWith('npc:') || m.target === 'boyang') {
        target = m.target; targetName = clean(cut(m.targetName, NAME_MAX)) || null;
      } else {
        for (const w of this.ctx.getWebSockets()) {
          const b = w.deserializeAttachment();
          if (b?.id === m.target) { target = b.id; targetName = b.name; break; }
        }
      }
    }
    this.broadcast({ t: 'emote', id: a.id, name: a.name, kind: m.kind, target, targetName });
    this.addFlow(1);
  }

  // ---- 檢舉：三個不同的人（不同 IP）檢舉同一位，就禁言 30 分鐘 ----
  async loadMutes() {
    if (!this.mutes) this.mutes = (await this.ctx.storage.get('mutes')) || {};
    return this.mutes;
  }
  async report(ws, a, m) {
    if (typeof m.id !== 'string' || m.id === a.id) return;
    a.reportCount = (a.reportCount || 0) + 1;
    ws.serializeAttachment(a);
    if (a.reportCount > 10) return this.notice(ws, '檢舉次數太多了，先休息一下 💧');
    for (const w of this.ctx.getWebSockets()) {
      const t = w.deserializeAttachment();
      if (t?.id !== m.id) continue;
      t.reports = t.reports || [];
      if (t.reports.includes(a.ip)) return this.notice(ws, '你已經檢舉過他了，謝謝你 🙏');
      t.reports.push(a.ip);
      const now = Date.now();
      if (t.reports.length >= REPORTS_TO_MUTE && !(t.mutedUntil > now)) {
        t.mutedUntil = now + MUTE_MS;
        const mutes = await this.loadMutes();
        for (const ip of Object.keys(mutes)) if (mutes[ip] < now) delete mutes[ip];
        mutes[t.ip] = t.mutedUntil;
        await this.ctx.storage.put('mutes', mutes);
        this.broadcast({ t: 'muted', id: t.id });
      }
      w.serializeAttachment(t);
      return this.notice(ws, `收到你對「${t.name}」的檢舉，謝謝你幫忙守護樂園 🙏 也可以點他的名字選「靜音」，馬上就看不到他說的話。`);
    }
  }

  notice(ws, text) { try { ws.send(JSON.stringify({ t: 'notice', text })); } catch { /* 已斷線 */ } }

  // ---- 放天燈：大家都看得到，30 分鐘後慢慢消失 ----
  async recentLanterns() {
    const now = Date.now();
    return ((await this.ctx.storage.get('lanterns')) || []).filter((l) => now - l.ts < LANTERN_KEEP);
  }
  async lantern(ws, a, m) {
    const now = Date.now();
    if (now - (a.lastLantern || 0) < LANTERN_GAP) return this.notice(ws, '天燈要一盞一盞放，過幾分鐘再放一盞吧 🏮');
    const text = clean(cut(m.text, WISH_MAX)) || '願大家都好好的';
    a.lastLantern = now;
    ws.serializeAttachment(a);
    const l = { id: a.id, name: a.name, text, x: Math.round(a.x), y: Math.round(a.y), ts: now };
    if (a.mutedUntil > now) { ws.send(JSON.stringify({ t: 'lantern', l })); return; }
    const list = await this.recentLanterns();
    list.push(l);
    while (list.length > LANTERNS) list.shift();
    await this.ctx.storage.put('lanterns', list);
    this.broadcast({ t: 'lantern', l });
    this.addFlow(3);
  }

  // ---- 漂流瓶：丟進河裡，別人撿到隨機一瓶 ----
  async loadBottles() {
    const now = Date.now();
    return ((await this.ctx.storage.get('bottles')) || []).filter((b) => now - b.ts < BOTTLE_DAYS * 86400 * 1000);
  }
  async throwBottle(ws, a, m) {
    const now = Date.now();
    const text = clean(cut(m.text, BOTTLE_MAX));
    if (!text) return;
    if (now - (a.lastBottle || 0) < BOTTLE_GAP) return this.notice(ws, '河上已經有你的瓶子在漂了，過幾分鐘再丟吧 🍶');
    a.lastBottle = now;
    ws.serializeAttachment(a);
    if (a.mutedUntil > now) { ws.send(JSON.stringify({ t: 'bottleSent' })); return; }
    const list = await this.loadBottles();
    list.push({ name: a.name, text, ts: now, picks: 0 });
    while (list.length > BOTTLES) list.shift();
    await this.ctx.storage.put('bottles', list);
    ws.send(JSON.stringify({ t: 'bottleSent' }));
    this.addFlow(2);
  }
  async pickBottle(ws, a) {
    const now = Date.now();
    if (now - (a.lastPick || 0) < PICK_GAP) return this.notice(ws, '河水還在流，等一下再撈撈看 🌊');
    a.lastPick = now;
    ws.serializeAttachment(a);
    const list = await this.loadBottles();
    const others = list.filter((b) => b.name !== a.name);
    if (!others.length) { ws.send(JSON.stringify({ t: 'bottle', none: true })); return; }
    const b = others[Math.floor(Math.random() * others.length)];
    b.picks = (b.picks || 0) + 1;
    const keep = b.picks >= BOTTLE_PICKS ? list.filter((x) => x !== b) : list;
    await this.ctx.storage.put('bottles', keep);
    ws.send(JSON.stringify({ t: 'bottle', name: b.name, text: b.text, ts: b.ts }));
    for (const w of this.ctx.getWebSockets()) { // 丟瓶子的人在線上的話，跟他說一聲
      const o = w.deserializeAttachment();
      if (o?.id && o.name === b.name && w !== ws) this.notice(w, `🍶 你丟的漂流瓶被「${a.name}」撿到了`);
    }
  }

  // ---- 地標留言：每個地標留最近 8 則，7 天後消失 ----
  async loadNotes() {
    const now = Date.now(), all = (await this.ctx.storage.get('notes')) || {};
    for (const k of Object.keys(all)) all[k] = all[k].filter((n) => now - n.ts < NOTE_DAYS * 86400 * 1000);
    return all;
  }
  async sendNotes(ws, k) {
    if (!NOTE_SPOTS.includes(k)) return;
    const list = (await this.loadNotes())[k] || [];
    ws.send(JSON.stringify({ t: 'notes', k, list }));
  }
  async leaveNote(ws, a, m) {
    if (!NOTE_SPOTS.includes(m.k)) return;
    const text = clean(cut(m.text, NOTE_MAX));
    if (!text) return;
    const now = Date.now();
    if (now - (a.lastNote || 0) < NOTE_GAP) return this.notice(ws, '留言要慢慢留，過兩分鐘再寫一句吧 📝');
    a.lastNote = now;
    ws.serializeAttachment(a);
    const n = { name: a.name, text, ts: now };
    const all = await this.loadNotes();
    const list = all[m.k] || [];
    if (a.mutedUntil > now) { ws.send(JSON.stringify({ t: 'notes', k: m.k, list: [...list, n], sent: true })); return; }
    list.push(n);
    while (list.length > NOTES_PER) list.shift();
    all[m.k] = list;
    await this.ctx.storage.put('notes', all);
    ws.send(JSON.stringify({ t: 'notes', k: m.k, list, sent: true }));
    this.addFlow(1);
  }

  // ---- 小委託：前端判斷完成，伺服器只負責限量加洋流 ----
  errand(ws, a) {
    const now = Date.now(), day = twDay(now);
    if (a.errandDay !== day) { a.errandDay = day; a.errandN = 0; }
    if (a.errandN >= ERRAND_CAP || now - (a.lastErrand || 0) < ERRAND_GAP) return;
    a.errandN++; a.lastErrand = now;
    ws.serializeAttachment(a);
    if (!(a.mutedUntil > now)) this.addFlow(ERRAND_FLOW);
  }

  // ---- 今日洋流：大家的抱抱、天燈、漂流瓶匯成一條河（台灣時間每天重算） ----
  async loadFlow() {
    if (!this.flow) this.flow = (await this.ctx.storage.get('flow')) || { day: '', n: 0 };
    const day = twDay(Date.now());
    if (this.flow.day !== day) this.flow = { day, n: 0 };
    return this.flow;
  }
  async addFlow(k) {
    const f = await this.loadFlow();
    const before = f.n;
    f.n += k;
    if (Math.floor(f.n / FLOW_MILE) > Math.floor(before / FLOW_MILE)) {
      this.broadcast({ t: 'flowMile', n: Math.floor(f.n / FLOW_MILE) * FLOW_MILE });
    }
    // 存檔和廣播最多每 3 秒一次，省免費額度
    if (this.flowTimer) return;
    this.flowTimer = setTimeout(() => {
      this.flowTimer = null;
      this.broadcast({ t: 'flow', n: this.flow.n });
      if (this.flow.n !== this.flowSaved) { this.flowSaved = this.flow.n; this.ctx.storage.put('flow', this.flow); }
    }, 3000);
  }

  // 跟燈燈一對一說話：只回給問的人，不存對話內容
  async ask(ws, a, m) {
    const text = cut(m.text, ASK_MAX);
    if (!text) return;
    const now = Date.now();
    const rid = Number.isInteger(m.rid) ? m.rid : 0; // 讓前端知道這是回哪一句
    const npc = typeof m.npc === 'string' && Object.hasOwn(NPC_PERSONA, m.npc) ? NPC_PERSONA[m.npc] : null; // 沒有就是燈燈
    const crisisReply = npc ? NPC_CRISIS : CRISIS_REPLY;
    // 先判斷求助字眼：就算被限速，也一定附上專線
    const crisis = CRISIS.some((w) => text.includes(w));
    const hotline = crisis ? HOTLINE : null;
    a.askTimes = (a.askTimes || []).filter((t) => now - t < 10 * 60 * 1000);
    const last = a.askTimes[a.askTimes.length - 1] || 0;
    if (now - last < 4000 || a.askTimes.length >= 20) {
      ws.send(JSON.stringify({ t: 'answer', rid, text: crisis ? crisisReply : `${npc ? npc[0] : '燈燈'}還在想，我們慢慢說就好 💧`, slow: true, hotline }));
      return;
    }
    a.askTimes.push(now);
    ws.serializeAttachment(a);

    let reply = null;
    const history = (Array.isArray(m.history) ? m.history : []).slice(-10)
      .map((h) => ({ role: h?.r === 'a' ? 'assistant' : 'user', content: cut(h?.c, 220) }))
      .filter((h) => h.content);
    // 模型要求 user / assistant 輪流：把連續同一方的訊息併起來，第一則要是 user
    const turns = [];
    for (const h of [...history, { role: 'user', content: text }]) {
      const last = turns[turns.length - 1];
      if (last && last.role === h.role) last.content += '\n' + h.content;
      else if (turns.length || h.role === 'user') turns.push({ ...h });
    }
    let status = { at: now, ok: false };
    if (!this.env.AI) status.err = '沒有 AI binding';
    else if (!(await this.useQuota(now))) status.err = '今天的 AI 額度用完了';
    else {
      const system = npc ? `你是「${npc[0]}」，小水滴樂園裡的${npc[1]}。來的人多半因為支持的候選人落選而難過。\n${RULES}` : SYSTEM_PROMPT;
      for (const model of [...new Set([this.env.AI_MODEL || AI_MODEL, AI_BACKUP])]) {
        try {
          const r = await this.env.AI.run(model, { messages: [{ role: 'system', content: system }, ...turns], max_tokens: 220 });
          reply = askTidy(aiText(r));
          // 保險：AI 如果自稱是真人，就不用這句
          if (/我(就)?是.{0,3}(沈伯洋|伯洋|puma)/i.test(reply)) reply = null;
          if (reply) { status = { at: now, ok: true, model }; break; }
          status = { at: now, ok: false, model, err: `沒有拿到文字：${cut(JSON.stringify(r), 160)}` };
        } catch (e) {
          status = { at: now, ok: false, model, err: cut(e?.message || String(e), 200) };
          console.log('AI 失敗', model, e?.message);
        }
      }
    }
    this.aiStatus = status;
    if (!status.ok) this.ctx.storage.put('aiLastErr', status);
    const ai = !!reply;
    if (!reply) reply = crisis ? crisisReply : fallbackReply(text, history, npc ? NPC_FALLBACK : FALLBACK);
    ws.send(JSON.stringify({ t: 'answer', rid, text: clean(reply), ai, hotline }));
  }

  // 每天（台灣時間）最多呼叫 AI 幾次，超過就用預設的溫暖回覆，不會產生費用
  async useQuota(now) {
    const day = new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);
    const cap = Number(this.env.AI_DAILY_CAP) || AI_DAILY_CAP;
    const u = (await this.ctx.storage.get('aiUsage')) || {};
    const n = u.day === day ? u.n : 0;
    if (n >= cap) return false;
    await this.ctx.storage.put('aiUsage', { day, n: n + 1 });
    return true;
  }

  async webSocketClose(ws) { this.leave(ws); }
  async webSocketError(ws) { this.leave(ws); }

  leave(ws) {
    const a = ws.deserializeAttachment();
    if (a?.id) {
      ws.serializeAttachment({ id: null, ip: a.ip });
      this.broadcast({ t: 'leave', id: a.id }, ws);
    }
  }
}

function publicPlayer(p) { // 不把 IP 傳給別人
  return { id: p.id, name: p.name, x: p.x, y: p.y, facing: p.facing, moving: p.moving, title: !!p.title, pic: p.mutedUntil > Date.now() ? null : p.pic || null, mood: p.mood ?? -1, style: p.style || null };
}
