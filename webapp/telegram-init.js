(function () {
  var tg = window.Telegram && window.Telegram.WebApp;
  var inside = !!(tg && (tg.initData || (tg.initDataUnsafe && tg.initDataUnsafe.user)));
  var path = location.pathname;
  var hub = /\/garden\/(index\.html)?$/.test(path);

  if (inside) {
    try { tg.ready(); tg.expand(); } catch (e) {}
    try { if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes(); } catch (e) {}
  }

  if (hub) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#0b0b0c');
    if (inside) {
      try { tg.setHeaderColor('#0b0b0c'); tg.setBackgroundColor('#0b0b0c'); } catch (e) {}
      try { if (tg.BackButton) tg.BackButton.hide(); } catch (e) {}
    }
    return;
  }

  if (!inside) return;
  try { tg.setHeaderColor('#07060c'); tg.setBackgroundColor('#07060c'); } catch (e) {}
  var back = path.indexOf('/garden/') !== -1 ? 'index.html' : 'garden/index.html';
  try {
    if (!tg.BackButton) return;
    tg.BackButton.show();
    tg.onEvent('backButtonClicked', function () { location.href = back; });
  } catch (e) {}
})();
