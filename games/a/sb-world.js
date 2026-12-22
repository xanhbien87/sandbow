/* sb-world.js — shared living world of the Sandbow games: flowing sand (own physics, lit on the GPU), storybook friends, day and night, a lullaby that
   writes itself. Used by the "world" games (w-<game>.js). Own code, own art, own sound; stores nothing, asks nothing from outside.
   SBW(G) -> w. G hooks: floor(w), setup(w), paint(c,w), tick(dt), drink(x,c), hit(id,x), back(), mid(), over(), lamps(), shine(), dock(), down(x,y), move(x,y), up(), key(e). */
(function(){'use strict';
var TAU=Math.PI*2,R=Math.random,INK='#3b2a4a',calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
var clamp=function(v,a,b){return v<a?a:v>b?b:v},lerp=function(a,b,t){return a+(b-a)*t},ease=function(t){t=clamp(t,0,1);return t*t*(3-2*t)};
// one colour = one shape = one note, always
var COL=[null,
 {n:'red',c:[233,72,63],note:60,s:'heart'},{n:'yellow',c:[255,200,56],note:64,s:'star'},{n:'blue',c:[62,140,228],note:67,s:'circle'},
 {n:'green',c:[82,184,96],note:69,s:'tri'},{n:'pink',c:[247,120,172],note:72,s:'flower'},{n:'purple',c:[142,98,214],note:62,s:'diamond'}];
function rgb(c,k,a){k=k||0;return 'rgba('+c.map(function(v){return Math.round(k>=0?v+(255-v)*k:v*(1+k))}).join(',')+','+(a==null?1:a)+')'}
function mk(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function shape(c,s,x,y,r){var i,a;c.beginPath();
 if(s==='circle')c.arc(x,y,r*.85,0,TAU);
 else if(s==='heart'){c.moveTo(x,y+r*.9);c.bezierCurveTo(x-r*1.6,y-r*.2,x-r*.7,y-r*1.25,x,y-r*.35);c.bezierCurveTo(x+r*.7,y-r*1.25,x+r*1.6,y-r*.2,x,y+r*.9)}
 else if(s==='tri'){c.moveTo(x,y-r);c.lineTo(x+r,y+r*.75);c.lineTo(x-r,y+r*.75);c.closePath()}
 else if(s==='diamond'){c.moveTo(x,y-r*1.05);c.lineTo(x+r*.85,y);c.lineTo(x,y+r*1.05);c.lineTo(x-r*.85,y);c.closePath()}
 else if(s==='star'){for(i=0;i<10;i++){a=-Math.PI/2+i*Math.PI/5;c.lineTo(x+Math.cos(a)*r*(i%2?.48:1.08),y+Math.sin(a)*r*(i%2?.48:1.08))}c.closePath()}
 else for(i=0;i<5;i++){a=-Math.PI/2+i*TAU/5;c.moveTo(x+Math.cos(a)*r*.55+r*.45,y+Math.sin(a)*r*.55);c.arc(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.45,0,TAU)}}
function blob(c,x,y,rx,ry,fill,line){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();if(line){c.strokeStyle=INK;c.lineWidth=line;c.stroke()}}
var KINDS=[{k:'bunny',b:'#fffaf0',d:'#e9dccf',in_:'#f28bb0',belly:'#ffd35e',scarf:'#9fd4ea',v:620},{k:'bear',b:'#c98d5d',d:'#a86e46',in_:'#f2c49a',belly:'#f8dcb4',scarf:'#ef7f86',v:360},{k:'fox',b:'#f58b45',d:'#d66d2c',in_:'#fff3e2',belly:'#fff3e2',scarf:'#7cc79a',v:500},{k:'frog',b:'#7fcb72',d:'#5cab57',in_:'#d6f2c4',belly:'#e4f7cf',scarf:'#ffc95a',v:430},{k:'cat',b:'#a9a4d8',d:'#8781bd',in_:'#f7b5cb',belly:'#efeaff',scarf:'#f9a05f',v:560}];
window.SBW=function(G){
var host=document.querySelector('.play'),stage=document.getElementById('stage'),cv=document.createElement('canvas'),X=cv.getContext('2d'),w={X:X,COL:COL,KINDS:KINDS,T:0,dark:0,darkT:0,idle:0,flow:0,bright:0};
stage.innerHTML='';cv.className='wcv';cv.setAttribute('aria-hidden','true');stage.appendChild(cv);

/* ---------- sound: runs inside the engine's audio graph, so its limiter, mute button and hidden-tab rule all apply ---------- */
var AC,out,mus,lul,hissG,hissF;
var ROOM,HISS;function noises(){if(HISS)return;var i,b=0,n=57600;ROOM=[0,1].map(function(){var a=new Float32Array(n);for(i=0;i<n;i++)a[i]=(R()*2-1)*Math.pow(1-i/n,3);return a});HISS=new Float32Array(96000);for(i=0;i<96000;i++){b=.6*b+.4*(R()*2-1);HISS[i]=b*(R()<.05?1.9:.8)}}
(window.requestIdleCallback||setTimeout)(noises);
function audio(){
 var a=SB.sound&&SB._au.ctx();if(!a)return;if(AC)return;AC=a;out=AC.createGain();out.connect(SB._au.master());
 // small warm room
 noises();var ir=AC.createBuffer(2,ROOM[0].length,AC.sampleRate),i;for(i=0;i<2;i++)ir.copyToChannel(ROOM[i],i);
 var cn=AC.createConvolver();cn.buffer=ir;var wet=AC.createGain();wet.gain.value=.34;cn.connect(wet);wet.connect(out);
 mus=AC.createGain();mus.connect(out);mus.connect(cn);lul=AC.createGain();lul.connect(mus);
 var nb=AC.createBuffer(1,HISS.length,AC.sampleRate);nb.copyToChannel(HISS,0);
 var ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;hissF=AC.createBiquadFilter();hissF.type='bandpass';hissF.frequency.value=3200;hissF.Q.value=.6;
 hissG=AC.createGain();hissG.gain.value=0;ns.connect(hissF);hissF.connect(hissG);hissG.connect(out);ns.start();
 nextBeat=AC.currentTime+.3}
function hz(m){return 440*Math.pow(2,(m-69)/12)}
function pluck(m,v,at,long,dst){ // kalimba: sine body + short bright tine
 if(!AC||!SB.sound)return;var t=Math.max(AC.currentTime,at||0),g=AC.createGain(),o=AC.createOscillator(),o2=AC.createOscillator(),g2=AC.createGain(),D=long||1.3;
 o.frequency.value=hz(m);o2.frequency.value=hz(m)*5.4;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0005,t+D);
 g2.gain.setValueAtTime(.22,t);g2.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);o2.connect(g2);g2.connect(g);g.connect(dst||mus);o.start(t);o2.start(t);o.stop(t+D);o2.stop(t+.12)}
function slide(a,b,d,v,type,at){if(!AC||!SB.sound)return;var t=Math.max(AC.currentTime,at||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';
 o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g);g.connect(mus);o.start(t);o.stop(t+d+.02)}
function giggle(p){if(!AC)return;for(var i=0;i<4;i++)slide(p*(1.25+.08*(i%2)),p*.95,.1,.1,'triangle',AC.currentTime+i*.12)}
function yay(p){slide(p*.8,p*1.5,.28,.11,'triangle')}
function say(k){SB.say(SB.color(k).name,false)}
var lulOn=SB.musicOn;SB.music.stop();SB.music={start:function(){if(SB.musicOn)lulOn=true},stop:function(){lulOn=false},duck:function(ms){if(!lul)return;lul.gain.setTargetAtTime(.25,AC.currentTime,.05);lul.gain.setTargetAtTime(1,AC.currentTime+(ms||1200)/1000,.3)}};
// a slow lullaby that writes itself; thins out at night
var nextBeat=0,beat=0,CH=[[48,55,64],[45,52,60],[41,48,57],[43,50,59]],PEN=[60,62,64,67,69,72,74,76],mel=3;
function music(){if(!AC||AC.state!=='running')return;if(!lulOn||!SB.sound){nextBeat=AC.currentTime+.2;return}while(nextBeat<AC.currentTime+.25){var c=CH[(beat>>3)%4],k=beat&7;
 if(k===0)pluck(c[0],.13,nextBeat,2.4,lul);if(k===3)pluck(c[1],.07,nextBeat,1.8,lul);if(k===5)pluck(c[2],.06,nextBeat,1.6,lul);
 if(k%2===0&&R()<(dark>.6?.4:.6)){mel=clamp(mel+(R()*5|0)-2,0,7);pluck(PEN[mel],.055+R()*.03,nextBeat+R()*.015,1.7,lul)}
 beat++;nextBeat+=dark>.6?.42:.34}}

/* ---------- size: one unit = one sand cell; the short side is always 240 cells ---------- */
var W=0,H,U,port,g,sh,vel,sid,FL,floorY=[],DPR,T=0,dark=0,rect;
function fl(x){return FL+3*Math.sin(x*.021+1)+2*Math.sin(x*.05)}
var cap=2;function sharp(){DPR=Math.min(devicePixelRatio||1,cap);if(w.pw*w.ph*DPR*DPR>3.2e6)DPR=Math.max(1,Math.sqrt(3.2e6/(w.pw*w.ph)));cv.width=w.pw*DPR|0;cv.height=w.ph*DPR|0;paintBack();initGL()}
function size(){
 rect=cv.getBoundingClientRect();var ww=rect.width,h=rect.height;if(ww<50||h<50)return;if(W&&Math.round(ww)===w.pw&&Math.round(h)===w.ph)return;w.pw=Math.round(ww);w.ph=Math.round(h);
 DPR=Math.min(devicePixelRatio||1,cap);if(ww*h*DPR*DPR>3.2e6)DPR=Math.max(1,Math.sqrt(3.2e6/(ww*h)));
 cv.width=ww*DPR|0;cv.height=h*DPR|0;U=Math.min(ww,h)/240;w.oldW=W;w.oldFL=FL;w.old=W?{W:W,H:H,g:g,sh:sh}:null;W=Math.round(ww/U);H=Math.round(h/U);port=H>W*1.1;
 g=new Uint8Array(W*H);sh=new Uint8Array(W*H);vel=new Uint8Array(W*H);sid=new Uint8Array(W*H);
 w.W=W;w.H=H;w.U=U;w.port=port;FL=w.FL=G.floor(w);floorY=[];for(var x=0;x<W;x++)floorY[x]=Math.round(fl(x));w.g=g;w.sh=sh;w.vel=vel;w.sid=sid;w.floorY=floorY;
 paintBack();initGL();G.setup(w);w.oldW=W}

/* ---------- background, painted once ---------- */
var back,cloud;
function dune(c,y,amp,f,ph,top,bot,rip){
 var x,Y=function(x){return y+amp*Math.sin(x*f+ph)+amp*.45*Math.sin(x*f*2.3+ph*2)};
 c.beginPath();c.moveTo(-5,H+5);for(x=-5;x<=W+5;x+=3)c.lineTo(x,Y(x));c.lineTo(W+5,H+5);c.closePath();
 var gr=c.createLinearGradient(0,y-amp*1.5,0,y+Math.max(60,amp*4));gr.addColorStop(0,top);gr.addColorStop(1,bot);c.fillStyle=gr;c.fill();c.save();c.clip();
 // shaded lee side + wind ripples
 for(var i=0;i<rip;i++){c.beginPath();for(x=-5;x<=W+5;x+=4)c.lineTo(x,Y(x)+9+i*(5+i*.7)+2.2*Math.sin(x*.07+i*1.3));c.strokeStyle='rgba(160,84,60,'+(.13-.09*i/rip)+')';c.lineWidth=1.3;c.stroke();c.translate(0,1.1);c.strokeStyle='rgba(255,250,225,'+(.3-.2*i/rip)+')';c.stroke();c.translate(0,-1.1)}
 c.restore();c.beginPath();for(x=-5;x<=W+5;x+=3)c.lineTo(x,Y(x)+.7);c.strokeStyle='rgba(255,252,235,.75)';c.lineWidth=1.4;c.stroke()}
function castle(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);var gr=c.createLinearGradient(-30,0,30,0);gr.addColorStop(0,'#ffe3b0');gr.addColorStop(1,'#eeae7f');c.fillStyle=gr;
 function tw(a,w,h){c.fillRect(a-w/2,-h,w,h+6);for(var i=-1;i<=1;i++)c.fillRect(a+i*w*.36-w*.12,-h-4,w*.24,5)}
 tw(-22,16,30);tw(22,16,26);tw(0,34,20);tw(0,18,44);c.fillStyle='#e48aa0';c.beginPath();c.moveTo(-11,-48);c.lineTo(0,-66);c.lineTo(11,-48);c.fill();
 c.fillStyle='#8c6bc4';c.beginPath();c.moveTo(0,-76);c.lineTo(11,-72);c.lineTo(0,-68);c.fill();c.fillRect(-.7,-77,1.4,12);
 c.fillStyle='rgba(140,70,60,.55)';c.beginPath();c.arc(0,-4,5,Math.PI,0);c.fillRect(-5,-4,10,9);c.fill();[[-22,-20],[22,-17],[0,-33]].forEach(function(p){c.beginPath();c.arc(p[0],p[1],2.3,0,TAU);c.fill()});c.restore()}
function palm(c,x,y,s,lean){c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';for(var i=0;i<9;i++){c.strokeStyle=i%2?'#b87951':'#a86a48';c.lineWidth=5.6-i*.3;c.beginPath();c.moveTo(lean*i*i*.022,-i*6);c.lineTo(lean*(i+1)*(i+1)*.022,-(i+1)*6);c.stroke()}
 c.translate(lean*1.8,-55);for(i=0;i<7;i++){var a=-Math.PI*.98+i*Math.PI*.98/6+.02;c.save();c.rotate(a+(i<3?-.25:i>3?.25:0));c.fillStyle=['#3fa27c','#56b98a','#348f73'][i%3];c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(16,-13,34,3);c.quadraticCurveTo(16,-3,0,0);c.fill();c.restore()}
 c.fillStyle='#8f5a45';c.beginPath();c.arc(-3,3,3.2,0,TAU);c.arc(4,4,3,0,TAU);c.fill();c.restore()}
function grain(c,w,h){var t=mk(160,160),x=t.getContext('2d'),d=x.createImageData(160,160),i;for(i=0;i<d.data.length;i+=4)if(R()<.05){var l=R()<.5;d.data[i]=l?255:120;d.data[i+1]=l?255:60;d.data[i+2]=l?255:70;d.data[i+3]=l?40:26}x.putImageData(d,0,0);c.save();c.scale(.6,.6);c.fillStyle=c.createPattern(t,'repeat');c.fillRect(0,0,w/.6,h/.6);c.restore()}
function paintBack(){
 var k=U*DPR,b=back=mk(cv.width,cv.height),c=b.getContext('2d');c.scale(k,k);
 var s=c.createLinearGradient(0,0,0,FL);s.addColorStop(0,'#63b9ea');s.addColorStop(.5,'#b4e3f2');s.addColorStop(.8,'#ffeccb');s.addColorStop(1,'#ffd9b0');c.fillStyle=s;c.fillRect(0,0,W,H);
 var base=FL-(port?70:34);
 dune(c,base-26,9,.013,2,'#f7cdb4','#f3b49b',0);
 castle(c,W*(port?.24:.36),base-26,port?.62:.6);
 dune(c,base-10,8,.017,.4,'#fcd6a4','#f0ab80',5);
 palm(c,W*(port?.9:.945),base+6,port?.95:.9,-9);palm(c,W*(port?.8:.9),base+4,.6,8);
 dune(c,base+12,6,.011,4,'#ffe0a6','#f2b57c',7);
 if(G.paint)G.paint(c,w,base);
 // play floor
 c.beginPath();c.moveTo(-2,H+2);for(var x=0;x<=W+2;x+=2)c.lineTo(x,fl(x));c.lineTo(W+2,H+2);c.closePath();
 s=c.createLinearGradient(0,FL-4,0,H);s.addColorStop(0,'#ffe9bb');s.addColorStop(.5,'#f8cd90');s.addColorStop(1,'#eab077');c.fillStyle=s;c.fill();c.save();c.clip();
 for(var i=0;i<14;i++){c.beginPath();for(x=-5;x<W+6;x+=4)c.lineTo(x,FL+8+i*6+2.4*Math.sin(x*.05+i*1.7));c.strokeStyle='rgba(190,110,70,.13)';c.lineWidth=1.2;c.stroke()}
 // shells & pebbles
 for(i=0;i<W/26;i++){var px=R()*W,py=FL+9+R()*(H-FL);c.fillStyle=['#fff3dc','#f6a6b8','#c9b2ea','#fff'][i%4];c.beginPath();c.ellipse(px,py,2.1+R(),1.5,R(),0,TAU);c.fill()}
 c.restore();grain(c,W,H);
 cloud=mk(260*DPR|0,120*DPR|0);c=cloud.getContext('2d');c.scale(DPR*2,DPR*2);c.fillStyle='#fff';[[34,40,17],[54,30,21],[78,33,18],[96,42,13]].forEach(function(q){c.beginPath();c.arc(q[0],q[1],q[2],0,TAU);c.fill()});c.fillRect(34,40,62,15);
 c.globalCompositeOperation='source-atop';s=c.createLinearGradient(0,10,0,56);s.addColorStop(0,'rgba(255,255,255,0)');s.addColorStop(1,'rgba(150,185,225,.55)');c.fillStyle=s;c.fillRect(0,0,130,60)}

/* ---------- sand on the GPU: every grain lit, soft edges at any screen size ---------- */
var glc,gl,tex,uT,px,px32,slow2d;
function initGL(){
 px32=new Uint32Array(W*H);px=new Uint8Array(px32.buffer);
 if(!glc)glc=mk(8,8);glc.width=cv.width;glc.height=cv.height;
 if(!gl&&!slow2d){gl=glc.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)slow2d=mk(8,8)}
 if(slow2d){slow2d.width=W;slow2d.height=H;return}
 if(!tex){
  var vs='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}',
  fs='precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 d;uniform float t;'+
  'float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}'+
  'float A(vec2 o){return texture2D(s,v+o/d).a;}'+
  'void main(){vec4 c=texture2D(s,v);float a=smoothstep(.34,.58,c.a);if(a<.01){gl_FragColor=vec4(0.);return;}vec3 k=c.rgb/max(c.a,.01);vec2 q=v*d;'+
  'float up=A(vec2(-1.1,-1.8))*.5+A(vec2(-.4,-3.6))*.5;float dn=A(vec2(1.2,2.2));float deep=A(vec2(-2.,-9.))*.5+A(vec2(2.,-18.))*.5;'+
  'float n=h(floor(q*2.6)),n2=h(floor(q*1.3)+7.);'+
  'k*=.86+.30*n;k=mix(k,k*k*1.08+.02,.22*n2);k+=(1.-up)*vec3(.20,.18,.13);k*=1.-.17*deep;k*=.90+.10*dn;'+
  'float gl=step(.985,h(floor(q*2.6)+31.))*(.5+.5*sin(t*2.4+n*40.));k+=gl*.38;'+
  'gl_FragColor=vec4(clamp(k,0.,1.)*a,a);}';
  var pr=gl.createProgram();[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].forEach(function(q){var z=gl.createShader(q[0]);gl.shaderSource(z,q[1]);gl.compileShader(z);if(!gl.getShaderParameter(z,gl.COMPILE_STATUS))slow2d=mk(W,H);gl.attachShader(pr,z)});
  gl.linkProgram(pr);gl.useProgram(pr);var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'p');var l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(q){gl.texParameteri(gl.TEXTURE_2D,q[0],q[1])});
  uT=gl.getUniformLocation(pr,'t');tex.d=gl.getUniformLocation(pr,'d')}
 gl.viewport(0,0,glc.width,glc.height);gl.uniform2f(tex.d,W,H)}
