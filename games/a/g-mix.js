/* Colour mixing: pour one cup of sand into another and watch the new colour swirl in. Find all 8 colours to win. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock');
  /* round 4: every one of the 9 pairs makes a colour (no dead taps); black darkens: black+red = brown, black+yellow = olive green */
  var MIX = { 'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple', 'red+white': 'pink', 'blue+white': 'lightblue', 'black+white': 'grey', 'red+red': 'red', 'black+red': 'brown', 'black+yellow': 'green' }, NEED = 8;
  var A = null, B = null, found = {}, goal = null, GOALS = ['orange', 'green', 'purple', 'pink', 'lightblue', 'grey', 'brown'];
  stage.innerHTML = '<div style="display:flex;align-items:center;gap:clamp(10px,3vw,30px);flex-wrap:wrap;justify-content:center">' +
    '<div id="ca" class="cup"></div><div style="font:700 2.4rem var(--f-head)">+</div><div id="cb" class="cup"></div><div style="font:700 2.4rem var(--f-head)">=</div>' +
    '<div id="res" style="width:clamp(120px,26vw,200px);aspect-ratio:1;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 8px #fff,0 0 0 4px #0001,0 8px 0 #0002;display:grid;place-items:center;font-size:48px">❔</div></div>';
  var st = document.createElement('style'); st.textContent = '.cup{width:clamp(90px,20vw,150px);aspect-ratio:1;border-radius:50%;background:#fff center/cover;box-shadow:inset 0 0 0 6px #fff,0 6px 0 #0002;display:grid;place-items:center;font-size:40px;color:#0003}@media (orientation:landscape) and (max-height:500px){.cup{width:min(26svh,100px)}#res{width:min(32svh,120px)!important}}'; document.head.appendChild(st);
  dock.innerHTML = '<div id="pa" style="display:flex;gap:8px"></div><div style="width:2px;height:50px;background:#0001"></div><div id="pb" style="display:flex;gap:8px"></div><div id="found" style="display:flex;gap:6px"></div>';
  ['red', 'blue', 'black'].forEach(function (k) { document.getElementById('pa').appendChild(SB.swatch(k, function (kk, el) { A = kk; SB.select(document.getElementById('pa'), el); setCup('ca', kk); })); });
  ['yellow', 'white', 'red'].forEach(function (k) { document.getElementById('pb').appendChild(SB.swatch(k, function (kk, el) { B = kk; SB.select(document.getElementById('pb'), el); setCup('cb', kk); })); });
  function setCup(id, k) { var c = SB.cfg.swatch[k], el = document.getElementById(id); el.style.backgroundImage = c ? 'url(' + SB.cfg.assets + c + ')' : ''; el.style.backgroundColor = SB.color(k).hex; el.textContent = '';
    el.animate([{ transform: 'scale(.7)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 350 }); SB.sfx.tap(); SB.say(SB.color(k).name); mix(); }
  function mix() {
    if (!A || !B) return; var key = [A, B].sort().join('+'), r = MIX[key], res = document.getElementById('res');
    if (!r) { res.style.background = '#fff'; res.textContent = '🤔'; SB.bubble(SB.t('mixTry')); return; }
    SB.sfx.pour(900); res.textContent = '';
    res.style.background = 'conic-gradient(' + SB.color(A).hex + ' 0 25%,' + SB.color(B).hex + ' 0 50%,' + SB.color(A).hex + ' 0 75%,' + SB.color(B).hex + ' 0)';
    res.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(720deg)' }], { duration: 900, easing: 'ease-in-out' });
    var a0 = A, b0 = B; clearTimeout(mix.t); mix.t = setTimeout(function () { var A = a0, B = b0;
      var c = SB.cfg.swatch[r]; res.style.background = (c ? 'url(' + SB.cfg.assets + c + ') center/cover,' : '') + SB.color(r).hex; var a = SB.at(res); SB.stars(a[0], a[1], 12); SB.sfx.chime();
      SB.say(SB.t('mix', { a: SB.color(A).inline, b: SB.color(B).inline, c: SB.color(r).inline }));
      if (!found[r]) { found[r] = 1; if (goal === r) setTimeout(nextGoal, 1200); SB.track('mix', 6); var d = document.createElement('span'); d.style.cssText = 'width:22px;height:22px;border-radius:50%;background:' + SB.color(r).hex + ';box-shadow:0 0 0 2px #fff'; document.getElementById('found').appendChild(d);
        if (GOALS.every(function (g) { return found[g]; })) setTimeout(function () { SB.win({ msg: SB.t('mixDone'), emoji: '🧪', again: reset, next: reset, video: (SB.cfg.pics[0] || {}).video }); }, 1600); }
    }, 900);
  }
  /* round 5: a goal for every mix ("Make orange!", shown as a colour chip for non-readers); free play always still counts */
  function nextGoal() { var left = GOALS.filter(function (g) { return !found[g]; }); goal = left.length ? left[0] : null; var chip = document.getElementById('goal');
    if (!chip) { chip = document.createElement('div'); chip.id = 'goal'; chip.setAttribute('aria-hidden', 'true'); chip.style.cssText = 'position:absolute;top:70px;right:14px;width:64px;height:64px;border-radius:50%;box-shadow:0 0 0 5px #fff,0 5px 0 #0003;z-index:3'; stage.style.position = 'relative'; stage.appendChild(chip); }
    chip.style.display = goal ? '' : 'none'; if (goal) { chip.style.background = SB.color(goal).hex; setTimeout(function () { SB.say(SB.t('makeColor', { c: SB.color(goal).inline })); }, 1400); } }
  function reset() { found = {}; document.getElementById('found').innerHTML = ''; nextGoal(); }
  /* until the first pick, the cups gently wiggle so a non-reader knows where to tap */
  [].forEach.call(dock.querySelectorAll('.sw'), function (b, i) { b.style.animation = 'wob 1.4s ' + (i * 0.15) + 's ease-in-out infinite'; });
  dock.addEventListener('click', function () { [].forEach.call(dock.querySelectorAll('.sw'), function (b) { b.style.animation = ''; }); }, { once: true });
  SB.say(SB.t('mixHint')); nextGoal();
})();
