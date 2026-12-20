/* Picture puzzle from our sand paintings: drag each piece to its place (or tap a piece, then tap its spot); it snaps when close. 2x2 -> 2x3 -> 3x3 -> 3x4. */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock'), LV = [[2, 2], [2, 3], [3, 3], [3, 4]], lv = SB.lvGet('puzzle', 0), pic, pi = 0, placed = 0, total;
  var board = document.createElement('div'); board.className = 'board'; board.style.cssText += ';position:relative;background:#fff'; stage.appendChild(board);
  var ghost = document.createElement('div'); ghost.style.cssText = 'position:absolute;inset:0;background:center/cover;opacity:.18;border-radius:18px'; board.appendChild(ghost);
  dock.innerHTML = '<div style="font:700 1.2rem var(--f-head)" id="lvl"></div><div class="pics" id="pics"></div>';
  SB.picker(document.getElementById('pics'), function (p, i) { pi = i; build(); });
  /* round 4 layout (Fable 19/12): board + a tray of loose pieces must fit inside the stage on every screen and level,
     and every loose piece must show >= 50% of itself at the start. Tray right of the board on wide stages, under it on tall
     ones. The board shrinks in 4% steps until the tray fits. */
  function plan(r, n, rows, cols, Wa, Ha, port) {
    for (var h = port ? Ha * 0.78 : Ha; h > 60; h *= 0.96) {
      var w = h * r; if (w > (port ? Wa : Wa * 0.7)) { w = port ? Wa : Wa * 0.7; h = w / r; }
      var pw = w / cols, ph = h / rows;
      if (!port) { var TW = Wa - w - 16; if (TW < pw) continue; var pc = Math.max(1, Math.floor((TW + 6) / (pw + 6))), pr = Math.ceil(n / pc), sy = pr > 1 ? Math.min(ph + 6, (Ha - ph) / (pr - 1)) : 0;
        if (pr > 1 && sy < ph * 0.5) continue; return { w: w, h: h, pw: pw, ph: ph, pc: pc, sx: pc > 1 ? Math.min(pw + 6, (TW - pw) / (pc - 1)) : 0, sy: sy, port: false }; }
      var TH = Ha - h - 14, per = Math.min(n, Math.max(1, Math.floor((Wa - pw) / (pw * 0.5)) + 1)), prow = Math.ceil(n / per);
      if (TH < ph + (prow - 1) * ph * 0.5) continue;
      return { w: w, h: h, pw: pw, ph: ph, pc: per, sx: per > 1 ? Math.min(pw + 6, (Wa - pw) / (per - 1)) : 0, sy: prow > 1 ? Math.min(ph + 6, (TH - ph) / (prow - 1)) : 0, port: true };
    }
    return null;
  }
  function build() {
    pic = C.pics[pi]; SB.select(document.getElementById('pics'), document.getElementById('pics').children[pi]);
    var g = LV[lv], rows = g[1], cols = g[0]; total = rows * cols; placed = 0;
    var cs = getComputedStyle(stage), Wa = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 12,
        Ha = Math.min(stage.clientHeight, stage.getBoundingClientRect().height) - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 12,
        port = stage.clientHeight > stage.clientWidth * 1.1, L = plan(pic.ar || 0.75, total, rows, cols, Wa, Ha, port) || plan(pic.ar || 0.75, total, rows, cols, Wa, Ha, !port);
    if (!L) L = { w: Wa * 0.5, h: Wa * 0.5 / (pic.ar || 0.75), pw: Wa * 0.5 / cols, ph: Wa * 0.5 / (pic.ar || 0.75) / rows, pc: total, sx: 8, sy: 0, port: true };
    var w = L.w, h = L.h, pw = L.pw, ph = L.ph;
    board.style.width = w + 'px'; board.style.height = h + 'px'; board.style.marginRight = L.port ? '' : 'auto'; board.style.alignSelf = L.port ? 'flex-start' : ''; [].slice.call(board.querySelectorAll('.pz')).forEach(function (n) { n.remove(); });
    ghost.style.backgroundImage = 'url(' + C.assets + pic.art + ')';
    document.getElementById('lvl').textContent = SB.t('level', { n: lv + 1 });
    var br = board.getBoundingClientRect(), sr = stage.getBoundingClientRect(), x0 = sr.left + parseFloat(cs.paddingLeft) + 6 - br.left, y0 = sr.top + parseFloat(cs.paddingTop) + 6 - br.top, slots = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) slots.push([x, y]);
    SB.shuffle(slots).forEach(function (s, i) {
      var el = document.createElement('div'); el.className = 'pz';
      el.style.cssText = 'position:absolute;width:' + pw + 'px;height:' + ph + 'px;background:url(' + C.assets + pic.art + ') ' + (-s[0] * pw) + 'px ' + (-s[1] * ph) + 'px/' + w + 'px ' + h + 'px;border-radius:10px;box-shadow:0 0 0 3px #fff,0 6px 10px #0003;cursor:grab;touch-action:none;transition:transform .15s';
      var tx = L.port ? x0 + (i % L.pc) * L.sx : w + 16 + (i % L.pc) * L.sx, ty = L.port ? h + 14 + Math.floor(i / L.pc) * L.sy : y0 + Math.floor(i / L.pc) * L.sy;
      el.dataset.gx = s[0] * pw; el.dataset.gy = s[1] * ph; el.style.left = tx + 'px'; el.style.top = ty + 'px'; el.style.zIndex = 2 + i; board.appendChild(el); drag(el, s[0] * pw, s[1] * ph);
    });
    SB.say(SB.t('puzzleHint'));
  }
  function drag(el, gx, gy) {
    el.addEventListener('pointerdown', function (e) { if (el.dataset.ok) return; if (el.dataset.hx == null) { el.dataset.hx = el.style.left; el.dataset.hy = el.style.top; } SB.grab(el, e); el.style.zIndex = 99; el.style.transform = 'scale(1.06)'; SB.sfx.tap();
      var ox = e.clientX - parseFloat(el.style.left), oy = e.clientY - parseFloat(el.style.top);
      function mv(ev) { el.style.left = (ev.clientX - ox) + 'px'; el.style.top = (ev.clientY - oy) + 'px'; }
      el.addEventListener('pointermove', mv);
      var sx = e.clientX, sy = e.clientY;
      el.addEventListener('pointerup', function (ev) { el.removeEventListener('pointermove', mv); el.style.transform = '';
        if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 10) { select(el, gx, gy); return; }   // a tap, not a drag: select it (tap-to-place, WCAG 2.5.7)
        check(el, gx, gy); }, { once: true });
      e.preventDefault(); });
  }
  var sel = null;
  function select(el, gx, gy) { if (sel) sel.el.style.outline = ''; sel = { el: el, gx: gx, gy: gy }; el.style.outline = '4px solid #FFCB2E'; el.style.zIndex = 99; }
  board.addEventListener('pointerdown', function (e) {
    if (!sel || e.target.classList.contains('pz') && !e.target.dataset.ok) return;
    var r = board.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, el = sel.el, pw = parseFloat(el.style.width), ph = parseFloat(el.style.height);
    el.style.outline = ''; var s = sel; sel = null;
    if (x >= s.gx && x <= s.gx + pw && y >= s.gy && y <= s.gy + ph) { el.style.left = s.gx + 'px'; el.style.top = s.gy + 'px'; }
    else { el.style.left = (x - pw / 2) + 'px'; el.style.top = (y - ph / 2) + 'px'; }
    check(el, s.gx, s.gy);
  });
  function check(el, gx, gy) {
        var dx = parseFloat(el.style.left) - gx, dy = parseFloat(el.style.top) - gy, tol = Math.max(30, parseFloat(el.style.width) * 0.3);
        if (Math.abs(dx) < tol && Math.abs(dy) < tol) { el.style.left = gx + 'px'; el.style.top = gy + 'px'; el.style.zIndex = 1; el.style.boxShadow = 'none'; el.dataset.ok = 1; el.style.cursor = 'default';
          var a = SB.at(el); SB.stars(a[0], a[1], 5); SB.sfx.chime(); placed++;
          if (placed === total) { SB.track('win_level', 4); SB.say(pic.name); setTimeout(function () { lv = Math.min(lv + 1, LV.length - 1); SB.lvSet('puzzle', lv); SB.win({ msg: SB.t('puzzleDone'), emoji: '🧩', again: build, next: function () { pi = (pi + 1) % C.pics.length; build(); }, video: pic.video }); }, 2000); }
        } else {
          /* r17 (criterion A3): a wrong drop is never a failure: the piece glides back to the tray, and on the second miss the right spot glows */
          SB.sfx.oops(); el._w = (el._w || 0) + 1;
          if (el.dataset.hx != null) { el.style.transition = 'left .25s ease-out, top .25s ease-out'; el.style.left = el.dataset.hx; el.style.top = el.dataset.hy; setTimeout(function () { el.style.transition = ''; }, 300); }
          if (el._w >= 2) { el._w = 0; var g = document.createElement('div'); g.style.cssText = 'position:absolute;left:' + gx + 'px;top:' + gy + 'px;width:' + el.style.width + ';height:' + el.style.height + ';border:4px solid #FFCB2E;border-radius:10px;box-sizing:border-box;pointer-events:none;z-index:50;animation:pop .4s both'; board.appendChild(g); setTimeout(function () { g.remove(); }, 1600); }
        }
  }
  var RW = stage.clientWidth, RH = stage.clientHeight; function bigResize() { var w = stage.clientWidth, h = stage.clientHeight, big = Math.abs(w - RW) > RW * 0.15 || Math.abs(h - RH) > RH * 0.3; if (big) { RW = w; RH = h; } return big; }
  function onSize() { clearTimeout(build.t); build.t = setTimeout(function () { if (bigResize() || !placed) build();   /* keep placed pieces through iOS bar show/hide */ }, 300); }
  /* the stage's own size (not the window): also catches the dock filling in after the first build */
  if (window.ResizeObserver) new ResizeObserver(onSize).observe(stage); else addEventListener('resize', onSize);
  build();
})();
