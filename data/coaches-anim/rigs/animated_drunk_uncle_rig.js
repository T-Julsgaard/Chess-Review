(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 // asymmetric mouth: mcl/mcr = left/right corner Y (his grin is lopsided)
 var E={
  neutral:{bLY:0,bRY:-2,bLR:-2,bRR:1,sqL:.30,sqR:.22,mt:330,mb:343,mw:28,mcl:337,mcr:327},
  happy:{bLY:-3,bRY:-4,bLR:-3,bRR:2,sqL:.38,sqR:.30,mt:325,mb:349,mw:32,mcl:331,mcr:322},
  sad:{bLY:-1,bRY:-1,bLR:-8,bRR:8,sqL:.30,sqR:.30,mt:345,mb:348,mw:22,mcl:347,mcr:346},
  angry:{bLY:4,bRY:4,bLR:9,bRR:-9,sqL:.42,sqR:.42,mt:342,mb:345,mw:23,mcl:344,mcr:343},
  surprised:{bLY:-10,bRY:-11,bLR:0,bRR:0,sqL:.05,sqR:.05,mt:324,mb:352,mw:17,mcl:338,mcr:335},
  skeptical:{bLY:4,bRY:-10,bLR:6,bRR:-2,sqL:.36,sqR:.10,mt:337,mb:342,mw:25,mcl:341,mcr:331}
 };
 var PRE='u-',cur=Object.assign({},E.neutral),tgt=Object.assign({},E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),
     headrig=gid('headrig'),neckrig=gid('neckrig'),torso=gid('torso'),torsoback=gid('torsoback'),
     bodyrig=gid('bodyrig'),armL=gid('armL'),props=gid('props'),
     upperarm=gid('upperarm'),forearm=gid('forearm'),armshade=gid('armshade'),sleeve=gid('sleeve'),
     grip=gid('cangrip'),can=gid('beercan'),burpfx=gid('burpfx');
 function lerp(a,b,t){return a+(b-a)*t;}

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('u-talk');if(b)b.classList.toggle('on',talking);}

 // Can and elbow positions are offsets/points in the portrait; the arm is drawn to wherever they are.
 var REST={headX:0,headY:0,headR:0,torsoY:0,bodyR:0,canX:0,canY:0,canR:0,elX:146,elY:696};
 var AT_MOUTH={canX:-30,canY:-214,canR:32,elX:108,elY:558};
 var LAUGH={sqL:.8,sqR:.8,bLY:-3,bRY:-4,mt:322,mb:356,mw:31,mcl:329,mcr:324};
 function to(){return Object.assign.apply(Object,[{}].concat([].slice.call(arguments)));}
 var ACTS={
  sip:{duration:3600,weight:26,frames:[
   [0,{}],[.24,to(AT_MOUTH,{headY:-2,headR:-1.5,sqL:.45,sqR:.4,gazeY:2,mt:326,mb:346,mw:16,mcl:336,mcr:334})],
   [.36,to(AT_MOUTH,{canX:-38,canY:-232,canR:50,headY:-6,headR:-4,sqL:1,sqR:1,mt:326,mb:346,mw:16,mcl:336,mcr:334})],
   [.60,to(AT_MOUTH,{canX:-41,canY:-240,canR:58,headY:-7,headR:-4.5,sqL:1,sqR:1,mt:326,mb:346,mw:16,mcl:336,mcr:334})],
   [.86,{headY:1,sqL:.6,sqR:.55,mt:325,mb:352,mw:30,mcl:330,mcr:322}],[1,{}]],
   extra:function(p,q){var k=smooth((q-.34)/.05)*smooth((.62-q)/.05),g=Math.sin((q-.34)*60);p.headY+=g*1.1*k;p.canY+=g*1.1*k;}},
  burp:{duration:1900,frames:[
   [0,{}],[.16,{torsoY:-5,headY:-5,bLY:-6,bRY:-8,sqL:.05,sqR:.05,mt:337,mb:340,mw:18,mcl:338,mcr:337}],
   [.30,{torsoY:2,headY:3,headR:-2,sqL:.75,sqR:.7,bLY:-2,bRY:-3,mt:319,mb:360,mw:20,mcl:337,mcr:335}],
   [.56,{torsoY:1,headY:2,headR:-2,sqL:.75,sqR:.7,bLY:-2,bRY:-3,mt:320,mb:357,mw:19,mcl:337,mcr:335}],
   [.74,{sqL:.55,sqR:.5,mt:327,mb:347,mw:30,mcl:333,mcr:323}],[1,{}]]},
  throwCan:{duration:3300,button:'throw',frames:[
   [0,{}],[.10,{canX:-34,canY:44,canR:-24,elX:120,elY:712,headR:-1.5,gazeX:5,gazeY:-2}],
   [.17,{canX:70,canY:-120,canR:34,elX:150,elY:640,headR:2,gazeX:5,gazeY:-3,mt:322,mb:352,mw:24}],
   [.25,{canX:92,canY:-60,canR:52,elX:166,elY:690,headR:2.5,gazeX:5,gazeY:-3,mt:322,mb:352,mw:28}],
   [.42,{canX:-120,canY:230,canR:-10,elX:120,elY:790,gazeX:-4,gazeY:3.5}],
   [.54,{canX:-120,canY:230,canR:-10,elX:120,elY:790,gazeX:-4,gazeY:3.5}],
   [.74,{canX:4,canY:-16,canR:5,elX:142,elY:684,gazeY:3.5}],
   [.86,{sqL:.42,sqR:.36,mt:325,mb:350,mw:32,mcl:331,mcr:321}],[1,{}]]},
  sway:{duration:7200,weight:24,frames:[
   [0,{}],[.18,{bodyR:-1.5,headR:-2.6,headX:-3,gazeX:3,gazeY:1,sqL:.5,sqR:.45,canR:3}],
   [.42,{bodyR:1.6,headR:3,headX:4,gazeX:-3.5,gazeY:1,sqL:.62,sqR:.55,canR:-4,mt:328,mb:346}],
   [.66,{bodyR:-1.2,headR:-2.4,headX:-2,gazeX:3,gazeY:1,sqL:.55,sqR:.5,canR:3}],
   [.82,{bodyR:.5,headR:1.4,sqL:.1,sqR:.05,bLY:-5,bRY:-7,gazeX:0,gazeY:0}],[1,{}]]},
  hiccup:{duration:3600,weight:24,frames:[
   [0,{}],[.10,{sqL:.36,sqR:.3}],[.14,{torsoY:-9,headY:-9,canY:-5,canR:4,sqL:0,sqR:0,bLY:-9,bRY:-10,mt:328,mb:347,mw:12,mcl:338,mcr:336}],
   [.22,{torsoY:1,headY:2,sqL:.15,sqR:.1,bLY:-5,bRY:-6,mt:337,mb:341,mw:19,mcl:339,mcr:337}],
   [.46,{gazeX:-4,gazeY:1,sqL:.25,sqR:.2,bLY:-4,bRY:-6,mt:337,mb:341,mw:20,mcl:339,mcr:336}],
   [.50,{torsoY:-7,headY:-7,canY:-4,canR:-3,sqL:0,sqR:0,bLY:-9,bRY:-10,mt:328,mb:347,mw:12,mcl:338,mcr:336}],
   [.58,{torsoY:1,headY:2,sqL:.2,sqR:.15,bLY:-3,bRY:-4,mt:334,mb:342,mw:24,mcl:338,mcr:333}],
   [.80,{headR:-1.6,gazeX:3,sqL:.45,sqR:.4,bLY:-3,bRY:-4,mt:326,mb:349,mw:31,mcl:331,mcr:322}],[1,{}]]},
  chuckle:{duration:3000,weight:16,frames:[
   [0,{}],[.18,to(LAUGH,{headR:-1.5,headY:-2})],[.48,to(LAUGH,{headR:1.2})],[.74,to(LAUGH,{headR:-.8})],[1,{}]],
   extra:function(p,q){var k=Math.abs(Math.sin(q*Math.PI*7))*Math.pow(Math.sin(q*Math.PI),2);p.torsoY-=4*k;p.headY-=2.5*k;}},
  doze:{duration:7400,weight:10,frames:[
   [0,{}],[.22,{headY:7,headR:3,sqL:.8,sqR:.75,bLY:2,bRY:1,gazeY:3,canR:-5,canY:5}],
   [.48,{headY:14,headR:5.5,sqL:1,sqR:1,bLY:2,bRY:2,gazeY:3,canR:-14,canY:16,canX:-6,mt:333,mb:345,mw:18,mcl:338,mcr:337}],
   [.68,{headY:16,headR:6.5,sqL:1,sqR:1,bLY:2,bRY:2,gazeY:3,canR:-18,canY:20,canX:-8,mt:332,mb:347,mw:17,mcl:338,mcr:337}],
   [.74,{torsoY:-5,headY:-5,headR:-1.5,sqL:0,sqR:0,bLY:-9,bRY:-10,canY:-6,canR:3,mt:326,mb:350,mw:17,mcl:338,mcr:335}],
   [.86,{headR:-1.5,gazeX:-4,sqL:.15,sqR:.1,bLY:-3,bRY:-6}],[1,{}]]}
 };
 // ---- motion engine ----
 // Every frame is one pose: rest + owner (signature action or idle vignette) + head gestures.
 // When an owner or gesture changes, the difference to the pose on screen fades out, so nothing jumps.
 var motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
 var act=null,gestures={},carry=null,lastIdle=null,busyUntil=0;
 function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);}
 var GESTURES={
  nod:{dur:820,fn:function(p,q){p.headY+=5*Math.pow(Math.sin(q*Math.PI),2);}},
  shake:{dur:900,fn:function(p,q){p.headR+=3.2*Math.sin(q*Math.PI*4)*Math.sin(q*Math.PI);}},
  shrug:{dur:860,fn:function(p,q){var k=Math.pow(Math.sin(q*Math.PI),2);p.torsoY-=11*k;p.headY+=4*k;}}
 };
 // Keyframes list only what they change; everything else follows the current emotion and glance.
 function target(now){
  var p=Object.assign({},REST,tgt,{gazeX:tgx,gazeY:tgy});
  if(act){
   var q=Math.min(1,(now-act.start)/act.spec.duration),fr=act.spec.frames,i=1;
   while(i<fr.length-1&&q>fr[i][0])i++;
   var a=fr[i-1],b=fr[i],t=smooth((q-a[0])/(b[0]-a[0]));
   [a[1],b[1]].forEach(function(f){Object.keys(f).forEach(function(k){if(p['_'+k]===undefined)p['_'+k]=p[k];});});
   Object.keys(Object.assign({},a[1],b[1])).forEach(function(k){
    var base=p['_'+k];p[k]=lerp(a[1][k]===undefined?base:a[1][k],b[1][k]===undefined?base:b[1][k],t);});
   if(act.spec.extra)act.spec.extra(p,q);
  }
  Object.keys(gestures).forEach(function(n){GESTURES[n].fn(p,Math.min(1,(now-gestures[n])/GESTURES[n].dur));});
  return p;
 }
 function posed(now){
  var p=target(now);
  if(carry){var q=(now-carry.start)/carry.dur;if(q>=1)carry=null;else{var w=1-smooth(q);Object.keys(REST).forEach(function(k){p[k]+=carry.delta[k]*w;});}}
  return p;
 }
 function change(fn){
  var now=performance.now(),from=posed(now);fn();
  var to=target(now),delta={},far=0;Object.keys(REST).forEach(function(k){delta[k]=from[k]-to[k];far=Math.max(far,Math.abs(delta[k]));});
  carry={start:now,delta:delta,dur:300+Math.min(600,far)}; // a raised hand needs longer to come down
 }
 function mark(name,v){var b=gid(PRE+(ACTS[name].button||name));if(b)b.classList.toggle('on',v);}
 function endAct(){if(!act)return;mark(act.name,false);act=null;}
 function finishIdle(){if(act&&act.idle)change(endAct);}
 function interruptIdle(hold){finishIdle();busyUntil=performance.now()+hold;}
 function canIdle(){return !talking&&!roll&&!document.hidden&&!(motion&&motion.matches)&&performance.now()>=busyUntil;}
 function begin(name,idle){change(function(){endAct();act={name:name,spec:ACTS[name],start:performance.now(),idle:idle};});mark(name,true);if(idle)lastIdle=name;return true;}
 // A signature action always plays out; vignettes only start on a quiet coach.
 function perform(name){if(act&&!act.idle)return false;busyUntil=0;return begin(name,false);}
 function startIdle(name){if(!ACTS[name]||act||!canIdle())return false;return begin(name,true);}
 function gesture(name){interruptIdle(1100);change(function(){gestures[name]=performance.now();});}
 function nod(){gesture('nod');}
 function shake(){gesture('shake');}
 function shrug(){gesture('shrug');}
 function randomIdle(){
  if(act||!canIdle()||window.coachPointerGaze)return;
  var names=Object.keys(ACTS).filter(function(n){return ACTS[n].weight&&n!==lastIdle;});
  var r=Math.random()*names.reduce(function(sum,n){return sum+ACTS[n].weight;},0);
  for(var i=0;i<names.length;i++){r-=ACTS[names[i]].weight;if(r<0){startIdle(names[i]);break;}}
 }
 function ambient(){
  if(act||!canIdle()||window.coachPointerGaze)return;
  var dirs=['left','right','up','downleft','center','center'];
  setLook(dirs[Math.floor(Math.random()*dirs.length)]);
 }
 // Expire finished owners before drawing; a vignette also yields to speech and pointer attention.
 function advance(now){
  while(act&&now-act.start>=act.spec.duration){
   var next=act.next,start=act.start+act.spec.duration;
   endAct();
   if(next&&next.length&&!(motion&&motion.matches)){
    var name=next.shift();
    act={name:name,spec:ACTS[name],start:start,next:next};
    mark(name,true);
   }
  }
  if(act&&act.idle&&(!canIdle()||window.coachPointerGaze))finishIdle();
  Object.keys(gestures).forEach(function(n){if(now-gestures[n]>=GESTURES[n].dur)delete gestures[n];});
 }
 function f(n){return n.toFixed(1);}
 function sip(){return perform('sip');}
 function burp(){return perform('burp');}
 function throwCan(){return perform('throwCan');}
 function sway(){return startIdle('sway');}
 function hiccup(){return startIdle('hiccup');}
 function chuckle(){return startIdle('chuckle');}
 function doze(){return startIdle('doze');}

 // Tapered limb with round ends, so an upper arm and forearm of one colour join invisibly at the elbow.
 function limb(ax,ay,bx,by,ra,rb){
  var dx=bx-ax,dy=by-ay,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
  return 'M'+f(ax-uy*ra)+' '+f(ay+ux*ra)+' A'+ra+' '+ra+' 0 0 1 '+f(ax+uy*ra)+' '+f(ay-ux*ra)+' L'+f(bx+uy*rb)+' '+f(by-ux*rb)+' A'+rb+' '+rb+' 0 0 1 '+f(bx-uy*rb)+' '+f(by+ux*rb)+' Z';
 }
 // Grip and can turn about the middle of the fist; the wrist sits just left of it.
 var GRX=322,GRY=608,SHX=168,SHY=520;
 function drawArm(p){
  var r=p.canR*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  var wx=GRX+p.canX-22*c-4*s,wy=GRY+p.canY-22*s+4*c;
  var ex=p.elX,ey=p.elY,dx=ex-SHX,dy=ey-SHY;
  attr(grip,'transform','translate('+f(p.canX)+' '+f(p.canY)+') rotate('+f(p.canR)+' '+GRX+' '+GRY+')');
  attr(upperarm,'d',limb(lerp(SHX,ex,.45),lerp(SHY,ey,.45),ex,ey,27,25));
  attr(forearm,'d',limb(ex,ey,wx,wy,25,18));
  var ax=wx-ex,ay=wy-ey,n=Math.hypot(ax,ay)||1,ox=-ay/n,oy=ax/n;
  attr(armshade,'d','M'+f(ex+ax*.12+ox*16)+' '+f(ey+ay*.12+oy*16)+' L'+f(ex+ax*.7+ox*12)+' '+f(ey+ay*.7+oy*12));
  // A raised elbow points towards us, so the short sleeve foreshortens with the upper arm.
  var turn=Math.atan2(-dx,dy)*180/Math.PI,len=Math.max(.55,Math.min(1,Math.hypot(dx,dy)/165));
  attr(sleeve,'transform','translate('+SHX+' '+SHY+') rotate('+f(turn)+') scale(1 '+len.toFixed(3)+') translate(-'+SHX+' -'+SHY+')');
 }
 // The thrown can leaves the hand from its world position, so undo the grip's own transform first.
 function drawCan(p,now){
  var q=act&&act.name==='throwCan'?(now-act.start)/act.spec.duration:-1;
  if(q<.16||q>=.48){if(can.getAttribute('transform'))can.removeAttribute('transform');if(can.getAttribute('display'))can.removeAttribute('display');return;}
  if(!act.from)act.from={x:p.canX,y:p.canY,r:p.canR};
  var t=(q-.16)*act.spec.duration/1000,o=act.from,x=o.x+640*t,y=o.y-620*t+900*t*t,r=o.r+620*t;
  attr(can,'display',t>.9?'none':'inline');
  attr(can,'transform','rotate('+f(-p.canR)+' '+GRX+' '+GRY+') translate('+f(x-p.canX)+' '+f(y-p.canY)+') rotate('+f(r)+' '+GRX+' '+GRY+')');
 }
 function drawBurp(now){
  var p=act&&act.name==='burp'?(now-act.start)/act.spec.duration:0,q=(p-.24)/.6,on=q>0&&q<1;
  attr(burpfx,'opacity',on?(Math.min(1,q/.15)*(1-smooth((q-.3)/.7))).toFixed(2):'0');
  if(on)attr(burpfx,'transform','translate('+f(388+50*q)+' '+f(336-50*q)+') scale('+(.8+.8*q).toFixed(2)+')');
 }

 function apply(){
  var k=['bLY','bRY','bLR','bRR','sqL','sqR','mt','mb','mw','mcl','mcr'],i,now=performance.now();
  if(roll)roll(now);
  advance(now);
  var p=posed(now),quick=act?.3:.16;
  for(i=0;i<k.length;i++){cur[k[i]]=lerp(cur[k[i]],p[k[i]],quick);}
  var turn='rotate('+p.headR.toFixed(2)+' 340 450)',body='translate(0 '+p.torsoY.toFixed(2)+')';
  attr(headrig,'transform','translate('+p.headX.toFixed(2)+' '+p.headY.toFixed(2)+') '+turn);
  attr(neckrig,'transform','translate('+(p.headX*.5).toFixed(2)+' '+((p.headY+p.torsoY)*.5).toFixed(2)+') '+turn);
  attr(bodyrig,'transform','rotate('+p.bodyR.toFixed(2)+' 340 800)');
  attr(torso,'transform',body);attr(torsoback,'transform',body);attr(armL,'transform',body);attr(props,'transform',body);
  drawArm(p);drawCan(p,now);drawBurp(now);
  var gaze=window.coachPointerGaze;
  gx=lerp(gx,gaze?gaze.x*GX:p.gazeX,gaze?0.18:roll?0.5:0.18);gy=lerp(gy,gaze?gaze.y*GY:p.gazeY,gaze?0.18:roll?0.5:0.18);
  if(eyeL)attr(eyeL,'transform','translate('+gx.toFixed(2)+' '+gy.toFixed(2)+')');
  if(eyeR)attr(eyeR,'transform','translate('+gx.toFixed(2)+' '+gy.toFixed(2)+')');
  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(306 258) scale(1 '+sL.toFixed(3)+') translate(-306 -258)');
  attr(lidR,'transform','translate(374 258) scale(1 '+sR.toFixed(3)+') translate(-374 -258)');
  attr(bL,'transform','translate(0 '+cur.bLY.toFixed(2)+') rotate('+cur.bLR.toFixed(2)+' 306 242)');
  attr(bR,'transform','translate(0 '+cur.bRY.toFixed(2)+') rotate('+cur.bRR.toFixed(2)+' 374 242)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking&&!act){var tt=now*0.001;var o=(Math.sin(tt*15)*0.5+0.5)*(0.55+0.45*Math.sin(tt*5.7));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mcl.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mcr.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mcl.toFixed(1)+' Z');
  requestAnimationFrame(apply);
 }
 apply();
 // A quiet pause between vignettes.
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)finishIdle();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)finishIdle();});
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 (function loop(){setTimeout(function(){doBlink();loop();},2400+Math.random()*2400);})();
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 // Chain the greeting on the rig's own clock. Review's standalone sip stays short.
 function raiseCup(v){
  if(v!==false&&perform('sip'))act.next=['burp','throwCan'];
 }
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid(PRE+'cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid(PRE+'cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on(PRE+'cycle',function(){cyc?stopCycle():startCycle();});
 on('u-talk',function(){talk();});
 on('u-roll',function(){eyeRoll();});
 on('u-nod',nod);on('u-shake',shake);on('u-shrug',shrug);
 on('u-sip',sip);on('u-burp',burp);on('u-throw',throwCan);
 on('u-sway',sway);on('u-hiccup',hiccup);on('u-chuckle',chuckle);on('u-doze',doze);
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,sip:sip,burp:burp,throwCan:throwCan,
  sway:sway,hiccup:hiccup,chuckle:chuckle,doze:doze,ambient:ambient,
  startCycle:startCycle,stopCycle:stopCycle,talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;case 'sip':sip();break;case 'burp':burp();break;case 'throwCan':throwCan();break;
   case 'sway':sway();break;case 'hiccup':hiccup();break;case 'chuckle':chuckle();break;case 'doze':doze();break;
   case 'talk':talk(d.value);break;case 'look':look(d.value);break;case 'ambient':ambient();break;
   case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;}});
})();
