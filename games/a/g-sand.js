/* Sand painting: pick a picture, tap a shape, coloured sand pours out from the finger (grain texture, sand sound, colour name). */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var ORDER = ['red', 'orange', 'yellow', 'green', 'blue', 'lightblue', 'purple', 'pink', 'brown', 'black', 'white', 'grey'];
  var UNDO = SB.UNDO;
  var cv = document.createElement('canvas'); cv.className = 'board'; cv.setAttribute('aria-label', SB.t('sandHint')); stage.appendChild(cv);
  var x = cv.getContext('2d', { willReadFrequently: true }), W, H, total, nDone, R = null, col = 'red', hist = [], pic, pi = 0, won = false;
  document.querySelector('.play').classList.add('sandp');
  var pal = document.createElement('div'); pal.className = 'pal'; pal.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:760px';
  ORDER.forEach(function (k, i) { var b = SB.swatch(k, function (kk, el) { col = kk; SB.select(pal, el); SB.sfx.tap(); SB.say(SB.color(kk).name); }); if (!i) b.setAttribute('aria-pressed', 'true'); if (i >= 6) b.classList.add('later-x'); pal.appendChild(b); });
  var tools = document.createElement('div'); tools.className = 'later'; tools.style.cssText = 'display:flex;gap:10px;align-items:center;width:100%;max-width:760px';
  tools.innerHTML = '<button class="kb" id="undo" aria-label="' + SB.t('undo') + '">' + UNDO + '</button><div class="meter"><i id="m"></i></div><div class="pics" id="pics"></div>';
  dock.appendChild(pal); dock.appendChild(tools);
  SB.picker(document.getElementById('pics'), function (p, i) { load(i); });
  /* phones held upright (css .sandp): undo and "next picture" sit left and right of the hint bubble, so the dock is one row of colours and the picture gets the room */
  var top = document.createElement('div'); top.className = 'later sandtop'; top.innerHTML = '<button class="kb" id="undo2" aria-label="' + SB.t('undo') + '">' + UNDO + '</button><button class="kb" id="nextpic"></button>'; stage.appendChild(top);
  document.getElementById('nextpic').onclick = function () { SB.sfx.tap(); load((pi + 1) % C.pics.length); };
  /* fit inside the stage's real content box (its top padding holds the hint bubble) minus the frame (which may use the padding): never squashed by max-height */
  function fit() { var s = getComputedStyle(stage), ph = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom); SB.fit(cv, stage.clientWidth - 26, stage.clientHeight - ph - 12); }
  addEventListener('resize', fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
  var gen = 0, jobs = [];   /* jobs: shapes that are filling right now */
  function load(i) {
    gen++; pi = i; pic = C.pics[i]; won = false; if (pic.lh) { cv.width = 720; cv.height = pic.lh; fit(); }   /* final size now: no layout shift when the outline loads */ SB.select(document.getElementById('pics'), document.getElementById('pics').children[i]);
    var nb = document.getElementById('nextpic'), tb = document.getElementById('pics').children[(i + 1) % C.pics.length]; if (tb) { nb.style.backgroundImage = tb.style.backgroundImage; nb.setAttribute('aria-label', tb.getAttribute('aria-label') || ''); }
    var mine = gen; R = null; hist = [];   /* no pour or undo until the new outline is there */
    SB.load(C.assets + pic.line).then(function (im) { if (mine !== gen) return;   /* another picture was picked meanwhile */
      W = cv.width = im.width; H = cv.height = im.height; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0);
      R = shapes(x.getImageData(0, 0, W, H).data, W, H); total = R.total; nDone = 0; R.run(gen);
      hist = []; meter(); fit(); SB.say(SB.t('sandHint'));
    });
  }
  function meter() { var r = nDone / total;
    document.getElementById('m').style.width = Math.min(100, r / 0.9 * 100) + '%';
    if (r > 0.9 && !won) { won = true; SB.stars(innerWidth / 2, innerHeight / 2, 14); SB.admire(C.assets + pic.art, function () { SB.win({ msg: SB.t('sandDone'), emoji: '🏖️', again: function () { load(pi); }, next: function () { load((pi + 1) % C.pics.length); }, video: pic.video }); }, 2600); } }
  /* every white shape of the line art is found once, in small slices right after the picture loads, so a tap only looks its shape up (INP on slow phones).
     lab[pixel] = shape number, flat = all pixels grouped by shape, list[n] = { a, b: slice of flat, box, done } */
  function shapes(d, w, h) {
    var N = w * h, lab = new Int32Array(N), flat = new Int32Array(N), st = new Int32Array(N), list = [null], k = 0, pos = 0, o = { total: 0, lab: lab, flat: flat, list: list };
    for (var j = 0; j < N; j++) if (d[j * 4] < 128) lab[j] = -1; else o.total++;
    function some(ms) { var t = performance.now();
      while (pos < N) { if (lab[pos]) { pos++; continue; }
        var id = list.length, sp = 0, a = k, x0 = w, y0 = h, x1 = 0, y1 = 0; st[sp++] = pos; lab[pos] = id;
        while (sp) { var p = st[--sp], px = p % w, py = (p / w) | 0; flat[k++] = p; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
          if (px > 0 && !lab[p - 1]) { lab[p - 1] = id; st[sp++] = p - 1; } if (px < w - 1 && !lab[p + 1]) { lab[p + 1] = id; st[sp++] = p + 1; }
          if (py > 0 && !lab[p - w]) { lab[p - w] = id; st[sp++] = p - w; } if (py < h - 1 && !lab[p + w]) { lab[p + w] = id; st[sp++] = p + w; } }
        list.push({ a: a, b: k, x0: x0, y0: y0, x1: x1, y1: y1, done: false });
        if (ms && performance.now() - t > ms) return false; }
      return true; }
    o.run = function (g) { if (g === gen && !some(6)) setTimeout(function () { o.run(g); }, 8); };
    o.all = function () { some(0); };
    return o; }
  /* which shape did the finger mean? Small shapes get a finger-sized target (48 css px): one that is still empty wins over the big shape around it;
     a tap on a black line goes to the nearest shape */
  function pick(sx, sy) { var css = W / cv.getBoundingClientRect().width, need = 48 * css, lim = Math.max(W * 0.06, need / 2) | 0, near = {}, best = 0, bd = 1e9, bs = 0, sd = 1e9, step = Math.max(1, Math.round(css));
    var id0 = (sx >= 0 && sy >= 0 && sx < W && sy < H) ? R.lab[sx + sy * W] : -1, size = function (q) { return Math.min(q.x1 - q.x0, q.y1 - q.y0) + 1; }, ok = function (id) { return id > 0 && R.list[id].b - R.list[id].a >= 60; };
    if (ok(id0) && size(R.list[id0]) < need) return id0;
    for (var dy = -lim; dy <= lim; dy += step) for (var dx = -lim; dx <= lim; dx += step) { var nx = sx + dx, ny = sy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      var id = R.lab[nx + ny * W]; if (!ok(id)) continue; var q = R.list[id], dd = Math.sqrt(dx * dx + dy * dy); if (dd > lim) continue;
      if (dd < bd) { bd = dd; best = id; }
      if (!q.done && dd < sd && dd <= (need - size(q)) / 2) { sd = dd; bs = id; } }
    return bs || (ok(id0) ? id0 : best); }
  cv.addEventListener('pointerdown', function (e) { var q0 = SB.pt(cv, e); SB.haptic(6); SB.sfx.tap();
    /* INP: answer the tap at once (next paint), do the flood fill + pour just after it */
    var ex = e.clientX, ey = e.clientY; requestAnimationFrame(function () { setTimeout(function () { pour(q0, ex, ey); }, 0); }); });   /* after the next paint */
  /* pixels ordered outward from the finger in 1-px rings with a little jitter (sand look): counting sort on typed arrays, no big sort (P09b long tasks on slow phones) */
  function ringOrder(reg, sx, sy) { var n = reg.length, ring = new Uint16Array(n), cnt = new Int32Array(W + H + 20), i, p, dx, dy, r;
    for (i = 0; i < n; i++) { p = reg[i]; dx = p % W - sx; dy = ((p / W) | 0) - sy; r = (Math.sqrt(dx * dx + dy * dy) + Math.random() * 14) | 0; ring[i] = r; cnt[r + 1]++; }
    for (r = 1; r < cnt.length; r++) cnt[r] += cnt[r - 1];
    var out = new Int32Array(n); for (i = 0; i < n; i++) out[cnt[ring[i]]++] = reg[i]; return out; }
  function pour(q, ex, ey) { SB.reveal(); if (!R) return; R.all();
    var sx = Math.round(q[0]), sy = Math.round(q[1]), id = pick(sx, sy); if (!id) return;
    var sh = R.list[id], reg = R.flat.subarray(sh.a, sh.b), x0 = sh.x0, y0 = sh.y0, y1 = sh.y1, bw = sh.x1 - x0 + 1;
    jobs.slice().forEach(function (j) { if (j.sh === sh) j.end(); });   /* the same shape is still filling: finish it first */
    var job = { sh: sh, off: false };
    hist.push({ job: job, img: x.getImageData(x0, y0, bw, y1 - y0 + 1), x: x0, y: y0, sh: sh, was: sh.done }); if (hist.length > 10) hist.shift();
    if (!sh.done) { sh.done = true; nDone += reg.length; }
    var ord = ringOrder(reg, sx, sy);
    var g0 = gen, rgb = SB.color(col).rgb, frames = Math.min(34, 8 + (Math.sqrt(ord.length) / 6 | 0)), dur = frames * 16, t0 = performance.now(), done = 0; SB.pending = (SB.pending || 0) + 1;
    SB.sfx.pour(frames * 16 + 250); SB.say(SB.color(col).name); SB.stars(ex, ey, 5, ['✨']); SB.track('pour', 3);
    /* time-based: a throttled or slow device finishes the pour on time instead of in slow motion */
    function over() { SB.pending--; jobs.splice(jobs.indexOf(job), 1); }
    job.end = function () { t0 = -1e9; step(); };
    jobs.push(job); step();
    function step() { if (job.off) return; if (g0 !== gen) { job.off = true; over(); return; } var id = x.getImageData(x0, y0, bw, y1 - y0 + 1), a = id.data, upto = Math.ceil(ord.length * Math.min(1, (performance.now() - t0) / dur));
      for (var i = done; i < upto; i++) { var p = ord[i], j = ((((p / W) | 0) - y0) * bw + (p % W - x0)) * 4, v = (Math.random() * 36 - 18) | 0, s = Math.random() < 0.015 ? 45 : 0;
        a[j] = Math.max(0, Math.min(255, rgb[0] + v + s)); a[j + 1] = Math.max(0, Math.min(255, rgb[1] + v + s)); a[j + 2] = Math.max(0, Math.min(255, rgb[2] + v + s)); }
      x.putImageData(id, x0, y0); done = upto; if (done < ord.length) requestAnimationFrame(step); else { job.off = true; over(); meter(); } }
  };
  document.getElementById('undo').onclick = document.getElementById('undo2').onclick = function () { var h = hist.pop(); if (h) { if (!h.job.off) { h.job.off = true; SB.pending--; jobs.splice(jobs.indexOf(h.job), 1); }
    /* only this shape goes back: a neighbour that is still filling carries on */
    var w = h.img.width, now = x.getImageData(h.x, h.y, w, h.img.height), o = new Uint32Array(h.img.data.buffer), n = new Uint32Array(now.data.buffer); for (var i = h.sh.a; i < h.sh.b; i++) { var p = R.flat[i], j = (((p / W) | 0) - h.y) * w + (p % W - h.x); n[j] = o[j]; } x.putImageData(now, h.x, h.y); if (h.sh.done && !h.was) nDone -= h.sh.b - h.sh.a; h.sh.done = h.was; meter(); SB.sfx.tap(); } };
  var start = Math.max(0, C.pics.findIndex(function (p) { return p.k === new URLSearchParams(location.search).get('pic'); }));
  load(start);
})();
