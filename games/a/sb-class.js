/* classroom mode (?class=1): nothing leaves the page, the screen stays on (nothing is sent anywhere) */
(function () {
  [].forEach.call(document.querySelectorAll('a[href^="http"],a[href^="//"],[data-hold]'), function (a) { a.removeAttribute('href'); a.removeAttribute('data-hold'); a.hidden = true; });
  var keep = function () { try { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(function () {}); } catch (e) {} };
  keep(); document.addEventListener('visibilitychange', keep);
})();