var LUT=[];for(var ci=1;ci<COL.length;ci++){LUT[ci]=new Uint32Array(256);for(var q=0;q<256;q++){var f=.88+.24*q/255,cc=COL[ci].c.map(function(v){return clamp(v*f+(q>236?22:0),0,255)|0});LUT[ci][q]=(255<<24)|(cc[2]<<16)|(cc[1]<<8)|cc[0]}}
function drawSand(){
 for(var i=0,n=W*H;i<n;i++){var v=g[i];px32[i]=v&&v<200?LUT[v][sh[i]]:0}
 var k=U*DPR;
 if(slow2d){var q=slow2d.getContext('2d');q.putImageData(new ImageData(new Uint8ClampedArray(px.buffer),W,H),0,0);X.drawImage(slow2d,0,0,W,H);return}
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.uniform1f(uT,T);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
 X.drawImage(glc,0,0,cv.width/k,cv.height/k)}

/* ---------- sand physics ---------- */
var SOL=255,flip=false,landed=0;
function solid(x,y,id){x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;var i=y*W+x;g[i]=SOL;sid[i]=id||0}
function step(){
 flip=!flip;landed=0;var x,y,i,k,n,c,d,v,moved;
 for(y=H-2;y>=0;y--){var r=y*W,a=flip?0:W-1,e=flip?W:-1,s=flip?1:-1;
  for(x=a;x!==e;x+=s){i=r+x;c=g[i];if(c===0||c===SOL)continue;
   if(y>=floorY[x]-1){vel[i]=0;continue}
   if(g[i+W]===0){v=vel[i]<9?vel[i]+(R()<.55?1:0):9;n=1+(v>>2);k=i;while(n-->0&&k+W<g.length&&g[k+W]===0&&((k/W|0)<floorY[x]-1))k+=W;
    if(v>2&&R()<.07){d=R()<.5?-1:1;if(x+d>=0&&x+d<W&&g[k+d]===0)k+=d}
    g[i]=0;g[k]=c;sh[k]=sh[i];vel[k]=v;continue}
   if(vel[i]>1){landed++;if(g[i+W]===SOL&&sid[i+W])G.hit&&G.hit(sid[i+W],x)}
   vel[i]=0;d=R()<.5?-1:1;moved=false;
   for(n=0;n<2&&!moved;n++,d=-d){if(x+d<0||x+d>=W)continue;
    if(g[i+d]===0&&g[i+W+d]===0){k=i+W+d;moved=true}
    else if(R()<.3&&x+2*d>=0&&x+2*d<W&&g[i+d]===0&&g[i+2*d]===0&&g[i+W+2*d]===0){k=i+W+2*d;moved=true}
    if(moved){g[i]=0;g[k]=c;sh[k]=sh[i];vel[k]=1}}
  }}
 // the dune drinks spilled sand, slowly
 if(G.drink)for(n=0;n<W/9;n++){x=R()*W|0;y=floorY[x]-1;i=y*W+x;c=g[i];if(c&&c!==SOL){g[i]=0;if(G.drink)G.drink(x,c)}}
}
function drop(x,y,c){x|=0;y|=0;if(x<1||x>=W-1||y<0||y>=H)return;var i=y*W+x;if(g[i]===0){g[i]=c;sh[i]=R()*256;vel[i]=3}}
var puff=[],fire=[];
function spark(x,y,c,v){puff.push({x:x,y:y,vx:(R()-.5)*1.3*(v||1),vy:-R()*1.4*(v||1)-.3,l:1,c:c,s:1+R()*1.2,k:1})}
function fly(x,y){fire.push({x:x,y:y,vx:(R()-.5)*1.6,vy:(R()-.7)*1.4,p:R()*6,l:5+R()*4})}

