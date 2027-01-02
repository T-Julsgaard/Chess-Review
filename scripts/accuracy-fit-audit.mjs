import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

export async function auditLearning({review, call, evaluate, waitFor, sleep, out}) {
  const run = expression => evaluate(review, expression);
  await run("document.querySelector('.learning-announcement')&&document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  await waitFor(review,"!document.querySelector('#startup')&&import('./analysis.js').then(m=>m.S.positions.length>4&&!m.S.analyzing)",'Completed review');
  await run("import('./analysis.js').then(async m=>{await m.applyUiSetup('modern');m.S.settings.moveAnim=false;m.renderStats()})");
  const snapshot=()=>run("import('./analysis.js').then(m=>JSON.stringify({layout:m.S.layout,idx:m.S.idx,acc:m.S.acc,stats:m.S.gameStats}))");
  const original=await snapshot(),evidence=[];
  for(const busy of [false,true]) {
    await run(`import('./analysis.js').then(m=>{m.S.analyzing=${busy};m.renderStats()})`);
    for(const [width,height]of [[1920,1080],[2560,1440],[3840,2160],[1920,919],[1920,880],[1920,800],[1536,704],[1366,768],[1280,600],[1280,560],[1100,480],[820,900],[1366,657],[1280,590]]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false},review.sessionId);
      await sleep(250);
      await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
      const boxes=await run("JSON.stringify([...document.querySelectorAll('.mod')].map(n=>n.getBoundingClientRect().toJSON()))");
      for(const page of [0,1]) {
        await run(`import('./analysis.js').then(m=>m.setAccuracyPage(${page}))`);
        await waitFor(review,"!document.querySelector('.acc-turn-leaf,.acc-reveal-slot') && !document.querySelector('.acc-nav-current').getAnimations().length",'Settled Accuracy panel');
        await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
        const fit=await run(`(()=>{
          const body=document.querySelector('.acc-fit-page'),content=body.querySelector('.acc-fit-content'),r=body.getBoundingClientRect();
          return {body:body.clientHeight,content:body.scrollHeight,horizontal:body.scrollWidth-body.clientWidth,
            zoom:Number(content.style.zoom),overflowY:getComputedStyle(body).overflowY,scrollbar:body.offsetWidth-body.clientWidth,
            dials:content.querySelectorAll('.acc-dial').length,phases:content.querySelectorAll('.phase-report-row').length,
            compact:content.classList.contains('acc-compact'),
            labelsAligned:[...content.querySelectorAll('.phase-report-row')].every(row=>{
              const label=row.querySelector('.phase-report-name').getBoundingClientRect();
              const [left,right]=[...row.querySelectorAll('.phase-report-cell')].map(n=>n.getBoundingClientRect());
              if(!content.classList.contains('acc-compact'))return label.bottom<=Math.min(left.top,right.top)
                && Math.abs(label.left+label.width/2-(left.left+right.right)/2)<1;
              return left.right<=label.left && label.right<=right.left &&
                Math.abs(label.top+label.height/2-left.top-left.height/2)<1;
            }),
            rows:content.querySelectorAll('.qbreak-row').length,
            row:parseFloat(content.style.getPropertyValue('--q-row'))||null,
            labelFont:Math.min(...[...content.querySelectorAll('.qlabel .nm')].map(n=>parseFloat(getComputedStyle(n).fontSize))),
            visible:[...content.querySelectorAll('.phase-rating,.phase-report-row,.qbreak-row')].every(n=>n.getBoundingClientRect().bottom<=r.bottom+.5),
            columns:new Set([...content.querySelectorAll('.qbreak-row')].map(n=>Math.round(n.getBoundingClientRect().left))).size,
            boxes:JSON.stringify([...document.querySelectorAll('.mod')].map(n=>n.getBoundingClientRect().toJSON()))};})()`);
        evidence.push({width,height,page,busy,...fit});
        await fs.writeFile(path.join(out,'accuracy-fit.json'),JSON.stringify(evidence,null,2));
        assert.equal(fit.horizontal,0);
        if(page===0){assert.equal(fit.content,fit.body,'No scrolling: '+JSON.stringify(evidence.at(-1)));assert.equal(fit.visible,true);}
        else {
          // Quality tightens its rows first, keeping text readable; only past the
          // 13px row minimum is a remainder zoomed, down to 10px labels. Below that
          // (the shortest windows) it scrolls without drawing a scroll bar.
          assert.ok(fit.zoom===1||fit.row===13,'Zoom the Quality list only past its minimum row height: '+JSON.stringify(evidence.at(-1)));
          assert.ok(fit.labelFont*fit.zoom>=10,'Readable category labels: '+JSON.stringify(evidence.at(-1)));
          if(fit.content>fit.body)assert.ok(fit.zoom<=.85&&fit.scrollbar===0,'Scroll quietly only at the legible minimum: '+JSON.stringify(evidence.at(-1)));
          else assert.equal(fit.visible,true);
        }
        if(width===1920&&height===919)assert.equal(fit.zoom,1,'Restore the original size when it fits');
        // Fitted pages hide only sub-pixel remainders (no scroll bar at 125%/150% scaling); nothing visible is clipped.
        if(fit.content<=fit.body)assert.equal(fit.visible,true,'Fit the data without clipping it');
        assert.equal(fit.boxes,boxes,'Keep the surrounding panels and page dimensions unchanged');
        if(page===0){
          assert.equal(fit.dials,2);assert.equal(fit.phases,3);
          assert.ok(fit.labelsAligned,`Phase labels aligned at ${width}x${height}`);
          if(width===1920&&height===1080)assert.equal(fit.compact,false,'Keep labels above the scores on desktop');
          if(!busy){
            const clip=await run("document.querySelector('.accuracy-panel').getBoundingClientRect().toJSON()");
            const panel=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...clip,scale:1}},review.sessionId);
            await fs.writeFile(path.join(out,`overview-${width}x${height}.png`),Buffer.from(panel.data,'base64'));
          }
        }
        else {assert.equal(fit.rows,10);assert.equal(fit.columns,1,'Keep the existing single category list');}
        const shot=await call('Page.captureScreenshot',{format:'png'},review.sessionId);
        await fs.writeFile(path.join(out,`accuracy-fit-${busy?'pending':'complete'}-${page}-${width}x${height}.png`),Buffer.from(shot.data,'base64'));
      }
    }
  }
  await run("import('./analysis.js').then(m=>{m.S.analyzing=false;m.renderStats()})");
  assert.equal(await snapshot(),original,'Preserve the saved layout and review');
  console.log('Accuracy labels fit above the scores or between them in compact mode. Evidence: '+out);
}
