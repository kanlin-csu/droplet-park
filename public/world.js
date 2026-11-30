// 小水滴樂園地圖（點陣台北版）
// 邏輯用「世界座標」(4125x4358，往西北多畫了淡水)；畫圖時除以 S 變成點陣格
(function () {
  const S = 3; // 1 點陣格 = 3 世界單位
  const W = 4125, H = 4358; // 1 度經度 = 18750、1 度緯度 ≈ 18947 世界單位
  const AW = W / S, AH = Math.ceil(H / S);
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
    // ---- 淡水紅毛城（紅磚堡壘、白色城垛） ----
    SPR.tamsui = sprite(54, 46, 27, 43, (px, rect) => {
      rect(2, 42, 50, 3, 'rgba(0,0,0,.18)');
      rect(6, 12, 42, 31, '#b5432f');
      for (let y = 13; y < 43; y += 3) for (let x = 6 + ((y / 3) % 2) * 2; x < 48; x += 4) px(x, y, '#9a3624');
      for (let x = 6; x < 48; x += 6) rect(x, 8, 4, 4, '#b5432f');   // 城垛
      rect(6, 12, 42, 1, '#f4ede0'); rect(6, 26, 42, 1, '#f4ede0');
      for (const x of [12, 24, 36]) { rect(x, 16, 5, 7, '#3b2a22'); rect(x, 30, 5, 7, '#3b2a22'); rect(x, 15, 5, 1, '#f4ede0'); rect(x, 29, 5, 1, '#f4ede0'); }
      rect(23, 36, 8, 7, '#3b2a22');
      rect(40, 0, 1, 9, '#555'); rect(41, 0, 7, 4, '#2f80c2'); // 旗子
    });
    // ---- 淡水大橋的橋塔（白色細長單塔） ----
    SPR.pylon = sprite(16, 104, 8, 100, (px, rect) => {
      rect(2, 98, 12, 3, 'rgba(0,0,0,.2)');
      rect(5, 4, 6, 94, '#8a96a0'); rect(6, 4, 4, 94, '#eef2f5'); rect(9, 4, 1, 94, '#c3ccd3');
      rect(5, 0, 6, 5, '#dfe5ea'); px(7, 0, '#ff3b3b'); px(8, 0, '#ff3b3b');
      rect(4, 86, 8, 2, '#c3ccd3');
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

  // ===== 台北地圖配置（簡化版，方位跟真實台北一樣：上北下南、西邊淡水河） =====
  // 真實經緯度換成遊戲座標：經度 121.40～121.62 → x 0～W，緯度 25.19～24.96 → y 0～H
  const G = (lon, lat) => [Math.round((lon - 121.40) * 18750), Math.round((25.19 - lat) * (3600 / 0.19))];
  const P = (lon, lat) => { const [x, y] = G(lon, lat); return { x, y }; };
  const geoLine = (pts) => pts.map(([lon, lat]) => G(lon, lat));

  // ---- 幾何小工具 ----
  function segDist(x, y, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k);
  }
  function polyDist(x, y, pts) {
    let d = Infinity;
    for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(x, y, pts[i], pts[i + 1]));
    return d;
  }
  function measure(line) {
    line.segs = []; line.len = 0;
    for (let i = 0; i < line.pts.length - 1; i++) {
      const a = line.pts[i], b = line.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      line.segs.push({ a, b, l, s: line.len });
      line.len += l;
    }
    return line;
  }
  // 沿著線走 s 距離的位置，順便回傳法線方向
  function pointAt(line, s) {
    for (const g of line.segs) {
      if (s <= g.s + g.l) {
        const k = g.l ? (s - g.s) / g.l : 0, ux = (g.b[0] - g.a[0]) / (g.l || 1), uy = (g.b[1] - g.a[1]) / (g.l || 1);
        return [g.a[0] + (g.b[0] - g.a[0]) * k, g.a[1] + (g.b[1] - g.a[1]) * k, -uy, ux];
      }
    }
    const e = line.pts[line.pts.length - 1];
    return [e[0], e[1], 0, 0];
  }

  // ---- 河流（中心線，w 是半寬；flow 是流動方向：-1 往陣列前面流） ----
  const WEST = geoLine([ // 淡水河＋新店溪，西邊是新北市（最前面是淡水河口）
    [121.395, 25.173], [121.420, 25.166], [121.437, 25.1605], [121.447, 25.148], [121.452, 25.128], [121.470, 25.118], [121.482, 25.106], [121.492, 25.094], [121.500, 25.080],
    [121.506, 25.066], [121.506, 25.052], [121.501, 25.040], [121.497, 25.030], [121.502, 25.019],
    [121.513, 25.010], [121.527, 25.005], [121.537, 24.998], [121.543, 24.986], [121.546, 24.972], [121.543, 24.950],
  ]);
  const RIVERS = [
    { name: '淡水河', pts: WEST, w: 48, flow: -1 },
    { name: '基隆河', w: 30, flow: 1, pts: geoLine([
      [121.625, 25.057], [121.605, 25.055], [121.588, 25.058], [121.575, 25.066], [121.565, 25.075],
      [121.552, 25.081], [121.540, 25.0825], [121.530, 25.0775], [121.518, 25.0745], [121.507, 25.080], [121.497, 25.089], [121.492, 25.094],
    ]) },
    { name: '景美溪', w: 18, flow: -1, pts: geoLine([
      [121.541, 24.993], [121.555, 24.990], [121.570, 24.9875], [121.585, 24.990], [121.600, 24.985], [121.625, 24.980],
    ]) },
  ].map(measure);
  function westX(y) { // 淡水河中心線在這個高度的 x（北邊超出河道範圍就沒有對岸）
    if (y < WEST[0][1]) return -Infinity;
    for (let i = 0; i < WEST.length - 1; i++) {
      const a = WEST[i], b = WEST[i + 1];
      if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * ((y - a[1]) / ((b[1] - a[1]) || 1));
    }
    return WEST[WEST.length - 1][0];
  }
  const inWater = (x, y, pad = 0) => RIVERS.some((r) => polyDist(x, y, r.pts) < r.w + pad);
  const westBank = (x, y) => x < westX(y);

  // ---- 山區（深綠、很多松樹，可以走） ----
  const HILLS = [
    { ...P(121.545, 25.153), rx: 1250, ry: 560 }, // 陽明山
    { ...P(121.602, 25.100), rx: 430, ry: 300 },  // 內湖山區
    { ...P(121.594, 25.022), rx: 210, ry: 290 },  // 四獸山（象山）
    { ...P(121.616, 25.005), rx: 300, ry: 430 },  // 南港山
    { ...P(121.585, 24.960), rx: 720, ry: 270 },  // 貓空山區
    { ...P(121.531, 25.0895), rx: 180, ry: 70 },  // 劍潭山（圓山）
    { ...P(121.470, 25.180), rx: 420, ry: 150 },  // 淡水後山（往三芝）
  ];
  const inHill = (x, y, k = 1) => HILLS.some((h) => ((x - h.x) / h.rx) ** 2 + ((y - h.y) / h.ry) ** 2 < k);

  // ---- 道路（簡化的幹道） ----
  const ROAD_W = 60;
  const ROADS = [
    geoLine([[121.5055, 25.0435], [121.625, 25.0435]]),               // 忠孝東西路
    geoLine([[121.5090, 25.0625], [121.578, 25.0625]]),               // 民權東西路
    geoLine([[121.5225, 25.106], [121.5225, 25.014]]),                // 中山北路～新生南路
    geoLine([[121.5515, 25.0625], [121.5515, 25.021]]),               // 敦化南北路（往東挪一點，留位置給大安森林公園）
    geoLine([[121.5225, 25.106], [121.512, 25.118], [121.503, 25.130]]), // 往北投
    geoLine([[121.5225, 25.014], [121.540, 25.012], [121.556, 25.003], [121.582, 25.0005]]), // 往木柵、動物園
    geoLine([[121.582, 25.0005], [121.582, 24.981]]),                 // 過景美溪的橋，上山到貓空纜車
    // 多幾座橋（筆直南北向，直直往下走就過得去）
    geoLine([[121.545, 25.0765], [121.545, 25.090]]),                 // 大直橋（基隆河）
    geoLine([[121.592, 25.050], [121.592, 25.066]]),                  // 成美橋（基隆河）
    geoLine([[121.612, 25.049], [121.612, 25.064]]),                  // 南湖大橋（基隆河）
    geoLine([[121.567, 24.997], [121.567, 24.981]]),                  // 道南橋（景美溪，政大）
    geoLine([[121.603, 24.995], [121.603, 24.978]]),                  // 寶橋（景美溪）
    geoLine([[121.503, 25.130], [121.480, 25.140], [121.462, 25.158], [121.449, 25.1685], [121.430, 25.1735]]), // 往淡水（沿著捷運淡水線）
    geoLine([[121.421, 25.145], [121.421, 25.180]]),                  // 淡水大橋（河口，往八里）
  ];
  const onRoad = (x, y, pad = 0) => ROADS.some((r) => polyDist(x, y, r) < ROAD_W / 2 + pad);

  // ---- 地標（真實位置附近，稍微挪開避免跟路、河重疊） ----
  const CAMPFIRE = P(121.537, 25.029);   // 大安森林公園
  const SPAWN = P(121.537, 25.0165);
  const PLACES = {
    tw101: P(121.5645, 25.0315),
    elephant: P(121.5805, 25.0265),
    grand: P(121.5305, 25.0865),
    redhouse: P(121.5135, 25.0385),
    maokong: P(121.580, 24.975),
    tamsui: P(121.4335, 25.1785),  // 紅毛城
    campfire: CAMPFIRE,
    spawn: SPAWN,
  };
  const RIVER_Y = G(121.5, 25.0565)[1]; // 大稻埕碼頭
  const BANK = westX(RIVER_Y) + 48;          // 河的東岸
  const PIER = { x0: BANK - 110, x1: BANK + 12, y0: RIVER_Y - 24, y1: RIVER_Y + 24 };
  PLACES.pier = { x: PIER.x0 + 30, y: RIVER_Y };
  // 淡水渡船頭：從北岸伸進河裡
  const TX = G(121.4405, 0)[0];
  let TB = G(0, 25.17)[1]; // 從岸上往南找到河邊
  while (!inWater(TX, TB + 6, 0)) TB += 3;
  const TPIER = { x0: TX - 24, x1: TX + 24, y0: TB - 12, y1: TB + 96 };
  PLACES.tamsuiPier = { x: TX, y: TB - 30 };
  const PIERS = [PIER, TPIER];
  // 船停的位置（碼頭盡頭旁邊的水面）
  const DOCKS = { dadaocheng: { x: PIER.x0 + 16, y: PIER.y0 - 34 }, tamsui: { x: TX, y: TPIER.y1 + 30 } };
  // 跑步、騎車的路線用：路口和河岸
  const CROSS = {
    zhongxiaoW: P(121.5225, 25.0435), zhongxiaoE: P(121.5515, 25.0435),
    minquanW: P(121.5225, 25.0625), minquanE: P(121.5515, 25.0625),
    shilin: P(121.5225, 25.100), beitou: P(121.503, 25.130),
    gongguan: P(121.5225, 25.014), zoo: P(121.582, 25.0005),
  };
  // 河岸步道（淡水河東岸，從社子到公館）
  const RIVERSIDE = [];
  for (let y = G(0, 25.072)[1]; y <= G(0, 25.016)[1]; y += 60) {
    let x = westX(y) + 48;
    while (inWater(x, y, 26)) x += 6;
    RIVERSIDE.push([Math.round(x + 8), y]);
  }

  // 松山機場：跑道東西向，北邊基隆河、南邊民權東路
  const [RWX0, RWY] = G(121.538, 25.0697), [RWX1] = G(121.566, 25.0697);
  const AIRPORT = { x0: RWX0 - 220, x1: RWX1 + 70, y0: RWY - 90, y1: RWY + 110, rx0: RWX0, rx1: RWX1, ry: RWY };
  const inAirport = (x, y, pad = 0) => x > AIRPORT.x0 - pad && x < AIRPORT.x1 + pad && y > AIRPORT.y0 - pad && y < AIRPORT.y1 + pad;

  // 行政區、地名（地上的大字）
  const AREAS = [
    ['北投', 121.497, 25.137], ['士林', 121.535, 25.103], ['陽明山', 121.555, 25.140], ['內湖', 121.590, 25.077],
    ['中山', 121.535, 25.0555], ['大同', 121.514, 25.058], ['松山', 121.565, 25.052], ['南港', 121.607, 25.048],
    ['萬華', 121.503, 25.026], ['中正', 121.514, 25.031], ['大安', 121.543, 25.019], ['信義', 121.567, 25.040],
    ['文山', 121.563, 24.993], ['新北市', 121.475, 25.050], ['新北市', 121.505, 24.985],
    ['松山機場', 121.552, 25.0705], ['社子島', 121.503, 25.108], ['台北車站', 121.517, 25.049],
    ['淡水', 121.452, 25.181], ['八里', 121.428, 25.1425], ['淡水大橋', 121.4115, 25.183], ['關渡', 121.470, 25.128],
  ].map(([name, lon, lat]) => ({ name, ...P(lon, lat) }));

  const props = [];
  const box = (x, y, w, h) => [x - w / 2, y - h, x + w / 2, y]; // 以腳底中心定義碰撞框
  const L = PLACES;
  props.push({ type: 'tw101', ...L.tw101, label: '台北 101', box: box(L.tw101.x, L.tw101.y, 90, 40) });
  props.push({ type: 'elephant', ...L.elephant, label: '象山', box: box(L.elephant.x, L.elephant.y, 300, 60) });
  props.push({ type: 'grand', ...L.grand, label: '圓山大飯店', box: box(L.grand.x, L.grand.y, 210, 50) });
  props.push({ type: 'redhouse', ...L.redhouse, label: '西門紅樓', box: box(L.redhouse.x, L.redhouse.y, 150, 40) });
  props.push({ type: 'maokong', ...L.maokong, label: '貓空纜車', box: box(L.maokong.x, L.maokong.y, 330, 70) });
  props.push({ type: 'dadaocheng', x: BANK + 40, y: PIER.y1 + 30, label: '大稻埕碼頭' });
  props.push({ type: 'tamsui', ...L.tamsui, label: '淡水紅毛城', box: box(L.tamsui.x, L.tamsui.y, 150, 40) });
  props.push({ type: 'dadaocheng', x: TX + 50, y: TB - 6, label: '淡水渡船頭' });
  { // 淡水大橋：單塔斜張橋，塔在河中間
    const [bx] = G(121.421, 0);
    let by = G(0, 25.175)[1];
    while (by < H && !inWater(bx, by, -30)) by += 3;
    props.push({ type: 'pylon', x: bx, y: by + 30, r: 0 });
  }
  props.push({ type: 'campfire', x: CAMPFIRE.x, y: CAMPFIRE.y, r: 34, label: '大安森林公園・取暖營火', labelDy: 175 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    props.push({ type: 'bench', x: CAMPFIRE.x + Math.cos(a) * 150, y: CAMPFIRE.y + Math.sin(a) * 105, r: 0 });
  }

  const nearLandmark = (x, y, pad) => props.some((p) => p.box && x > p.box[0] - pad && x < p.box[2] + pad && y > p.box[1] - pad - 200 && y < p.box[3] + pad + 100);
  const inPark = (x, y) => Math.hypot((x - CAMPFIRE.x) / 250, (y - CAMPFIRE.y) / 225) < 1;
  const solidGround = (x, y, pad) => x > 30 && x < W - 30 && y > 80 && y < H - 30 && !westBank(x, y) && !inWater(x, y, pad);

  // 大安森林公園的樹（圍成一圈，南邊留入口）
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = CAMPFIRE.x + Math.cos(a) * (215 + rand() * 20), y = CAMPFIRE.y + Math.sin(a) * (185 + rand() * 25);
    if (Math.abs(x - CAMPFIRE.x) < 60 && y > CAMPFIRE.y) continue;
    if (onRoad(x, y, 10)) continue;
    props.push({ type: (rand() > 0.4 ? 'tree' : 'pine') + Math.floor(rand() * 3), x, y, r: 22 });
  }
  // 山上的松樹
  for (let i = 0; i < 3600 && props.filter((p) => p.hill).length < 210; i++) {
    const x = rand() * W, y = rand() * H;
    if (!inHill(x, y, 0.85) || !solidGround(x, y, 30) || onRoad(x, y, 30) || nearLandmark(x, y, 130)) continue;
    if (props.some((p) => p.hill && Math.abs(p.x - x) < 70 && Math.abs(p.y - y) < 60)) continue;
    props.push({ type: (rand() > 0.3 ? 'pine' : 'tree') + Math.floor(rand() * 3), x, y, r: 18, hill: true });
  }
  // 市區的房子：越靠近市中心越密
  const DOWNTOWN = P(121.530, 25.045);
  for (let i = 0; i < 30000 && props.filter((p) => p.type === 'house').length < 140; i++) {
    const x = rand() * W, y = rand() * H;
    if (rand() > Math.exp(-Math.hypot(x - DOWNTOWN.x, y - DOWNTOWN.y) / 1500)) continue;
    if (!solidGround(x, y, 60) || inHill(x, y) || onRoad(x, y, 45) || nearLandmark(x, y, 110) || inPark(x, y) || inAirport(x, y, 70)) continue;
    if (polyDist(x, y, WEST) < 48 + 140) continue; // 河岸步道留給散步的人
    if (Math.hypot(x - SPAWN.x, y - SPAWN.y) < 160 || (y > PIER.y0 - 120 && y < PIER.y1 + 120 && x < BANK + 200)) continue;
    if (Math.abs(x - TX) < 160 && y > TB - 200 && y < TB + 40) continue; // 淡水渡船頭前面留空
    if (props.some((p) => p.type === 'house' && Math.abs(p.x - x) < 125 && Math.abs(p.y - y) < 120)) continue;
    props.push({ type: 'house', variant: Math.floor(rand() * 6), x, y, box: box(x, y, 90, 30) });
  }
  // 行道樹
  for (const r of ROADS) {
    const line = measure({ pts: r });
    for (let s = 60; s < line.len; s += 170) {
      const [cx, cy, nx, ny] = pointAt(line, s);
      for (const side of [-1, 1]) {
        const x = cx + nx * side * (ROAD_W / 2 + 24), y = cy + ny * side * (ROAD_W / 2 + 24) + (ny * side > 0.5 ? 12 : 0);
        if (!solidGround(x, y, 30) || onRoad(x, y, 22) || nearLandmark(x, y, 40) || inPark(x, y) || inHill(x, y) || inAirport(x, y, 10)) continue;
        if (Math.hypot(x - SPAWN.x, y - SPAWN.y) < 90) continue;
        if (polyDist(x, y, WEST) < 48 + 100) continue;
        props.push({ type: 'tree' + Math.floor(rand() * 3), x, y, r: 16, small: true });
      }
    }
  }
  props.push({ type: 'sign', x: SPAWN.x + 90, y: SPAWN.y - 20, text: '小水滴樂園', r: 0 });

  function onPier(x, y) { return PIERS.some((q) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1); }
  function walkable(x, y) {
    if (x < 20 || x > W - 20 || y < 60 || y > H - 15) return false;
    if (!onPier(x, y)) {
      if (westBank(x, y) && !onRoad(x, y)) return false;
      if (inWater(x, y, 12) && !onRoad(x, y, -8)) return false; // 橋上可以走
    }
    for (const p of props) {
      if (p.r && Math.abs(p.x - x) < 60 && Math.hypot(x - p.x, (y - p.y) * 1.6) < p.r) return false;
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
    // 幾個固定位置：碼頭盡頭、象山腳、101 旁、紅樓前、圓山
    const fixed = [[PIER.x0 + 25, RIVER_Y + 6], [L.elephant.x - 120, L.elephant.y + 45], [L.tw101.x - 80, L.tw101.y + 50],
      [L.redhouse.x - 95, L.redhouse.y + 45], [L.grand.x, L.grand.y + 60], [L.maokong.x - 60, L.maokong.y + 60]];
    for (const [x, y] of fixed) if (chests.length < n && walkable(x, y)) chests.push({ i: chests.length, x, y });
    let tries = 0;
    while (chests.length < n && tries++ < 12000) {
      const x = 80 + r2() * (W - 160), y = 120 + r2() * (H - 200);
      if (!walkable(x, y) || !walkable(x, y + 20) || !walkable(x - 30, y) || !walkable(x + 30, y)) continue;
      if (Math.hypot(x - CAMPFIRE.x, y - CAMPFIRE.y) < 220 || Math.hypot(x - SPAWN.x, y - SPAWN.y) < 200) continue;
      if (chests.some((c) => Math.hypot(c.x - x, c.y - y) < 420)) continue;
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
    // 直接寫進像素陣列，比一格一格 fillRect 快很多
    const img = g.createImageData(AW, AH), data = img.data;
    const rgb = new Map();
    const parse = (col) => {
      let v = rgb.get(col);
      if (!v) { const n = parseInt(col.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; rgb.set(col, v); }
      return v;
    };
    const px = (x, y, col) => {
      if (x < 0 || y < 0 || x >= AW || y >= AH) return;
      const v = parse(col), i = (y * AW + x) * 4;
      data[i] = v[0]; data[i + 1] = v[1]; data[i + 2] = v[2]; data[i + 3] = 255;
    };
    const rect = (x, y, w, h, col) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, col); };
    // 線（河、路）附近的每一格，依「到整條線的距離」上色（d 是世界單位）
    // 只跟附近的線段算距離，避免整張地圖每一格都把整條線掃一遍
    const paintLine = (pts, reach, colorAt) => {
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        segs.push({ a, b, x0: Math.min(a[0], b[0]) - reach, x1: Math.max(a[0], b[0]) + reach, y0: Math.min(a[1], b[1]) - reach, y1: Math.max(a[1], b[1]) + reach });
      }
      const done = new Uint8Array(AW * AH);
      for (const sg of segs) {
        const near = segs.filter((o) => o.x0 <= sg.x1 && o.x1 >= sg.x0 && o.y0 <= sg.y1 && o.y1 >= sg.y0);
        for (let y = Math.max(0, A(sg.y0)); y <= Math.min(AH - 1, A(sg.y1)); y++) {
          for (let x = Math.max(0, A(sg.x0)); x <= Math.min(AW - 1, A(sg.x1)); x++) {
            const i = y * AW + x;
            if (done[i]) continue;
            const wx = x * S, wy = y * S;
            let d = Infinity;
            for (const o of near) if (wx >= o.x0 && wx <= o.x1 && wy >= o.y0 && wy <= o.y1) d = Math.min(d, segDist(wx, wy, o.a, o.b));
            if (d >= reach) continue;
            done[i] = 1;
            const c = colorAt(d, x, y);
            if (c) px(x, y, c);
          }
        }
      }
    };
    const water = new Uint8Array(AW * AH); // 記下哪些格子是水，畫橋的時候用

    // 草地
    rect(0, 0, AW, AH, '#6fbf5a');
    for (let i = 0; i < AW * AH * 0.05; i++) px(Math.floor(rand() * AW), Math.floor(rand() * AH), rand() > 0.5 ? '#5fae4c' : '#82cc6b');
    for (let i = 0; i < 1400; i++) {
      const x = Math.floor(rand() * AW), y = Math.floor(rand() * AH);
      px(x, y, '#4f9a3f'); px(x + 2, y, '#4f9a3f'); px(x + 1, y + 1, '#4f9a3f');
    }
    // 山區：深綠
    for (const h of HILLS) {
      for (let y = Math.max(0, A(h.y - h.ry)); y < Math.min(AH, A(h.y + h.ry)); y++) {
        for (let x = Math.max(0, A(h.x - h.rx)); x < Math.min(AW, A(h.x + h.rx)); x++) {
          const d = ((x * S - h.x) / h.rx) ** 2 + ((y * S - h.y) / h.ry) ** 2;
          if (d < 0.92) px(x, y, (x * 7 + y * 13) % 11 ? (d < 0.5 ? '#3f8a3c' : '#4a9642') : '#5aa84a');
          else if (d < 1 && (x + y) % 2) px(x, y, '#4f9a3f');
        }
      }
    }
    // 對岸（新北市）：顏色淡一點，畫一些遠方的房子
    for (let y = 0; y < AH; y++) {
      const wx = westX(y * S);
      if (wx === -Infinity) continue;
      const x1 = Math.min(AW, A(wx));
      for (let x = 0; x < x1; x++) px(x, y, (x * 3 + y * 5) % 13 ? '#86b878' : '#7aad6c');
    }
    for (let i = 0; i < 260; i++) {
      const x = Math.floor(rand() * AW), y = Math.floor(rand() * AH);
      if (x + 14 > A(westX(y * S) - 70)) continue;
      const w = 6 + Math.floor(rand() * 8), h = 5 + Math.floor(rand() * 9);
      rect(x, y - h, w, h, ['#b9c4c9', '#c9bfb0', '#aab7c2'][i % 3]);
      rect(x, y, w, 1, '#73a066');
    }
    // 河岸沙地，再畫水（水會蓋過河岸）
    for (const r of RIVERS) paintLine(r.pts, r.w + 9, (d) => (d >= r.w ? '#d9c9a0' : null));
    for (const r of RIVERS) paintLine(r.pts, r.w, (d, x, y) => {
      if (d >= r.w) return null;
      water[y * AW + x] = 1;
      const k = d / r.w;
      if (k > 0.86) return '#2a9dbf';
      if (k > 0.6) return '#1d7fa3';
      if (k > 0.3) return '#145f80';
      return (x * 5 + y * 3) % 17 ? '#0b4f6c' : '#10577a';
    });
    // 松山機場：修剪過的草地、跑道、滑行道、航廈和塔台
    {
      const ax0 = A(AIRPORT.x0), ax1 = A(AIRPORT.x1), ay0 = A(AIRPORT.y0), ay1 = A(AIRPORT.y1);
      for (let y = ay0; y < ay1; y++) {
        for (let x = ax0; x < ax1; x++) {
          if (water[y * AW + x]) continue;
          px(x, y, Math.floor((x - ax0) / 8) % 2 ? '#7fb26e' : '#88ba76');
        }
      }
      for (let x = ax0; x < ax1; x += 2) { px(x, ay0, '#c9c9c9'); px(x, ay1 - 1, '#c9c9c9'); } // 圍籬
      for (let y = ay0; y < ay1; y += 2) { px(ax0, y, '#c9c9c9'); px(ax1 - 1, y, '#c9c9c9'); }
      const x0 = A(AIRPORT.rx0), x1 = A(AIRPORT.rx1), ry = A(AIRPORT.ry);
      rect(x0, ry, x1 - x0, 14, '#9ea3a8');
      rect(x0 + 1, ry + 1, x1 - x0 - 2, 12, '#6f747b');
      for (let x = x0 + 10; x < x1 - 10; x += 10) rect(x, ry + 6, 5, 1, '#f2f2f2'); // 中線
      for (let i = 0; i < 5; i++) { rect(x0 + 3, ry + 2 + i * 2, 4, 1, '#f2f2f2'); rect(x1 - 7, ry + 2 + i * 2, 4, 1, '#f2f2f2'); } // 斑馬線
      for (let x = x0; x < x1; x += 6) { px(x, ry - 1, '#ffd54f'); px(x, ry + 14, '#ffd54f'); } // 跑道燈
      const ty = ry + 22; // 滑行道
      rect(x0 + 20, ty, x1 - x0 - 40, 5, '#8a8f96');
      for (let x = x0 + 24; x < x1 - 24; x += 6) px(x, ty + 2, '#ffd54f');
      rect(x0 + 20, ry + 14, 5, 8, '#8a8f96'); rect(x1 - 25, ry + 14, 5, 8, '#8a8f96');
      // 航廈（跑道西邊）
      const bx = x0 - 64, by = ry - 6;
      rect(bx + 56, ty, x0 + 20 - bx - 56, 5, '#8a8f96');
      rect(bx, by, 56, 3, '#5d6670');
      rect(bx, by + 3, 56, 18, '#e9edf0');
      for (let x = bx + 3; x < bx + 54; x += 4) rect(x, by + 6, 2, 9, '#6fa8d6');
      rect(bx, by + 21, 56, 1, '#8a9096');
      // 塔台
      const cx = bx - 12;
      rect(cx, by - 6, 6, 27, '#d8dde2'); rect(cx - 2, by - 12, 10, 6, '#4a6b80'); rect(cx - 3, by - 13, 12, 1, '#2d3e4a');
      px(cx + 2, by - 15, '#ff3b3b');
    }
    // 道路（過河的地方就是橋）
    for (const r of ROADS) paintLine(r, ROAD_W / 2 + 4, (d, x, y) => {
      if (d >= ROAD_W / 2 + 4) return null;
      const wet = water[y * AW + x];
      if (d >= ROAD_W / 2) return wet ? '#5b3a24' : '#c9c4b8'; // 橋的欄杆 / 人行道
      return wet ? '#8a8f96' : '#6b6f78';
    });
    for (const r of ROADS) {
      const line = measure({ pts: r });
      for (let s = 0; s < line.len; s += 24) {
        const [x, y, nx, ny] = pointAt(line, s);
        if (Math.abs(nx) > Math.abs(ny)) rect(A(x), A(y), 1, 4, '#f2e6a0'); else rect(A(x), A(y), 4, 1, '#f2e6a0');
      }
    }
    // 大安森林公園：草皮、步道、營火廣場
    const pcx = A(CAMPFIRE.x), pcy = A(CAMPFIRE.y);
    for (let y = -74; y <= 74; y++) for (let x = -80; x <= 80; x++) {
      const d = (x * x) / (80 * 80) + (y * y) / (74 * 74);
      if (d <= 1 && (x * 7 + y * 3) % 5 === 0) px(pcx + x, pcy + y, '#7fd06a');
    }
    for (let y = pcy + 40; y < A(SPAWN.y) + 10; y++) for (let x = -8; x <= 8; x++) px(pcx + x, y, (x + y) % 7 ? '#e6cb93' : '#d8b97c');
    for (let y = -44; y <= 44; y++) for (let x = -60; x <= 60; x++) {
      const d = (x * x) / (60 * 60) + (y * y) / (44 * 44);
      if (d <= 1) px(pcx + x, pcy + y, d > 0.93 ? '#cfae6e' : ((x + y) % 9 ? '#ead39f' : '#dfc48b'));
    }
    // 小花
    for (let i = 0; i < 700; i++) {
      const x = Math.floor(rand() * AW), y = Math.floor(rand() * AH);
      const wx = x * S, wy = y * S;
      if (!solidGround(wx, wy, 20) || inHill(wx, wy) || onRoad(wx, wy, 15) || Math.hypot(x - pcx, (y - pcy) * 1.4) < 70) continue;
      const c = ['#ff8fab', '#ffd166', '#ffffff', '#cdb4db', '#ff9f68'][Math.floor(rand() * 5)];
      px(x, y, c); px(x - 1, y, c); px(x + 1, y, c); px(x, y - 1, c); px(x, y + 1, '#3f8a35');
    }
    g.putImageData(img, 0, 0);
  }

  // ===== 河面動畫：洋流光點順著河往下游流 =====
  function drawWater(ctx, t, ay0, ay1) {
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const r of RIVERS) {
      const n = Math.round(r.len / 45);
      for (let i = 0; i < n; i++) {
        const v = 30 + (i % 5) * 10;
        const s = (((i * 97.3 + r.flow * t * v) % r.len) + r.len) % r.len;
        const [x, y, nx, ny] = pointAt(r, s);
        const off = (((i * 37) % 100) / 100 - 0.5) * r.w * 1.3;
        const ay = A(y + ny * off);
        if (ay < ay0 - 4 || ay > ay1 + 4) continue;
        ctx.fillRect(A(x + nx * off), ay, 2, 1);
      }
    }
    // 碼頭（大稻埕橫的、淡水直的）
    for (const q of PIERS) {
      const x0 = A(q.x0), x1 = A(q.x1), y0 = A(q.y0), y1 = A(q.y1);
      if (y1 < ay0 || y0 > ay1) continue;
      const tall = y1 - y0 > x1 - x0;
      ctx.fillStyle = '#6b4429';
      if (tall) for (let y = y0; y < y1; y += 12) { ctx.fillRect(x0 - 2, y, 3, 3); ctx.fillRect(x1 - 1, y, 3, 3); }
      else for (let x = x0; x < x1; x += 12) { ctx.fillRect(x, y0 - 2, 3, 3); ctx.fillRect(x, y1 - 1, 3, 3); }
      if (tall) {
        for (let y = y0; y < y1; y++) {
          ctx.fillStyle = (y - y0) % 3 === 2 ? '#7a5235' : (Math.floor((y - y0) / 3) % 2 ? '#a0704c' : '#b07f58');
          ctx.fillRect(x0, y, x1 - x0, 1);
        }
        continue;
      }
      for (let x = x0; x < x1; x++) {
        ctx.fillStyle = Math.floor((x - x0) / 3) % 2 ? '#a0704c' : '#b07f58';
        ctx.fillRect(x, y0, 1, y1 - y0);
        if ((x - x0) % 3 === 2) { ctx.fillStyle = '#7a5235'; ctx.fillRect(x, y0, 1, y1 - y0); }
      }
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
    if (p.type === 'pylon') drawCables(ctx, p);
  }

  // 淡水大橋的斜張鋼索：從塔頂拉到南北兩邊的橋面
  function drawCables(ctx, p) {
    const cx = A(p.x), top = A(p.y) - 96, deck = A(p.y) - 10;
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 1; i <= 7; i++) {
      for (const dir of [-1, 1]) {
        const ex = cx + dir * 10, ey = deck - 2 + (i - 4) * 12;
        const n = Math.max(Math.abs(ey - (top + 4 + i * 2)), 1);
        for (let k = 0; k <= n; k++) {
          const y = Math.round(top + 4 + i * 2 + ((ey - (top + 4 + i * 2)) * k) / n);
          ctx.fillRect(Math.round(cx + ((ex - cx) * k) / n), y, 1, 1);
        }
      }
    }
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

  window.World = { inWater, AIRPORT, DOCKS, PIERS, westX,
    S, W, H, AW, AH, SPAWN, CAMPFIRE, PLACES, CROSS, RIVERSIDE, AREAS, HILLS, RIVERS, ROADS, G,
    props, chests, placeChests, walkable, drawWater, drawProp, drawChest, propHeight, A,
    get background() {
      if (!bg) { const t0 = performance.now(); buildBackground(); this.buildMs = Math.round(performance.now() - t0); }
      return bg;
    },
  };
})();
