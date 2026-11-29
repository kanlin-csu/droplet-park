// 伯洋小水滴與金句寶箱用的語錄：全部是沈伯洋公開說過的原句，不改寫、不新增。
// 新增時：只加你在新聞原文中親眼看到的原話，附上出處 src；
// 數量變動時要同步修改 src/index.js 的 QUOTE_COUNT。
(function () {
  const SRC = {
    mirror: { name: '鏡週刊・敗選感言全文（2026/11/28）', url: 'https://www.mirrormedia.mg/story/20261128edi056' },
    udn: { name: '聯合新聞網・敗選感言全文（2026/11/28）', url: 'https://udn.com/news/story/125078/9908281' },
    ettoday: { name: 'ETtoday・臉書敗選感言全文（2026/11/28）', url: 'https://www.ettoday.net/news/20261128/3280202.htm' },
    ltn1128: { name: '自由時報・敗選喊不後悔（2026/11/28）', url: 'https://news.ltn.com.tw/news/politics/breakingnews/5656745' },
    ltn1114: { name: '自由時報・洋流祭（2026/11/14）', url: 'https://news.ltn.com.tw/news/politics/breakingnews/5640936' },
    nownews: { name: 'NOWnews（2026/10/04）', url: 'https://www.nownews.com/news/6880583' },
  };
  const items = [
    ['輸掉選舉的是沈伯洋，你們沒有輸', 'mirror'],
    ['我的座右銘是：最短的捷徑是繞遠路', 'mirror'],
    ['今天晚上，又多了一段。', 'mirror'],
    ['這條路是我們一起選的，謝謝你陪我走完。', 'mirror'],
    ['因為，我還在，你也還在。', 'mirror'],
    ['只要大家心裡有愛，就不會傾敗。', 'mirror'],
    ['洋流今天沒有把我送進市政府，但它把幾十萬人，送進了公共生活。', 'mirror'],
    ['台北，謝謝你。晚安。', 'mirror'],
    ['永遠不要懷疑自己是有力量的，也不用懷疑我們所堅持的價值。', 'udn'],
    ['這一路走來，我相信所有的付出都不會白費，任何努力過的眼淚都不會白流。', 'udn'],
    ['有大家在，台北一定會越來越好。', 'udn'],
    ['這裡不是航道的終點，是一個新旅程的開端。', 'udn'],
    ['明天，我們的家台北，還是會一樣美麗。', 'udn'],
    ['結果不如人意，但過程並非毫無意義。', 'udn'],
    ['這些經歷，都沒有人能夠拿得走。', 'udn'],
    ['謝謝每一位投給我的市民，也謝謝沒有投給我、但願意聽我把政見講完的市民。', 'udn'],
    ['回顧歷史，不如見證歷史；見證歷史，不如參與歷史；參與歷史，不如創造歷史。', 'ltn1114'],
    ['大家是串聯在一起的，洋流是有勇氣的。所以大家不要覺得自己是孤單的', 'nownews'],
    ['所以期待我們在未來的旅途當中，我們還能夠相遇好不好？', 'ltn1128'],
  ].map(([text, s]) => ({ text, source: SRC[s].name, url: SRC[s].url }));

  window.QUOTES = {
    items,
    lines: items.map((q) => q.text),
    source: '沈伯洋公開發言',
  };
})();
