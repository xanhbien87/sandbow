/* Birthday Party Planner: three little steps in one room (blow up balloons, wrap presents, frost the cake and add candles), then the party starts.
   Tier 0 = free party. Tier 1 = a guest (bunny, bear or cat) has a favourite colour: use it for balloons, a present and the cake.
   Tier 2 = the guest is 1-3 years old: that many balloons of the favourite colour, that many presents and that many candles. Nothing is
   timed and nothing is lost: a wrong party only makes the guest card pulse. All art is drawn here in SVG; colours wear the real sand texture.
   Nothing is saved except the usual level number (sbg-level). */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock'), NS = 'http:' + '//www.w3.org/2000/svg';
  var PAL = ['pink', 'yellow', 'lightblue'], ANIMALS = ['bunny', 'bear', 'cat'], MAXB = 6, MAXG = 5, MAXC = 5;
  var tier = SB.lvGet('party', 0), round = 0, ROUNDS = 3, miss = 0, step = 1, sel = PAL[0], party, guest, uid = 0, joy = false, fails = 0, busy = false;
  dock.classList.add('cake'); var wrap = document.createElement('div'); wrap.className = 'cakewrap'; stage.appendChild(wrap);
  var card = document.createElement('div'); card.className = 'ordercard'; wrap.appendChild(card);
  var board = document.createElement('div'); board.className = 'cakeboard'; wrap.appendChild(board);
  wrap.style.position = 'relative';
  /* mode button: free party / guest colour / guest age. Always available, so the free mode never disappears. */
  var modeBtn = document.createElement('button'); modeBtn.type = 'button'; modeBtn.className = 'kb'; modeBtn.style.cssText = 'position:absolute;top:4px;right:4px;z-index:3;min-width:64px;width:64px;height:64px;padding:0;box-sizing:border-box;font-size:1.5rem';
  modeBtn.onclick = function () { tier = (tier + 1) % 3; SB.lvSet('party', tier); SB.sfx.tap(); newParty(); }; wrap.appendChild(modeBtn);

  function hex(c) { return SB.color(c).hex; }
  function pat(id, c) {
    var u = SB.cfg.swatch && SB.cfg.swatch[c];
    return u ? '<pattern id="' + id + c + '" patternUnits="userSpaceOnUse" width="60" height="60"><image href="' + SB.cfg.assets + u + '" width="60" height="60"/></pattern>' : '';
  }
  function fill(id, c, shape, extra) { return shape.replace('/>', ' fill="' + hex(c) + '" stroke="#0003" stroke-width="2.5" ' + (extra || '') + '/>') + shape.replace('/>', ' fill="url(#' + id + c + ')" opacity=".55" ' + (extra || '') + '/>'); }
  function animal(kind, x, y, s, happy) {
    var f = kind === 'bear' ? '#D9A066' : kind === 'cat' ? '#F4B183' : '#FFFFFF', ears = '';
    if (kind === 'bunny') ears = '<ellipse cx="-11" cy="-30" rx="6" ry="17" fill="' + f + '" stroke="#0003" stroke-width="2.5"/><ellipse cx="11" cy="-30" rx="6" ry="17" fill="' + f + '" stroke="#0003" stroke-width="2.5"/><ellipse cx="-11" cy="-29" rx="3" ry="11" fill="#FFB6D0"/><ellipse cx="11" cy="-29" rx="3" ry="11" fill="#FFB6D0"/>';
    else if (kind === 'bear') ears = '<circle cx="-17" cy="-17" r="8" fill="' + f + '" stroke="#0003" stroke-width="2.5"/><circle cx="17" cy="-17" r="8" fill="' + f + '" stroke="#0003" stroke-width="2.5"/>';
    else ears = '<path d="M-20 -8 L-17 -28 L-4 -17Z M20 -8 L17 -28 L4 -17Z" fill="' + f + '" stroke="#0003" stroke-width="2.5" stroke-linejoin="round"/>';
    var mouth = happy ? '<path d="M-7 8 Q0 17 7 8" fill="#fff" stroke="#6b2d2d" stroke-width="2.5" stroke-linecap="round"/>' : '<path d="M-5 10 Q0 13 5 10" fill="none" stroke="#6b2d2d" stroke-width="2.5" stroke-linecap="round"/>';
    var hat = '<path d="M-9 -16 L0 -40 L9 -16Z" fill="#FF7AB8" stroke="#0003" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="-41" r="3.5" fill="#FFC400"/>';
    return '<g class="guest" transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cx="0" cy="28" rx="19" ry="14" fill="' + f + '" stroke="#0003" stroke-width="2.5"/>' + ears + '<circle r="22" fill="' + f + '" stroke="#0003" stroke-width="2.5"/>' + (kind === 'cat' ? '<path d="M-14 6 L-26 3 M-14 10 L-26 12 M14 6 L26 3 M14 10 L26 12" stroke="#0004" stroke-width="1.5" stroke-linecap="round"/>' : '') + hat +
      '<circle cx="-8" cy="-2" r="3" fill="#3b2a2a"/><circle cx="8" cy="-2" r="3" fill="#3b2a2a"/><ellipse cx="0" cy="4" rx="3.5" ry="2.5" fill="#d9577f"/>' + mouth + '</g>';
  }
  function balloon(c, i, id) { var x = 40 + i * 38, y = 66 + (i % 2) * 12;
    return '<g class="b' + (i === party.balloons.length - 1 ? ' fresh' : '') + '"><path d="M' + x + ' ' + (y + 24) + ' Q' + (x + 6) + ' ' + (y + 60) + ' ' + (x + 2) + ' ' + (y + 70) + '" stroke="#0005" stroke-width="1.6" fill="none"/>' + fill(id, c, '<ellipse cx="' + x + '" cy="' + y + '" rx="17" ry="21"/>') + '<path d="M' + (x - 3) + ' ' + (y + 21) + ' l3 6 l3 -6z" fill="' + hex(c) + '" stroke="#0003" stroke-width="1.5"/><ellipse cx="' + (x - 6) + '" cy="' + (y - 8) + '" rx="3.5" ry="6" fill="#fff" opacity=".55"/></g>'; }
  function gift(c, i, id) { var x = 22 + i * 46, y = 176;
    return '<g class="g' + (i === party.gifts.length - 1 ? ' fresh' : '') + '">' + fill(id, c, '<rect x="' + x + '" y="' + y + '" width="36" height="30" rx="4"/>') + '<rect x="' + (x + 15) + '" y="' + y + '" width="6" height="30" fill="#fff" opacity=".85"/><rect x="' + x + '" y="' + (y + 11) + '" width="36" height="6" fill="#fff" opacity=".85"/><path d="M' + (x + 18) + ' ' + y + ' q-14 -16 -14 -4 q0 6 14 4 q14 2 14 -4 q0 -12 -14 4z" fill="#fff" stroke="#0003" stroke-width="1.5"/></g>'; }
  function cakeSvg(id) { var fr = party.frost || 'white', o = '<rect x="112" y="148" width="76" height="26" rx="6" fill="#F2CF91" stroke="#0003" stroke-width="2.5"/>' + fill(id, fr, '<path d="M108 148 Q108 128 128 128 H172 Q192 128 192 148 Z"/>');
    for (var i = 0; i < party.candles; i++) { var cx = 124 + i * 13; o += '<g class="c' + (i === party.candles - 1 ? ' fresh' : '') + '"><rect x="' + (cx - 2.5) + '" y="110" width="5" height="19" rx="2" fill="#fff" stroke="#0003" stroke-width="1.5"/><path d="M' + cx + ' 98 q6 8 0 13 q-6 -5 0 -13z" fill="#FFB400" stroke="#d96b00" stroke-width="1"/></g>'; }
    return o; }
  function room(o) {
    o = o || {}; var id = 'q' + (++uid) + '_', defs = PAL.map(function (c) { return pat(id, c); }).join('') + pat(id, 'white'), s = party, i, out = '';
    out += '<rect width="300" height="240" fill="#FFF3FB"/><rect y="168" width="300" height="72" fill="#F4E4FA"/><rect x="96" y="172" width="108" height="10" rx="4" fill="#fff" stroke="#0003" stroke-width="2.5"/><rect x="104" y="182" width="6" height="26" fill="#C9A5E8"/><rect x="190" y="182" width="6" height="26" fill="#C9A5E8"/>';
    out += '<path d="M0 6 Q75 30 150 8 Q225 30 300 6" stroke="#E85D9C" stroke-width="2.5" fill="none"/>';
    for (i = 0; i < 9; i++) out += '<path d="M' + (i * 33 + 4) + ' ' + (10 + (i % 2 ? 8 : 4)) + ' l9 18 l9 -18z" fill="' + hex(PAL[i % 3]) + '" stroke="#0003" stroke-width="1.5"/>';
    for (i = 0; i < s.balloons.length; i++) out += balloon(s.balloons[i], i, id);
    for (i = 0; i < s.gifts.length; i++) out += gift(s.gifts[i], i, id);
    out += cakeSvg(id) + animal(guest.kind, 262, 168, 0.95, joy);
    return '<svg xmlns="' + NS + '" viewBox="0 0 300 240" ' + (o.label ? 'role="img" aria-label="' + o.label + '"' : 'aria-hidden="true"') + '><defs>' + defs + '</defs>' + out + '</svg>';
  }
  function count(a, c) { return a.filter(function (x) { return x === c; }).length; }

  /* ---- guest and order ---- */
  function newParty() {
    party = { balloons: [], gifts: [], frost: '', candles: 0 }; step = 1; joy = false; sel = PAL[0]; fails = 0; busy = false;
    modeBtn.textContent = ['🎈', '🎯', '🔢'][tier]; modeBtn.setAttribute('aria-label', SB.t('partyMode'));
    guest = { kind: SB.rand(ANIMALS), color: SB.rand(PAL), age: 1 + Math.floor(Math.random() * 3) };
    drawCard(); render(); SB.say(SB.t(tier === 2 ? 'partyOrder2' : tier ? 'partyOrder' : 'partyHint1'));
  }
  function matches() {
    var p = party, fc = guest.color, n = guest.age;
    if (!p.balloons.length || !p.gifts.length || !p.frost || !p.candles) return false;
    if (tier === 0) return true;
    if (p.frost !== fc || count(p.gifts, fc) < 1) return false;
    return tier === 1 ? count(p.balloons, fc) >= 1 : count(p.balloons, fc) === n && p.gifts.length === n && p.candles === n;
  }
  function why() {   /* which hint to give: colour or count */
    var p = party, fc = guest.color;
    if (!p.balloons.length || !p.gifts.length || !p.frost || !p.candles) return 'partyEmpty';
    if (p.frost !== fc || count(p.gifts, fc) < 1 || count(p.balloons, fc) < 1) return 'partyAlmost';
    return tier === 2 ? 'partyCount' : 'partyAlmost';
  }
  function assist() {   /* after 3 tries the game finishes the party itself: gently, never a failure */
    var p = party, fc = guest.color, n = guest.age;
    if (tier === 0) { if (!p.balloons.length) p.balloons.push(fc); if (!p.gifts.length) p.gifts.push(fc); if (!p.frost) p.frost = fc; if (!p.candles) p.candles = 1; return; }
    p.frost = fc; if (count(p.gifts, fc) < 1) p.gifts.push(fc); if (count(p.balloons, fc) < 1) p.balloons.push(fc); if (!p.candles) p.candles = 1;
    if (tier === 2) { p.balloons = []; while (p.balloons.length < n) p.balloons.push(fc); p.gifts = []; while (p.gifts.length < n) p.gifts.push(fc); p.candles = n; }
  }
  function drawCard() {
    if (!tier) { card.style.display = 'none'; return; } card.style.display = '';
    var dots = ''; if (tier === 2) for (var i = 0; i < guest.age; i++) dots += '<svg viewBox="-8 -8 16 16" width="20" height="20" aria-hidden="true"><circle r="6" fill="#FFC400" stroke="#c78f00" stroke-width="2"/></svg>';
    card.innerHTML = '<svg viewBox="-34 -48 68 90" width="54" height="64" aria-hidden="true">' + animal(guest.kind, 0, 0, 1, false) + '</svg><span class="gcolor" style="display:inline-block;width:34px;height:34px;border-radius:50%;background:' + hex(guest.color) + ';border:3px solid #0003"></span>' + dots;
    card.setAttribute('role', 'img'); card.setAttribute('aria-label', SB.t('partyOrder'));
  }

  /* ---- steps ---- */
  function btn(html, label, fn, cls) { var b = document.createElement('button'); b.type = 'button'; b.className = cls || 'kb'; b.innerHTML = html; b.setAttribute('aria-label', label); b.onclick = fn; return b; }
  function pop() { var f = board.querySelector('.fresh'); if (f && f.animate) { f.style.transformBox = 'fill-box'; f.style.transformOrigin = '50% 100%'; f.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); } }
  function render(fresh) {
    dock.innerHTML = ''; var undo = btn(SB.UNDO, SB.t('undo'), back); undo.id = 'undo';
    board.innerHTML = room({ label: SB.t('party_room') }); var el = board.querySelector('svg'); el.onpointerdown = place; if (fresh) pop();
    PAL.forEach(function (c) {
      var b = SB.swatch(c, function () { sel = c; SB.sfx.tap(); if (step === 3) { party.frost = c; SB.sfx.pour && SB.sfx.pour(); } render(step === 3); }, 64);
      if (c === (step === 3 ? party.frost || sel : sel)) b.classList.add('on'); dock.appendChild(b);
    });
    if (step < 3) dock.appendChild(btn('▶', SB.t('next'), function () { step++; SB.sfx.sparkle && SB.sfx.sparkle(); render(); SB.say(SB.t(step === 2 ? 'partyHint2' : 'partyHint3')); }, 'kb ok'));
    else dock.appendChild(btn('✔', SB.t('partyDoneBtn'), finish, 'kb ok'));
    dock.appendChild(undo); undo.style.opacity = (step > 1 || party.balloons.length || party.gifts.length || party.candles || party.frost) ? 1 : 0.4;
  }
  function back() {
    var p = party; if (step === 3 && (p.candles || p.frost)) { if (p.candles) p.candles--; else p.frost = ''; } else if (step === 2 && p.gifts.length) p.gifts.pop(); else if (step === 1 && p.balloons.length) p.balloons.pop(); else if (step > 1) step--;
    SB.sfx.tap(); render();
  }
  function place(e) {
    var p = party, x = e.clientX, y = e.clientY;
    if (step === 1) { if (p.balloons.length >= MAXB) { SB.sfx.tap(); SB.wiggle(SB.hintTarget()); return; } p.balloons.push(sel); SB.sfx.pop(); SB.sfx.whoosh && SB.sfx.whoosh(); }
    else if (step === 2) { if (p.gifts.length >= MAXG) { SB.sfx.tap(); SB.wiggle(SB.hintTarget()); return; } p.gifts.push(sel); SB.sfx.pop(); SB.sfx.sparkle && SB.sfx.sparkle(); }
    else { if (!p.frost) { p.frost = sel; SB.sfx.pour && SB.sfx.pour(); } if (p.candles >= MAXC) { SB.sfx.tap(); SB.wiggle(SB.hintTarget()); return; } p.candles++; SB.sfx.tap(); SB.sfx.note && SB.sfx.note(p.candles); }
    SB.reveal(); SB.stars(x, y, 5); render(true);
  }
  function finish() {
    if (busy) return; try { document.activeElement.blur(); } catch (e) { }
    if (!matches()) { miss++; fails++;
      if (fails >= 3) assist();
      else { SB.sfx.oops && SB.sfx.oops(); var w = why(); if (w === 'partyEmpty') { var ns = !party.balloons.length ? 1 : !party.gifts.length ? 2 : 3; if (ns !== step) { step = ns; render(); } } SB.say(SB.t(w));
        board.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0)' }], { duration: 400 });
        if (tier) card.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 2 }); return; } }
    busy = true;
    joy = true; render(); var g = board.querySelector('.guest'); if (g && g.animate) { g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 100%'; g.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 520, iterations: 3 }); }
    SB.sfx.chime(); var r = SB.at(board); SB.stars(r[0], r[1], 16, ['🎈', '🎉', '✨', '⭐']); SB.track('right', 3); round++;
    setTimeout(function () {
      var o = { msg: SB.t('partyDone'), emoji: '🎈', again: newParty, next: newParty };
      if (round >= ROUNDS) { round = 0; tier = SB.lvNext(tier, 2, miss, ROUNDS * 2); miss = 0; SB.lvSet('party', tier); }
      SB.win(o);
    }, 1400);
  }
  SB.hintTarget = function () {
    var ok = dock.querySelector('.kb.ok'), p = party;
    if ((step === 1 && p.balloons.length >= 2) || (step === 2 && p.gifts.length >= 1) || (step === 3 && p.frost && p.candles >= 1)) return { el: ok, kind: 'tap' };
    return { el: board.querySelector('svg'), kind: 'tap' };
  };
  newParty();
})();
