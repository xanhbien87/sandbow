/* Sand Sort: pour the top sand of one tube into another until every tube holds one colour. No losing: Undo is always there,
   a wrong tap shakes the tube, and a hint (a solver move) pulses the two tubes after a pause. 3 tiers (2/3/4 colours), 3 puzzles per tier.
   Puzzles are generated random and checked with a small DFS solver, so every board can be solved. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var KEYS = ['red', 'yellow', 'blue', 'green', 'orange', 'purple', 'pink'];
  var TIERS = [{ colors: 2, cap: 3, extra: 1 }, { colors: 3, cap: 3, extra: 1 }, { colors: 4, cap: 4, extra: 1 }];
  var tier = SB.lvGet('sort', 0), round = 0, ROUNDS = 3, miss = 0, tubes = [], hist = [], sel = -1, cap = 3, busy = false, hintT = 0;
  var host = document.createElement('div'); host.className = 'tubes'; host.setAttribute('role', 'group'); stage.appendChild(host);
  dock.innerHTML = '<button class="kb" id="undo" aria-label="' + SB.t('undo') + '">' + SB.UNDO + '</button><div class="meter"><i id="m"></i></div>';
  var undoBtn = document.getElementById('undo');

  /* ---- solver (DFS, small boards) ---- */
  function key(s) { return s.map(function (t) { return t.join(''); }).join('|'); }
  function moves(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var a = s[i]; if (!a.length) continue; var c = a[a.length - 1], run = 0; while (run < a.length && a[a.length - 1 - run] === c) run++;
      if (run === a.length && a.length === cap) continue;                       /* a finished tube never moves */
      for (var j = 0; j < s.length; j++) {
        if (i === j) continue; var b = s[j]; if (b.length >= cap) continue;
        if (b.length && b[b.length - 1] !== c) continue;
        if (!b.length && run === a.length) continue;                            /* moving a whole single-colour tube to an empty one is pointless */
        out.push([i, j]);
      }
    }
    return out;
  }
  function apply(s, m) {
    var t = s.map(function (x) { return x.slice(); }), a = t[m[0]], b = t[m[1]], c = a[a.length - 1];
    while (a.length && a[a.length - 1] === c && b.length < cap) b.push(a.pop());
    return t;
  }
  function done(s) { return s.every(function (t) { return !t.length || (t.length === cap && t.every(function (x) { return x === t[0]; })); }); }
  function solve(s) {
    var seen = {}, nodes = 0;
    function go(st, path) {
      if (done(st)) return path; var k = key(st); if (seen[k] || nodes++ > 40000) return null; seen[k] = 1;
      var ms = moves(st); for (var i = 0; i < ms.length; i++) { var r = go(apply(st, ms[i]), path.concat([ms[i]])); if (r) return r; } return null;
    }
    return go(s, []);
  }
  function make(T) {
    var cols = SB.shuffle(KEYS).slice(0, T.colors), n = T.colors + T.extra, tries = 0, s;
    cap = T.cap;
    do {
      var pile = []; cols.forEach(function (c) { for (var i = 0; i < cap; i++) pile.push(c); }); pile = SB.shuffle(pile);
      s = []; for (var t = 0; t < T.colors; t++) s.push(pile.slice(t * cap, (t + 1) * cap)); for (var e = 0; e < T.extra; e++) s.push([]);
      var sol = !done(s) && s.every(function (x) { return !x.length || !x.every(function (y) { return y === x[0]; }); }) && solve(s);
      if (sol && sol.length >= T.colors) return s;
    } while (++tries < 400);
    return s;
  }

  /* ---- drawing ---- */
  /* r31: tubes grow with the play area (they were tiny on computers) */
  var LH = function () { return Math.round(Math.max(34, Math.min(tubeW() * .72, (stage.clientHeight - 130) / (cap + .6)))); };
  function tubeW() { var per = Math.max(2, Math.min(tubes.length, Math.floor((innerWidth - 30) / 72))); return Math.max(58, Math.min(innerWidth > 900 && stage.clientHeight > 420 ? 150 : 104, Math.floor((innerWidth - 30) / per) - 14)); }
  function layer(c, h) {
    var d = document.createElement('i'), col = SB.color(c); d.className = 'ly'; d.style.height = h + 'px'; d.style.backgroundColor = col.hex;
    if (SB.cfg.swatch && SB.cfg.swatch[c]) d.style.backgroundImage = 'url(' + SB.cfg.assets + SB.cfg.swatch[c] + ')'; return d;
  }
  function draw() {
    var h = LH(), w = tubeW(); host.innerHTML = '';
    tubes.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tube' + (i === sel ? ' up' : ''); b.style.width = w + 'px'; b.style.height = (cap * h + 14) + 'px';
      b.setAttribute('aria-label', 'Tube ' + (i + 1) + (t.length ? ': ' + SB.color(t[t.length - 1]).name : '')); b.dataset.i = i;
      t.forEach(function (c) { b.appendChild(layer(c, h)); });
      b.onclick = function () { tap(i); }; host.appendChild(b);
    });
    undoBtn.disabled = !hist.length; undoBtn.style.opacity = hist.length ? 1 : 0.4; armHint();
  }
  function el(i) { return host.children[i]; }
  function wiggle(e) { if (e && e.animate) e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(0)' }], { duration: 350 }); }

  /* ---- play ---- */
  function tap(i) {
    if (busy) return; SB.reveal(); clearTimeout(hintT); var t = tubes[i];
    if (sel < 0) { if (!t.length) { SB.sfx.oops && SB.sfx.oops(); wiggle(el(i)); miss++; return; } sel = i; SB.sfx.tap(); draw(); return; }
    if (sel === i) { sel = -1; SB.sfx.tap(); draw(); return; }
    var a = tubes[sel], c = a[a.length - 1], ok = t.length < cap && (!t.length || t[t.length - 1] === c);
    if (!ok) { miss++; SB.sfx.oops && SB.sfx.oops(); wiggle(el(i)); SB.say(SB.t('sortNo')); sel = -1; setTimeout(draw, 380); return; }
    hist.push(tubes.map(function (x) { return x.slice(); })); var from = sel; tubes = apply(tubes, [sel, i]); sel = -1; busy = true;
    (SB.sfx.pour || SB.sfx.pop)(); var fe = el(from); if (fe && fe.animate) fe.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(' + (i > from ? 18 : -18) + 'deg)' }, { transform: 'rotate(0)' }], { duration: 420 });
    setTimeout(function () { busy = false; draw(); if (done(tubes)) win(); }, 430);
  }
  function undo() { if (busy || !hist.length) return; tubes = hist.pop(); sel = -1; SB.sfx.tap(); draw(); }
  undoBtn.onclick = undo;
  function armHint() {
    clearTimeout(hintT); if (done(tubes)) return;
    hintT = setTimeout(function () {
      var p = solve(tubes), n = host.children; if (!p || !p.length) { if (hist.length) undoBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 2 }); return; }
      [p[0][0], p[0][1]].forEach(function (k) { var e = n[k]; if (e && e.animate) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 800, iterations: 3 }); });
    }, miss > 1 ? 3500 : 7000);
  }
  function win() {
    var tubesDone = [].slice.call(host.children); SB.sfx.chime(); tubesDone.forEach(function (b, i) { var r = SB.at(b); setTimeout(function () { SB.stars(r[0], r[1], 6); }, i * 90); });
    SB.track('right', 3); round++; document.getElementById('m').style.width = (round / ROUNDS * 100) + '%';
    setTimeout(function () {
      if (round >= ROUNDS) { round = 0; tier = SB.lvNext(tier, TIERS.length - 1, miss, ROUNDS * 2); miss = 0; SB.lvSet('sort', tier);
        SB.win({ msg: SB.t('sortDone'), emoji: '🏆', again: function () { document.getElementById('m').style.width = '0'; start(); }, next: function () { document.getElementById('m').style.width = '0'; start(); }, video: (SB.cfg.pics[0] || {}).video }); }
      else SB.win({ msg: SB.t('sortDone'), emoji: '⭐', again: start, next: start, video: (SB.cfg.pics[0] || {}).video });
    }, 1100);
  }
  function start() { tubes = make(TIERS[tier]); hist = []; sel = -1; busy = false; draw(); SB.say(SB.t('sortHint')); }
  /* the hand shows a move that really solves the board: first the tube to pick up, then the one to pour into */
  SB.hintTarget = function () { if (busy || done(tubes)) return null; var p = solve(tubes), m = p && p[0]; if (!m) return { el: undoBtn, kind: 'tap' };
    return { el: el(sel < 0 || sel === m[0] ? (sel < 0 ? m[0] : m[1]) : sel), kind: 'tap' }; };
  addEventListener('resize', function () { if (tubes.length) draw(); });
  start();
})();
