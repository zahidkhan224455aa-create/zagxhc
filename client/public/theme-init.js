/* Runs before React renders so the saved theme and language apply without a flash. */
(function () {
  var root = document.documentElement;
  var theme = 'light';
  var lang = 'en';
  try {
    var storedTheme = localStorage.getItem('bakhte.v1.theme');
    if (storedTheme === 'dark' || storedTheme === 'light') {
      theme = storedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      theme = 'dark';
    }
    var storedLang = localStorage.getItem('bakhte.v1.lang');
    if (storedLang === 'en' || storedLang === 'ps' || storedLang === 'fa') {
      lang = storedLang;
    } else if (navigator.language) {
      var nav = navigator.language.toLowerCase();
      if (nav.indexOf('ps') === 0) lang = 'ps';
      else if (nav.indexOf('fa') === 0 || nav.indexOf('prs') === 0) lang = 'fa';
    }
  } catch (e) {
    /* storage may be blocked; fall back to defaults */
  }
  root.dataset.theme = theme;
  root.lang = lang;
  root.dir = lang === 'en' ? 'ltr' : 'rtl';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta && window.matchMedia) {
    // Keep the meta in sync for browsers that ignore media-qualified theme-color.
    var isDark = theme === 'dark';
    meta.setAttribute('media', isDark ? '(prefers-color-scheme: dark)' : '(prefers-color-scheme: light)');
  }
})();
