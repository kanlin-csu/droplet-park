// 小水滴樂園：藍色公路渡輪，大稻埕碼頭 ↔ 淡水渡船頭
// 船班用時鐘算，大家看到的船差不多同步，不用經過伺服器；坐船的人位置照常送出，別人會看到你在船上
(function () {
  const A = World.A;
  const D = World.DOCKS;
  const WEST = World.RIVERS[0].pts; // 淡水河中心線，陣列前面是河口

  // ---- 航線：大稻埕碼頭 → 河中央 → 順著河往下游 → 淡水渡船頭 ----
  const pts = [[D.dadaocheng.x, D.dadaocheng.y], [World.westX(D.dadaocheng.y - 60), D.dadaocheng.y - 60]];
  for (let i = WEST.length - 1; i >= 0; i--) {
    const [x, y] = WEST[i];
    if (y < D.dadaocheng.y - 80 && y > D.tamsui.y + 60) pts.push([x, y]);
  }
  pts.push([D.tamsui.x, D.tamsui.y]);
  const segs = [];
  let LEN = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, l, s: LEN }); LEN += l;
  }
  function along(s) {
    for (const g of segs) if (s <= g.s + g.l) {
      const k = g.l ? (s - g.s) / g.l : 0;
      return [g.a[0] + (g.b[0] - g.a[0]) * k, g.a[1] + (g.b[1] - g.a[1]) * k, g.b[0] - g.a[0]];
    }
    const e = pts[pts.length - 1];
    return [e[0], e[1], 0];
  }

  // ---- 船班：停大稻埕 25 秒 → 開 60 秒 → 停淡水 25 秒 → 開回來 60 秒 ----
  const WAIT = 25, SAIL = 60, CYCLE = (WAIT + SAIL) * 2;
  const smooth = (k) => k * k * (3 - 2 * k);
  function boat(now) {
    const s = ((now / 1000) % CYCLE + CYCLE) % CYCLE;
    if (s < WAIT) return { x: D.dadaocheng.x, y: D.dadaocheng.y, dir: -1, at: 'dadaocheng', left: WAIT - s };
    if (s < WAIT + SAIL) {
      const [x, y, dx] = along(LEN * smooth((s - WAIT) / SAIL));
      return { x, y, dir: dx < -1 ? -1 : 1, to: 'tamsui', left: WAIT + SAIL - s };
    }
    if (s < WAIT * 2 + SAIL) return { x: D.tamsui.x, y: D.tamsui.y, dir: 1, at: 'tamsui', left: WAIT * 2 + SAIL - s };
    const [x, y, dx] = along(LEN * (1 - smooth((s - WAIT * 2 - SAIL) / SAIL)));
    return { x, y, dir: dx < -1 ? 1 : -1, to: 'dadaocheng', left: CYCLE - s };
  }

  // ---- 渡輪點陣（朝右）：H 船身、B 藍色腰帶、C 船艙、W 窗、R 船頂、F 旗子 ----
  const SHIP = [
    '.............F......',
    '.............FF.....',
    '......RRRRRRRR......',
    '.....RCCCCCCCCR.....',
    '.....CWCWCWCWCC.....',
    '.....CCCCCCCCCC.....',
    'HHHHHHHHHHHHHHHHHHHH',
    '.BBBBBBBBBBBBBBBBBB.',
    '..HHHHHHHHHHHHHHHH..',
    '...HHHHHHHHHHHHHH...',
  ];
  const COL = { H: '#f4f6f8', B: '#2f80c2', C: '#fffdf4', W: '#33424d', R: '#2f80c2', F: '#ff8a3d' };
  function sprite(flip) {
    const c = document.createElement('canvas');
    c.width = SHIP[0].length; c.height = SHIP.length;
    const g = c.getContext('2d');
    SHIP.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        g.fillStyle = COL[row[x]];
        g.fillRect(flip ? row.length - 1 - x : x, y, 1, 1);
      }
    });
    return c;
  }
  const RIGHT = sprite(false), LEFT = sprite(true);

  // 船畫在人的後面一點點（排序用的 y 比坐船的人小），坐船的人看起來就站在甲板上
  Game.extraDrawables.push((t, visible) => {
    const b = boat(Date.now());
    if (!visible(b.x, b.y, 60)) return [];
    return [{ y: b.y - 1, draw: () => {
      const ctx = Game.bctx, spr = b.dir > 0 ? RIGHT : LEFT;
      const bob = Math.floor(t * 2) % 2;
      const gx = A(b.x), gy = A(b.y);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; // 船尾的浪花
      if (!b.at) for (let i = 0; i < 4; i++) ctx.fillRect(gx - b.dir * (12 + i * 3), gy + 1 + (i % 2), 2, 1);
      ctx.drawImage(spr, gx - (spr.width >> 1), gy - spr.height + 3 + bob);
    } }];
  });

  // ---- 上船、下船 ----
  const btn = document.createElement('button');
  btn.id = 'ferryBtn'; btn.type = 'button'; btn.hidden = true;
  document.body.append(btn);
  const NAME = { dadaocheng: '大稻埕', tamsui: '淡水' };
  const NEAR = 170;
  let waiting = null; // 在碼頭等船：'dadaocheng' / 'tamsui'
  let lastLabel = '';
  const say = (text) => { if (window.Net && Net.system) Net.system(text); };
  const dockNear = (me) => Object.keys(D).find((k) => Math.hypot(me.x - D[k].x, me.y - D[k].y) < NEAR);
  // 船還要幾秒才會停到 k 這個碼頭
  function eta(k, b) {
    if (b.at === k) return 0;
    if (b.to === k) return b.left;
    if (b.at) return b.left + SAIL;   // 停在對岸，等它開過來
    return b.left + WAIT + SAIL;      // 正往對岸開
  }
  const landing = (k) => (k === 'tamsui' ? World.PLACES.tamsuiPier : World.PLACES.pier);

  function board(me) {
    me.ride = true; me.tx = me.ty = null; waiting = null;
    say(`⛴ 上船了！藍色公路渡輪開往${NAME[boat(Date.now()).at === 'tamsui' ? 'dadaocheng' : 'tamsui']}，坐好喔～`);
    if (window.Sfx) Sfx.play('splash');
  }
  btn.addEventListener('click', () => {
    const me = Game.me;
    if (!me) return;
    if (me.ride) return; // 船開了就不能跳船，到站會自動下船
    const k = dockNear(me);
    if (!k) return;
    const b = boat(Date.now());
    if (b.at === k) board(me);
    else { waiting = k; say(`⛴ 船還在路上，大約 ${Math.ceil(eta(k, b))} 秒後到${NAME[k]}，在碼頭等一下喔`); }
  });

  let rideFrom = null;
  Game.beforeFrame.push(() => {
    const me = Game.me;
    if (!me) return;
    const b = boat(Date.now());
    if (me.ride) {
      if (rideFrom === null) rideFrom = b.at || b.to;
      // 用小地圖搭洋流跳走了：就當作下船
      if (Math.hypot(me.x - b.x, me.y - (b.y + 2)) > 300) { me.ride = false; rideFrom = null; return; }
      if (b.at && b.at !== rideFrom) { // 到站，走上碼頭
        const p = landing(b.at);
        me.ride = false; rideFrom = null; me.x = p.x; me.y = p.y;
        say(`⛴ 到${NAME[b.at]}了，下船囉！`);
        return;
      }
      me.x = b.x; me.y = b.y + 2; me.facing = b.dir;
    } else if (waiting) {
      if (dockNear(me) !== waiting) waiting = null;
      else if (b.at === waiting) board(me);
    }
    // 按鈕文字
    const k = me.ride ? null : dockNear(me);
    let label = '';
    if (me.ride) label = `⛴ 坐船中…往${NAME[rideFrom === 'tamsui' ? 'dadaocheng' : 'tamsui']}`;
    else if (k && waiting === k) label = `⛴ 等船中（${Math.ceil(eta(k, b))} 秒）`;
    else if (k) label = `⛴ 搭船去${NAME[k === 'tamsui' ? 'dadaocheng' : 'tamsui']}`;
    if (label !== lastLabel) { btn.textContent = label; btn.hidden = !label; lastLabel = label; }
  });

  window.Ferry = { boat, LEN, CYCLE, WAIT, SAIL };
})();
