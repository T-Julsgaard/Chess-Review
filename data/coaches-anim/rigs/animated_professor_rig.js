(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 var E={
  neutral:{bLY:0,bRY:0,bLR:0,bRR:0,sqL:.08,sqR:.08,mc:360,mt:359,mb:365,mw:18},
  happy:{bLY:-3,bRY:-3,bLR:-3,bRR:3,sqL:.05,sqR:.05,mc:358,mt:361,mb:375,mw:22},
  sad:{bLY:-2,bRY:-2,bLR:-9,bRR:9,sqL:.14,sqR:.14,mc:367,mt:364,mb:369,mw:15},
  angry:{bLY:5,bRY:5,bLR:11,bRR:-11,sqL:.32,sqR:.32,mc:365,mt:362,mb:367,mw:15},
  surprised:{bLY:-11,bRY:-11,bLR:0,bRR:0,sqL:0,sqR:0,mc:363,mt:355,mb:377,mw:13},
  skeptical:{bLY:4,bRY:-11,bLR:7,bRR:-2,sqL:.22,sqR:.04,mc:363,mt:360,mb:366,mw:16}
 };
 var cur=Object.assign({},E.neutral),tgt=Object.assign({},E.neutral),blink=0,raised=false;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),
     headrig=gid('headrig'),torso=gid('torso'),book=gid('bookarms'),stacherig=gid('stacherig'),
     pipe=gid('pipe'),stem=gid('stem'),pocket=gid('pocket'),hand=gid('pipehand'),smoke=gid('smoke'),ember=gid('ember'),
     leftArm={back:gid('leftsleeveB'),sleeve:gid('leftsleeve'),cuff:gid('leftcuff')},
     rightArm={back:gid('rightsleeveB'),sleeve:gid('rightsleeve'),cuff:gid('rightcuff')};
 function lerp(a,b,t){return a+(b-a)*t;}
 function smooth(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
 function bump(p){return (1-Math.cos(p*Math.PI*2))/2;}

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('p-talk');if(b)b.classList.toggle('on',talking);}

 // ---- body: one act (vignette or prop action) plus one head gesture, summed and drawn once per frame ----
 // Whatever is cut short leaves its last pose in `rest`, which fades out, so nothing ever snaps.
 var motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
 var act=null,gesture=null,lastIdle=null,busyUntil=0,rest=null,restAt=0,FADE=360;
 function keep(from,now){
  var left=rest?1-smooth((now-restAt)/FADE):0,next={};
  CHANNELS.forEach(function(c){next[c]=(rest?rest[c]*left:0)+(from&&from[c]||0);});
  rest=next;restAt=now;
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
 function mark(name,on){var b=gid('p-'+name);if(b)b.classList.toggle('on',on);}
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
 function canIdle(){return !talking&&!raised&&!roll&&!gesture&&!document.hidden&&!(motion&&motion.matches)&&performance.now()>=busyUntil;}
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
 // Advance the same path in reverse when putting the pipe away, even mid-reach.
 var CHANNELS=['headY','headR','torsoY','lift','stacheX','stacheR'],hoist=null;
 function hoistAt(now){
  if(!hoist)return 0;
  return Math.max(0,Math.min(1,hoist.from+(raised?1:-1)*(now-hoist.start)/1000));
 }
 function drawPipe(b,now,bookY){
  var p=hoistAt(now),reach=smooth(p/.36),lift=smooth((p-.36)/.64);
  var mouthX=350+1.2*b.headR;
  // The stem unfolds in perspective as the bowl clears the pocket.
  var x=lerp(431,mouthX+84,lift)+22*Math.sin(Math.PI*lift),
      y=lerp(558+b.torsoY,405+b.headY,lift);
  attr(pocket,'transform','translate(-6 '+n(b.torsoY)+')');
  attr(pipe,'transform','translate('+n(x)+' '+n(y)+')');
  attr(stem,'transform','scale('+n(.56+.44*lift)+' 1)');
  var wrist=[lerp(456,x+43,reach)+24*Math.sin(Math.PI*reach),lerp(706+bookY,y+46,reach)];
  attr(hand,'transform','translate('+pt(wrist)+') rotate('+n(22*reach)+') translate(-456 -706)');
  drawArm(rightArm,[490,518+b.torsoY],[534+26*reach,724+bookY*.35-55*reach-100*lift],wrist);

  // A single puff per lift. Let the curl detach and fade as his hand comes down.
  var age=hoist?now-hoist.puff:-1;
  var glow=smooth(age/220)*(1-smooth((age-450)/350));
  attr(ember,'opacity',n(glow));
  var rise=smooth((age-120)/900),drift=smooth((age-720)/920);
  attr(smoke,'opacity',n(.9*smooth((age-120)/240)*(1-drift)));
  if(age>120&&age<1640){
   attr(smoke,'transform','translate('+n(434+30*drift)+' '+n(383-88*drift)+') scale('+n(Math.sqrt(rise))+' '+n(rise)+')');
  }
  return glow;
 }
 function drawBody(b,now){
  move(headrig,b.headY||b.headR,'translate(0 '+n(b.headY)+') rotate('+n(b.headR)+' 340 430)');
  move(torso,b.torsoY,'translate(0 '+n(b.torsoY)+')');
  move(stacherig,b.stacheX||b.stacheR,'translate('+n(b.stacheX)+' 0) rotate('+n(b.stacheR)+' 340 338)');
  // His other hand continues to support the book, including during reading idles.
  var y=-46*b.lift;
  move(book,y,'translate(0 '+n(y)+')');
  drawArm(leftArm,[190,518],[146-6*b.lift,724+y*.35],[224,706+y]);
  return drawPipe(b,now,y);
 }

 // Sparse vignettes that return to the current review expression.
 var IDLES={
  read:{duration:5600,weight:38,frames:[
   [0,{}],[.16,{lift:.55,headY:4,gazeX:-3.5,gazeY:3.5,sqL:.35,sqR:.35}],
   [.32,{lift:.55,headY:4,gazeX:3.5,gazeY:3.5,sqL:.35,sqR:.35}],[.38,{lift:.55,headY:4,gazeX:-3.5,gazeY:3.5,sqL:.35,sqR:.35}],
   [.56,{lift:.55,headY:4,gazeX:3.5,gazeY:3.5,sqL:.35,sqR:.35}],
   [.72,{lift:.5,headY:0,gazeX:0,gazeY:0,bLY:-7,bRY:-7,mc:357,mb:372,mw:21}],
   [.84,{lift:.3,bLY:-5,bRY:-5,mc:357,mb:372,mw:21}],[1,{}]]},
  ponder:{duration:4800,weight:32,frames:[
   [0,{}],[.22,{headR:-1.4,gazeX:-4,gazeY:-3,bLY:3,bRY:-8,sqL:.4,sqR:.1}],
   [.60,{headR:1.2,gazeX:4,gazeY:-3,bLY:3,bRY:-8,sqL:.4,sqR:.1}],
   [.80,{bLY:-6,bRY:-6,mc:357,mb:373,mw:21}],[1,{}]]},
  twitch:{duration:2800,weight:22,frames:[
   [0,{}],[.20,{gazeX:3,sqL:.35,sqR:.2,bLY:2,bRY:-5}],[.70,{gazeX:3,sqL:.35,sqR:.2,bLY:2,bRY:-5,mw:15}],[1,{}]],
   also:function(p,b){var w=Math.sin(p*Math.PI*10)*Math.pow(Math.sin(p*Math.PI),2);b.stacheX=w*2.5;b.stacheR=w*2.5;}},
  doze:{duration:7000,weight:8,frames:[
   [0,{}],[.24,{headY:5,headR:2,sqL:.8,sqR:.8,bLY:2,bRY:2,gazeY:3.5}],
   [.50,{headY:11,headR:4,sqL:1,sqR:1,bLY:3,bRY:3,gazeY:3.5}],[.67,{headY:12,headR:4.5,sqL:1,sqR:1,bLY:3,bRY:3,gazeY:3.5}],
   [.73,{headY:-4,headR:-1.5,sqL:0,sqR:0,bLY:-11,bRY:-11,mt:355,mb:373,mw:13}],
   [.84,{headR:-1.5,gazeX:-4,bLY:-3,bRY:-6,sqL:.12,sqR:.12}],[1,{}]]}
 };
 function read(){return startIdle('read');}
 function ponder(){return startIdle('ponder');}
 function twitch(){return startIdle('twitch');}
 function doze(){return startIdle('doze');}

 var FACE=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'];
 function apply(){
  var now=performance.now(),pose=actPose(now),g=null,i;
  if(gesture){var gp=(now-gesture.start)/gesture.spec.duration;if(gp>=1)gesture=null;else g=gesture.pose=gesture.spec.at(gp);}
  var left=rest?1-smooth((now-restAt)/FADE):0;if(!left)rest=null;
  var body={};
  CHANNELS.forEach(function(c){body[c]=(pose?pose[c]:0)+(g&&g[c]||0)+(rest?rest[c]*left:0);});
  var puff=drawBody(body,now);
  var eff=pose||tgt;
  if(puff)eff=Object.assign({},eff,{sqL:lerp(eff.sqL,.5,puff),sqR:lerp(eff.sqR,.5,puff),mw:lerp(eff.mw,12,puff)});
  for(i=0;i<FACE.length;i++){cur[FACE[i]]=lerp(cur[FACE[i]],eff[FACE[i]],.16);}
  if(roll)roll(now);
  var gaze=window.coachPointerGaze;
  gx=lerp(gx,gaze?gaze.x*GX:tgx,gaze?0.18:roll?0.5:0.18);gy=lerp(gy,gaze?gaze.y*GY:tgy,gaze?0.18:roll?0.5:0.18);
  attr(eyeL,'transform','translate('+n(gx)+' '+n(gy)+')');
  attr(eyeR,'transform','translate('+n(gx)+' '+n(gy)+')');
  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(306 274) scale(1 '+sL.toFixed(3)+') translate(-306 -274)');
  attr(lidR,'transform','translate(374 274) scale(1 '+sR.toFixed(3)+') translate(-374 -274)');
  attr(bL,'transform','translate(0 '+n(cur.bLY)+') rotate('+n(cur.bLR)+' 306 247)');
  attr(bR,'transform','translate(0 '+n(cur.bRY)+') rotate('+n(cur.bRR)+' 374 247)');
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
 // The shared raise command drives the pipe in Learn and Review.
 function raiseCup(v){
  var to=(v===undefined)?!raised:!!v,now=performance.now();
  interruptIdle(1800);
  if(to!==raised){
   var from=hoistAt(now);
   hoist={from:from,start:now,puff:to?now+1000*(1-from):from===1?hoist.puff:Infinity};
  }
  raised=to;mark('raise',raised);setLook(raised?'down':'center');
 }
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid('p-cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid('p-cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on('p-cycle',function(){cyc?stopCycle():startCycle();});
 on('p-talk',function(){talk();});
 on('p-roll',function(){eyeRoll();});
 on('p-nod',nod);on('p-shake',shake);on('p-shrug',shrug);
 on('p-raise',function(){raiseCup();});
 on('p-read',read);on('p-ponder',ponder);on('p-twitch',twitch);on('p-doze',doze);
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,
  startCycle:startCycle,stopCycle:stopCycle,talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,
  read:read,ponder:ponder,twitch:twitch,doze:doze,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;
   case 'talk':talk(d.value);break;case 'look':look(d.value);break;case 'ambient':ambient();break;
   case 'read':read();break;case 'ponder':ponder();break;case 'twitch':twitch();break;case 'doze':doze();break;
   case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;}});
})();
