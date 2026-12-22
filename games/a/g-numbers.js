/* Sand numbers: trace a big number 1-10 with a finger and the sand pours along the path (written the way children are taught: 4 has two strokes,
   9 starts with the loop), then count that many friends by tapping each one (the number is said out loud as you tap). Three ranges,
   always changeable with the button in the corner: 1-3, 1-6, 1-10 (10 is a 1 and a 0). Nothing is timed and nothing is lost: a slow or
   wobbly finger is fine (the path forgives and a glowing dot shows where to go next). No text needed. Saves nothing except the range
   (sbg-level). */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock'), NS = 'http:' + '//www.w3.org/2000/svg';
  var PAL = ['pink', 'purple', 'yellow', 'lightblue'], KINDS = ['star', 'cupcake', 'balloon'], MAXN = [3, 6, 10], LABEL = ['3', '6', '10'];
  var tier = SB.lvGet('numbers', 0), round = 0, ROUNDS = 3, redo = 0, col = 'pink', num = 1, lastNum = 0, kind = 'star';
  var parts, pi, wps, idx, phase, counted, ord = [], lastMove = 0, hintTimer = 0, drawing = false, uid = 0, closing = false;
  dock.classList.add('cake'); var wrap = document.createElement('div'); wrap.className = 'cakewrap'; wrap.style.position = 'relative'; stage.appendChild(wrap);
  var board = document.createElement('div'); board.className = 'cakeboard'; wrap.appendChild(board);
  var modeBtn = document.createElement('button'); modeBtn.type = 'button'; modeBtn.className = 'kb'; modeBtn.style.cssText = 'position:absolute;top:4px;right:4px;z-index:3;min-width:64px;width:64px;height:64px;padding:0;box-sizing:border-box;font:800 1.2rem var(--f-head)';
  modeBtn.onclick = function () { tier = (tier + 1) % 3; SB.lvSet('numbers', tier); SB.sfx.tap(); round = 0; redo = 0; newRound(); }; wrap.appendChild(modeBtn);

  function ell(cx, cy, rx, ry, a0, a1, n) { var o = []; for (var k = 0; k <= n; k++) { var a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; }
  var six = [[70, 22], [44, 12], [24, 44], [22, 90], [40, 126], [66, 122], [76, 96], [62, 70], [38, 72], [24, 92]];
  /* each digit = list of strokes, each stroke = list of points in a 100x140 box; SHARP digits are not curve-smoothed */
  var G = [[ell(50, 70, 34, 58, -90, -450, 28)],
    [[[32, 38], [55, 12], [55, 128]]],
    [[[22, 42], [30, 22], [50, 12], [70, 22], [78, 42], [70, 62], [22, 128], [80, 128]]],
    [[[24, 26], [50, 12], [74, 28], [70, 52], [44, 66], [72, 82], [78, 108], [52, 128], [22, 112]]],
    [[[62, 12], [18, 92], [84, 92]], [[64, 38], [64, 128]]],
    [[[76, 14], [30, 14], [26, 62], [52, 56], [74, 72], [76, 102], [52, 128], [24, 116]]],
    [six],
    [[[22, 14], [78, 14], [42, 128]]],
    [ell(50, 38, 26, 26, -90, -270, 10).concat(ell(50, 96, 32, 32, -90, 270, 22).slice(1), ell(50, 38, 26, 26, -270, -450, 10).slice(1))],
    [ell(50, 46, 30, 32, -30, -390, 24).concat([[80, 44], [78, 86], [62, 120], [36, 128]])]];
  var SHARP = { 1: 1, 4: 1, 7: 1 };
  function smooth(pts) {   /* Catmull-Rom: round curves instead of straight corners */
    if (pts.length < 4) return pts; var out = [pts[0]];
    for (var i = 0; i < pts.length - 1; i++) { var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      for (var t = 1; t <= 5; t++) { var u = t / 5, u2 = u * u, u3 = u2 * u; out.push([0, 1].map(function (c) { return 0.5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3); })); } }
    return out;
  }
  function resample(pts, step) {   /* evenly spaced waypoints along the polyline */
    var out = [pts[0]], carry = 0;
    for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = step - carry;
      while (t <= d) { out.push([a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d]); t += step; } carry = d - (t - step); }
    if (Math.hypot(out[out.length - 1][0] - pts[pts.length - 1][0], out[out.length - 1][1] - pts[pts.length - 1][1]) > 4) out.push(pts[pts.length - 1]);
    return out;
  }
  function place(pt) {   /* one stroke of one digit into the 300x240 board; n digits side by side */
    var n = pt.n, s = n === 1 ? 1.35 : 0.95, w = 100 * s, h = 140 * s, ox = n === 1 ? (300 - w) / 2 : 150 - w - 6 + pt.k * (w + 12), oy = (240 - h) / 2;
    var raw = G[pt.d][pt.s].map(function (p) { return [ox + p[0] * s, oy + p[1] * s]; });
    return resample(SHARP[pt.d] ? raw : smooth(raw), 8);
  }
  function pat() { var u = SB.cfg.swatch && SB.cfg.swatch[col]; return u ? '<pattern id="pn' + uid + '" patternUnits="userSpaceOnUse" width="60" height="60"><image href="' + SB.cfg.assets + u + '" width="60" height="60"/></pattern>' : ''; }
  function path(pts, to) { var d = ''; for (var i = 0; i <= to && i < pts.length; i++) d += (i ? 'L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1); return d; }
  function stroke(d, c, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '/>'; }
  function item(k, x, y, done) {
    var g = '', c = done ? SB.color(col).hex : '#fff';
    if (kind === 'star') g = '<polygon points="0,-24 7,-8 24,-7 11,5 15,22 0,13 -15,22 -11,5 -24,-7 -7,-8" fill="' + (done ? c : '#FFE066') + '" stroke="#c78f00" stroke-width="2.5" stroke-linejoin="round"/>';
    else if (kind === 'cupcake') g = '<path d="M-17 -2 H17 L12 22 H-12Z" fill="#F2CF91" stroke="#0003" stroke-width="2.5" stroke-linejoin="round"/><path d="M-20 -2 Q-22 -20 0 -22 Q22 -20 20 -2Z" fill="' + c + '" stroke="#0003" stroke-width="2.5"/><circle cx="0" cy="-26" r="4" fill="#E5233F"/>';
    else g = '<path d="M0 -26 C20 -26 22 2 0 12 C-22 2 -20 -26 0 -26Z" fill="' + (done ? c : '#8fd3ff') + '" stroke="#0003" stroke-width="2.5"/><path d="M0 12 l-3 6 h6z" fill="' + (done ? c : '#8fd3ff') + '"/><path d="M0 18 q4 8 0 14" stroke="#0005" stroke-width="1.5" fill="none"/>';
    return '<g class="it' + (done ? ' on' : '') + '" data-k="' + k + '" transform="translate(' + x + ' ' + y + ')">' + g + (done ? '<text y="6" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" stroke="#0006" stroke-width="3" paint-order="stroke">' + (ord.indexOf(k) + 1) + '</text>' : '') + '<circle r="32" fill="transparent"/></g>';
  }

  function newRound() {
    modeBtn.textContent = LABEL[tier]; modeBtn.setAttribute('aria-label', SB.t('numMode'));
    do { num = 1 + Math.floor(Math.random() * MAXN[tier]); } while (num === lastNum && MAXN[tier] > 1); lastNum = num; kind = SB.rand(KINDS);
    var ds = String(num).split('').map(Number); parts = []; ds.forEach(function (d, k) { G[d].forEach(function (_, s) { parts.push({ d: d, k: k, n: ds.length, s: s }); }); });
    pi = 0; phase = 'trace'; counted = 0; ord = []; closing = false; startPart(); SB.say(SB.t('numTrace'));
  }
  function startPart() { wps = place(parts[pi]); idx = 0; render(); }
  function render() {
    uid++; var out = '<svg xmlns="' + NS + '" viewBox="0 0 300 240" style="touch-action:none" role="img" aria-label="' + SB.t('num_board') + '"><defs>' + pat() + '</defs><rect width="300" height="240" rx="18" fill="#FFF8EC"/>', i, hx = SB.color(col).hex;
    if (phase === 'trace') {
      for (var k = 0; k < parts.length; k++) { if (k < pi) out += stroke(path(place(parts[k]), 999), hx, 18); else if (k > pi) out += stroke(path(place(parts[k]), 999), '#F1EAF8', 14); }
      out += stroke(path(wps, 999), '#E7DCF3', 22) + stroke(path(wps, 999), '#fff', 3, 'stroke-dasharray="1 9"');
      out += '<path id="prog" d="" fill="none" stroke="' + hx + '" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path id="progt" d="" fill="none" stroke="url(#pn' + uid + ')" opacity=".55" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>';
      out += '<circle id="hintdot" r="11" cx="' + wps[0][0] + '" cy="' + wps[0][1] + '" fill="#fff" stroke="#E85D9C" stroke-width="4"><animate attributeName="r" values="9;14;9" dur="1.1s" repeatCount="indefinite"/></circle>';
    } else {
      for (var q = 0; q < parts.length; q++) out += stroke(path(place(parts[q]), 999), hx, 26, 'opacity=".22"');   /* the number stays visible behind the friends */
      var ys = num <= 5 ? [120] : [80, 160], per = num <= 5 ? num : Math.ceil(num / 2);
      for (i = 0; i < num; i++) { var row = i < per ? 0 : 1, c = row ? i - per : i, cnt = row ? num - per : Math.min(per, num), x = 150 + (c - (cnt - 1) / 2) * 52; out += item(i, x, ys[row], ord.indexOf(i) >= 0); }
    }
    board.innerHTML = out + '</svg>'; var svg = board.querySelector('svg'); svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    dock.innerHTML = '';
    PAL.forEach(function (c) { var b = SB.swatch(c, function () { col = c; SB.sfx.tap(); render(); }, 64); if (c === col) b.classList.add('on'); dock.appendChild(b); });
    var r = document.createElement('button'); r.type = 'button'; r.className = 'kb'; r.id = 'undo'; r.innerHTML = SB.REDO; r.setAttribute('aria-label', SB.t('numRedo')); r.onclick = function () { redo++; if (phase === 'trace') startPart(); else { counted = 0; ord = []; render(); } SB.sfx.tap(); }; dock.appendChild(r);
    if (phase === 'trace') { lastMove = Date.now(); clearInterval(hintTimer); hintTimer = setInterval(hint, 1500); prog(); } else clearInterval(hintTimer);
  }
  function pt(e) { var s = board.querySelector('svg'), r = s.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 300, (e.clientY - r.top) / r.height * 240]; }
  function prog() { var p = board.querySelector('#prog'), t = board.querySelector('#progt'), h = board.querySelector('#hintdot'); if (!p) return; var d = idx > 0 ? path(wps, idx) : ''; p.setAttribute('d', d); t.setAttribute('d', d); var w = wps[Math.min(idx + 1, wps.length - 1)]; h.setAttribute('cx', w[0]); h.setAttribute('cy', w[1]); }
  function hint() { var h = board.querySelector('#hintdot'); if (h) h.style.opacity = Date.now() - lastMove > 3500 ? 1 : 0.45; }
  function down(e) {
    if (phase === 'count') { var g = e.target.closest ? e.target.closest('.it') : null; if (g) tapItem(+g.getAttribute('data-k'), e); return; }
    drawing = true; try { e.target.setPointerCapture(e.pointerId); } catch (x) { } move(e);
  }
  function move(e) {
    if (phase !== 'trace' || !drawing) return; var p = pt(e), best = -1, R = 36;
    for (var j = idx; j < Math.min(idx + 9, wps.length); j++) if (Math.hypot(wps[j][0] - p[0], wps[j][1] - p[1]) < R) best = j;
    if (best < 0) { if (Date.now() - lastMove > 1500) { lastMove = Date.now(); SB.sfx.tap(); var hd = board.querySelector('#hintdot'); if (hd) hd.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 500 }); } return; }
    if ((idx === 0 && Math.hypot(wps[0][0] - p[0], wps[0][1] - p[1]) > R)) return;   /* start near the glowing dot */
    if (best >= idx) { var moved = best + 1 - idx; idx = best + 1; lastMove = Date.now(); SB.reveal(); if (moved && idx % 3 === 0) SB.sfx.pour && SB.sfx.pour(60); prog(); if (idx >= wps.length) donePart(); }
  }
  function up() { drawing = false; }
  function donePart() {
    drawing = false; SB.sfx.pop(); var r = SB.at(board); SB.stars(r[0], r[1], 8);
    if (pi + 1 < parts.length) { pi++; setTimeout(startPart, 450); return; }
    setTimeout(function () { phase = 'count'; counted = 0; ord = []; render(); SB.say(SB.t('num_' + num)); setTimeout(function () { if (phase === 'count' && !counted) SB.say(SB.t('numCount')); }, 1500); }, 600);
  }
  function tapItem(k, e) {
    if (closing) return;
    if (ord.indexOf(k) >= 0) { SB.sfx.tap(); return; }   /* any friend can be counted next: forgiving for little fingers */
    ord.push(k); counted = ord.length; SB.sfx.note && SB.sfx.note(counted); SB.say(SB.t('num_' + counted)); SB.stars(e.clientX, e.clientY, 4); render();
    if (counted >= num) { closing = true; setTimeout(function () {
      SB.sfx.chime(); var r = SB.at(board); SB.stars(r[0], r[1], 14); SB.track('right', 3); round++;
      setTimeout(function () {
        var o = { msg: SB.t('numDone'), emoji: '🔢', again: newRound, next: newRound };
        if (round >= ROUNDS) { round = 0; var t2 = SB.lvNext(tier, 2, redo, ROUNDS * 2); redo = 0; if (t2 !== tier) { tier = t2; SB.lvSet('numbers', tier); } }
        SB.win(o);
      }, 700);
    }, 700); }
  }
  SB.hintTarget = function () {
    if (phase === 'trace') { var h = board.querySelector('#hintdot'), s = board.querySelector('svg'); if (!h || !s) return null; var r = s.getBoundingClientRect(), w = wps[Math.min(idx + 14, wps.length - 1)];
      return { el: h, kind: 'drag', to: [r.left + w[0] / 300 * r.width, r.top + w[1] / 240 * r.height] }; }
    return { el: board.querySelector('.it:not(.on)'), kind: 'tap' };
  };
  newRound();
})();
