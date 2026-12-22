/* Unicorn Cake Shop: 3 steps (pick a cake, pick a sand-coloured frosting, tap to add toppings) then a bell. Tier 0 = free decorating,
   tier 1 = "make this cake" (shape, frosting, two toppings), tier 2 = same plus counting (1-3 of each topping). No losing: a wrong cake
   just pulses what is missing. Cakes are drawn in SVG from our own shapes; the frosting wears the real sand texture; finished cakes line
   up in a showcase shelf (saved on this device only, with a clear button). */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock'), NS = 'http:' + '//www.w3.org/2000/svg';
  var SHAPES = ['round', 'heart', 'tall'], FROSTS = ['pink', 'white', 'purple', 'yellow'], TOPS = ['strawberry', 'star', 'horn', 'flower'];
  var RECTS = { round: [[62, 84, 238, 118]], heart: [[88, 86, 212, 140]], tall: [[96, 88, 204, 108], [70, 150, 230, 170]] };
  var tier = SB.lvGet('cake', 0), round = 0, ROUNDS = 3, miss = 0, step = 1, sel = TOPS[0], cake, order, uid = 0, fails = 0;
  dock.classList.add('cake'); var wrap = document.createElement('div'); wrap.className = 'cakewrap'; stage.appendChild(wrap);
  var card = document.createElement('div'); card.className = 'ordercard'; wrap.appendChild(card); wrap.style.position = 'relative';
  /* mode button: free / order / exact count. Always available, so a child is never stuck in the order mode. */
  var modeBtn = document.createElement('button'); modeBtn.type = 'button'; modeBtn.className = 'kb'; modeBtn.style.cssText = 'position:absolute;top:0;right:4px;z-index:3;min-width:64px;width:64px;height:64px;padding:0;box-sizing:border-box;font-size:1.3rem';
  modeBtn.onclick = function () { tier = (tier + 1) % 3; SB.lvSet('cake', tier); round = 0; miss = 0; SB.sfx.tap(); newCake(); }; wrap.appendChild(modeBtn);
  var board = document.createElement('div'); board.className = 'cakeboard'; wrap.appendChild(board);
  var shelf = document.createElement('div'); shelf.className = 'cakeshelf'; wrap.appendChild(shelf);

  /* ---- drawing ---- */
  function topper(t, x, y, s) {
    var g = '';
    if (t === 'strawberry') g = '<path d="M0 -13 C12 -13 15 -1 8 10 C4 16 -4 16 -8 10 C-15 -1 -12 -13 0 -13Z" fill="#E5233F" stroke="#9c1229" stroke-width="2"/><path d="M-7 -13 L0 -19 L7 -13 L2 -10 L0 -14 L-2 -10Z" fill="#3aa655"/><circle cx="-4" cy="-2" r="1.4" fill="#ffe08a"/><circle cx="4" cy="1" r="1.4" fill="#ffe08a"/><circle cx="0" cy="7" r="1.4" fill="#ffe08a"/>';
    else if (t === 'star') g = '<polygon points="0,-15 4.5,-5 15,-4.5 7,3 9,14 0,8.5 -9,14 -7,3 -15,-4.5 -4.5,-5" fill="#FFC400" stroke="#c78f00" stroke-width="2" stroke-linejoin="round"/>';
    else if (t === 'horn') g = '<path d="M-7 14 L0 -22 L7 14Z" fill="#fff" stroke="#b9a3ea" stroke-width="2" stroke-linejoin="round"/><path d="M-5 8 L5 4 M-4 0 L4 -3 M-2.5 -8 L2.5 -10" stroke="#ff7ab8" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-23" r="3" fill="#FFC400"/>';
    else g = '<g fill="#fff" stroke="#e08ac0" stroke-width="1.5"><circle cx="0" cy="-9" r="6"/><circle cx="9" cy="-3" r="6"/><circle cx="5" cy="8" r="6"/><circle cx="-5" cy="8" r="6"/><circle cx="-9" cy="-3" r="6"/></g><circle r="5" fill="#FFC400"/>';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')">' + g + '</g>';
  }
  function pat(f, id) {
    var u = SB.cfg.swatch && SB.cfg.swatch[f];
    return u ? '<pattern id="' + id + '" patternUnits="userSpaceOnUse" width="70" height="70"><image href="' + SB.cfg.assets + u + '" width="70" height="70"/></pattern>' : '';
  }
  function frosted(d, f, id, extra) { var hex = SB.color(f).hex; return '<path d="' + d + '" fill="' + hex + '" stroke="#0003" stroke-width="3" stroke-linejoin="round" ' + (extra || '') + '/><path d="' + d + '" fill="url(#' + id + ')" opacity=".6" ' + (extra || '') + '/>'; }
  function rr(x, y, w, h, r) { return 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h - r) + 'Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + 'H' + (x + r) + 'Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z'; }
  function body(shape, f, id) {
    var sp = '#F2CF91', st = ' stroke="#0003" stroke-width="3" stroke-linejoin="round"', o = '';
    if (shape === 'round') o = '<path d="' + rr(50, 104, 200, 96, 16) + '" fill="' + sp + '"' + st + '/>' + frosted(rr(44, 80, 212, 44, 20), f, id);
    else if (shape === 'heart') o = '<path d="M150 206 C40 146 46 62 108 66 C132 69 150 92 150 92 C150 92 168 69 192 66 C254 62 260 146 150 206Z" fill="' + sp + '"' + st + '/>' + frosted('M150 190 C54 140 58 74 108 78 C131 81 150 102 150 102 C150 102 169 81 192 78 C242 74 246 140 150 190Z', f, id);
    else o = '<path d="' + rr(60, 146, 180, 58, 14) + '" fill="' + sp + '"' + st + '/>' + frosted(rr(54, 138, 192, 34, 16), f, id) + '<path d="' + rr(88, 100, 124, 44, 12) + '" fill="' + sp + '"' + st + '/>' + frosted(rr(82, 84, 136, 30, 14), f, id);
    return o;
  }
  function layout(spec) {   /* automatic positions for order previews and miniatures */
    var rects = RECTS[spec.shape], items = []; spec.tops.forEach(function (t) { items.push(t.t ? t : { t: t }); });
    return items.map(function (it, i) { var r = rects[i % rects.length], n = Math.ceil(items.length / rects.length), k = Math.floor(i / rects.length);
      return { t: it.t, x: r[0] + (r[2] - r[0]) * ((k + 0.5) / n), y: (r[1] + r[3]) / 2 }; });
  }
  function svg(spec, o) {
    o = o || {}; var id = 'p' + (++uid), tops = o.auto ? layout(spec) : spec.tops;
    return '<svg xmlns="' + NS + '" viewBox="0 0 300 240" ' + (o.cls ? 'class="' + o.cls + '"' : '') + (o.label ? ' role="img" aria-label="' + o.label + '"' : ' aria-hidden="true"') + '><defs>' + pat(spec.frost, id) + '</defs>' +
      (o.plate === false ? '' : '<ellipse cx="150" cy="212" rx="128" ry="16" fill="#fff" stroke="#0002" stroke-width="3"/><ellipse cx="150" cy="208" rx="112" ry="10" fill="#f3ecff"/>') +
      body(spec.shape, spec.frost, id) + tops.map(function (t) { return topper(t.t, t.x, t.y, 1.05); }).join('') + '</svg>';
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* ---- order ---- */
  function newOrder() {
    if (tier === 0) return null;
    var kinds = SB.shuffle(TOPS).slice(0, 2), tops = [];
    kinds.forEach(function (k) { var n = tier === 2 ? 1 + Math.floor(Math.random() * 3) : 1; for (var i = 0; i < n; i++) tops.push(k); });
    return { shape: SB.rand(SHAPES), frost: SB.rand(FROSTS), tops: tops };
  }
  function counts(tops) { var c = {}; tops.forEach(function (t) { c[t.t || t] = (c[t.t || t] || 0) + 1; }); return c; }
  function matches() {
    if (!order) return cake.tops.length > 0;
    if (cake.shape !== order.shape || cake.frost !== order.frost) return false;
    var need = counts(order.tops), have = counts(cake.tops);
    return TOPS.every(function (k) { return tier === 2 ? (need[k] || 0) === (have[k] || 0) : (need[k] ? have[k] >= 1 : true); });
  }
  function drawCard() {
    if (!order) { card.style.display = 'none'; return; } card.style.display = '';
    card.innerHTML = '<img src="' + SB.cfg.assets + 'mascot-wave.webp" alt="" width="54" height="54" style="width:54px;height:54px;object-fit:contain"><div class="ordercake">' + svg(order, { auto: true, plate: false, label: SB.t('cakeOrder') }) + '</div>';
  }

  /* ---- steps ---- */
  function newCake() { cake = { shape: '', frost: 'pink', tops: [] }; step = 1; fails = 0; order = newOrder(); modeBtn.textContent = ['🍰', '📋', '🔢'][tier]; modeBtn.setAttribute('aria-label', SB.t('cakeMode')); drawCard(); render(); SB.say(SB.t(order ? 'cakeOrder' : 'cakeHint1')); }
  function btn(html, label, fn, cls) { var b = document.createElement('button'); b.type = 'button'; b.className = cls || 'kb'; b.innerHTML = html; b.setAttribute('aria-label', label); b.onclick = fn; return b; }
  function render() {
    dock.innerHTML = ''; var undo = btn(SB.UNDO, SB.t('undo'), back); undo.id = 'undo';
    board.innerHTML = cake.shape ? svg(cake, { label: 'Cake' }) : '<svg viewBox="0 0 300 240" class="cakehint" aria-hidden="true"><ellipse cx="150" cy="150" rx="128" ry="16" fill="#fff" stroke="#0002" stroke-width="3"/><ellipse cx="150" cy="146" rx="112" ry="10" fill="#f3ecff"/></svg>';
    var svgEl = board.querySelector('svg'); if (svgEl) svgEl.onclick = place;
    if (step === 1) SHAPES.forEach(function (s) { dock.appendChild(btn(svg({ shape: s, frost: 'pink', tops: [] }, { plate: false, cls: 'mini' }), SB.t('cake_' + s), function () { cake.shape = s; step = 2; SB.sfx.pop(); render(); SB.say(SB.t('cakeHint2')); }, 'kb shape')); });
    else if (step === 2) FROSTS.forEach(function (f) { var b = SB.swatch(f, function () { cake.frost = f; step = 3; SB.sfx.pop(); SB.sfx.pour && SB.sfx.pour(); render(); SB.say(SB.t('cakeHint3')); }, 64); dock.appendChild(b); });
    else { TOPS.forEach(function (t) { var b = btn('<svg viewBox="-24 -26 48 48" width="40" height="40" aria-hidden="true">' + topper(t, 0, 0, 1) + '</svg>', SB.t('top_' + t), function () { sel = t; SB.sfx.tap(); render(); }, 'kb' + (t === sel ? ' on' : '')); dock.appendChild(b); });
      dock.appendChild(btn('✔', SB.t('cakeDoneBtn'), finish, 'kb ok')); }
    dock.appendChild(undo); undo.style.opacity = step > 1 || cake.tops.length ? 1 : 0.4;
  }
  function back() { if (cake.tops.length) cake.tops.pop(); else if (step > 1) { step--; if (step === 1) cake.shape = ''; } SB.sfx.tap(); render(); }
  function place(e) {
    if (step !== 3) return; var s = e.currentTarget, r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300, y = (e.clientY - r.top) / r.height * 240, best = null, bd = 1e9;
    RECTS[cake.shape].forEach(function (q) { var cx = Math.max(q[0], Math.min(q[2], x)), cy = Math.max(q[1], Math.min(q[3], y)), d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = [cx, cy]; } });
    if (bd > 70 || cake.tops.length >= 8) { SB.sfx.tap(); return; }
    cake.tops.push({ t: sel, x: best[0], y: best[1] }); SB.reveal(); SB.sfx.pop(); SB.stars(e.clientX, e.clientY, 5); render();
  }
  function finish() {
    if (step !== 3) return; try { document.activeElement.blur(); } catch (e) { }
    if (!matches() && order && fails >= 2) { fails = 0; cake.shape = order.shape; cake.frost = order.frost; cake.tops = []; var q = RECTS[cake.shape][0], n = order.tops.length; order.tops.forEach(function (t, i) { cake.tops.push({ t: t, x: q[0] + (q[2] - q[0]) * (i + 1) / (n + 1), y: (q[1] + q[3]) / 2 }); }); render(); SB.stars(innerWidth / 2, innerHeight / 2, 8); }
    if (!matches()) { miss++; fails++; SB.sfx.oops && SB.sfx.oops(); SB.say(SB.t(order ? 'cakeAlmost' : 'cakeEmpty')); board.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' }], { duration: 400 });
      if (order) card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 2 }); return; }
    SB.sfx.chime(); var r = SB.at(board); SB.stars(r[0], r[1], 14); SB.track('right', 3); keep(cake); round++;
    setTimeout(function () {
      var o = { msg: SB.t('cakeDone'), emoji: '🎂', again: newCake, next: newCake, video: (SB.cfg.pics[0] || {}).video };
      if (round >= ROUNDS) { round = 0; tier = SB.lvNext(tier, 2, miss, ROUNDS * 2); miss = 0; SB.lvSet('cake', tier); }
      SB.win(o);
    }, 900);
  }
  /* Cake shelf, saved on this device only (dieu-phoi approved the key sbg-cakes 20/12): only a short selection code per cake
     (shape, frosting and topping positions as small numbers), never sent anywhere, at most 20 cakes and 4 KB, a trash button clears it. */
  var KEY = 'sbg-cakes', MAXN = 20, MAXB = 4096, kept = load();
  function load() {
    var out = [];
    try {
      if (!SB.cfg.book || SB.cfg.embed || SB.cfg.portal) return out;
      var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(a)) return out;
      a.slice(-MAXN).forEach(function (r) {   /* [shape, frost, [[top, x/2, y/2], ...]]: validate everything, the value comes from storage */
        if (!Array.isArray(r) || SHAPES[r[0]] === undefined || FROSTS[r[1]] === undefined || !Array.isArray(r[2])) return;
        var tops = []; r[2].slice(0, 8).forEach(function (q) { if (Array.isArray(q) && TOPS[q[0]] !== undefined && isFinite(q[1]) && isFinite(q[2])) tops.push({ t: TOPS[q[0]], x: Math.max(0, Math.min(150, +q[1])) * 2, y: Math.max(0, Math.min(120, +q[2])) * 2 }); });
        out.push({ shape: SHAPES[r[0]], frost: FROSTS[r[1]], tops: tops });
      });
    } catch (e) { out = []; }
    return out;
  }
  function save() {
    if (!SB.cfg.book || SB.cfg.embed || SB.cfg.portal) return;
    try {
      var enc = kept.map(function (c) { return [SHAPES.indexOf(c.shape), FROSTS.indexOf(c.frost), c.tops.map(function (t) { return [TOPS.indexOf(t.t), Math.round(t.x / 2), Math.round(t.y / 2)]; })]; }), s = JSON.stringify(enc);
      while (s.length > MAXB && enc.length > 1) { enc.shift(); kept.shift(); s = JSON.stringify(enc); }
      localStorage.setItem(KEY, s);
    } catch (e) { }
  }
  function keep(c) {
    kept.push({ shape: c.shape, frost: c.frost, tops: c.tops.slice(0, 8).map(function (t) { return { t: t.t, x: Math.round(t.x), y: Math.round(t.y) }; }) }); kept = kept.slice(-MAXN);
    save(); showShelf(kept);
  }
  function clearShelf() { kept = []; try { localStorage.removeItem(KEY); } catch (e) { } showShelf(kept); SB.sfx.tap(); }
  function showShelf(arr) {
    shelf.innerHTML = arr.slice(-6).map(function (c) { return svg(c, { cls: 'mini2', plate: false }); }).join('');
    if (arr.length) { var b = document.createElement('button'); b.type = 'button'; b.className = 'kb trash'; b.textContent = '🗑'; b.setAttribute('aria-label', SB.t('cakeClear')); b.onclick = clearShelf; shelf.appendChild(b); }
  }
  /* the hand: step 1 and 2 the wanted (or first) button, step 3 the cake until it has what it needs, then the green check */
  SB.hintTarget = function () {
    if (step === 1) return { el: dock.children[order ? SHAPES.indexOf(order.shape) : 0], kind: 'tap' };
    if (step === 2) return { el: dock.children[order ? FROSTS.indexOf(order.frost) : 0], kind: 'tap' };
    if (order ? matches() : cake.tops.length >= 2) return { el: dock.querySelector('.kb.ok'), kind: 'tap' };
    if (order) { var need = counts(order.tops), have = counts(cake.tops), k = TOPS.filter(function (t) { return (have[t] || 0) < (need[t] || 0); })[0]; if (k && k !== sel) return { el: dock.children[TOPS.indexOf(k)], kind: 'tap' }; }
    return { el: board.querySelector('svg'), kind: 'tap' }; };
  showShelf(kept);
  newCake();
})();