/* ---------- drawing kit ---------- */
function friend(f){ // origin = feet; about 62 units to the top of the head, where the lantern sits
 var k=f.k,c=X,sq=f.sq*.012,joy=f.mood==='joy',hop=(joy&&!calm)?Math.abs(Math.sin(T*4+f.ph))*(f.party?3:1.2):0,L=2.1;
 c.save();c.translate(f.x,f.y);
 if(f.a!=null)c.globalAlpha=f.a;c.fillStyle='rgba(120,60,70,.2)';c.beginPath();c.ellipse(0,0,24*f.s,4.4*f.s,0,0,TAU);c.fill();
 c.scale(f.s*(1-sq),f.s*(1+sq));c.lineWidth=L;c.lineJoin=c.lineCap='round';c.strokeStyle=INK;
 var breathe=Math.sin(T*2+f.ph)*.5;
 // tail
 if(k.k==='fox'){c.save();c.rotate(.12*Math.sin(T*2.4+f.ph));c.beginPath();c.moveTo(12,-6);c.bezierCurveTo(34,-2,36,-22,27,-34);c.bezierCurveTo(22,-24,16,-20,12,-16);c.closePath();c.fillStyle=k.b;c.fill();c.stroke();c.beginPath();c.moveTo(27,-33);c.bezierCurveTo(32,-27,32,-22,31,-19);c.lineTo(23,-26);c.closePath();c.fillStyle='#fff3e2';c.fill();c.restore()}
 if(k.k==='cat'){c.save();c.lineWidth=7.5;c.beginPath();c.moveTo(13,-6);c.bezierCurveTo(30,-4,28,-18,32+2*Math.sin(T*2),-28);c.stroke();c.lineWidth=4;c.strokeStyle=k.b;c.stroke();c.restore()}
 // feet
 blob(c,-9,-2.5-hop*.2,8,4.3,k.b,L);blob(c,9,-2.5-hop*.2,8,4.3,k.b,L);c.translate(0,-hop);
 // body
 var gr=c.createLinearGradient(-18,0,18,0);gr.addColorStop(0,k.b);gr.addColorStop(.6,k.b);gr.addColorStop(1,k.d);
 blob(c,0,-15,17+breathe*.4,14.5,gr,L);blob(c,0,-13,10,9,k.belly);
 // ears behind the head, folded down to leave room for the lantern
 [-1,1].forEach(function(s){c.save();c.scale(s,1);
  if(k.k==='bunny'){c.translate(17,-49);c.rotate((f.free?.16:.95)+.1*Math.sin(T*1.7+f.ph)+(f.mood==='open'?-.35:0)-hop*.06);blob(c,0,-15,6.3,16,k.b,L);blob(c,0,-14,3.1,11,k.in_)}
  else if(k.k==='bear'){blob(c,18,-53,7,7,k.b,L);blob(c,18,-53,3.6,3.6,k.in_)}
  else if(k.k==='frog'){blob(c,15,-54,8,8,k.b,L)}
  else{c.beginPath();c.moveTo(10,-55);c.lineTo(26,-65);c.lineTo(25,-44);c.closePath();c.fillStyle=k.b;c.fill();c.stroke();c.beginPath();c.moveTo(16,-55);c.lineTo(23.5,-60);c.lineTo(23,-49);c.closePath();c.fillStyle=k.k==='fox'?k.d:k.in_;c.fill()}
  c.restore()});
 // head
 gr=c.createRadialGradient(-7,-48,3,0,-40,26);gr.addColorStop(0,k.b);gr.addColorStop(.62,k.b);gr.addColorStop(1,k.d);blob(c,0,-40,22.5,18.5,gr,L);
 if(k.k==='fox'){c.save();c.beginPath();c.ellipse(0,-40,21.4,17.4,0,0,TAU);c.clip();c.fillStyle=k.in_;c.beginPath();c.ellipse(-13,-28,14,11,0,0,TAU);c.ellipse(13,-28,14,11,0,0,TAU);c.fill();c.restore()}
 if(k.k==='bear')blob(c,0,-33.5,9.5,7,k.in_);
 // scarf
 c.beginPath();c.moveTo(-14,-24.5);c.quadraticCurveTo(0,-18,14,-24.5);c.lineTo(13,-19.5);c.quadraticCurveTo(0,-13,-13,-19.5);c.closePath();c.fillStyle=k.scarf;c.fill();c.lineWidth=1.7;c.stroke();c.beginPath();c.moveTo(6,-17.5);c.lineTo(12,-18.5);c.lineTo(13,-9);c.lineTo(7.5,-8.5);c.closePath();c.fill();c.stroke();
 // face
 var ey=-42,ex=9,lx=f.look*2.2,ly=f.ly*1.8;if(k.k==='frog'){ey=-46;ex=12.5}
 var bl=f.blink<.13,hap=joy||f.mood==='giggle';c.lineWidth=2.2;
 [-1,1].forEach(function(s){
  if(hap||bl){c.beginPath();if(hap)c.arc(s*ex,ey+1.6,3.6,Math.PI*1.12,Math.PI*1.88);else{c.moveTo(s*ex-3.4,ey);c.lineTo(s*ex+3.4,ey)}c.stroke()}
  else{blob(c,s*ex,ey,4.7,5.5,'#fff');c.lineWidth=1.2;c.stroke();c.lineWidth=2.2;blob(c,s*ex+lx,ey+ly,3.3,4,INK);blob(c,s*ex+lx-1.1,ey+ly-1.5,1.25,1.4,'#fff')}
  blob(c,s*15.5,-34.5,4,2.5,'rgba(244,110,140,.5)')});
 if(k.k!=='frog')blob(c,0,-36.5,2.3,1.7,k.k==='bunny'||k.k==='cat'?'#f0709a':INK);
 c.beginPath();if(f.mood==='open'||joy||f.mood==='giggle'){c.moveTo(-4.6,-33.2);c.quadraticCurveTo(0,joy||f.mood==='giggle'?-22.5:-25,4.6,-33.2);c.closePath();c.fillStyle='#8a2f4a';c.fill();c.lineWidth=1.8;c.stroke();blob(c,0,-28.8,2.1,1.2,'#f58fa8')}
 else{c.lineWidth=2;c.moveTo(-4.5,-33.5);c.quadraticCurveTo(-2,-30.5,0,-33.6);c.quadraticCurveTo(2,-30.5,4.5,-33.5);c.stroke()}
 c.restore();
 f.hop=hop*f.s}
