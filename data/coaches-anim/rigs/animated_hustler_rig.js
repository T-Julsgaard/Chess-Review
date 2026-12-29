(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 // asymmetric mouth: mcl/mcr = left/right corner Y (the smirk)
 var E={
  neutral:{bLY:0,bRY:-6,bLR:0,bRR:-3,sqL:.14,sqR:.20,mt:324,mb:330,mw:26,mcl:330,mcr:320},
  happy:{bLY:-3,bRY:-7,bLR:-2,bRR:-4,sqL:.06,sqR:.10,mt:319,mb:333,mw:30,mcl:323,mcr:317},
  sad:{bLY:-1,bRY:-1,bLR:-9,bRR:9,sqL:.16,sqR:.16,mt:333,mb:336,mw:21,mcl:335,mcr:335},
  angry:{bLY:5,bRY:5,bLR:11,bRR:-11,sqL:.34,sqR:.34,mt:330,mb:333,mw:22,mcl:332,mcr:331},
  surprised:{bLY:-11,bRY:-13,bLR:0,bRR:0,sqL:0,sqR:0,mt:313,mb:340,mw:18,mcl:327,mcr:324},
  skeptical:{bLY:6,bRY:-13,bLR:6,bRR:-2,sqL:.30,sqR:.04,mt:326,mb:331,mw:24,mcl:330,mcr:321}
 };
 var PRE='h-',cur=Object.assign({},E.neutral),tgt=Object.assign({},E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),
     headrig=gid('headrig'),neckrig=gid('neckrig'),torso=gid('torso'),torsoback=gid('torsoback'),armB=gid('armB'),
     clock=gid('clockgroup'),plungerL=gid('plungerL'),plungerR=gid('plungerR'),
     armA1=gid('armA1'),armA2=gid('armA2'),foldA=gid('foldA'),handA=gid('handA'),cuffA=gid('cuffA'),
     shadesEl=gid('shades'),tpick=gid('toothpick');
 function lerp(a,b,t){return a+(b-a)*t;}

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('h-talk');if(b)b.classList.toggle('on',talking);}

 // Hand offset from its place on the clock, elbow point, plunger travel, sunglasses drop, toothpick side.
 var REST={headX:0,headY:0,headR:0,torsoY:0,hX:0,hY:0,hR:0,eX:138,eY:696,plL:9,plR:0,clY:0,shY:0,shR:0,pick:0};
 var SMIRK={bLY:-2,bRY:-9,bLR:-1,bRR:-4,sqL:.3,sqR:.34,mt:319,mb:333,mw:30,mcl:326,mcr:315};
 function to(){return Object.assign.apply(Object,[{}].concat([].slice.call(arguments)));}
 var ACTS={
  pressClock:{duration:4200,weight:30,frames:[
   [0,{}],[.10,{gazeX:-2,gazeY:3.5}],[.19,{hX:46,hY:-56,hR:-12,eX:146,eY:676,gazeX:0,gazeY:3.5,headY:-2}],
   [.26,{hX:92,hY:-46,hR:-8,eX:168,eY:680,gazeX:2,gazeY:3.5,headY:-2}],
   [.29,{hX:94,hY:-7,hR:0,eX:172,eY:694,plL:0,plR:9,clY:2,headY:2,gazeX:2,gazeY:3.5}],
   [.33,{hX:94,hY:-7,eX:172,eY:694,plL:0,plR:9,gazeX:2,gazeY:3.5}],
   [.43,{hX:48,hY:-58,hR:-12,eX:148,eY:676,plL:0,plR:9,gazeX:0,gazeY:3.5}],
   [.50,{hX:0,hY:-44,hR:-8,eX:136,eY:682,plL:0,plR:9,gazeX:-2,gazeY:3.5}],
   [.53,{hY:0,clY:2,headY:2,gazeX:-2,gazeY:3.5}],[.57,{gazeX:-2,gazeY:3}],
   [.68,to(SMIRK,{headR:-1.6,gazeX:0,gazeY:0})],[.86,to(SMIRK,{headR:-1.6,gazeX:0,gazeY:0})],[1,{}]]},
  shades:{duration:5200,weight:24,frames:[
   [0,{}],[.09,{headY:-5,headR:-1,gazeX:0,gazeY:-3.5}],[.15,{headY:7,shY:79,gazeX:0,gazeY:0,mt:324,mb:329}],
   [.19,{headY:3,shY:74,mt:324,mb:329}],[.23,{headY:4,shY:79,mt:324,mb:329}],
   [.36,to(SMIRK,{headR:-2.8,headX:-3,shY:79,gazeX:0,gazeY:0})],[.52,to(SMIRK,{headR:2.4,headX:3,shY:79,gazeX:0,gazeY:0})],
   [.68,to(SMIRK,{headR:0,headY:6,shY:80,gazeX:0,gazeY:0})],[.76,to(SMIRK,{headY:-7,headR:-1.5,shY:-6,gazeX:0,gazeY:0})],
   [.82,to(SMIRK,{headY:1,shY:2,gazeX:0,gazeY:0})],[1,{}]]},
  chew:{duration:4600,weight:28,frames:[
   [0,{}],[.10,{gazeX:3,gazeY:1,mt:323,mb:332}],[.30,{pick:1,gazeX:-4,gazeY:1,headR:-1.4,mt:322,mb:334,mcl:324,mcr:324}],
   [.56,{pick:1,gazeX:-4,gazeY:0,headR:-1.4,mcl:321,mcr:328,sqL:.3,sqR:.3}],
   [.80,{pick:0,gazeX:2,gazeY:0,headR:1.2,mt:322,mb:333}],[1,{}]],
   extra:function(p,q){var k=Math.pow(Math.sin(q*Math.PI),2);p.mb+=1.6*k*Math.sin(q*44);p.mcr-=1.2*k*Math.sin(q*44);}},
  wink:{duration:2000,weight:18,frames:[
   [0,{}],[.22,to(SMIRK,{headR:-1.2,sqL:.1,sqR:.14})],[.36,to(SMIRK,{headR:-2.4,sqL:.1,sqR:1,bRY:1})],
   [.56,to(SMIRK,{headR:-2.4,sqL:.1,sqR:1,bRY:1})],[.72,to(SMIRK,{headR:-1,sqL:.1,sqR:.14})],[1,{}]]}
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
  if(act&&now-act.start>=act.spec.duration)endAct();
  else if(act&&act.idle&&(!canIdle()||window.coachPointerGaze))finishIdle();
  Object.keys(gestures).forEach(function(n){if(now-gestures[n]>=GESTURES[n].dur)delete gestures[n];});
 }
 function f(n){return n.toFixed(1);}
 function pressClock(){return startIdle('pressClock');}
 function shades(){return startIdle('shades');}
 function chew(){return startIdle('chew');}
 function wink(){return startIdle('wink');}

 // Tapered limb with round ends, so an upper arm and forearm of one colour join invisibly at the elbow.
 function limb(ax,ay,bx,by,ra,rb){
  var dx=bx-ax,dy=by-ay,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
  return 'M'+f(ax-uy*ra)+' '+f(ay+ux*ra)+' A'+ra+' '+ra+' 0 0 1 '+f(ax+uy*ra)+' '+f(ay-ux*ra)+' L'+f(bx+uy*rb)+' '+f(by-ux*rb)+' A'+rb+' '+rb+' 0 0 1 '+f(bx-uy*rb)+' '+f(by+ux*rb)+' Z';
 }
 // The shoulder follows a shrug while the hand stays planted on the clock.
 function drawArm(p){
  var wx=226+p.hX,wy=612+p.hY+p.clY,ex=p.eX,ey=p.eY,dx=wx-ex,dy=wy-ey,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
  attr(armA1,'d',limb(180,508+p.torsoY,ex,ey,41,32));
  attr(armA2,'d',limb(ex,ey,wx-ux*20,wy-uy*20,32,22));
  attr(foldA,'d','M'+f(ex+30)+' '+f(ey-10)+' Q'+f(ex+12)+' '+f(ey-16)+' '+f(ex)+' '+f(ey-2));
  attr(cuffA,'d','M'+f(wx-ux*22)+' '+f(wy-uy*22)+' L'+f(wx-ux*8)+' '+f(wy-uy*8));
  attr(handA,'transform','translate('+f(wx)+' '+f(wy)+') rotate('+f(p.hR)+')');
 }

 var tapShown=null;
 function apply(){
  var k=['bLY','bRY','bLR','bRR','sqL','sqR','mt','mb','mw','mcl','mcr'],i,now=performance.now();
  if(roll)roll(now);
  advance(now);
  var p=posed(now),quick=act?.3:.16;
  for(i=0;i<k.length;i++){cur[k[i]]=lerp(cur[k[i]],p[k[i]],quick);}
  var turn='rotate('+p.headR.toFixed(2)+' 340 440)',body='translate(0 '+p.torsoY.toFixed(2)+')';
  attr(headrig,'transform','translate('+p.headX.toFixed(2)+' '+p.headY.toFixed(2)+') '+turn);
  attr(neckrig,'transform','translate('+(p.headX*.5).toFixed(2)+' '+((p.headY+p.torsoY)*.5).toFixed(2)+') '+turn);
  attr(torso,'transform',body);attr(torsoback,'transform',body);attr(armB,'transform',body);
  attr(clock,'transform','translate(0 '+p.clY.toFixed(2)+')');
  attr(plungerL,'transform','translate(0 '+p.plL.toFixed(2)+')');attr(plungerR,'transform','translate(0 '+p.plR.toFixed(2)+')');
  attr(shadesEl,'transform','translate(0 '+p.shY.toFixed(2)+')');
  drawArm(p);
  // The drumming fingers rest while the hand is off the clock.
  var drum=tapping&&!(act&&act.name==='pressClock');
  if(drum!==tapShown){tapShown=drum;FINGERS.forEach(function(id){var el=gid(id);if(el)el.classList.toggle('tapping',drum);});}
  var gaze=window.coachPointerGaze;
  gx=lerp(gx,gaze?gaze.x*GX:p.gazeX,gaze?0.18:roll?0.5:0.18);gy=lerp(gy,gaze?gaze.y*GY:p.gazeY,gaze?0.18:roll?0.5:0.18);
  if(eyeL)attr(eyeL,'transform','translate('+gx.toFixed(2)+' '+gy.toFixed(2)+')');
  if(eyeR)attr(eyeR,'transform','translate('+gx.toFixed(2)+' '+gy.toFixed(2)+')');
  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(306 256) scale(1 '+sL.toFixed(3)+') translate(-306 -256)');
  attr(lidR,'transform','translate(374 256) scale(1 '+sR.toFixed(3)+') translate(-374 -256)');
  attr(bL,'transform','translate(0 '+cur.bLY.toFixed(2)+') rotate('+cur.bLR.toFixed(2)+' 306 242)');
  attr(bR,'transform','translate(0 '+cur.bRY.toFixed(2)+') rotate('+cur.bRR.toFixed(2)+' 374 242)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking&&!act){var tt=now*0.001;var o=(Math.sin(tt*15)*0.5+0.5)*(0.55+0.45*Math.sin(tt*5.7));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mcl.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mcr.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mcl.toFixed(1)+' Z');
  // Toothpick follows the right mouth corner and dips as the mouth opens; "pick" rolls it to the left one.
  var open=Math.max(0,(mb-mt)-6),ang=Math.min(14,open*0.7),px=lerp(x1-1,x0+1,p.pick),py=lerp(cur.mcr,cur.mcl,p.pick)+4*p.pick*(1-p.pick);
  attr(tpick,'transform','translate('+(px-366).toFixed(1)+' '+(py-320).toFixed(1)+') rotate('+lerp(ang,-150-ang,p.pick).toFixed(1)+' 366 320)');
  requestAnimationFrame(apply);
 }
 // impatient finger-roll on the clock (tap tap tap), on by default
 var FINGERS=['f1','f2','f3','f4'],tapping=true;
 function tap(v){tapping=(v===undefined)?!tapping:!!v;var b=gid('h-tap');if(b)b.classList.toggle('on',tapping);}
 tap(true);
 apply();
 // A quiet pause between vignettes.
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)finishIdle();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)finishIdle();});
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 (function loop(){setTimeout(function(){doBlink();loop();},2600+Math.random()*2400);})();
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 // His greeting is a look over the top of his sunglasses.
 function raiseCup(v){if(v!==false)perform('shades');}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid(PRE+'cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid(PRE+'cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on(PRE+'cycle',function(){cyc?stopCycle():startCycle();});
 on('h-talk',function(){talk();});
 on('h-roll',function(){eyeRoll();});
 on('h-nod',nod);on('h-shake',shake);on('h-shrug',shrug);
 on('h-tap',function(){tap();});
 on('h-pressClock',pressClock);on('h-shades',shades);on('h-chew',chew);on('h-wink',wink);
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,tap:tap,startCycle:startCycle,stopCycle:stopCycle,
  pressClock:pressClock,shades:shades,chew:chew,wink:wink,ambient:ambient,
  talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;case 'tap':tap(d.value);break;case 'talk':talk(d.value);break;case 'look':look(d.value);break;
   case 'pressClock':pressClock();break;case 'shades':shades();break;case 'chew':chew();break;case 'wink':wink();break;case 'ambient':ambient();break;
   case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;}});
})();
