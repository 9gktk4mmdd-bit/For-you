(function () {
  var tg = window.Telegram && window.Telegram.WebApp;
  var inside = !!(tg && (tg.initData || (tg.initDataUnsafe && tg.initDataUnsafe.user)));
  var path = location.pathname;
  var hub = /\/garden\/(index\.html)?$/.test(path);

  function putVar(name, value) {
    var root = document.documentElement;
    if (value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }

  function applyHubTheme() {
    if (!hub) return;
    var root = document.documentElement;
    var p = inside && tg.themeParams ? tg.themeParams : {};
    var mode = inside ? (tg.colorScheme === 'dark' ? 'dark' : 'light')
      : ((new Date().getHours() >= 19 || new Date().getHours() < 7) ? 'dark' : 'light');
    root.setAttribute('data-theme', mode);
    putVar('--bg', p.secondary_bg_color || p.bg_color || '');
    putVar('--card', p.section_bg_color || p.bg_color || '');
    putVar('--text', p.text_color || '');
    putVar('--hint', p.hint_color || '');
    putVar('--accent', p.accent_text_color || p.link_color || p.button_color || '');
    putVar('--separator', p.section_separator_color || '');
    var bg = p.secondary_bg_color || p.bg_color || (mode === 'dark' ? '#181818' : '#efeff4');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bg);
    if (inside) {
      try { tg.setHeaderColor(bg); tg.setBackgroundColor(bg); } catch (e) {}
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
