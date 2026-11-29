// 小水滴樂園：操作教學（「❓ 怎麼玩」按鈕，第一次進場自動打開一次）
(function () {
  const $ = (id) => document.getElementById(id);
  const modal = $('helpModal');
  const KEY = 'droplet:helped';
  function open() {
    modal.hidden = false;
    modal.querySelector('.help-card').scrollTop = 0;
    if (window.Game && Game.me) Game.me.tx = Game.me.ty = null;
  }
  $('helpBtn').addEventListener('click', open);
  $('helpJoin').addEventListener('click', open);
  $('helpClose').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
  // 第一次走進樂園時自動打開
  $('joinForm').addEventListener('submit', () => {
    let seen = false;
    try { seen = localStorage.getItem(KEY) === '1'; localStorage.setItem(KEY, '1'); } catch { /* 無痕模式 */ }
    if (!seen) setTimeout(open, 900);
  });
})();
