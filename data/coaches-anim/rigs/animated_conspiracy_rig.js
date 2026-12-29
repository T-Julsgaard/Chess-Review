(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 var E={
  neutral:{bLY:-5,bRY:-10,bLR:7,bRR:-9,sqL:0,sqR:0,mc:332,mt:329,mb:338,mw:24},
  happy:{bLY:-7,bRY:-8,bLR:2,bRR:-3,sqL:.10,sqR:.08,mc:328,mt:330,mb:342,mw:27},
  sad:{bLY:-3,bRY:-3,bLR:-9,bRR:9,sqL:.16,sqR:.16,mc:342,mt:333,mb:342,mw:20},
  angry:{bLY:5,bRY:5,bLR:12,bRR:-12,sqL:.30,sqR:.30,mc:340,mt:332,mb:341,mw:21},
  surprised:{bLY:-12,bRY:-13,bLR:0,bRR:0,sqL:0,sqR:0,mc:333,mt:321,mb:348,mw:15},
  skeptical:{bLY:4,bRY:-12,bLR:7,bRR:-3,sqL:.26,sqR:.02,mc:335,mt:331,mb:340,mw:22}
 };
 var PRE='ct-',cur=Object.assign({},E.neutral),tgt=Object.assign({},E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),
     headrig=gid('headrig'),neckrig=gid('neckrig'),torso=gid('torso'),torsoback=gid('torsoback'),
     bodyrig=gid('bodyrig'),arms=gid('arms'),threadg=gid('threadgroup'),hat=gid('foilhat');
 function lerp(a,b,t){return a+(b-a)*t;}

 // ---- gaze (snappier than the calm coaches) ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=6,GY=4,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){dart(false);interruptIdle(1800);setLook(dir);}
 function eyeRoll(){dart(false);interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('ct-talk');if(b)b.classList.toggle('on',talking);}

 // ---- nervous darting eyes (his ambient default) ----
 var dartOn=true;
 function dart(v){dartOn=(v===undefined)?!dartOn:!!v;var b=gid('ct-dart');if(b)b.classList.toggle('on',dartOn);}
 (function dartLoop(){
  setTimeout(function(){
   if(dartOn&&!act&&!roll){
    var dirs=[[1,0],[-1,0],[1,-1],[-1,-1],[0,-1],[1,.6],[-1,.6],[.4,-1]];
    var d=dirs[Math.floor(Math.random()*dirs.length)];
    tgx=d[0]*GX;tgy=d[1]*GY;
    if(Math.random()<.35){setTimeout(function(){if(dartOn&&!act&&!roll){tgx=-tgx;tgy=tgy*.5;}},200+Math.random()*200);}
   }
   dartLoop();
  },800+Math.random()*1800);
 })();

 // Wrist (aX,aY), hand angle and elbow of the arm on the viewer's left (a) and right (b).
 var REST={headX:0,headY:0,headR:0,torsoY:0,bodyR:0,hatY:0,hatR:0,
  aX:238,aY:900,aR:0,aEX:144,aEY:700,bX:442,bY:900,bR:0,bEX:536,bEY:700};
 var HANDS_UP={aX:238,aY:640,aEX:138,aEY:716,bX:442,bY:640,bEX:542,bEY:716};
 var WIDE={bLY:-11,bRY:-13,bLR:2,bRR:-3,sqL:0,sqR:0};
 var AT_HAT={aX:224,aY:256,aR:8,aEX:92,aEY:420};
 function to(){return Object.assign.apply(Object,[{}].concat([].slice.call(arguments)));}
 var ACTS={
  findThread:{duration:4400,button:'thread',frames:[
   [0,{}],[.22,to(HANDS_UP,WIDE,{headY:4,headR:1.5,gazeX:0,gazeY:4,mc:333,mt:328,mb:343,mw:15})],
   [.40,to(HANDS_UP,WIDE,{headY:6,headR:-1.5,gazeX:-4,gazeY:4,mc:333,mt:326,mb:345,mw:15})],
   [.54,to(HANDS_UP,WIDE,{headY:6,headR:1.5,gazeX:4,gazeY:4,mc:333,mt:326,mb:345,mw:15})],
   [.62,to(HANDS_UP,WIDE,{headY:-2,gazeX:0,gazeY:-.5,mc:333,mt:323,mb:349,mw:16})],
   [.76,to(HANDS_UP,WIDE,{headY:-2,gazeX:0,gazeY:-.5,mc:333,mt:323,mb:349,mw:16})],[1,{}]],
   extra:function(p,q){var k=smooth((q-.16)/.1)*smooth((.82-q)/.1),s=Math.sin(q*190)*1.5*k;p.aX+=s;p.bX+=s;p.aY+=s*.6;p.bY+=s*.6;}},
  lookout:{duration:5600,weight:32,frames:[
   [0,{}],[.10,{gazeX:-6,gazeY:0,sqL:.24,sqR:.24}],[.20,{headX:-6,headR:-2.6,bodyR:-.8,gazeX:-6,gazeY:0,sqL:.24,sqR:.24}],
   [.38,{headX:-6,headR:-2.6,bodyR:-.8,gazeX:-6,gazeY:0,sqL:.24,sqR:.24}],[.46,{headX:-2,gazeX:6,gazeY:0,sqL:0,sqR:0,bLY:-9,bRY:-11}],
   [.56,{headX:6,headR:2.8,bodyR:.8,gazeX:6,gazeY:0,sqL:.24,sqR:.24}],[.74,{headX:6,headR:2.8,bodyR:.8,gazeX:6,gazeY:0,sqL:.24,sqR:.24}],
   [.86,{headY:3,gazeX:0,gazeY:0,sqL:.3,sqR:.3,bLY:1,bRY:1,bLR:8,bRR:-8}],[1,{}]]},
  fixHat:{duration:5200,weight:26,frames:[
   [0,{}],[.10,{gazeX:-2,gazeY:-4,bLY:-9,bRY:-12}],
   [.22,{aX:128,aY:470,aR:-12,aEX:88,aEY:600,gazeX:-3,gazeY:-4,bLY:-9,bRY:-12}],
   [.36,to(AT_HAT,{gazeX:-2,gazeY:-4,bLY:-9,bRY:-12,mw:18})],
   [.46,to(AT_HAT,{aX:228,aY:252,aR:12,hatR:3.5,hatY:-4,gazeX:-1,gazeY:-4,bLY:-9,bRY:-12,mw:18})],
   [.56,to(AT_HAT,{aX:222,aY:260,aR:5,hatR:-3,hatY:1,gazeX:-1,gazeY:-4,bLY:-9,bRY:-12,mw:18})],
   [.66,to(AT_HAT,{gazeX:0,gazeY:0,sqL:.3,sqR:.3,bLY:-2,bRY:-4,mc:329,mb:339})],
   [.80,{aX:128,aY:470,aR:-12,aEX:88,aEY:600,sqL:.2,sqR:.2,mc:329,mb:339}],[1,{}]]},
  whisper:{duration:5400,weight:24,frames:[
   [0,{}],[.10,{gazeX:-6,gazeY:0}],[.18,{gazeX:6,gazeY:0}],
   [.30,{headX:7,headY:9,headR:3.2,bodyR:1.2,gazeX:-3,gazeY:0,sqL:.3,sqR:.18,bLY:1,bRY:-9,mw:16}],
   [.74,{headX:7,headY:9,headR:3.2,bodyR:1.2,gazeX:-3,gazeY:0,sqL:.3,sqR:.18,bLY:1,bRY:-9,mw:16}],
   [.84,{headY:-2,gazeX:0,gazeY:0,sqL:0,sqR:0,bLY:-10,bRY:-12}],[1,{}]],
   extra:function(p,q){var k=smooth((q-.28)/.05)*smooth((.76-q)/.05),o=(.5+.5*Math.sin(q*80))*(.65+.35*Math.sin(q*31));p.mt-=5*o*k;p.mb+=11*o*k;}},
  twitch:{duration:2800,weight:18,frames:[
   [0,{}],[.20,{gazeX:0,gazeY:0,mw:20}],[.78,{gazeX:0,gazeY:0,mw:20}],[1,{}]],
   extra:function(p,q){var k=smooth((q-.2)/.06)*smooth((.74-q)/.06),n=Math.pow(Math.max(0,Math.sin(q*46)),3)*k;p.sqR=Math.max(p.sqR,.75*n);p.bRY+=5*n;p.headR+=1.1*Math.sin(q*92)*k*n;}}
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
 function findThread(){return perform('findThread');}
 function lookout(){return startIdle('lookout');}
 function fixHat(){return startIdle('fixHat');}
 function whisper(){return startIdle('whisper');}
 function twitch(){return startIdle('twitch');}

 // Tapered limb with round ends, so an upper arm and forearm of one colour join invisibly at the elbow.
 function limb(ax,ay,bx,by,ra,rb){
  var dx=bx-ax,dy=by-ay,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
  return 'M'+f(ax-uy*ra)+' '+f(ay+ux*ra)+' A'+ra+' '+ra+' 0 0 1 '+f(ax+uy*ra)+' '+f(ay-ux*ra)+' L'+f(bx+uy*rb)+' '+f(by-ux*rb)+' A'+rb+' '+rb+' 0 0 1 '+f(bx-uy*rb)+' '+f(by+ux*rb)+' Z';
 }
 function drawArm(n,sx,sy,ex,ey,wx,wy,r){
  var dx=wx-ex,dy=wy-ey,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,side=n==='A'?1:-1;
  attr(gid('arm'+n+'1'),'d',limb(sx,sy,ex,ey,41,32));
  attr(gid('arm'+n+'2'),'d',limb(ex,ey,wx-ux*20,wy-uy*20,32,23));
  attr(gid('cuff'+n),'d','M'+f(wx-ux*20)+' '+f(wy-uy*20)+' L'+f(wx-ux*3)+' '+f(wy-uy*3));
  attr(gid('fold'+n),'d','M'+f(ex+side*30)+' '+f(ey-12)+' Q'+f(ex+side*10)+' '+f(ey-16)+' '+f(ex)+' '+f(ey-2));
  // A raised hand stays half upright; a lowered one lines up with its forearm.
  var turn=Math.atan2(dx,-dy)*180/Math.PI;turn*=.5+.5*smooth((Math.abs(turn)-60)/80);
  if(act&&act.name==='findThread')turn=side*26; // keep the pinch on the web all the way up from below the frame
  attr(gid('hand'+n),'transform','translate('+f(wx)+' '+f(wy)+') rotate('+f(turn+r)+')');
 }

 function apply(){
  var k=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'],i,now=performance.now();
  if(roll)roll(now);
  advance(now);
  var p=posed(now),quick=act?.32:.16;
  for(i=0;i<k.length;i++){cur[k[i]]=lerp(cur[k[i]],p[k[i]],quick);}
  var turn='rotate('+p.headR.toFixed(2)+' 340 430)',body='translate(0 '+p.torsoY.toFixed(2)+')';
  attr(headrig,'transform','translate('+p.headX.toFixed(2)+' '+p.headY.toFixed(2)+') '+turn);
  attr(neckrig,'transform','translate('+(p.headX*.5).toFixed(2)+' '+((p.headY+p.torsoY)*.5).toFixed(2)+') '+turn);
  attr(bodyrig,'transform','rotate('+p.bodyR.toFixed(2)+' 340 800)');
  attr(torso,'transform',body);attr(torsoback,'transform',body);attr(arms,'transform',body);
  attr(hat,'transform','translate(0 '+p.hatY.toFixed(2)+') rotate('+p.hatR.toFixed(2)+' 340 200)');
  drawArm('A',180,510,p.aEX,p.aEY,p.aX,p.aY,p.aR);
  drawArm('B',500,510,p.bEX,p.bEY,p.bX,p.bY,-p.bR);
  // The web comes up with the right hand; the left may still be on its way down from the hat.
  if(act&&act.name==='findThread')attr(threadg,'transform','translate('+f(p.bX-442)+' '+f(p.bY-640)+')');
  else attr(threadg,'transform','translate(0 300)');
  var gaze=window.coachPointerGaze;
  gx=lerp(gx,gaze?gaze.x*GX:p.gazeX,gaze?0.18:roll?0.5:0.3);gy=lerp(gy,gaze?gaze.y*GY:p.gazeY,gaze?0.18:roll?0.5:0.3);
  if(eyeL)attr(eyeL,'transform','translate('+gx.toFixed(2)+' '+gy.toFixed(2)+')');
  if(eyeR)attr(eyeR,'transform','translate('+gx.toFixed(2)+' '+gy.toFixed(2)+')');
  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(308 258) scale(1 '+sL.toFixed(3)+') translate(-308 -258)');
  attr(lidR,'transform','translate(372 258) scale(1 '+sR.toFixed(3)+') translate(-372 -258)');
  attr(bL,'transform','translate(0 '+cur.bLY.toFixed(2)+') rotate('+cur.bLR.toFixed(2)+' 306 244)');
  attr(bR,'transform','translate(0 '+cur.bRY.toFixed(2)+') rotate('+cur.bRR.toFixed(2)+' 374 244)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking&&!act){var tt=now*0.001;var o=(Math.sin(tt*16)*0.5+0.5)*(0.55+0.45*Math.sin(tt*6.1));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Z');
  requestAnimationFrame(apply);
 }
 apply();
 // A quiet pause between vignettes.
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)finishIdle();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)finishIdle();});
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 // nervous = more frequent blinking
 (function loop(){setTimeout(function(){doBlink();loop();},1500+Math.random()*1800);})();
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 // prop action = finding a red thread
 function raiseCup(v){if(v!==false)findThread();}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid(PRE+'cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid(PRE+'cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on(PRE+'cycle',function(){cyc?stopCycle():startCycle();});
 on('ct-talk',function(){talk();});
 on('ct-roll',function(){eyeRoll();});
 on('ct-nod',nod);on('ct-shake',shake);on('ct-shrug',shrug);
 on('ct-dart',function(){dart();});
 on('ct-thread',findThread);
 on('ct-lookout',lookout);on('ct-fixHat',fixHat);on('ct-whisper',whisper);on('ct-twitch',twitch);
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,findThread:findThread,dart:dart,
  lookout:lookout,fixHat:fixHat,whisper:whisper,twitch:twitch,ambient:ambient,
  startCycle:startCycle,stopCycle:stopCycle,talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;case 'findThread':findThread();break;case 'dart':dart(d.value);break;
   case 'lookout':lookout();break;case 'fixHat':fixHat();break;case 'whisper':whisper();break;case 'twitch':twitch();break;
   case 'talk':talk(d.value);break;case 'look':look(d.value);break;case 'ambient':ambient();break;
   case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;}});
})();
