/* Sand letters: trace a big capital letter with a finger and the sand pours along the path (strokes in the order children are taught to write them),
   hear its name and a word that starts with it, then find the same letter among three. Three sets, always changeable with the button in the corner:
   10 easy letters, 20, all 26. Nothing is timed and nothing is lost: a slow or wobbly finger is fine (the path forgives and a glowing dot shows where
   to go next). Saves nothing except the set (sbg-level). */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock'), NS = 'http:' + '//www.w3.org/2000/svg';
  var PAL = ['pink', 'purple', 'yellow', 'lightblue'], SETS = ['ILTHEFOCUV', 'ILTHEFOCUVADPBKNMXYZ'.slice(0, 20), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], LABEL = ['10', '20', '26'];
  var tier = SB.lvGet('letters', 0), round = 0, ROUNDS = 3, redo = 0, col = 'pink', num = 'A', lastNum = '', choices = [], wrong = 0;
  var parts, pi, wps, idx, phase, counted, ord = [], lastMove = 0, hintTimer = 0, drawing = false, uid = 0, closing = false;
  dock.classList.add('cake'); var wrap = document.createElement('div'); wrap.className = 'cakewrap'; wrap.style.position = 'relative'; stage.appendChild(wrap);
  var board = document.createElement('div'); board.className = 'cakeboard'; wrap.appendChild(board);
  var modeBtn = document.createElement('button'); modeBtn.type = 'button'; modeBtn.className = 'kb'; modeBtn.style.cssText = 'position:absolute;top:4px;right:4px;z-index:3;min-width:64px;width:64px;height:64px;padding:0;box-sizing:border-box;font:800 1.2rem var(--f-head)';
  modeBtn.onclick = function () { tier = (tier + 1) % 3; SB.lvSet('letters', tier); SB.sfx.tap(); round = 0; redo = 0; newRound(); }; wrap.appendChild(modeBtn);

  function ell(cx, cy, rx, ry, a0, a1, n) { var o = []; for (var k = 0; k <= n; k++) { var a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; o.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return o; }
  /* each capital letter = list of strokes (teaching order: top to bottom, left to right) in a 100x140 box; SHARP letters are not curve-smoothed */
  var G = {
    A: [[[50, 12], [18, 128]], [[50, 12], [82, 128]], [[30, 88], [70, 88]]],
    B: [[[26, 12], [26, 128]], [[26, 12], [56, 12], [72, 28], [72, 50], [56, 68], [26, 68]], [[26, 68], [60, 68], [78, 86], [78, 110], [60, 128], [26, 128]]],
    C: [ell(56, 70, 38, 58, -40, -320, 22)],
    D: [[[26, 12], [26, 128]], [[26, 12], [52, 12], [76, 32], [82, 70], [76, 108], [52, 128], [26, 128]]],
    E: [[[26, 12], [26, 128]], [[26, 12], [78, 12]], [[26, 70], [68, 70]], [[26, 128], [78, 128]]],
    F: [[[26, 12], [26, 128]], [[26, 12], [78, 12]], [[26, 70], [68, 70]]],
    G: [ell(54, 70, 38, 58, -40, -320, 22).concat([[86, 100], [86, 76], [58, 76]])],
    H: [[[26, 12], [26, 128]], [[78, 12], [78, 128]], [[26, 70], [78, 70]]],
    I: [[[50, 12], [50, 128]]],
    J: [[[64, 12], [64, 98], [58, 120], [42, 128], [26, 116]]],
    K: [[[26, 12], [26, 128]], [[78, 12], [26, 76]], [[44, 60], [80, 128]]],
    L: [[[26, 12], [26, 128], [78, 128]]],
    M: [[[16, 12], [16, 128]], [[16, 12], [50, 90], [84, 12]], [[84, 12], [84, 128]]],
    N: [[[24, 12], [24, 128]], [[24, 12], [76, 128]], [[76, 12], [76, 128]]],
    O: [ell(50, 70, 38, 58, -90, -450, 28)],
    P: [[[26, 12], [26, 128]], [[26, 12], [56, 12], [74, 28], [74, 50], [56, 68], [26, 68]]],
    Q: [ell(50, 70, 38, 58, -90, -450, 28), [[56, 94], [84, 128]]],
    R: [[[26, 12], [26, 128]], [[26, 12], [56, 12], [74, 28], [74, 50], [56, 68], [26, 68]], [[48, 68], [78, 128]]],
    S: [[[76, 28], [62, 14], [40, 12], [24, 26], [26, 48], [50, 66], [74, 86], [76, 108], [60, 126], [38, 128], [22, 114]]],
    T: [[[20, 12], [80, 12]], [[50, 12], [50, 128]]],
    U: [[[24, 12], [24, 92], [34, 118], [50, 128], [66, 118], [76, 92], [76, 12]]],
    V: [[[18, 12], [50, 128], [82, 12]]],
    W: [[[10, 12], [30, 128], [50, 40], [70, 128], [90, 12]]],
    X: [[[22, 12], [78, 128]], [[78, 12], [22, 128]]],
    Y: [[[20, 12], [50, 70]], [[80, 12], [50, 70], [50, 128]]],
    Z: [[[22, 14], [78, 14], [22, 128], [78, 128]]]
  };
  var SHARP = { A: 1, E: 1, F: 1, H: 1, I: 1, K: 1, L: 1, M: 1, N: 1, T: 1, V: 1, W: 1, X: 1, Y: 1, Z: 1 };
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
    var s = 1.35, w = 100 * s, h = 140 * s, ox = (300 - w) / 2, oy = (240 - h) / 2;
    var raw = G[pt.d][pt.s].map(function (p) { return [ox + p[0] * s, oy + p[1] * s]; });
    return resample(SHARP[pt.d] ? raw : smooth(raw), 8);
  }
  function sc(stroke0, ox, oy, s, L) { var raw = stroke0.map(function (p) { return [ox + p[0] * s, oy + p[1] * s]; }); return resample(SHARP[L] ? raw : smooth(raw), 8); }
  function pat() { var u = SB.cfg.swatch && SB.cfg.swatch[col]; return u ? '<pattern id="pn' + uid + '" patternUnits="userSpaceOnUse" width="60" height="60"><image href="' + SB.cfg.assets + u + '" width="60" height="60"/></pattern>' : ''; }
  function path(pts, to) { var d = ''; for (var i = 0; i <= to && i < pts.length; i++) d += (i ? 'L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1); return d; }
  function stroke(d, c, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '/>'; }

  function newRound() {
    modeBtn.textContent = LABEL[tier]; modeBtn.setAttribute('aria-label', SB.t('letMode'));
    var set = SETS[tier], tries = 0; do { num = set.charAt(Math.floor(Math.random() * set.length)); } while (num === lastNum && tries++ < 20); lastNum = num;
    parts = []; G[num].forEach(function (_, s) { parts.push({ d: num, k: 0, n: 1, s: s }); }); wrong = 0;
    pi = 0; phase = 'trace'; counted = 0; ord = []; closing = false; startPart(); SB.say(SB.t('letTrace'));
  }
  function startPart() { wps = place(parts[pi]); idx = 0; render(); }
  function render() {
    uid++; var out = '<svg xmlns="' + NS + '" viewBox="0 0 300 240" style="touch-action:none" role="img" aria-label="' + SB.t('let_board') + '"><defs>' + pat() + '</defs><rect width="300" height="240" rx="18" fill="#FFF8EC"/>', i, hx = SB.color(col).hex;
    if (phase === 'trace') {
      for (var k = 0; k < parts.length; k++) { if (k < pi) out += stroke(path(place(parts[k]), 999), hx, 18); else if (k > pi) out += stroke(path(place(parts[k]), 999), '#F1EAF8', 14); }
      out += stroke(path(wps, 999), '#E7DCF3', 22) + stroke(path(wps, 999), '#fff', 3, 'stroke-dasharray="1 9"');
      out += '<path id="prog" d="" fill="none" stroke="' + hx + '" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path id="progt" d="" fill="none" stroke="url(#pn' + uid + ')" opacity=".55" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>';
      out += '<circle id="hintdot" r="11" cx="' + wps[0][0] + '" cy="' + wps[0][1] + '" fill="#fff" stroke="#E85D9C" stroke-width="4"><animate attributeName="r" values="9;14;9" dur="1.1s" repeatCount="indefinite"/></circle>';
    } else {
      var mw = 0.5, mx = (300 - 100 * mw) / 2; G[num].forEach(function (st, s) { out += stroke(path(sc(st, mx, 6, mw, num), 999), hx, 11, 'opacity=".5"'); });   /* the traced letter, small, as the model */
      for (i = 0; i < 3; i++) { var Lt = choices[i], cw = 0.62, cx = 20 + i * 90 + (80 - 100 * cw) / 2, cy = 118;
        out += '<g class="it' + (ord.indexOf(i) >= 0 ? ' on' : '') + '" data-k="' + i + '"><rect x="' + (14 + i * 90) + '" y="104" width="84" height="122" rx="16" fill="#fff" stroke="#E7DCF3" stroke-width="3"/>';
        G[Lt].forEach(function (st) { out += stroke(path(sc(st, cx, cy, cw, Lt), 999), hx, 13); }); out += '</g>'; }
    }
    board.innerHTML = out + '</svg>'; var svg = board.querySelector('svg'); svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    dock.innerHTML = '';
    PAL.forEach(function (c) { var b = SB.swatch(c, function () { col = c; SB.sfx.tap(); render(); }, 64); if (c === col) b.classList.add('on'); dock.appendChild(b); });
    var r = document.createElement('button'); r.type = 'button'; r.className = 'kb'; r.id = 'undo'; r.innerHTML = SB.REDO; r.setAttribute('aria-label', SB.t('letRedo')); r.onclick = function () { redo++; if (phase === 'trace') startPart(); else { ord = []; render(); } SB.sfx.tap(); }; dock.appendChild(r);
    if (phase === 'trace') { lastMove = Date.now(); clearInterval(hintTimer); hintTimer = setInterval(hint, 1500); prog(); } else clearInterval(hintTimer);
  }
  function pt(e) { var s = board.querySelector('svg'), r = s.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 300, (e.clientY - r.top) / r.height * 240]; }
  function prog() { var p = board.querySelector('#prog'), t = board.querySelector('#progt'), h = board.querySelector('#hintdot'); if (!p) return; var d = idx > 0 ? path(wps, idx) : ''; p.setAttribute('d', d); t.setAttribute('d', d); var w = wps[Math.min(idx + 1, wps.length - 1)]; h.setAttribute('cx', w[0]); h.setAttribute('cy', w[1]); }
  function hint() { var h = board.querySelector('#hintdot'); if (h) h.style.opacity = Date.now() - lastMove > 3500 ? 1 : 0.45; }
  function down(e) {
    if (phase === 'find') { var g = e.target.closest ? e.target.closest('.it') : null; if (g) tapItem(+g.getAttribute('data-k'), e); return; }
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
    setTimeout(function () { phase = 'find'; ord = []; wrong = 0; var set = SETS[tier], pool = SB.shuffle(set.split('').filter(function (c) { return c !== num; })); choices = SB.shuffle([num, pool[0], pool[1]]); render();
      SB.say(SB.t('let_' + num)); setTimeout(function () { if (phase === 'find' && !ord.length) SB.say(SB.t('letFind')); }, 2600); }, 700);
  }
  function tapItem(k, e) {
    if (closing) return;
    if (choices[k] !== num) { wrong++; SB.sfx.oops(); ord = []; var g = board.querySelector('.it[data-k="' + k + '"]'); if (g && g.animate) g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260 });
      if (wrong >= 2) { var c = board.querySelector('.it[data-k="' + choices.indexOf(num) + '"] rect'); if (c) { c.setAttribute('stroke', '#FFB300'); c.setAttribute('stroke-width', '6'); } }   /* 2nd miss: the right one glows */
      return; }
    closing = true; ord = [k]; render(); SB.sfx.note && SB.sfx.note(3); SB.stars(e.clientX, e.clientY, 6);
    setTimeout(function () {
      SB.sfx.chime(); var r = SB.at(board); SB.stars(r[0], r[1], 14); SB.track('right', 3); round++; if (wrong) redo++;
      setTimeout(function () {
        var o = { msg: SB.t('letDone'), emoji: '\uD83D\uDD24', again: newRound, next: newRound };
        if (round >= ROUNDS) { round = 0; var t2 = SB.lvNext(tier, 2, redo, ROUNDS * 2); redo = 0; if (t2 !== tier) { tier = t2; SB.lvSet('letters', tier); } }
        SB.win(o);
      }, 700);
    }, 500);
  }
  SB.hintTarget = function () {
    if (phase === 'trace') { var h = board.querySelector('#hintdot'), s = board.querySelector('svg'); if (!h || !s) return null; var r = s.getBoundingClientRect(), w = wps[Math.min(idx + 14, wps.length - 1)];
      return { el: h, kind: 'drag', to: [r.left + w[0] / 300 * r.width, r.top + w[1] / 240 * r.height] }; }
    return { el: board.querySelector('.it[data-k="' + choices.indexOf(num) + '"]'), kind: 'tap' };
  };
  newRound();
})();
