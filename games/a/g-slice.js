/* Satisfying sand cutting: a block of colourful sand stripes; swipe down across it to cut a slice, which tips and falls.
   Each slice shows one colour and says its name. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var cv = document.createElement('canvas'); cv.className = 'board'; cv.style.background = '#E9DDC8'; stage.appendChild(cv);
  var PORT = stage.clientHeight > stage.clientWidth * 1.1; cv.width = PORT ? 600 : 900; cv.height = PORT ? 820 : 620;
  var x = cv.getContext('2d'), POOL = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'lightblue'];
  var lv = SB.lvGet('slice', 0), target = null, hits = 0, block, falling = [], crumbs = [], knife = null, cuts = 0, round = 0, SL = PORT ? 62 : 46, Y0 = PORT ? 230 : 190, BH = PORT ? 440 : 300, X0 = PORT ? 70 : 170;
  dock.innerHTML = '<button class="kb big" id="newb">🔄 ' + SB.t('newBlock') + '</button>';
  function grain(c, seed) { var g = document.createElement('canvas'); g.width = 64; g.height = 64; var q = g.getContext('2d'), rgb = SB.color(c).rgb;
    q.fillStyle = 'rgb(' + rgb + ')'; q.fillRect(0, 0, 64, 64); for (var i = 0; i < 700; i++) { var v = (Math.random() * 50 - 25) | 0; q.fillStyle = 'rgb(' + (rgb[0] + v) + ',' + (rgb[1] + v) + ',' + (rgb[2] + v) + ')'; q.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); }
    return x.createPattern(g, 'repeat'); }
  function newBlock() {
    /* round 5 tiers: 1 = 3 colours (6 cuts) · 2 = 4-6 colours · 3 = requests: "Cut the green one!" */
    var nc = lv === 0 ? 3 : lv === 1 ? (PORT ? 4 : 4 + (round % 3)) : (PORT ? 4 : 5), cols = SB.shuffle(POOL).slice(0, nc), stripes = [], X = X0; hits = 0; target = null;
    cols.forEach(function (c) { var w = SL * 2; stripes.push({ c: c, x: X, w: w, pat: grain(c) }); X += w; });
    block = { x0: X0, x1: X, stripes: stripes }; cuts = 0; round++; if (lv >= 2) ask(); else SB.say(SB.t('sliceHint')); }
  /* request tier: name a colour that is still in the block; the colour chip shows it for non-readers */
  function ask() { var left = []; block.stripes.forEach(function (s) { if (s.x + s.w > block.x0 && left.indexOf(s.c) < 0) left.push(s.c); }); target = left.length ? left[(Math.random() * left.length) | 0] : null;
    var chip = document.getElementById('tg'); if (!chip) { chip = document.createElement('div'); chip.id = 'tg'; chip.setAttribute('aria-hidden', 'true'); chip.style.cssText = 'position:absolute;top:70px;right:14px;width:64px;height:64px;border-radius:50%;box-shadow:0 0 0 5px #fff,0 5px 0 #0003;z-index:3'; stage.style.position = 'relative'; stage.appendChild(chip); }
    chip.style.background = target ? SB.color(target).hex : 'transparent'; chip.style.display = target ? '' : 'none'; if (target) SB.say(SB.t('cutThe', { c: SB.color(target).inline }));
  }
  function draw() {
    x.clearRect(0, 0, cv.width, cv.height);
    x.fillStyle = '#C9B48F'; x.fillRect(0, Y0 + BH, cv.width, cv.height); // tray
    x.fillStyle = '#0001'; x.fillRect(block.x0 + 8, Y0 + BH, block.x1 - block.x0, 14);
    block.stripes.forEach(function (s) { var a = Math.max(s.x, block.x0), b = s.x + s.w; if (b <= a) return; x.fillStyle = s.pat; x.fillRect(a, Y0, b - a, BH); });
    x.strokeStyle = '#0002'; x.lineWidth = 2; if (block.x1 > block.x0) x.strokeRect(block.x0, Y0, block.x1 - block.x0, BH);
    falling.forEach(function (f) { x.save(); x.translate(f.x, Y0 + BH); x.rotate(-f.r); x.fillStyle = f.pat; x.fillRect(0, -BH, f.w, BH); x.strokeStyle = '#0002'; x.strokeRect(0, -BH, f.w, BH); x.restore(); });
    crumbs.forEach(function (p) { x.fillStyle = p.c; x.fillRect(p.x, p.y, 4, 4); });
    if (knife) { x.strokeStyle = '#fff'; x.lineWidth = 10; x.lineCap = 'round'; x.beginPath(); x.moveTo(knife[0][0], knife[0][1]); x.lineTo(knife[1][0], knife[1][1]); x.stroke(); x.strokeStyle = '#9aa'; x.lineWidth = 3; x.stroke(); }
  }
  function tick() {
    falling.forEach(function (f) { f.r = Math.min(Math.PI / 2, f.r + f.vr); f.vr += 0.004; if (f.r >= Math.PI / 2) f.t++; });
    falling = falling.filter(function (f) { return f.t < 40; });
    crumbs.forEach(function (p) { p.vy += 0.4; p.x += p.vx; p.y += p.vy; }); crumbs = crumbs.filter(function (p) { return p.y < cv.height; });
    draw(); requestAnimationFrame(tick);
  }
  function cut() {
    if (block.x1 - block.x0 < 10) return;
    var s = block.stripes.filter(function (s) { return s.x + s.w > block.x0; })[0], w = Math.min(SL, block.x1 - block.x0);
    falling.push({ x: block.x0 - 0, w: w, r: 0, vr: 0.02, pat: s.pat, t: 0 }); block.x0 += w;
    for (var i = 0; i < 60; i++) crumbs.push({ x: block.x0 - Math.random() * w, y: Y0 + Math.random() * BH, vx: -Math.random() * 3, vy: -Math.random() * 3, c: SB.color(s.c).hex });
        SB.sfx.squish(); cuts++; SB.track('cut', 3);
    if (lv >= 2 && target) { if (s.c === target) { hits++; SB.sfx.chime(); SB.stars(innerWidth / 2, innerHeight / 2, 8); SB.say(SB.t('cutNice', { c: SB.color(s.c).inline })); setTimeout(ask, 1500); } else SB.say(SB.color(s.c).name); }
    else SB.say(SB.color(s.c).name);
    if (block.x1 - block.x0 < 10) setTimeout(function () { lv = Math.min(lv + 1, 2); SB.lvSet('slice', lv); SB.win({ msg: SB.t('sliceDone'), emoji: '🔪', again: newBlock, next: newBlock, video: (SB.cfg.pics[0] || {}).video }); }, 700);
  }
  var start = null;
  cv.addEventListener('pointerdown', function (e) { start = SB.pt(cv, e); knife = [start, start]; SB.grab(cv, e); });
  cv.addEventListener('pointermove', function (e) { if (!start) return; var p = SB.pt(cv, e); knife = [start, p];
    if (Math.hypot(p[0] - start[0], p[1] - start[1]) > BH * 0.3) {   /* round 2: any clear swipe (30% of the block) cuts; 2-year-olds rarely swipe straight down the full height */ cut(); start = null; setTimeout(function () { knife = null; }, 120); } });
  cv.addEventListener('pointerup', function () { if (start && knife && Math.abs(knife[1][1] - knife[0][1]) < 15) cut(); start = null; knife = null; });
  document.getElementById('newb').onclick = function () { SB.sfx.tap(); newBlock(); };
  function fit() { SB.fit(cv, stage.clientWidth - 24, stage.clientHeight - 24); } addEventListener('resize', fit);
  newBlock(); fit(); tick();
})();
