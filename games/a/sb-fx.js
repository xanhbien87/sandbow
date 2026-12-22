/* Sandbow visuals loaded after the page is interactive (r25). Needs window.SB from sb-game.js; every step is optional, the page works without this file. */
(function () {
  'use strict';
  var C = window.SBG || {}, SB = window.SB, REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches; if (!SB) return;
  var au = SB._au, ctx = au.ctx, tone = au.tone, M = au.master, streak = 0, lastGood = 0, PENTA = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
  var nbuf = null;
  function noiseBuf() { var a = ctx(); if (!nbuf && a) { nbuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nbuf; }
  function grain(t, f, q, vol, dur) {   /* one tiny band-passed grain of noise: a sand grain / click */
    var a = ctx(), nb = noiseBuf(); if (!a || !nb) return; var s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = nb; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(M()); s.start(t, Math.random() * 1.5, dur + 0.02); }
  function bell(f, t, dur, vol) { [[1, 1, 1], [2.76, 0.3, 0.5], [5.4, 0.1, 0.3]].forEach(function (p) { tone(f * p[0], t, dur * p[2], 'sine', vol * p[1]); }); grain(t, Math.min(9000, f * 3), 1.2, vol * 0.5, 0.012); }
  function sweep(t, dur, f0, f1, vol) { var a = ctx(), nb = noiseBuf(); if (!a || !nb) return; var s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = nb; fl.type = 'bandpass'; fl.Q.value = 0.9; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(M()); s.start(t, Math.random(), dur + 0.05); }
  var NEW = {
    pop: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime; tone(850 + Math.random() * 350, t, 0.1, 'sine', 0.26, null, 240); grain(t, 2200, 0.9, 0.2, 0.05); },
    tap: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime; tone(1180, t, 0.05, 'sine', 0.06); grain(t, 3600, 2, 0.03, 0.02); },
    chime: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime, now = Date.now();
      streak = now - lastGood < 5000 ? Math.min(streak + 1, 7) : 0; lastGood = now; var up = Math.pow(1.122, streak);   // each quick success sings one step higher
      [1046.5, 1318.5, 1568].forEach(function (f, i) { bell(f * up, t + i * 0.07, 0.6, 0.11); }); bell(2093 * up, t + 0.22, 0.4, 0.035);
      if (streak >= 3 && streak % 2 === 1) { var b = document.getElementById('bubble'); if (b) { var r = b.getBoundingClientRect(); SB.stars(r.left + r.width / 2, r.bottom, 6, ['💖', '⭐', '✨']); } } },
    whoosh: function () { if (!SB.sound || !ctx()) return; sweep(ctx().currentTime, 0.4, 500, 3800, 0.13); },
    win: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime; SB.music.duck(3200);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { bell(f, t + i * 0.11, 0.9, 0.13); });
      [[1046.5, 1318.5, 1568], [1174.66, 1480, 1760]].forEach(function (ch, k) { ch.forEach(function (f) { bell(f, t + 0.65 + k * 0.28, 1.1, 0.055); }); });
      bell(130.8, t + 0.65, 1.4, 0.1); for (var i = 0; i < 10; i++) grain(t + 0.7 + i * 0.07, 5000 + Math.random() * 3500, 3, 0.05, 0.05); },
    oops: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime; bell(392, t, 0.35, 0.07); bell(330, t + 0.13, 0.4, 0.06); },
    pour: function (ms) { if (!SB.sound || !ctx()) return; var t = ctx().currentTime, d = Math.min(1.5, (ms || 600) / 1000), n = Math.min(90, Math.round(d * 90));
      for (var i = 0; i < n; i++) grain(t + Math.random() * d, 2200 + Math.random() * 4200, 1.5 + Math.random() * 2.5, 0.03 + Math.random() * 0.04, 0.014 + Math.random() * 0.02); },
    squish: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime; sweep(t, 0.26, 900, 160, 0.28); tone(210, t, 0.16, 'sine', 0.1, null, 105); },
    note: function (i) { if (!SB.sound || !ctx()) return; var f = PENTA[i % PENTA.length], t = ctx().currentTime; tone(f, t, 0.9, 'sine', 0.15); tone(f * 4, t, 0.18, 'sine', 0.04); tone(f * 9.9, t, 0.06, 'sine', 0.025); grain(t, f * 3, 1.5, 0.05, 0.015); },
    sparkle: function () { if (!SB.sound || !ctx()) return; var t = ctx().currentTime; for (var i = 0; i < 5; i++) { bell(1800 + Math.random() * 1600, t + i * 0.045, 0.2, 0.02); } }
  };
  if (SB.sfx) for (var k in NEW) SB.sfx[k] = NEW[k];   /* same object, better sounds */
  var st = document.createElement('style'); st.textContent = '.ico svg{width:58%;height:58%;display:block;color:#4A2F8A}.sb-hand.ico svg{width:56px;height:56px;color:#4A2F8A;filter:drop-shadow(0 3px 4px #0003)}.ib.ico svg .s{display:none}.ib.ico[aria-pressed="false"] svg .w{display:none}.ib.ico[aria-pressed="false"] svg .s{display:inline}.ib.ico[aria-pressed="false"]{opacity:.7}.stars i.ico svg{width:100%;height:100%}.stars i.ico{display:inline-block;width:1.1em;height:1.1em}'; document.head.appendChild(st);
  var GRAIN = ['#E8C98A', '#D9A84E', '#F2DDB0', '#C9893A', '#F6B7A6', '#9CCDE0', '#B7DDA0'];
  SB.grains = function (x, y, n) { SB._au.particles(x, y, n || 6, function (i) { var g = document.createElement('i'); g.style.background = GRAIN[Math.floor(Math.random() * GRAIN.length)]; g.style.width = g.style.height = (4 + Math.random() * 5).toFixed(1) + 'px'; return g; }, 4, 650); };
  document.addEventListener('pointerdown', function (e) { if (REDUCED || !SB.unlocked && false) return; var t = e.target; if (t && t.closest && t.closest('#stage') && !t.closest('canvas') && e.isPrimary) SB.grains(e.clientX, e.clientY, 5); }, true);

  var P = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  var IC = {
    '🏠': '<svg viewBox="0 0 24 24" ' + P + '><path d="M3.5 11.2 12 4l8.5 7.2M6 9.8V20h4.2v-5.4h3.6V20H18V9.8"/></svg>',
    '⛶': '<svg viewBox="0 0 24 24" ' + P + '><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
    '🎵': '<svg viewBox="0 0 24 24" ' + P + '><path d="M9 18V6.5l10-2V16"/><circle cx="6.8" cy="18" r="2.4" fill="currentColor"/><circle cx="16.8" cy="16" r="2.4" fill="currentColor"/></svg>',
    '🔊': '<svg viewBox="0 0 24 24" ' + P + '><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path class="w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="s" d="M4 4l16 16"/></svg>',
    '🔄': '<svg viewBox="0 0 24 24" ' + P + '><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.5 4.5v4.2h-4.2"/></svg>',
    '👆': '<svg viewBox="0 0 48 48"><path d="M20 6.5a3.8 3.8 0 0 1 7.6 0V23l5-1.4a3.6 3.6 0 0 1 4.2 4.6l-1.6 9.4a9 9 0 0 1-8.9 7.4h-3a9 9 0 0 1-7.3-3.8L9 30.6a3.4 3.4 0 0 1 5.3-4.2L16.2 29V6.5z" transform="translate(1 1)" fill="#fff" stroke="#4A2F8A" stroke-width="2.6" stroke-linejoin="round"/></svg>',
    '⭐': '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4 6.1 20.7l1.3-6.6L2.5 9.5l6.6-.8z" fill="#FFC21A" stroke="#E08A00" stroke-width="1.4" stroke-linejoin="round"/></svg>'
  };
  IC['🌟'] = IC['⭐'];
  function swap(el) {
    if (!el || el.nodeType !== 1 || el.dataset.ic || el.children.length) return; var t = el.textContent.replace(/️/g, '').trim(); if (!IC[t]) return;
    el.dataset.ic = t; el.innerHTML = IC[t]; el.classList.add('ico'); }
  function scan(root) { if (root.nodeType !== 1) return; if (root.matches && root.matches('.ib,.kb,.sb-hand,.stars i')) swap(root); [].forEach.call(root.querySelectorAll ? root.querySelectorAll('.ib,.kb,.sb-hand,.stars i') : [], swap); }
  function start() { scan(document.body); new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, scan); if (m.type === 'childList' && m.target.dataset && !m.target.dataset.ic) scan(m.target); if (m.type === 'characterData' && m.target.parentNode) { var p = m.target.parentNode; delete p.dataset.ic; swap(p); } }); })
    .observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
