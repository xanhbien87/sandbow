/* Sand Lanterns: thin starter kept inside the page. The living world (sb-world.js) and the game (w-lanterns.js) load after it, so the page itself stays small. */
(function () {
  'use strict';
  var GAME = 'lanterns', A = SB.cfg.assets || '/games/a/', st = document.createElement('style');
  st.textContent = '.play.world{background:linear-gradient(#63b9ea,#b4e3f2 50%,#ffeccb 78%,#f8cd90)}.play.world::before,.play.world::after{display:none}.play.world .stage{position:absolute;inset:0;padding:0;display:block}.play.world .dock{display:none}' +
    '.play.world .title-bubble{display:none}.wcv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}' +
    '.wbt{all:unset;position:absolute;pointer-events:none;border-radius:50%}.wbt:focus-visible{outline:5px solid #3b2a4a;outline-offset:2px}';
  document.head.appendChild(st); document.querySelector('.play').classList.add('world');
  SB.bubble(SB.t('lanHint'));
  var WORDS = [SB.t('lanDone'), SB.t('lanFill')];   // used by w-lanterns.js: the page keeps only the strings its own scripts name
  function js(f, next, n) { var s = document.createElement('script'); n = n || 0; s.src = A + f + '?v=' + (SB.cfg.av || 0); s.onload = next; s.onerror = function () { s.remove(); if (n++ < 2) setTimeout(function () { js(f, next, n); }, 800); }; document.head.appendChild(s); }
  js('sb-world.js', function () { js('w-' + GAME + '-2.js', function () {}); });
})();
