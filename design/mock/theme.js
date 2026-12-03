/* 昼・夕方・夜の自動切り替え。6:00〜15:59 = 昼、16:00〜18:59 = 夕方、それ以外 = 夜。1分ごとに再判定。 */
(function () {
  var root = document.documentElement;
  var J = (window.JfTheme = window.JfTheme || {});
  J.mode = root.getAttribute('data-force') || 'auto'; // auto | day | dusk | night
  J.auto = function () {
    var h = new Date().getHours();
    if (h >= 6 && h < 16) return 'day';
    if (h >= 16 && h < 19) return 'dusk';
    return 'night';
  };
  J.effective = function () {
    return J.mode === 'auto' ? J.auto() : J.mode;
  };
  J.apply = function () {
    root.setAttribute('data-theme', J.effective());
  };
  J.set = function (m) {
    J.mode = m;
    J.apply();
  };
  J.apply();
  setInterval(J.apply, 60000);
})();
