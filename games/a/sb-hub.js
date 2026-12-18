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
  [].forEach.call(document.querySelectorAll('[data-hold]'), function (el) {
    var tm = null, t0 = 0, raf = null;
    function tick() { el.style.setProperty('--p', Math.min(100, (performance.now() - t0) / 1200 * 100) + '%'); raf = requestAnimationFrame(tick); }
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); t0 = performance.now(); tick(); tm = setTimeout(function () { cancelAnimationFrame(raf);
      var u = el.getAttribute('data-hold'); if (/^https?:/.test(u)) window.open(u, '_blank', 'noopener'); else location.href = u; }, 1200); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function () { clearTimeout(tm); cancelAnimationFrame(raf); el.style.setProperty('--p', '0%'); }); });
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
