// 小水滴角色：同一個代號永遠產生同一滴小水滴
(function () {
  // FNV-1a 雜湊，讓代號穩定對應到外觀
  function hash(str) {
    let h = 2166136261;
    for (const ch of str) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // 用雜湊當種子的亂數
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
    const hue = Math.floor(r() * 360);
    return {
      hue,
      sat: 55 + Math.floor(r() * 30),
      light: 55 + Math.floor(r() * 12),
      accessory: ACCESSORIES[Math.floor(r() * ACCESSORIES.length)],
      accHue: Math.floor(r() * 360),
      eyes: EYES[Math.floor(r() * EYES.length)],
      blush: r() > 0.3,
      size: 0.92 + r() * 0.16,
    };
  }

  function dropletPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, -30 * s);
    ctx.bezierCurveTo(10 * s, -16 * s, 22 * s, -4 * s, 22 * s, 8 * s);
    ctx.bezierCurveTo(22 * s, 22 * s, 12 * s, 30 * s, 0, 30 * s);
    ctx.bezierCurveTo(-12 * s, 30 * s, -22 * s, 22 * s, -22 * s, 8 * s);
    ctx.bezierCurveTo(-22 * s, -4 * s, -10 * s, -16 * s, 0, -30 * s);
    ctx.closePath();
  }

  // 在 (x, y) 畫一滴小水滴，y 是腳底位置
  function draw(ctx, look, x, y, opts = {}) {
    const t = opts.time || 0;
    const moving = opts.moving;
    const facing = opts.facing || 1;
    const s = (opts.scale || 1) * look.size;
    const bob = moving ? Math.abs(Math.sin(t * 10)) * 4 * s : Math.sin(t * 2) * 1.2 * s;
    const squash = moving ? 1 + Math.sin(t * 20) * 0.03 : 1;

    // 影子
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, 18 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(x, y - 30 * s - bob);
    ctx.scale(squash, 2 - squash);

    const base = `hsl(${look.hue} ${look.sat}% ${look.light}%)`;
    const dark = `hsl(${look.hue} ${look.sat}% ${look.light - 22}%)`;
    const grad = ctx.createLinearGradient(-20 * s, -30 * s, 20 * s, 30 * s);
    grad.addColorStop(0, `hsl(${look.hue} ${look.sat}% ${look.light + 18}%)`);
    grad.addColorStop(1, base);

    dropletPath(ctx, s);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5 * s;
    ctx.strokeStyle = dark;
    ctx.stroke();

    // 反光
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.ellipse(-10 * s, -2 * s, 3.5 * s, 7 * s, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 臉
    const fx = facing * 3 * s;
    ctx.fillStyle = '#1d2b33';
    ctx.strokeStyle = '#1d2b33';
    ctx.lineWidth = 2.2 * s;
    ctx.lineCap = 'round';
    const ex = 7 * s, ey = 8 * s;
    for (const side of [-1, 1]) {
      const cx = fx + side * ex;
      if (look.eyes === 'happy') {
        ctx.beginPath(); ctx.arc(cx, ey + 1 * s, 3 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      } else if (look.eyes === 'sleepy') {
        ctx.beginPath(); ctx.moveTo(cx - 3 * s, ey); ctx.lineTo(cx + 3 * s, ey); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(cx, ey, 2.8 * s, 0, Math.PI * 2); ctx.fill();
        if (look.eyes === 'sparkle') {
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(cx + 1 * s, ey - 1 * s, 1 * s, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1d2b33';
        }
      }
    }
    // 嘴巴
    ctx.beginPath();
    ctx.arc(fx, 13 * s, 3 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // 腮紅
    if (look.blush) {
      ctx.fillStyle = 'rgba(255,120,140,.45)';
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(fx + side * 13 * s, 14 * s, 3.5 * s, 2.2 * s, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    drawAccessory(ctx, look, s);
    ctx.restore();
  }

  function drawAccessory(ctx, look, s) {
    const c = `hsl(${look.accHue} 70% 55%)`;
    const cd = `hsl(${look.accHue} 70% 35%)`;
    ctx.lineWidth = 2 * s;
    switch (look.accessory) {
      case 'leaf':
        ctx.fillStyle = '#5cb85c'; ctx.strokeStyle = '#2e7d32';
        ctx.beginPath(); ctx.ellipse(6 * s, -32 * s, 8 * s, 4 * s, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      case 'flower':
        ctx.fillStyle = c;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(12 * s + Math.cos(a) * 4 * s, -14 * s + Math.sin(a) * 4 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath(); ctx.arc(12 * s, -14 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
        break;
      case 'beanie':
        ctx.fillStyle = c; ctx.strokeStyle = cd;
        ctx.beginPath(); ctx.moveTo(-11 * s, -14 * s);
        ctx.quadraticCurveTo(0, -40 * s, 11 * s, -14 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, -30 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();
        break;
      case 'scarf':
        ctx.fillStyle = c; ctx.strokeStyle = cd;
        ctx.beginPath(); ctx.ellipse(0, 22 * s, 18 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillRect(8 * s, 22 * s, 5 * s, 10 * s);
        break;
      case 'star':
        ctx.fillStyle = '#ffd54f'; ctx.strokeStyle = '#e0a800';
        star(ctx, 10 * s, -18 * s, 6 * s); ctx.fill(); ctx.stroke();
        break;
      case 'bow':
        ctx.fillStyle = c; ctx.strokeStyle = cd;
        ctx.beginPath();
        ctx.moveTo(0, -24 * s); ctx.lineTo(-9 * s, -30 * s); ctx.lineTo(-9 * s, -18 * s); ctx.closePath();
        ctx.moveTo(0, -24 * s); ctx.lineTo(9 * s, -30 * s); ctx.lineTo(9 * s, -18 * s); ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      case 'glasses':
        ctx.strokeStyle = '#1d2b33'; ctx.lineWidth = 2 * s;
        for (const side of [-1, 1]) {
          ctx.beginPath(); ctx.arc(side * 7 * s, 8 * s, 5.5 * s, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-1.5 * s, 8 * s); ctx.lineTo(1.5 * s, 8 * s); ctx.stroke();
        break;
      case 'headphones':
        ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.arc(0, 0, 21 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        ctx.fillStyle = c;
        ctx.fillRect(-23 * s, -6 * s, 6 * s, 10 * s);
        ctx.fillRect(17 * s, -6 * s, 6 * s, 10 * s);
        break;
    }
  }

  function star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }

  window.Avatar = { makeLook, draw, hash };
})();