function arms(f,L_,R_){var c=X,k=f.k,s=f.s;c.save();if(f.a!=null)c.globalAlpha=f.a;c.translate(f.x,f.y);c.lineCap='round';[[-1,L_],[1,R_]].forEach(function(q){var d=q[0],hx=q[1][0],hy=q[1][1],up=hy<-24*s;
  c.strokeStyle=INK;c.lineWidth=9.4*s;c.beginPath();c.moveTo(d*14*s,-22*s);c.quadraticCurveTo(d*(up?31:23)*s,(up?-30:-20)*s,hx,hy);c.stroke();c.strokeStyle=k.b;c.lineWidth=5.6*s;c.stroke();blob(c,hx,hy,4.6*s,4.4*s,k.b,2*s)});c.restore()}
function friendTick(f,dt,tx,ty){f.blink-=dt;if(f.blink<0)f.blink=2+R()*3.5;f.mt-=dt;if(f.mt<0&&f.mood!=='smile')f.mood='smile';f.sv+=-f.sq*.22;f.sv*=.86;f.sq=clamp(f.sq+f.sv,-14,14);
 if(tx==null){tx=Math.sin(T*.6+f.ph)*.5;ty=-.2}f.look=lerp(f.look,tx,.1);f.ly=lerp(f.ly,ty,.1)}
