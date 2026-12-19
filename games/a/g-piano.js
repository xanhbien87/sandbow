/* Rainbow xylophone: 8 coloured bars, each a note and a colour name. "Play a song" lights the bars of a public-domain tune
   (Twinkle Twinkle) one by one for the child to follow; finishing the song is a win. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var BARS = ['red', 'orange', 'yellow', 'green', 'lightblue', 'blue', 'purple', 'pink'], said = {}, song = null, pos = 0;
  var SONGS = [[0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0], [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4], [2, 1, 0, 2, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 1, 0], [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1]], si = -1, SONG = SONGS[0];   /* Twinkle, Mary Had a Little Lamb, Hot Cross Buns, Ode to Joy (all public domain) */
  var host = document.createElement('div'); host.style.cssText = 'display:flex;gap:clamp(6px,1.6vw,14px);align-items:center;justify-content:center;width:100%;max-width:900px;height:min(70%,360px)'; stage.appendChild(host);
  var PORT = stage.clientHeight > stage.clientWidth * 1.1;   // narrow phones: bars stacked as a vertical xylophone, each full width (>= 48 px targets)
  if (PORT) { host.style.display = 'grid'; host.style.gridTemplateColumns = '1fr 1fr'; host.style.gridAutoRows = 'minmax(64px,1fr)'; host.style.height = 'min(92%,620px)'; host.style.width = '100%'; host.style.gap = '8px'; }   /* narrow phones: 2 columns of 4 big bars (>= 64 px each, A01p) */
  BARS.forEach(function (k, i) { var b = document.createElement('button'), c = SB.color(k); b.type = 'button'; b.setAttribute('aria-label', c.name);
    b.style.cssText = 'all:unset;cursor:pointer;flex:1;height:' + (100 - i * 6) + '%;border-radius:18px;background:' + (SB.cfg.swatch[k] ? 'url(' + SB.cfg.assets + SB.cfg.swatch[k] + ') center/cover,' : '') + c.hex + ';box-shadow:inset 0 0 0 4px #fff6,0 6px 0 #0003;position:relative;transition:transform .08s';
    b.innerHTML = '<span style="position:absolute;left:50%;top:14%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fff9"></span><span style="position:absolute;left:50%;bottom:14%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#fff9"></span>';
    if (PORT) { b.style.height = 'auto'; b.style.width = '100%'; b.style.minHeight = '64px'; [].forEach.call(b.children, function (d, j) { d.style.top = '50%'; d.style.marginTop = '-7px'; d.style.left = j ? 'auto' : '8%'; d.style.right = j ? '8%' : 'auto'; d.style.bottom = 'auto'; d.style.marginLeft = '0'; }); }
    b.onpointerdown = function (e) { e.preventDefault(); hit(i, b, e); }; host.appendChild(b); });
  dock.innerHTML = '<button class="kb big blue" id="song">🎵 ' + SB.t('playSong') + '</button>';
  function hit(i, b, e) {
    SB.sfx.note(i); b.style.transform = 'translateY(6px) scale(.97)'; setTimeout(function () { b.style.transform = ''; }, 120); SB.stars(e.clientX, e.clientY, 3, ['🎵', '🎶']); SB.track('note', 3);
    var k = BARS[i], now = Date.now(); if (!said[k] || now - said[k] > 2500) { said[k] = now; SB.bubble(SB.color(k).name); }
    if (song) { if (i === SONG[pos]) { pos++; light(); if (pos >= SONG.length) { song = null; setTimeout(function () { SB.win({ msg: SB.t('songDone'), emoji: '🎹', again: function () { play(false); }, next: function () { play(true); }, video: (SB.cfg.pics[0] || {}).video }); }, 500); } } }
  }
  function light() { [].forEach.call(host.children, function (b, j) { b.style.outline = song && j === SONG[pos] ? '6px solid #fff' : ''; b.style.animation = song && j === SONG[pos] ? 'wob .6s infinite' : ''; }); }
  function start() { play(true); }
  /* round 4: hear it first. The tune plays once by itself (each bar lights and sounds), then it is the child's turn. */
  var demo = 0;
  function play(adv) { if (adv || si < 0) si = (si + 1) % SONGS.length; SONG = SONGS[si]; song = null; pos = 0; SB.music.stop(); var my = ++demo;
    SONG.forEach(function (n, k) { setTimeout(function () { if (my !== demo) return; var b = host.children[n]; SB.sfx.note(n); b.style.transform = 'translateY(6px) scale(.97)'; b.style.outline = '6px solid #fff'; setTimeout(function () { b.style.transform = ''; b.style.outline = ''; }, 260); }, 300 + k * 430); });
    setTimeout(function () { if (my !== demo) return; song = true; pos = 0; SB.say(SB.t('songHint')); light(); }, 300 + SONG.length * 430 + 400); }
  document.getElementById('song').onclick = start;
  SB.bubble(SB.t('pianoHint'));
  /* round 4: no background music in the piano: it clashed with the child's own notes. The music button still works. */
  SB.musicOn = false; SB.music.stop(); var mb = document.getElementById('musicBtn'); if (mb) mb.setAttribute('aria-pressed', 'false');
})();
