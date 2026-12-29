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
  const drag = async (source,destination)=>{
    await ready(source);
    await ready(destination);
    const from = await rect(source), to = await rect(destination);
    for(const [type,r] of [['mousePressed',from],['mouseMoved',to],['mouseReleased',to]]) {
      await cdp('Input.dispatchMouseEvent',{type,button:'left',buttons:type==='mouseReleased'?0:1,x:r.x+r.width/2,y:r.y+r.height/2});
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
  await click('[data-focus="study-Start position"]');
  await click('.study-primary');
  await waitFor(review,"document.querySelector('.study-best')?.disabled===false",'Stockfish');
  await drag('[data-square=e2]','[data-square=e4]');
  await waitFor(review,"document.querySelector('.study-moves').textContent.includes('e4') && !document.querySelector('.study-best').disabled",'Move and evaluation');
  await click('.study-best');
  await waitFor(review,"document.querySelectorAll('.study-moves button').length===2 && !document.querySelector('.study-best').disabled",'Best move');
  await shot('play');
  await click('.study-primary');
  await click('[data-focus="study-Clear board"]');
  await click('.study-primary');
  assert.ok(await run("!!document.querySelector('.study-error')"));
  // Against a coach: the first move starts the game, and the portrait survives the redraws.
  await click('[data-focus="study-Start position"]');
  await click('[data-focus="study-Play a coach"]');
  await click('[data-focus=coach-drunk_uncle]');
  await waitFor(review,"!!document.querySelector('.coach-frame')",'Coach portrait');
  await run("window.coachFrame=document.querySelector('.coach-frame'); true");
  await drag('[data-square=e2]','[data-square=e4]');
  await waitFor(review,"document.querySelectorAll('.study-moves button').length===2",'Coach reply');
  assert.ok(await run("window.coachFrame===document.querySelector('.coach-frame')"));
  await shot('coach');
  await click('.learn-nav [data-focus=puzzles]');
  await waitFor(review,"!!document.querySelector('.learn-puzzles')",'Return to puzzles');
  console.log('Analysis board passed');
}
