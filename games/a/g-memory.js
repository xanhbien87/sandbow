/* Memory match with our sand paintings. Level 1 = 2 pairs, then 3, 4, 6. Cards flip with a 3D turn. */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock'), LV = [2, 3, 4, 6], lv = 0, open = [], lock = false, left;
  var st = document.createElement('style');
  st.textContent = '.mm{display:grid;gap:clamp(8px,2vw,16px);justify-content:center}.mc{all:unset;cursor:pointer;width:var(--s);aspect-ratio:1;perspective:600px}' +
    '.mc i{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.3,1.4,.5,1)}.mc.on i{transform:rotateY(180deg)}' +
    '.mc b,.mc u{position:absolute;inset:0;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 5px 0 #0002}' +
    '.mc b{background:linear-gradient(135deg,#F7922E,#B45CC8);display:grid;place-items:center;font-size:calc(var(--s)*.4)}.mc u{transform:rotateY(180deg);background:#fff center/cover;border:4px solid #fff}.mc.done{animation:bob 1.6s ease-in-out infinite}';
  document.head.appendChild(st);
  var grid = document.createElement('div'); grid.className = 'mm'; stage.appendChild(grid);
  dock.innerHTML = '<div style="font:700 1.2rem var(--f-head)" id="lvl"></div><button class="kb" id="rs">🔄</button>';
  function deal() {
    var n = Math.min(LV[lv], C.pics.length), picks = SB.shuffle(C.pics).slice(0, n), cards = SB.shuffle(picks.concat(picks)), cols = n <= 2 ? 2 : n <= 3 ? 3 : 4;
    var s = Math.min((stage.clientWidth - 40) / cols, (stage.clientHeight - 40) / Math.ceil(cards.length / cols)) - 14;
    grid.style.gridTemplateColumns = 'repeat(' + cols + ',auto)'; grid.style.setProperty('--s', Math.max(64, Math.min(180, s)) + 'px'); grid.innerHTML = ''; open = []; left = n;
    document.getElementById('lvl').textContent = SB.t('level', { n: lv + 1 });
    cards.forEach(function (p, i) { var b = document.createElement('button'); b.className = 'mc'; b.type = 'button'; b.setAttribute('aria-label', SB.t('card'));
      b.innerHTML = '<i><b>🏖️</b><u style="background-image:url(' + C.assets + p.card + ')"></u></i>'; b.dataset.k = p.k;
      b.style.animation = 'pop .4s ' + (i * 0.05) + 's both'; b.onclick = function () { flip(b, p); }; grid.appendChild(b); });
    SB.say(SB.t('memoryHint'));
  }
  function flip(b, p) {
    if (lock || b.classList.contains('on')) return; b.classList.add('on'); SB.sfx.tap(); open.push([b, p]);
    if (open.length < 2) return; lock = true; var a = open[0], c = open[1];
    if (a[1].k === c[1].k) { setTimeout(function () { [a[0], c[0]].forEach(function (x) { x.classList.add('done'); var q = SB.at(x); SB.stars(q[0], q[1], 6); }); SB.sfx.chime(); SB.say(p.name); open = []; lock = false; left--;
        if (!left) { SB.track('win_level', 4); setTimeout(function () { lv = Math.min(lv + 1, LV.length - 1); SB.win({ msg: SB.t('memoryDone'), emoji: '🧠', again: deal, next: deal, video: p.video }); }, 600); } }, 450); }
    else setTimeout(function () { a[0].classList.remove('on'); c[0].classList.remove('on'); SB.sfx.oops(); open = []; lock = false; }, 1000);
  }
  document.getElementById('rs').onclick = function () { SB.sfx.tap(); deal(); };
  addEventListener('resize', function () { clearTimeout(deal.t); deal.t = setTimeout(deal, 300); });
  deal();
})();
