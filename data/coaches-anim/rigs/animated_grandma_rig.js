(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el&&el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 function lerp(a,b,t){return a+(b-a)*t;}
 var E={
  neutral:{bLY:0,bRY:0,bLR:-2,bRR:2,sqL:.18,sqR:.18,mc:318,mt:321,mb:330,mw:26},
  happy:{bLY:-3,bRY:-3,bLR:-3,bRR:3,sqL:.30,sqR:.30,mc:314,mt:319,mb:338,mw:29},
  sad:{bLY:-1,bRY:-1,bLR:-8,bRR:8,sqL:.20,sqR:.20,mc:328,mt:324,mb:328,mw:20},
  angry:{bLY:4,bRY:4,bLR:8,bRR:-8,sqL:.30,sqR:.30,mc:326,mt:323,mb:327,mw:20},
  surprised:{bLY:-10,bRY:-10,bLR:0,bRR:0,sqL:0,sqR:0,mc:322,mt:311,mb:336,mw:14},
  skeptical:{bLY:3,bRY:-9,bLR:5,bRR:-2,sqL:.26,sqR:.06,mc:322,mt:320,mb:325,mw:22}
 };
 var FACE=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'];
 // Body channels: every gesture and vignette adds to these, and one loop eases and draws them.
 var REST={headX:0,headY:0,headR:0,bodyY:0,propX:0,propY:0,glassY:0};
 var BODY=Object.keys(REST);
 // Props ease slower, so an interrupted vignette sets them down instead of dropping them.
 var SOFT={propX:1,propY:1};
 var tgt=Object.assign({},E.neutral),cur=Object.assign({},REST,E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),glasses=gid('glasses'),
     headrig=gid('headrig'),neckrig=gid('neckrig'),torso=gid('torso'),torsoback=gid('torsoback'),
     crochetrig=gid('crochet'),hookhand=gid('hookhand'),thread=gid('thread');
 var held=['workrig','hookgrip','holdhand'].map(gid);

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('g-talk');if(b)b.classList.toggle('on',talking);}

 // ---- crocheting (continuous until stopped; she watches her work) ----
 var crocheting=false,stitching=false,moving=[].slice.call(document.querySelectorAll('.crocheting'));
 // Stopping waits for the end of the stitch, where every moving part is back at rest.
 moving.forEach(function(el){el.addEventListener('animationiteration',function(){if(!stitching)el.classList.remove('crocheting');});});
 function stitch(v){stitching=v;if(v)moving.forEach(function(el){el.classList.add('crocheting');});}
 function crochet(v){
  interruptIdle(1800);
  crocheting=(v===undefined)?!crocheting:!!v;stitch(crocheting);
  var b=gid('g-crochet');if(b)b.classList.toggle('on',crocheting);
  if(crocheting){tgx=-1.5;tgy=GY;}else{tgx=0;tgy=0;}
 }

 // ---- gestures ----
 var gesture=null;
 function gest(dur,fn){interruptIdle(1100);gesture={t0:performance.now(),dur:dur,fn:fn};}
 function nod(){gest(860,function(p){return {headY:Math.sin(p*Math.PI)*7};});}
 function shake(){gest(960,function(p){return {headR:Math.sin(p*Math.PI*4)*Math.sin(p*Math.PI)*4.5};});}
 function shrug(){gest(860,function(p){var s=Math.sin(p*Math.PI);return {bodyY:-s*s*11,headY:s*s*4,headR:s*s*2};});}

 // ---- idle vignettes ----
 // Sparse keyframes return to the current review expression, never a hard-coded neutral face.
 var motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
 var idle=null,lastIdle=null,busyUntil=0;
 var IDLES={
  admire:{duration:5200,weight:34,still:true,frames:[
   [0,{}],[.20,{propY:-46,propX:-4,headR:-2.5,headY:4,gazeX:-1,gazeY:4}],
   [.48,{propY:-46,propX:-4,headR:3,headY:4,gazeX:-1,gazeY:4,bLY:-3,bRY:-3,mc:314,mt:319,mb:334}],
   [.74,{propY:-42,propX:-2,gazeX:0,gazeY:0,bLY:-4,bRY:-4,sqL:.32,sqR:.32,mc:312,mt:319,mb:339,mw:30}],[1,{}]]},
  count:{duration:4800,weight:30,frames:[
   [0,{}],[.14,{headY:4,gazeX:-4,gazeY:3.5,sqL:.34,sqR:.34,mw:16}],
   [.34,{headY:4,headR:-1,gazeX:-1.5,gazeY:3.5,sqL:.34,sqR:.34,mw:16}],
   [.54,{headY:4,headR:1,gazeX:1.5,gazeY:3.5,sqL:.34,sqR:.34,mw:16}],
   [.72,{headY:4,headR:1.5,gazeX:4,gazeY:3.5,sqL:.34,sqR:.34,mw:16}],
   [.86,{headY:-1,bLY:-3,bRY:-3,gazeY:0,mc:315,mt:319,mb:336}],[1,{}]]},
  peer:{duration:4400,weight:28,frames:[
   [0,{}],[.24,{headY:7,glassY:13,gazeY:-3.5,bLY:-4,bRY:-8,sqL:.06,sqR:.02}],
   [.60,{headY:7,glassY:14,gazeY:-3,gazeX:1.5,bLY:-4,bRY:-8,sqL:.06,sqR:.02,mc:317,mb:333}],
   [.74,{headY:-3,glassY:-2,sqL:.6,sqR:.6,bLY:2,bRY:2}],
   [.86,{glassY:0,sqL:.24,sqR:.24}],[1,{}]]},
  doze:{duration:7000,weight:4,still:true,frames:[
   [0,{}],[.22,{headY:6,headR:3,sqL:.75,sqR:.75,gazeY:3.5,glassY:3}],
   [.46,{headY:12,headR:5,sqL:1,sqR:1,bLY:2,bRY:2,glassY:8,mw:18}],
   [.66,{headY:14,headR:6,sqL:1,sqR:1,bLY:2,bRY:2,glassY:10,mw:18}],
   [.73,{headY:-3,headR:-1.5,sqL:0,sqR:0,bLY:-9,bRY:-9,glassY:6,mc:322,mt:314,mb:332,mw:14}],
   [.86,{gazeX:3,glassY:0,bLY:-3,bRY:-3,mc:316,mt:320,mb:334}],[1,{}]]}
 };
 function finishIdle(){
  if(!idle)return;
  var button=gid('g-'+idle.name);if(button)button.classList.remove('on');
  tgx=idle.gazeX;tgy=idle.gazeY;idle=null;stitch(crocheting);
 }
 function interruptIdle(hold){finishIdle();busyUntil=performance.now()+hold;}
 function canIdle(){return !talking&&!roll&&!gesture&&!document.hidden&&!(motion&&motion.matches)&&performance.now()>=busyUntil;}
 function startIdle(name){
  if(!IDLES[name]||idle||!canIdle())return false;
  idle={name:name,start:performance.now(),gazeX:tgx,gazeY:tgy};lastIdle=name;
  if(IDLES[name].still)stitch(false);
  var button=gid('g-'+name);if(button)button.classList.add('on');
  return true;
 }
 function admire(){return startIdle('admire');}
 function count(){return startIdle('count');}
 function peer(){return startIdle('peer');}
 function doze(){return startIdle('doze');}
 function randomIdle(){
  if(idle||!canIdle()||window.coachPointerGaze)return;
  var names=Object.keys(IDLES).filter(function(n){return n!==lastIdle;});
  var total=names.reduce(function(sum,n){return sum+IDLES[n].weight;},0),r=Math.random()*total;
  for(var i=0;i<names.length;i++){r-=IDLES[names[i]].weight;if(r<0){startIdle(names[i]);break;}}
 }
 function ambient(){
  if(idle||!canIdle()||window.coachPointerGaze)return;
  var dirs=['left','right','up','downleft','down','center'];
  setLook(dirs[Math.floor(Math.random()*dirs.length)]);
 }
 function addIdle(pose,now){
  if(!idle)return;
  if(!canIdle()||window.coachPointerGaze){finishIdle();return;}
  var spec=IDLES[idle.name],p=(now-idle.start)/spec.duration;
  if(p>=1){finishIdle();return;}
  var frames=spec.frames,index=1;
  while(index<frames.length-1&&p>frames[index][0])index++;
  var a=frames[index-1],b=frames[index],t=(p-a[0])/(b[0]-a[0]);t=t*t*(3-2*t);
  pose.gazeX=idle.gazeX;pose.gazeY=idle.gazeY;
  Object.keys(pose).forEach(function(k){pose[k]=lerp(a[1][k]===undefined?pose[k]:a[1][k],b[1][k]===undefined?pose[k]:b[1][k],t);});
  // Counting under her breath: four small murmurs, one per stitch.
  if(idle.name==='count'&&p<.8){var m=Math.pow(Math.sin(p/.8*Math.PI*6),2)*Math.sin(p/.8*Math.PI);pose.mb+=m*6;pose.mt-=m*2;}
  tgx=pose.gazeX;tgy=pose.gazeY;
 }

 // ---- sleeves: two tapered bones per arm, redrawn so they always reach the hand ----
 function bone(ax,ay,ra,bx,by,rb){
  var a=Math.atan2(by-ay,bx-ax),s=Math.sin(a),c=Math.cos(a);
  function pt(x,y){return x.toFixed(1)+' '+y.toFixed(1);}
  return 'M'+pt(ax+s*ra,ay-c*ra)+' L'+pt(bx+s*rb,by-c*rb)+' A'+rb+' '+rb+' 0 0 1 '+pt(bx-s*rb,by+c*rb)+' L'+pt(ax-s*ra,ay+c*ra)+' A'+ra+' '+ra+' 0 0 1 '+pt(ax+s*ra,ay-c*ra)+' Z';
 }
 function sleeve(side,sx,ex,hx,hy,dx,dy){
  var bx=ex+dx*.3,by=708+dy*.3,wx=hx+dx,wy=hy+dy,a=Math.atan2(wy-by,wx-bx);
  var up=bone(sx,498,38,bx,by,33),fore=bone(bx,by,33,wx-Math.cos(a)*6,wy-Math.sin(a)*6,24);
  attr(gid('up'+side),'d',up);attr(gid('up'+side+'o'),'d',up);
  attr(gid('fo'+side),'d',fore);attr(gid('fo'+side+'o'),'d',fore);
  attr(gid('cuff'+side),'transform','translate('+wx.toFixed(1)+' '+wy.toFixed(1)+') rotate('+(a*180/Math.PI).toFixed(1)+')');
 }
 function shift(x,y){return 'translate('+x.toFixed(2)+' '+y.toFixed(2)+')';}

 var last=performance.now();
 function apply(){
  var now=performance.now(),dt=Math.min(50,now-last)/16.667,i,k;last=now;
  var pose=Object.assign({},REST,tgt);
  addIdle(pose,now);
  if(gesture){
   var p=(now-gesture.t0)/gesture.dur;
   if(p>=1)gesture=null;else{var g=gesture.fn(p);for(k in g)pose[k]+=g[k];}
  }
  var ef=1-Math.pow(.84,dt),eb=1-Math.pow(.72,dt),es=1-Math.pow(.87,dt);
  for(i=0;i<FACE.length;i++)cur[FACE[i]]=lerp(cur[FACE[i]],pose[FACE[i]],ef);
  for(i=0;i<BODY.length;i++)cur[BODY[i]]=lerp(cur[BODY[i]],pose[BODY[i]],SOFT[BODY[i]]?es:eb);
  if(roll)roll(now);
  var gaze=window.coachPointerGaze,eg=1-Math.pow(!gaze&&roll?.5:.82,dt);
  gx=lerp(gx,gaze?gaze.x*GX:tgx,eg);gy=lerp(gy,gaze?gaze.y*GY:tgy,eg);
  attr(eyeL,'transform',shift(gx,gy));attr(eyeR,'transform',shift(gx,gy));

  var head=shift(cur.headX,cur.headY)+' rotate('+cur.headR.toFixed(2)+' 340 440)',body=shift(0,cur.bodyY);
  attr(headrig,'transform',head);attr(neckrig,'transform',head);
  attr(torso,'transform',body);attr(torsoback,'transform',body);attr(crochetrig,'transform',body);
  attr(glasses,'transform',shift(0,cur.glassY));
  var hold=shift(cur.propX,cur.propY);
  for(i=0;i<held.length;i++)attr(held[i],'transform',hold);
  sleeve('L',204,168,256,652,cur.propX,cur.propY);sleeve('R',476,512,426,660,cur.propX,cur.propY);
  attr(thread,'d','M438 578 Q412 '+(562+cur.propY*.8).toFixed(1)+' '+(376+cur.propX).toFixed(1)+' '+(604+cur.propY).toFixed(1));

  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(306 254) scale(1 '+sL.toFixed(3)+') translate(-306 -254)');
  attr(lidR,'transform','translate(374 254) scale(1 '+sR.toFixed(3)+') translate(-374 -254)');
  attr(bL,'transform','translate(0 '+cur.bLY.toFixed(2)+') rotate('+cur.bLR.toFixed(2)+' 306 236)');
  attr(bR,'transform','translate(0 '+cur.bRY.toFixed(2)+') rotate('+cur.bRR.toFixed(2)+' 374 236)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking){var tt=now*0.001;var o=(Math.sin(tt*15)*0.5+0.5)*(0.55+0.45*Math.sin(tt*5.7));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Z');
  requestAnimationFrame(apply);
 }
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 (function loop(){setTimeout(function(){doBlink();loop();},2800+Math.random()*2400);})();
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)finishIdle();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)finishIdle();});
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 // prop action = crocheting, so the viewer's "Toggle prop" works on her too
 function raiseCup(v){crochet(v);}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid('g-cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid('g-cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on('g-cycle',function(){cyc?stopCycle():startCycle();});
 on('g-talk',function(){talk();});
 on('g-roll',function(){eyeRoll();});
 on('g-nod',nod);on('g-shake',shake);on('g-shrug',shrug);
 on('g-crochet',function(){crochet();});
 on('g-admire',admire);on('g-count',count);on('g-peer',peer);on('g-doze',doze);
 crochet(true);busyUntil=0; // she crochets by default — it's her gist
 apply();
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,crochet:crochet,startCycle:startCycle,stopCycle:stopCycle,
  talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,admire:admire,count:count,peer:peer,doze:doze,ambient:ambient,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;case 'crochet':crochet(d.value);break;case 'talk':talk(d.value);break;
   case 'look':look(d.value);break;case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;
   case 'ambient':ambient();break;case 'admire':admire();break;case 'count':count();break;case 'peer':peer();break;case 'doze':doze();break;}});
})();
