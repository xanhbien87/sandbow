/* Peel & reveal: rub away the paper to discover the sand painting underneath (same move as the peel in our videos). */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var wrap = document.createElement('div'); wrap.className = 'board'; wrap.style.cssText += ';position:relative;background:center/cover #fff';
  var cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;border-radius:18px'; wrap.appendChild(cv); stage.appendChild(wrap);
  var x = cv.getContext('2d', { willReadFrequently: true }), pic, pi = 0, down = false, moves = 0, won = false;
  dock.innerHTML = '<div class="meter"><i id="m"></i></div><div class="pics" id="pics"></div>';
  SB.picker(document.getElementById('pics'), function (p, i) { load(i); });
  function size() { var r = pic ? pic.ar || 0.75 : 0.75, w = stage.clientWidth - 30, h = w / r; if (h > stage.clientHeight - 30) { h = stage.clientHeight - 30; w = h * r; } wrap.style.width = w + 'px'; wrap.style.height = h + 'px'; }
  function load(i) { pi = i; pic = C.pics[i]; won = false; moves = 0; wrap.style.backgroundImage = 'url(' + C.assets + pic.art + ')'; size();
    SB.select(document.getElementById('pics'), document.getElementById('pics').children[i]);
    cv.width = 600; cv.height = Math.round(600 / (pic.ar || 0.75)); x.globalCompositeOperation = 'source-over';
    var g = x.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, '#F4EBDA'); g.addColorStop(1, '#E6D8BE'); x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
    x.fillStyle = '#d9cdb8'; for (var k = 0; k < 1400; k++) x.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2, 2);
    x.font = '700 120px system-ui'; x.textAlign = 'center'; x.fillText('?', cv.width / 2, cv.height / 2 + 40); document.getElementById('m').style.width = '0';
    SB.say(SB.t('peelHint')); }
  function rub(e) { if (!down) return; var p = SB.pt(cv, e); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(p[0], p[1], 42, 0, 7); x.fill();
    if (++moves % 6 === 0) { SB.sfx.pour(120); check(); } if (Math.random() < 0.08) SB.stars(e.clientX, e.clientY, 2, ['✨']); }
  function check() { var d = x.getImageData(0, 0, cv.width, cv.height).data, n = 0, t = 0; for (var i = 3; i < d.length; i += 64) { t++; if (d[i] < 20) n++; }
    var r = n / t; document.getElementById('m').style.width = Math.min(100, r / 0.8 * 100) + '%';
    if (r > 0.8 && !won) { won = true; x.clearRect(0, 0, cv.width, cv.height); SB.track('reveal', 3); SB.say(SB.t('peelDone', { p: pic.name }));
      setTimeout(function () { SB.win({ msg: SB.t('peelDone', { p: pic.name }), emoji: '🎁', again: function () { load(pi); }, next: function () { load((pi + 1) % C.pics.length); }, video: pic.video }); }, 900); } }
  cv.addEventListener('pointerdown', function (e) { down = true; SB.grab(cv, e); rub(e); });
  cv.addEventListener('pointermove', rub); cv.addEventListener('pointerup', function () { down = false; });
  addEventListener('resize', size); load(0);
})();
