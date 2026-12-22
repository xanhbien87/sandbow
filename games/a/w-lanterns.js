/* Sand Lanterns — pour colored sand into the lanterns the friends hold; when all are full, night falls and they float up. World kit: sb-world.js. */
(function(){'use strict';
var R=Math.random,TAU=Math.PI*2,NEEDW=3,X,W,H,U,port,g,sh,vel,sid,FL,floorY,T=0,dark=0,SOL=255;
var friends=[],wheel=null,bars=[],round=Math.max(0,Math.min(4,SB.lvGet('lanterns',0))),state='play',st=0,sky=[],flowers=[],bowls=[],sel=1,won=0;
var P={down:false,x:0,y:0,bx:0,by:0,on:0,held:0};
var qr=/[?&]round=(\d+)/.exec(location.search);if(qr)round=+qr[1];
var w=SBW({floor:function(w){return w.port?w.H-(w.H<w.W*1.7?56:74):w.H-(w.U<2.4?52:40)},setup:setup,tick:tick,drink:function(x,c){if(R()<.05)grow(x,c)},hit:hit,back:back,mid:mid,lamps:lamps,shine:shine,dock:dock,down:down,move:move,up:up});
var rgb=w.rgb,clamp=w.clamp,lerp=w.lerp,ease=w.ease,rr=w.rr,shape=w.shape,blob=w.blob,pluck=w.pluck,slide=w.slide,giggle=w.giggle,yay=w.yay,say=w.say,fl=w.fl,solid=w.solid,drop=w.drop,spark=w.spark,fly=w.fly,friend=w.friend,bowl=w.bowl,glow=w.glow,hand=w.hand,lantern=w.lantern,INK=w.INK,COL=w.COL,PEN=w.PEN;
function setup(){
 var keep=friends.length?friends.map(function(f){return [f.fill,f.done]}):null,old=w.oldW;X=w.X;W=w.W;H=w.H;U=w.U;port=w.port;g=w.g;sh=w.sh;vel=w.vel;sid=w.sid;FL=w.FL;floorY=w.floorY;P.down=P.drag=false;P.auto=null;
 var was=state;setRound(round);if(!old||!keep)return;
 flowers.forEach(function(q){q.x=clamp(q.x*W/old,6,W-6);q.y=fl(q.x)+1});if(was!=='play')return;
 // turning the screen never loses work
 if(keep.length===friends.length)friends.forEach(function(f,i){var n=f.need*keep[i][0];for(var y=f.jb-1;y>f.jt&&n>0;y--)for(var x=f.x-f.jw;x<=f.x+f.jw;x++)if(inside(f,x,y)&&g[y*W+x]===0){g[y*W+x]=f.c;sh[y*W+x]=R()*256;n--}f.mile=keep[i][0]*10|0;f.fill=keep[i][0];if(keep[i][1]){f.done=true;f.mood='joy';f.mt=99}});
 var lf=friends.filter(function(f){return !f.done});w.darkT=.5*(1-lf.length/friends.length);if(lf[0])sel=lf[0].c;labels()}
function hit(id,x){if(id<100){var b=bars[id-1];if(b&&T-b.last>.17){b.last=T;b.w=1;pluck(b.note,.14);for(var i=0;i<3;i++)spark(b.x+R()*14-7,b.y-4,b.c)}}}
function grow(x,c){if(x<6||x>W-6||flowers.length>(port?16:26))return;for(var i=0;i<flowers.length;i++)if(Math.abs(flowers[i].x-x)<8)return;
 flowers.push({x:x,y:floorY[x]+1,c:c,t:0,h:10+R()*9,p:R()*6});pluck(COL[c].note+12,.06)}
var ROUNDS=[{n:1,c:[2],pots:[2,1,3]},{n:2,c:[1,3],pots:[1,2,3]},{n:3,c:[5,4,2],pots:[2,4,5,1],w:1},{n:3,c:[3,6,1],pots:[1,3,6,5],b:1},{n:3,c:[2,5,6],pots:[1,2,3,4,5,6],w:1,b:1}];
function setRound(r){
 round=r;state='play';st=0;w.darkT=0;g.fill(0);sid.fill(0);w.puff.length=0;w.idle=0;
 var q=ROUNDS[r]||null;if(!q&&setRound.r===r)q=setRound.q;if(!q){var cs=[1,2,3,4,5,6].sort(function(){return R()-.5});q={n:3,c:cs.slice(0,3),pots:[1,2,3,4,5,6],w:r%2,b:r%2?0:1}}
 setRound.r=r;setRound.q=q;var tight=port&&H<W*1.7,off=r%w.KINDS.length,xs=q.n===1?[.5]:q.n===2?[.29,.71]:port?[.18,.5,.82]:[.2,.5,.8];
 friends=q.c.map(function(c,i){var s=port?[0,1.75,1.3,tight?.9:1.02][q.n]:[0,1.08,1,.95][q.n];var x=Math.round(W*xs[i]),y=floorY[x]+(port?5:1);
  if(port&&q.n===3)y+=i===1?6:-26;
  var jw=Math.round(20*s),jh=Math.round((port?42:40)*s),jb=Math.round(y-62*s);
  var f=w.newFriend(off+i,x,y,s);f.c=c;f.jw=jw;f.jb=jb;f.jt=jb-jh;f.n=f.need=f.fill=f.lit=f.lift=f.mile=f.dx=0;f.done=false;f.ledge=port&&q.n===3&&i!==1;return f});
 friends.forEach(function(f){for(var y=f.jt;y<=f.jb;y++)for(var x=f.x-f.jw;x<=f.x+f.jw;x++)if(inside(f,x,y))f.need++;f.need*=.84;jarSolid(f)});
 /* squat portrait screens (tablets): no room for bars, and the wheel sits above the lanterns */
 var mt=Math.min.apply(0,friends.map(function(f){return f.jt}));wheel=q.w||(tight&&q.b)?{x:W*.5,y:port?(tight?Math.max(34,mt*.42):H*.36):52,r:port?(tight?Math.min(25,mt*.3):27):21,a:.3,v:0,cells:[]}:null;
 bars=[];if(q.b&&!tight){var bs=port?[[.24,.32,1],[.62,.25,-1],[.42,.43,1],[.8,.38,-1]]:[[.35,.2,1],[.65,.2,-1],[.35,.42,-1],[.65,.42,1]];
  bs.forEach(function(p,i){var b={x:W*p[0]|0,y:H*p[1]|0,d:p[2],c:[3,2,5,4][i],note:[67,72,76,79][i],w:0,last:0};bars.push(b);for(var x=-13;x<=13;x++)for(var y=0;y<4;y++)solid(b.x+x,b.y+x*.42*b.d+y,i+1)})}
 var pots=q.pots,cap=port?3:U<2.4?4:6;if(pots.length>cap){pots=pots.filter(function(c){return q.c.indexOf(c)>=0}).concat(pots.filter(function(c){return q.c.indexOf(c)<0})).slice(0,cap)}
 var bw=clamp(port?W/(Math.min(pots.length,3)+.35):W/(pots.length+2.5),30,port?(tight?52:71):U<2.4?62:43),rows=port&&pots.length>3?2:1,per=Math.ceil(pots.length/rows);
 if(rows===2)bw=Math.min(bw,46);
 bowls=pots.map(function(c,i){var ro=i/per|0,co=i%per,cnt=ro===0?per:pots.length-per;return {c:c,x:W/2+(co-(cnt-1)/2)*bw*1.12,y:rows===2?H-46+ro*29:H-(port?(tight?23:31):U<2.4?21:18),r:bw/2*(rows===2?.78:.86),j:0,u:0}});
 sel=q.c[0];P.bx=W/2;P.by=-20;labels();
}
function half(f,y){ // lantern outline: rounded, flared lip
 var t=(y-f.jt)/(f.jb-f.jt);if(t<.1)return f.jw*(1.06-1.6*t);if(t>.86)return f.jw*(1-Math.pow((t-.86)/.14,2)*.28);return f.jw*(.9+.1*Math.sin((t-.1)/.76*Math.PI))}
function inside(f,x,y){return y>=f.jt&&y<f.jb&&Math.abs(x-f.x)<half(f,y)-.5}
function jarSolid(f,off){for(var y=f.jt;y<=f.jb+2;y++){var h=y<=f.jb?half(f,y):f.jw*.75;for(var x=-Math.ceil(h)-2;x<=Math.ceil(h)+2;x++){var a=Math.abs(x),w=y>=f.jb||(a>=h-.5&&a<h+2);if(w){var i=y*W+f.x+x;if(off){if(g[i]===SOL)g[i]=0}else solid(f.x+x,y)}}}}
function jar(f,dt){
 if(f.done||state!=='play')return;var n=0,x,y,i,c,bad=0;
 for(y=f.jt;y<f.jb;y++){var h=half(f,y)-.5|0;for(x=f.x-h;x<=f.x+h;x++){i=y*W+x;c=g[i];if(!c||c===SOL)continue;
  if(c!==f.c){if(vel[i]===0||y>f.jt+8){g[i]=0;bad++;if(R()<.5)w.puff.push({x:x,y:f.jt-2,vx:(R()-.5)*3.4,vy:-2.1-R()*1.8,l:1.4,c:c,s:1,k:0})}}else n++}}
 if(bad){f.badT=(f.badT||0)+bad;if(T-(f.lastBad||-9)>1.1){f.lastBad=T;f.mood='giggle';f.mt=1.1;f.sv-=2.2;giggle(f.k.v);
   var b=bowls.filter(function(b){return b.c===f.c})[0];if(b)b.j=1}}
 f.n=n;f.fill=clamp(n/f.need,0,1);var m=f.fill*10|0;
 if(m>f.mile){f.mile=m;pluck([60,62,64,67,69,72,74,76,79,84][m-1]||84,.13);f.sv-=.7;if(f.mood==='smile'){f.mood='open';f.mt=.5}}
 if(f.fill>=1)finish(f)}
function finish(f){f.done=true;f.mood='joy';f.mt=99;f.sv=-5;yay(f.k.v);
 [0,4,7,12].forEach(function(s,i){pluck(COL[f.c].note+s,.15,w.now(.09*i),1.6)});for(var i=0;i<26;i++)spark(f.x+(R()-.5)*30,f.jt+R()*20,f.c,2.2);say(COL[f.c].n);
 for(var y=f.jt;y<f.jb;y++)for(var x=f.x-f.jw-1;x<=f.x+f.jw+1;x++){i=y*W+x;if(g[i]!==SOL&&inside(f,x,y)&&g[i]===0&&y>f.jt+3){g[i]=f.c;sh[i]=R()*256}}
 var left=friends.filter(function(q){return !q.done});w.darkT=.5*(1-left.length/friends.length);labels();
 if(!left.length){state='night';st=0;P.down=false}else if(sel===f.c){sel=left[0].c;setTimeout(function(){var b=bowls.filter(function(b){return b.c===left[0].c})[0];if(b&&state==='play')b.j=1},900)}}
function wheelStep(){var w=wheel;if(!w)return;var i,j,x,y,tq=0;
 w.cells.forEach(function(i){if(g[i]===SOL)g[i]=0});
 w.v=clamp(w.v*.988,-.11,.11);w.a+=w.v;w.cells=[];
 for(i=0;i<6;i++){var a=w.a+i*TAU/6,ca=Math.cos(a),sa=Math.sin(a);
  for(j=4;j<=w.r;j+=.5)for(var k=0;k<2;k++)put(w.x+ca*j-sa*k,w.y+sa*j+ca*k);
  for(j=-4;j<=4;j+=.5)put(w.x+ca*w.r-sa*j,w.y+sa*w.r+ca*j)}
 function put(x,y){x|=0;y|=0;var i=y*W+x;if(x<1||x>=W-1||g[i]===SOL)return;var c=g[i];
  if(c){for(var u=1;u<14;u++){var k=i-u*W;if(k>0&&g[k]===0){g[k]=c;sh[k]=sh[i];vel[k]=0;break}}}
  var ab=i-W;if(ab>0&&g[ab]&&g[ab]!==SOL)tq+=(x-w.x)/w.r;g[i]=SOL;sid[i]=0;w.cells.push(i)}
 w.v+=clamp(tq*.00013,-.004,.004);if(Math.abs(w.v)>.03&&R()<.02)pluck(PEN[R()*5|0]+12,.03)}
function nearest(x,m){var b=null;friends.forEach(function(f){if(!f.done&&Math.abs(f.x-x)<m&&(!b||Math.abs(f.x-x)<Math.abs(b.x-x)))b=f});return b}
function pour(){
 if(state!=='play'){P.goal=null;return}
 var q=P.goal;if(q){q.t+=1/60;if(q.f.done||q.f.fill>=q.to||q.t>(q.bad?1:5))P.goal=q=null;else{P.x=q.f.x;P.y=q.f.jt-26;w.poured=true}}
 var on=P.down||P.held>0||P.auto||P.goal;if(P.auto){if(P.auto.done){P.auto=null;on=P.down||P.held>0}else{P.x=P.auto.x;P.y=P.auto.jt-26}}if(on){w.poured=true;
  var tx=P.x,ty=P.y,f=nearest(P.x,port?(friends.length===1?60:friends.length===2?46:34):38);
  if(f){ // kind aim: near a lantern the bowl drifts over its mouth and always stays above it
   if(P.y>f.jt-26||!(wheel||bars.length)){tx=lerp(P.x,f.x,.72);ty=Math.min(ty,f.jt-24)}}
  ty=clamp(ty,16,FL-12);P.bx=lerp(P.bx,tx,.28);P.by=lerp(P.by,ty,.28);
  if(Math.abs(P.bx-tx)+Math.abs(P.by-ty)<14){P.on=Math.min(1,P.on+.12);var n=P.on*8*(f?clamp(f.need/2200,1,1.7):1);/* bigger lanterns (phones) get a wider stream, so three taps fill any of them */while(n>R()){drop(P.bx+(R()+R()-1)*3.6,P.by+3+R()*6,sel);n--}}
  if(P.held>0)P.held--;w.idle=0}
 else P.on=Math.max(0,P.on-.2)}
function pick(b,quiet){sel=b.c;w.idle=0;w.poured=false;pluck(COL[b.c].note,.17);if(!quiet)say(COL[b.c].n)}
/* the same game for keyboard, switch and screen-reader players: bowls are buttons, lanterns are buttons that fill by themselves */
function labels(){if(!w.buttons)return;w.buttons(bowls.map(function(b){return {label:SB.color(COL[b.c].n).name,x:b.x,y:b.y-b.r*.2,r:b.r+6,on:b.c===sel,off:state!=='play',go:function(){pick(b);labels()}}}).concat(friends.map(function(f){return {label:SB.t('lanFill',{c:SB.color(COL[f.c].n).inline}),x:f.x,y:(f.jt+f.jb)/2,r:f.jw+4,off:f.done||state!=='play',go:function(){P.auto=f;P.bx=f.x;P.by=f.jt-40;if(sel!==f.c){P.auto=null;P.x=f.x;P.y=f.jt-26;P.held=40}}}})))}
function down(x,y){var i,best=null;P.auto=null;P.goal=null;
 if(state!=='play'){for(i=0;i<8;i++)fly(x,y);pluck(PEN[R()*8|0]+12,.1);friends.forEach(function(f){if(Math.abs(f.x-x)<30)f.sv-=3});return}
 bowls.forEach(function(b){var d=Math.hypot(b.x-x,(b.y-y)*1.15);if(d<b.r+7&&(!best||d<best.d))best={b:b,d:d}});
 if(best){pick(best.b);labels();P.drag=true;P.x=x;P.y=y;P.bx=best.b.x;P.by=best.b.y-10;P.sx=x;P.sy=y;return}
 for(i=0;i<friends.length;i++){var f=friends[i];if(Math.abs(x-f.x)<24*f.s&&y>f.jb+4&&y<f.y+4){f.sv-=3.4;f.mood='giggle';f.mt=.9;giggle(f.k.v);if(f.done)return}}
 if(wheel&&Math.hypot(x-wheel.x,y-wheel.y)<wheel.r+4)wheel.v+=.06*(x<wheel.x?-1:1);
 bars.forEach(function(b,i){if(Math.hypot(b.x-x,b.y-y)<18)hit(i+1)});
 P.down=true;P.goal=null;P.held=26;P.x=x;P.y=y;if(P.by<0||P.on<=0){P.bx=x;P.by=y-30}}
function move(x,y){if(P.drag&&Math.hypot(x-P.sx,y-P.sy)>12){P.drag=false;P.down=true}if(P.down||P.drag){P.x=x;P.y=y}}
/* r31: one tap or a quick drag-and-drop is enough. The bowl stays over the lantern and pours a good third by itself; holding still pours as long as the finger stays */
function aim(x){var f=nearest(x,friends.length===1?W:port?(friends.length===2?46:34):54);if(!f)return false;P.goal={f:f,to:f.fill>.5?1:f.fill+.38,t:0,bad:sel!==f.c};P.held=0;return true}
function up(){var d=P.down;P.down=P.drag=false;if(d&&state==='play')aim(P.x)}

function paws(f){var up=f.lift>0,s=f.s,hy=up?(f.jb-f.y)-12:f.jb-f.y-7,a=function(d){return up?[d*24*s,hy+3*Math.sin(T*7+d)]:[d*(f.jw+2.5),hy]};w.arms(f,a(-1),a(1))}
function jarPath(f,c,y0){c.beginPath();var y,s=[];for(y=f.jt;y<=f.jb;y+=2)s.push([half(f,y)+1,y]);s.push([half(f,f.jb-.5)+1,f.jb+1]);s.forEach(function(p){c.lineTo(f.x+p[0],p[1])});for(y=s.length-1;y>=0;y--)c.lineTo(f.x-s[y][0],s[y][1]);c.closePath()}
function jarBack(f){var c=X;jarPath(f,c);var q=COL[f.c].c;c.fillStyle='rgba(255,255,255,.42)';c.fill();c.fillStyle=rgb(q,.35,f.done?.3:.4);c.fill();
 if(!f.done){c.save();c.globalAlpha=.95;var r=7.4*f.s*(1+.06*Math.sin(T*3+f.ph));shape(c,COL[f.c].s,f.x,(f.jt+f.jb)/2,r);c.fillStyle=rgb(q);c.fill();c.lineWidth=1.6;c.strokeStyle='#fff';c.stroke();c.restore()}}
function jarFront(f){var c=X,w=half(f,f.jt)+1.5,k=f.jw/20;c.save();c.lineJoin='round';
 jarPath(f,c);c.lineWidth=2.3;c.strokeStyle=INK;c.stroke();
 c.strokeStyle='rgba(255,255,255,.75)';c.lineCap='round';c.lineWidth=2.6*k;c.beginPath();for(var y=f.jt+9*k;y<f.jb-11*k;y+=2)c.lineTo(f.x-half(f,y)+4.4*k,y);c.stroke();c.beginPath();c.arc(f.x+f.jw*.62,f.jb-6*k,1.3*k,0,TAU);c.fillStyle='rgba(255,255,255,.75)';c.fill();
 rr(c,f.x-w-1,f.jt-2.5,w*2+2,4.4,2.2);c.fillStyle='#f5c65a';c.fill();c.lineWidth=1.9;c.strokeStyle=INK;c.stroke();rr(c,f.x-f.jw*.86,f.jb-.5,f.jw*1.72,4.4,2);c.fill();c.stroke();
 if(f.lid>0){var d=(1-ease(f.lid))*-26;c.globalAlpha=clamp(f.lid*2,0,1);c.translate(0,d);c.beginPath();c.moveTo(f.x-w*.86,f.jt-2);c.quadraticCurveTo(f.x-w*.7,f.jt-13*k,f.x,f.jt-14*k);c.quadraticCurveTo(f.x+w*.7,f.jt-13*k,f.x+w*.86,f.jt-2);c.closePath();c.fillStyle='#f5c65a';c.fill();c.stroke();c.beginPath();c.arc(f.x,f.jt-17.5*k,4*k,0,TAU);c.stroke()}
 c.restore()}
function back(){var i;T=w.T;flowers.forEach(w.flower);
 friends.forEach(function(f){if(!f.ledge)return;var w=33,d=f.x<W/2?0:W;X.beginPath();X.moveTo(d,f.y-1);X.lineTo(f.x+(d?-w:w)*.8,f.y-1);X.bezierCurveTo(f.x+(d?-w-9:w+9),f.y+1,f.x+(d?-w-4:w+4),f.y+18,f.x+(d?-w-14:w+14),f.y+34);X.lineTo(d,f.y+40);X.closePath();var q=X.createLinearGradient(0,f.y,0,f.y+34);q.addColorStop(0,'#fff0c8');q.addColorStop(1,'rgba(248,205,144,.0)');X.fillStyle=q;X.fill()});
 friends.forEach(function(f){friend(f);if(!f.lift)jarBack(f)});
 X.strokeStyle='#8a5f4c';X.lineWidth=1.3;if(wheel){X.beginPath();X.moveTo(wheel.x-9,-2);X.lineTo(wheel.x,wheel.y);X.lineTo(wheel.x+9,-2);X.stroke()}bars.forEach(function(b){X.beginPath();[-10,10].forEach(function(d){X.moveTo(b.x+d*.7,-2);X.lineTo(b.x+d,b.y+1+d*.42*b.d)});X.stroke()});
 if(wheel){X.save();X.translate(wheel.x,wheel.y);X.strokeStyle=INK;X.lineWidth=6;X.lineCap='round';X.rotate(wheel.a);for(i=0;i<6;i++){X.save();X.rotate(i*TAU/6);X.strokeStyle=INK;X.lineWidth=5;X.beginPath();X.moveTo(3,1);X.lineTo(wheel.r,1);X.moveTo(wheel.r,-5);X.lineTo(wheel.r,5);X.stroke();X.strokeStyle=rgb(COL[i%6+1].c,.12);X.lineWidth=2.6;X.stroke();X.restore()}blob(X,0,0,6,6,'#f5c65a',2);X.restore()}
 bars.forEach(function(b){X.save();X.translate(b.x,b.y+1.5);X.rotate(Math.atan(.42*b.d)+Math.sin(T*40)*.07*b.w);rr(X,-15,-2.8,30,6.6,3.2);X.fillStyle=rgb(COL[b.c].c,.12+.4*b.w);X.fill();X.lineWidth=1.9;X.strokeStyle=INK;X.stroke();X.fillStyle='rgba(255,255,255,.55)';X.fillRect(-11,-1.4,22,1.3);X.restore()});
 if(P.on>.3&&state==='play'){var bx=P.bx|0,yy=P.by+6|0;while(yy<H-1&&(g[yy*W+bx]===0||vel[yy*W+bx]>1)&&yy<floorY[clamp(bx,0,W-1)])yy++;var st2=clamp(1-Math.abs(P.bx-(P.px||P.bx))*.8,0,1);if(yy-P.by>10&&st2>0){var rb=COL[sel].c,gr=X.createLinearGradient(P.bx-3.6,0,P.bx+3.6,0);gr.addColorStop(0,rgb(rb,.25,0));gr.addColorStop(.35,rgb(rb,.12,.8*st2));gr.addColorStop(.7,rgb(rb,-.08,.8*st2));gr.addColorStop(1,rgb(rb,-.1,0));X.fillStyle=gr;X.fillRect(P.bx-3.6,P.by+2,7.2,yy-P.by-1)}}P.px=P.bx;
}
function mid(){friends.forEach(function(f){if(f.lift<=0)jarFront(f);paws(f)})}
function lamps(){return friends.filter(function(f){return f.lit>0}).map(function(f){return {x:f.x,y:f.jb+4,r:(56+2*Math.sin(T*3+f.ph))*f.s,c:f.c,a:f.lit*clamp(1-f.lift/(50*f.s),0,1)}})}
function shine(){if(w.night>0)sky.forEach(function(s,i){lantern(s.x*W+Math.sin(T*.5+i)*3,s.y*H+Math.sin(T*.8+i*2)*2,.34,s.c,w.night*.95)});
 X.save();X.globalCompositeOperation='lighter';friends.forEach(function(f){if(f.lit>0&&!f.lift)glow(f.x,(f.jt+f.jb)/2,58*f.s,COL[f.c].c,.55*dark*dark*f.lit)});X.restore();
 friends.forEach(function(f){if(f.lift>0)lantern(f.x+f.dx,(f.jt+f.jb)/2-f.lift,lerp(1.75*f.s,.42,ease(f.lift/(H*.8))),f.c,1)})}
function dock(){var i;
 var hide=ease(state==='play'?0:st*1.5);if(hide<1){X.save();X.translate(0,hide*90);bowls.forEach(function(b){var on=b.c===sel&&(P.down||P.held>0||P.auto||P.goal||P.drag),up=b.c===sel?1:0,y=b.y-b.u*3.4-Math.abs(Math.sin(b.j*9))*b.j*7;
   if(b.c===sel){X.fillStyle='rgba(255,255,255,'+(.5+.12*Math.sin(T*4))+')';X.beginPath();X.ellipse(b.x,b.y-b.r*.1,b.r*1.17,b.r*1.08,0,0,TAU);X.fill()}
   if(on){X.globalAlpha=.32;bowl(b.x,b.y,b.r,b.c,0);X.globalAlpha=1}else bowl(b.x,y,b.r*(1+.04*b.u),b.c,0)});X.restore()}
 if(state==='play'&&(P.down||P.held>0||P.auto||P.goal||P.drag||P.on>0))bowl(P.bx+10,P.by-7,port?17:15,sel,P.drag?0:-.85*Math.max(.35,P.on),true);
 // quiet help: a ghost hand shows the move, never a text
 var wt=w.touched?(w.poured?5:2.2):1.6;if(state==='play'&&w.idle>wt){var tg=friends.filter(function(f){return !f.done})[0],sb=tg&&bowls.filter(function(b){return b.c===tg.c})[0];if(tg&&sb){var ph=((w.idle-wt)%3.4)/3.4,e=ease(ph/.45),hx=lerp(sb.x,tg.x,e),hy=lerp(sb.y,tg.jt-20,e),al=clamp(ph*8,0,1)*clamp((1-ph)*5,0,1)*.95;X.save();X.globalAlpha=al;bowl(hx+10,hy-7,14,tg.c,ph>.45?-1.05*ease((ph-.45)*7):0,true);
   if(ph>.5)for(i=0;i<16;i++){X.fillStyle=rgb(COL[tg.c].c);X.beginPath();X.arc(hx+Math.sin(i*7)*3,hy+((T*60+i*4)%24),.9,0,TAU);X.fill()}hand(hx+4,hy+6);X.restore();if(sel!==tg.c)sb.j=Math.max(sb.j,.0)}}
}
function tick(dt){T=w.T;dark=w.dark;st+=dt;pour();wheelStep();var on=P.down||P.held>0||P.auto||P.goal;
 friends.forEach(function(f){jar(f,dt);w.friendTick(f,dt,on?clamp((P.bx-f.x)/50,-1,1):null,-1);f.party=state==='night';f.lit=f.done?Math.min(1,f.lit+dt*1.4):0;f.lid=f.done?Math.min(1,(f.lid||0)+dt*2.6):0});
 bowls.forEach(function(b){b.u=lerp(b.u||0,b.c===sel?1:0,.2);b.j=Math.max(0,b.j-dt*.9)});bars.forEach(function(b){b.w*=.92});
 flowers.forEach(function(q){q.t+=dt*1.3});
 if(state==='night'){w.darkT=1;if(st>1.2&&R()<.1)fly(R()*W,FL-R()*FL*.7);
  if(st>1.6&&!st.x&&!friends.sung){friends.sung=1;[60,64,67,72,67,72,76,79].forEach(function(n,i){pluck(n,.15,w.now(i*.24),2)})}
  if(st>6){state='rise';st=0;friends.forEach(function(f){jarSolid(f,true);for(var y=f.jt;y<=f.jb+1;y++)for(var x=f.x-f.jw-3;x<=f.x+f.jw+3;x++)g[y*W+x]=0;f.lift=.01});slide(300,900,1.6,.05)}}
 if(state==='rise'){friends.forEach(function(f,i){var t=Math.max(0,st-i*.5);f.lift=Math.max(.01,ease(t/5)*H*.95);f.dx=Math.sin(t*1.3+i)*9});if(R()<.05)fly(R()*W,R()*FL);
  if(st>5.6&&state==='rise'){friends.forEach(function(f){sky.push({x:.08+R()*.84,y:.05+R()*(port?.34:.38),c:f.c})});if(sky.length>30)sky.splice(0,sky.length-30);finale()}}
 w.flow=P.on*(on?1:0);var f=nearest(P.bx,20);w.bright=2300+(f?f.fill*2600:400)}
/* one night = one win; every third night the engine's win card (sticker, other games) comes in, the others flow straight on */
function finale(){state='rest';st=0;w.fire.length=0;var nx=function(){setRound(round+1)};SB.lvSet('lanterns',Math.min(round+1,4));
 if(++won%NEEDW)return SB.say(SB.t('lanDone'),false),setTimeout(nx,1500);
 SB.win({msg:SB.t('lanDone'),emoji:'🏮',again:function(){setRound(round)},next:nx})}
SB.hintTarget=function(){return null};   // this game shows its own ghost hand
w.start();
window.__SL={get s(){return {state:state,round:round,dark:dark,ms:w.ms,W:W,H:H,U:U,sel:sel,fr:friends.map(function(f){return {c:f.c,fill:+f.fill.toFixed(2),done:f.done,x:f.x*U,y:(f.jt-24)*U}}),bowls:bowls.map(function(b){return {c:b.c,x:b.x*U,y:b.y*U,r:b.r*U}}),flowers:flowers.length,sky:sky.length}}};
})();
