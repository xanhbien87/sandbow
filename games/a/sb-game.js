/* Sandbow game engine (shared by every game). Plain JS, no libraries, no network after load, no cookies or storage.
   Music and sound effects are synthesised with WebAudio: no audio files, no licences needed. Tunes are public-domain
   nursery melodies (Twinkle Twinkle / "Ah vous dirai-je, maman", Frère Jacques, Brahms' Lullaby).
   Config comes from window.SBG (written by tools/games_make.py). */
(function () {
  'use strict';
  var SB_SEASON = 'winter';
  var C = window.SBG || {}, T = C.t || {}, REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (C.pics || []).forEach(function (p) { if (!p.art) { p.art = p.k + '-art.webp'; p.card = p.k + '-card.webp'; p.thumb = p.k + '-thumb.webp'; } if (p.lh && !p.line) p.line = p.k + '-line.png'; if (p.video === 1) p.video = '/videos/' + p.k + '-sand-painting/'; });
  /* round 6: Christmas pictures only 1 Dec - 10 Jan (?xmas=1 forces them, for tests); the year-round pictures stay */
  (function () { var d = new Date(), inSeason = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 10) || /[?&](xmas=1|pic=)/.test(location.search); if (/[?&]season=(spring|summer|autumn)/.test(location.search) && !/[?&](xmas=1|pic=)/.test(location.search)) inSeason = false;   // ?pic=<k> opens on that picture (links from video descriptions)
    if (C.pics && !inSeason) { var keep = C.pics.filter(function (p) { return !p.xmas; }); if (keep.length >= 4) C.pics = keep; }
    /* r21: seasonal rotation. Every picture carries season tags; the pictures of the current season come first (stable order), year-round ones next,
       the rest last. Seasons: winter Dec-Feb, spring Mar-May, summer Jun-Aug, autumn Sep-Nov (Christmas ones stay Dec 1 - Jan 10). ?season=summer forces a season (tests). */
    var SEAS = { spring: 'flower-pot caterpillar mushroom-house rainbow-notebook rainbow-cup turtle-and-snail dinosaur-laundry cat-and-rabbit fruit-basket',
      summer: 'crab sea-animals submarine-and-whale turtle-and-snail fast-food cotton-candy burger-and-snacks rainbow-cup yellow-bus fruit-basket ride-on-car',
      autumn: 'yellow-bus rainbow-notebook fruit-basket mushroom-house big-house cat-and-hippo-doctors flower-pot dinosaur-laundry',
      winter: 'snowman snowman-red-hat snowy-house-and-snowman gingerbread-house gingerbread-man gingerbread-baker big-house candy-canes',
      year: 'birthday-cake unicorn-birthday strawberry-cake castle-and-unicorn prince-and-princess cotton-candy' };
    var mm = /[?&]season=(spring|summer|autumn|winter)/.exec(location.search), mo = new Date().getMonth(), cur = mm ? mm[1] : (mo === 11 || mo < 2) ? 'winter' : mo < 5 ? 'spring' : mo < 8 ? 'summer' : 'autumn';
    SB_SEASON = cur; var rank = function (p) { return (' ' + SEAS[cur] + ' ').indexOf(' ' + p.k + ' ') >= 0 ? 0 : (' ' + SEAS.year + ' ').indexOf(' ' + p.k + ' ') >= 0 ? 1 : p.xmas && inSeason ? 0 : 2; };
    if (C.pics && !/[?&]pic=/.test(location.search)) C.pics = C.pics.map(function (p, i) { return { p: p, i: i, r: rank(p) }; }).sort(function (x, y) { return x.r - y.r || x.i - y.i; }).map(function (x) { return x.p; });
    var q = /[?&]pic=([a-z0-9-]+)/.exec(location.search); if (q && C.pics) C.pics.some(function (p, i) { if (p.k !== q[1]) return false; C.pics.unshift(C.pics.splice(i, 1)[0]); return true; }); })();
  var SB = window.SB = { cfg: C, t: function (k, v) { var s = T[k] || k; for (var x in (v || {})) s = s.split('{' + x + '}').join(v[x]); s = cap(s); if (T[k] && TASK.test(k)) SB.task = s; return s; } };
  /* the last line that told the child what to do: the idle hint says it again */
  var TASK = /^(sand|slice|dress|sparkle|mix|peel|memory|puzzle|piano|song|sort|lan|gdn|cake|party)Hint|^(popTarget|whereIs|cutThe|makeColor|cakeOrder|partyOrder|numTrace|numCount|letTrace|letFind)/;
  function cap(s) { return s.replace(/^([¡¿«"\s]*)(\p{L})/u, function (m, a, b) { return a + b.toUpperCase(); }); }
  SB.cap = cap;
  SB.color = function (k) { return (C.colors || {})[k] || { name: k, inline: k, hex: '#999', rgb: [153, 153, 153] }; };
  SB.rand = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  SB.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  SB.sound = true; SB.musicOn = C.music !== false;

  /* ---------------- audio ---------------- */
  var ac = null, master = null, musicGain = null;
  function ctx() {
    if (document.hidden) return null;   /* B05: a hidden tab makes no new sound at all (timers, game loops, music) */
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
      master = ac.createGain(); master.gain.value = 0.9; var lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.2; master.connect(lim); lim.connect(ac.destination);   /* r22: gentle limiter, peaks stay under -1 dBFS */
      musicGain = ac.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, t0, dur, type, vol, dest, slide) {
    var a = ctx(); if (!a) return; var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, vol, hp, lp) {
    var a = ctx(); if (!a) return; var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.35 ? 1 : 0.3) * Math.min(1, i / 1500) * Math.min(1, (n - i) / 3000);
    var s = a.createBufferSource(), f1 = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g = a.createGain();
    f1.type = 'highpass'; f1.frequency.value = hp || 2000; f2.type = 'lowpass'; f2.frequency.value = lp || 12000; g.gain.value = vol || 0.15;
    s.buffer = b; s.connect(f1); f1.connect(f2); f2.connect(g); g.connect(master); s.start(t0);
  }
  var streak = 0, lastGood = 0;
  /* no vibration (Sandbow standard: no haptics for 2-6 y/o); kept as a no-op so callers stay valid */
  SB.haptic = function () {};
  var PENTA = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];   /* C major C5..C6: SONG indices in g-piano.js are scale degrees */
  SB.sfx = {
    pop: function () { if (!SB.sound || !ctx()) return; tone(700 + Math.random() * 300, ac.currentTime, 0.12, 'sine', 0.3, null, 180); },
    tap: function () { if (!SB.sound || !ctx()) return; tone(880, ac.currentTime, 0.06, 'triangle', 0.12); },
    chime: function () { if (!SB.sound || !ctx()) return; var t = ac.currentTime, now = Date.now();
      streak = now - lastGood < 5000 ? Math.min(streak + 1, 7) : 0; lastGood = now; var up = Math.pow(1.122, streak);   // each quick success sings one step higher
      [1046.5, 1318.5, 1568].forEach(function (f, i) { tone(f * up, t + i * 0.07, 0.35, 'sine', 0.13); }); tone(2093 * up, t + 0.22, 0.3, 'sine', 0.04); SB.haptic(12);
      if (streak >= 3 && streak % 2 === 1) { var b = document.getElementById('bubble'); if (b) { var r = b.getBoundingClientRect(); SB.stars(r.left + r.width / 2, r.bottom, 6, ['💖', '⭐', '✨']); } } },
    whoosh: function () { if (!SB.sound || !ctx()) return; noise(ac.currentTime, 0.35, 0.12, 600, 5000); tone(300, ac.currentTime, 0.3, 'sine', 0.06, null, 900); },
    win: function () { if (!SB.sound || !ctx()) return; var t = ac.currentTime; SB.music.duck(3200);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone(f, t + i * 0.11, 0.5, 'triangle', 0.16); });
      [[1046.5, 1318.5, 1568], [1174.66, 1480, 1760]].forEach(function (ch, k) { ch.forEach(function (f) { tone(f, t + 0.65 + k * 0.28, 0.9, 'sine', 0.07); }); });   // final sparkle chord
      tone(130.8, t + 0.65, 1.2, 'triangle', 0.12); for (var i = 0; i < 8; i++) tone(2000 + Math.random() * 2500, t + 0.7 + i * 0.06, 0.18, 'sine', 0.035); SB.haptic([20, 60, 20, 60, 40]); },
    oops: function () { if (!SB.sound || !ctx()) return; tone(330, ac.currentTime, 0.25, 'triangle', 0.12, null, 220); },
    pour: function (ms) { if (!SB.sound || !ctx()) return; noise(ac.currentTime, (ms || 600) / 1000, 0.16, 2500); },
    squish: function () { if (!SB.sound || !ctx()) return; noise(ac.currentTime, 0.28, 0.3, 200, 1800); tone(160, ac.currentTime, 0.2, 'sine', 0.15, null, 90); },
    note: function (i) { if (!SB.sound || !ctx()) return; var f = PENTA[i % PENTA.length]; tone(f, ac.currentTime, 0.9, 'sine', 0.22); tone(f * 2, ac.currentTime, 0.4, 'sine', 0.05); },
    sparkle: function () { if (!SB.sound || !ctx()) return; var t = ac.currentTime; for (var i = 0; i < 4; i++) tone(1800 + Math.random() * 1400, t + i * 0.04, 0.15, 'sine', 0.05); }
  };
  SB._au = { particles: function () { return particles.apply(0, arguments); }, ctx: ctx, tone: tone, master: function () { return master; } };   /* r25: sb-fx.js upgrades SB.sfx with these */

  /* ---------------- background music (public-domain tunes, music-box timbre) ---------------- */
  var N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880 };
  var TUNES = [
    // Twinkle Twinkle (PD)
    'C5 1 C5 1 G5 1 G5 1 A5 1 A5 1 G5 2 F5 1 F5 1 E5 1 E5 1 D5 1 D5 1 C5 2 G5 1 G5 1 F5 1 F5 1 E5 1 E5 1 D5 2 G5 1 G5 1 F5 1 F5 1 E5 1 E5 1 D5 2',
    // Frère Jacques (PD)
    'C5 1 D5 1 E5 1 C5 1 C5 1 D5 1 E5 1 C5 1 E5 1 F5 1 G5 2 E5 1 F5 1 G5 2 G5 .5 A5 .5 G5 .5 F5 .5 E5 1 C5 1 G5 .5 A5 .5 G5 .5 F5 .5 E5 1 C5 1 C5 1 G4 1 C5 2 C5 1 G4 1 C5 2',
    // Brahms' Lullaby (PD), simplified
    'E5 .5 E5 .5 G5 1.5 E5 .5 E5 .5 G5 1.5 E5 .5 G5 .5 C5 1 B4 1.5 A4 .5 A4 1 G4 1 D5 .5 E5 .5 F5 1 D5 1 D5 .5 E5 .5 F5 1.5 D5 .5 F5 .5 B4 .5 A4 .5 G4 .5 B4 1 C5 2'
  ].map(function (s) { var a = s.split(' '), r = []; for (var i = 0; i < a.length; i += 2) r.push([N[a[i]], parseFloat(a[i + 1])]); return r; });
  var mTimer = null, mTune = 0, mIdx = 0, mNext = 0, BEAT = 0.42;
  function schedule() {
    if (!ac) return;
    while (mNext < ac.currentTime + 0.3) {
      var tune = TUNES[mTune], n = tune[mIdx];
      tone(n[0], mNext, Math.max(0.25, n[1] * BEAT * 1.6), 'sine', 0.22, musicGain);
      tone(n[0] * 2, mNext, 0.18, 'sine', 0.04, musicGain);                       // music-box "ting"
      if (mIdx % 4 === 0) tone(n[0] / 4, mNext, BEAT * 2, 'triangle', 0.10, musicGain); // soft bass
      mNext += n[1] * BEAT; mIdx++;
      if (mIdx >= tune.length) { mIdx = 0; mTune = (mTune + 1) % TUNES.length; mNext += BEAT * 2; }
    }
  }
  SB.music = {
    start: function () { if (!SB.musicOn || !ctx() || mTimer) return; musicGain.gain.cancelScheduledValues(ac.currentTime); musicGain.gain.setTargetAtTime(0.32, ac.currentTime, 0.6); mNext = ac.currentTime + 0.1; mTimer = setInterval(schedule, 100); },
    stop: function () { if (!mTimer) return; clearInterval(mTimer); mTimer = null; if (ac) musicGain.gain.setTargetAtTime(0, ac.currentTime, 0.2); },
    duck: function (ms) { if (!ac || !mTimer) return; musicGain.gain.setTargetAtTime(0.032, ac.currentTime, 0.05);   /* -20 dB under speech (bible §audio) */ setTimeout(function () { if (mTimer) musicGain.gain.setTargetAtTime(0.32, ac.currentTime, 0.3); }, ms || 1200); }
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) { SB.music.stop(); if (SB.voiceStop) SB.voiceStop(); try { speechSynthesis.cancel(); } catch (e) {} } else if (SB.unlocked) SB.music.start(); });

  /* ---------------- voice (device speech; production can swap in recorded mp3 per colour) ---------------- */
  var voice = null;
  function pickVoice() { try { var vs = speechSynthesis.getVoices(), L = (C.voice || 'en-US').toLowerCase(), p = L.split('-')[0];
    voice = vs.filter(function (v) { return v.lang.toLowerCase() === L; })[0] || vs.filter(function (v) { return v.lang.toLowerCase().indexOf(p) === 0; })[0] || null; } catch (e) {} }
  try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
  SB.reveal = function () { if (document.body.classList.contains('sb-more')) return; document.body.classList.add('sb-more'); };
  /* recorded voice (C.vo, EN): a line that has a clip plays it through WebAudio after the first tap; else device speech; else the bubble text only.
     Clips load lazily (one small mp3 each, same origin, sw cache-first). Templated lines play two clips: "Where is..." + "Red!". */
  var VO = C.vo || null, vbuf = {}, vsrc = [], vseq = 0, vmap = {}, vtpl = [];
  function vnorm(s) { return String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  if (VO) (function () {
    var has = {}; (VO.keys || []).forEach(function (k) { has[k] = 1; });
    var cols = {}; Object.keys(C.colors || {}).forEach(function (k) { if (has['c_' + k]) { var c = C.colors[k]; cols[vnorm(c.name)] = cols[vnorm(c.inline)] = 'c_' + k; vmap[vnorm(c.name)] = ['c_' + k]; } });
    var tpl = VO.tpl || {};
    Object.keys(T).forEach(function (k) {
      if (tpl[k]) { var parts = String(T[k]).split(/(\{[a-z]\})/), re = '', names = [];
        parts.forEach(function (p) { var m = /^\{([a-z])\}$/.exec(p); if (m) { names.push(m[1]); re += '(.+?)'; } else re += vnorm(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') });
        re = re.replace(/\(\.\+\?\)/g, ' (.+?) ').replace(/\s+/g, ' ').trim();
        vtpl.push({ re: new RegExp('^' + re + '$'), names: names, seq: tpl[k] });
      } else if (has[k]) vmap[vnorm(T[k])] = [k];
    });
    (VO.extra || []).forEach(function (k) { if (has[k] && VO.text && VO.text[k]) vmap[vnorm(VO.text[k])] = [k]; });
    SB._vclips = function (txt) { var n = vnorm(txt); if (vmap[n]) return vmap[n];
      for (var i = 0; i < vtpl.length; i++) { var m = vtpl[i].re.exec(n); if (!m) continue; var v = {}, ok = true;
        vtpl[i].names.forEach(function (x, j) { v[x] = m[j + 1]; });
        var seq = vtpl[i].seq.map(function (s) { var q = /^\{([a-z])\}$/.exec(s); if (!q) return has[s] ? s : (ok = false); var c = cols[v[q[1]]]; return c || (ok = false); });
        if (ok) return seq; }
      return null; };
  })();
  function vload(k) { if (!vbuf[k]) vbuf[k] = fetch(VO.base + k + '.mp3').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (res, rej) { ac.decodeAudioData(b, res, rej); }); }).catch(function (e) { delete vbuf[k]; throw e; });
    return vbuf[k]; }
  function vstop() { vseq++; vsrc.forEach(function (s) { try { s.stop(); } catch (e) {} }); vsrc = []; }
  SB.voiceStop = vstop;
  SB.season = SB_SEASON;
  function tts(txt) { try { var u = new SpeechSynthesisUtterance(txt); u.lang = C.voice || 'en-US'; if (voice) u.voice = voice; u.rate = 0.88; u.pitch = 1.15;
      speechSynthesis.cancel(); speechSynthesis.speak(u); SB.music.duck(1400); } catch (e) {} }
  function clip(keys, txt) {
    var a = ctx(); if (!a) return; vstop(); var my = vseq;
    try { speechSynthesis.cancel(); } catch (e) {}
    Promise.all(keys.map(vload)).then(function (bs) {
      if (my !== vseq || !SB.sound || document.hidden) return;
      var t = a.currentTime + 0.02;
      bs.forEach(function (b) { var s = a.createBufferSource(); s.buffer = b; s.connect(master); s.start(t); vsrc.push(s); t += b.duration + 0.05; });
      SB.music.duck((t - a.currentTime) * 1000 + 300);
      try { document.dispatchEvent(new CustomEvent('sb:voice', { detail: txt })); } catch (e) {}
    }, function () { if (my === vseq) tts(txt); });
  }
  SB.say = function (txt, bubble) {
    if (bubble !== false) SB.bubble(txt);
    if (!SB.sound || document.hidden) return;
    if (SB.unlocked) SB._saidAt = Date.now();
    var keys = SB._vclips && SB._vclips(txt);
    if (keys) { if (SB.unlocked) clip(keys, txt); return; }   /* before the first tap: the unlock replays the bubble line */
    /* speech engines can block the main thread for 100+ ms: speak after the tap's paint (INP) */
    clearTimeout(SB._sayT); SB._sayT = setTimeout(function () { vstop(); tts(txt); }, 0);
  };
  SB.bubble = function (txt) { var b = document.getElementById('bubble'); if (!b) return; if (b.textContent !== txt) { b.textContent = txt; var lr = document.getElementById('sr'); if (lr) lr.textContent = txt; } b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); };

  /* ---------------- effects ---------------- */
  var fx = document.createElement('div'); fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
  document.addEventListener('DOMContentLoaded', function () { document.body.appendChild(fx); });
  var COLS = ['#E84A3C', '#F7922E', '#FFCB2E', '#4CB963', '#3A9BE8', '#5B5FD6', '#B45CC8', '#F36AA7'];
  function particles(x, y, n, make, spread, life) {
    if (REDUCED) return; var ps = [];
    for (var i = 0; i < n; i++) { var el = make(i); fx.appendChild(el); var a = Math.random() * Math.PI * 2, v = (spread || 8) * (0.4 + Math.random());
      ps.push({ el: el, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (spread || 8) * 0.8, r: Math.random() * 360, vr: Math.random() * 20 - 10 }); }
    var t0 = performance.now(), L = life || 1400;
    (function step(now) { var k = (now - t0) / L; ps.forEach(function (p) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        p.el.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + p.r + 'deg)'; p.el.style.opacity = String(Math.max(0, 1 - k)); });
      if (k < 1) requestAnimationFrame(step); else ps.forEach(function (p) { p.el.remove(); }); })(t0);
  }
  SB.confetti = function (x, y, n) { if (x == null) { x = innerWidth / 2; y = innerHeight / 3; }
    particles(x, y, n || 60, function (i) { var b = document.createElement('b'); b.style.background = COLS[i % COLS.length]; if (i % 3 === 0) b.style.borderRadius = '50%'; return b; }, 11, 1800); };
  /* r22: particles are our own vector shapes (no OS emoji): stars, hearts, and sand grains in the palette of the sand colours */
  SB.stars = function (x, y, n, chars) { particles(x, y, n || 8, function (i) { var s = document.createElement('s'), c = (chars || ['star'])[i % (chars || ['star']).length]; s.className = /💖|💗|❤|🩷|♥/.test(c) ? 'hr' : 'st'; s.style.setProperty('--r', (0.8 + Math.random() * 0.6).toFixed(2)); return s; }, 6, 1000); };
  SB.grab = function (el, e) { try { el.setPointerCapture(e.pointerId); } catch (x) {} };
  SB.at = function (el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  /* ---------------- win screen + parent gate ---------------- */
  /* round 4 (Fable 19/12): games with 5-20 s rounds no longer stop on a dialog after every round. In-play celebration
     (sound, confetti, mascot line) then the next round starts by itself; the full win card (stickers, other games)
     comes every Nth win. */
  var WIN_EVERY = { sort: 2, cake: 2, letters: 2, numbers: 2, party: 2, bubbles: 3, slice: 3, match: 2, peel: 2 }, wins = 0;
  /* the game's own id, the same in every language and on every portal (the page address is not: /es/juegos/..., itch) */
  SB.gid = String(C.game || '').split('-').pop();
  /* r32: two games that belong together are one game with two parts: a picture button in the corner of the play area swaps them */
  var PR = C.pair && !C.embed && !C.portal && !/[?&]class=/.test(location.search) ? C.pair : null;
  if (PR) { PR.c = 'pairb'; SB.pair = PR; }   /* the button itself is drawn in sb-fx.js; its class name stays here so the build keeps its CSS */
  SB.win = function (o) {
    o = o || {}; var every = WIN_EVERY[SB.gid];
    if (every && o.next && (++wins % every) !== 0) {
      SB.track('win_mini', 3); SB.sfx.win(); SB.confetti(innerWidth * 0.5, innerHeight * 0.45, 40); SB.music.duck(1800);
      SB.say(o.msg || SB.t('great')); var st = document.getElementById('stage'); if (st && st.animate) st.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 600 });
      setTimeout(function () { o.next(); }, 1900); return;
    }
    SB.winFull(o);
  };
  /* round 4: the child's finished picture stays on screen ~2 s before the win card ("aha" moment). If a photo of the real
     sand painting is given, it slides in beside the child's one with a camera badge ("Yours · Real sand", no words needed). */
  SB.admire = function (art, cb, ms) {
    ms = ms || 2200; var b = document.querySelector('#stage .board'); if (!art || !b) { setTimeout(cb, ms); return; }
    var r = b.getBoundingClientRect(), wide = innerWidth - r.right > r.width * 0.6, w = wide ? Math.min(r.width, innerWidth - r.right - 24) : r.width * 0.58;
    var f = document.createElement('figure'); f.className = 'sb-real'; f.setAttribute('aria-hidden', 'true');
    f.innerHTML = '<img src="' + art + '" alt="" width="300" height="400" decoding="async" loading="eager" style="width:100%;height:auto;display:block;border-radius:14px"><b>📸</b>';
    f.style.cssText = 'position:fixed;z-index:55;margin:0;width:' + w + 'px;left:' + (wide ? r.right + 16 : r.right - w + 10) + 'px;top:' + (wide ? r.top : r.bottom - w * 1.25) + 'px';
    document.body.appendChild(f); SB.sfx.sparkle && SB.sfx.sparkle();
    if (f.animate) f.animate([{ transform: 'translateX(60px) rotate(8deg)', opacity: 0 }, { transform: 'translateX(0) rotate(' + (wide ? 0 : 4) + 'deg)', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards' });
    setTimeout(function () { f.remove(); cb(); }, ms);
  };
  SB.winFull = function (o) {
    o = o || {}; SB.track('win', 5); try { SB.portal.stop(); } catch (e) {} SB.sfx.win(); SB.confetti(); setTimeout(function () { SB.confetti(innerWidth * 0.25, innerHeight * 0.4, 30); SB.confetti(innerWidth * 0.75, innerHeight * 0.4, 30); }, 350);
    var w = document.getElementById('win'); w.querySelector('.msg').textContent = o.msg || SB.t('great'); var bg = w.querySelector('.big'); bg.innerHTML = '<img src="' + C.assets + 'mascot-cheer.webp" alt="" width="120" height="120" loading="lazy" decoding="async"><span></span>'; bg.querySelector('span').textContent = o.emoji || '🎉';
    var ns = w.querySelector('.newst'); if (ns) { ns.innerHTML = ''; SB.award(o).forEach(function (id, i) { var im = document.createElement('img'); im.alt = ''; im.width = im.height = 64;
      im.src = C.assets + (id.charAt(0) === 'g' ? 'tile-' + id.slice(2) + '.webp' : id.slice(2) + '-card.webp'); im.style.animationDelay = (0.6 + i * 0.25) + 's'; ns.appendChild(im); });
      if (ns.children.length) { var lb = document.createElement('b'); lb.textContent = SB.t('newSticker'); ns.insertBefore(lb, ns.firstChild); setTimeout(function () { SB.sfx.sparkle(); SB.haptic(15); }, 700); } }
    w.querySelector('.again').onclick = function () { SB.track('again', 3); SB.modal(w, false); try { SB.portal.start(); } catch (e) {} (o.again || function () {})(); };
    var nx = w.querySelector('.next'); nx.style.display = o.next ? '' : 'none'; nx.onclick = function () { SB.track('next', 3); if (PR && PR.f) { SB.sfx.whoosh(); setTimeout(function () { location.href = PR.u; }, 180); return; } SB.modal(w, false); try { SB.portal.start(); } catch (e) {} o.next(); };
    var gl = w.querySelector('.gate'); gl.style.display = o.video ? '' : 'none'; SB.gateTo = o.video;
    var st = w.querySelector('.stars'); if (st) { st.innerHTML = ''; ['⭐', '🌟', '⭐'].forEach(function (c, i) { var e = document.createElement('i'); e.textContent = c; st.appendChild(e);
      setTimeout(function () { if (SB.sound && ac) tone(1318.5 * Math.pow(1.26, i), ac.currentTime, 0.25, 'sine', 0.1); }, 250 * i + 200); }); }
    var pk = w.querySelector('.picks'); if (pk && C.more && C.more.length) {   // "play another game": the loop that keeps kids on our own games
      pk.innerHTML = ''; SB.shuffle(C.more).slice(0, 3).forEach(function (g) { var b = document.createElement('button'); b.type = 'button';
        b.style.backgroundImage = 'url(' + C.assets + g.img + ')'; b.style.backgroundColor = g.bg; b.setAttribute('aria-label', g.name);
        var sp = document.createElement('span'); sp.textContent = g.name; b.appendChild(sp);
        b.onclick = function () { SB.track('pick', 3); SB.sfx.whoosh(); setTimeout(function () { location.href = g.url; }, 180); }; pk.appendChild(b); });
      pk.parentNode.querySelector('.picks-t').style.display = ''; }
    SB.modal(w, true, function () { w.querySelector('.again').click(); }); SB.say(o.msg || SB.t('great'), false);
  };
  var lastFocus = null, escFn = null;
  SB.modal = function (w, open, onEsc) {
    var others = [].slice.call(document.querySelectorAll('body > *:not(script), main > *, .play > *')).filter(function (n) { return n !== w && !n.contains(w); });
    others.forEach(function (n) { if (open) n.setAttribute('inert', ''); else n.removeAttribute('inert'); });
    if (open) { lastFocus = document.activeElement; w.classList.add('on'); escFn = function (e) { if (e.key === 'Escape') { e.preventDefault(); onEsc && onEsc(); } };
      document.addEventListener('keydown', escFn); setTimeout(function () { var a = w.querySelector('.again'); try { a.focus({ preventScroll: true }); } catch (e) { a.focus(); } }, 60); }
    else { w.classList.remove('on'); document.removeEventListener('keydown', escFn); if (lastFocus && document.contains(lastFocus)) try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  };
  /* sticker book (dieu-phoi 18/12): ONLY sticker ids on this device (browser storage key "sbg-stickers"), no player id, no time,
     never sent. Off unless the build sets C.book (after /privacy/ says so); always off in embeds and portal builds. */
  SB.BOOK = 'sbg-stickers';
  /* round 3: the level reached in each game (a small number per game, key "sbg-level"), same rules as the sticker book:
     this device only, never sent, off in embeds/portals and until /privacy/ says so (C.book). */
  SB.LEVEL = 'sbg-level';
  SB.lvGet = function (g, d) { if (!C.book || C.embed || C.portal) return d || 0; try { var o = JSON.parse(localStorage.getItem(SB.LEVEL) || '{}'); return typeof o[g] === 'number' ? o[g] : d || 0; } catch (e) { return d || 0; } };
  /* r16: a level button in the header for every game that has levels (memory, puzzle, match, sort, bubbles, peel, slice): a child can always go back to an easier level or try a harder one (criterion B1). Games with their own mode button are not listed. */
  var LVMAX = { memory: 4, puzzle: 4, match: 4, sort: 3, bubbles: 4, peel: 3, slice: 3 }, lvKey = '';
  SB.lvGet = (function (orig) { return function (g, d) { if (LVMAX[g] && !lvKey) { lvKey = g; setTimeout(addLvBtn, 0); } return orig(g, d); }; })(SB.lvGet);
  function addLvBtn() {
    var bar = document.querySelector('.gt'), mb = document.getElementById('musicBtn'); if (!bar || !mb || C.embed || C.portal || !C.book) return;
    var b = document.createElement('button'); b.className = 'ib'; b.type = 'button'; b.id = 'lvBtn'; b.style.minWidth = '56px'; b.style.flex = 'none'; b.setAttribute('aria-label', SB.t('levelBtn')); b.textContent = String(Math.min(SB.lvGet(lvKey, 0), LVMAX[lvKey] - 1) + 1);
    b.onclick = function () { SB.lvSet(lvKey, (Math.min(SB.lvGet(lvKey, 0), LVMAX[lvKey] - 1) + 1) % LVMAX[lvKey]); location.reload(); }; bar.insertBefore(b, mb);
  }
  SB.lvSet = function (g, v) { if (!C.book || C.embed || C.portal) return; try { var o = JSON.parse(localStorage.getItem(SB.LEVEL) || '{}'); o[g] = v; localStorage.setItem(SB.LEVEL, JSON.stringify(o)); } catch (e) {} };
  /* adaptive step: up after a clean round, down after a hard one, else stay (bible: no lock, no shame) */
  SB.lvNext = function (lv, max, misses, tries) { var r = tries ? misses / tries : 0; return r <= 0.5 ? Math.min(lv + 1, max) : r > 1.5 ? Math.max(lv - 1, 0) : lv; };
  SB.award = function (o) {
    if (!C.book || C.embed || C.portal) return [];
    var g = (C.game || '').slice((C.lang || '').length + 1), m = /\/videos\/(.+?)-sand-painting\//.exec(o.video || ''), ids = ['g:' + g].concat(m ? ['p:' + m[1]] : []), have = [], fresh = [];
    try { have = JSON.parse(localStorage.getItem(SB.BOOK) || '[]'); } catch (e) { return []; }
    ids.forEach(function (id) { if (have.indexOf(id) < 0 && /^[gp]:[a-z0-9-]{1,40}$/.test(id)) { have.push(id); fresh.push(id); } });
    if (fresh.length) try { localStorage.setItem(SB.BOOK, JSON.stringify(have)); SB.track('sticker_new', 3); } catch (e) { return []; }
    return fresh;
  };
  /* hold-to-go: a grown-up (or a determined kid) holds 1.2 s; a stray tap does nothing. Used for "home" on the play screen. */
  SB.hold = function (el, ms, go) {
    /* hold-to-go: a stray tap does nothing. Progress fills while held; it FIRES ON RELEASE after a full hold, because only the release
       (pointerup / keyup) is a user activation: browsers then allow window.open (a timer after 1.2 s would be blocked on phones). */
    var t0 = 0, raf = null, armed = false;
    function tickp() { var p = Math.min(100, (performance.now() - t0) / ms * 100); el.style.setProperty('--p', p + '%');
      if (p >= 100 && !armed) { armed = true; el.classList.add('ready'); SB.haptic(15); try { SB.sfx.tap(); } catch (e) {} } if (p < 100) raf = requestAnimationFrame(tickp); }
    function start() { t0 = performance.now(); armed = false; cancelAnimationFrame(raf); tickp(); SB.haptic(8); }
    function stop(fire) { cancelAnimationFrame(raf); var held = t0 ? performance.now() - t0 : 0, ok = fire && t0 && held >= ms; t0 = 0; armed = false; el.classList.remove('ready'); el.style.setProperty('--p', '0%'); if (ok) { SB.sfx.whoosh(); go(); } else if (fire && held > 30) { /* short tap: wobble + show what to do */ el.setAttribute('data-tip', el.getAttribute('aria-label') || ''); el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); clearTimeout(el._nt); el._nt = setTimeout(function () { el.classList.remove('nudge'); }, 1800); } }
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); start(); });
    el.addEventListener('pointerup', function () { stop(true); });
    ['pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, function () { stop(false); }); });
    el.addEventListener('click', function (e) { e.preventDefault(); });
    var kd = false;   /* WCAG 2.1.1: hold Enter or Space, then let go */
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!kd) { kd = true; start(); } } });
    el.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { kd = false; stop(true); } });
  };
  SB.open = function (u) { var w = null; try { w = window.open(u, '_blank', 'noopener'); } catch (e) {} if (!w) location.href = u; };   /* popup blocked -> same tab */
  document.addEventListener('DOMContentLoaded', function () {
    [].forEach.call(document.querySelectorAll('[data-hold]'), function (el) { SB.hold(el, 1200, function () { var u = el.getAttribute('data-hold');
      if (/^https?:/.test(u)) SB.open(u); else location.href = u; }); });
    if (SB.cls) {   /* classroom mode extras load only when asked for (keeps every normal page under the 100 KB budget) */
      document.body.classList.add('cls'); SB.open = function () {};
      var cl = document.createElement('link'); cl.rel = 'stylesheet'; cl.href = '/games/a/sb-class.css'; document.head.appendChild(cl);
      var cs = document.createElement('script'); cs.src = '/games/a/sb-class.js'; document.body.appendChild(cs);
    }
    /* app-like: fullscreen toggle where the browser allows it (Android/desktop; iOS Safari has none) */
    var bar = document.querySelector('.gt'), mb = document.getElementById('musicBtn');
    if (bar && mb && document.fullscreenEnabled && (!C.embed || SB.cls) && !C.portal) { var fb = document.createElement('button'); fb.className = 'ib'; fb.type = 'button'; fb.setAttribute('aria-label', SB.t('fullscreen') || 'Full screen'); fb.textContent = '⛶';
      fb.onclick = function () { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {} }; bar.insertBefore(fb, mb); }
    /* every kid button gives a tiny haptic tick */
    document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.kb,.sw,.pics button,.ib,.picks button')) SB.haptic(8); }, { capture: true });
  });
  function gate() {   /* grown-up gate on the win card: same hold-then-release control (2 s) */
    var b = document.getElementById('gateBtn'); if (!b) return; var bar = b.querySelector('i');
    b.style.setProperty('--p', '0%'); if (bar) bar.style.width = 'var(--p)';
    SB.hold(b, 2000, function () { if (!SB.gateTo) return; SB.track('video'); var u = SB.gateTo; if (!/^https?:/.test(u) && C.embed) u = location.origin + u;
      if (C.embed || /^https?:/.test(u)) SB.open(u); else location.href = u; });
  }

  /* ---------------- toggles + first-tap audio unlock ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var m = document.getElementById('musicBtn'), s = document.getElementById('soundBtn');
    if (m) m.onclick = function () { SB.musicOn = !SB.musicOn; m.setAttribute('aria-pressed', SB.musicOn); SB.musicOn ? SB.music.start() : (SB.music.stop(), SB.track('music_off')); };
    if (s) s.onclick = function () { SB.sound = !SB.sound; s.setAttribute('aria-pressed', SB.sound); if (!SB.sound) { SB.track('sound_off'); if (SB.voiceStop) SB.voiceStop(); try { speechSynthesis.cancel(); } catch (e) {} } };
    var unlocked = false; document.addEventListener('pointerdown', function () { if (unlocked) return; unlocked = SB.unlocked = true; ctx(); SB.music.start();
      var bb = document.getElementById('bubble'), t0 = Date.now(); if (bb && bb.textContent) setTimeout(function () { if (!(SB._saidAt >= t0)) SB.say(bb.textContent, false); }, 150); }, { capture: true });   /* replay the instruction unless the tap already spoke */
    var bub = document.getElementById('bubble'); if (bub) { bub.addEventListener('click', function () { if (bub.textContent) SB.say(bub.textContent, false); });
      bub.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bub.click(); } }); }
    gate();
  });

  /* ---------------- aggregate, anonymous event counts (COPPA-safe) ----------------
     Off unless SBG.track is set (e.g. "/e/"). Sends a same-origin GET to /e/<game>/<event>/ with no cookie, no id, no referrer,
     nothing about the device. Counted as paths in Cloudflare's server-side analytics (aggregate only). Each event at most
     `cap` times per page view so a toddler mashing the screen cannot inflate numbers. */
  var sent = {};
  SB.cls = /[?&]class=1(&|$)/.test(location.search) && !C.portal;   /* classroom mode (dieu-phoi 20/12): full screen, big buttons, nothing leaves the page, nothing counted */
  SB.track = function (evt, cap) {
    if (SB.cls) return;
    if (!C.track || !C.game) return; var k = evt; sent[k] = (sent[k] || 0) + 1; if (sent[k] > (cap || 1)) return;
    try { fetch(C.track + C.game + '/' + evt + '/', { method: 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(function () {}); } catch (e) {}
  };
  /* engaged time: counts only visible seconds after the first tap -> buckets 30 s / 2 min / 5 min / 10 min (how long kids really play) */
  SB.EVENTS = ['open', 'embed', 'pick', 'sticker_new', 'play', 't30', 't120', 't300', 't600', 'win', 'again', 'next', 'video', 'music_off', 'sound_off'];
  document.addEventListener('DOMContentLoaded', function () {
    SB.track('open'); if (C.embed) SB.track('embed'); var secs = 0, on = false, B = { 30: 't30', 120: 't120', 300: 't300', 600: 't600' };
    document.addEventListener('pointerdown', function () { if (on) return; on = true; SB.track('play');
      setInterval(function () { if (document.hidden) return; secs++; if (B[secs]) SB.track(B[secs]); }, 1000); }, { capture: true });
  });

  /* Guidance hand (round 2, bible §FTUE): show, don't tell. A child who has not touched yet sees the hand do the move once
     (1.2 s after load). Idle ladder after the last touch (r28): 4 s the target wiggles, 7 s the hand shows the move and the voice
     says what to do, 14 s the same once more; then again, 3 rounds at most until the child touches. Never over the win card.
     Why 7 s and why hand + voice: Sesame Workshop (2012) prompts games after 6-8 s; Hiniker et al. (2015, 34 children aged 2-5)
     found that a moving or changing object alone teaches almost nothing, a demonstrating hand and a spoken line do.
     Each game may set SB.hintTarget = function () { return {el, kind: 'tap'|'drag'|'rub'|'swipe', to: [x, y]} };
     otherwise a per-game default below is used. */
  var HINT = {
    'sand': function () { return { el: q('#stage canvas'), kind: 'tap' }; },
    'slice': function () { return { el: q('#stage canvas.board') || q('#stage canvas'), kind: 'swipe' }; },
    'peel': function () { return { el: q('#stage .board'), kind: 'rub' }; },
    'puzzle': function () { var p = q('#stage .pz:not([data-ok])'), b = q('#stage .board'); if (!p || !b || p.dataset.gx == null) return p && { el: p, kind: 'tap' };
      var r = b.getBoundingClientRect(); return { el: p, kind: 'drag', to: [r.left + +p.dataset.gx + p.offsetWidth / 2, r.top + +p.dataset.gy + p.offsetHeight / 2] }; },
    'memory': function () { return { el: q('#stage .mc:not(.on):not(.done)'), kind: 'tap' }; },
    'piano': function () { var bs = document.querySelectorAll('#stage button'); return { el: [].filter.call(bs, function (b) { return b.style.outline.indexOf('solid') >= 0; })[0] || bs[2], kind: 'tap' }; },
    'dressup': function () { return { el: q('#dock .pics:not(#pics) button') || q('#dock button'), kind: 'tap' }; }
  };
  function q(s) { return document.querySelector(s); }
  function hintTarget() { var f = SB.hintTarget || HINT[SB.gid]; try { var t = f && f(); return t && t.el && t.el.getClientRects().length ? t : null; } catch (e) { return null; } }
  var hand = null, handAnim = null;
  function stopHand() { if (handAnim) { try { handAnim.cancel(); } catch (e) {} handAnim = null; } if (hand) hand.style.opacity = '0'; }
  SB.showHand = function (t) {
    t = t || hintTarget(); if (!t) return false;
    if (!hand) { hand = document.createElement('div'); hand.setAttribute('aria-hidden', 'true'); hand.className = 'sb-hand'; hand.innerHTML = '<svg viewBox="0 0 64 72" width="64" height="72"><path d="M20 6c5 0 8 3 8 8v17c1-3 4-5 7-4 3 0 5 2 5 5 2-2 5-2 7 0 2 1 3 3 3 5 3-1 7 1 7 6v8c0 12-7 19-19 19h-4c-7 0-11-3-15-9L8 45c-2-4-1-7 2-9 2-1 5 0 6 2V14c0-5 1-8 4-8Z" fill="#fff" stroke="#4B2E83" stroke-width="4" stroke-linejoin="round"/><path d="M28 31v11M40 32v11M50 37v8" stroke="#4B2E83" stroke-width="3" stroke-linecap="round"/></svg>';   /* own art: the system emoji looks different on every phone */ document.body.appendChild(hand); }
    var r = t.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, w = Math.min(r.width, 260) * 0.35, h = Math.min(r.height, 260) * 0.35, k, P = function (x, y, s) { return { transform: 'translate(' + (x - 20) + 'px,' + (y - 6) + 'px) scale(' + (s || 1) + ')' }; };
    if (t.kind === 'drag' && t.to) k = [P(cx, cy), P(cx, cy, 0.85), P(t.to[0], t.to[1], 0.85), P(t.to[0], t.to[1])];
    else if (t.kind === 'rub') k = [P(cx - w, cy - h / 2), P(cx + w, cy - h / 3), P(cx - w, cy), P(cx + w, cy + h / 3), P(cx - w, cy + h / 2)];
    else if (t.kind === 'swipe') k = [P(cx, r.top + r.height * 0.15), P(cx, r.top + r.height * 0.15, 0.85), P(cx, r.bottom - r.height * 0.15, 0.85), P(cx, r.bottom - r.height * 0.15)];
    else k = [P(cx + 30, cy + 40), P(cx, cy), P(cx, cy, 0.8), P(cx, cy), P(cx, cy, 0.8), P(cx, cy)];
    stopHand(); hand.style.opacity = '1';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { hand.style.transform = k[k.length - 1].transform; setTimeout(stopHand, 1600); return true; }
    handAnim = hand.animate(k, { duration: t.kind === 'tap' ? 1400 : 1800, easing: 'ease-in-out', iterations: 2 }); handAnim.onfinish = stopHand; return true;
  };
  SB.wiggle = function (t) { t = t || hintTarget(); if (!t || !t.el.animate) return; t.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08) rotate(-3deg)' }, { transform: 'scale(1.08) rotate(3deg)' }, { transform: 'scale(1)' }], { duration: 700 }); };
  document.addEventListener('DOMContentLoaded', function () {
    var last = Date.now(), step = 0, rounds = 0, touched = false;
    document.addEventListener('pointerdown', function () { last = Date.now(); step = 0; rounds = 0; touched = true; stopHand(); }, { capture: true });
    (function demo(k) { setTimeout(function () { if (touched || document.hidden) return; if (!SB.showHand() && k < 4) demo(k + 1); }, 1200); })(0);   /* first-time demo (retries while the target is not on screen yet, e.g. rising bubbles) */
    /* the line to say is the task itself (SB.task, kept by SB.t), not whatever the bubble said last ("Red") */
    function prompt() { var h = SB.showHand(), b = document.getElementById('bubble'), l = SB.task || (h && b && b.textContent); if (l) SB.say(l); }
    setInterval(function () {
      var w = document.getElementById('win'), idle = Date.now() - last;
      if (document.hidden || rounds >= 3 || (w && w.classList.contains('on'))) return;
      if (step === 0 && idle >= 4000) { step = 1; SB.wiggle(); }
      else if (step === 1 && idle >= 7000) { step = 2; prompt(); }
      else if (step === 2 && idle >= 14000) { step = 0; rounds++; last = Date.now(); prompt(); }
    }, 500);
  });
  /* portals: no-op adapter by default; a portal build swaps in window.SBPortal with its SDK calls */
  SB.portal = window.SBPortal || { ready: function () {}, start: function () {}, stop: function () {}, brk: function () { return Promise.resolve(); } };
  document.addEventListener('DOMContentLoaded', function () { try { SB.portal.ready(); } catch (e) {} });

  /* ---------------- helpers for games ---------------- */
  /* drawn arrows: the text arrows were hair-thin and different on every phone */
  SB.UNDO = '<svg viewBox="0 0 48 48" width="36" height="36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 9 9 19l10 10"/><path d="M10 19h17a11 11 0 0 1 0 22h-8"/></svg>';
  SB.REDO = '<svg viewBox="0 0 48 48" width="36" height="36" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M37 8v11H26"/><path d="M36 18a15 15 0 1 0 3 9"/></svg>';
  /* colour-blind help: every colour also has its own shape (Game Accessibility Guidelines; never colour alone) */
  SB.SYM = { red: '♥', orange: '◆', yellow: '★', green: '▲', lightblue: '≈', blue: '●', purple: '♣', pink: '✿', brown: '■', black: '✚', white: '○', grey: '▼' };
  SB.swatch = function (k, onPick, size) {
    var b = document.createElement('button'), c = SB.color(k); b.className = 'sw'; b.type = 'button'; b.setAttribute('aria-label', c.name); if (SB.SYM[k]) b.setAttribute('data-sym', SB.SYM[k]);
    b.style.backgroundColor = c.hex; if (C.swatch && C.swatch[k]) b.style.backgroundImage = 'url(' + C.assets + C.swatch[k] + ')';   /* colour shows at once, sand texture when loaded */
    if (size) { b.style.width = b.style.height = size + 'px'; }
    b.onclick = function () { onPick(k, b); }; return b;
  };
  /* round 6: with 30+ pictures the strip shows 5 at a time with a next/back button; every picture keeps its place in host.children
     so the games' SB.select(host, host.children[i]) still works, and SB.select pages the strip to the picked picture. */
  var PAGE = 4;   /* round 7: 4 pictures + back/next = 6 choices (QA K11) */
  SB.picker = function (host, onPick) {
    var pics = C.pics || [], pg = 0, nb = null, pb = null;
    pics.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', p.name);
      b.style.backgroundImage = 'url(' + C.assets + (p.thumb || p.line || p.card) + ')'; b.onclick = function () { [].forEach.call(host.children, function (x) { x.setAttribute('aria-pressed', x === b); }); onPick(p, i); }; host.appendChild(b); });
    if (pics.length <= PAGE + 1) return;
    var kids = [].slice.call(host.children);
    function mk(txt, label, d) { var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-label', label); b.className = 'pg'; b.style.cssText = 'font:700 28px var(--f-head,system-ui);background:#fff;display:grid;place-items:center'; b.onclick = function () { SB.sfx.tap(); host._page(pg + d); }; return b; }
    host._page = function (n) { var last = Math.ceil(kids.length / PAGE) - 1; pg = (n + last + 1) % (last + 1); kids.forEach(function (k, i) { k.style.display = Math.floor(i / PAGE) === pg ? '' : 'none'; }); };
    pb = mk('◀', 'Previous pictures', -1); nb = mk('▶', 'More pictures', 1); host.appendChild(pb); host.appendChild(nb);   /* both at the END so host.children[i] stays the i-th picture */ host._page(0);
  };
  SB.select = function (host, el) { [].forEach.call(host.children, function (x) { x.setAttribute('aria-pressed', x === el); });
    if (host._page && el && !el.classList.contains('pg')) { var idx = [].filter.call(host.children, function (k) { return !k.classList.contains('pg'); }).indexOf(el); if (idx >= 0) host._page(Math.floor(idx / PAGE)); } };
  /* a picture that fails on a weak connection is tried again (0.4, 1.2, 3 s): without it the game stood still with an empty board */
  SB.load = function (src) { return new Promise(function (res, rej) { var n = 0; (function go() { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function (e) { if (n > 2) return rej(e); setTimeout(go, [400, 1200, 3000][n++]); }; im.src = src; })(); }); };
  SB.fit = function (cv, maxW, maxH) { var r = Math.min(maxW / cv.width, maxH / cv.height, 1.6); cv.style.width = Math.floor(cv.width * r) + 'px'; cv.style.height = Math.floor(cv.height * r) + 'px'; };
  SB.pt = function (cv, e) { var r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) * cv.width / r.width), Math.floor((e.clientY - r.top) * cv.height / r.height)]; };
})();
/* the hint bubble sits centred over the stage (not the whole play area) and never wider than it: landscape phones put the dock beside the stage */
(function () { function init() {
  var b = document.getElementById('bubble'), st = document.getElementById('stage'); if (!b || !st || !window.ResizeObserver) return;
  function place() { var p = b.offsetParent; if (!p) return; var sr = st.getBoundingClientRect(), pr = p.getBoundingClientRect();
    b.style.setProperty('max-width', getComputedStyle(b).getPropertyValue('--bw').trim() || Math.max(160, sr.width - 16) + 'px', 'important');   /* a layout may fix the width itself with --bw */
    var cssLeft = parseFloat(getComputedStyle(b).left) || 0, dx = Math.round(sr.left - pr.left + sr.width / 2 - cssLeft);
    b.style.setProperty('--bx', dx + 'px'); }
  new ResizeObserver(place).observe(st); addEventListener('resize', place); place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* the play area is shown once every game script has built its stage and dock: no layout shift while it assembles (CLS) */
(function () { function ready() { requestAnimationFrame(function () { document.body.classList.add('sb-ready'); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready(); })();
/* the play area height = screen minus the real header (it wraps differently per language, size and zoom) */
(function () { function fitPlay() { var p = document.querySelector('section.play'); if (!p) return;
    var top = p.getBoundingClientRect().top + (window.scrollY || 0); document.documentElement.style.setProperty('--gt', Math.ceil(top) + 'px'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fitPlay); else fitPlay();
  addEventListener('resize', fitPlay); addEventListener('orientationchange', fitPlay); })();

/* r25: non-critical visuals (vector icon set, sand-grain burst on tap) live in sb-fx.js, loaded after the page is interactive (keeps the HTML under 100 KB) */
(function () { var x = document.createElement('script'); x.src = ((window.SBG || {}).assets || '/games/a/') + 'sb-fx.js?v=' + ((window.SBG || {}).av || 0); x.defer = true; document.head.appendChild(x); })();
