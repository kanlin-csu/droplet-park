// 小水滴樂園：放天燈、漂流瓶、今日洋流（這三個會經過伺服器，大家共享）
(function () {
  const $ = (id) => document.getElementById(id);
  const A = World.A;
  const isMuted = (id) => !!(window.Interact && Interact.isMuted(id));
  const play = (n) => window.Sfx && Sfx.play(n);
  const overlayOpen = () => !!document.querySelector('.overlay:not([hidden])');

  function toast(text, ms = 3500) {
    const el = $('toast');
    el.textContent = text; el.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.hidden = true; }, ms);
  }
  function stopWalking() { if (Game.me) Game.me.tx = Game.me.ty = null; }

  // ================= 放天燈 =================
  const KEEP = 30 * 60 * 1000;
  const lanterns = []; // { id, name, text, x, y, ts, seed, born }
  let clockSkew = 0; // 伺服器時間 - 本機時間，大略就好

  function addLantern(l, fresh) {
    if (!l || typeof l.x !== 'number' || lanterns.some((o) => o.ts === l.ts && o.id === l.id)) return;
    lanterns.push({ ...l, seed: (l.ts % 1000) / 159 });
    while (lanterns.length > 40) lanterns.shift();
    if (fresh && !isMuted(l.id)) Net.system(`🏮 ${l.name} 放了一盞天燈：「${l.text}」`);
  }
  function lanternPos(l, now) {
    const s = Math.max(0, (now + clockSkew - l.ts) / 1000);
    const rise = 1 - (1 - Math.min(1, s / 45)) ** 2; // 一開始飛得快，慢慢停在天上
    return {
      s,
      x: l.x + Math.sin(s * 0.35 + l.seed) * 14 + s * 0.04,
      y: l.y - 40 - rise * 280 - s * 0.05,
      alpha: s < 1200 ? 1 : Math.max(0, 1 - (s - 1200) / 600), // 20 分鐘後慢慢淡掉
    };
  }
  Game.overlays.push((ctx, t) => {
    const now = Date.now();
    for (let i = lanterns.length - 1; i >= 0; i--) {
      const l = lanterns[i];
      if (now + clockSkew - l.ts > KEEP) { lanterns.splice(i, 1); continue; }
      const p = lanternPos(l, now);
      const x = A(p.x), y = A(p.y);
      const flick = Math.floor(t * 6 + l.seed * 7) % 3;
      ctx.globalAlpha = p.alpha * 0.16;
      ctx.fillStyle = '#ffcc66';
      ctx.fillRect(x - 6, y - 6, 13, 15);
      ctx.globalAlpha = p.alpha * 0.22;
      ctx.fillRect(x - 3, y - 3, 7, 9);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = '#8e2b1c'; ctx.fillRect(x - 1, y - 1, 3, 1);
      ctx.fillStyle = '#e8572a'; ctx.fillRect(x - 2, y, 5, 5);
      ctx.fillStyle = '#ffd54f'; ctx.fillRect(x - 1, y + 1, 3, 3);
      ctx.fillStyle = flick ? '#fff3b0' : '#ffe082'; ctx.fillRect(x, y + 2, 1, 1);
      ctx.fillStyle = '#c0391b'; ctx.fillRect(x - 1, y + 5, 3, 1);
      if (flick !== 2) { ctx.fillStyle = '#ffb300'; ctx.fillRect(x, y + 6, 1, 1); }
    }
    ctx.globalAlpha = 1;
  });
  // 剛放的天燈，旁邊飄著心願（只有前 15 秒，或你走到附近）
  Game.textOverlays.push((ctx, nowMs, visible) => {
    const now = Date.now(), me = Game.me;
    ctx.font = `12px ${Game.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (const l of lanterns) {
      if (isMuted(l.id)) continue;
      const p = lanternPos(l, now);
      const near = me && Math.hypot(me.x - l.x, me.y - l.y) < 200; // 站在放天燈的地方附近
      if (!(p.s < 15 || near) || !visible(p.x, p.y, 40)) continue;
      ctx.globalAlpha = near ? p.alpha : p.alpha * Math.min(1, (15 - p.s) / 3);
      const w = ctx.measureText(l.text).width + 10;
      ctx.fillStyle = 'rgba(40,20,10,.7)';
      ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y - 30), Math.round(w), 18);
      ctx.fillStyle = '#ffe9c2';
      ctx.fillText(l.text, p.x, p.y - 14);
    }
    ctx.globalAlpha = 1;
  });

  const lanternPanel = $('lanternPanel'), lanternInput = $('lanternInput');
  $('lanternBtn').addEventListener('click', () => {
    if (!Net.online) { toast('要連上樂園才能放天燈喔'); return; }
    lanternPanel.hidden = false; stopWalking();
    setTimeout(() => lanternInput.focus(), 50);
  });
  $('lanternClose').addEventListener('click', () => { lanternPanel.hidden = true; });
  $('lanternForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (Net.lantern(lanternInput.value.trim().slice(0, 30))) {
      lanternInput.value = '';
      lanternPanel.hidden = true;
      play('chime');
    }
  });

  // ================= 漂流瓶 =================
  const bottleBtn = $('bottleBtn'), bottlePanel = $('bottlePanel'), bottleInput = $('bottleInput');
  Game.beforeFrame.push(() => {
    const me = Game.me;
    bottleBtn.hidden = !me || overlayOpen() || !World.inWater(me.x, me.y, 90);
  });
  bottleBtn.addEventListener('click', () => {
    if (!Net.online) { toast('要連上樂園才能丟漂流瓶喔'); return; }
    $('bottleRead').hidden = true;
    bottlePanel.hidden = false; stopWalking();
  });
  $('bottleClose').addEventListener('click', () => { bottlePanel.hidden = true; });
  $('bottlePick').addEventListener('click', () => { if (Net.pick()) $('bottlePick').disabled = true; setTimeout(() => { $('bottlePick').disabled = false; }, 2000); });
  $('bottleForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = bottleInput.value.trim().slice(0, 60);
    if (text && Net.bottle(text)) bottleInput.value = '';
  });
  function ago(ts) {
    const m = Math.max(0, Math.round((Date.now() + clockSkew - ts) / 60000));
    if (m < 1) return '剛剛';
    if (m < 60) return `${m} 分鐘前`;
    if (m < 1440) return `${Math.round(m / 60)} 小時前`;
    return `${Math.round(m / 1440)} 天前`;
  }

  // ================= 今日洋流 =================
  const flowEl = $('flow');
  let flowN = 0;
  function setFlow(n) {
    if (!Number.isFinite(n) || n === flowN) return;
    flowN = n;
    $('flowN').textContent = n;
    flowEl.classList.remove('pulse'); void flowEl.offsetWidth; flowEl.classList.add('pulse');
  }

  window.Wishes = {
    welcome(m) {
      if (Array.isArray(m.lanterns)) {
        const newest = m.lanterns.reduce((a, l) => Math.max(a, l.ts || 0), 0);
        if (newest && newest > Date.now()) clockSkew = newest - Date.now();
        for (const l of m.lanterns) addLantern(l, false);
      }
      if (Number.isFinite(m.flow)) { flowN = -1; setFlow(m.flow); }
    },
    handle(m) {
      switch (m.t) {
        case 'lantern':
          if (m.l && m.l.ts) clockSkew = m.l.ts - Date.now();
          addLantern(m.l, true);
          break;
        case 'flow': setFlow(m.n); break;
        case 'flowMile':
          setFlow(Math.max(flowN, m.n));
          Net.system(`🌊 今天大家一起匯聚了 ${m.n} 滴洋流！謝謝每一個抱抱、每一盞天燈。`);
          toast(`🌊 今日洋流滿 ${m.n} 滴了！`, 4500);
          play('done');
          break;
        case 'bottleSent':
          toast('🍶 瓶子漂走了，會有人撿到的');
          play('splash');
          break;
        case 'bottle':
          $('bottleRead').hidden = false;
          if (m.none) {
            $('bottleText').textContent = '河上現在沒有別人的瓶子。你先丟一個吧？';
            $('bottleFrom').textContent = '';
          } else {
            $('bottleText').textContent = `「${m.text}」`;
            $('bottleFrom').textContent = `—— ${m.name}，${ago(m.ts)}丟的`;
            play('chest');
          }
          break;
      }
    },
  };
})();
