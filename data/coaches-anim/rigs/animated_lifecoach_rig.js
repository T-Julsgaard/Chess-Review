(function(){
 // Preserve every animation frame, but avoid invalidating SVG for identical values.
 function attr(el,name,value){if(el&&el.getAttribute(name)!==value)el.setAttribute(name,value); }
 function gid(id){return document.getElementById(id);}
 function lerp(a,b,t){return a+(b-a)*t;}
 var E={
  neutral:{bLY:0,bRY:0,bLR:-2,bRR:2,sqL:.12,sqR:.12,mc:334,mt:336,mb:345,mw:22},
  happy:{bLY:-3,bRY:-3,bLR:-3,bRR:3,sqL:.20,sqR:.20,mc:331,mt:335,mb:352,mw:26},
  sad:{bLY:-1,bRY:-1,bLR:-8,bRR:8,sqL:.16,sqR:.16,mc:343,mt:338,mb:344,mw:18},
  angry:{bLY:4,bRY:4,bLR:8,bRR:-8,sqL:.26,sqR:.26,mc:341,mt:337,mb:343,mw:18},
  surprised:{bLY:-10,bRY:-10,bLR:0,bRR:0,sqL:0,sqR:0,mc:337,mt:327,mb:350,mw:14},
  skeptical:{bLY:3,bRY:-9,bLR:5,bRR:-2,sqL:.20,sqR:.04,mc:338,mt:336,mb:343,mw:20}
 };
 var FACE=['bLY','bRY','bLR','bRR','sqL','sqR','mc','mt','mb','mw'];
 // Body channels: every gesture and vignette adds to these, and one loop eases and draws them.
 var REST={headX:0,headY:0,headR:0,bodyY:0,open:0};
 var BODY=Object.keys(REST);
 // Props ease slower, so an interrupted vignette sets them down instead of dropping them.
 var SOFT={open:1};
 var tgt=Object.assign({},E.neutral),cur=Object.assign({},REST,E.neutral),blink=0;
 var lidL=gid('lidL'),lidR=gid('lidR'),bL=gid('browL'),bR=gid('browR'),
     mouth=gid('mouth'),eyeL=gid('eyeL'),eyeR=gid('eyeR'),lashL=gid('lashL'),lashR=gid('lashR'),
     headrig=gid('headrig'),neckrig=gid('neckrig'),torso=gid('torso'),journal=gid('journal'),
     book=gid('book'),jclosed=gid('jclosed'),jspread=gid('jopen');

 // ---- gaze ----
 var gx=0,gy=0,tgx=0,tgy=0,roll=null,GX=5,GY=3.5,talking=false;
 var LOOK={center:[0,0],left:[-1,0],right:[1,0],up:[0,-1],down:[0,1],upleft:[-1,-1],upright:[1,-1],downleft:[-1,1],downright:[1,1]};
 function setLook(dir){var v=LOOK[dir]||LOOK.center;tgx=v[0]*GX;tgy=v[1]*GY;roll=null;}
 function look(dir){interruptIdle(1800);setLook(dir);}
 function eyeRoll(){interruptIdle(1400);var t0=performance.now(),dur=1100;roll=function(now){var p=(now-t0)/dur;if(p>=1){roll=null;tgx=0;tgy=0;return;}var a=-Math.PI/2+p*Math.PI*2;tgx=Math.cos(a)*GX;tgy=Math.sin(a)*GY;};}
 function talk(v){talking=(v===undefined)?!talking:!!v;if(talking)interruptIdle(1800);var b=gid('l-talk');if(b)b.classList.toggle('on',talking);}

 // ---- journal open/close (open = two-page spread, she looks down into it) ----
 var jopen=false,turn={from:0,to:0,t0:0};
 function turned(now){var p=Math.max(0,Math.min(1,(now-turn.t0)/900));return lerp(turn.from,turn.to,p*p*(3-2*p));}
 function openJournal(v){
  interruptIdle(1800);
  jopen=(v===undefined)?!jopen:!!v;
  // A reversal mid-turn starts from wherever the cover is now.
  turn={from:cur.open,to:jopen?1:0,t0:performance.now()};
  var b=gid('l-journal');if(b){b.classList.toggle('on',jopen);b.textContent=jopen?'Close journal':'Open journal';}
  tgx=0;tgy=jopen?GY:0;roll=null;
 }

 // ---- gestures ----
 var gesture=null;
 function gest(dur,fn){interruptIdle(1100);gesture={t0:performance.now(),dur:dur,fn:fn};}
 function nod(){gest(860,function(p){return {headY:Math.sin(p*Math.PI)*6};});}
 function shake(){gest(960,function(p){return {headR:Math.sin(p*Math.PI*4)*Math.sin(p*Math.PI)*4.5};});}
 function shrug(){gest(860,function(p){var s=Math.sin(p*Math.PI);return {bodyY:-s*s*11,headY:s*s*4,headR:s*s*2};});}

 // ---- idle vignettes ----
 // Sparse keyframes return to the current review expression, never a hard-coded neutral face.
 var motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
 var idle=null,lastIdle=null,busyUntil=0;
 var IDLES={
  breathe:{duration:6200,weight:32,frames:[
   [0,{}],[.10,{sqL:.55,sqR:.55}],[.38,{bodyY:-8,headY:-5,sqL:1,sqR:1,bLY:-3,bRY:-3,mw:18}],
   [.50,{bodyY:-8,headY:-5,sqL:1,sqR:1,bLY:-3,bRY:-3,mw:18}],
   [.80,{bodyY:2,headY:3,sqL:1,sqR:1,mc:336,mt:332,mb:343,mw:12}],
   [.90,{sqL:.4,sqR:.4,mc:331,mt:335,mb:349,mw:25}],[1,{}]]},
  reflect:{duration:5600,weight:28,frames:[
   [0,{}],[.20,{open:1,headY:5,gazeX:-3,gazeY:3.5}],
   [.36,{open:1,headY:5,gazeX:3,gazeY:3.5}],[.42,{open:1,headY:5,gazeX:-3,gazeY:3.5}],
   [.58,{open:1,headY:5,headR:1.5,gazeX:3,gazeY:3.5,mc:332,mt:335,mb:348}],
   [.72,{open:1,headR:2,bLY:-3,bRY:-3,sqL:.22,sqR:.22,mc:331,mt:335,mb:351,mw:26}],
   [.90,{open:0,mc:332,mt:335,mb:348}],[1,{}]]},
  affirm:{duration:4000,weight:22,frames:[
   [0,{}],[.24,{headR:4,bLY:-4,bRY:-4,sqL:.24,sqR:.24,mc:331,mt:335,mb:351,mw:26}],
   [.42,{headR:4,headY:6,bLY:-3,bRY:-3,sqL:1,sqR:1,mc:331,mt:335,mb:351,mw:26}],
   [.58,{headR:4,bLY:-4,bRY:-4,sqL:.24,sqR:.24,mc:331,mt:335,mb:351,mw:26}],
   [.78,{headR:3,bLY:-3,bRY:-3,sqL:.2,sqR:.2,mc:331,mt:335,mb:350,mw:25}],[1,{}]]},
  daydream:{duration:5400,weight:18,frames:[
   [0,{}],[.20,{headR:-3.5,headY:-2,gazeX:-4,gazeY:-3,bLY:-5,bRY:-3}],
   [.46,{headR:-3.5,headY:-2,gazeX:3,gazeY:-3.2,bLY:-4,bRY:-4,mc:333,mt:336,mb:347}],
   [.62,{headR:-2,bodyY:-5,gazeX:3,gazeY:-2.5,bLY:-4,bRY:-4}],
   [.80,{bodyY:2,headY:3,gazeX:0,gazeY:2,sqL:.5,sqR:.5,mt:333,mb:344,mw:14}],[1,{}]]}
 };
 function finishIdle(){
  if(!idle)return;
  var button=gid('l-'+idle.name);if(button)button.classList.remove('on');
  tgx=idle.gazeX;tgy=idle.gazeY;idle=null;
 }
 function interruptIdle(hold){finishIdle();busyUntil=performance.now()+hold;}
 function canIdle(){return !talking&&!roll&&!gesture&&!jopen&&!document.hidden&&!(motion&&motion.matches)&&performance.now()>=busyUntil;}
 function startIdle(name){
  if(!IDLES[name]||idle||!canIdle())return false;
  idle={name:name,start:performance.now(),gazeX:tgx,gazeY:tgy};lastIdle=name;
  var button=gid('l-'+name);if(button)button.classList.add('on');
  return true;
 }
 function breathe(){return startIdle('breathe');}
 function reflect(){return startIdle('reflect');}
 function affirm(){return startIdle('affirm');}
 function daydream(){return startIdle('daydream');}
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
  tgx=pose.gazeX;tgy=pose.gazeY;
 }

 // ---- sleeves: two tapered bones per arm, redrawn so they always reach the hand ----
 function bone(ax,ay,ra,bx,by,rb){
  var a=Math.atan2(by-ay,bx-ax),s=Math.sin(a),c=Math.cos(a);
  function pt(x,y){return x.toFixed(1)+' '+y.toFixed(1);}
  return 'M'+pt(ax+s*ra,ay-c*ra)+' L'+pt(bx+s*rb,by-c*rb)+' A'+rb+' '+rb+' 0 0 1 '+pt(bx-s*rb,by+c*rb)+' L'+pt(ax-s*ra,ay+c*ra)+' A'+ra+' '+ra+' 0 0 1 '+pt(ax+s*ra,ay-c*ra)+' Z';
 }
 function sleeve(side,sx,ex,hx,hy,dx,dy){
  var bx=ex+dx*.3,by=716+dy*.3,wx=hx+dx,wy=hy+dy,a=Math.atan2(wy-by,wx-bx);
  var up=bone(sx,508,34,bx,by,30),fore=bone(bx,by,30,wx-Math.cos(a)*6,wy-Math.sin(a)*6,21);
  attr(gid('up'+side),'d',up);attr(gid('up'+side+'o'),'d',up);
  attr(gid('fo'+side),'d',fore);attr(gid('fo'+side+'o'),'d',fore);
  attr(gid('cuff'+side),'transform','translate('+wx.toFixed(1)+' '+wy.toFixed(1)+') rotate('+(a*180/Math.PI).toFixed(1)+')');
 }
 // The cover turns on the spine: its front shows until halfway, then the left page takes over.
 // The book slides so the spread stays centred, and both hands ride its outer edges.
 function drawJournal(o){
  var c=Math.cos(o*Math.PI),skew=' skewY('+(-Math.sin(o*Math.PI)*14).toFixed(2)+')';
  attr(book,'transform','translate('+(300+o*40).toFixed(2)+' '+(552+o*8).toFixed(2)+') rotate('+(-4+o*4).toFixed(2)+')');
  attr(jclosed,'transform','scale('+Math.max(0,c).toFixed(3)+' 1)'+skew);
  attr(jspread,'transform','scale('+Math.max(0,-c).toFixed(3)+' 1)'+(skew.replace('(-','(')));
  var lx=-o*48,ly=o*2,rx=o*34,ry=o*18;
  ['palm','thumb'].forEach(function(n){attr(gid(n+'L'),'transform',shift(306+lx,668+ly));attr(gid(n+'R'),'transform',shift(389+rx,640+ry));});
  sleeve('L',214,180,268,681,lx,ly);sleeve('R',466,500,427,653,rx,ry);
 }
 function shift(x,y){return 'translate('+x.toFixed(2)+' '+y.toFixed(2)+')';}

 var last=performance.now();
 function apply(){
  var now=performance.now(),dt=Math.min(50,now-last)/16.667,i,k;last=now;
  var pose=Object.assign({},REST,tgt);
  pose.open=turned(now);pose.headY+=pose.open*4;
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

  var head=shift(cur.headX,cur.headY)+' rotate('+cur.headR.toFixed(2)+' 340 446)',body=shift(0,cur.bodyY);
  attr(headrig,'transform',head);attr(neckrig,'transform',head);
  attr(torso,'transform',body);attr(journal,'transform',body);
  drawJournal(cur.open);

  var sL=Math.max(cur.sqL,blink),sR=Math.max(cur.sqR,blink);
  attr(lidL,'transform','translate(306 262) scale(1 '+sL.toFixed(3)+') translate(-306 -262)');
  attr(lidR,'transform','translate(374 262) scale(1 '+sR.toFixed(3)+') translate(-374 -262)');
  // The upper lash line rides the lid, and flattens into the closed-eye line.
  var yL=262+sL*18,yR=262+sR*18;
  attr(lashL,'d','M285 '+(264+sL*8).toFixed(1)+' Q290 '+(268+sL*4).toFixed(1)+' 292 '+(270+sL*3).toFixed(1)+' Q296 '+yL.toFixed(1)+' 306 '+yL.toFixed(1)+' Q316 '+yL.toFixed(1)+' 321 '+(270+sL*3).toFixed(1));
  attr(lashR,'d','M395 '+(264+sR*8).toFixed(1)+' Q390 '+(268+sR*4).toFixed(1)+' 388 '+(270+sR*3).toFixed(1)+' Q384 '+yR.toFixed(1)+' 374 '+yR.toFixed(1)+' Q364 '+yR.toFixed(1)+' 359 '+(270+sR*3).toFixed(1));
  attr(bL,'transform','translate(0 '+cur.bLY.toFixed(2)+') rotate('+cur.bLR.toFixed(2)+' 306 244)');
  attr(bR,'transform','translate(0 '+cur.bRY.toFixed(2)+') rotate('+cur.bRR.toFixed(2)+' 374 244)');
  var mt=cur.mt,mb=cur.mb,mw=cur.mw;
  if(talking){var tt=now*0.001;var o=(Math.sin(tt*15)*0.5+0.5)*(0.55+0.45*Math.sin(tt*5.7));mt=cur.mt-o*5;mb=cur.mb+o*9;mw=cur.mw+o*1.5;}
  var x0=(340-mw),x1=(340+mw);
  attr(mouth,'d','M'+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mt.toFixed(1)+' '+x1.toFixed(1)+' '+cur.mc.toFixed(1)+' Q340 '+mb.toFixed(1)+' '+x0.toFixed(1)+' '+cur.mc.toFixed(1)+' Z');
  requestAnimationFrame(apply);
 }
 function doBlink(){var t0=performance.now();(function s(){var e=performance.now()-t0,v=0;if(e<80)v=e/80;else if(e<180)v=1-(e-80)/100;blink=Math.max(0,Math.min(1,v));if(e<180)requestAnimationFrame(s);else blink=0;})();}
 (function loop(){setTimeout(function(){doBlink();loop();},2700+Math.random()*2400);})();
 (function idleLoop(){setTimeout(function(){randomIdle();idleLoop();},22000+Math.random()*20000);})();
 if(motion&&motion.addEventListener)motion.addEventListener('change',function(){if(motion.matches)finishIdle();});
 document.addEventListener('visibilitychange',function(){if(document.hidden)finishIdle();});
 function setEmotion(n){if(!E[n])return;interruptIdle(1800);tgt=Object.assign({},E[n]);var b=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<b.length;i++)b[i].classList.toggle('on',b[i].getAttribute('data-emo')===n);}
 // prop action = opening/closing the journal
 function raiseCup(v){openJournal(v);}
 var cyc=null,order=['neutral','happy','skeptical','angry','sad','surprised'],ci=0;
 function startCycle(){if(cyc)return;var c=gid('l-cycle');if(c){c.textContent='Auto-cycle: on';c.classList.add('on');}cyc=setInterval(function(){ci=(ci+1)%order.length;setEmotion(order[ci]);},2500);}
 function stopCycle(){if(cyc){clearInterval(cyc);cyc=null;}var c=gid('l-cycle');if(c){c.textContent='Auto-cycle: off';c.classList.remove('on');}}
 var ee=document.querySelectorAll('.coach-ctrl [data-emo]');for(var i=0;i<ee.length;i++){ee[i].addEventListener('click',function(){stopCycle();setEmotion(this.getAttribute('data-emo'));});}
 var lk=document.querySelectorAll('.coach-ctrl [data-look]');for(i=0;i<lk.length;i++){lk[i].addEventListener('click',function(){look(this.getAttribute('data-look'));});}
 function on(id,fn){var b=gid(id);if(b)b.addEventListener('click',fn);}
 on('l-cycle',function(){cyc?stopCycle():startCycle();});
 on('l-talk',function(){talk();});
 on('l-roll',function(){eyeRoll();});
 on('l-nod',nod);on('l-shake',shake);on('l-shrug',shrug);
 on('l-journal',function(){openJournal();});
 on('l-breathe',breathe);on('l-reflect',reflect);on('l-affirm',affirm);on('l-daydream',daydream);
 apply();
 window.coach={setEmotion:setEmotion,raiseCup:raiseCup,openJournal:openJournal,startCycle:startCycle,stopCycle:stopCycle,
  talk:talk,look:look,eyeRoll:eyeRoll,nod:nod,shake:shake,shrug:shrug,breathe:breathe,reflect:reflect,affirm:affirm,daydream:daydream,ambient:ambient,emotions:E};
 window.addEventListener('message',function(ev){var d=ev.data||{};switch(d.coachCmd){
   case 'emotion':setEmotion(d.value);break;case 'cycleStart':startCycle();break;case 'cycleStop':stopCycle();break;
   case 'raise':raiseCup(d.value);break;case 'openJournal':openJournal(d.value);break;case 'talk':talk(d.value);break;
   case 'look':look(d.value);break;case 'eyeRoll':eyeRoll();break;case 'nod':nod();break;case 'shake':shake();break;case 'shrug':shrug();break;
   case 'ambient':ambient();break;case 'breathe':breathe();break;case 'reflect':reflect();break;case 'affirm':affirm();break;case 'daydream':daydream();break;}});
})();
