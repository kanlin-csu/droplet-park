// 小水滴樂園後端：Cloudflare Worker + Durable Object（一個共用的樂園房間）
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 300;
const NAME_MAX = 12;
const CHAT_MAX = 80;
const HISTORY = 40;
const WORLD = { W: 3000, H: 2000 }; // 要跟 public/world.js 的地圖大小一致
// 伯洋小水滴多久出現一次（毫秒）
const VISIT_MIN = 3 * 60 * 1000, VISIT_MAX = 8 * 60 * 1000;
const QUOTE_COUNT = 19; // 對應 public/quotes.js 的語錄數量

// 很簡單的髒話過濾，之後可以再補
const EMOTES = ['hug', 'pat', 'heart', 'cheer'];
const BAD_WORDS = ['幹你娘', '操你媽', '去死', '三小', '智障', '腦殘', '白痴', '垃圾'];
const clean = (s) => BAD_WORDS.reduce((t, w) => t.split(w).join('＊'.repeat([...w].length)), s);
const cut = (s, n) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim()].slice(0, n).join('');
// 保留名字：避免有人冒充沈伯洋本人、伯洋小水滴或樂園裡的散步小水滴
const RESERVED = ['沈伯洋', '伯洋', 'puma', '粉絲致敬', '官方', '管理員', '暖暖', '阿浪', '小晴', '泡泡', '小樹', '阿北', '阿拍', '山山', '釣叔', '圓圓', '喵空', '小跑', '柴柴', '星星', '鈴鈴'];
const isReserved = (name) => RESERVED.some((w) => name.toLowerCase().includes(w));
const MAX_PER_IP = 5;
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
  }

  async fetch(request) {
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
    if (typeof raw !== 'string' || raw.length > 1000) return;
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
        chatTimes: [],
      };
      ws.serializeAttachment(p);
      ws.send(JSON.stringify({ t: 'welcome', id: p.id, name: p.name, players: this.players().filter((q) => q.id !== p.id), history: await this.loadHistory() }));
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
  return { id: p.id, name: p.name, x: p.x, y: p.y, facing: p.facing, moving: p.moving };
}
