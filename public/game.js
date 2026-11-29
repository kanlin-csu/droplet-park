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

  let dpr = 1, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = vw * dpr; canvas.height = vh * dpr;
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

  let previewT = 0;
  function drawPreview() {
    previewT += 1 / 60;
    pctx.clearRect(0, 0, preview.width, preview.height);
    const look = Avatar.makeLook(nameInput.value || '小水滴');
    Avatar.draw(pctx, look, 80, 140, { scale: 1.9, time: previewT, moving: false });
    if (!joinEl.hidden) requestAnimationFrame(drawPreview);
  }
  drawPreview();

  document.getElementById('joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim().slice(0, 12);
    if (!name) return;
    storage.set('droplet:name', name);
    me = makePlayer('me', name, World.SPAWN.x + (Math.random() - 0.5) * 50, World.SPAWN.y + (Math.random() - 0.5) * 60);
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
    if (document.activeElement === chatInput || document.activeElement === nameInput) return;
    if (e.key === 'Enter' && me) { chatInput.focus(); e.preventDefault(); return; }
    keys.add(e.key.toLowerCase());
    if (me) { me.tx = me.ty = null; }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    if (!me) return;
    chatInput.blur();
    const wx = e.clientX + cam.x, wy = e.clientY + cam.y;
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
    if (p.remote) {
      // 其他人：平滑追上伺服器傳來的位置
      const dx = p.rx - p.x, dy = p.ry - p.y, d = Math.hypot(dx, dy);
      if (d > 400) { p.x = p.rx; p.y = p.ry; }
      else { const k = Math.min(1, dt * 10); p.x += dx * k; p.y += dy * k; }
      p.moving = p.remoteMoving || d > 2;
      return;
    }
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
    const targetY = Math.max(0, Math.min(World.H - vh, focus.y - vh / 2 - 40));
    cam.x += (targetX - cam.x) * 0.15;
    cam.y += (targetY - cam.y) * 0.15;
    if (World.W < vw) cam.x = (World.W - vw) / 2;
    if (World.H < vh) cam.y = (World.H - vh) / 2;
  }

  // ===== 繪圖 =====
  function drawLabel(p, t) {
    const y = p.y - 78 * p.look.size;
    ctx.font = 'bold 13px "Noto Sans TC", "PingFang TC", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(p.name).width + 14;
    ctx.fillStyle = 'rgba(255,253,247,.85)';
    roundRect(p.x - w / 2, y - 10, w, 20, 10); ctx.fill();
    ctx.fillStyle = '#12323f';
    ctx.fillText(p.name, p.x, y);

    if (p.bubble && t < p.bubbleUntil) {
      ctx.font = '15px "Noto Sans TC", "PingFang TC", sans-serif';
      const lines = wrap(p.bubble, 220);
      const lh = 20, bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 22;
      const bh = lines.length * lh + 14;
      const by = y - 18 - bh;
      const fade = Math.min(1, (p.bubbleUntil - t) / 400);
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#ffffff';
      roundRect(p.x - bw / 2, by, bw, bh, 12); ctx.fill();
      ctx.beginPath(); ctx.moveTo(p.x - 7, by + bh); ctx.lineTo(p.x, by + bh + 8); ctx.lineTo(p.x + 7, by + bh); ctx.fill();
      ctx.fillStyle = '#12323f';
      lines.forEach((l, i) => ctx.fillText(l, p.x, by + 7 + lh / 2 + i * lh));
      ctx.globalAlpha = 1;
    }
  }

  function wrap(text, maxW) {
    const out = []; let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
      else line += ch;
    }
    if (line) out.push(line);
    return out; // 最多 80 字，220px 寬約 6 行，全部顯示
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  let lastFrame = 0;
  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const t = now / 1000;

    for (const p of players.values()) step(p, dt);
    if (me && window.Net) Net.tick(now);
    updateCam();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0b4f6c';
    ctx.fillRect(0, 0, vw, vh);
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

    ctx.drawImage(World.background, 0, 0);
    World.drawOcean(ctx, t, { x: cam.x, y: cam.y, w: vw, h: vh });

    if (tapMark && now - tapMark.t < 600) {
      const k = (now - tapMark.t) / 600;
      ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(tapMark.x, tapMark.y, 8 + k * 14, 4 + k * 6, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // 依 y 排序，讓前後遮擋自然
    const drawables = [];
    for (const pr of World.props) {
      if (pr.x < cam.x - 300 || pr.x > cam.x + vw + 300 || pr.y < cam.y - 50 || pr.y > cam.y + vh + 300) continue;
      drawables.push({ y: pr.y, draw: () => World.drawProp(ctx, pr, t) });
    }
    for (const p of players.values()) {
      drawables.push({ y: p.y, draw: () => Avatar.draw(ctx, p.look, p.x, p.y, { time: t + p.x * 0.001, moving: p.moving, facing: p.facing }) });
    }
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    const nowMs = performance.now();
    for (const p of players.values()) drawLabel(p, nowMs);

    requestAnimationFrame(loop);
  }

  lastFrame = performance.now();
  requestAnimationFrame(loop);

  // 給之後的多人版使用
  window.Game = { players, makePlayer, say };
})();
