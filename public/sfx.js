// 小水滴樂園：點陣音效與營火小音樂（用 WebAudio 現場合成，不用下載音檔）
// 預設關閉，按上方 🔇 打開；設定記在瀏覽器
(function () {
  let on = false;
  try { on = localStorage.getItem('droplet:sound') === 'on'; } catch { /* 忽略 */ }
  let ac = null, master = null, musicTimer = 0;

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.18;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  // 一個方波／三角波的小音符
  function tone(freq, start, dur, type = 'square', vol = 0.5) {
    const a = ctx();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    const t = a.currentTime + start;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const N = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI 音高

  const SOUNDS = {
    pop: () => tone(N(84), 0, 0.08, 'square', 0.3),
    chime: () => { tone(N(76), 0, 0.25, 'triangle'); tone(N(83), 0.08, 0.35, 'triangle'); },
    chest: () => [72, 76, 79, 84].forEach((n, i) => tone(N(n), i * 0.07, 0.2)),
    stamp: () => { tone(N(60), 0, 0.12, 'square', 0.4); tone(N(67), 0.06, 0.18, 'square', 0.3); },
    done: () => [67, 72, 76, 79, 84, 88].forEach((n, i) => tone(N(n), i * 0.09, 0.3, 'triangle')),
    splash: () => [88, 84, 81, 76, 72].forEach((n, i) => tone(N(n), i * 0.05, 0.18, 'triangle', 0.35)),
    // 隨機的五聲音階小樂句（原創、每次都不一樣）
    sing: () => { const sc = [72, 74, 76, 79, 81, 84]; for (let i = 0; i < 6; i++) tone(N(sc[Math.floor(Math.random() * sc.length)]), i * 0.32, 0.3, 'triangle', 0.3); },
    boom: () => { tone(N(48), 0, 0.4, 'triangle', 0.6); tone(N(72 + Math.floor(Math.random() * 12)), 0.05, 0.5, 'triangle', 0.3); },
  };

  function play(name) {
    if (!on || !SOUNDS[name]) return;
    try { SOUNDS[name](); } catch { /* 瀏覽器不支援就算了 */ }
  }

  // 營火邊的小音樂：五聲音階隨機的輕柔音符
  const SCALE = [60, 62, 64, 67, 69, 72, 74, 76];
  function music() {
    clearTimeout(musicTimer);
    if (!on) return;
    const me = window.Game && Game.me;
    const nearFire = me && Math.hypot(me.x - World.CAMPFIRE.x, me.y - World.CAMPFIRE.y) < 500;
    if (nearFire) {
      const n = SCALE[Math.floor(Math.random() * SCALE.length)];
      tone(N(n), 0, 1.2, 'triangle', 0.18);
      if (Math.random() < 0.3) tone(N(n - 12), 0, 1.6, 'triangle', 0.12);
    }
    musicTimer = setTimeout(music, 700 + Math.random() * 900);
  }

  const btn = document.getElementById('soundBtn');
  function render() { btn.textContent = on ? '🔊' : '🔇'; btn.title = on ? '關掉音效' : '打開音效'; }
  btn.addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem('droplet:sound', on ? 'on' : 'off'); } catch { /* 忽略 */ }
    render();
    if (on) { ctx(); play('chime'); music(); }
  });
  render();
  // 瀏覽器規定要先有使用者動作才能出聲音
  window.addEventListener('pointerdown', () => { if (on && !musicTimer) music(); }, { once: true });

  window.Sfx = { play };
})();