function newFriend(k,x,y,s){return {k:KINDS[k%KINDS.length],x:x,y:y,s:s,sq:0,sv:0,mood:'smile',mt:0,blink:R()*3,ph:R()*6,look:0,ly:0}}
function bowl(x,y,r,cc,tilt,held){var c=X,q=COL[cc].c;c.save();c.translate(x,y);if(held)c.rotate(tilt);var hp=held&&tilt?.62:1;
 if(!held){c.fillStyle='rgba(110,55,60,.22)';c.beginPath();c.ellipse(0,r*.55,r*.95,r*.24,0,0,TAU);c.fill()}
 c.lineWidth=Math.max(1.6,r*.1);c.strokeStyle=INK;c.lineJoin='round';
 // heap
 c.beginPath();c.moveTo(-r*.84,-r*.16);c.quadraticCurveTo(-r*.3,-r*.94*hp,0,-r*.94*hp);c.quadraticCurveTo(r*.3,-r*.94*hp,r*.84,-r*.16);c.closePath();var gr=c.createLinearGradient(-r*.5,-r,r*.5,0);gr.addColorStop(0,rgb(q,.32));gr.addColorStop(.5,rgb(q));gr.addColorStop(1,rgb(q,-.2));c.fillStyle=gr;c.fill();c.stroke();
 for(var i=0;i<34;i++){var a=(i*.618%1)*2-1,b=(i*.377%1),hh=(1-a*a)*.62*b;c.fillStyle=i%2?rgb(q,.5,.8):rgb(q,-.3,.6);c.fillRect(a*r*.72,-r*.2-hh*r*hp,r*.05,r*.05)}
 // bowl
 c.beginPath();c.moveTo(-r,-r*.2);c.lineTo(r,-r*.2);c.bezierCurveTo(r*.95,r*.42,r*.5,r*.62,0,r*.62);c.bezierCurveTo(-r*.5,r*.62,-r*.95,r*.42,-r,-r*.2);c.closePath();gr=c.createLinearGradient(-r,0,r,0);gr.addColorStop(0,'#fffdf6');gr.addColorStop(.65,'#fbeedd');gr.addColorStop(1,'#e2c9b8');c.fillStyle=gr;c.fill();c.stroke();
 shape(c,COL[cc].s,0,r*.2,r*.24);c.fillStyle=rgb(q);c.fill();c.restore()}
