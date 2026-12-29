(function () {
  var tg = window.Telegram && window.Telegram.WebApp;
  var inside = !!(tg && (tg.initData || (tg.initDataUnsafe && tg.initDataUnsafe.user)));
  var path = location.pathname;
  var hub = /\/garden\/(index\.html)?$/.test(path);
  var chrome = { light: '#f3efe5', dark: '#0b0b0c' };

  function applyHubTheme() {
    if (!hub) return;
    var mode = inside ? (tg.colorScheme === 'dark' ? 'dark' : 'light')
      : ((new Date().getHours() >= 19 || new Date().getHours() < 7) ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', mode);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', chrome[mode]);
    if (inside) {
      try { tg.setHeaderColor(chrome[mode]); tg.setBackgroundColor(chrome[mode]); } catch (e) {}
    }
  }

  if (inside) {
    try { tg.ready(); tg.expand(); } catch (e) {}
    try { if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes(); } catch (e) {}
  }

  applyHubTheme();

  if (hub) {
    if (inside && tg && typeof tg.onEvent === 'function') {
      try { tg.onEvent('themeChanged', applyHubTheme); } catch (e) {}
    }
    setInterval(applyHubTheme, 60000);
    if (inside) {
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
