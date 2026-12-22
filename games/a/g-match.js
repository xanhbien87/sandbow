/* Where is the colour? Hear a colour, tap the right cup of real sand. 3 choices, 6 rounds per game. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var POOL = ['red', 'yellow', 'blue', 'green', 'orange', 'purple', 'pink', 'brown', 'black', 'white'], bag = [], cur, round = 0, ROUNDS = 6, tier = SB.lvGet('match', 0), miss = 0;
  var host = document.createElement('div'); host.style.cssText = 'display:flex;gap:clamp(14px,4vw,40px);flex-wrap:wrap;justify-content:center;align-items:center'; stage.appendChild(host);
  dock.innerHTML = '<button class="kb big" id="hear">🔊 ' + SB.t('hear') + '</button><div class="meter"><i id="m"></i></div>';
  /* a language can word one colour its own way (whereIs_black): a bare colour name can sound like it means people */
  function say(key, c) { var own = SB.t(key + '_' + c); SB.say(own.toLowerCase() !== (key + '_' + c).toLowerCase() ? own : SB.t(key, { c: SB.color(c).inline })); }
  /* the asked colour comes from a shuffled bag: all 10 colours are asked once before any comes back, and never the same one twice in a row */
  function ask() { if (!bag.length) { bag = SB.shuffle(POOL.slice()); if (bag[bag.length - 1] === cur) bag.unshift(bag.pop()); } return bag.pop(); }
  function q() {
    busy = false; cur = ask(); var opts = SB.shuffle([cur].concat(SB.shuffle(POOL.filter(function (c) { return c !== cur; })).slice(0, 2 + tier))); host.innerHTML = '';
    opts.forEach(function (k, i) { var b = SB.swatch(k, function () { answer(k, b); }, Math.min(170, innerWidth / (tier > 1 ? 4.4 : 3.6))); b.style.animation = 'pop .5s ' + (i * 0.1) + 's both cubic-bezier(.3,1.6,.5,1)'; b._k = k; host.appendChild(b); });
    say('whereIs', cur);
  }
  var busy = false;
  function rightCup() { return [].filter.call(host.children, function (x) { return x._k === cur; })[0]; }
  function answer(k, b) {
    if (busy) return; var a = SB.at(b);
    if (k === cur) { busy = true; SB.sfx.chime(); SB.stars(a[0], a[1], 10); say('yes', k); round++; document.getElementById('m').style.width = (round / ROUNDS * 100) + '%'; SB.track('right', 3);
      b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(8deg)' }, { transform: 'scale(1)' }], { duration: 500 });
      if (round >= ROUNDS) { round = 0; tier = SB.lvNext(tier, 3, miss, ROUNDS); miss = 0; SB.lvSet('match', tier); setTimeout(function () { SB.win({ msg: SB.t('matchDone'), emoji: '🏆', again: function () { document.getElementById('m').style.width = '0'; q(); }, next: function () { document.getElementById('m').style.width = '0'; q(); }, video: (SB.cfg.pics[0] || {}).video }); }, 900); }
      else setTimeout(q, 1500);
    } else { miss++; SB.sfx.oops(); b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(0)' }], { duration: 400 }); say('no', k);
      /* no losing: after a miss the right cup wiggles as a hint */
      var right = rightCup();
      if (right) setTimeout(function () { right.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15) rotate(-8deg)' }, { transform: 'scale(1.15) rotate(8deg)' }, { transform: 'scale(1)' }], { duration: 700 }); }, 900); }
  }
  /* the hand points at the cup of the asked colour (by colour, not by its word: words change with the language) */
  SB.hintTarget = function () { return { el: busy ? null : rightCup(), kind: 'tap' }; };
  document.getElementById('hear').onclick = function () { say('whereIs', cur); };
  q();
})();