function glow(x,y,r,q,a){var gr=X.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,rgb(q,.3,a));gr.addColorStop(.35,rgb(q,0,a*.42));gr.addColorStop(.7,rgb(q,-.1,a*.1));gr.addColorStop(1,rgb(q,0,0));X.fillStyle=gr;X.fillRect(x-r,y-r,r*2,r*2)}
function hand(x,y){X.save();X.translate(x,y);X.rotate(-.35);X.fillStyle='#fff';X.strokeStyle=INK;X.lineWidth=1.8;X.lineJoin='round';X.beginPath();X.moveTo(-3,0);X.quadraticCurveTo(0,-4,3,0);X.lineTo(3,10);X.quadraticCurveTo(14,10,14,18);X.lineTo(12,28);X.lineTo(-4,28);X.quadraticCurveTo(-12,20,-9,14);X.quadraticCurveTo(-6,13,-3,17);X.closePath();X.fill();X.stroke();X.restore()}
function flower(q){var e=ease(q.t),h=q.h*e,sw=calm?0:Math.sin(T*1.6+q.p)*1.6;X.strokeStyle='#4c9c62';X.lineWidth=1.5;X.beginPath();X.moveTo(q.x,q.y);X.quadraticCurveTo(q.x,q.y-h*.6,q.x+sw,q.y-h);X.stroke();blob(X,q.x+2.4,q.y-h*.4,2.6*e,1.3*e,'#5fb374');var cc=COL[q.c].c;for(var i=0;i<5;i++){var a=i*TAU/5+q.p;blob(X,q.x+sw+Math.cos(a)*2.7*e,q.y-h+Math.sin(a)*2.7*e,2.1*e,2.1*e,rgb(cc,.1))}blob(X,q.x+sw,q.y-h,1.7*e,1.7*e,'#fff0b0')}
var lm=mk(64,64),lx=lm.getContext('2d');
function light(){ // day → sunset → night, then the lanterns take over
 if(dark<.01)return;var w=Math.ceil(W/3),h=Math.ceil(H/3);if(lm.width!==w||lm.height!==h){lm.width=w;lm.height=h}
 var mix=function(a,b,c){var t=dark<.5?dark*2:(dark-.5)*2,p=dark<.5?a:b,q=dark<.5?b:c;return 'rgb('+p.map(function(v,i){return lerp(v,q[i],t)|0})+')'};
 lx.globalCompositeOperation='source-over';var s=lx.createLinearGradient(0,0,0,h);s.addColorStop(0,mix([255,255,255],[214,150,190],[66,64,138]));s.addColorStop(.7,mix([255,255,255],[255,190,150],[124,108,182]));s.addColorStop(1,mix([255,255,255],[250,205,190],[128,108,176]));lx.fillStyle=s;lx.fillRect(0,0,w,h);
 lx.globalCompositeOperation='lighter';(G.lamps?G.lamps():[]).forEach(function(l){var x=l.x/3,y=l.y/3,r=l.r/3,q=COL[l.c].c,a=l.a*clamp(dark*1.3,0,1);if(a<=0)return;
  var gr=lx.createRadialGradient(x,y,1,x,y,r);gr.addColorStop(0,'rgba(255,240,215,'+a+')');gr.addColorStop(.45,rgb(q,.2,a*.55));gr.addColorStop(1,rgb(q,0,0));lx.fillStyle=gr;lx.fillRect(0,0,w,h)});
 X.save();X.globalCompositeOperation='multiply';X.drawImage(lm,0,0,W,H);X.restore()}
