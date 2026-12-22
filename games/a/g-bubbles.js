/* Colour bubble pop: sand-coloured bubbles float up; pop the colour that was called. Wrong bubbles still pop (no failure),
   they just say their own colour. 8 right pops = a win. */
(function () {
  'use strict';
  var C = SB.cfg, stage = document.getElementById('stage'), dock = document.getElementById('dock');
  var POOL = ['red', 'yellow', 'blue', 'green', 'orange', 'purple', 'pink'], target, got = 0, NEED = 8, level = SB.lvGet('bubbles', 0), live = [];
  stage.style.alignItems = 'stretch';
  var field = document.createElement('div'); field.style.cssText = 'position:relative;flex:1;overflow:hidden;border-radius:24px'; stage.appendChild(field);
  dock.innerHTML = '<div id="tg" style="display:flex;align-items:center;gap:10px;font:700 1.3rem var(--f-head)"></div><div class="meter"><i id="m"></i></div>';
  function pickTarget() { target = SB.rand(POOL.slice(0, 4 + Math.min(level, 3))); var c = SB.color(target);
    document.getElementById('tg').innerHTML = ''; var sw = SB.swatch(target, function () { SB.say(SB.t('popTarget', { c: c.inline })); }, 72); document.getElementById('tg').appendChild(sw);
    document.getElementById('tg').appendChild(document.createTextNode(c.name)); SB.say(SB.t('popTarget', { c: c.inline })); }
  function spawn() {
    if (document.hidden) return; var k = Math.random() < 0.45 ? target : SB.rand(POOL.slice(0, 4 + Math.min(level, 3))), c = SB.color(k), s = 70 + Math.random() * 40;
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', c.name);
    b.style.cssText = 'all:unset;position:absolute;cursor:pointer;will-change:transform;width:' + s + 'px;height:' + s + 'px;border-radius:50%;left:' + (Math.random() * (field.clientWidth - s)) + 'px;top:' + field.clientHeight + 'px;' +
      'background:radial-gradient(circle at 30% 28%,#fff9 0 14%,transparent 15%),' + (C.swatch[k] ? 'url(' + C.assets + C.swatch[k] + ') center/cover' : c.hex) + ';box-shadow:inset 0 0 0 4px #fff8,0 6px 14px #0002';
    var o = { el: b, y: field.clientHeight, h: field.clientHeight, v: 0.6 + Math.random() * 0.6 + Math.min(level, 5) * 0.1, w: Math.random() * 6, k: k, x: parseFloat(b.style.left) };
    b.onpointerdown = function (e) { e.preventDefault(); pop(o, e); }; field.appendChild(b); live.push(o);
  }
  function pop(o, e) { if (o.dead) return; o.dead = true; o.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 180 }).onfinish = function () { o.el.remove(); };
    SB.sfx.pop(); var ex = e.clientX, ey = e.clientY; setTimeout(function () { after(o, ex, ey); }, 0); }
  /* the rest runs after the pop's first frame (INP on small phones) */
  function after(o, ex, ey) { SB.stars(ex, ey, 6, ['✨', '💧']);
    if (o.k === target) { got++; SB.sfx.chime(); document.getElementById('m').style.width = (got / NEED * 100) + '%'; SB.track('pop', 3);
      if (got >= NEED) { got = 0; level++; SB.lvSet('bubbles', level); SB.win({ msg: SB.t('popDone'), emoji: '🫧', again: function () { document.getElementById('m').style.width = '0'; pickTarget(); }, next: function () { document.getElementById('m').style.width = '0'; pickTarget(); }, video: (C.pics[0] || {}).video }); }
    } else SB.say(SB.color(o.k).name); }
  var t = 0, last = performance.now(), acc = 0; (function loop(now) { now = now || performance.now(); var f = Math.min(3, (now - last) / 16.667); last = now; t += f; acc += f;
    live.forEach(function (o) { o.y -= o.v * 2 * f; o.el.style.transform = 'translate(' + (Math.sin((t + o.w * 40) / 30) * 12) + 'px,' + (o.y - o.h) + 'px)'; if (o.y < -130) { o.dead = true; o.el.remove(); } });
    live = live.filter(function (o) { return !o.dead; }); if (acc >= 45) { acc -= 45; if (live.length < 9) spawn(); } requestAnimationFrame(loop); })();
  /* the hand points at a bubble of the called colour that is well inside the field (by colour, not by its word) */
  SB.hintTarget = function () { var o = live.filter(function (o) { return o.k === target && !o.dead && o.y > 60 && o.y < field.clientHeight - 130; })[0]; return o && { el: o.el, kind: 'tap' }; };
  pickTarget(); for (var i = 0; i < 4; i++) setTimeout(spawn, i * 300);
})();
