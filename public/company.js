// 小水滴樂園：一個人來也不孤單
// 1. 小水滴夥伴：跟在你身後（只有你看得到）
// 2. 營火陪伴時光：在營火邊坐著，會有路過的小水滴來同坐
// 3. 地標留言：在地標留一句話給後來的人（經過伺服器，大家共享）
(function () {
  const $ = (id) => document.getElementById(id);
  const PL = World.PLACES;
  const play = (n) => window.Sfx && Sfx.play(n);
  const overlayOpen = () => !!document.querySelector('.overlay:not([hidden])');
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function local(key, name, look, x, y) {
    const id = 'local:' + key;
    let p = Game.players.get(id);
    if (!p) { p = Game.makePlayer(id, name, x, y); Game.players.set(id, p); }
    p.name = name; p.look = Object.assign(Avatar.makeLook(name), look); p.npc = true; p.local = true;
    return p;
  }
  function stepTo(p, tx, ty, dt, speed) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    p.moving = d > 6;
    if (d > 3) {
      const k = Math.min(1, (speed * dt) / d);
      p.x += dx * k; p.y += dy * k;
      if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
    }
    return d;
  }

  // ================= 小水滴夥伴 =================
  const PAL_KEY = 'droplet:pal';
  const palSt = (() => { try { return JSON.parse(localStorage.getItem(PAL_KEY) || 'null'); } catch { return null; } })() || { on: false, name: '小滴', hue: 190 };
  const savePal = () => { try { localStorage.setItem(PAL_KEY, JSON.stringify(palSt)); } catch { /* 無痕模式 */ } };
  const PAL_LINES = ['我在這裡喔 💧', '走累了就休息一下', '今天也辛苦了', '我們慢慢走', '你不是一個人', '有我陪你 🫧', '天氣好的話，我們去河邊吧', '想哭也沒關係'];
  let pal = null, palIdle = 0, palSaid = 0;
  function palLook() { return { hue: palSt.hue, sat: 70, light: 64, accessory: 'leaf', accHue: (palSt.hue + 120) % 360, eyes: 'sparkle', blush: true }; }
  function setPal(on) {
    palSt.on = on; savePal();
    if (!on && pal) { Game.players.delete(pal.id); pal = null; }
    renderPal();
  }

  // ================= 營火陪伴時光 =================
  const GUESTS = [
    ['晚歸的小水滴', { hue: 260, accessory: 'headphones', eyes: 'sleepy' }],
    ['路過的小水滴', { hue: 30, accessory: 'scarf', eyes: 'happy' }],
    ['剛下班的小水滴', { hue: 200, accessory: 'beanie', eyes: 'dot' }],
    ['睡不著的小水滴', { hue: 320, accessory: 'star', eyes: 'sleepy' }],
  ];
  const GUEST_LINES = [
    ['可以坐你旁邊嗎？', '火好暖喔', '我也是一個人來的', '今天有點累，坐一下就好', '我們不用說話也沒關係'],
    ['你也睡不著嗎？', '星星好多', '能遇到你真好', '明天我們都會好一點的', '再坐一下下'],
  ];
  let guest = null, still = 0;
  const C = World.CAMPFIRE;

  let lastT = 0;
  Game.beforeFrame.push((t, now) => {
    const me = Game.me;
    if (!me) return;
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;

    // 夥伴跟著走
    if (palSt.on) {
      if (!pal) pal = local('pal', palSt.name, palLook(), me.x - 40, me.y + 10);
      const far = Math.hypot(me.x - pal.x, me.y - pal.y);
      if (far > 500) { pal.x = me.x - 40; pal.y = me.y + 10; }
      stepTo(pal, me.x - me.facing * 42, me.y + 12, dt, far > 120 ? 260 : 160);
      palIdle = me.moving ? 0 : palIdle + dt;
      if (palIdle > 18 && now - palSaid > 25000) { palSaid = now; Game.say(pal, pick(PAL_LINES)); }
    }

    // 營火邊坐著不動，就會有人過來
    const atFire = Math.hypot(me.x - C.x, me.y - C.y) < 190;
    still = atFire && !me.moving ? still + dt : 0;
    if (!guest && still > 6 && !overlayOpen()) {
      const [name, look] = pick(GUESTS), a = Math.random() * Math.PI * 2;
      const p = local('guest', name, look, me.x + Math.cos(a) * 320, me.y + Math.sin(a) * 200);
      guest = { p, state: 'come', lines: pick(GUEST_LINES), i: 0, said: 0 };
    }
    if (guest) {
      const g = guest, p = g.p;
      if (g.state === 'come') {
        const side = me.x > C.x ? 1 : -1;
        if (stepTo(p, me.x + side * 48, me.y + 6, dt, 70) < 6) { g.state = 'sit'; g.said = now - 9000; p.facing = -side; }
      } else if (g.state === 'sit') {
        p.moving = false;
        if (now - g.said > 12000) { g.said = now; Game.say(p, g.lines[g.i++ % g.lines.length]); }
        if (!atFire || Math.hypot(me.x - p.x, me.y - p.y) > 220) {
          Game.say(p, '下次見 👋'); g.state = 'leave'; g.out = { x: p.x + (p.x > C.x ? 400 : -400), y: p.y + 120 };
        }
      } else if (stepTo(p, g.out.x, g.out.y, dt, 80) < 10) {
        Game.players.delete(p.id); guest = null;
      }
    }

    noteTick(now);
  });

  // ================= 地標留言 =================
  const [ax, ay] = World.G(121.552, 25.0745), [sx, sy] = World.G(121.503, 25.103);
  const SPOTS = {
    tw101: ['台北 101', PL.tw101], elephant: ['象山', PL.elephant], grand: ['圓山大飯店', PL.grand],
    redhouse: ['西門紅樓', PL.redhouse], pier: ['大稻埕碼頭', PL.pier], maokong: ['貓空', PL.maokong],
    campfire: ['大安森林公園', World.CAMPFIRE], airport: ['松山機場', { x: ax, y: ay }], shezi: ['社子島', { x: sx, y: sy }],
  };
  const noteBtn = $('noteBtn'), notePanel = $('notePanel');
  let here = null, peeked = {}, openK = null;
  function noteTick(now) {
    const me = Game.me;
    let k = null;
    for (const [key, [, p]] of Object.entries(SPOTS)) if (Math.hypot(me.x - p.x, me.y - p.y) < 170) { k = key; break; }
    if (k !== here) {
      here = k;
      if (k && !peeked[k] && Net.send({ t: 'notes', k })) peeked[k] = 'peek'; // 第一次走到，偷看一下有沒有留言
    }
    noteBtn.hidden = !here || overlayOpen();
    if (here) noteBtn.textContent = `📝 ${SPOTS[here][0]}的留言`;
  }
  noteBtn.addEventListener('click', () => {
    if (!Net.online) { toast('要連上樂園才能看留言喔'); return; }
    openK = here;
    $('noteTitle').textContent = `📝 留在${SPOTS[here][0]}的話`;
    $('noteList').innerHTML = '<li class="hint">讀取中…</li>';
    notePanel.hidden = false;
    if (Game.me) Game.me.tx = Game.me.ty = null;
    Net.send({ t: 'notes', k: here });
  });
  $('noteClose').addEventListener('click', () => { notePanel.hidden = true; openK = null; });
  $('noteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('noteInput').value.trim().slice(0, 40);
    if (text && openK && Net.send({ t: 'note', k: openK, text })) $('noteInput').value = '';
  });
  function ago(ts) {
    const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return '剛剛'; if (m < 60) return `${m} 分鐘前`; if (m < 1440) return `${Math.round(m / 60)} 小時前`;
    return `${Math.round(m / 1440)} 天前`;
  }
  function notes(m) {
    const list = Array.isArray(m.list) ? m.list : [];
    if (peeked[m.k] === 'peek') {
      peeked[m.k] = true;
      if (list.length && m.k === here) toast(`📝 ${SPOTS[m.k][0]}有 ${list.length} 句前人留下的話，按下面的按鈕看看`, 4500);
    }
    if (m.k !== openK) return;
    const ul = $('noteList');
    ul.textContent = '';
    if (!list.length) { const li = document.createElement('li'); li.className = 'hint'; li.textContent = '這裡還沒有人留話。你當第一個吧？'; ul.append(li); }
    for (const n of list.slice().reverse()) {
      const li = document.createElement('li');
      const p = document.createElement('p'); p.textContent = `「${n.text}」`;
      const s = document.createElement('span'); s.textContent = `—— ${n.name}，${ago(n.ts)}`;
      li.append(p, s); ul.append(li);
    }
    if (m.sent) { toast('📝 留好了，後來的人會看到'); play('chime'); }
  }

  // ================= 夥伴設定（在委託面板裡） =================
  function renderPal() {
    $('palToggle').textContent = palSt.on ? '🫧 請夥伴先休息' : '🫧 帶一滴小夥伴';
    $('palName').value = palSt.name;
  }
  $('palToggle').addEventListener('click', () => { setPal(!palSt.on); if (palSt.on) toast(`🫧 ${palSt.name}會跟著你走（只有你看得到）`); });
  $('palName').addEventListener('change', () => {
    palSt.name = $('palName').value.trim().slice(0, 6) || '小滴';
    palSt.hue = [...palSt.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
    savePal();
    if (pal) local('pal', palSt.name, palLook(), pal.x, pal.y);
    renderPal();
  });
  renderPal();

  function toast(text, ms = 3500) {
    const el = $('toast'); el.textContent = text; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, ms);
  }

  window.Company = { notes, setPal, SPOTS, get guest() { return guest && guest.p; } };
})();
