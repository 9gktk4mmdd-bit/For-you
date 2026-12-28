(function () {
  var tg = window.Telegram && window.Telegram.WebApp;
  if (!tg) return;
  var inside = !!(tg.initData || (tg.initDataUnsafe && tg.initDataUnsafe.user));
  if (!inside) return;
  try { tg.ready(); tg.expand(); } catch (e) {}
  try { tg.setHeaderColor('#07060c'); tg.setBackgroundColor('#07060c'); } catch (e) {}
  try { if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes(); } catch (e) {}
  var path = location.pathname;
  var back = null;
  if (/\/garden\/(index\.html)?$/.test(path)) back = null;
  else if (path.indexOf('/garden/') !== -1) back = 'index.html';
  else back = 'garden/index.html';
  try {
    if (!tg.BackButton) return;
    if (back) {
      tg.BackButton.show();
      tg.onEvent('backButtonClicked', function () { location.href = back; });
    } else {
      tg.BackButton.hide();
    }
  } catch (e) {}
})();
