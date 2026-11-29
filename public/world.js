// 小水滴樂園地圖（點陣台北版）
// 邏輯用「世界座標」(3000x2000)；畫圖時除以 S 變成點陣格
(function () {
  const S = 3; // 1 點陣格 = 3 世界單位
  const W = 3000, H = 2000;
  const AW = W / S, AH = Math.ceil(H / S);
  const SPAWN = { x: 1600, y: 1560 };
  const CAMPFIRE = { x: 1600, y: 1050 }; // 大安森林公園
  const A = (v) => Math.round(v / S);

  let seed = 20261129;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  // ===== 小工具：用點陣畫精靈圖 =====
  function sprite(w, h, ax, ay, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const rect = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
    fn(px, rect, g);
    c.ax = ax; c.ay = ay; // 錨點（腳底）
    return c;
  }
  function disc(px, cx, cy, r, col, ry = r) {
    for (let y = -ry; y <= ry; y++) for (let x = -r; x <= r; x++) {
      if ((x * x) / (r * r) + (y * y) / (ry * ry) <= 1) px(cx + x, cy + y, col);
    }
  }
  function shadow(rect, cx, cy, w) {
    rect(cx - w, cy, w * 2, 2, 'rgba(0,0,0,.18)');
    rect(cx - w + 2, cy + 2, w * 2 - 4, 1, 'rgba(0,0,0,.18)');
  }

  const SPR = {};
  function buildSprites() {
    for (const hue of [0, 1, 2]) {
      const g1 = ['#2f7d3b', '#3a8f45', '#2b6f45'][hue], g2 = ['#4caf50', '#5cbf5f', '#3f9d6a'][hue], g3 = ['#8bd96b', '#9be37a', '#7fd4a0'][hue];
      SPR['tree' + hue] = sprite(28, 36, 14, 33, (px, rect) => {
        shadow(rect, 14, 32, 10);
        rect(12, 20, 4, 13, '#7b5232'); rect(12, 20, 1, 13, '#5e3d22');
        disc(px, 14, 12, 11, '#1f5a2a');
        disc(px, 14, 12, 10, g1);
        disc(px, 12, 10, 7, g2);
        for (let i = 0; i < 9; i++) px(8 + Math.floor(rand() * 8), 5 + Math.floor(rand() * 7), g3);
      });
      SPR['pine' + hue] = sprite(24, 40, 12, 37, (px, rect) => {
        shadow(rect, 12, 36, 8);
        rect(10, 28, 4, 9, '#6b4429');
        const tiers = [[3, 12], [10, 20], [17, 29]];
        tiers.forEach(([top, bot], i) => {
          for (let y = top; y <= bot; y++) {
            const half = Math.round(((y - top) / (bot - top)) * (6 + i * 2)) + 1;
            rect(12 - half, y, half * 2, 1, ['#2b6f45', '#2f7d4f', '#358a58'][i]);
            px(12 - half, y, '#1d4d30');
            px(12 + half - 1, y, '#1d4d30');
          }
        });
        px(12, 2, '#2b6f45');
      });
    }
    // ---- 台北 101 ----
    SPR.tw101 = sprite(40, 190, 20, 186, (px, rect) => {
      rect(2, 185, 36, 3, 'rgba(0,0,0,.18)');
      rect(4, 170, 32, 16, '#3d6f6b'); rect(5, 171, 30, 14, '#6fb3aa');
      for (let x = 7; x < 34; x += 4) rect(x, 173, 2, 10, '#2f5754');
      // 八節「竹節」
      for (let k = 0; k < 8; k++) {
        const top = 40 + k * 16;
        for (let y = 0; y < 16; y++) {
          const half = Math.round(8 + (y / 15) * -2 + (15 - y) / 15 * 0) + Math.round((15 - y) * 0.15);
          const hw = 10 - Math.round(y * 0.15) + (y < 2 ? 1 : 0);
          rect(20 - hw, top + y, hw * 2, 1, y < 2 ? '#3d7f7a' : (y % 3 ? '#79c0b5' : '#5ba59b'));
          px(20 - hw, top + y, '#2f5754'); px(20 + hw - 1, top + y, '#2f5754');
          px(20 - hw + 2, top + y, '#b9e6dd');
        }
      }
      rect(12, 168, 16, 2, '#2f5754');
      rect(13, 26, 14, 14, '#5ba59b'); rect(14, 27, 3, 12, '#b9e6dd'); rect(13, 26, 14, 1, '#2f5754');
      rect(16, 18, 8, 8, '#79c0b5'); rect(16, 18, 8, 1, '#2f5754');
      rect(19, 2, 2, 16, '#9aa7a6'); rect(19, 0, 2, 2, '#ff5d5d');
    });
    // ---- 象山 ----
    SPR.elephant = sprite(130, 70, 65, 66, (px, rect) => {
      rect(10, 65, 110, 3, 'rgba(0,0,0,.15)');
      for (let x = 0; x < 130; x++) {
        const h = Math.round(62 * Math.exp(-(((x - 58) / 34) ** 2)) + 22 * Math.exp(-(((x - 100) / 16) ** 2)));
        for (let y = 66 - h; y < 66; y++) {
          const d = y - (66 - h);
          px(x, y, d < 2 ? '#2b6f45' : ((x * 3 + y * 5) % 17 === 0 ? '#5cbf5f' : (x < 58 ? '#3a8f45' : '#33803f')));
        }
      }
      // 登山步道
      for (let y = 20; y < 66; y++) px(58 + Math.round(Math.sin(y / 4) * 6), y, '#d8b97c');
      rect(52, 8, 10, 4, '#9a9a9a'); rect(54, 6, 4, 2, '#b5b5b5'); // 六巨石
    });
    // ---- 圓山大飯店 ----
    SPR.grand = sprite(84, 60, 42, 56, (px, rect) => {
      rect(2, 55, 80, 3, 'rgba(0,0,0,.18)');
      rect(4, 48, 76, 7, '#e9e2d0'); rect(4, 48, 76, 1, '#fff');
      rect(8, 26, 68, 22, '#b8322a');
      for (let x = 10; x < 76; x += 6) rect(x, 28, 2, 20, '#d9473a');
      for (let x = 13; x < 74; x += 6) rect(x, 32, 2, 4, '#f3d9a2');
      // 宮殿式屋頂（上翹的屋簷）
      const roof = (y0, x0, x1, h) => {
        for (let y = 0; y < h; y++) {
          const inset = Math.round((h - y) * 1.2);
          rect(x0 + inset - (y === h - 1 ? 3 : 0), y0 + y, x1 - x0 - inset * 2 + (y === h - 1 ? 6 : 0), 1, y % 2 ? '#e0a030' : '#c98b22');
        }
        px(x0 - 3, y0 + h - 2, '#c98b22'); px(x1 + 2, y0 + h - 2, '#c98b22');
      };
      roof(16, 4, 80, 10);
      rect(24, 12, 36, 4, '#b8322a');
      roof(2, 18, 66, 10);
      rect(40, 0, 4, 2, '#e0a030');
    });
    // ---- 西門紅樓 ----
    SPR.redhouse = sprite(56, 50, 28, 47, (px, rect) => {
      rect(2, 46, 52, 3, 'rgba(0,0,0,.18)');
      rect(6, 18, 44, 28, '#a8432c');
      for (let y = 19; y < 46; y += 3) for (let x = 6 + ((y / 3) % 2) * 2; x < 50; x += 4) px(x, y, '#8c3523');
      rect(6, 18, 44, 2, '#f1e6d2'); rect(6, 30, 44, 1, '#f1e6d2');
      for (let x = 10; x < 48; x += 8) { rect(x, 22, 4, 6, '#3b2a22'); rect(x, 33, 4, 7, '#3b2a22'); px(x + 1, 22, '#f1e6d2'); px(x + 2, 22, '#f1e6d2'); }
      rect(24, 36, 8, 10, '#3b2a22'); rect(25, 35, 6, 1, '#3b2a22');
      // 八角樓屋頂
      for (let y = 0; y < 18; y++) {
        const hw = Math.round(6 + y * 1.2);
        rect(28 - hw, y, hw * 2, 1, y < 3 ? '#555' : (y % 2 ? '#a8432c' : '#bf5236'));
      }
      rect(27, 0, 2, 3, '#333');
    });
    // ---- 貓空纜車的山 ----
    SPR.maokong = sprite(130, 70, 65, 66, (px, rect) => {
      for (let x = 0; x < 130; x++) {
        const h = Math.round(40 + 18 * Math.sin(x / 14) + 10 * Math.sin(x / 5.3));
        for (let y = 66 - h; y < 66; y++) px(x, y, y - (66 - h) < 2 ? '#2b6f45' : ((x + y) % 13 ? '#3f9d6a' : '#2f7d4f'));
      }
      // 茶園
      for (let y = 40; y < 64; y += 4) for (let x = 15; x < 115; x += 3) if ((x * y) % 5) px(x, y, '#7fd4a0');
      for (const tx of [18, 65, 112]) { rect(tx, 20, 2, 40, '#9aa7a6'); rect(tx - 3, 20, 8, 2, '#6d7a79'); }
    });
    // ---- 大稻埕碼頭的燈 ----
    SPR.dadaocheng = sprite(10, 26, 5, 24, (px, rect) => {
      rect(4, 6, 2, 18, '#334'); rect(2, 2, 6, 5, '#334'); rect(3, 3, 4, 3, '#ffe9a6');
    });
    // ---- 一般街區房子（6 種顏色） ----
    const houseCols = [['#f2b5a7', '#c96f5c'], ['#a7c7f2', '#5c7fc9'], ['#f2e2a7', '#c9a55c'], ['#c7f2a7', '#6fa85c'], ['#e2c7f2', '#9a6fc9'], ['#eeeeee', '#8a8a8a']];
    houseCols.forEach(([wall, roofC], v) => {
      const tall = v % 2 === 0;
      const h = tall ? 44 : 30;
      SPR['house' + v] = sprite(34, h + 4, 17, h + 1, (px, rect) => {
        rect(1, h, 32, 3, 'rgba(0,0,0,.15)');
        rect(3, 8, 28, h - 8, wall); rect(3, 8, 1, h - 8, roofC);
        rect(1, 4, 32, 4, roofC); rect(3, 2, 28, 2, roofC);
        for (let y = 12; y < h - 10; y += 8) for (let x = 7; x < 28; x += 7) { rect(x, y, 4, 4, '#4a6fa5'); px(x, y, '#cfe3ff'); }
        rect(14, h - 9, 6, 9, '#6b4429');
        if (v === 5) rect(5, h - 12, 24, 3, '#e4572e'); // 小招牌
      });
    });
    SPR.bench = sprite(28, 12, 14, 10, (px, rect) => {
      rect(2, 9, 24, 2, 'rgba(0,0,0,.15)');
      rect(2, 0, 24, 2, '#8a5a2b');
      rect(2, 4, 24, 3, '#b5793f'); rect(2, 4, 24, 1, '#cf9458');
      rect(3, 7, 2, 3, '#6b4429'); rect(23, 7, 2, 3, '#6b4429');
      rect(4, 2, 1, 2, '#6b4429'); rect(23, 2, 1, 2, '#6b4429');
    });
    SPR.sign = sprite(36, 26, 18, 24, (px, rect) => {
      rect(17, 10, 2, 15, '#6b4429');
      rect(1, 0, 34, 11, '#5e3d22');
      rect(2, 1, 32, 9, '#c8955c');
      rect(2, 1, 32, 1, '#dcae78');
    });
    SPR.chest = sprite(16, 14, 8, 13, (px, rect) => {
      rect(1, 12, 14, 2, 'rgba(0,0,0,.2)');
      rect(1, 3, 14, 9, '#5e3d22');
      rect(2, 4, 12, 7, '#a8692f');
      rect(2, 2, 12, 2, '#5e3d22'); rect(3, 1, 10, 1, '#5e3d22');
      rect(3, 2, 10, 2, '#c88442');
      rect(1, 6, 14, 1, '#e0b04a'); rect(7, 5, 2, 3, '#ffd54f'); px(7, 7, '#5e3d22');
    });
    SPR.chestOpen = sprite(16, 16, 8, 15, (px, rect) => {
      rect(1, 14, 14, 2, 'rgba(0,0,0,.2)');
      rect(1, 7, 14, 7, '#5e3d22');
      rect(2, 8, 12, 5, '#a8692f');
      rect(2, 6, 12, 2, '#ffe9a6');
      rect(1, 0, 14, 5, '#5e3d22'); rect(2, 1, 12, 3, '#7a4a22');
      rect(1, 9, 14, 1, '#e0b04a');
    });
  }

  // ===== 台北地圖配置 =====
  // 西邊淡水河、北邊圓山、東邊 101 與象山、東南貓空、中間大安森林公園（取暖營火）
  const RIVER_Y = 720; // 大稻埕碼頭的位置
  const riverX = (y) => 330 + Math.sin(y / 210) * 40 + Math.sin(y / 77) * 10;
  const PIER = { x0: riverX(RIVER_Y) - 250, x1: riverX(RIVER_Y) + 20, y0: RIVER_Y - 30, y1: RIVER_Y + 30 };
  const ROADS_H = [620, 1420];       // 東西向道路（世界 y）
  const ROADS_V = [1000, 2050];      // 南北向道路（世界 x）
  const ROAD_W = 70;

  const props = [];
  const box = (x, y, w, h) => [x - w / 2, y - h, x + w / 2, y]; // 以腳底中心定義碰撞框
  props.push({ type: 'tw101', x: 2450, y: 1000, label: '台北 101', box: box(2450, 1000, 90, 40) });
  props.push({ type: 'elephant', x: 2850, y: 940, label: '象山', box: box(2850, 940, 300, 60) });
  props.push({ type: 'grand', x: 1150, y: 330, label: '圓山大飯店', box: box(1150, 330, 210, 50) });
  props.push({ type: 'redhouse', x: 650, y: 1060, label: '西門紅樓', box: box(650, 1060, 150, 40) });
  props.push({ type: 'maokong', x: 2550, y: 1900, label: '貓空纜車', box: box(2550, 1900, 330, 70) });
  props.push({ type: 'dadaocheng', x: (PIER.x0 + PIER.x1) / 2, y: PIER.y1 + 40, label: '大稻埕碼頭' });
  props.push({ type: 'campfire', x: CAMPFIRE.x, y: CAMPFIRE.y, r: 34, label: '大安森林公園・取暖營火', labelDy: 200 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    props.push({ type: 'bench', x: CAMPFIRE.x + Math.cos(a) * 150, y: CAMPFIRE.y + Math.sin(a) * 105, r: 0 });
  }

  const onRoad = (x, y, pad = 0) =>
    ROADS_H.some((ry) => Math.abs(y - ry) < ROAD_W / 2 + pad) || ROADS_V.some((rx) => Math.abs(x - rx) < ROAD_W / 2 + pad);
  const nearLandmark = (x, y, pad) => props.some((p) => p.box && x > p.box[0] - pad && x < p.box[2] + pad && y > p.box[1] - pad - 200 && y < p.box[3] + pad);
  const inPark = (x, y) => Math.hypot((x - CAMPFIRE.x) / 380, (y - CAMPFIRE.y) / 300) < 1;

  // 大安森林公園的樹（圍成一圈）
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const x = CAMPFIRE.x + Math.cos(a) * (330 + rand() * 40), y = CAMPFIRE.y + Math.sin(a) * (250 + rand() * 30);
    if (Math.abs(x - CAMPFIRE.x) < 60 && y > CAMPFIRE.y) continue; // 公園入口
    props.push({ type: (rand() > 0.4 ? 'tree' : 'pine') + Math.floor(rand() * 3), x, y, r: 22 });
  }
  // 街區房子與行道樹
  for (let i = 0; i < 400 && props.filter((p) => p.type === 'house').length < 26; i++) {
    const x = 520 + rand() * (W - 640), y = 200 + rand() * (H - 300);
    if (x < riverX(y) + 120 || onRoad(x, y, 50) || nearLandmark(x, y, 120) || inPark(x, y) || Math.hypot(x - SPAWN.x, y - SPAWN.y) < 200) continue;
    if (props.some((p) => (p.type === 'house') && Math.abs(p.x - x) < 130 && Math.abs(p.y - y) < 130)) continue;
    props.push({ type: 'house', variant: Math.floor(rand() * 6), x, y, box: box(x, y, 90, 30) });
  }
  for (const ry of ROADS_H) for (let x = 520; x < W; x += 170) {
    if (ROADS_V.some((rx) => Math.abs(x - rx) < 110)) continue;
    for (const side of [-1, 1]) {
      const y = ry + side * (ROAD_W / 2 + 22) + (side > 0 ? 20 : 0);
      if (nearLandmark(x, y, 40) || inPark(x, y)) continue;
      props.push({ type: 'tree' + Math.floor(rand() * 3), x, y, r: 16, small: true });
    }
  }
  // 圓山的小丘樹
  for (let i = 0; i < 14; i++) {
    const x = 800 + rand() * 700, y = 120 + rand() * 120;
    if (Math.abs(x - 1150) < 160) continue;
    props.push({ type: 'pine' + Math.floor(rand() * 3), x, y, r: 18 });
  }
  props.push({ type: 'sign', x: SPAWN.x + 90, y: SPAWN.y - 30, text: '小水滴樂園', r: 0 });

  function onPier(x, y) { return x > PIER.x0 && x < PIER.x1 && y > PIER.y0 && y < PIER.y1; }
  function walkable(x, y) {
    if (x < 20 || x > W - 20 || y < 60 || y > H - 15) return false;
    if (x < riverX(y) + 14 && !onPier(x, y)) return false;
    for (const p of props) {
      if (p.r && Math.hypot(x - p.x, (y - p.y) * 1.6) < p.r) return false;
      if (p.box && x > p.box[0] && x < p.box[2] && y > p.box[1] && y < p.box[3]) return false;
    }
    return true;
  }

  // ===== 寶箱：數量跟語錄一樣多，位置固定 =====
  const chests = [];
  function placeChests(n) {
    chests.length = 0;
    let s2 = 1129;
    const r2 = () => ((s2 = (s2 * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    // 幾個固定位置：碼頭盡頭、象山腳、101 旁、紅樓前
    const fixed = [[PIER.x0 + 40, RIVER_Y + 10], [2700, 990], [2380, 1060], [560, 1110], [1150, 420]];
    for (const [x, y] of fixed) if (chests.length < n && walkable(x, y)) chests.push({ i: chests.length, x, y });
    let tries = 0;
    while (chests.length < n && tries++ < 8000) {
      const x = 80 + r2() * (W - 160), y = 120 + r2() * (H - 200);
      if (!walkable(x, y) || !walkable(x, y + 20) || !walkable(x - 30, y) || !walkable(x + 30, y)) continue;
      if (Math.hypot(x - CAMPFIRE.x, y - CAMPFIRE.y) < 220 || Math.hypot(x - SPAWN.x, y - SPAWN.y) < 200) continue;
      if (chests.some((c) => Math.hypot(c.x - x, c.y - y) < 300)) continue;
      chests.push({ i: chests.length, x, y });
    }
  }

  // ===== 靜態背景（點陣） =====
  let bg = null;
  function buildBackground() {
    buildSprites();
    bg = document.createElement('canvas');
    bg.width = AW; bg.height = AH;
    const g = bg.getContext('2d');
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };

    g.fillStyle = '#6fbf5a'; g.fillRect(0, 0, AW, AH);
    for (let i = 0; i < AW * AH * 0.05; i++) px(Math.floor(rand() * AW), Math.floor(rand() * AH), rand() > 0.5 ? '#5fae4c' : '#82cc6b');
    for (let i = 0; i < 700; i++) {
      const x = Math.floor(rand() * AW), y = Math.floor(rand() * AH);
      px(x, y, '#4f9a3f'); px(x + 2, y, '#4f9a3f'); px(x + 1, y + 1, '#4f9a3f');
    }
    // 圓山與南邊山丘（深一點的綠）
    for (let y = 0; y < A(260); y++) for (let x = A(760); x < A(1560); x++) {
      const d = ((x - A(1160)) / A(400)) ** 2 + ((y - A(60)) / A(200)) ** 2;
      if (d < 1 && (x + y) % 3) px(x, y, '#5aa84a');
    }
    // 河岸步道
    for (let y = 0; y < AH; y++) {
      const rx = A(riverX(y * S));
      g.fillStyle = '#d9c9a0'; g.fillRect(rx, y, 6, 1);
      g.fillStyle = '#b8a77c'; g.fillRect(rx + 6, y, 1, 1);
    }
    // 道路
    const road = (x, y, w, h) => {
      g.fillStyle = '#c9c4b8'; g.fillRect(x - 3, y - 3, w + 6, h + 6); // 人行道
      g.fillStyle = '#6b6f78'; g.fillRect(x, y, w, h);
    };
    for (const ry of ROADS_H) road(A(riverX(ry) + 40), A(ry - ROAD_W / 2), AW, A(ROAD_W));
    for (const rx of ROADS_V) road(A(rx - ROAD_W / 2), 0, A(ROAD_W), AH);
    g.fillStyle = '#f2e6a0';
    for (const ry of ROADS_H) for (let x = A(riverX(ry) + 40); x < AW; x += 8) g.fillRect(x, A(ry), 4, 1);
    for (const rx of ROADS_V) for (let y = 0; y < AH; y += 8) g.fillRect(A(rx), y, 1, 4);
    // 斑馬線
    g.fillStyle = '#f5f5f5';
    for (const rx of ROADS_V) for (const ry of ROADS_H) {
      for (let k = -9; k <= 9; k += 3) {
        g.fillRect(A(rx) + k, A(ry - ROAD_W / 2) - 6, 2, 5);
        g.fillRect(A(rx) + k, A(ry + ROAD_W / 2) + 1, 2, 5);
      }
    }
    // 大安森林公園：草皮、步道、營火廣場
    const pcx = A(CAMPFIRE.x), pcy = A(CAMPFIRE.y);
    for (let y = -100; y <= 100; y++) for (let x = -130; x <= 130; x++) {
      const d = (x * x) / (130 * 130) + (y * y) / (100 * 100);
      if (d <= 1 && (x * 7 + y * 3) % 5 === 0) px(pcx + x, pcy + y, '#7fd06a');
    }
    for (let y = pcy + 50; y < A(ROADS_H[1]); y++) for (let x = -8; x <= 8; x++) px(pcx + x, y, (x + y) % 7 ? '#e6cb93' : '#d8b97c');
    for (let y = -57; y <= 57; y++) for (let x = -79; x <= 79; x++) {
      const d = (x * x) / (79 * 79) + (y * y) / (57 * 57);
      if (d <= 1) px(pcx + x, pcy + y, d > 0.93 ? '#cfae6e' : ((x + y) % 9 ? '#ead39f' : '#dfc48b'));
    }
    // 小花
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(rand() * AW), y = Math.floor(rand() * AH);
      const wx = x * S, wy = y * S;
      if (wx < riverX(wy) + 30 || onRoad(wx, wy, 15) || Math.hypot(x - pcx, (y - pcy) * 1.4) < 90) continue;
      const c = ['#ff8fab', '#ffd166', '#ffffff', '#cdb4db', '#ff9f68'][Math.floor(rand() * 5)];
      px(x, y, c); px(x - 1, y, c); px(x + 1, y, c); px(x, y - 1, c); px(x, y + 1, '#3f8a35');
    }
  }

  // ===== 淡水河（每格動畫；洋流光點在河上流動） =====
  function drawWater(ctx, t, ay0, ay1) {
    ay0 = Math.max(0, ay0); ay1 = Math.min(AH, ay1);
    for (let y = ay0; y < ay1; y++) {
      const wy = y * S;
      const rx = A(riverX(wy)) + Math.round(Math.sin(t * 1.5 + wy / 50) * 1.2);
      ctx.fillStyle = '#0b4f6c'; ctx.fillRect(0, y, Math.max(0, rx - 40), 1);
      ctx.fillStyle = '#145f80'; ctx.fillRect(Math.max(0, rx - 40), y, 22, 1);
      ctx.fillStyle = '#1d7fa3'; ctx.fillRect(Math.max(0, rx - 18), y, 12, 1);
      ctx.fillStyle = '#2a9dbf'; ctx.fillRect(Math.max(0, rx - 6), y, 6, 1);
      ctx.fillStyle = '#ffffff';
      if ((y + Math.floor(t * 4)) % 3) ctx.fillRect(rx - 1, y, 1, 1);
    }
    // 洋流光點：往北流
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 40; i++) {
      const by = Math.floor(AH - (((i * 211 + t * (14 + (i % 5) * 5)) % (AH + 20))));
      const bx = Math.floor(((i * 53) % 90) + 5);
      if (by < ay0 - 4 || by > ay1 || bx > A(riverX(by * S)) - 8) continue;
      ctx.fillRect(bx, by, 1, 3);
    }
    // 碼頭
    const x0 = A(PIER.x0), x1 = A(PIER.x1), y0 = A(PIER.y0), y1 = A(PIER.y1);
    ctx.fillStyle = '#6b4429';
    for (let x = x0; x < x1; x += 24) { ctx.fillRect(x, y0 - 2, 5, 3); ctx.fillRect(x, y1 - 1, 5, 3); }
    for (let x = x0; x < x1; x++) {
      ctx.fillStyle = Math.floor((x - x0) / 3) % 2 ? '#a0704c' : '#b07f58';
      ctx.fillRect(x, y0, 1, y1 - y0);
      if ((x - x0) % 3 === 2) { ctx.fillStyle = '#7a5235'; ctx.fillRect(x, y0, 1, y1 - y0); }
    }
  }

  function blit(ctx, spr, wx, wy) {
    ctx.drawImage(spr, A(wx) - spr.ax, A(wy) - spr.ay);
  }

  function spriteFor(p) {
    if (p.type === 'house') return SPR['house' + p.variant];
    return SPR[p.type];
  }

  function drawProp(ctx, p, t) {
    if (p.type === 'campfire') return drawCampfire(ctx, p, t);
    const spr = spriteFor(p);
    if (p.small) ctx.drawImage(spr, A(p.x) - Math.round(spr.ax * 0.75), A(p.y) - Math.round(spr.ay * 0.75), Math.round(spr.width * 0.75), Math.round(spr.height * 0.75));
    else blit(ctx, spr, p.x, p.y);
    if (p.type === 'tw101' && Math.floor(t * 1.5) % 2 === 0) { ctx.fillStyle = '#ff3b3b'; ctx.fillRect(A(p.x) - 1, A(p.y) - 186, 2, 2); }
    if (p.type === 'maokong') drawGondolas(ctx, p, t);
  }

  function drawGondolas(ctx, p, t) {
    const x0 = A(p.x) - 65 + 19, y0 = A(p.y) - 66 + 21, x1 = A(p.x) - 65 + 113, y1 = A(p.y) - 66 + 21;
    ctx.fillStyle = '#334';
    for (let x = x0; x <= x1; x++) ctx.fillRect(x, Math.round(y0 + Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 6), 1, 1);
    const cols = ['#4fc3f7', '#ffd54f', '#ff8a65'];
    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.04 + i / 3) % 1);
      const x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + Math.sin(k * Math.PI) * 6);
      ctx.fillStyle = '#334'; ctx.fillRect(x, y, 1, 3);
      ctx.fillStyle = cols[i]; ctx.fillRect(x - 3, y + 3, 7, 6);
      ctx.fillStyle = '#cfe3ff'; ctx.fillRect(x - 2, y + 4, 5, 2);
    }
  }

  function drawCampfire(ctx, p, t) {
    const cx = A(p.x), cy = A(p.y);
    const f = Math.floor(t * 8) % 3;
    for (const [r, a] of [[70, 0.05], [50, 0.07], [32, 0.09], [18, 0.12]]) {
      ctx.fillStyle = `rgba(255,170,80,${a})`;
      for (let y = -r * 0.7; y <= r * 0.7; y += 1) {
        const half = Math.round(Math.sqrt(Math.max(0, 1 - (y / (r * 0.7)) ** 2)) * r);
        ctx.fillRect(cx - half, Math.round(cy - 4 + y), half * 2, 1);
      }
    }
    ctx.fillStyle = '#8d8d8d';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.fillRect(Math.round(cx + Math.cos(a) * 10) - 2, Math.round(cy + Math.sin(a) * 5) - 1, 4, 3);
    }
    ctx.fillStyle = '#6d4426';
    for (let i = -6; i <= 6; i++) { ctx.fillRect(cx + i, cy - Math.round(i / 3), 1, 2); ctx.fillRect(cx + i, cy + Math.round(i / 3) - 2, 1, 2); }
    const flames = [
      [['#ff6b35', 9, 14], ['#ffb347', 6, 10], ['#fff1a8', 3, 6]],
      [['#ff6b35', 8, 16], ['#ffb347', 5, 11], ['#fff1a8', 3, 7]],
      [['#ff6b35', 9, 13], ['#ffb347', 6, 9], ['#fff1a8', 2, 5]],
    ][f];
    for (const [c, w, h] of flames) {
      ctx.fillStyle = c;
      for (let y = 0; y < h; y++) {
        const half = Math.max(1, Math.round(w * (1 - y / h)));
        ctx.fillRect(cx - half + ((y + f) % 4 === 0 ? 1 : 0), cy - 2 - y, half * 2, 1);
      }
    }
    ctx.fillStyle = '#ffd08a';
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.7 + i / 4) % 1;
      ctx.fillRect(cx + Math.round(Math.sin(i * 3 + t * 2) * 5), Math.round(cy - 16 - k * 22), 1, 1);
    }
  }

  function drawChest(ctx, c, open) {
    blit(ctx, open ? SPR.chestOpen : SPR.chest, c.x, c.y);
  }

  // 物件高度（世界座標），用來判斷要不要畫
  function propHeight(p) {
    const spr = p.type === 'campfire' ? null : spriteFor(p);
    return spr ? spr.height * S : 300;
  }

  window.World = {
    S, W, H, AW, AH, SPAWN, CAMPFIRE, riverX, props, chests, placeChests, walkable, drawWater, drawProp, drawChest, propHeight, A,
    get background() { if (!bg) buildBackground(); return bg; },
  };
})();
