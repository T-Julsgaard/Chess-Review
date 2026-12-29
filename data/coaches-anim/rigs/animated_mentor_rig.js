(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 var E={
  neutral:{bLY:0,bRY:0,bLR:-1,bRR:1,sqL:.15,sqR:.15,mc:352,mt:351,mb:356,mw:22},
  happy:{bLY:-3,bRY:-3,bLR:-3,bRR:3,sqL:.22,sqR:.22,mc:349,mt:352,mb:366,mw:27},
  sad:{bLY:-1,bRY:-1,bLR:-8,bRR:8,sqL:.18,sqR:.18,mc:360,mt:357,mb:363,mw:18},
  angry:{bLY:4,bRY:4,bLR:9,bRR:-9,sqL:.30,sqR:.30,mc:358,mt:355,mb:361,mw:18},
  surprised:{bLY:-10,bRY:-10,bLR:0,bRR:0,sqL:0,sqR:0,mc:355,mt:347,mb:369,mw:14},
  skeptical:{bLY:3,bRY:-9,bLR:5,bRR:-2,sqL:.24,sqR:.05,mc:355,mt:352,mb:359,mw:20}
 };
 var cur=Object.assign({},E.neutral),tgt=Object.assign({},E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),
     headrig=gid('headrig'),torso=gid('torso'),glasses=gid('glasses'),
     pawn=gid('pawn'),pawnhandB=gid('pawnhandB'),pawnhandF=gid('pawnhandF'),scratchhand=gid('scratchhand'),
     shoulderL=gid('shoulderL'),shoulderR=gid('shoulderR'),
     freeArm={back:gid('freesleeveB'),sleeve:gid('freesleeve'),cuff:gid('freecuff')},
     pawnArm={back:gid('pawnsleeveB'),sleeve:gid('pawnsleeve'),cuff:gid('pawncuff')};
 function lerp(a,b,t){return a+(b-a)*t;}
 function smooth(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
 function bump(p){return (1-Math.cos(p*Math.PI*2))/2;}

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('m-talk');if(b)b.classList.toggle('on',talking);}

 // ---- body: one act (vignette or prop action) plus one head gesture, summed and drawn once per frame ----
 // Whatever is cut short leaves its last pose in `rest`, which fades out, so nothing ever snaps.
 var motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
 var act=null,gesture=null,lastIdle=null,busyUntil=0,rest=null,restAt=0,fade=360;
 function keep(from,now){
  var left=rest?1-smooth((now-restAt)/fade):0,next={};
  CHANNELS.forEach(function(c){next[c]=(rest?rest[c]*left:0)+(from&&from[c]||0);});
  rest=next;restAt=now;fade=360+500*Math.min(1,Math.abs(next.armK)); // a raised arm needs longer to come down
 }
 var GESTURES={
  nod:{duration:820,at:function(p){return {headY:bump(p)*5};}},
  shake:{duration:900,at:function(p){return {headR:Math.sin(p*Math.PI*4)*Math.sin(p*Math.PI)*4.5};}},
  shrug:{duration:900,at:function(p){var s=smooth(p/.34)*(1-smooth((p-.5)/.5));return {torsoY:-10*s,headY:4*s};}}
 };
 function gest(name){
  interruptIdle(1100);var now=performance.now();
  if(gesture)keep(gesture.pose,now);
  gesture={spec:GESTURES[name],start:now,pose:null};
 }
 function nod(){gest('nod');}
 function shake(){gest('shake');}
 function shrug(){gest('shrug');}
 function mark(name,on){var b=gid('m-'+name);if(b)b.classList.toggle('on',on);}
 function finishAct(){if(!act)return;mark(act.name,false);act=null;tgx=0;tgy=0;}
 function interruptIdle(hold){
  var now=performance.now();
  if(act&&!act.spec.prop){keep(act.pose,now);finishAct();}
  busyUntil=now+hold;
 }
 function begin(name,spec){act={name:name,spec:spec,start:performance.now(),pose:null};roll=null;mark(name,true);}
 // A prop action always plays out; a second request while one runs is ignored.
 function perform(name){
  if(act&&act.spec.prop)return;
  interruptIdle(1100);begin(name,PROPS[name]);
 }
 function canIdle(){return !talking&&!roll&&!gesture&&!document.hidden&&!(motion&&motion.matches)&&performance.now()>=busyUntil;}
 function startIdle(name){
  if(!IDLES[name]||act||!canIdle())return false;
  lastIdle=name;begin(name,IDLES[name]);return true;
 }
 function randomIdle(){
  if(act||!canIdle()||window.coachPointerGaze)return;
  var names=Object.keys(IDLES).filter(function(n){return n!==lastIdle;});
  var total=names.reduce(function(sum,n){return sum+IDLES[n].weight;},0),r=Math.random()*total;
  for(var i=0;i<names.length;i++){r-=IDLES[names[i]].weight;if(r<0){startIdle(names[i]);break;}}
 }
 function ambient(){
  if(act||!canIdle()||window.coachPointerGaze)return;
  var dirs=['left','right','up','downleft','center','center'];
  setLook(dirs[Math.floor(Math.random()*dirs.length)]);
 }
 // Keyframes list only what they change: missing body channels are at rest, missing face values
 // come from the current review expression.
 function actPose(now){
  if(!act)return null;
  if(!act.spec.prop&&(!canIdle()||window.coachPointerGaze)){keep(act.pose,now);finishAct();return null;}
  var spec=act.spec,p=(now-act.start)/spec.duration;
  if(p>=1){finishAct();return null;}
  var frames=spec.frames,index=1,pose={};
  while(index<frames.length-1&&p>frames[index][0])index++;
  var a=frames[index-1],b=frames[index],t=smooth((p-a[0])/(b[0]-a[0]));
  CHANNELS.concat(FACE,['gazeX','gazeY']).forEach(function(k){
   var base=tgt[k]===undefined?0:tgt[k];
   pose[k]=lerp(a[1][k]===undefined?base:a[1][k],b[1][k]===undefined?base:b[1][k],t);
  });
  if(spec.also)spec.also(p,pose);
  tgx=pose.gazeX;tgy=pose.gazeY;act.pose=pose;
  return pose;
 }
 function move(el,active,value){if(active)attr(el,'transform',value);else if(el.getAttribute('transform')!==null)el.removeAttribute('transform');}
 function n(v){return v.toFixed(2);}

 // ---- arms are drawn from joints, so sleeve, cuff and hand cannot come apart ----
 function toward(a,b,d){var x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return [a[0]+x/l*d,a[1]+y/l*d];}
 function pt(p){return n(p[0])+' '+n(p[1]);}
 function drawArm(arm,shoulder,elbow,wrist){
  var hem=toward(wrist,elbow,14),
      d='M'+pt(shoulder)+' L'+pt(toward(elbow,shoulder,26))+' Q'+pt(elbow)+' '+pt(toward(elbow,hem,26))+' L'+pt(hem);
  attr(arm.back,'d',d);attr(arm.sleeve,'d',d);
  attr(arm.cuff,'d','M'+pt(wrist)+' L'+pt(toward(wrist,elbow,20)));
  return Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0])*180/Math.PI;
 }
 // armK lifts the free arm from his side (0) to his head (1); armT moves the hand from temple to glasses.
 var CHANNELS=['headY','headR','torsoY','armK','armT','wig','handY','pawnY','pawnR','glassY'];
 function curve(p,k){var m=1-k;return [0,1].map(function(i){return m*m*m*p[0][i]+3*m*m*k*p[1][i]+3*m*k*k*p[2][i]+k*k*k*p[3][i];});}
 function drawBody(b){
  move(headrig,b.headY||b.headR,'translate(0 '+n(b.headY)+') rotate('+n(b.headR)+' 340 450)');
  move(torso,b.torsoY,'translate(0 '+n(b.torsoY)+')');
  move(shoulderL,b.torsoY,'translate(0 '+n(b.torsoY)+')');move(shoulderR,b.torsoY,'translate(0 '+n(b.torsoY)+')');
  move(glasses,b.glassY,'translate(0 '+n(b.glassY)+')');
  var y=b.torsoY,k=Math.max(0,b.armK);
  var elbow=curve([[168,690],[70,660],[70,480],[lerp(112,102,b.armT),lerp(396,444,b.armT)]],k),
      wrist=curve([[180,850],[250,660],[230,440],[lerp(228,244,b.armT),lerp(262,340,b.armT)]],k);
  var a=drawArm(freeArm,[186,518+y],[elbow[0],elbow[1]+y*.6],[wrist[0],wrist[1]+y*.3]);
  attr(scratchhand,'transform','translate('+pt([wrist[0],wrist[1]+y*.3])+') rotate('+n(a+b.wig)+')');
  // Resting forearm angle of the pawn arm; the palm only turns by the difference.
  var hand=[456,668+y*.4+b.handY],turn=drawArm(pawnArm,[494,518+y],[524,700+y*.6],hand);
  turn=(turn<0?turn+360:turn)-PALM;
  var h='translate('+pt(hand)+') rotate('+n(turn*.5)+')';attr(pawnhandB,'transform',h);attr(pawnhandF,'transform',h);
  var py=y*.4+b.handY+b.pawnY;
  move(pawn,py||b.pawnR,'translate(0 '+n(py)+') rotate('+n(b.pawnR)+' 414 632)');
 }
 var PALM=Math.atan2(668-700,456-524)*180/Math.PI+360;

 var PROPS={
  // The hand dips, throws at .22, waits, then gives with the catch at .72; the pawn turns over once in the air.
  toss:{prop:true,duration:2000,frames:[
   [0,{}],[.13,{handY:12,gazeX:3,gazeY:3}],[.22,{handY:-14,gazeX:3.5,gazeY:0,bLY:-2,bRY:-2}],
   [.36,{handY:2,headR:.8,gazeX:3.5,gazeY:-3.5,bLY:-5,bRY:-5}],[.56,{handY:0,headR:.8,gazeX:3.5,gazeY:-3.5,bLY:-5,bRY:-5}],
   [.72,{handY:-12,gazeX:3.5,gazeY:1,bLY:-2,bRY:-2}],[.81,{handY:9,gazeX:3,gazeY:3,mc:348,mb:364,mw:26}],
   [.91,{handY:0,gazeX:2,gazeY:2,mc:348,mb:364,mw:26}],[1,{}]],
   also:function(p,b){
    var q=(p-.22)/.5;if(q<=0||q>=1)return;
    b.pawnY=lerp(-14,-12,q)-172*4*q*(1-q)-b.handY;b.pawnR=360*q;
   }},
  scratch:{prop:true,duration:3600,frames:[
   [0,{}],[.30,{armK:1,headR:2.2,headY:2,gazeX:-3.5,gazeY:-2.5,bLY:2,bRY:-6,bLR:3,sqL:.3}],
   [.70,{armK:1,headR:2.2,headY:2,gazeX:2.5,gazeY:-3,bLY:2,bRY:-6,bLR:3,sqL:.3}],[1,{}]],
   also:function(p,b){if(p>.28&&p<.72)b.wig=Math.sin((p-.28)*Math.PI*2*15)*smooth((p-.28)/.06)*smooth((.72-p)/.06)*6;}}
 };
 function tossPawn(){perform('toss');}
 function scratchHead(){perform('scratch');}

 // Sparse vignettes that return to the current review expression.
 var IDLES={
  ponder:{duration:4800,weight:34,frames:[
   [0,{}],[.20,{headR:1.2,gazeX:3.5,gazeY:3.5,handY:-10,sqL:.3,sqR:.3}],
   [.46,{headR:1.2,gazeX:3.5,gazeY:3.5,handY:-10,sqL:.3,sqR:.3,bLY:2,bRY:-5}],
   [.62,{headR:-1,gazeX:-4,gazeY:-3,handY:-3,bLY:-2,bRY:-6,mw:18}],
   [.80,{headR:-1,gazeX:-4,gazeY:-3,bLY:-4,bRY:-4,mc:349,mb:363,mw:25}],[1,{}]]},
  adjust:{duration:4200,weight:30,frames:[
   [0,{}],[.16,{glassY:4,gazeY:2}],[.42,{armK:1,armT:1,glassY:4,gazeY:0}],
   [.54,{armK:1,armT:1,glassY:-2,headY:-1,sqL:.4,sqR:.4}],[.64,{armK:1,armT:1,sqL:.3,sqR:.3}],[1,{}]],
   also:function(p,b){b.armT=1;}},
  peer:{duration:4000,weight:20,frames:[
   [0,{}],[.22,{headY:5,glassY:9,gazeY:-1.5,bLY:-7,bRY:-7,sqL:.05,sqR:.05}],
   [.58,{headY:5,glassY:9,gazeX:2,gazeY:-1.5,bLY:-3,bRY:-9,sqL:.12,sqR:.05,mc:350,mb:360}],
   [.76,{headY:1,glassY:0,mc:348,mb:364,mw:26}],[1,{}]]},
  chuckle:{duration:2600,weight:16,frames:[
   [0,{}],[.22,{sqL:.55,sqR:.55,bLY:-3,bRY:-3,mc:348,mt:352,mb:370,mw:28}],
   [.72,{sqL:.55,sqR:.55,bLY:-3,bRY:-3,mc:348,mt:352,mb:370,mw:28}],[1,{}]],
   also:function(p,b){b.torsoY=-Math.abs(Math.sin(p*Math.PI*8)*Math.pow(Math.sin(p*Math.PI),2))*3;}}
 };
 function ponder(){return startIdle('ponder');}
 function adjust(){return startIdle('adjust');}
 function peer(){return startIdle('peer');}
 function chuckle(){return startIdle('chuckle');}

 var FACE=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'];
 function apply(){
  var now=performance.now(),pose=actPose(now),g=null,i;
  if(gesture){var gp=(now-gesture.start)/gesture.spec.duration;if(gp>=1)gesture=null;else g=gesture.pose=gesture.spec.at(gp);}
  var left=rest?1-smooth((now-restAt)/fade):0;if(!left)rest=null;
  var body={};
  CHANNELS.forEach(function(c){body[c]=(pose?pose[c]:0)+(g&&g[c]||0)+(rest?rest[c]*left:0);});
  drawBody(body);
  var eff=pose||tgt;
  for(i=0;i<FACE.length;i++){cur[FACE[i]]=lerp(cur[FACE[i]],eff[FACE[i]],.16);}
  if(roll)roll(now);
  var gaze=window.coachPointerGaze;
  gx=lerp(gx,gaze?gaze.x*GX:tgx,gaze?0.18:roll?0.5:0.18);gy=lerp(gy,gaze?gaze.y*GY:tgy,gaze?0.18:roll?0.5:0.18);
  attr(eyeL,'transform','translate('+n(gx)+' '+n(gy)+')');
  attr(eyeR,'transform','translate('+n(gx)+' '+n(gy)+')');
  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(306 282) scale(1 '+sL.toFixed(3)+') translate(-306 -282)');
  attr(lidR,'transform','translate(374 282) scale(1 '+sR.toFixed(3)+') translate(-374 -282)');
  attr(bL,'transform','translate(0 '+n(cur.bLY)+') rotate('+n(cur.bLR)+' 306 266)');
  attr(bR,'transform','translate(0 '+n(cur.bRY)+') rotate('+n(cur.bRR)+' 374 266)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking){var tt=now*0.001;var o=(Math.sin(tt*15)*0.5+0.5)*(0.55+0.45*Math.sin(tt*5.7));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Z');
  requestAnimationFrame(apply);
 }
 apply();
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 (function loop(){setTimeout(function(){doBlink();loop();},2600+Math.random()*2400);})();
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)interruptIdle(0);});
 document.addEventListener('visibilitychange',function(){if(document.hidden)interruptIdle(0);});
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 // prop action = the pawn toss
 function raiseCup(){tossPawn();}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid('m-cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid('m-cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on('m-cycle',function(){cyc?stopCycle():startCycle();});
 on('m-talk',function(){talk();});
 on('m-roll',function(){eyeRoll();});
 on('m-nod',nod);on('m-shake',shake);on('m-shrug',shrug);
 on('m-toss',tossPawn);on('m-scratch',scratchHead);
 on('m-ponder',ponder);on('m-adjust',adjust);on('m-peer',peer);on('m-chuckle',chuckle);
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,tossPawn:tossPawn,scratchHead:scratchHead,
  startCycle:startCycle,stopCycle:stopCycle,talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,
  ponder:ponder,adjust:adjust,peer:peer,chuckle:chuckle,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup();break;case 'tossPawn':tossPawn();break;case 'scratchHead':scratchHead();break;
   case 'talk':talk(d.value);break;case 'look':look(d.value);break;case 'ambient':ambient();break;
   case 'ponder':ponder();break;case 'adjust':adjust();break;case 'peer':peer();break;case 'chuckle':chuckle();break;
   case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;}});
})();
