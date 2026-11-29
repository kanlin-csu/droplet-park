// 樂園地圖：海、沙灘、草地、營火、燈塔、棧橋
(function () {
  const W = 2400, H = 1600;
  const SAND_END = 600;
  const SPAWN = { x: 1200, y: 1250 };
  const CAMPFIRE = { x: 1200, y: 880 };
  const PIER = { x: 1700, y: 150, w: 90, h: 330 }; // 從海上延伸到沙灘

  const shore = (x) => 380 + Math.sin(x / 170) * 26 + Math.sin(x / 61) * 8;

  // 固定亂數，讓每個人看到的地圖一樣
  let seed = 20261129;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  const props = [];
  // 燈塔
  props.push({ type: 'lighthouse', x: 320, y: 520, r: 40 });
  // 營火與圍坐的長椅
  props.push({ type: 'campfire', x: CAMPFIRE.x, y: CAMPFIRE.y, r: 34 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    props.push({ type: 'bench', x: CAMPFIRE.x + Math.cos(a) * 150, y: CAMPFIRE.y + Math.sin(a) * 105, a, r: 0 });
  }
  // 樹
  for (let i = 0; i < 46; i++) {
    const x = 60 + rand() * (W - 120);
    const y = SAND_END + 60 + rand() * (H - SAND_END - 120);
    if (Math.hypot(x - CAMPFIRE.x, (y - CAMPFIRE.y) * 1.4) < 300) continue;
    if (Math.abs(x - SPAWN.x) < 140 && y > CAMPFIRE.y) continue; // 留一條步道
    props.push({ type: rand() > 0.35 ? 'tree' : 'pine', x, y, r: 24, hue: 100 + rand() * 40 });
  }
  // 椰子樹
  for (let i = 0; i < 9; i++) {
    const x = 520 + i * 200 + rand() * 60;
    if (Math.abs(x - PIER.x - PIER.w / 2) < 120) continue;
    props.push({ type: 'palm', x, y: shore(x) + 120 + rand() * 60, r: 14 });
  }
  // 告示牌
  props.push({ type: 'sign', x: SPAWN.x + 70, y: SPAWN.y - 40, text: '小水滴樂園', r: 0 });
  props.push({ type: 'sign', x: CAMPFIRE.x + 60, y: CAMPFIRE.y + 175, text: '取暖營火', r: 0 });

  const flowers = [];
  for (let i = 0; i < 260; i++) {
    flowers.push({
      x: rand() * W, y: SAND_END + 20 + rand() * (H - SAND_END - 20),
      c: ['#ff8fab', '#ffd166', '#ffffff', '#cdb4db', '#ff9f68'][Math.floor(rand() * 5)],
    });
  }

  function onPier(x, y) {
    return x > PIER.x + 6 && x < PIER.x + PIER.w - 6 && y > PIER.y + 10 && y < PIER.y + PIER.h + 40;
  }

  function walkable(x, y) {
    if (x < 20 || x > W - 20 || y < 20 || y > H - 15) return false;
    if (y < shore(x) + 14 && !onPier(x, y)) return false;
    for (const p of props) {
      if (p.r && Math.hypot(x - p.x, (y - p.y) * 1.6) < p.r) return false;
    }
    return true;
  }

  // 靜態背景先畫在離屏畫布上
  let bg = null;
  function buildBackground() {
    bg = document.createElement('canvas');
    bg.width = W; bg.height = H;
    const g = bg.getContext('2d');

    // 草地
    g.fillStyle = '#8fcf7a';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = rand() > 0.5 ? 'rgba(60,140,60,.18)' : 'rgba(255,255,200,.12)';
      g.beginPath(); g.ellipse(rand() * W, SAND_END + rand() * (H - SAND_END), 3 + rand() * 10, 2 + rand() * 4, 0, 0, Math.PI * 2); g.fill();
    }
    // 沙灘（波浪邊界接到草地）
    g.fillStyle = '#f3dfae';
    g.beginPath(); g.moveTo(0, 0);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, SAND_END + Math.sin(x / 90) * 18);
    g.lineTo(W, 0); g.closePath(); g.fill();
    for (let i = 0; i < 400; i++) {
      g.fillStyle = 'rgba(200,160,90,.25)';
      g.fillRect(rand() * W, 300 + rand() * (SAND_END - 300), 2, 2);
    }
    // 步道
    g.strokeStyle = '#e6cf9a'; g.lineWidth = 70; g.lineCap = 'round';
    g.beginPath(); g.moveTo(SPAWN.x, H); g.lineTo(SPAWN.x, CAMPFIRE.y + 60); g.stroke();
    g.beginPath(); g.moveTo(CAMPFIRE.x - 60, CAMPFIRE.y - 40);
    g.quadraticCurveTo(1450, 620, PIER.x + PIER.w / 2, PIER.y + PIER.h + 40); g.stroke();
    // 營火廣場
    g.fillStyle = '#e9d3a1';
    g.beginPath(); g.ellipse(CAMPFIRE.x, CAMPFIRE.y, 230, 165, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#d4b97e'; g.lineWidth = 6;
    g.stroke();
    // 小花
    for (const f of flowers) {
      if (Math.hypot(f.x - CAMPFIRE.x, (f.y - CAMPFIRE.y) * 1.4) < 250) continue;
      g.fillStyle = f.c;
      g.beginPath(); g.arc(f.x, f.y, 3, 0, Math.PI * 2); g.fill();
    }
  }

  function drawOcean(ctx, t, view) {
    const x0 = Math.max(0, Math.floor(view.x / 20) * 20 - 20);
    const x1 = Math.min(W, view.x + view.w + 40);
    // 海水
    const grad = ctx.createLinearGradient(0, 0, 0, 420);
    grad.addColorStop(0, '#0b4f6c');
    grad.addColorStop(1, '#2a9dbf');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(x0, 0);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, shore(x) + Math.sin(t * 1.5 + x / 50) * 4);
    ctx.lineTo(x1, 0); ctx.closePath(); ctx.fill();
    // 浪花
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 20) {
      const y = shore(x) + Math.sin(t * 1.5 + x / 50) * 4;
      x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    // 洋流的光點
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 70; i++) {
      const bx = ((i * 337 + t * (18 + (i % 5) * 6)) % (W + 100)) - 50;
      const by = 30 + ((i * 97) % 300);
      if (by > shore(bx) - 10) continue;
      ctx.fillRect(bx, by + Math.sin(t * 2 + i) * 3, 14, 2);
    }
    // 棧橋
    ctx.fillStyle = '#a0704c';
    ctx.fillRect(PIER.x, PIER.y, PIER.w, PIER.h + 30);
    ctx.strokeStyle = '#7a5235'; ctx.lineWidth = 2;
    for (let y = PIER.y + 12; y < PIER.y + PIER.h + 30; y += 18) {
      ctx.beginPath(); ctx.moveTo(PIER.x, y); ctx.lineTo(PIER.x + PIER.w, y); ctx.stroke();
    }
    ctx.fillStyle = '#6b4429';
    for (const px of [PIER.x - 4, PIER.x + PIER.w - 6]) {
      for (let y = PIER.y; y < PIER.y + PIER.h; y += 80) ctx.fillRect(px, y, 10, 14);
    }
  }

  function drawProp(ctx, p, t) {
    switch (p.type) {
      case 'tree': {
        ctx.fillStyle = 'rgba(0,0,0,.15)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7b5232'; ctx.fillRect(p.x - 7, p.y - 40, 14, 40);
        ctx.fillStyle = `hsl(${p.hue} 45% 38%)`;
        ctx.beginPath(); ctx.arc(p.x, p.y - 62, 34, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `hsl(${p.hue} 50% 48%)`;
        ctx.beginPath(); ctx.arc(p.x - 10, p.y - 72, 22, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'pine': {
        ctx.fillStyle = 'rgba(0,0,0,.15)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6b4429'; ctx.fillRect(p.x - 5, p.y - 20, 10, 20);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = `hsl(${p.hue + 20} 40% ${28 + i * 6}%)`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 100 + i * 22);
          ctx.lineTo(p.x + 30 - i * 4, p.y - 30 + i * 6 - i * 16 + 16);
          ctx.lineTo(p.x - 30 + i * 4, p.y - 30 + i * 6 - i * 16 + 16);
          ctx.closePath(); ctx.fill();
        }
        break;
      }
      case 'palm': {
        ctx.fillStyle = 'rgba(0,0,0,.12)';
        ctx.beginPath(); ctx.ellipse(p.x + 20, p.y, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#9c6b3f'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + 16, p.y - 50, p.x + 6, p.y - 100); ctx.stroke();
        ctx.strokeStyle = '#3f9b4f'; ctx.lineWidth = 7;
        const sway = Math.sin(t * 1.2 + p.x) * 0.08;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + sway;
          ctx.beginPath(); ctx.moveTo(p.x + 6, p.y - 100);
          ctx.quadraticCurveTo(p.x + 6 + Math.cos(a) * 30, p.y - 115 + Math.sin(a) * 12, p.x + 6 + Math.cos(a) * 52, p.y - 90 + Math.sin(a) * 18);
          ctx.stroke();
        }
        break;
      }
      case 'lighthouse': {
        ctx.fillStyle = 'rgba(0,0,0,.15)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 48, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(p.x - 34, p.y); ctx.lineTo(p.x - 22, p.y - 190); ctx.lineTo(p.x + 22, p.y - 190); ctx.lineTo(p.x + 34, p.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e4572e';
        for (let i = 0; i < 3; i++) {
          const y0 = p.y - 30 - i * 60, y1 = y0 - 28;
          const w0 = 34 - (30 + i * 60) * 12 / 190, w1 = 34 - (58 + i * 60) * 12 / 190;
          ctx.beginPath(); ctx.moveTo(p.x - w0, y0); ctx.lineTo(p.x - w1, y1); ctx.lineTo(p.x + w1, y1); ctx.lineTo(p.x + w0, y0); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#ffe9a6'; ctx.fillRect(p.x - 18, p.y - 220, 36, 30);
        ctx.fillStyle = '#334'; ctx.fillRect(p.x - 24, p.y - 194, 48, 6);
        ctx.beginPath(); ctx.moveTo(p.x - 22, p.y - 220); ctx.lineTo(p.x, p.y - 240); ctx.lineTo(p.x + 22, p.y - 220); ctx.fill();
        // 燈光
        const a = t * 0.8;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,240,170,.18)';
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 205);
        ctx.arc(p.x, p.y - 205, 420, a - 0.12, a + 0.12); ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      }
      case 'campfire': {
        const flick = Math.sin(t * 13) * 0.1 + Math.sin(t * 7) * 0.1;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(p.x, p.y - 10, 10, p.x, p.y - 10, 220 + flick * 40);
        glow.addColorStop(0, 'rgba(255,170,80,.45)');
        glow.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(p.x, p.y - 10, 240, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // 石頭圈
        ctx.fillStyle = '#8d8d8d';
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 14, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#6d4426'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x - 18, p.y + 4); ctx.lineTo(p.x + 18, p.y - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x + 18, p.y + 4); ctx.lineTo(p.x - 18, p.y - 6); ctx.stroke();
        // 火焰
        const flames = [['#ff6b35', 26, 46], ['#ffb347', 18, 34], ['#fff1a8', 9, 20]];
        for (const [c, w, h] of flames) {
          const hh = h * (1 + flick);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(p.x - w / 2, p.y - 2);
          ctx.quadraticCurveTo(p.x - w / 2, p.y - hh * 0.6, p.x + Math.sin(t * 9) * 3, p.y - hh);
          ctx.quadraticCurveTo(p.x + w / 2, p.y - hh * 0.6, p.x + w / 2, p.y - 2);
          ctx.closePath(); ctx.fill();
        }
        // 火星
        ctx.fillStyle = 'rgba(255,200,120,.9)';
        for (let i = 0; i < 6; i++) {
          const k = (t * 0.7 + i / 6) % 1;
          ctx.fillRect(p.x + Math.sin(i * 3 + t * 2) * 14, p.y - 40 - k * 70, 2, 2);
        }
        break;
      }
      case 'bench': {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = 'rgba(0,0,0,.12)';
        ctx.beginPath(); ctx.ellipse(0, 4, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b5793f'; ctx.fillRect(-36, -12, 72, 12);
        ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-36, -24, 72, 7);
        ctx.fillRect(-32, 0, 6, 6); ctx.fillRect(26, 0, 6, 6);
        ctx.restore();
        break;
      }
      case 'sign': {
        ctx.fillStyle = '#7b5232'; ctx.fillRect(p.x - 3, p.y - 46, 6, 46);
        ctx.font = 'bold 15px "Noto Sans TC", "PingFang TC", sans-serif';
        const w = ctx.measureText(p.text).width + 20;
        ctx.fillStyle = '#c8955c'; ctx.fillRect(p.x - w / 2, p.y - 72, w, 30);
        ctx.strokeStyle = '#7b5232'; ctx.lineWidth = 3; ctx.strokeRect(p.x - w / 2, p.y - 72, w, 30);
        ctx.fillStyle = '#3b2412'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.text, p.x, p.y - 57);
        break;
      }
    }
  }

  window.World = {
    W, H, SPAWN, CAMPFIRE, props, walkable, drawOcean, drawProp,
    get background() { if (!bg) buildBackground(); return bg; },
  };
})();
