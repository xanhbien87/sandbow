/* Sand painting: pick a picture, tap a shape, coloured sand pours out from the finger (grain texture, sand sound, colour name). */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var ORDER = ['red', 'orange', 'yellow', 'green', 'blue', 'lightblue', 'purple', 'pink', 'brown', 'black', 'white', 'grey'];
  var cv = document.createElement('canvas'); cv.className = 'board'; cv.setAttribute('aria-label', SB.t('sandHint')); stage.appendChild(cv);
  var x = cv.getContext('2d', { willReadFrequently: true }), W, H, base, painted, total, col = 'red', hist = [], pic, pi = 0, won = false;
  var pal = document.createElement('div'); pal.className = 'pal'; pal.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:760px';
  ORDER.forEach(function (k, i) { var b = SB.swatch(k, function (kk, el) { col = kk; SB.select(pal, el); SB.sfx.tap(); SB.say(SB.color(kk).name); }); if (!i) b.setAttribute('aria-pressed', 'true'); if (i >= 6) b.classList.add('later-x'); pal.appendChild(b); });
  var tools = document.createElement('div'); tools.className = 'later'; tools.style.cssText = 'display:flex;gap:10px;align-items:center;width:100%;max-width:760px';
  tools.innerHTML = '<button class="kb" id="undo" aria-label="' + SB.t('undo') + '">↶</button><div class="meter"><i id="m"></i></div><div class="pics" id="pics"></div>';
  dock.appendChild(pal); dock.appendChild(tools);
  SB.picker(document.getElementById('pics'), function (p, i) { load(i); });
  function fit() { SB.fit(cv, stage.clientWidth - 30, stage.clientHeight - 30); }
  addEventListener('resize', fit);
  var gen = 0;
  function load(i) {
    gen++; pi = i; pic = C.pics[i]; won = false; if (pic.lh) { cv.width = 720; cv.height = pic.lh; fit(); }   /* final size now: no layout shift when the outline loads */ SB.select(document.getElementById('pics'), document.getElementById('pics').children[i]);
    SB.load(C.assets + pic.line).then(function (im) {
      W = cv.width = im.width; H = cv.height = im.height; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0);
      base = x.getImageData(0, 0, W, H); painted = new Uint8Array(W * H); total = 0; for (var j = 0; j < W * H; j++) if (base.data[j * 4] > 128) total++;
      hist = []; meter(); fit(); SB.say(SB.t('sandHint'));
    });
  }
  function meter() { var n = 0; for (var j = 0; j < painted.length; j++) n += painted[j]; var r = n / total;
    document.getElementById('m').style.width = Math.min(100, r / 0.9 * 100) + '%';
    if (r > 0.9 && !won) { won = true; SB.stars(innerWidth / 2, innerHeight / 2, 14); SB.admire(C.assets + pic.art, function () { SB.win({ msg: SB.t('sandDone'), emoji: '🏖️', again: function () { load(pi); }, next: function () { load((pi + 1) % C.pics.length); }, video: pic.video }); }, 2600); } }
  function region(sx, sy) { if (sx < 0 || sy < 0 || sx >= W || sy >= H) return []; var d = base.data, out = [], seen = new Uint8Array(W * H), st = [sx + sy * W]; if (d[(sx + sy * W) * 4] < 128) return out;
    while (st.length) { var p = st.pop(); if (seen[p]) continue; seen[p] = 1; if (d[p * 4] < 128) continue; out.push(p); var px = p % W;
      if (px > 0) st.push(p - 1); if (px < W - 1) st.push(p + 1); if (p >= W) st.push(p - W); if (p < W * H - W) st.push(p + W); } return out; }
  cv.addEventListener('pointerdown', function (e) { var q0 = SB.pt(cv, e); SB.haptic(6); SB.sfx.tap();
    /* INP: answer the tap at once (next paint), do the flood fill + pour just after it */
    var ex = e.clientX, ey = e.clientY; requestAnimationFrame(function () { setTimeout(function () { pour(q0, ex, ey); }, 0); }); });   /* after the next paint */
  /* pixels ordered outward from the finger in 1-px rings with a little jitter (sand look); O(n), no big sort (P09b long tasks on slow phones) */
  function ringOrder(reg, sx, sy) { var rings = [], i, p, dx, dy, r;
    for (i = 0; i < reg.length; i++) { p = reg[i]; dx = p % W - sx; dy = ((p / W) | 0) - sy; r = (Math.sqrt(dx * dx + dy * dy) + Math.random() * 14) | 0; (rings[r] || (rings[r] = [])).push(p); }
    var out = new Int32Array(reg.length), k = 0; for (r = 0; r < rings.length; r++) if (rings[r]) for (i = 0; i < rings[r].length; i++) out[k++] = rings[r][i]; return out; }
  function pour(q, ex, ey) { SB.reveal();
    var sx = q[0], sy = q[1], reg = region(sx, sy);
    /* fat-finger help: a tap on a black line (or a speck) pours into the nearest real shape within ~6% of the picture */
    for (var rad = 6, lim = W * 0.06; reg.length < 60 && rad <= lim; rad += 6) for (var a = 0; a < 8 && reg.length < 60; a++) {
      var nx = Math.round(sx + rad * Math.cos(a * Math.PI / 4)), ny = Math.round(sy + rad * Math.sin(a * Math.PI / 4));
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && base.data[(nx + ny * W) * 4] > 128) { var r2 = region(nx, ny); if (r2.length >= 60) { reg = r2; sx = nx; sy = ny; } } }
    if (reg.length < 60) return;
    hist.push({ img: x.getImageData(0, 0, W, H), painted: painted.slice() }); if (hist.length > 10) hist.shift();
    var x0 = W, y0 = H, x1 = 0, y1 = 0; reg.forEach(function (p) { var px = p % W, py = (p / W) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; });
    var bw = x1 - x0 + 1, ord = ringOrder(reg, sx, sy);
    var g0 = gen, rgb = SB.color(col).rgb, frames = Math.min(34, 8 + (Math.sqrt(ord.length) / 6 | 0)), dur = frames * 16, t0 = performance.now(), done = 0; SB.pending = (SB.pending || 0) + 1;
    SB.sfx.pour(frames * 16 + 250); SB.say(SB.color(col).name); SB.stars(ex, ey, 5, ['✨']); SB.track('pour', 3);
    /* time-based: a throttled or slow device finishes the pour on time instead of in slow motion */
    (function step() { if (g0 !== gen) { SB.pending--; return; } var id = x.getImageData(x0, y0, bw, y1 - y0 + 1), a = id.data, upto = Math.ceil(ord.length * Math.min(1, (performance.now() - t0) / dur));
      for (var i = done; i < upto; i++) { var p = ord[i], j = ((((p / W) | 0) - y0) * bw + (p % W - x0)) * 4, v = (Math.random() * 36 - 18) | 0, s = Math.random() < 0.015 ? 45 : 0;
        a[j] = Math.max(0, Math.min(255, rgb[0] + v + s)); a[j + 1] = Math.max(0, Math.min(255, rgb[1] + v + s)); a[j + 2] = Math.max(0, Math.min(255, rgb[2] + v + s)); painted[p] = 1; }
      x.putImageData(id, x0, y0); done = upto; if (done < ord.length) requestAnimationFrame(step); else { SB.pending--; meter(); } })();
  };
  document.getElementById('undo').onclick = function () { gen++; var h = hist.pop(); if (h) { x.putImageData(h.img, 0, 0); painted = h.painted; meter(); SB.sfx.tap(); } };
  var start = Math.max(0, C.pics.findIndex(function (p) { return p.k === new URLSearchParams(location.search).get('pic'); }));
  load(start);
})();
