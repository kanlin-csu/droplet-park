// 小水滴角色（點陣版）：同一個代號永遠產生同一滴小水滴
// 所有座標都是「點陣格」，1 格 = 畫面上 3 個像素
(function () {
  function hash(str) {
    let h = 2166136261;
    for (const ch of str) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed || 1;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  const ACCESSORIES = ['none', 'leaf', 'flower', 'beanie', 'scarf', 'star', 'bow', 'headphones'];
  const EYES = ['dot', 'happy', 'sparkle', 'sleepy'];

  function makeLook(name) {
    const r = rng(hash(name.trim() || '小水滴'));
    return {
      hue: Math.floor(r() * 360),
      sat: 55 + Math.floor(r() * 30),
      light: 55 + Math.floor(r() * 12),
      accessory: ACCESSORIES[Math.floor(r() * ACCESSORIES.length)],
      accHue: Math.floor(r() * 360),
      eyes: EYES[Math.floor(r() * EYES.length)],
      blush: r() > 0.3,
    };
  }

  // 小水滴本體 16x18：O 外框、D 暗面、B 本色、L 亮面、W 反光
  const BODY = [
    '.......OO.......',
    '......OLBO......',
    '......OLBO......',
    '.....OLBBBO.....',
    '....OLBBBBBO....',
    '...OLWBBBBBBO...',
    '...OLWBBBBBBO...',
    '..OLLBBBBBBBBO..',
    '..OLBBBBBBBBBO..',
    '.OLBBBBBBBBBBBO.',
    '.OLBBBBBBBBBBBO.',
    '.OBBBBBBBBBBBBO.',
    '.OBBBBBBBBBBBBO.',
    '.ODBBBBBBBBBBDO.',
    '..ODBBBBBBBBDO..',
    '...ODDBBBBDDO...',
    '....OODDDDOO....',
    '......OOOO......',
  ];
  const SW = 20, SH = 24, BX = 2, BY = 5; // 精靈圖大小與本體位置
  const INK = '#1d2b33';

  // ---- 自訂圖片：在瀏覽器裡縮成 20x24、16 色的點陣圖，只傳這串字，不傳原圖 ----
  // 格式：第 1 個字是模式（d = 水滴形、f = 完整圖），後面 480 個字每格一個（0-f 調色盤、. 透明）
  const PAL = ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8',
    '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'];
  const PAL_RGB = PAL.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const PIC_RE = /^[df][0-9a-f.]{480}$/;
  const validPic = (s) => typeof s === 'string' && PIC_RE.test(s);
  function nearest(r, g, b) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < PAL_RGB.length; i++) {
      const [pr, pg, pb] = PAL_RGB[i];
      const d = 2 * (r - pr) ** 2 + 4 * (g - pg) ** 2 + 3 * (b - pb) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best.toString(16);
  }
  function inBody(x, y) { // (x, y) 是精靈圖座標，回傳是否在水滴本體裡（不含外框）
    const row = BODY[y - BY];
    const ch = row && row[x - BX];
    return !!ch && ch !== '.' && ch !== 'O';
  }
  function pixelate(img, mode) {
    // 水滴形：圖片填進水滴本體的範圍；完整圖：整張 20x24
    const box = mode === 'd' ? { x: BX, y: BY, w: 16, h: 18 } : { x: 0, y: 0, w: SW, h: SH };
    const c = document.createElement('canvas');
    c.width = box.w; c.height = box.h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const k = Math.max(box.w / iw, box.h / ih); // 置中裁切，填滿
    const dw = iw * k, dh = ih * k;
    g.drawImage(img, (box.w - dw) / 2, (box.h - dh) / 2, dw, dh);
    const d = g.getImageData(0, 0, box.w, box.h).data;
    let out = mode;
    for (let y = 0; y < SH; y++) {
      for (let x = 0; x < SW; x++) {
        const lx = x - box.x, ly = y - box.y;
        if (lx < 0 || ly < 0 || lx >= box.w || ly >= box.h || (mode === 'd' && !inBody(x, y))) { out += '.'; continue; }
        const i = (ly * box.w + lx) * 4;
        out += d[i + 3] < 128 ? (mode === 'd' ? '7' : '.') : nearest(d[i], d[i + 1], d[i + 2]);
      }
    }
    return out;
  }
  function drawPic(g, px, pic, look) {
    const mode = pic[0];
    if (mode === 'd') { // 水滴外框，用原本的顏色
      const O = `hsl(${look.hue} ${look.sat}% ${Math.max(12, look.light - 38)}%)`;
      BODY.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === 'O') px(BX + x, BY + y, O); });
    }
    for (let y = 0; y < SH; y++) {
      for (let x = 0; x < SW; x++) {
        const ch = pic[1 + y * SW + x];
        if (ch !== '.') px(x, y, PAL[parseInt(ch, 16)]);
      }
    }
    if (mode === 'd') { px(BX + 4, BY + 5, 'rgba(255,255,255,.8)'); px(BX + 4, BY + 6, 'rgba(255,255,255,.6)'); }
  }

  const cache = new Map();
  function sprite(look, facing) {
    const pic = validPic(look.pic) ? look.pic : null;
    const key = pic ? `pic${look.hue}|${look.sat}|${look.light}|${pic}` : JSON.stringify(look) + facing; // 自訂圖片不左右翻，字才不會反過來
    if (cache.has(key)) return cache.get(key);
    if (cache.size > 300) cache.clear();
    const c = document.createElement('canvas');
    c.width = SW; c.height = SH;
    const g = c.getContext('2d');
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    if (pic) { drawPic(g, px, pic, look); cache.set(key, c); return c; }
    const { hue: h, sat: s, light: l } = look;
    const pal = {
      O: `hsl(${h} ${s}% ${Math.max(12, l - 38)}%)`,
      D: `hsl(${h} ${s}% ${l - 12}%)`,
      B: `hsl(${h} ${s}% ${l}%)`,
      L: `hsl(${h} ${s}% ${Math.min(92, l + 16)}%)`,
      W: '#ffffff',
    };
    if (look.accessory === 'beanie' || look.accessory === 'bow' || look.accessory === 'headphones') {
      // 先畫在身體後面的部分
    }
    BODY.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') px(BX + x, BY + y, pal[row[x]]);
    });

    // 臉
    const sh = facing === 1 ? 1 : -1;
    const ey = BY + 10;
    const eyeXs = [BX + 5 + (sh > 0 ? 1 : 0), BX + 10 + (sh > 0 ? 1 : 0) - 1];
    for (const ex of eyeXs) {
      switch (look.eyes) {
        case 'happy': px(ex, ey, INK); px(ex - 1, ey + 1, INK); px(ex + 1, ey + 1, INK); break;
        case 'sleepy': px(ex, ey + 1, INK); px(ex + 1, ey + 1, INK); break;
        case 'sparkle': px(ex, ey, '#fff'); px(ex + 1, ey, INK); px(ex, ey + 1, INK); px(ex + 1, ey + 1, INK); break;
        default: px(ex, ey, INK); px(ex, ey + 1, INK);
      }
    }
    const mx = BX + 7 + (sh > 0 ? 1 : 0);
    px(mx - 1, ey + 3, INK); px(mx, ey + 4, INK); px(mx + 1, ey + 4, INK); px(mx + 2, ey + 3, INK);
    if (look.blush) {
      const pink = 'rgba(255,110,140,.75)';
      px(eyeXs[0] - 2, ey + 3, pink); px(eyeXs[0] - 1, ey + 3, pink);
      px(eyeXs[1] + 2, ey + 3, pink); px(eyeXs[1] + 3, ey + 3, pink);
    }

    accessory(look, px, eyeXs, ey);
    cache.set(key, c);
    return c;
  }

  function accessory(look, px, eyeXs, ey) {
    const c = `hsl(${look.accHue} 70% 55%)`;
    const cd = `hsl(${look.accHue} 70% 35%)`;
    const cl = `hsl(${look.accHue} 80% 72%)`;
    const rect = (x, y, w, h, col) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) px(x + i, y + j, col); };
    switch (look.accessory) {
      case 'leaf':
        px(10, 4, '#2e7d32');
        rect(11, 2, 3, 2, '#5cb85c'); px(14, 2, '#2e7d32'); px(11, 1, '#2e7d32'); px(12, 1, '#2e7d32');
        px(12, 2, '#8fd88f');
        break;
      case 'flower':
        px(14, 9, c); px(16, 9, c); px(15, 8, c); px(15, 10, c); px(15, 9, '#ffd54f');
        break;
      case 'beanie':
        rect(7, 4, 6, 1, c); rect(6, 5, 8, 2, c); rect(5, 7, 10, 1, cd);
        px(8, 5, cl); px(11, 5, cl);
        rect(9, 2, 2, 2, '#ffffff');
        break;
      case 'scarf':
        rect(4, 19, 12, 2, c); rect(4, 19, 12, 1, cl); rect(13, 21, 2, 2, cd);
        break;
      case 'star':
        px(15, 6, '#ffd54f'); rect(14, 7, 3, 1, '#ffd54f'); px(15, 8, '#ffd54f'); px(14, 9, '#e0a800'); px(16, 9, '#e0a800');
        break;
      case 'bow':
        rect(6, 3, 2, 3, c); rect(12, 3, 2, 3, c); rect(8, 4, 4, 1, cd); px(9, 3, cd); px(10, 5, cd);
        px(6, 3, cl); px(12, 3, cl);
        break;
      case 'headphones':
        rect(5, 3, 10, 1, '#37474f'); px(4, 4, '#37474f'); px(15, 4, '#37474f');
        for (let y = 5; y < 13; y++) { px(3, y, '#37474f'); px(16, y, '#37474f'); }
        rect(1, 13, 3, 4, c); rect(16, 13, 3, 4, c);
        break;
      case 'glasses':
        for (const ex of eyeXs) {
          rect(ex - 2, ey - 2, 5, 1, INK); rect(ex - 2, ey + 2, 5, 1, INK);
          rect(ex - 2, ey - 1, 1, 3, INK); rect(ex + 2, ey - 1, 1, 3, INK);
        }
        rect(eyeXs[0] + 3, ey - 1, eyeXs[1] - eyeXs[0] - 5, 1, INK);
        break;
    }
  }

  // 在點陣座標 (ax, ay) 畫一滴小水滴，ay 是腳底
  function draw(ctx, look, ax, ay, opts = {}) {
    const t = opts.time || 0;
    const bob = opts.moving ? (Math.floor(t * 8) % 2) : (Math.floor(t * 1.5) % 2 === 0 ? 0 : 0);
    // 點陣影子
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fillRect(ax - 6, ay - 1, 12, 2);
    ctx.fillRect(ax - 4, ay + 1, 8, 1);
    const spr = sprite(look, opts.facing === -1 ? -1 : 1);
    const squish = opts.squish ? 1 : 0;
    if (squish) ctx.drawImage(spr, ax - SW / 2 - 1, ay - SH + 3, SW + 2, SH - 2);
    else ctx.drawImage(spr, ax - SW / 2, ay - SH + 1 - bob);
  }

  // 小圖示（安慰動作用）
  const ICONS = {
    heart: ['.RR.RR.', 'RWRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'],
    hand: ['.H.H.H.', '.H.H.H.', '.HHHHH.', 'HHHHHHH', '.HHHHH.', '..HHH..'],
    star: ['..Y..', '.YYY.', 'YYYYY', '.YYY.', 'Y...Y'],
    spark: ['.Y.', 'YWY', '.Y.'],
  };
  const ICON_PAL = { R: '#ff5d7a', W: '#ffd1da', H: '#ffd6a5', Y: '#ffd54f' };
  const iconCache = new Map();
  function icon(name) {
    if (iconCache.has(name)) return iconCache.get(name);
    const rows = ICONS[name];
    const c = document.createElement('canvas');
    c.width = rows[0].length; c.height = rows.length;
    const g = c.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') { g.fillStyle = ICON_PAL[row[x]]; g.fillRect(x, y, 1, 1); }
    });
    iconCache.set(name, c);
    return c;
  }

    // 自己選的裝扮：配件和顏色（眼鏡留給伯洋小水滴，不開放）
  const STYLE_ACCS = ['none', 'leaf', 'flower', 'beanie', 'scarf', 'star', 'bow', 'headphones'];
  function styled(look, st) {
    if (!st || !STYLE_ACCS.includes(st.acc) || !Number.isInteger(st.hue)) return look;
    return { ...look, accessory: st.acc, hue: ((st.hue % 360) + 360) % 360 };
  }

  window.Avatar = { styled, STYLE_ACCS, makeLook, draw, sprite, icon, hash, pixelate, validPic, SW, SH };
})();
