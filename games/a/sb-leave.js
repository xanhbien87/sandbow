/* Sandbow site (tools/site_theme.py). No storage, no third party.
   1) "You're leaving Sandbow": before any off-site link. "Stay here" is the big button; "Go" must be HELD 1.5 s (mouse, touch, Enter or Space),
      so a stray tap by a small child never leaves the site. 2) focus never hides under the sticky header / phone tab bar (WCAG 2.4.11).
   3) printing loads lazy pictures first. */
(function(){var d,go,tm,HOLD=1500,ok=typeof HTMLDialogElement==='function'&&'showModal' in HTMLDialogElement.prototype;
function css(){if(document.getElementById('lv-css'))return;var st=document.createElement('style');st.id='lv-css';st.textContent=
'dialog.leave{border:0;border-radius:28px;padding:24px;max-width:min(420px,92vw);box-shadow:0 30px 80px #2e224055;text-align:center;color:#2E2240;font:16px/1.5 system-ui,sans-serif}'+
'dialog.leave::backdrop{background:#2e224066}dialog.leave h2{margin:.2em 0;font:800 1.5rem/1.2 ui-rounded,system-ui,sans-serif}dialog.leave p{color:#5B4A6E}'+
'dialog.leave .lv-row{display:flex;flex-direction:column;gap:12px;align-items:stretch}'+
'dialog.leave button{font:700 1.05rem/1.2 ui-rounded,system-ui,sans-serif;min-height:52px;border-radius:999px;border:0;cursor:pointer;padding:10px 20px}'+
'dialog.leave .stay{background:#C2185B;color:#fff;box-shadow:0 3px 0 #8e0f42}dialog.leave .go{position:relative;overflow:hidden;background:#fff;color:#C2185B;box-shadow:inset 0 0 0 2px #C2185B;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}'+
'dialog.leave .go i{position:absolute;left:0;top:0;bottom:0;width:0;background:#FFE1EE;z-index:0}dialog.leave .go span{position:relative}'+
'dialog.leave button:focus-visible{outline:3px solid #6D3FE0;outline-offset:3px}dialog.leave small{display:block;font-weight:600;color:#5B4A6E;font-size:.8rem}'+
'dialog.leave .go.ready{box-shadow:inset 0 0 0 3px #0B7F6B;color:#0B7F6B}dialog.leave .go.ready small::after{content:" \u2014 let go to open"}dialog.leave:not([open]){display:none}';document.head.appendChild(st)}
function dlg(){if(d)return d;css();d=document.createElement('dialog');d.className='leave';d.setAttribute('aria-labelledby','lv-h');d.setAttribute('aria-describedby','lv-p');
d.innerHTML='<h2 id="lv-h">You’re leaving Sandbow</h2><p id="lv-p">This link opens another website. Grown-ups: press and hold the button below to go.</p>'+
'<div class="lv-row"><button class="stay" type="button">Stay here</button><button class="go" type="button"><i></i><span></span><small>Grown-ups: press and hold</small></button></div>';
var st=d.querySelector('.stay'),g=d.querySelector('.go'),bar=g.querySelector('i');st.onclick=function(){d.close()};
var t0=0;function down(e){if(e)e.preventDefault();t0=performance.now();bar.style.transition='width '+HOLD+'ms linear';bar.style.width='100%';tm=setTimeout(function(){g.classList.add('ready')},HOLD)}
function up(fire){var okk=fire===true&&t0&&performance.now()-t0>=HOLD;clearTimeout(tm);t0=0;g.classList.remove('ready');bar.style.transition='none';bar.style.width='0';
if(okk){var u=d.dataset.href,w=null;d.close();try{w=window.open(u,'_blank','noopener')}catch(x){}if(!w)location.href=u}}
g.addEventListener('pointerdown',down);g.addEventListener('pointerup',function(){up(true)});['pointerleave','pointercancel'].forEach(function(ev){g.addEventListener(ev,function(){up(false)})});
var kd=false;g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!kd){kd=true;down()}}});g.addEventListener('keyup',function(e){if(e.key==='Enter'||e.key===' '){kd=false;up(true)}});
g.addEventListener('click',function(e){e.preventDefault()});d.addEventListener('close',function(){up(false)});
d.addEventListener('click',function(e){if(e.target===d){var r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
document.body.appendChild(d);return d}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||a.hasAttribute('download'))return;
var u;try{u=new URL(a.href,location.href)}catch(x){return}if(!/^https?:$/.test(u.protocol)||u.host===location.host)return;if(!ok){if(!confirm('You\u2019re leaving Sandbow. Grown-ups: open '+u.hostname+'?'))e.preventDefault();return}
e.preventDefault();var x=dlg();x.dataset.href=u.href;x.querySelector('.go span').textContent='Go to '+u.hostname.replace(/^www\./,'');x.showModal();x.querySelector('.stay').focus()},true);
document.addEventListener('focusin',function(e){var t=e.target;if(!t.getBoundingClientRect||t.closest('.sh,dialog,.nav')||t.tabIndex<0)return;try{if(!t.matches(':focus-visible'))return}catch(x){}var r=t.getBoundingClientRect(),
h=document.querySelector('.sh'),n=document.querySelector('.nav'),top=h&&getComputedStyle(h).position==='sticky'?h.getBoundingClientRect().bottom:0,
bot=n&&getComputedStyle(n).position==='fixed'?n.getBoundingClientRect().top:innerHeight;if(r.height>bot-top-16)return;if(r.bottom>bot-8)scrollBy(0,r.bottom-bot+16);else if(r.top<top+8)scrollBy(0,r.top-top-16)});
addEventListener('beforeprint',function(){[].forEach.call(document.querySelectorAll('img[loading="lazy"]'),function(i){i.loading='eager'})})})();