/* r32: swap button between two games that belong together: the picture shows the OTHER part (own drawings) */
(function () {
  var P = window.SB && SB.pair, box = document.querySelector('.play'); if (!P || !box) return;
  var K = '#3b2a4a', S = 'stroke="' + K + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"',
    tx = function (t) { return t.split('').map(function (c, i) { return '<text x="' + (13 + i * 19) + '" y="' + (41 + (i % 2 ? 6 : 0)) + '" text-anchor="middle" font-size="27" font-weight="800" font-family="Fredoka,ui-rounded,Arial Rounded MT Bold,system-ui,sans-serif" paint-order="stroke" ' + S + ' fill="' + ['#FF7AB8', '#FFCB2E', '#6CC5F0'][i] + '">' + c + '</text>'; }).join(''); },
    ball = function (x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '" ' + S + '/><circle cx="' + (x - r * .35) + '" cy="' + (y - r * .35) + '" r="' + r * .26 + '" fill="#fff" opacity=".8"/>'; },
    ART = { letters: tx('123'), numbers: tx('ABC'),
      party: '<path d="M12 48h40v-14H12z" fill="#F2CF91" ' + S + '/><path d="M9 34q0-12 12-12h22q12 0 12 12-4 6-8 0-4 6-8 0-4 6-8 0-4 6-8 0-4 6-8 0-3 4-6 0z" fill="#FF7AB8" ' + S + '/><path d="M32 22v-9" ' + S + '/><circle cx="32" cy="10" r="3.5" fill="#FFCB2E" ' + S + '/><path d="M7 51h50" ' + S + '/>',
      cake: '<path d="M22 34q4 12-2 22M43 32q-4 12 2 24" fill="none" ' + S + '/>' + ball(21, 21, 14, '#6CC5F0') + ball(43, 20, 13, '#FF7AB8'),
      bubbles: ball(15, 33, 11, '#E84A3C') + ball(49, 33, 11, '#3A9BE8') + ball(32, 31, 14, '#FFCB2E') + '<path d="M26 56l6-7 6 7" fill="none" ' + S + '/>',
      match: ball(22, 40, 14, '#4CB963') + ball(45, 24, 11, '#FF7AB8') + ball(22, 14, 7, '#6CC5F0') };
  var a = document.createElement('a'); a.className = P.c; a.href = P.u; a.setAttribute('aria-label', P.n); a.title = P.n; a.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true">' + (ART[SB.gid] || '') + '</svg>';
  a.addEventListener('click', function () { SB.track('pick', 3); }); box.appendChild(a);
})();