var stars=[];for(var si=0;si<90;si++)stars.push([R(),R()*.62,R()*1.1+.4,R()*6]);
function lantern(x,y,s,cc,a){var c=X,q=COL[cc].c;c.save();c.globalAlpha=a;c.translate(x,y);c.scale(s,s);glow(0,0,34,q,.85);rr(c,-9,-11,18,22,6);c.fillStyle=rgb(q,.45);c.fill();c.lineWidth=1.6;c.strokeStyle=rgb(q,-.35);c.stroke();shape(c,COL[cc].s,0,0,5);c.fillStyle='#fffbe8';c.fill();c.fillStyle='#f5c65a';c.fillRect(-8,-14,16,3.4);c.fillRect(-7,10.6,14,3);c.restore()}
function draw(){
 var k=U*DPR,i,night=ease((dark-.45)/.5),sy=port?H*.12:34;w.night=night;X.setTransform(1,0,0,1,0,0);X.drawImage(back,0,0);X.setTransform(k,0,0,k,0,0);
 // sun
 X.save();X.globalAlpha=1-night;var sx=W*.17,sY=sy+dark*70,ray=calm?0:T*.05;glow(sx,sY,78,[255,225,140],.75);X.translate(sx,sY);X.rotate(ray);X.fillStyle='rgba(255,226,130,.55)';for(i=0;i<12;i++){X.rotate(TAU/12);X.beginPath();X.moveTo(-3,-20);X.lineTo(0,-29-2*Math.sin(T*2+i));X.lineTo(3,-20);X.fill()}X.restore();X.save();X.globalAlpha=1-night;blob(X,sx,sY,16.5,16.5,'#ffd85e');blob(X,sx-3,sY-3,11,11,'rgba(255,244,180,.6)');X.restore();
 X.save();X.globalAlpha=.95-.6*night;for(i=0;i<3;i++){var cx=((W*(.62+i*.33)+T*(1.3+i*.5))%(W+110))-90;X.drawImage(cloud,cx,(port?H*.07:10)+i*(port?26:13),88-i*14,40-i*6)}X.restore();
 if(G.back)G.back();
 drawSand();if(G.mid)G.mid();
 puff.forEach(function(p){X.globalAlpha=clamp(p.l,0,1);X.fillStyle=rgb(COL[p.c].c,p.k?.3:0);if(p.k){shape(X,'star',p.x,p.y,p.s*1.7);X.fill()}else{X.beginPath();X.arc(p.x,p.y,p.s*.8,0,TAU);X.fill()}});X.globalAlpha=1;
 light();
 if(night>0){X.save();X.globalAlpha=night;stars.forEach(function(s){X.fillStyle='rgba(255,250,225,'+(.55+.45*Math.sin(T*1.5+s[3]))+')';X.beginPath();X.arc(s[0]*W,s[1]*FL*.8,s[2]*.7,0,TAU);X.fill()});var mx=W*.83,my=sy+4+(1-night)*30;glow(mx,my,60,[225,225,255],.5);blob(X,mx,my,13,13,'#fff7dc');blob(X,mx-4,my-3,2.6,2.6,'rgba(220,205,190,.6)');blob(X,mx+4,my+4,1.9,1.9,'rgba(220,205,190,.6)');X.restore()} if(G.shine)G.shine();
 X.save();X.globalCompositeOperation='lighter';fire.forEach(function(p){var a=clamp(p.l,0,1)*(.55+.45*Math.sin(T*5+p.p));glow(p.x,p.y,7,[255,232,130],a)});X.restore();if(G.dock)G.dock()}

