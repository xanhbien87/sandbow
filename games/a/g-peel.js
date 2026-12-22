/* Peel & reveal: rub away the paper to discover the sand painting underneath (same move as the peel in our videos). */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var wrap = document.createElement('div'); wrap.className = 'board'; wrap.style.cssText += ';position:relative;background:center/cover #fff';
  var cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;border-radius:18px'; wrap.appendChild(cv); stage.appendChild(wrap);
  var lv = SB.lvGet('peel', 0), x = cv.getContext('2d', { willReadFrequently: true }), pic, pi = 0, down = false, moves = 0, won = false, last = null;
  dock.innerHTML = '<div class="meter"><i id="m"></i></div><div class="pics" id="pics"></div>';
  SB.picker(document.getElementById('pics'), function (p, i) { load(i); });
  function size() { var r = pic ? pic.ar || 0.75 : 0.75, w = stage.clientWidth - 30, h = w / r; if (h > stage.clientHeight - 30) { h = stage.clientHeight - 30; w = h * r; } wrap.style.width = w + 'px'; wrap.style.height = h + 'px'; }
  function load(i) { pi = i; pic = C.pics[i]; won = false; moves = 0; wrap.style.backgroundImage = 'url(' + C.assets + pic.art + ')'; size();
    SB.select(document.getElementById('pics'), document.getElementById('pics').children[i]);
    cv.width = 600; cv.height = Math.round(600 / (pic.ar || 0.75)); x.globalCompositeOperation = 'source-over';
    var g = x.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, '#F4EBDA'); g.addColorStop(1, '#E6D8BE'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = '#d9cdb8'; for (var k = 0; k < 1400; k++) x.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2, 2);
    x.font = '700 120px system-ui'; x.textAlign = 'center'; x.fillText('?', cv.width / 2, cv.height / 2 + 40); document.getElementById('m').style.width = '0';
    /* round 2: a corner is already peeled and curled, so the child sees there is a picture under the paper */
    var W = cv.width, H = cv.height, k0 = W * (lv === 0 ? 0.26 : lv === 1 ? 0.14 : 0.07);   /* round 5: tier 2/3 = smaller peeled corner (guess the picture from less) */ x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(W, H - k0); x.lineTo(W, H); x.lineTo(W - k0, H); x.closePath(); x.fill();
    x.globalCompositeOperation = 'source-over'; x.save(); x.shadowColor = '#0005'; x.shadowBlur = 14; x.shadowOffsetX = -4; x.shadowOffsetY = -4; x.fillStyle = '#fffaf0'; x.beginPath(); x.moveTo(W, H - k0); x.lineTo(W - k0, H); x.lineTo(W - k0 * 0.86, H - k0 * 0.86); x.closePath(); x.fill(); x.restore(); last = null;
    SB.say(SB.t('peelHint')); }
  function rub(e) { if (!down) return; var p = SB.pt(cv, e); x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = lv === 0 ? 120 : lv === 1 ? 100 : 85; x.beginPath(); x.moveTo((last || p)[0], (last || p)[1]); x.lineTo(p[0] + 0.01, p[1]); x.stroke(); last = p;
    if (++moves % 6 === 0) { SB.sfx.pour(120); check(); } if (Math.random() < 0.08) SB.stars(e.clientX, e.clientY, 2, ['✨']); }
  function check() { var d = x.getImageData(0, 0, cv.width, cv.height).data, n = 0, t = 0; for (var i = 3; i < d.length; i += 64) { t++; if (d[i] < 20) n++; }
    var r = n / t; document.getElementById('m').style.width = Math.min(100, r / 0.72 * 100) + '%';
    if (r > 0.72 && !won) { won = true; x.clearRect(0, 0, cv.width, cv.height); SB.track('reveal', 3); SB.say(SB.t('peelDone', { p: pic.name }));
      lv = Math.min(lv + 1, 2); SB.lvSet('peel', lv); setTimeout(function () { SB.win({ msg: SB.t('peelDone', { p: pic.name }), emoji: '🎁', again: function () { load(pi); }, next: function () { load((pi + 1) % C.pics.length); }, video: pic.video }); }, 2200); } }
  /* r31: one tap tears off a whole strip (before, a tap only made a small hole, so the game looked broken to anyone who did not rub) */
  function strip(p) { var W = cv.width, L = W * 0.36, a = -0.35, t0 = performance.now(), q = null, id = pic; SB.sfx.pour(200);
    (function f(t) { if (won || pic !== id) return; var k = Math.max(0, Math.min(1, (t - t0) / 320)), u = (k * 2 - 1) * L, n = [p[0] + Math.cos(a) * u, p[1] + Math.sin(a) * u]; x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = lv === 0 ? 170 : 140; x.beginPath(); x.moveTo((q || n)[0], (q || n)[1]); x.lineTo(n[0] + 0.01, n[1]); x.stroke(); q = n; if (k < 1) requestAnimationFrame(f); else check(); })(t0); }
  var dp = null;
  cv.addEventListener('pointerdown', function (e) { down = true; last = null; dp = [e.clientX, e.clientY]; SB.grab(cv, e); rub(e); });
  cv.addEventListener('pointercancel', function () { down = false; last = null; });
  cv.addEventListener('pointermove', rub); cv.addEventListener('pointerup', function (e) { if (!down) return; down = false; last = null; if (dp && Math.hypot(e.clientX - dp[0], e.clientY - dp[1]) < 14) strip(SB.pt(cv, e)); else check(); });
  addEventListener('resize', size); load(0);
})();
