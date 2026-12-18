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
