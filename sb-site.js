/* Sandbow site (tools/site_theme.py): "You're leaving Sandbow" before any off-site link. No storage, no third party. */
(function(){var d,go;function dlg(){if(d)return d;d=document.createElement('dialog');d.className='leave';d.setAttribute('aria-labelledby','lv-h');
d.innerHTML='<h2 id="lv-h">You’re leaving Sandbow</h2><p>This link opens another website. Grown-ups, is that OK?</p><p><button class="btn alt" value="stay">Stay here</button><a class="btn" target="_blank" rel="noopener">Go</a></p>';
d.querySelector('button').onclick=function(){d.close()};d.querySelector('a.btn').onclick=function(){setTimeout(function(){d.close()},50)};document.body.appendChild(d);return d}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;
var u;try{u=new URL(a.href,location.href)}catch(x){return}if(!/^https?:$/.test(u.protocol)||u.host===location.host)return;
var x=dlg();if(!x.showModal)return;e.preventDefault();go=x.querySelector('a.btn');go.href=u.href;go.textContent='Go to '+u.hostname.replace(/^www\./,'');x.showModal()},true)})();
