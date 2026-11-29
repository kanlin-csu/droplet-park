// 小水滴樂園：地圖上的告示牌（社子島、市政爭議地點）
// 內容都依新聞報導整理、附出處；只陳述事實，不替任何真人編話。牽涉受害者的地方用提醒、紀念的方式呈現
(function () {
  const $ = (id) => document.getElementById(id);
  const A = World.A;
  function land(x, y) {
    if (World.walkable(x, y)) return { x, y };
    for (let r = 20; r < 400; r += 20) {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (World.walkable(px, py)) return { x: Math.round(px), y: Math.round(py) };
      }
    }
    return { x, y };
  }
  const geo = (lon, lat) => { const [x, y] = World.G(lon, lat); return land(x, y); };

  const SPOTS = [
    { id: 'shezi', at: geo(121.503, 25.103), sign: '社子島', icon: '🏝️', color: '#2e7d32',
      title: '🏝️ 社子島：等了好久的島',
      body: [
        '社子島被淡水河和基隆河抱在中間，因為防洪的關係，幾十年來一直限建，住在島上的人等開發等了很久。',
        '沈伯洋參選台北市長時說，如果當選，會把社子島開發放在比松山機場遷建更優先的位置。',
        '小水滴們在這裡留下一個願望：希望島上的人，等待都有結果。',
      ],
      src: [['自由時報，2026-11-02', 'https://news.ltn.com.tw/news/politics/breakingnews/5627154']] },
    { id: 'kitai', at: geo(121.546, 25.0855), sign: '大直工地', icon: '🚧', color: '#e65100',
      title: '🚧 大直：工地旁的房子塌陷了',
      body: [
        '2023 年 9 月，大直街一處基泰建設的工地開挖，旁邊的民宅下陷，市府說影響了 7 棟建物，很多住戶不能回家。',
        '2024 年，市府要求建商以鑑價的 1.2 倍賠償，損鄰戶認為太少；市府說會促成雙方和解。',
        '到了 2026 年選舉，總統批評市府處理，市長回應這是「選舉語言」。告示牌只想問一句：住戶的家，修好了嗎？',
      ],
      src: [['台灣英文新聞，2023-09-09', 'https://www.taiwannews.com.tw/ch/news/4994159'], ['中央社，2024-06-07', 'https://www.cna.com.tw/news/aopl/202406070290.aspx'], ['聯合報，2026-11-16', 'https://udn.com/news/story/6656/9881268']] },
    { id: 'baolin', at: geo(121.5665, 25.0365), sign: '食安告示', icon: '🍜', color: '#c62828',
      title: '🍜 信義區：寶林茶室食物中毒',
      body: [
        '2024 年 3 月，信義區百貨公司裡的寶林茶室發生食物中毒，檢方查出是粿條受到邦克列酸（米酵菌酸）污染，造成 6 人死亡、多人受傷。',
        '2025 年 1 月，監察院糾正台北市政府：接到通報後 5 小時才去稽查，沒有下架、封存、採樣食材，最後找不到菌的來源，當天還有 8 個人去吃。',
        '告示牌上寫著：食安稽查，不能等。願逝者安息。',
      ],
      src: [['中央社，2024-03-26', 'https://www.cna.com.tw/news/ahel/202403260432.aspx'], ['中央社，2025-01-22', 'https://www.cna.com.tw/news/aipl/202501220275.aspx']] },
    { id: 'kids', at: geo(121.548, 25.0375), sign: '守護孩子', icon: '🌼', color: '#7b1fa2', flowers: true,
      title: '🌼 守護孩子提醒牌',
      body: [
        '2026 年 7 月，台北市一家連鎖幼兒園爆發虐童案。家長向市長陳情，市長說會從重裁處。',
        '議員批評市府處理太慢：罰款被質疑太輕，同集團另一間分校被指有違規卻仍在招生。（這些是議員的批評，市府的說明請看報導。）',
        '這塊牌子不是事件的地點，只是一個提醒：每一個孩子都應該被溫柔對待。你可以在這裡放一朵花。',
      ],
      src: [['經濟日報，2026-07-17', 'https://money.udn.com/money/story/7307/9634794'], ['ETtoday，2026-08-03', 'https://www.ettoday.net/news/20260803/3212370.htm']] },
  ];

  // 放的花存在自己的瀏覽器
  let flowers = 0;
  try { flowers = Number(localStorage.getItem('droplet:flowers')) || 0; } catch { /* 無痕模式 */ }

  // 告示牌（點陣）
  Game.overlays.push((ctx) => {
    for (const s of SPOTS) {
      const x = A(s.at.x), y = A(s.at.y);
      ctx.fillStyle = '#6d4c33'; ctx.fillRect(x - 1, y - 10, 2, 10);
      ctx.fillStyle = '#3b2412'; ctx.fillRect(x - 8, y - 18, 16, 9);
      ctx.fillStyle = '#f5e6c8'; ctx.fillRect(x - 7, y - 17, 14, 7);
      ctx.fillStyle = s.color; ctx.fillRect(x - 5, y - 15, 10, 1); ctx.fillRect(x - 5, y - 13, 7, 1);
      if (s.flowers) {
        const n = Math.min(24, 6 + flowers);
        for (let i = 0; i < n; i++) {
          const a = i * 2.39, r = 6 + (i % 4) * 3;
          const fx = Math.round(x + Math.cos(a) * r * 1.4), fy = Math.round(y + 2 + Math.sin(a) * r * 0.5);
          ctx.fillStyle = ['#fff59d', '#f8bbd0', '#ffffff', '#b3e5fc'][i % 4]; ctx.fillRect(fx, fy, 2, 2);
          ctx.fillStyle = '#558b2f'; ctx.fillRect(fx, fy + 2, 1, 1);
        }
      }
    }
  });
  Game.textOverlays.push((ctx, nowMs, visible) => {
    ctx.font = `13px ${Game.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const s of SPOTS) {
      if (!visible(s.at.x, s.at.y, 80)) continue;
      const t = `${s.icon} ${s.sign}`, w = ctx.measureText(t).width + 12;
      ctx.fillStyle = 'rgba(59,36,18,.85)'; ctx.fillRect(Math.round(s.at.x - w / 2), Math.round(s.at.y - 84), Math.round(w), 20);
      ctx.fillStyle = '#fff3d6'; ctx.fillText(t, s.at.x, s.at.y - 73);
    }
  });

  const btn = $('spotBtn'), panel = $('spotPanel');
  let near = null;
  Game.beforeFrame.push(() => {
    const me = Game.me;
    near = null;
    if (me) for (const s of SPOTS) if (Math.hypot(me.x - s.at.x, me.y - s.at.y) < 130) { near = s; break; }
    btn.hidden = !near || !!document.querySelector('.overlay:not([hidden])');
    if (near) btn.textContent = `${near.icon} 看看這塊告示牌`;
  });
  // 點告示牌也能打開
  Game.tapHandlers.unshift((wx, wy) => {
    const s = SPOTS.find((o) => Math.abs(wx - o.at.x) < 30 && wy - o.at.y < 10 && wy - o.at.y > -90);
    if (!s) return false;
    open(s); return true;
  });
  function open(s) {
    $('spotTitle').textContent = s.title;
    const body = $('spotBody'); body.textContent = '';
    for (const t of s.body) { const p = document.createElement('p'); p.textContent = t; body.append(p); }
    const src = $('spotSrc'); src.textContent = '出處：';
    s.src.forEach(([name, url], i) => {
      const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = name;
      src.append(...(i ? ['、', a] : [a]));
    });
    $('spotFlower').hidden = !s.flowers;
    $('spotFlower').textContent = `🌼 放一朵花（已經有 ${6 + flowers} 朵）`;
    panel.hidden = false;
    if (Game.me) Game.me.tx = Game.me.ty = null;
  }
  btn.addEventListener('click', () => near && open(near));
  $('spotClose').addEventListener('click', () => { panel.hidden = true; });
  $('spotFlower').addEventListener('click', () => {
    flowers++;
    try { localStorage.setItem('droplet:flowers', String(flowers)); } catch { /* 無痕模式 */ }
    $('spotFlower').textContent = `🌼 謝謝你（已經有 ${6 + flowers} 朵）`;
    if (window.Sfx) Sfx.play('chime');
  });

  window.Spots = { SPOTS, open };
})();
