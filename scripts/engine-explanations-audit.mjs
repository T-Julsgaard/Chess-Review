import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

// Authored synthetic move sequence; no external games or extra engine searches.
// node scripts/learning-browser.mjs --working-tree --engine-explanations
export async function auditLearning({review,call,evaluate,waitFor,sleep,out}) {
  const run=code=>evaluate(review,code),results=[];
  await call('Page.bringToFront',{},review.sessionId);
  const shot=async name=>{
    if(process.argv.includes('--no-screenshots'))return;
    const result=await call('Page.captureScreenshot',{format:'png'},review.sessionId);
    await fs.writeFile(path.join(out,name+'.png'),Buffer.from(result.data,'base64'));
  };
  await run(`import('./analysis.js').then(async m=>{
    const {Chess}=await import('./lib/chess.js'),board=new Chess(),positions=[{fen:board.fen()}];
    for(const san of ['f3','e5','g4','Qh4#']) {const move=board.move(san);positions.push({...move,fen:board.fen()});}
    Object.assign(m.S,{positions,total:4,idx:3,analyzing:false,progress:4,
      evals:[{cp:0},{cp:-30},{cp:-30},{mate:-1},{mate:0}],
      bests:[null,null,{pv:'g2g3 d7d5'},{pv:'d8h4'},null],
      classif:[null,'inacc','best','blunder','best'],moveGrades:[],_panelNeedsLive:false});
    m.S.settings.moveAnim=false;m.S.settings.showThreat=false;
    await m.setCoachEngineReplies(false);await m.setCoach('old_soviet');m.go(3);
  })`);
  await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  if (process.argv.includes('--layout-only')) {
    await run("import('./analysis.js').then(m=>{m.S.settings.uiAnim=false;return m.setCoachEngineReplies(true);})");
    return auditWrapping({run,call,review,sleep,shot,waitFor,out});
  }
  for(const [width,height] of [[1920,1080],[1366,768],[390,844]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false},review.sessionId);
    await sleep(150);
    await run("import('./analysis.js').then(m=>m.setCoachEngineReplies(false))");
    await shot(`coach-${width}`);
    await run("document.querySelector('.ip-explanations-toggle').click()");
    await waitFor(review,"!document.querySelector('.coach-frame')",'Coach exit animation');
    await run("import('./analysis.js').then(m=>m.go(0))");
    await waitFor(review,"document.querySelector('.insight-panel .ip-text').textContent==='Use ← and → to step through the game.'",'Starting hint');
    const hintTop=await run("document.querySelector('.insight-panel .ip-text').getBoundingClientRect().top");
    await shot(`starting-hint-${width}`);
    await run("import('./analysis.js').then(m=>m.go(1))");
    const explanationTop=await run("document.querySelector('.insight-panel .ip-text').getBoundingClientRect().top");
    assert.ok(Math.abs(hintTop-explanationTop)<1,'Starting hint aligns with the first explanation');
    await run("Promise.all(document.querySelector('.insight-panel .ip-text').getAnimations({subtree:true}).map(animation=>animation.finished.catch(()=>{}))).then(()=>true)");
    await shot(`first-explanation-${width}`);
    await run("import('./analysis.js').then(m=>m.go(3))");
    const state=await run(`(()=>{
      const toggle=document.querySelector('.ip-explanations-toggle'),close=document.querySelector('.ip-close-game');
      const t=toggle.getBoundingClientRect(),x=close.getBoundingClientRect();
      return {on:toggle.getAttribute('aria-checked'),beforeClose:t.right<=x.left,
        assessment:document.querySelector('.ip-assessment')?.textContent,
        portrait:!!document.querySelector('.coach-frame'),
        overflow:document.documentElement.scrollWidth>innerWidth};
    })()`);
    assert.equal(state.on,'true');assert.equal(state.beforeClose,true);
    assert.equal(state.assessment,'g4 is a blunder.');assert.equal(state.portrait,false);
    assert.equal(await run("document.querySelector('.ip-assessment').childElementCount"),0);
    assert.equal(state.overflow,false);
    assert.equal(await run("!!document.querySelector('.ip-assessment-row > .ip-badge')"),true);
    await run("document.querySelector('.ip-show-threat').click()");await sleep(50);
    assert.equal(await run("!!document.querySelector('svg.threat-arrow')"),true);
    const visible=await run(`(()=>{
      const body=document.querySelector('.insight-panel .ip-body').getBoundingClientRect();
      const head=document.querySelector('.ip-assessment').getBoundingClientRect();
      const text=document.querySelector('.insight-panel .ip-text').getBoundingClientRect();
      return head.top>=body.top&&text.bottom<=body.bottom;
    })()`);
    if(width>=1366)assert.equal(visible,true,'Assessment and explanation should fit together');
    await shot(`explanation-threat-${width}`);
    const singleLine=await run(`(()=>{
      const body=document.querySelector('.insight-panel .ip-body'),text=body.querySelector('.ip-text');
      text.textContent='One concise explanation.';
      return {badgeTop:body.querySelector('.ip-badge').getBoundingClientRect().top-body.getBoundingClientRect().top,
        textTop:text.getBoundingClientRect().top-body.getBoundingClientRect().top};
    })()`);
    // A deliberate line break reproduces the small vertical scroll range.
    await run(`(()=>{
      const text=document.querySelector('.insight-panel .ip-text');
      text.replaceChildren('Queen d6 takes the bishop.',document.createElement('br'),'Better was Bishop f4.');
    })()`);
    const fixedComment=await run(`(()=>{
      const body=document.querySelector('.insight-panel .ip-body');
      const b=body.getBoundingClientRect(),badge=body.querySelector('.ip-badge').getBoundingClientRect();
      const text=body.querySelector('.ip-text').getBoundingClientRect();
      body.scrollTop=100;body.scrollTop=-100;
      return {scrollTop:body.scrollTop,overflow:getComputedStyle(body).overflowY,
        unmoved:text.top===body.querySelector('.ip-text').getBoundingClientRect().top,
        badgeVisible:badge.top>=b.top&&badge.bottom<=b.bottom,
        bodyHeight:b.height,badgeTop:badge.top-b.top,badgeHeight:badge.height,textHeight:text.height,
        textTop:text.top-b.top,textVisible:text.bottom<=b.bottom};
    })()`);
    assert.equal(fixedComment.overflow,'clip');assert.equal(fixedComment.scrollTop,0);
    assert.equal(fixedComment.unmoved,true);
    assert.equal(fixedComment.badgeVisible,true,'Badge should stay visible with a two-line comment: '+JSON.stringify({width,...fixedComment}));
    assert.equal(fixedComment.textVisible,true,'Two-line comment should fit');
    assert.ok(Math.abs(fixedComment.badgeTop-singleLine.badgeTop)<1,'Badge stays at the same top position');
    assert.ok(Math.abs(fixedComment.textTop-singleLine.textTop)<1,'Comment stays at the same top position');
    await shot(`two-line-locked-${width}`);
    await run("import('./analysis.js').then(m=>m.go(2))");
    assert.equal(await run("!!document.querySelector('svg.threat-arrow')"),false);
    await run("import('./analysis.js').then(m=>m.go(3))");
    results.push({width,height,...state,fixedComment,threatCleared:true});
  }
  // Use native keyboard input to verify the switch's Space activation and focus.
  await run("document.querySelector('.ip-explanations-toggle').focus()");
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32},review.sessionId);
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32},review.sessionId);
  await sleep(100);
  assert.equal(await run("document.activeElement.matches('.ip-explanations-toggle[aria-checked=false]')"),true);
  assert.equal(await run("!!document.querySelector('.coach-frame')"),true);
  // The thumb slides both ways while a game is being analyzed as well as afterwards.
  for(const analyzing of [true,false]) {
    await run(`import('./analysis.js').then(async m=>{m.S.analyzing=${analyzing};await m.setCoachEngineReplies(false);})`);
    assert.equal(await run("!!document.querySelector('.ip-analyzing')"),analyzing);
    await sleep(300);
    for(const on of [true,false]) {
      const slide=await run(`new Promise(resolve=>{
        const toggle=document.querySelector('.ip-explanations-toggle'),thumb=toggle.querySelector('.ip-toggle-thumb');
        thumb.addEventListener('transitionend',event=>{if(event.propertyName==='transform')resolve({ended:true,checked:toggle.getAttribute('aria-checked')});});
        setTimeout(()=>resolve({ended:false,checked:document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked')}),2000);
        toggle.click();
      })`);
      assert.deepEqual(slide,{ended:true,checked:String(on)},'Switch slides, analyzing: '+analyzing);
    }
  }
  // Both move links must fit for the hover checks below.
  await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false},review.sessionId);
  await sleep(200);
  await run("import('./analysis.js').then(async m=>{m.S.settings.uiAnim=true;await m.setCoachEngineReplies(true);m.go(2);m.go(3);})");
  const writing=await run(`(()=>{
    const node=document.querySelector('.insight-panel .ip-text'),r=node.getBoundingClientRect();
    return {text:node.textContent,rect:{x:r.x,y:r.y,width:r.width,height:r.height},
      hidden:[...node.querySelectorAll('.ip-written-char')].some(n=>+getComputedStyle(n).opacity<1)};
  })()`);
  assert.equal(writing.hidden,true,'Explanation should write out progressively');
  // Sample rendered frames instead of assuming Chrome has painted after 200ms.
  const ink=await run(`new Promise(resolve=>{
    const start=performance.now();
    function sample(){
      const opacity=[...document.querySelectorAll('.ip-text .ip-written-char')].map(n=>+getComputedStyle(n).opacity);
      if(opacity.includes(1)||performance.now()-start>2000)resolve(opacity);
      else requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  })`);
  assert.ok(ink.includes(0)&&ink.includes(1),'Text should be partway through typing');
  assert.ok(ink.every(opacity=>opacity===0||opacity===1),'Characters appear crisply, without fading');
  await shot('typing-explanation');
  await run("import('./analysis.js').then(m=>m.go(3))");
  assert.equal(await run("parseFloat(document.querySelector('.ip-written-char').style.getPropertyValue('--ink-delay'))<0"),true);
  // Wait for Chrome's actual animation timeline after the repaint, rather than
  // assuming wall-clock sleep also guarantees all delayed animations have run.
  await waitFor(review,"[...document.querySelectorAll('.insight-panel .ip-written-char')].every(n=>+getComputedStyle(n).opacity===1)",'Visible explanation after refitting');
  const finished=await run(`(()=>{
    const node=document.querySelector('.insight-panel .ip-text'),r=node.getBoundingClientRect();
    return {text:node.textContent,rect:{x:r.x,y:r.y,width:r.width,height:r.height},
      visible:[...node.querySelectorAll('.ip-written-char')].every(n=>+getComputedStyle(n).opacity===1),
      pending:[...node.querySelectorAll('.ip-written-char')].filter(n=>+getComputedStyle(n).opacity<1).slice(-3).map(n=>({
        text:n.textContent,delay:n.style.getPropertyValue('--ink-delay'),animations:n.getAnimations().map(a=>({time:a.currentTime,state:a.playState,timing:a.effect.getComputedTiming()}))}))};
  })()`);
  assert.equal(finished.visible,true,JSON.stringify(finished));assert.equal(finished.text,writing.text);
  assert.deepEqual(finished.rect,writing.rect,'Writing must preserve line wrapping and alignment');
  // The render budget includes one final character interval after the last
  // glyph appears; allow it to elapse before checking plain-text cleanup.
  await sleep(50);
  await run("import('./analysis.js').then(m=>m.go(3))");
  const settled=await run(`(()=>{
    const node=document.querySelector('.insight-panel .ip-text'),r=node.getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height};
  })()`);
  assert.deepEqual(settled,writing.rect,'Settled plain text must keep the same layout');
  assert.equal(await run("!!document.querySelector('.ip-written-char')"),false);
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]},review.sessionId);
  await run("import('./analysis.js').then(m=>{m.go(2);m.go(3);})");
  assert.equal(await run("!!document.querySelector('.ip-written-char')"),false);
  await run(`window.previewPiece=square=>{
    const index=(8-Number(square[1]))*8+square.charCodeAt(0)-97;
    return document.querySelector('.move-preview')?.children[index]?.querySelector('.piece-img')?.dataset.piece;
  }`);
  const reviewState=()=>run("import('./analysis.js').then(m=>JSON.stringify([m.S.idx,m.S.analysisMode,m.S.variation,m.S.evals,m.S.bests,m.S.classif,m.S.moveGrades]))");
  const beforePreview=await reviewState();
  for(const [label,square,piece] of [['Queen h4','h4','bQ'],['Pawn g3','g3','wP']]) {
    await run("import('./analysis.js').then(m=>m.go(3))");
    await run(`([...document.querySelectorAll('.insight-panel .ip-move-link')].find(n=>n.textContent===${JSON.stringify(label)})).dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'}))`);
    assert.equal(await run(`previewPiece('${square}')`),piece);
    assert.equal(await run("document.querySelector('.move-preview .sq-badge').dataset.badgeCategory"),'best');
    assert.equal(await run(`document.querySelector('.move-preview .sq-badge').parentElement.querySelector('.piece-img').dataset.piece`),piece);
    assert.equal(await run("document.querySelector('.move-preview').getAnimations({subtree:true}).length"),0);
    assert.equal(await reviewState(),beforePreview);
    await run(`([...document.querySelectorAll('.insight-panel .ip-move-link')].find(n=>n.textContent===${JSON.stringify(label)})).dispatchEvent(new PointerEvent('pointerleave'))`);
    assert.equal(await run("!!document.querySelector('.move-preview')"),false);
  }
  // Real pointer input: hover holds, leaving reverses, clicking opens the line.
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false},review.sessionId);
  await call('Emulation.setEmulatedMedia',{features:[]},review.sessionId);
  await run("import('./analysis.js').then(m=>{m.S.settings.moveAnim=true;m.go(3);})");
  const point=await run("(()=>{const r=document.querySelector('.ip-move-link').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',...point},review.sessionId);
  const slideAtScale=await run(`(()=>{
    const layer=document.querySelector('.move-preview'),animation=layer.getAnimations({subtree:true})[0];
    const transform=new DOMMatrix(animation.effect.getKeyframes()[0].transform);
    const from=layer.children[3].getBoundingClientRect(),to=layer.children[39].getBoundingClientRect();
    const scale=layer.getBoundingClientRect().width/layer.offsetWidth;
    return Math.abs(transform.m41*scale-(from.x-to.x))<1&&Math.abs(transform.m42*scale-(from.y-to.y))<1;
  })()`);
  assert.equal(slideAtScale,true,'Piece animation must start at the origin square in a scaled panel');
  await sleep(240);
  assert.equal(await run("previewPiece('h4')"),'bQ');
  assert.equal(await run("getComputedStyle(document.querySelector('.board > .sq')).visibility"),'hidden');
  assert.equal(await run("getComputedStyle(document.querySelector('.move-preview > .sq')).visibility"),'visible');
  const aligned=await run("(()=>{const a=document.querySelector('.board').getBoundingClientRect(),b=document.querySelector('.move-preview').getBoundingClientRect();return Math.abs(a.x-b.x)<1&&Math.abs(a.y-b.y)<1&&Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1;})()");
  assert.equal(aligned,true,'Preview layer must cover the board at the current panel scale');
  await sleep(1300);assert.equal(await run("previewPiece('h4')"),'bQ');
  await shot('move-preview-hover');
  // Interrupt a queen slide in both directions. Each reversal should start
  // where the queen actually is, even in a scaled board.
  const jumps=await run(`(()=>{
    const link=document.querySelector('.ip-move-link'), jumps=[];
    for(let i=0;i<8;i++){
      const layer=document.querySelector('.move-preview');
      const animation=layer.getAnimations({subtree:true})[0];
      if(animation){
        animation.pause();
        animation.currentTime=animation.effect.getTiming().duration*.2;
      }
      const queen=()=>document.querySelector('.move-preview [data-piece="bQ"]').getBoundingClientRect();
      const before=queen();
      link.dispatchEvent(new PointerEvent(i%2?'pointerenter':'pointerleave',{pointerType:'mouse'}));
      const after=queen();
      jumps.push(Math.hypot(before.x-after.x,before.y-after.y));
    }
    return jumps;
  })()`);
  assert.ok(jumps.every(distance=>distance<1),`Queen jumped between frames: ${jumps}`);
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0},review.sessionId);
  await sleep(260);assert.equal(await run("!!document.querySelector('.move-preview')"),false);
  assert.equal(await reviewState(),beforePreview);
  assert.equal(await run("document.querySelector('.ip-move-link').tagName"),'BUTTON');
  assert.equal(await run("document.querySelector('.ip-move-link').tabIndex"),0);
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',...point},review.sessionId);
  await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point},review.sessionId);
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point},review.sessionId);
  const analysisMove=()=>run("import('./analysis.js').then(({S})=>[S.analysisMode,S.variation?.branchIdx,S.variation?.positions[S.variation.idx].san])");
  assert.deepEqual(await analysisMove(),[true,3,'Qh4#']);
  assert.equal(await run("!!document.querySelector('.move-preview')"),false);
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0},review.sessionId);
  await sleep(900);
  assert.equal(await run("document.querySelectorAll('.board [data-piece=\"bQ\"]').length"),1);
  assert.equal(await run("!!document.querySelector('.board > .sq:nth-child(40) [data-piece=\"bQ\"]')"),true);
  await shot('move-link-analysis');
  await run("import('./analysis.js').then(m=>m.exitAnalysis())");
  assert.equal(await reviewState(),beforePreview);
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',...point},review.sessionId);
  await sleep(240);assert.equal(await run("previewPiece('h4')"),'bQ');
  await run("import('./analysis.js').then(m=>m.go(2))");
  await sleep(1300);
  assert.equal(await run("!!document.querySelector('.move-preview')"),false);
  assert.equal(await run("import('./analysis.js').then(m=>m.S.idx)"),2);
  // Give the full explanation room for both moves before tabbing to the alternative.
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0},review.sessionId);
  await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false},review.sessionId);
  await sleep(200);
  await run("import('./analysis.js').then(m=>m.go(3))");
  await run("document.querySelector('.ip-move-link').focus()");
  for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'Tab',code:'Tab',windowsVirtualKeyCode:9},review.sessionId);
  assert.equal(await run("document.activeElement.textContent"),'Pawn g3');
  for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13},review.sessionId);
  assert.deepEqual(await analysisMove(),[true,2,'g3']);
  await run("import('./analysis.js').then(m=>m.exitAnalysis(3))");
  await auditWrapping({run,call,review,sleep,shot,waitFor,out});
  await fs.writeFile(path.join(out,'engine-explanations.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify({out,cases:results.length,keyboard:'passed',moveLinks:'passed'}));
}

async function auditWrapping({run,call,review,sleep,shot,waitFor,out}) {
  // An absolute pin with a consequence long enough to wrap on a narrow board.
  await run(`import('./analysis.js').then(async m=>{
    m.exitAnalysis();const {Chess}=await import('./lib/chess.js'),board=new Chess(),positions=[{fen:board.fen()}];
    for(const san of ['e4','e5','Nf3','d6','d4','Nc6']){const move=board.move(san);positions.push({...move,fen:board.fen()});}
    Object.assign(m.S,{positions,total:6,idx:6,evals:positions.map(()=>({cp:0})),classif:positions.map(()=>null),
      bests:positions.map(()=>null)});
    m.S.classif[6]='mistake';m.S.bests[6]={pv:'f1b5'};m.go(6);
  })`);
  const wrapping=[];
  for(const [width,height] of [[1920,1080],[1366,768],[390,844]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false},review.sessionId);await sleep(100);
    wrapping.push(await run(`(async()=>{
      const {S}=await import('./analysis.js'),{explainMove}=await import('./lib/move-explanation.js');
      const result=explainMove({beforeFen:S.positions[5].fen,afterFen:S.positions[6].fen,category:'mistake',afterPv:'f1b5'});
      const text=document.querySelector('.insight-panel .ip-text'),r=text.getBoundingClientRect(),scale=r.width/text.offsetWidth;
      const lineHeight=parseFloat(getComputedStyle(text).lineHeight)*scale;
      const previous=document.createElement('div');previous.className='ip-text';
      previous.textContent=[...result.summaryParts,{text:' '},...result.detailParts].map(p=>p.move?.san||p.text).join('');
      text.after(previous);const previousLines=Math.round(previous.getBoundingClientRect().height/lineHeight);previous.remove();
      const panel=document.querySelector('.insight-panel').getBoundingClientRect();
      return {width:innerWidth,previousSanLines:previousLines,readableLines:Math.round(r.height/lineHeight),text:text.textContent,
        fullyVisible:r.bottom<=panel.bottom,movesBelow:document.querySelector('.mod[data-mod=moves]').getBoundingClientRect().top>=panel.bottom};
    })()`));
    await shot(`natural-wrapping-${width}`);
  }
  assert.ok(wrapping.some(row=>row.previousSanLines>=3),'Existing explanations can naturally wrap beyond two lines');
  for (const row of wrapping) assert.ok(row.readableLines <= 2 && row.fullyVisible, JSON.stringify(row));
  assert.equal(wrapping.find(row=>row.width===390).movesBelow,true,'The following panel must move down with the taller explanation');
  // Force an actual explanation beyond the limit, then resize without a repaint.
  // Use the same move evidence and links as the natural-wrapping case above.
  for (const [width,height] of [[1366,768],[390,844]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false},review.sessionId);
    const expected=await run(`import('./analysis.js').then(async m=>{
      m.S.settings.uiAnim=false;m.go(6);
      const text=document.querySelector('.insight-panel .ip-text');
      text.style.width='1000px';text.style.fontSize='16px';
      const {explainMove}=await import('./lib/move-explanation.js'),S=m.S;
      const result=explainMove({beforeFen:S.positions[5].fen,afterFen:S.positions[6].fen,
        category:S.classif[6],beforeScore:S.evals[5],afterScore:S.evals[6],
        afterPv:'f1b5',viewerSide:S.playerKnown===true?S.meSide:null});
      return {compact:result.shorter.at(-1).map(part=>part.text).join(''),full:result.summary+' '+result.detail};
    })`);
    await waitFor(review,`document.querySelector('.insight-panel .ip-text').textContent===${JSON.stringify(expected.full)}`,'Wide explanation restores detail');
    await run("document.querySelector('.insight-panel .ip-text').style.width='245px'");
    await waitFor(review,`document.querySelector('.insight-panel .ip-text').textContent===${JSON.stringify(expected.compact)}`,'Overflow keeps the pin and both targets');
    const limited=await run(`(()=>{
      const text=document.querySelector('.insight-panel .ip-text'),style=getComputedStyle(text);
      return {lines:text.scrollHeight/parseFloat(style.lineHeight),clamp:style.webkitLineClamp,
        visible:text.getBoundingClientRect().bottom<=text.parentElement.getBoundingClientRect().bottom+1,
        moves:[...text.querySelectorAll('.ip-move-link')].map(node=>node.textContent)};
    })()`);
    assert.ok(limited.lines<=2.05,JSON.stringify({width,...limited}));
    assert.equal(limited.visible,true,'The limited explanation stays inside its panel');
    assert.ok(+limited.clamp>=1&&+limited.clamp<=2);assert.deepEqual(limited.moves,['Bishop b5']);
    // Show the unclipped full text in a clone for a before screenshot.
    await run(`(()=>{
      const text=document.querySelector('.insight-panel .ip-text'),clone=text.cloneNode(true);
      clone.classList.remove('ip-explanation-limited');clone.textContent=${JSON.stringify(expected.full)};
      text.style.display='none';text.after(clone);window.__overflowBefore=clone;
    })()`);
    await shot(`explanation-overflow-before-${width}`);
    await run("window.__overflowBefore.remove();document.querySelector('.insight-panel .ip-text').style.removeProperty('display')");
    await sleep(100);await shot(`explanation-overflow-after-${width}`);
    await run("document.querySelector('.insight-panel .ip-text').style.width='1000px'");
    await waitFor(review,`document.querySelector('.insight-panel .ip-text').textContent===${JSON.stringify(expected.full)}`,'Resize restores detail and links');
    assert.equal(await run("document.querySelectorAll('.insight-panel .ip-text .ip-move-link').length"),1);
  }
  await fs.writeFile(path.join(out,'explanation-wrapping.json'),JSON.stringify(wrapping,null,2));
  console.log(JSON.stringify({out,wrapping}));
}
