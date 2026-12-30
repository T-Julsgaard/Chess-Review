(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 var E={
  neutral:{bLY:-3,bRY:-3,bLR:-1,bRR:1,sqL:.10,sqR:.10,mc:350,mt:348,mb:355,mw:22},
  happy:{bLY:-5,bRY:-5,bLR:-3,bRR:3,sqL:.20,sqR:.20,mc:347,mt:350,mb:364,mw:26},
  sad:{bLY:-1,bRY:-1,bLR:-8,bRR:8,sqL:.16,sqR:.16,mc:358,mt:355,mb:361,mw:18},
  angry:{bLY:4,bRY:4,bLR:8,bRR:-8,sqL:.28,sqR:.28,mc:356,mt:353,mb:359,mw:18},
  surprised:{bLY:-11,bRY:-11,bLR:0,bRR:0,sqL:0,sqR:0,mc:353,mt:345,mb:367,mw:14},
  skeptical:{bLY:3,bRY:-9,bLR:5,bRR:-2,sqL:.22,sqR:.05,mc:353,mt:350,mb:357,mw:20}
 };
 var cur=Object.assign({},E.neutral),tgt=Object.assign({},E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),
     headrig=gid('headrig'),torso=gid('torso'),collarrig=gid('collarrig'),shoulders=gid('shoulders'),
     cam=gid('camgroup'),flash=gid('flash'),strap=gid('camstrap'),
     lensArm={back:gid('lenssleeveB'),sleeve:gid('lenssleeve'),cuff:gid('lenscuff')},
     gripArm={back:gid('gripsleeveB'),sleeve:gid('gripsleeve'),cuff:gid('gripcuff')};
 function lerp(a,b,t){return a+(b-a)*t;}
 function smooth(t){t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
 function bump(p){return (1-Math.cos(p*Math.PI*2))/2;}

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('n-talk');if(b)b.classList.toggle('on',talking);}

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
 function mark(name,on){var b=gid('n-'+name);if(b)b.classList.toggle('on',on);}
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
 // camK carries the camera from his chest (0) to his eye (1); hands ride in the camera group and
 // the sleeves are drawn to wherever the wrists end up.
 var CHANNELS=['headY','headR','torsoY','camK','camX','camY','camR','flash'];
 function drawBody(b){
  move(headrig,b.headY||b.headR,'translate(0 '+n(b.headY)+') rotate('+n(b.headR)+' 340 450)');
  var y=b.torsoY,k=b.camK,lift='translate(0 '+n(y)+')';
  move(torso,y,lift);move(collarrig,y,lift);move(shoulders,y,lift);
  var x=26-50*k+b.camX,cy=16-305*k+y*.5+b.camY,r=b.camR-1.5*k,rad=r*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
  // Same mapping as the camera's transform, for points that must meet it.
  function onCam(px,py){px-=320;py-=642;return [320+x+px*cos-py*sin,642+cy+px*sin+py*cos];}
  attr(cam,'transform','translate('+n(x)+' '+n(cy)+') rotate('+n(r)+' 320 642)');
  drawArm(lensArm,[186,518+y],[lerp(144,136,k),lerp(730,610,k)+y*.5],onCam(244,713));
  drawArm(gripArm,[494,518+y],[lerp(548,550,k),lerp(720,565,k)+y*.5],onCam(436,664));
  var l=onCam(256,610),t=onCam(390,614);
  attr(strap,'d','M'+pt([300,470+y])+' Q'+pt([lerp(278,250,k),lerp(560,500,k)+y*.7])+' '+pt(l)+' M'+pt([380,470+y])+' Q'+pt([lerp(408,396,k),lerp(560,500,k)+y*.7])+' '+pt(t));
  var f=Math.max(0,b.flash),s=1+.5*f;
  attr(flash,'opacity',n(f));
  move(flash,f,'translate('+n((1-s)*332)+' '+n((1-s)*590)+') scale('+s.toFixed(3)+')');
 }

 var PROPS={
  // Raise, settle on the subject, snap at .46 (flash and a small kick), then lower with a smile.
  photo:{prop:true,duration:3600,frames:[
   [0,{}],[.08,{gazeX:-4,gazeY:-1,bLY:-6,bRY:-6}],[.30,{camK:1,headR:-1.5,headY:3,sqL:.6,sqR:.88,bRY:1,gazeX:-3}],
   [.62,{camK:1,headR:-1.5,headY:3,sqL:.6,sqR:.88,bRY:1,gazeX:-3}],
   [.88,{gazeX:-1,gazeY:2,mc:346,mb:363,mw:26}],[1,{}]],
   also:function(p,b){
    var q=(p-.44)/.09;if(q>0&&q<1)b.flash=Math.sin(q*Math.PI);
    q=(p-.44)/.12;if(q>0&&q<1){b.camY=-4*Math.sin(q*Math.PI);b.camR=1.6*Math.sin(q*Math.PI);}
   }}
 };
 function takePhoto(){perform('photo');}

 // Sparse vignettes that return to the current review expression.
 var IDLES={
  watchBird:{duration:5200,weight:34,frames:[
   [0,{}],[.16,{headR:-1.6,gazeX:-5,gazeY:-1,bLY:-7,bRY:-7,sqL:0,sqR:0}],
   [.38,{headR:-.6,gazeX:-2,gazeY:-3.5,bLY:-8,bRY:-8,sqL:0,sqR:0,mt:345,mb:360,mw:15}],
   [.58,{headR:1.6,gazeX:5,gazeY:-2.5,bLY:-8,bRY:-8,sqL:0,sqR:0,mt:345,mb:360,mw:15}],
   [.78,{headR:1.6,gazeX:5,gazeY:0,bLY:-6,bRY:-6,mc:346,mb:363,mw:26}],[1,{}]]},
  checkShot:{duration:4600,weight:32,frames:[
   [0,{}],[.22,{camY:-26,camR:-2,headY:4,gazeY:3.5,sqL:.4,sqR:.4}],
   [.48,{camY:-26,camR:-2,headY:4,gazeX:-2,gazeY:3.5,sqL:.4,sqR:.4,bLY:-1,bRY:-6}],
   [.72,{camY:-26,camR:-2,headY:4,gazeY:3.5,sqL:.3,sqR:.3,bLY:-6,bRY:-6,mc:346,mb:364,mw:27}],[1,{}]]},
  listen:{duration:4400,weight:20,frames:[
   [0,{}],[.20,{headR:-2.4,headY:1,gazeX:4.5,gazeY:0,bLY:-2,bRY:-8,mw:17}],
   [.62,{headR:-2.4,headY:1,gazeX:4.5,gazeY:-1.5,bLY:-4,bRY:-9,sqL:.18,mw:17}],
   [.80,{headR:-.5,gazeX:0,gazeY:0,mc:346,mb:362,mw:26}],[1,{}]]},
  chuckle:{duration:2600,weight:14,frames:[
   [0,{}],[.22,{sqL:.55,sqR:.55,bLY:-5,bRY:-5,mc:346,mt:350,mb:368,mw:28}],
   [.72,{sqL:.55,sqR:.55,bLY:-5,bRY:-5,mc:346,mt:350,mb:368,mw:28}],[1,{}]],
   also:function(p,b){b.torsoY=-Math.abs(Math.sin(p*Math.PI*8)*Math.pow(Math.sin(p*Math.PI),2))*3;}}
 };
 function watchBird(){return startIdle('watchBird');}
 function checkShot(){return startIdle('checkShot');}
 function listen(){return startIdle('listen');}
 function chuckle(){return startIdle('chuckle');}

 var FACE=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'];
 function apply(){
  var now=performance.now(),pose=actPose(now),g=null,i;
  if(gesture){var gp=(now-gesture.start)/gesture.spec.duration;if(gp>=1)gesture=null;else g=gesture.pose=gesture.spec.at(gp);}
  var left=rest?1-smooth((now-restAt)/FADE):0;if(!left)rest=null;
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
  attr(lidL,'transform','translate(306 280) scale(1 '+sL.toFixed(3)+') translate(-306 -280)');
  attr(lidR,'transform','translate(374 280) scale(1 '+sR.toFixed(3)+') translate(-374 -280)');
  attr(bL,'transform','translate(0 '+n(cur.bLY)+') rotate('+n(cur.bLR)+' 306 264)');
  attr(bR,'transform','translate(0 '+n(cur.bRY)+') rotate('+n(cur.bRR)+' 374 264)');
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
 // prop action = taking a photo
 function raiseCup(){takePhoto();}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid('n-cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid('n-cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on('n-cycle',function(){cyc?stopCycle():startCycle();});
 on('n-talk',function(){talk();});
 on('n-roll',function(){eyeRoll();});
 on('n-nod',nod);on('n-shake',shake);on('n-shrug',shrug);
 on('n-photo',takePhoto);
 on('n-watchBird',watchBird);on('n-checkShot',checkShot);on('n-listen',listen);on('n-chuckle',chuckle);
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,takePhoto:takePhoto,
  startCycle:startCycle,stopCycle:stopCycle,talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,
  watchBird:watchBird,checkShot:checkShot,listen:listen,chuckle:chuckle,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup();break;case 'takePhoto':takePhoto();break;
   case 'talk':talk(d.value);break;case 'look':look(d.value);break;case 'ambient':ambient();break;
   case 'watchBird':watchBird();break;case 'checkShot':checkShot();break;case 'listen':listen();break;case 'chuckle':chuckle();break;
   case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;}});
})();
