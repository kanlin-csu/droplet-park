// 小水滴樂園：內湖的「嘉瑜小水滴」，每隔一陣子跑出來唱歌
// 致敬角色：原創卡通小水滴造型，不用照片；不是本人，也不替本人說話（只有 ♪ 音符）
// 旋律是現場隨機產生的五聲音階，不用任何既有歌曲
(function () {
  const A = World.A;
  const ID = 'tribute:jiayu';
  const NAME = '嘉瑜小水滴（致敬・非本人）';
  const LOOK = { hue: 330, sat: 70, light: 66, accessory: 'bow', accHue: 50, eyes: 'sparkle', blush: true };
  const [hx, hy] = World.G(121.590, 25.0715);
  let home = { x: hx, y: hy };
  if (!World.walkable(home.x, home.y)) {
    outer: for (let r = 20; r < 400; r += 20) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r;
      if (World.walkable(x, y)) { home = { x: Math.round(x), y: Math.round(y) }; break outer; }
    }
  }
  const CYCLE = 240, SHOW = 75; // 每 4 分鐘出來唱 75 秒；用時鐘算，大家看到的差不多同步
  const LINES = ['♪～', '♫ 啦啦啦～', '🎤 ♪♪♪', '♪ 啦～啦～', '🎶～', '♫♪♫'];
  const notes = [];
  let was = false, lastSing = 0, lastLine = 0;

  Game.beforeFrame.push((t, now) => {
    const s = ((Date.now() / 1000) % CYCLE + CYCLE) % CYCLE;
    const on = s < SHOW;
    let g = Game.players.get(ID);
    if (!on) {
      if (g) Game.players.delete(ID);
      was = false; return;
    }
    if (!g) {
      g = Game.makePlayer(ID, NAME, home.x + 120, home.y + 20);
      g.look = LOOK; g.visitor = true; g.npc = true; g.local = true; // 致敬角色：不能聊天、不算互動對象
      Game.players.set(ID, g);
    }
    // 跑出來（前 3 秒），然後原地搖擺唱歌，最後 3 秒跑回去
    const k = s < 3 ? 1 - s / 3 : s > SHOW - 3 ? (s - (SHOW - 3)) / 3 : 0;
    g.x = home.x + k * 120 + (k ? 0 : Math.sin(t * 1.6) * 14);
    g.y = home.y + k * 20;
    g.moving = k > 0 || Math.floor(t * 2) % 2 === 0;
    g.facing = k > 0 ? (s < 3 ? -1 : 1) : (Math.sin(t * 0.8) > 0 ? 1 : -1);
    const me = Game.me;
    const near = me && Math.hypot(me.x - g.x, me.y - g.y) < 600;
    if (!was) {
      was = true;
      g.squishUntil = now + 1200;
      if (near) Net.system('🎤 嘉瑜小水滴在內湖跑出來唱歌了！（致敬角色，不是本人）');
    }
    if (k === 0) {
      if (now - lastLine > 6000) { lastLine = now; Game.say(g, LINES[Math.floor(now / 6000) % LINES.length]); }
      if (Math.random() < 0.05) notes.push({ x: g.x + (Math.random() - 0.5) * 30, y: g.y - 60, born: now, c: ['♪', '♫', '♬'][Math.floor(Math.random() * 3)] });
      if (near && now - lastSing > 2600 && window.Sfx) { lastSing = now; Sfx.play('sing'); }
    }
  });

  // 小舞台的聚光燈
  Game.overlays.push((ctx, t) => {
    const g = Game.players.get(ID);
    if (!g) return;
    const x = A(home.x), y = A(home.y);
    ctx.globalAlpha = 0.18 + 0.06 * Math.sin(t * 3);
    ctx.fillStyle = '#fff59d';
    for (let r = 14; r > 0; r -= 3) ctx.fillRect(x - r, y - Math.round(r / 3), r * 2, Math.round(r * 2 / 3));
    ctx.globalAlpha = 1;
  });
  // 飄起來的音符
  Game.textOverlays.push((ctx, nowMs, visible) => {
    if (!notes.length) return;
    const now = performance.now();
    ctx.font = `18px ${Game.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i], k = (now - n.born) / 2500;
      if (k >= 1) { notes.splice(i, 1); continue; }
      if (!visible(n.x, n.y, 60)) continue;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = ['#e91e63', '#7b1fa2', '#1e88e5'][i % 3];
      ctx.fillText(n.c, n.x + Math.sin(k * 6 + i) * 10, n.y - k * 70);
    }
    ctx.globalAlpha = 1;
  });

  window.Jiayu = { ID, home, CYCLE, SHOW };
})();
