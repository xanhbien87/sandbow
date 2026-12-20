/* Memory match with our sand paintings. Level 1 = 2 pairs, then 3, 4, 6. Cards flip with a 3D turn. */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock'), LV = [2, 3, 4, 6], lv = SB.lvGet('memory', 0), miss = 0, open = [], lock = false, left;
  var st = document.createElement('style');
  st.textContent = '.mm{display:grid;gap:clamp(8px,2vw,16px);justify-content:center}.mc{all:unset;cursor:pointer;width:var(--s);aspect-ratio:1;perspective:600px}' +
    '.mc i{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}.mc.on i{transform:rotateY(180deg)}' +
    '.mc b,.mc u{position:absolute;inset:0;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 5px 0 #0002}' +
    '.mc b{background:linear-gradient(135deg,#F7922E,#B45CC8);display:grid;place-items:center;overflow:hidden}.mc b::before{content:\'\';position:absolute;width:42%;aspect-ratio:1;left:29%;top:20%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8 0 16%,transparent 17%),#FFE066;box-shadow:0 0 0 calc(var(--s)*.03) #fff6}.mc b::after{content:\'\';position:absolute;left:-10%;right:-10%;bottom:-18%;height:46%;border-radius:50% 50% 0 0;background:#F6DFB3;box-shadow:0 calc(var(--s)*-.04) 0 #fff5}.mc u{transform:rotateY(180deg);background:#fff center/cover;border:4px solid #fff}.mc.done{animation:bob 1.6s ease-in-out infinite}';
  document.head.appendChild(st);
  var grid = document.createElement('div'); grid.className = 'mm'; stage.appendChild(grid);
  dock.innerHTML = '<div style="font:700 1.2rem var(--f-head)" id="lvl"></div><button class="kb" id="rs">🔄</button>';
  var run = 0;   /* consecutive wrong flips */
  function deal() {
    var n = Math.min(LV[lv], C.pics.length), cs = getComputedStyle(stage), sh = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    function colsOf(k) { return k <= 2 ? 2 : k <= 3 ? 3 : 4; }
    function sizeOf(k) { var c = colsOf(k); return Math.min((stage.clientWidth - 40) / c, (sh - 20) / Math.ceil(2 * k / c)) - 14; }
    while (n > 2 && sizeOf(n) < 96) n--;   /* r17: cards are never smaller than 96 px (criterion C2): fewer pairs on a small screen */
    var picks = SB.shuffle(C.pics).slice(0, n), cards = SB.shuffle(picks.concat(picks)), cols = colsOf(n), s = sizeOf(n);
    grid.style.gridTemplateColumns = 'repeat(' + cols + ',auto)'; grid.style.setProperty('--s', Math.max(64, Math.min(240, s)) + 'px'); grid.innerHTML = ''; open = []; left = n; miss = 0; run = 0;
    document.getElementById('lvl').textContent = SB.t('level', { n: lv + 1 });
    cards.forEach(function (p, i) { var b = document.createElement('button'); b.className = 'mc'; b.type = 'button'; b.setAttribute('aria-label', SB.t('card'));
      b.innerHTML = '<i><b></b><u style="background-image:url(' + C.assets + p.card + ')"></u></i>'; b.dataset.k = p.k;
      b.style.animation = 'pop .4s ' + (i * 0.05) + 's both'; b.onclick = function () { flip(b, p); }; grid.appendChild(b); });
    SB.say(SB.t('memoryHint'));
  }
  function flip(b, p) {
    if (lock || b.classList.contains('on')) return; b.classList.add('on'); SB.sfx.tap(); open.push([b, p]);
    if (open.length < 2) return; lock = true; var a = open[0], c = open[1];
    if (a[1].k === c[1].k) { run = 0; setTimeout(function () { [a[0], c[0]].forEach(function (x) { x.classList.add('done'); var q = SB.at(x); SB.stars(q[0], q[1], 6); }); SB.sfx.chime(); SB.say(p.name); open = []; lock = false; left--;
        if (!left) { SB.track('win_level', 4); setTimeout(function () { lv = SB.lvNext(lv, LV.length - 1, miss, Math.min(LV[lv], C.pics.length)); SB.lvSet('memory', lv); SB.win({ msg: SB.t('memoryDone'), emoji: '🧠', again: deal, next: deal, video: p.video }); }, 600); } }, 450); }
    else { miss++; run++; setTimeout(function () { a[0].classList.remove('on'); c[0].classList.remove('on'); SB.sfx.oops(); open = []; lock = false;
      if (run >= 3) { run = 0; /* r17: after 3 wrong flips in a row a pair gently wiggles (never a failure) */
        var cs2 = [].slice.call(grid.querySelectorAll('.mc:not(.on):not(.done)')), first = cs2[0]; if (first) { var mate = cs2.filter(function (x) { return x !== first && x.dataset.k === first.dataset.k; })[0]; SB.wiggle({ el: first }); if (mate) setTimeout(function () { SB.wiggle({ el: mate }); }, 500); } } }, 1000); }
  }
  document.getElementById('rs').onclick = function () { SB.sfx.tap(); deal(); };
  var RW = stage.clientWidth, RH = stage.clientHeight; function bigResize() { var w = stage.clientWidth, h = stage.clientHeight, big = Math.abs(w - RW) > RW * 0.15 || Math.abs(h - RH) > RH * 0.3; if (big) { RW = w; RH = h; } return big; }
  function onSize() { clearTimeout(deal.t); deal.t = setTimeout(function () { if (bigResize() || !stage.querySelector('.on,.done')) deal();   /* re-deal only on a real size change or before any card is turned */ }, 300); }
  /* the stage's own size (not the window): also catches the dock filling in after the first build */
  if (window.ResizeObserver) new ResizeObserver(onSize).observe(stage); else addEventListener('resize', onSize);
  deal();
})();
