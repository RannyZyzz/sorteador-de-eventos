(function () {
  try {
    var stored = localStorage.getItem('sorteador-de-eventos:theme');
    var pref = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = pref === 'system' ? (dark ? 'dark' : 'light') : pref;
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.themePref = pref;
  } catch (e) {}
})();
