// 小水滴樂園：右上角的小地圖（看得出台北的形狀和自己在哪裡）
(function () {
  const cv = document.getElementById('minimap');
  const g = cv.getContext('2d');
  let big = false;
  // 小的時候點一下放大；放大後點地圖上的位置，就搭「洋流」傳送過去
  cv.addEventListener('click', (e) => {
    const me = Game.me;
    if (big && me) {
      const r = cv.getBoundingClientRect();
      const wx = ((e.clientX - r.left) / r.width) * World.W, wy = ((e.clientY - r.top) / r.height) * World.H;
      const spot = nearestWalkable(wx, wy);
      if (spot) {
        me.x = spot[0]; me.y = spot[1]; me.tx = me.ty = null;
        if (window.Sfx) Sfx.play('splash');
        if (window.Net) Net.system('🌊 搭著洋流移動過去了');
      }
    }
    big = !big; cv.classList.toggle('big', big); draw();
  });
  function nearestWalkable(x, y) {
    for (let r = 0; r < 400; r += 20) {
      for (let a = 0; a < 16; a++) {
        const px = x + Math.cos((a / 16) * Math.PI * 2) * r, py = y + Math.sin((a / 16) * Math.PI * 2) * r;
        if (World.walkable(px, py) && World.walkable(px, py + 10)) return [px, py];
      }
    }
    return null;
  }

  function draw() {
    const me = Game.me;
    if (!me) return;
    const w = big ? 250 : (innerWidth < 520 ? 80 : 110), h = Math.round((w * World.H) / World.W);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(World.background, 0, 0, w, h);
    const k = w / World.W;
    const dot = (x, y, r, col) => { g.fillStyle = col; g.fillRect(Math.round(x * k - r), Math.round(y * k - r), r * 2, r * 2); };
    // 地標
    for (const p of World.props) if (p.label) dot(p.x, p.y, big ? 2 : 1.5, '#5e3d22');
    dot(World.CAMPFIRE.x, World.CAMPFIRE.y, big ? 3 : 2, '#ff8a3d');
    // 其他人（散步小水滴不畫）
    for (const p of Game.players.values()) if (p !== me && !p.npc) dot(p.x, p.y, big ? 2 : 1.5, '#ffffff');
    // 自己：閃爍的紅點
    const on = Math.floor(performance.now() / 400) % 2;
    dot(me.x, me.y, big ? 4 : 3, on ? '#ff3b5c' : '#ffffff');
    if (big) {
      g.font = '12px "DotGothic16", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const p of World.props) if (p.label && p.type !== 'campfire') {
        g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(p.label, p.x * k + 1, p.y * k + 9);
        g.fillStyle = '#12323f'; g.fillText(p.label, p.x * k, p.y * k + 8);
      }
      g.fillStyle = '#12323f'; g.fillText('N ↑', w - 18, 10);
    }
  }
  setInterval(draw, 250);
})();
