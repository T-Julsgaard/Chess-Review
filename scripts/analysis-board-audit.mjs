import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DEFAULT_POSITION} from '../lib/chess.js';

// node scripts/learning-browser.mjs --working-tree --analysis-board
export async function auditLearning({review,call,evaluate,waitFor,sleep,out}) {
  const run = script=>evaluate(review,script);
  const cdp = (method,params)=>call(method,params,review.sessionId);
  const shot = async (name,clip)=>{
    const {data} = await cdp('Page.captureScreenshot',{format:'png',clip});
    const file = path.join(out,name+'.png');
    await fs.writeFile(file,Buffer.from(data,'base64'));
    return file;
  };
  const rect = selector=>run(`document.querySelector('${selector}').getBoundingClientRect().toJSON()`);
  const click = selector=>run(`document.querySelector('${selector}').click()`);
  const ready = selector=>waitFor(review,`(()=>{
    const node=document.querySelector('${selector}'), box=node?.getBoundingClientRect();
    return box?.width>0 && node.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
  })()`,'Pointer access to '+selector);
  const drag = async (source,destination,button='left')=>{
    await ready(source);
    await ready(destination);
    const from = await rect(source), to = await rect(destination);
    for(const [type,r] of [['mousePressed',from],['mouseMoved',to],['mouseReleased',to]]) {
      await cdp('Input.dispatchMouseEvent',{type,button,buttons:type==='mouseReleased'?0:button==='right'?2:1,x:r.x+r.width/2,y:r.y+r.height/2});
    }
  };
  console.log(out);
  // The startup animation needs animation frames in the review tab, even
  // when Chrome has opened another tab for the fresh extension profile.
  await cdp('Page.bringToFront',{});
  await waitFor(review,"!document.querySelector('#startup')",'Startup screen dismissal');
  await ready('[data-section=learn]');
  await click('[data-section=learn]');
  await waitFor(review,"import('./analysis.js').then(m=>m.learningWorkspace?.ready&&!m.learningWorkspace.transitioning)",'Learn');
  await click('.learn-nav [data-focus=analysis]');
  await waitFor(review,"!!document.querySelector('.study-palette')",'Analysis board');
  for (const [width,height] of [[320,680],[390,844],[1366,768]]) {
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await sleep(350);
    const sizes=await run("[...document.querySelectorAll('.study-edit-tools button')].map(b=>b.getBoundingClientRect().width)");
    assert.ok(sizes.length===4 && sizes.slice(0,3).every(n=>Math.abs(n-sizes[0])<1) && sizes[3]<sizes[0]);
    if(width===390) {
      await run("document.querySelector('.study-edit-tools').scrollIntoView({block:'center',behavior:'instant'})");
      await shot('narrow-setup');
    }
    if(width===1366) {
      await ready('[data-square=e2]');
      await shot('setup-'+width);
    }
    const overflow = await run("['.learn-nav','.study-panel','.study-palette','.learn-main'].map(s=>{const el=document.querySelector(s);return el.scrollWidth-el.clientWidth})");
    assert.ok(overflow.every(x=>x<=1),width+'px overflow '+overflow);
  }
  await drag('[data-square=e2]','[data-square=e4]');
  assert.equal(await run("document.querySelector('[data-square=e4] img')?.dataset.piece"),'wP');
  await click('[data-focus="study-Flip board"]');
  await sleep(200);
  const {x,y,width,height} = await rect('.learn-board');
  const image = await shot('diagram',{x,y,width,height,scale:1});
  await click('[data-focus="study-Flip board"]');
  await drag('[data-focus=piece-Q]','[data-square=c4]');
  assert.equal(await run("document.querySelector('[data-square=c4] img')?.dataset.piece"),'wQ');
  await drag('[data-square=c4]','[data-square=d5]');
  assert.equal(await run("document.querySelector('[data-square=d5] img')?.dataset.piece"),'wQ');
  const {root} = await cdp('DOM.getDocument',{});
  const {nodeId} = await cdp('DOM.querySelector',{nodeId:root.nodeId,selector:'.study-panel input[type=file]'});
  await cdp('DOM.setFileInputFiles',{nodeId,files:[image]});
  await waitFor(review,"/Check the position|Could not read/.test(document.querySelector('.study-panel').textContent)",'Image recognition');
  assert.equal(await run("document.querySelector('.study-input input').value.split(' ')[0]"),
    DEFAULT_POSITION.split(' ')[0].replace('8/8/PPPPPPPP','4P3/8/PPPP1PPP'));
  // One held stroke of the eraser clears every square it crosses.
  await click('[data-focus="study-Start position"]');
  await click('[data-focus=study-Eraser]');
  await drag('[data-square=a2]','[data-square=h2]');
  assert.equal(await run("document.querySelectorAll('.learn-square .piece-img').length"),24);
  await click('[data-focus=piece-B]');
  await drag('[data-square=h2]','[data-square=a2]');
  assert.equal(await run("document.querySelectorAll('.learn-square [data-piece=wB]').length"),10);
  await drag('[data-square=a2]','[data-square=h2]','right');
  assert.equal(await run("document.querySelectorAll('.learn-square .piece-img').length"),24);
  assert.equal(await run("document.querySelector('[data-focus=piece-B]').getAttribute('aria-pressed')"),'true');
  await click('[data-focus=castle-K]');
  assert.equal(await run("document.querySelector('.study-input input').value.split(' ')[2]"),'Qkq');
  await click('[data-focus="study-Start position"]');
  await click('.study-primary');
  await waitFor(review,"document.querySelector('.study-best')?.disabled===false",'Stockfish');
  await drag('[data-square=e2]','[data-square=e4]');
  await waitFor(review,"document.querySelector('.study-moves').textContent.includes('e4') && !document.querySelector('.study-best').disabled",'Move and evaluation');
  await click('.study-best');
  await waitFor(review,"document.querySelectorAll('.study-moves button').length===2 && !document.querySelector('.study-best').disabled",'Best move');
  assert.equal(await run("document.querySelectorAll('.study-engine .study-reason').length"),2);
  await shot('play');
  await click('[data-focus="study-Edit position"]');
  await click('[data-focus="study-Clear board"]');
  await click('.study-primary');
  assert.ok(await run("!!document.querySelector('.study-error')"));
  // Against a coach: the first move starts the game, and the portrait survives the redraws.
  await click('[data-focus="study-Start position"]');
  await click('.learn-nav [data-focus=play]');
  await waitFor(review,"!!document.querySelector('.coach-roster')",'Play');
  assert.equal(await run("document.querySelector('.learn-nav [aria-current]').textContent"),'Play');
  assert.equal(await run("document.querySelector('.study-tabs, .study-palette')"),null);
  await click('[data-focus=coach-nature_documentarian]');
  await waitFor(review,"!!document.querySelector('.coach-frame.ready')",'Naturalist');
  await sleep(1280);
  await shot('portrait');
  const stage = await rect('.coach-stage'), portrait = await rect('.coach-live');
  await click('[data-focus="study-Start game"]');
  await sleep(500);
  assert.equal((await rect('.coach-stage')).height,stage.height);
  assert.deepEqual(await rect('.coach-live'),portrait);
  const undo = '.coach-stage .coach-takeback';
  assert.ok(await run(`document.querySelector('${undo}').disabled`));
  await click('[data-focus="study-New game"]');
  await click('[data-focus=coach-drunk_uncle]');
  await waitFor(review,"!!document.querySelector('.coach-frame')",'Coach portrait');
  await run("window.coachFrame=document.querySelector('.coach-frame'); true");
  await drag('[data-square=e2]','[data-square=e4]');
  await drag('[data-square=g1]','[data-square=f3]');
  assert.equal(await run("document.querySelector('[data-square=f3].premove img')?.dataset.piece"),'wN');
  await shot('coach-premove');
  await waitFor(review,"document.querySelectorAll('.study-moves button').length===4",'Coach replies before and after the premove');
  assert.equal(await run("document.querySelectorAll('.premove').length"),0);
  assert.ok(await run("window.coachFrame===document.querySelector('.coach-frame')"));
  assert.equal(await run("document.querySelectorAll('.coach-stage.is-playing .coach-copy .coach-commentary').length"),1);
  assert.equal(await run("document.querySelector('.coach-rating, .coach-stage h2, .coach-status, .coach-commentary .study-reason')"),null);
  const checkTakeBack = async ()=>{
    const card = await rect('.coach-stage'), button = await rect(undo), comment = await rect('.coach-commentary');
    assert.ok(button.top>=card.top && button.top-card.top<16 && button.right<=card.right && card.right-button.right<16);
    assert.ok(button.bottom<=comment.top && comment.bottom<=card.bottom);
    assert.equal(await run(`document.querySelector('${undo}').disabled`),false);
  };
  await checkTakeBack();
  await shot('coach');
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await sleep(500);
  await run("document.querySelector('.coach-commentary').scrollIntoView({block:'center',behavior:'instant'})");
  await checkTakeBack();
  await shot('narrow-coach');
  // Force a longer reply even if the limited engine picked a quiet move.
  await run("document.querySelector('.coach-commentary').textContent='I develop the bishop, pressuring your knight on c6, which guards e5. Nobody earns a medal on the back rank.'");
  await checkTakeBack();
  assert.ok(await run("document.querySelector('.study-panel').scrollWidth<=document.querySelector('.study-panel').clientWidth+1"));
  await click(undo);
  assert.equal(await run("document.querySelectorAll('.study-moves button').length"),2);
  await cdp('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  await click('.learn-nav [data-focus=puzzles]');
  await waitFor(review,"!!document.querySelector('.learn-puzzles')",'Return to puzzles');
  console.log('Analysis board passed');
}
