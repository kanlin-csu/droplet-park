// 小水滴樂園：松山機場，飛機起降，還有舉牌喊「機場遷建」的小水滴「遷遷」
// 起降時間用時鐘算，所有人看到的飛機差不多同步，不用經過伺服器
(function () {
  const A = World.A;
  const [rx0, ry0] = World.G(121.538, 25.0697), [rx1] = World.G(121.566, 25.0697);
  const RY = ry0 + 18;               // 跑道中線（世界座標）
  const X0 = rx0 + 40, X1 = rx1 - 40; // 跑道可以用的兩端
  const L = X1 - X0;
  const CYCLE = 100;                  // 每 100 秒：0 秒起飛、50 秒降落

  // ---- 飛機點陣（朝右），B 機身、S 條紋、W 窗、T 尾翼、G 機翼 ----
  const PLANE = [
    '..TT......................',
    '..TTT.....................',
    '..TTTT....................',
    '.BBBBBBBBBBBBBBBBBBBBBB...',
    'BBSSSSSSSSSSSSSSSSSSSSBBB.',
    'BBBWBWBWBWBWBWBWBWBWBBBBWB',
    '.BBBBBBBBBGGGGGBBBBBBBBBB.',
    '...........GGGGG..........',
    '..........GGGGG...........',
  ];
  const COL = { B: '#f4f6f8', S: '#2f80c2', W: '#33424d', T: '#2f80c2', G: '#b9c2ca' };
  function sprite(flip) {
    const c = document.createElement('canvas');
    c.width = PLANE[0].length; c.height = PLANE.length;
    const g = c.getContext('2d');
    PLANE.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        g.fillStyle = COL[ch];
        g.fillRect(flip ? row.length - 1 - x : x, y, 1, 1);
      }
    });
    return c;
  }
  const RIGHT = sprite(false), LEFT = sprite(true);

  const ease = (k) => k * k;
  // 回傳飛機現在在哪：x、高度 alt、朝向 dir，或 null（不在機場）
  function plane(now) {
    const s = ((now / 1000) % CYCLE + CYCLE) % CYCLE;
    if (s < 3) return { x: X1, alt: 0, dir: -1, phase: 'ready' };
    if (s < 13) return { x: X1 - L * 0.75 * ease((s - 3) / 10), alt: 0, dir: -1, phase: 'roll' };
    if (s < 25) { // 起飛爬升，往西北飛走
      const k = (s - 13) / 12;
      return { x: X1 - L * 0.75 - L * 1.6 * (k * 0.6 + k * k * 0.9), alt: 420 * k ** 1.4, dir: -1, drift: -120 * k, phase: 'climb' };
    }
    if (s < 50) return null;
    if (s < 62) { // 從西邊降下來
      const k = (s - 50) / 12;
      return { x: X0 - 900 + 920 * k, alt: 360 * (1 - k) ** 1.3, dir: 1, drift: -80 * (1 - k), phase: 'approach' };
    }
    if (s < 74) { const k = (s - 62) / 12; return { x: X0 + 20 + (L - 20) * (1 - (1 - k) ** 2), alt: 0, dir: 1, phase: 'brake' }; }
    return { x: X1, alt: 0, dir: -1, phase: 'parked' };
  }

  Game.overlays.push((ctx, t) => {
    const p = plane(Date.now());
    if (!p) return;
    const gx = A(p.x), gy = A(RY + (p.drift || 0));
    const spr = p.dir > 0 ? RIGHT : LEFT;
    // 影子（越高越淡、越小）
    const sh = Math.max(0.08, 0.3 - p.alt / 1800);
    const sw = Math.round(spr.width * (1 - Math.min(0.4, p.alt / 1200)));
    ctx.fillStyle = `rgba(0,0,0,${sh})`;
    ctx.fillRect(gx - (sw >> 1), gy + 2, sw, 2);
    ctx.fillRect(gx - (sw >> 2), gy + 1, sw >> 1, 4);
    const py = gy - spr.height - Math.round(A(p.alt));
    ctx.drawImage(spr, gx - (spr.width >> 1), py);
    // 機尾閃燈
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = '#ff3b3b';
      ctx.fillRect(p.dir > 0 ? gx - (spr.width >> 1) + 2 : gx + (spr.width >> 1) - 3, py, 1, 1);
    }
  });

  // ---- 遷遷：在跑道南邊舉牌 ----
  const ID = 'npc:qianqian';
  const HOME = { x: X1 + 95, y: RY + 50 }; // 跑道東邊盡頭的圍籬旁
  const LOOK = { hue: 205, sat: 70, light: 58, accessory: 'beanie', accHue: 10, eyes: 'sparkle', blush: true };
  const LINES = ['松山機場遷建！！', '機場遷建～還給台北一大片綠地！', '轟隆隆…好吵！機場遷建啦！', '一起喊：機場遷建！💪', '這裡以後可以是大公園 🌳'];
  const PLANE_LINES = ['又一台！機場遷建！！', '聽到了嗎？機場遷建！！！', '轟——機場遷建啦！'];
  let lineAt = 0, lastPhase = '';

  Game.beforeFrame.push((t, now) => {
    let g = Game.players.get(ID);
    if (!g) {
      g = Game.makePlayer(ID, '遷遷', HOME.x, HOME.y);
      g.look = LOOK; g.npc = true; g.lines = LINES;
      Game.players.set(ID, g);
    }
    // 在牌子旁邊來回踱步
    const k = Math.sin(t * 0.5);
    const nx = HOME.x + k * 45;
    g.facing = nx >= g.x ? 1 : -1;
    g.moving = Math.abs(Math.cos(t * 0.5)) > 0.25;
    g.x = nx; g.y = HOME.y;

    const p = plane(Date.now());
    const phase = p ? p.phase : 'none';
    if (phase !== lastPhase && (phase === 'roll' || phase === 'approach')) {
      Game.say(g, PLANE_LINES[Math.floor(Math.random() * PLANE_LINES.length)]);
      g.squishUntil = now + 1200;
      lineAt = now;
      const me = Game.me;
      if (me && Math.hypot(me.x - HOME.x, me.y - HOME.y) < 500 && window.Sfx) Sfx.play('boom');
    } else if (now - lineAt > 14000) {
      lineAt = now;
      Game.say(g, LINES[Math.floor(now / 14000) % LINES.length]);
    }
    lastPhase = phase;
  });

  // 舉著的牌子（在文字層畫，字才清楚）
  Game.textOverlays.push((ctx, nowMs, visible) => {
    const g = Game.players.get(ID);
    if (!g || !visible(g.x, g.y, 120)) return;
    const bob = Math.floor(nowMs / 400) % 2 ? 0 : -3; // 牌子一上一下
    const sx = Math.round(g.x + 62), top = Math.round(g.y - 112 + bob); // 牌子舉在右手邊，不擋名牌
    ctx.fillStyle = '#7a5235';
    ctx.fillRect(sx - 2, top + 30, 4, 82);
    ctx.fillStyle = '#12323f';
    ctx.fillRect(sx - 42, top - 2, 84, 34);
    ctx.fillStyle = '#fffdf4';
    ctx.fillRect(sx - 39, top + 1, 78, 28);
    ctx.font = `15px ${Game.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d32f2f';
    ctx.fillText('機場遷建！', sx, top + 16);
  });

  window.Airport = { plane, ID };
})();
