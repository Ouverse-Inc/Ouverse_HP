// 確認用: URL に ?motion=on を付けると、OS の「視差効果を減らす」設定を無視して動きを再生する（試作の確認専用）
(function () {
  if (!/[?&]motion=on\b/.test(location.search)) return;
  var orig = window.matchMedia.bind(window);
  window.matchMedia = function (q) {
    if (/prefers-reduced-motion:\s*reduce/.test(q)) q = 'not all';
    else if (/prefers-reduced-motion:\s*no-preference/.test(q)) q = 'all';
    return orig(q);
  };
  function rewrite(rules) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.media && r.media.mediaText) {
        var t = r.media.mediaText;
        if (/prefers-reduced-motion:\s*reduce/.test(t)) r.media.mediaText = 'not all';
        else if (/prefers-reduced-motion:\s*no-preference/.test(t)) r.media.mediaText = 'all';
      }
      if (r.cssRules) rewrite(r.cssRules);
    }
  }
  function apply() {
    for (var i = 0; i < document.styleSheets.length; i++) {
      try { rewrite(document.styleSheets[i].cssRules); } catch (e) {}
    }
  }
  document.addEventListener('DOMContentLoaded', apply);
  new MutationObserver(apply).observe(document.documentElement, { childList: true, subtree: true });
})();
