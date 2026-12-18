/* Dress up & decorate / sparkle makeover / face paint: stickers on our real sand paintings + a sparkle brush.
   Stickers come from SBG.stickers[theme] (emoji now; SVG/illustrated stickers can replace them without code changes). */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var sc = document.createElement('div'); sc.className = 'board'; sc.style.cssText += ';position:relative;background:center/cover #fff;overflow:hidden;touch-action:none';
  var brush = document.createElement('canvas'); brush.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  sc.appendChild(brush); stage.appendChild(sc);
  var bx = brush.getContext('2d'), sel = null, pic, pi = 0, mode = 'sticker', added = 0;
  var tray = document.createElement('div'); tray.className = 'pics'; tray.style.maxWidth = '100%';
  var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center';
  row.innerHTML = '<button class="kb" id="bg" aria-label="' + SB.t('bigger') + '">➕</button><button class="kb" id="sm" aria-label="' + SB.t('smaller') + '">➖</button>' +
    '<button class="kb" id="rm" aria-label="' + SB.t('remove') + '">🗑</button><button class="kb" id="br" aria-pressed="false">✨ ' + SB.t('sparkle') + '</button>' +
    '<button class="kb blue" id="ok">⭐ ' + SB.t('done') + '</button><div class="pics" id="pics"></div>';
  dock.appendChild(tray); dock.appendChild(row);
  SB.picker(document.getElementById('pics'), function (p, i) { load(i); });
  function size() { var s = Math.min(stage.clientWidth - 30, stage.clientHeight - 30); var r = pic ? pic.ar || 0.75 : 0.75;
    var w = Math.min(s * r * 1.0, stage.clientWidth - 30), h = w / r; if (h > stage.clientHeight - 30) { h = stage.clientHeight - 30; w = h * r; }
    sc.style.width = w + 'px'; sc.style.height = h + 'px'; brush.width = w * devicePixelRatio; brush.height = h * devicePixelRatio; }
  addEventListener('resize', size);
  function load(i) { pi = i; pic = C.pics[i]; added = 0; [].slice.call(sc.querySelectorAll('.st')).forEach(function (n) { n.remove(); });
    sc.style.backgroundImage = 'url(' + C.assets + pic.art + ')'; size(); bx.clearRect(0, 0, brush.width, brush.height);
    SB.select(document.getElementById('pics'), document.getElementById('pics').children[i]);
    tray.innerHTML = ''; (C.stickers[pic.theme] || C.stickers.default).forEach(function (em) { var b = document.createElement('button'); b.type = 'button'; b.textContent = em;
      b.style.cssText = 'font-size:38px;background:#fff;display:grid;place-items:center'; b.onclick = function () { add(em); }; tray.appendChild(b); });
    SB.say(SB.t('dressHint')); }
  function add(em) { var s = document.createElement('div'); s.className = 'st'; s.textContent = em;
    s.style.cssText = 'position:absolute;left:' + (40 + Math.random() * 20) + '%;top:' + (35 + Math.random() * 20) + '%;transform:translate(-50%,-50%);font-size:' + (sc.clientWidth * 0.16) + 'px;line-height:1;cursor:grab;filter:drop-shadow(0 3px 2px #0004);touch-action:none';
    sc.appendChild(s); pick(s); s.animate([{ transform: 'translate(-50%,-50%) scale(.2)' }, { transform: 'translate(-50%,-50%) scale(1.2)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, easing: 'ease-out' });
    var a = SB.at(s); SB.stars(a[0], a[1], 6); SB.sfx.pop(); drag(s); added++; SB.track('sticker', 3); }
  function pick(s) { if (sel) sel.style.outline = ''; sel = s; s.style.outline = '3px dashed #fff'; s.style.outlineOffset = '4px'; }
  function drag(s) { s.addEventListener('pointerdown', function (e) { if (mode !== 'sticker') return; e.stopPropagation(); pick(s); SB.grab(s, e); var r = sc.getBoundingClientRect();
    function mv(ev) { s.style.left = Math.max(0, Math.min(100, (ev.clientX - r.left) / r.width * 100)) + '%'; s.style.top = Math.max(0, Math.min(100, (ev.clientY - r.top) / r.height * 100)) + '%'; }
    s.addEventListener('pointermove', mv); s.addEventListener('pointerup', function () { s.removeEventListener('pointermove', mv); SB.sfx.tap(); }, { once: true }); e.preventDefault(); }); }
  var drawing = false, hue = 0;
  /* tap-to-place (WCAG 2.5.7, no dragging needed): with a sticker selected, tapping the picture moves it there with a little hop */
  sc.addEventListener('pointerdown', function (e) { if (mode !== 'sticker' || !sel || e.target !== sc && !e.target.classList.contains('brush')) return; var r = sc.getBoundingClientRect();
    sel.style.transition = 'left .25s cubic-bezier(.3,1.5,.5,1),top .25s cubic-bezier(.3,1.5,.5,1)';
    sel.style.left = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)) + '%'; sel.style.top = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100)) + '%';
    var s0 = sel; setTimeout(function () { s0.style.transition = ''; }, 300); SB.sfx.pop(); SB.haptic(10); });
  sc.addEventListener('pointerdown', function (e) { if (mode !== 'brush') return; drawing = true; SB.grab(sc, e); paint(e); });
  sc.addEventListener('pointermove', function (e) { if (drawing) paint(e); });
  sc.addEventListener('pointerup', function () { drawing = false; });
  function paint(e) { var r = sc.getBoundingClientRect(), px = (e.clientX - r.left) * devicePixelRatio, py = (e.clientY - r.top) * devicePixelRatio; hue = (hue + 7) % 360;
    for (var i = 0; i < 4; i++) { bx.fillStyle = 'hsla(' + (hue + i * 20) + ',90%,65%,.9)'; var rr = (2 + Math.random() * 5) * devicePixelRatio; bx.beginPath(); bx.arc(px + (Math.random() - .5) * 26 * devicePixelRatio, py + (Math.random() - .5) * 26 * devicePixelRatio, rr, 0, 7); bx.fill(); }
    if (Math.random() < 0.25) SB.sfx.sparkle(); }
  document.getElementById('br').onclick = function () { mode = mode === 'brush' ? 'sticker' : 'brush'; this.setAttribute('aria-pressed', mode === 'brush'); SB.sfx.tap(); if (mode === 'brush') SB.say(SB.t('sparkleHint')); };
  document.getElementById('bg').onclick = function () { if (sel) { sel.style.fontSize = parseFloat(sel.style.fontSize) * 1.2 + 'px'; SB.sfx.tap(); } };
  document.getElementById('sm').onclick = function () { if (sel) { sel.style.fontSize = parseFloat(sel.style.fontSize) / 1.2 + 'px'; SB.sfx.tap(); } };
  document.getElementById('rm').onclick = function () { if (sel) { sel.remove(); sel = null; SB.sfx.oops(); } };
  document.getElementById('ok').onclick = function () { if (sel) sel.style.outline = ''; SB.win({ msg: SB.t('dressDone'), emoji: '🌟', again: function () { load(pi); }, next: function () { load((pi + 1) % C.pics.length); }, video: pic.video }); };
  load(0);
})();
