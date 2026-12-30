(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el&&el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 function lerp(a,b,t){return a+(b-a)*t;}
 var E={
  neutral:{bLY:-5,bRY:-6,bLR:-2,bRR:2,sqL:0,sqR:0,mc:342,mt:344,mb:354,mw:20},
  happy:{bLY:-7,bRY:-7,bLR:-3,bRR:3,sqL:.14,sqR:.14,mc:338,mt:341,mb:362,mw:25},
  sad:{bLY:-2,bRY:-2,bLR:-9,bRR:9,sqL:.12,sqR:.12,mc:352,mt:347,mb:352,mw:16},
  angry:{bLY:4,bRY:4,bLR:9,bRR:-9,sqL:.22,sqR:.22,mc:350,mt:346,mb:351,mw:15},
  surprised:{bLY:-11,bRY:-12,bLR:0,bRR:0,sqL:0,sqR:0,mc:346,mt:335,mb:359,mw:13},
  skeptical:{bLY:3,bRY:-10,bLR:5,bRR:-2,sqL:.18,sqR:.02,mc:346,mt:344,mb:350,mw:18}
 };
 var FACE=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'];
 // Body channels: every gesture and vignette adds to these, and one loop eases and draws them.
 var REST={headX:0,headY:0,headR:0,bodyY:0,propY:0,rubX:0,rubY:0,gleam:0};
 var BODY=Object.keys(REST);
 // Props ease slower, so an interrupted vignette sets them down instead of dropping them.
 var SOFT={propY:1,rubX:1,rubY:1};
 var tgt=Object.assign({},E.neutral),cur=Object.assign({},REST,E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),lashL=gid('lashL'),lashR=gid('lashR'),
     headrig=gid('headrig'),neckrig=gid('neckrig'),torso=gid('torso'),torsoback=gid('torsoback'),
     armrig=gid('armrig'),trophy=gid('trophygroup'),gleam=gid('gleam');

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=6,GY=4.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('k-talk');if(b)b.classList.toggle('on',talking);}

 // ---- trophy: proudly lift it higher, the arms follow ----
 var raised=false,lift={from:0,to:0,t0:0};
 function lifted(now){var p=Math.max(0,Math.min(1,(now-lift.t0)/750));return lerp(lift.from,lift.to,p*p*(3-2*p));}
 function raiseCup(v){
  interruptIdle(1800);
  raised=(v===undefined)?!raised:!!v;
  // A reversal mid-lift starts from wherever the trophy is now.
  lift={from:cur.propY,to:raised?-58:0,t0:performance.now()};
  var rb=gid('k-raise');if(rb)rb.classList.toggle('on',raised);
 }

 // ---- gestures ----
 var gesture=null;
 function gest(dur,fn){interruptIdle(1100);gesture={t0:performance.now(),dur:dur,fn:fn};}
 function nod(){gest(760,function(p){return {headY:Math.sin(p*Math.PI)*8};});}
 function shake(){gest(860,function(p){return {headR:Math.sin(p*Math.PI*4)*Math.sin(p*Math.PI)*5};});}
 function shrug(){gest(860,function(p){var s=Math.sin(p*Math.PI);return {bodyY:-s*s*11,headY:s*s*4,headR:s*s*2};});}

 // ---- idle vignettes ----
 // Sparse keyframes return to the current review expression, never a hard-coded neutral face.
 var motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
 var idle=null,lastIdle=null,busyUntil=0;
 var IDLES={
  polish:{duration:5200,weight:32,frames:[
   [0,{}],[.16,{propY:-26,headY:5,gazeY:4.5,mc:346,mt:338,mb:356,mw:9}],
   [.28,{propY:-26,headY:5,gazeY:4.5,rubX:-20,rubY:-62,sqL:.15,sqR:.15,mc:344,mt:345,mb:351,mw:15}],
   [.66,{propY:-26,headY:5,headR:2,gazeY:4.5,rubX:-20,rubY:-62,sqL:.15,sqR:.15,mc:344,mt:345,mb:351,mw:15}],
   [.78,{propY:-30,headR:-2,gazeY:3,gleam:1,bLY:-8,bRY:-8,mc:338,mt:341,mb:361,mw:25}],
   [.88,{propY:-20,gleam:0,bLY:-7,bRY:-7,mc:338,mt:341,mb:361,mw:25}],[1,{}]]},
  calculate:{duration:5000,weight:32,frames:[
   [0,{}],[.10,{headR:-2,gazeX:-5,gazeY:-4,bLY:1,bRY:-2,mw:14}],[.22,{headR:-2,gazeX:-5,gazeY:-4,bLY:1,bRY:-2,mw:14}],
   [.28,{headR:-1,gazeX:4,gazeY:-4.5,bLY:1,bRY:-2,mw:14}],[.40,{headR:0,gazeX:4,gazeY:-4.5,bLY:1,bRY:-2,mw:14}],
   [.46,{headR:1,gazeX:-2,gazeY:-4.5,bLY:-1,bRY:1,mw:14}],[.58,{headR:2,gazeX:5,gazeY:-3,bLY:-1,bRY:1,mw:14}],
   [.68,{headR:1,headY:-5,bLY:-12,bRY:-12,gazeX:0,gazeY:0,mc:344,mt:337,mb:360,mw:16}],
   [.84,{headY:2,bLY:-8,bRY:-8,sqL:.12,sqR:.12,mc:338,mt:341,mb:362,mw:25}],[1,{}]]},
  bounce:{duration:2600,weight:20,frames:[
   [0,{}],[.18,{bLY:-9,bRY:-9,sqL:.16,sqR:.16,mc:337,mt:340,mb:363,mw:26}],
   [.80,{bLY:-9,bRY:-9,sqL:.16,sqR:.16,mc:337,mt:340,mb:363,mw:26}],[1,{}]]},
  wink:{duration:1900,weight:8,frames:[
   [0,{}],[.24,{headR:3,bLY:-7,bRY:-3,mc:339,mt:342,mb:358,mw:23}],
   [.40,{headR:4,bLY:-7,bRY:0,sqR:1,mc:338,mt:341,mb:360,mw:24}],
   [.56,{headR:4,bLY:-7,bRY:0,sqR:1,mc:338,mt:341,mb:360,mw:24}],
   [.72,{headR:3,bLY:-7,bRY:-6,mc:339,mt:342,mb:358,mw:23}],[1,{}]]}
 };
 function finishIdle(){
  if(!idle)return;
  var button=gid('k-'+idle.name);if(button)button.classList.remove('on');
  tgx=idle.gazeX;tgy=idle.gazeY;idle=null;
 }
 function interruptIdle(hold){finishIdle();busyUntil=performance.now()+hold;}
 function canIdle(){return !talking&&!roll&&!gesture&&!raised&&!document.hidden&&!(motion&&motion.matches)&&performance.now()>=busyUntil;}
 function startIdle(name){
  if(!IDLES[name]||idle||!canIdle())return false;
  idle={name:name,start:performance.now(),gazeX:tgx,gazeY:tgy};lastIdle=name;
  var button=gid('k-'+name);if(button)button.classList.add('on');
  return true;
 }
 function polish(){return startIdle('polish');}
 function calculate(){return startIdle('calculate');}
 function bounce(){return startIdle('bounce');}
 function wink(){return startIdle('wink');}
 function randomIdle(){
  if(idle||!canIdle()||window.coachPointerGaze)return;
  var names=Object.keys(IDLES).filter(function(n){return n!==lastIdle;});
  var total=names.reduce(function(sum,n){return sum+IDLES[n].weight;},0),r=Math.random()*total;
  for(var i=0;i<names.length;i++){r-=IDLES[names[i]].weight;if(r<0){startIdle(names[i]);break;}}
 }
 function ambient(){
  if(idle||!canIdle()||window.coachPointerGaze)return;
  var dirs=['left','right','up','downleft','center','center'];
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
  if(idle.name==='polish'&&p>.24&&p<.7)pose.rubY+=Math.sin(p*Math.PI*18)*14*Math.sin((p-.24)/.46*Math.PI);
  else if(idle.name==='calculate'&&p<.6)pose.mb+=Math.pow(Math.sin(p*Math.PI*10),2)*5*Math.sin(p/.6*Math.PI);
  else if(idle.name==='bounce'){var hop=Math.pow(Math.sin(p*Math.PI*4),2)*Math.sin(p*Math.PI);pose.bodyY-=hop*12;pose.headY-=hop*10;pose.propY-=hop*5;}
  tgx=pose.gazeX;tgy=pose.gazeY;
 }

 // ---- arms: two tapered bones each, redrawn so they always reach the hand ----
 function bone(ax,ay,ra,bx,by,rb){
  var a=Math.atan2(by-ay,bx-ax),s=Math.sin(a),c=Math.cos(a);
  function pt(x,y){return x.toFixed(1)+' '+y.toFixed(1);}
  return 'M'+pt(ax+s*ra,ay-c*ra)+' L'+pt(bx+s*rb,by-c*rb)+' A'+rb+' '+rb+' 0 0 1 '+pt(bx-s*rb,by+c*rb)+' L'+pt(ax-s*ra,ay+c*ra)+' A'+ra+' '+ra+' 0 0 1 '+pt(ax+s*ra,ay-c*ra)+' Z';
 }
 function arm(side,sx,ex,hx,dx,dy){
  var bx=ex+dx*.25,by=700+dy*.35;
  attr(gid('up'+side),'d',bone(sx,548,21,bx,by,19));
  attr(gid('fo'+side),'d',bone(bx,by,19,hx+dx,688+dy,15));
 }
 function shift(x,y){return 'translate('+x.toFixed(2)+' '+y.toFixed(2)+')';}

 var last=performance.now();
 function apply(){
  var now=performance.now(),dt=Math.min(50,now-last)/16.667,i,k;last=now;
  var pose=Object.assign({},REST,tgt);
  pose.propY=lifted(now);
  // A quick wink as the trophy catches the light at the top of the lift.
  if(raised){
   var beat=(now-lift.t0-750)/600;
   if(beat>0&&beat<1){
    var shine=Math.sin(Math.PI*beat);
    pose.gleam=shine;
    pose.sqR=Math.max(pose.sqR,Math.pow(shine,4));
    pose.headR+=3*shine;
   }
  }
  addIdle(pose,now);
  if(gesture){
   var p=(now-gesture.t0)/gesture.dur;
   if(p>=1)gesture=null;else{var g=gesture.fn(p);for(k in g)pose[k]+=g[k];}
  }
  var ef=1-Math.pow(.84,dt),eb=1-Math.pow(.72,dt),es=1-Math.pow(.87,dt);
  for(i=0;i<FACE.length;i++)cur[FACE[i]]=lerp(cur[FACE[i]],pose[FACE[i]],ef);
  for(i=0;i<BODY.length;i++)cur[BODY[i]]=lerp(cur[BODY[i]],pose[BODY[i]],SOFT[BODY[i]]?es:eb);
  if(roll)roll(now);
  var gaze=window.coachPointerGaze,eg=1-Math.pow(!gaze&&roll?.5:.78,dt);
  gx=lerp(gx,gaze?gaze.x*GX:tgx,eg);gy=lerp(gy,gaze?gaze.y*GY:tgy,eg);
  attr(eyeL,'transform',shift(gx,gy));attr(eyeR,'transform',shift(gx,gy));

  var head=shift(cur.headX,cur.headY)+' rotate('+cur.headR.toFixed(2)+' 340 440)',body=shift(0,cur.bodyY);
  attr(headrig,'transform',head);attr(neckrig,'transform',head);
  attr(torso,'transform',body);attr(torsoback,'transform',body);attr(armrig,'transform',body);
  attr(trophy,'transform',shift(0,cur.propY));attr(gleam,'opacity',cur.gleam.toFixed(2));
  // Only the polishing hand ever leaves the plinth, and its arm goes with it.
  attr(gid('palmR'),'transform',shift(cur.rubX,cur.rubY));attr(gid('fingersR'),'transform',shift(cur.rubX,cur.rubY));
  arm('L',198,176,276,0,cur.propY);arm('R',482,504,404,cur.rubX,cur.propY+cur.rubY);

  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(302 264) scale(1 '+sL.toFixed(3)+') translate(-302 -264)');
  attr(lidR,'transform','translate(378 264) scale(1 '+sR.toFixed(3)+') translate(-378 -264)');
  // The upper lash line rides the lid down to the closed-eye line.
  var yL=264+sL*27,yR=264+sR*27;
  attr(lashL,'d','M284 278 Q286 '+yL.toFixed(1)+' 302 '+yL.toFixed(1)+' Q318 '+yL.toFixed(1)+' 320 278');
  attr(lashR,'d','M360 278 Q362 '+yR.toFixed(1)+' 378 '+yR.toFixed(1)+' Q394 '+yR.toFixed(1)+' 396 278');
  attr(bL,'transform','translate(0 '+cur.bLY.toFixed(2)+') rotate('+cur.bLR.toFixed(2)+' 302 244)');
  attr(bR,'transform','translate(0 '+cur.bRY.toFixed(2)+') rotate('+cur.bRR.toFixed(2)+' 378 244)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking){var tt=now*0.001;var o=(Math.sin(tt*16)*0.5+0.5)*(0.55+0.45*Math.sin(tt*6));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Z');
  requestAnimationFrame(apply);
 }
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 (function loop(){setTimeout(function(){doBlink();loop();},2400+Math.random()*2200);})();
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)finishIdle();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)finishIdle();});
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid('k-cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid('k-cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on('k-cycle',function(){cyc?stopCycle():startCycle();});
 on('k-talk',function(){talk();});
 on('k-roll',function(){eyeRoll();});
 on('k-nod',nod);on('k-shake',shake);on('k-shrug',shrug);
 on('k-raise',function(){raiseCup();});
 on('k-polish',polish);on('k-calculate',calculate);on('k-bounce',bounce);on('k-wink',wink);
 apply();
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,startCycle:startCycle,stopCycle:stopCycle,
  talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,polish:polish,calculate:calculate,bounce:bounce,wink:wink,ambient:ambient,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;case 'talk':talk(d.value);break;
   case 'look':look(d.value);break;case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;
   case 'ambient':ambient();break;case 'polish':polish();break;case 'calculate':calculate();break;case 'bounce':bounce();break;case 'wink':wink();break;}});
})();
