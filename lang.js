/* Remembers the visitor's manual EN / NL choice (cookie + localStorage).
   The Netlify Edge Function reads the cookie "dwa_lang"; this script keeps it in sync
   and applies a stored choice when cookies were cleared but localStorage still has it. */
(function () {
  'use strict';
  var KEY = 'dwa_lang';
  function readCookie() {
    var m = document.cookie.match(/(?:^|;\s*)dwa_lang=(en|nl)(?:;|$)/);
    return m ? m[1] : null;
  }
  function readStored() {
    try { var v = localStorage.getItem(KEY); return v === 'en' || v === 'nl' ? v : null; } catch (e) { return null; }
  }
  function remember(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    document.cookie = KEY + '=' + lang + '; Path=/; Max-Age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
  }
  var links = Array.prototype.slice.call(document.querySelectorAll('.lang-switch a[hreflang]'));
  links.forEach(function (link) {
    link.addEventListener('click', function () {
      var lang = link.getAttribute('hreflang');
      if (lang === 'en' || lang === 'nl') remember(lang);
    });
  });

  var cookie = readCookie();
  var params = new URLSearchParams(location.search);
  var requested = params.get('lang');
  if (requested === 'en' || requested === 'nl') {
    // Only reached when no edge function handled ?lang (e.g. local preview): remember and clean the URL.
    remember(requested);
    params.delete('lang');
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params.toString() : '') + location.hash);
    return;
  }
  if (cookie) {
    try { localStorage.setItem(KEY, cookie); } catch (e) {}
    return;
  }
  var stored = readStored();
  if (!stored) return;
  remember(stored);
  var pageLang = document.documentElement.lang === 'nl' ? 'nl' : 'en';
  if (stored === 'nl' && pageLang === 'en') {
    var target = links.filter(function (l) { return l.getAttribute('hreflang') === 'nl'; })[0];
    if (target) location.replace(target.getAttribute('href').split('?')[0].split('#')[0] + location.hash);
  }
})();