/* ---------- time ---------- */
function tick(dt){T+=dt;w.T=T;w.idle+=dt;dark+=clamp(w.darkT-dark,-dt*.45,dt*.3);w.dark=dark;G.tick(dt);step();step();w.landed=landed;
 for(var i=puff.length;i--;){var p=puff[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.k?.05:.13;p.l-=dt*(p.k?1.3:1);if(p.l<0||p.y>H){puff.splice(i,1)}}if(puff.length>400)puff.splice(0,puff.length-400);
 for(i=fire.length;i--;){p=fire[i];p.vx+=(R()-.5)*.12;p.vy+=(R()-.5)*.12;p.vx*=.96;p.vy*=.96;p.x+=p.vx;p.y+=p.vy;p.l-=dt;if(p.l<0)fire.splice(i,1)}if(fire.length>90)fire.splice(0,fire.length-90);
 if(AC){out.gain.setTargetAtTime(SB.sound?1:0,AC.currentTime,.03);hissG.gain.setTargetAtTime(w.flow*.085+Math.min(.045,landed*.0014),AC.currentTime,.05);hissF.frequency.setTargetAtTime(w.bright||2700,AC.currentTime,.1)}
 music()}
var last=0,acc=0,ms=0,active=null;
var slow=0,seen=0;function loop(t){requestAnimationFrame(loop);if(document.hidden||!W)return;if(last&&t-last<400){seen++;if(t-last>25)slow++;if(seen===50){if(slow>25&&cap>1&&DPR>1){cap=cap>1.5?1.5:1;sharp()}seen=slow=0}}var d=Math.min(.05,(t-last)/1000||0);last=t;acc+=d;var n=0,a=performance.now();while(acc>=1/60&&n<3){tick(1/60);acc-=1/60;n++}if(n===3)acc=0;if(n)draw();w.ms=ms=ms*.95+(performance.now()-a)*.05}

/* ---------- one finger at a time; a second one never breaks the first ---------- */
function xy(e){rect=cv.getBoundingClientRect();return [(e.clientX-rect.left)/U,(e.clientY-rect.top)/U]}
cv.addEventListener('pointerdown',function(e){e.preventDefault();audio();if(active!==null&&active!==e.pointerId)return;active=e.pointerId;try{cv.setPointerCapture(active)}catch(_){}var p=xy(e);w.idle=0;w.touched=true;G.down(p[0],p[1])},{passive:false});
cv.addEventListener('pointermove',function(e){if(e.pointerId!==active)return;var p=xy(e);G.move(p[0],p[1])});
function up(e){if(e.pointerId!==active)return;active=null;G.up()}cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',function(e){e.preventDefault()});
/* real buttons over the painted ones: keyboard, switch and screen-reader players get the same game */
var bt=[];w.buttons=function(L){L.forEach(function(b,i){var e=bt[i];if(!e){e=bt[i]=document.createElement('button');e.type='button';e.className='wbt';stage.appendChild(e)}
  e.onclick=function(){audio();w.idle=0;w.touched=true;b.go()};if(e.getAttribute('aria-label')!==b.label)e.setAttribute('aria-label',b.label);if(b.on!=null)e.setAttribute('aria-pressed',!!b.on);else e.removeAttribute('aria-pressed');var r=b.r*U;e.style.cssText='left:'+(b.x*U-r)+'px;top:'+(b.y*U-r)+'px;width:'+2*r+'px;height:'+2*r+'px';e.hidden=!!b.off});for(var i=L.length;i<bt.length;i++)bt[i].hidden=true};

var api={rgb:rgb,clamp:clamp,lerp:lerp,ease:ease,mk:mk,rr:rr,shape:shape,blob:blob,audio:audio,pluck:pluck,slide:slide,giggle:giggle,yay:yay,say:say,fl:fl,solid:solid,drop:drop,spark:spark,fly:fly,friend:friend,arms:arms,friendTick:friendTick,newFriend:newFriend,bowl:bowl,glow:glow,hand:hand,flower:flower,lantern:lantern,puff:puff,fire:fire,INK:INK,calm:calm,PEN:PEN,now:function(d){return AC?AC.currentTime+(d||0):0}};
for(var q in api)w[q]=api[q];
w.start=function(){size();new ResizeObserver(function(){clearTimeout(w.rz);w.rz=setTimeout(size,120)}).observe(cv);if(SB.unlocked||w.touched)audio();requestAnimationFrame(loop)};
return w};
})();
