/* Dress up & decorate / sparkle makeover / face paint: stickers on our real sand paintings + a sparkle brush.
   Stickers come from SBG.stickers[theme] (emoji now; SVG/illustrated stickers can replace them without code changes). */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var sc = document.createElement('div'); sc.className = 'board'; sc.style.cssText += ';position:relative;background:center/cover #fff;overflow:hidden;touch-action:none;container-type:inline-size';
  var brush = document.createElement('canvas'); brush.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  sc.appendChild(brush); stage.appendChild(sc);
  var bx = brush.getContext('2d'), sel = null, pic, pi = 0, mode = 'sticker', added = 0;
  var tray = document.createElement('div'); tray.className = 'pics'; tray.style.maxWidth = '100%';
  var row = document.createElement('div'); row.className = 'later'; row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:nowrap;justify-content:center;width:100%';
  row.innerHTML = '<button class="kb needsel" id="bg" aria-label="' + SB.t('bigger') + '">➕</button><button class="kb needsel" id="sm" aria-label="' + SB.t('smaller') + '">➖</button>' +
    '<button class="kb needsel" id="rm" aria-label="' + SB.t('remove') + '">🗑</button><button class="kb" id="br" aria-pressed="false" aria-label="' + SB.t('sparkle') + '"><svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M20 6l4 13 13 4-13 4-4 13-4-13-13-4 13-4z" fill="#7C3AED" stroke="#3b2a4a" stroke-width="2.5" stroke-linejoin="round"/><path d="M38 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#E8408F"/></svg><span class="wl"> ' + SB.t('sparkle') + '</span></button>' +
    '<button class="kb blue" id="ok" aria-label="' + SB.t('done') + '">⭐<span class="wl"> ' + SB.t('done') + '</span></button><div class="pics" id="pics"></div>';
  dock.classList.add('dress'); dock.appendChild(tray); dock.appendChild(row);
  SB.picker(document.getElementById('pics'), function (p, i) { load(i); });
  function size() { var s = Math.min(stage.clientWidth - 30, stage.clientHeight - 30); var r = pic ? pic.ar || 0.75 : 0.75;
    var w = Math.min(s * r * 1.0, stage.clientWidth - 30), h = w / r; if (h > stage.clientHeight - 30) { h = stage.clientHeight - 30; w = h * r; }
    w = Math.round(w); h = Math.round(h); if (sc._w === w && sc._h === h) return; sc._w = w; sc._h = h;
    sc.style.width = w + 'px'; sc.style.height = h + 'px';
    /* keep the child's sparkle drawing: resizing a canvas clears it, so copy the old bitmap across (iOS fires resize when the toolbar hides) */
    var W = Math.round(w * devicePixelRatio), H = Math.round(h * devicePixelRatio);
    if (brush.width !== W || brush.height !== H) { var old = null; if (brush.width && brush.height) { old = document.createElement('canvas'); old.width = brush.width; old.height = brush.height; old.getContext('2d').drawImage(brush, 0, 0); }
      brush.width = W; brush.height = H; if (old) bx.drawImage(old, 0, 0, W, H); } }
  if (window.ResizeObserver) new ResizeObserver(function () { size(); }).observe(stage); else addEventListener('resize', size);
  function load(i) { pi = i; pic = C.pics[i]; added = 0; [].slice.call(sc.querySelectorAll('.st')).forEach(function (n) { n.remove(); });
    sc.style.backgroundImage = 'url(' + C.assets + pic.art + ')'; size(); bx.clearRect(0, 0, brush.width, brush.height);
    SB.select(document.getElementById('pics'), document.getElementById('pics').children[i]);
    tray.innerHTML = ''; (C.stickers[pic.theme] || C.stickers.default).forEach(function (em) { var b = document.createElement('button'); b.type = 'button'; var IMG = /\.webp$/.test(em); if (!IMG) b.textContent = em;
      b.style.cssText = 'font-size:38px;background:#fff;display:grid;place-items:center'; if (IMG) b.style.cssText += ';background:#fff url(' + C.assets + em + ') center/78% no-repeat';   /* round 7: own-art stickers cut from our sand paintings */ b.onclick = function () { if (b._d) { b._d = 0; return; } add(em); SB.reveal(); }; carry(b, em, IMG); b.setAttribute('aria-label', 'Sticker ' + (tray.children.length + 1)); if (tray.children.length >= 6) b.classList.add('later-x'); tray.appendChild(b); });
    SB.say(SB.t('dressHint')); }
  /* r31: a sticker can also be dragged straight from the tray onto the picture (what most people try first with a mouse) */
  function carry(b, em, IMG) { b.addEventListener('pointerdown', function (e) { var x0 = e.clientX, y0 = e.clientY, g = null; b._d = 0; if (e.pointerType === 'mouse') e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {}
    function put(ev) { g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; }
    function mv(ev) { if (!g) { if (Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 14) return; b._d = 1; g = document.createElement('div'); var z = Math.round(sc.clientWidth * .24); if (!IMG) g.textContent = em;
        g.style.cssText = 'position:fixed;z-index:70;pointer-events:none;width:' + z + 'px;height:' + z + 'px;margin:-' + z / 2 + 'px;font-size:' + z * .7 + 'px;line-height:1;display:grid;place-items:center;filter:drop-shadow(0 6px 5px #0004)' + (IMG ? ';background:url(' + C.assets + em + ') center/contain no-repeat' : ''); document.body.appendChild(g); SB.sfx.tap(); } put(ev); }
    function end(ev) { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', end); b.removeEventListener('pointercancel', end); if (!g) return; g.remove(); setTimeout(function () { b._d = 0; }, 60); if (ev.type !== 'pointerup') return;
      var r = sc.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 100, y = (ev.clientY - r.top) / r.height * 100; if (x > -8 && x < 108 && y > -8 && y < 108) add(em, Math.max(4, Math.min(96, x)), Math.max(4, Math.min(96, y))); SB.reveal(); }
    b.addEventListener('pointermove', mv); b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); }); }
  function add(em, px, py) { var s = document.createElement('div'), IMG = /\.webp$/.test(em); s.className = 'st'; if (IMG) s.innerHTML = '<img src="' + C.assets + em + '" alt="" width="64" height="64" draggable="false" style="height:1.25em;width:auto;display:block;pointer-events:none">'; else s.textContent = em;
    s.style.cssText = 'position:absolute;left:' + (px == null ? 40 + Math.random() * 20 : px) + '%;top:' + (py == null ? 35 + Math.random() * 20 : py) + '%;transform:translate(-50%,-50%);font-size:' + (sc.clientWidth * 0.16) + 'px;font-size:16cqw;line-height:1;cursor:grab;filter:drop-shadow(0 3px 2px #0004);touch-action:none';
    s.tabIndex = 0; s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'Sticker ' + (IMG ? '' : em) + ': arrow keys move it, + and - resize, Delete removes');
    s.addEventListener('focus', function () { pick(s); });
    s.addEventListener('keydown', function (e) { var k = e.key, st = 2, dx = 0, dy = 0;   /* WCAG 2.1.1: everything the finger does, the keyboard does too */
      if (k === 'ArrowLeft') dx = -st; else if (k === 'ArrowRight') dx = st; else if (k === 'ArrowUp') dy = -st; else if (k === 'ArrowDown') dy = st;
      else if (k === '+' || k === '=') scale(1.2); else if (k === '-') scale(1 / 1.2);
      else if (k === 'Delete' || k === 'Backspace') { var nx = s.previousElementSibling; s.remove(); sel = null; document.body.classList.remove('sel'); SB.sfx.oops(); if (nx && nx.classList.contains('st')) nx.focus(); else document.getElementById('ok').focus(); e.preventDefault(); return; }
      else return;
      e.preventDefault(); if (dx || dy) { s.style.left = Math.max(0, Math.min(100, parseFloat(s.style.left) + dx)) + '%'; s.style.top = Math.max(0, Math.min(100, parseFloat(s.style.top) + dy)) + '%'; } });
    sc.appendChild(s); pick(s); s.animate([{ transform: 'translate(-50%,-50%) scale(.2)' }, { transform: 'translate(-50%,-50%) scale(1.2)' }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, easing: 'ease-out' });
    var a = SB.at(s); SB.stars(a[0], a[1], 6); SB.sfx.pop(); drag(s); added++; SB.track('sticker', 3); }
  function scale(k) { var cq = /cqw/.test(sel.style.fontSize), v = parseFloat(sel.style.fontSize) * k; sel.style.fontSize = cq ? Math.max(6, Math.min(45, v)) + 'cqw' : v + 'px'; }
  function pick(s) { if (sel) sel.classList.remove('on'); sel = s; s.classList.add('on'); document.body.classList.add('sel'); }   /* +/−/bin only while a sticker is picked */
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
  document.getElementById('bg').onclick = function () { if (sel) { scale(1.2); SB.sfx.tap(); } };
  document.getElementById('sm').onclick = function () { if (sel) { scale(1 / 1.2); SB.sfx.tap(); } };
  document.getElementById('rm').onclick = function () { if (sel) { sel.remove(); sel = null; document.body.classList.remove('sel'); SB.sfx.oops(); } };
  document.getElementById('ok').onclick = function () { if (sel) sel.classList.remove('on'); SB.sfx.sparkle && SB.sfx.sparkle(); SB.stars(innerWidth / 2, innerHeight / 2, 14); setTimeout(function () { SB.win({ msg: SB.t('dressDone'), emoji: '🌟', again: function () { load(pi); }, next: function () { load((pi + 1) % C.pics.length); }, video: pic.video }); }, 1600); };
  load(0);
})();
