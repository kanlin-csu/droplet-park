// 小水滴樂園：主程式（第 1 步：單人版）
(function () {
  const canvas = document.getElementById('world');
  const ctx = canvas.getContext('2d');
  const preview = document.getElementById('preview');
  const pctx = preview.getContext('2d');
  const nameInput = document.getElementById('nameInput');
  const joinEl = document.getElementById('join');
  const hud = document.getElementById('hud');
  const meEl = document.getElementById('me');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  const SPEED = 220; // 每秒像素
  const BUBBLE_MS = 6000;
  const MOODS = ['☀️', '🌤️', '☁️', '🌧️', '⛈️'];

  // vw、vh 是畫面上看得到的「世界」大小；縮小（zoom < 1）就看得到更大的範圍
  const ZOOM_MIN = 0.32, ZOOM_MAX = 1.25; // 最遠看得到原本約 10 倍的範圍
  let dpr = 1, vw = 0, vh = 0, sw = 0, sh = 0;
  let zoom = (() => {
    let z = NaN;
    try { z = Number(localStorage.getItem('droplet:zoom')); } catch { /* 忽略 */ }
    return z >= ZOOM_MIN && z <= ZOOM_MAX ? z : (window.innerWidth < 520 ? 0.67 : 1); // 手機預設拉遠一點
  })();
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    sw = window.innerWidth; sh = window.innerHeight;
    canvas.width = sw * dpr; canvas.height = sh * dpr;
    vw = sw / zoom; vh = sh / zoom;
  }
  function setZoom(z, cx = sw / 2, cy = sh / 2) {
    z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(z * 100) / 100));
    if (z === zoom) return;
    // 以手指／滑鼠的位置為中心縮放
    const wx = cam.x + cx / zoom, wy = cam.y + cy / zoom;
    zoom = z;
    vw = sw / zoom; vh = sh / zoom;
    cam.x = wx - cx / zoom; cam.y = wy - cy / zoom;
    try { localStorage.setItem('droplet:zoom', String(zoom)); } catch { /* 忽略 */ }
  }
  window.addEventListener('resize', resize);
  resize();

  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 無痕模式時忽略 */ } },
  };

  // 玩家（之後多人版會有很多個）
  const players = new Map();
  let me = null;

  // 被你靜音的人，自訂圖片也換回原本的小水滴
  function lookFor(p) {
    if (!p.look.pic || !(window.Interact && Interact.isMuted(p.id))) return p.look;
    if (!p.plainLook) p.plainLook = Avatar.makeLook(p.name);
    return p.plainLook;
  }

  function makePlayer(id, name, x, y) {
    return {
      id, name, look: Avatar.makeLook(name),
      x, y, tx: null, ty: null, facing: 1, moving: false,
      bubble: null, bubbleUntil: 0,
    };
  }

  // ===== 進場畫面 =====
  const saved = storage.get('droplet:name');
  if (saved) nameInput.value = saved;

  // ===== 自訂圖片 =====
  let pic = storage.get('droplet:pic');
  let picImg = null; // 這次選的原圖，只留在記憶體裡，用來換樣式
  if (!Avatar.validPic(pic)) pic = null;
  const picBtn = document.getElementById('picBtn'), picMode = document.getElementById('picMode');
  const picClear = document.getElementById('picClear'), picFile = document.getElementById('picFile');
  function picUI() {
    picMode.hidden = picClear.hidden = !pic;
    document.getElementById('picHint').hidden = false;
    picBtn.textContent = pic ? '🖼️ 換一張' : '🖼️ 用自己的圖片';
    if (pic) picMode.value = pic[0];
    picMode.disabled = !picImg; // 重新整理後沒有原圖，要換樣式就重選一次
  }
  picUI();
  document.getElementById('picHint').hidden = !pic;
  picBtn.addEventListener('click', () => picFile.click());
  picFile.addEventListener('change', () => {
    const f = picFile.files && picFile.files[0];
    picFile.value = '';
    if (!f || !/^image\//.test(f.type) || f.size > 15 * 1024 * 1024) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      picImg = img;
      pic = Avatar.pixelate(img, pic ? picMode.value : 'd');
      storage.set('droplet:pic', pic);
      picUI();
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  });
  picMode.addEventListener('change', () => {
    if (!picImg) return;
    pic = Avatar.pixelate(picImg, picMode.value);
    storage.set('droplet:pic', pic);
  });
  picClear.addEventListener('click', () => {
    pic = null; picImg = null;
    try { localStorage.removeItem('droplet:pic'); } catch { /* 忽略 */ }
    picUI();
  });
  // ===== 裝扮：配件和顏色 =====
  let style = null;
  try { style = JSON.parse(storage.get('droplet:style') || 'null'); } catch { style = null; }
  const styleAcc = document.getElementById('styleAcc'), styleHue = document.getElementById('styleHue');
  if (style && Avatar.STYLE_ACCS.includes(style.acc)) { styleAcc.value = style.acc; styleHue.value = style.hue; } else style = null;
  function syncStyle() {
    if (!styleAcc.value) { // 依代號：顏色滑桿跟著代號走
      style = null;
      styleHue.value = Avatar.makeLook(nameInput.value || '小水滴').hue;
      try { localStorage.removeItem('droplet:style'); } catch { /* 忽略 */ }
      return;
    }
    style = { acc: styleAcc.value, hue: Number(styleHue.value) };
    storage.set('droplet:style', JSON.stringify(style));
  }
  styleAcc.addEventListener('change', syncStyle);
  styleHue.addEventListener('input', () => {
    if (!styleAcc.value) styleAcc.value = Avatar.makeLook(nameInput.value || '小水滴').accessory; // 動了顏色就改成自己選
    syncStyle();
  });
  nameInput.addEventListener('input', () => { if (!style) styleHue.value = Avatar.makeLook(nameInput.value || '小水滴').hue; });
  if (!style) styleHue.value = Avatar.makeLook(nameInput.value || '小水滴').hue;
  const lookOf = (name) => {
    const look = Avatar.styled(Avatar.makeLook(name), style);
    return pic ? { ...look, pic } : look;
  };

  let previewT = 0;
  function drawPreview() {
    previewT += 1 / 60;
    pctx.clearRect(0, 0, preview.width, preview.height);
    pctx.imageSmoothingEnabled = false;
    const look = lookOf(nameInput.value || '小水滴');
    const spr = Avatar.sprite(look, 1);
    const bob = Math.floor(previewT * 2) % 2;
    pctx.drawImage(spr, 20, 8 - bob * 6, Avatar.SW * 6, Avatar.SH * 6);
    if (!joinEl.hidden) requestAnimationFrame(drawPreview);
  }
  drawPreview();

  document.getElementById('joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim().slice(0, 12);
    if (!name) return;
    storage.set('droplet:name', name);
    me = makePlayer('me', name, World.SPAWN.x + (Math.random() - 0.5) * 50, World.SPAWN.y + (Math.random() - 0.5) * 60);
    me.look = lookOf(name);
    me.style = style;
    const savedMood = Number(storage.get('droplet:mood'));
    me.mood = Number.isInteger(savedMood) && savedMood >= 0 && savedMood < MOODS.length && storage.get('droplet:mood') !== null ? savedMood : -1;
    players.set(me.id, me);
    meEl.textContent = `💧 ${name}`;
    joinEl.hidden = true;
    joinEl.style.display = 'none';
    hud.hidden = false;
    Net.connect(me);
    const tip = document.getElementById('tip');
    setTimeout(() => tip.classList.add('hide'), 5000);
    setTimeout(() => tip.remove(), 6000);
  });

  // ===== 聊天泡泡 =====
  function say(p, text) {
    p.bubble = text;
    p.bubbleUntil = performance.now() + BUBBLE_MS;
  }
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text || !me) return;
    if (!Net.chat(text.slice(0, 80))) say(me, text.slice(0, 80));
    chatInput.value = '';
    chatInput.blur();
  });

  // ===== 操作 =====
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement && document.activeElement.tagName)) return;
    if (e.key === 'Enter' && me) { chatInput.focus(); e.preventDefault(); return; }
    keys.add(e.key.toLowerCase());
    if (me) { me.tx = me.ty = null; }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  // ===== 縮放：雙指捏合、滑鼠滾輪、＋／－ 按鈕 =====
  const touches = new Map();
  let pinch = null;
  canvas.addEventListener('pointerdown', (e) => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoom };
      if (me) me.tx = me.ty = null; // 兩隻手指是在縮放，不是要走路
      tapMark = null;
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()];
      setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
  });
  const lift = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    setZoom(zoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
  }, { passive: false });
  const zoomIn = document.getElementById('zoomIn'), zoomOut = document.getElementById('zoomOut');
  if (zoomIn) zoomIn.addEventListener('click', () => setZoom(zoom * 1.2));
  if (zoomOut) zoomOut.addEventListener('click', () => setZoom(zoom / 1.2));

  canvas.addEventListener('pointerdown', (e) => {
    if (!me || touches.size > 1) return;
    chatInput.blur();
    const wx = e.clientX / zoom + cam.x, wy = e.clientY / zoom + cam.y;
    for (const fn of tapHandlers) if (fn(wx, wy)) { me.tx = me.ty = null; return; } // 點到 NPC 之類的東西，就不走路
    me.tx = wx; me.ty = wy;
    tapMark = { x: wx, y: wy, t: performance.now() };
  });
  let tapMark = null;

  // 手機搖桿
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const joy = { x: 0, y: 0, id: null };
  function moveKnob(e) {
    const r = stick.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 10, d = Math.hypot(x, y);
    if (d > max) { x = (x / d) * max; y = (y / d) * max; }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    joy.x = d > 8 ? x / max : 0; joy.y = d > 8 ? y / max : 0;
  }
  stick.addEventListener('pointerdown', (e) => {
    joy.id = e.pointerId; stick.setPointerCapture(e.pointerId);
    chatInput.blur();
    if (me) me.tx = me.ty = null;
    moveKnob(e);
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) moveKnob(e); });
  const release = (e) => {
    if (e.pointerId !== joy.id) return;
    joy.id = null; joy.x = joy.y = 0; knob.style.transform = '';
  };
  stick.addEventListener('pointerup', release);
  stick.addEventListener('pointercancel', release);

  function inputDir() {
    let dx = joy.x, dy = joy.y;
    if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
    if (keys.has('arrowright') || keys.has('d')) dx += 1;
    if (keys.has('arrowup') || keys.has('w')) dy -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dy += 1;
    return [dx, dy];
  }

  function step(p, dt) {
    if (p.npc) return; // 散步小水滴的位置由 interact.js 算
    if (p.remote) {
      // 其他人：平滑追上伺服器傳來的位置
      const dx = p.rx - p.x, dy = p.ry - p.y, d = Math.hypot(dx, dy);
      if (d > 400) { p.x = p.rx; p.y = p.ry; }
      else { const k = Math.min(1, dt * 7); p.x += dx * k; p.y += dy * k; }
      p.moving = p.remoteMoving || d > 2;
      return;
    }
    if (p.ride) { p.moving = false; return; } // 坐船時由 ferry.js 決定位置
    let [dx, dy] = p === me ? inputDir() : [0, 0];
    if (!dx && !dy && p.tx != null) {
      const ddx = p.tx - p.x, ddy = p.ty - p.y;
      const d = Math.hypot(ddx, ddy);
      if (d < 4) { p.tx = p.ty = null; } else { dx = ddx / d; dy = ddy / d; }
    }
    const len = Math.hypot(dx, dy);
    p.moving = len > 0;
    if (!p.moving) return;
    dx /= len; dy /= len;
    if (Math.abs(dx) > 0.1) p.facing = dx > 0 ? 1 : -1;
    const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt;
    // 分軸移動，撞牆時可以沿著邊滑
    let moved = false;
    if (World.walkable(nx, p.y)) { p.x = nx; moved = true; }
    if (World.walkable(p.x, ny)) { p.y = ny; moved = true; }
    if (!moved && p.tx != null) { p.tx = p.ty = null; p.moving = false; }
  }

  // ===== 攝影機 =====
  const cam = { x: 0, y: 0 };
  function updateCam() {
    const focus = me || World.CAMPFIRE; // 還沒進場時，背景顯示營火
    const targetX = Math.max(0, Math.min(World.W - vw, focus.x - vw / 2));
    const targetY = Math.max(0, Math.min(World.H - vh, focus.y - vh / 2 - 30));
    cam.x += (targetX - cam.x) * 0.15;
    cam.y += (targetY - cam.y) * 0.15;
    if (World.W < vw) cam.x = (World.W - vw) / 2;
    if (World.H < vh) cam.y = (World.H - vh) / 2;
  }

  // ===== 繪圖 =====
  // 世界先畫在低解析度的點陣畫布上，再用「最近鄰」放大，就是點陣風
  const S = World.S;
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d');
  const FONT = '"DotGothic16", "Noto Sans TC", "PingFang TC", sans-serif';
  const INK = '#12323f';

  function pixelBox(x, y, w, h, fill, border) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    ctx.fillStyle = border; ctx.fillRect(x + 3, y, w - 6, h); ctx.fillRect(x, y + 3, w, h - 6);
    ctx.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
    ctx.fillStyle = fill; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  }

  function drawLabel(p, t) {
    const y = p.y - 84;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // 名牌左邊的小標籤：分清楚誰是真人、誰是 NPC
    const tag = p.ai ? ['AI', '#8e5bd6'] : p.visitor ? ['致敬', '#1e7fa8'] : p.npc ? ['NPC', '#3f8a3c'] : ['真人', '#e2576b'];
    ctx.font = `11px ${FONT}`;
    const tw = ctx.measureText(tag[0]).width + 8;
    ctx.font = `14px ${FONT}`;
    const nw = ctx.measureText(p.name).width;
    const mood = Number.isInteger(p.mood) && p.mood >= 0 ? MOODS[p.mood] : null;
    const mw = mood ? 20 : 0;
    const w = nw + tw + 18 + mw;
    const x0 = p.x - w / 2;
    pixelBox(x0, y - 11, w, 22, p.visitor ? '#d6f0ff' : p.npc ? 'rgba(232,245,224,.95)' : 'rgba(255,253,247,.95)', INK);
    ctx.fillStyle = tag[1];
    ctx.fillRect(Math.round(x0 + 5), Math.round(y - 6), Math.round(tw), 13);
    ctx.fillStyle = '#ffffff';
    ctx.font = `11px ${FONT}`;
    ctx.fillText(tag[0], x0 + 5 + tw / 2, y + 1);
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText(p.name, x0 + 5 + tw + 4 + nw / 2, y + 1);
    if (mood) { ctx.font = `13px ${FONT}`; ctx.fillText(mood, x0 + w - 13, y + 1); }
    if (p.title) { // 完成任務冊的稱號
      ctx.font = `11px ${FONT}`;
      const rw = ctx.measureText('🌊 洋流守護者').width + 12;
      pixelBox(p.x - rw / 2, y - 29, rw, 17, '#ffd54f', INK);
      ctx.fillStyle = INK;
      ctx.fillText('🌊 洋流守護者', p.x, y - 20);
    }

    if (p.bubble && t < p.bubbleUntil) {
      ctx.font = `16px ${FONT}`;
      const lines = wrap(p.bubble, 220);
      const lh = 21, bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24;
      const bh = lines.length * lh + 16;
      const by = y - (p.title ? 38 : 20) - bh;
      ctx.globalAlpha = Math.min(1, (p.bubbleUntil - t) / 400);
      pixelBox(p.x - bw / 2, by, bw, bh, '#ffffff', INK);
      ctx.fillStyle = INK;
      ctx.fillRect(Math.round(p.x) - 6, by + bh - 3, 12, 3);
      ctx.fillRect(Math.round(p.x) - 3, by + bh, 6, 3);
      ctx.fillRect(Math.round(p.x) - 1, by + bh + 3, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(p.x) - 3, by + bh - 3, 6, 3);
      ctx.fillStyle = INK;
      lines.forEach((l, i) => ctx.fillText(l, p.x, by + 8 + lh / 2 + i * lh));
      ctx.globalAlpha = 1;
    }
  }

  function drawPlaceLabel(text, x, y) {
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 14;
    pixelBox(x - w / 2, y - 11, w, 22, 'rgba(94,61,34,.92)', '#2b1a0e');
    ctx.fillStyle = '#ffe9c2';
    ctx.fillText(text, x, y + 1);
  }

  function wrap(text, maxW) {
    const out = []; let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
      else line += ch;
    }
    if (line) out.push(line);
    return out; // 最多 80 字，全部顯示
  }

  const visible = (x, y, h) => x > cam.x - 400 && x < cam.x + vw + 400 && y > cam.y - 60 && y - h < cam.y + vh + 60;

  let lastFrame = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = now / 1000;

    for (const fn of beforeFrame) fn(t, now);
    for (const p of players.values()) step(p, dt);
    if (me && window.Net) Net.tick(now);
    updateCam();

    // --- 點陣層 ---
    const bw = Math.ceil(vw / S) + 2, bh = Math.ceil(vh / S) + 2;
    if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
    const ox = Math.floor(cam.x / S), oy = Math.floor(cam.y / S);
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.fillStyle = '#0b4f6c'; bctx.fillRect(0, 0, bw, bh);
    bctx.setTransform(1, 0, 0, 1, -ox, -oy);
    bctx.drawImage(World.background, 0, 0);
    World.drawWater(bctx, t, oy, oy + bh);

    if (tapMark && now - tapMark.t < 600) {
      const k = Math.floor(((now - tapMark.t) / 600) * 4);
      bctx.fillStyle = '#ffffff';
      const tx = World.A(tapMark.x), ty = World.A(tapMark.y), r = 2 + k * 2;
      bctx.fillRect(tx - r, ty, 2, 1); bctx.fillRect(tx + r - 1, ty, 2, 1);
      bctx.fillRect(tx, ty - Math.ceil(r / 2), 1, 1); bctx.fillRect(tx, ty + Math.ceil(r / 2), 1, 1);
    }

    const drawables = [];
    for (const pr of World.props) {
      if (!visible(pr.x, pr.y, World.propHeight(pr))) continue;
      drawables.push({ y: pr.y, draw: () => World.drawProp(bctx, pr, t) });
    }
    for (const fn of extraDrawables) for (const d of fn(t, visible)) drawables.push(d);
    for (const p of players.values()) {
      drawables.push({ y: p.y, draw: () => Avatar.draw(bctx, lookFor(p), World.A(p.x), World.A(p.y), { time: t + p.x * 0.001, moving: p.moving, facing: p.facing, squish: p.squishUntil > now }) });
    }
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    for (const fn of overlays) fn(bctx, t, now);

    // --- 放大到畫面 ---
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, -(cam.x - ox * S), -(cam.y - oy * S), bw * S, bh * S);

    // --- 文字層（清楚的點陣字） ---
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    // 行政區名稱（地上的大字）
    ctx.font = `24px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const a of World.AREAS) {
      if (!visible(a.x, a.y + 20, 40)) continue;
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText(a.name, a.x + 2, a.y + 2);
      ctx.fillStyle = 'rgba(18,50,63,.5)'; ctx.fillText(a.name, a.x, a.y);
    }
    for (const pr of World.props) {
      if (pr.label && visible(pr.x, pr.y + 60, 300)) drawPlaceLabel(pr.label, pr.x, pr.y + (pr.labelDy || 26));
      if (pr.text && visible(pr.x, pr.y, 100)) {
        ctx.font = `13px ${FONT}`; ctx.fillStyle = '#3b2412'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pr.text, pr.x, pr.y - 58);
      }
    }
    const nowMs = performance.now();
    for (const p of players.values()) if (zoom >= 0.45 || !p.npc || p.ai) drawLabel(p, nowMs); // 拉很遠時，散步 NPC 的名牌先收起來，畫面才不會擠
    for (const fn of textOverlays) fn(ctx, nowMs, visible);

    requestAnimationFrame(loop);
  }
  // 讓其他模組（寶箱、動作特效）加東西進畫面
  const extraDrawables = [];
  const overlays = [];
  const beforeFrame = [];
  const tapHandlers = []; // 點畫面時先問這些，回傳 true 就不走過去
  const textOverlays = []; // 文字層：ctx 已經平移到世界座標

  lastFrame = performance.now();
  requestAnimationFrame(loop);

  // 給之後的多人版使用
  window.Game = { players, makePlayer, say, extraDrawables, overlays, beforeFrame, textOverlays, tapHandlers, FONT, MOODS, bctx, get me() { return me; }, cam, get zoom() { return zoom; }, setZoom };
})();
