/* Sandbow games hub: hold-to-open for the YouTube button (grown-ups), tiny tap sounds + haptic on tiles. No storage, no network. */
(function () {
  'use strict';
  var ac = null;
  function blip(f) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.08); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2); } catch (e) {} }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest('.tile,.pick,.watch a,.watch button,.tabbar a');
    if (!t) return; blip(t.classList.contains('pick') ? 523 : 660 + Math.random() * 300); try { navigator.vibrate && navigator.vibrate(8); } catch (x) {}
  }, { capture: true });
  /* hold 1.2 s then let go (release = user activation, so the new tab is allowed on phones); keyboard: hold Enter/Space */
  [].forEach.call(document.querySelectorAll('[data-hold]'), function (el) {
    var t0 = 0, raf = null, MS = 1200;
    function tick() { var p = Math.min(100, (performance.now() - t0) / MS * 100); el.style.setProperty('--p', p + '%'); el.classList.toggle('ready', p >= 100); if (p < 100) raf = requestAnimationFrame(tick); }
    function start() { t0 = performance.now(); cancelAnimationFrame(raf); tick(); }
    function stop(fire) { cancelAnimationFrame(raf); var ok = fire && t0 && performance.now() - t0 >= MS; t0 = 0; el.classList.remove('ready'); el.style.setProperty('--p', '0%');
      if (!ok) return; var u = el.getAttribute('data-hold'), w = null; if (/^https?:/.test(u)) { try { w = window.open(u, '_blank', 'noopener'); } catch (x) {} if (!w) location.href = u; } else location.href = u; }
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); start(); });
    el.addEventListener('pointerup', function () { stop(true); });
    ['pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function () { stop(false); }); });
    el.addEventListener('click', function (e) { e.preventDefault(); });
    var kd = false; el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!kd) { kd = true; start(); } } });
    el.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { kd = false; stop(true); } });
  });
})();
/* sticker book (only when the build turned it on): reads sticker ids saved on this device; grown-ups can delete them */
(function () {
  var H = window.SBH, sec = document.getElementById('book'); if (!H || !sec) return;
  var have = []; try { have = JSON.parse(localStorage.getItem('sbg-stickers') || '[]'); } catch (e) { return; }
  var box = sec.querySelector('.slots'), n = 0;
  H.items.forEach(function (it) { var on = have.indexOf(it.id) >= 0; if (on) n++;
    var d = document.createElement('div'); d.className = 'slot' + (on ? ' on' : ''); d.title = it.n;
    var im = document.createElement('img'); im.src = it.img; im.alt = on ? it.n : ''; im.loading = 'lazy'; d.appendChild(im); box.appendChild(d); });
  sec.querySelector('.cnt').textContent = n + ' / ' + H.items.length; sec.hidden = false;
  var del = document.getElementById('bookDel');
  if (del) del.onclick = function () { if (confirm(H.ask)) { try { localStorage.removeItem('sbg-stickers'); } catch (e) {} location.reload(); } };
})();
