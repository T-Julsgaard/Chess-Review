import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

export async function auditLearning({review, call, evaluate, waitFor, sleep, out}) {
  const run = expression => evaluate(review, expression);
  const resize = async (width, height) => {
    await call('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile: false}, review.sessionId);
    // Let viewport fitting and the Engine panel's height transition settle before measuring.
    await sleep(750);
  };
  const shot = async name => {
    const clip = await run(`(()=>{const r=document.querySelector('.accuracy-panel').getBoundingClientRect();
      const tip=document.querySelector('.q-tip.show')?.getBoundingClientRect() || r;
      const left=Math.min(r.left,tip.left), right=Math.max(r.right,tip.right);
      return {x:left+scrollX,y:r.y+scrollY,width:right-left,height:r.height,scale:tip===r?2:1}})()`);
    const image = await call('Page.captureScreenshot', {format:'png', clip, captureBeyondViewport:true}, review.sessionId);
    await fs.writeFile(path.join(out, name + '.png'), Buffer.from(image.data, 'base64'));
  };
  async function checkGreatHint() {
    // Both unavailable counts should reveal the same explanation as the label.
    for (const selector of ['.ct.left', '.qlabel', '.ct:not(.left)']) {
      const point = await run(`(()=>{const row=document.querySelector('[data-category="great"]').closest('.qbreak-row');
        const r=row.querySelector('${selector}').getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2,values:[...row.querySelectorAll('.ct')].map(n=>n.textContent)}})()`);
      assert.deepEqual(point.values,['—','—']);
      await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y},review.sessionId);
      await waitFor(review, "Array.from(document.querySelectorAll('.q-tip.show')).some(tip => getComputedStyle(tip).opacity === '1')", 'Great tooltip');
      assert.match(await run("document.querySelector('.q-tip.show .q-tip-body')?.textContent"),/add a second analysis line/);
      if (selector === '.qlabel') await shot('modern-quality-great');
      await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0},review.sessionId);
      await sleep(220);
      assert.equal(await run("!!document.querySelector('.q-tip.show')"),false);
    }
  }
  const header = () => run(`(()=>{const p=document.querySelector('.accuracy-panel'),b=p.getBoundingClientRect();
    return [...p.querySelectorAll('.acc-player,.acc-name')].map(n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);
      return {x:r.x-b.x,y:r.y-b.y,width:r.width,height:r.height,font:s.font,bg:s.backgroundColor,border:s.border,text:n.textContent}})})()`);
  await call('Page.bringToFront', {}, review.sessionId);
  await waitFor(review, "!document.querySelector('#startup')", 'Review ready');
  await run("document.querySelector('.learning-announcement')&&document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  await run("import('./analysis.js').then(async m=>{await m.applyUiSetup('modern');m.S.settings.moveAnim=false;m.renderStats()})");
  if (process.argv.includes('--great-shortcut')) {
    await resize(1920,1080);
    await run("import('./analysis.js').then(m=>m.setAccuracyPage(1))");
    await waitFor(review, "!document.querySelector('.acc-turn-leaf') && !!document.querySelector('.engine-minimal-add:enabled')", 'Great shortcut');
    await checkGreatHint();
    const point = await run(`(()=>{const r=document.querySelector('[data-category="great"]').getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
    for (const clickCount of [1,2]) {
      for (const type of ['mousePressed','mouseReleased']) {
        await call('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount},review.sessionId);
      }
    }
    await waitFor(review, "!!document.querySelector('.engine-minimal-remove') && !document.querySelector('.qbreak-row.unavailable')", 'Two analysis lines');
    const {settings} = await run("chrome.storage.local.get('settings')");
    assert.equal(settings.engineLines,2);
    assert.equal(settings.classifyLines,2);
    console.log('Great shortcut enabled and saved exactly two lines. Screenshots: '+out);
    return;
  }
  const original = await run("import('./analysis.js').then(m=>JSON.stringify({acc:m.S.acc,stats:m.S.gameStats,idx:m.S.idx,counts:m.S.counts,layout:m.S.layout}))");
  const evidence = [];
  for (const design of ['distribution']) {
    await run(`import('./analysis.js').then(m=>{m.S.settings.accuracyQualityDesign='${design}';m.renderStats()})`);
    for (const [width,height] of [[1920,1080],[1920,919],[1366,768],[1280,600],[1100,480],[820,900],[1366,657],[1280,590]]) {
      await resize(width,height);
      await run("import('./analysis.js').then(m=>m.setAccuracyPage(0))");
      await waitFor(review, "!document.querySelector('.acc-turn-leaf')", 'Overview transition');
      const overview = await header();
      const panel = await run("document.querySelector('.accuracy-panel').getBoundingClientRect().toJSON()");
      await run("import('./analysis.js').then(m=>m.setAccuracyPage(1))");
      await waitFor(review, "!document.querySelector('.acc-turn-leaf')", 'Quality transition');
      assert.equal(await run("!!document.querySelector('.quality-summary')"),false);
      assert.deepEqual(await header(),overview,'Names match overview style and coordinates at '+width+'x'+height);
      assert.deepEqual(await run("document.querySelector('.accuracy-panel').getBoundingClientRect().toJSON()"),panel);
      const fit = await run(`(()=>{
        const p=document.querySelector('.accuracy-panel'),b=p.querySelector('.acc-page'),list=p.querySelector('.qbreak').getBoundingClientRect();
        const names=p.querySelector('.acc-players').getBoundingClientRect(),body=b.getBoundingClientRect();
        return {width:innerWidth,height:innerHeight,panel:p.getBoundingClientRect().toJSON(),body:b.clientHeight,content:b.scrollHeight,
          overflow:b.scrollWidth-b.clientWidth,windowOverflow:document.documentElement.scrollWidth-innerWidth,rows:p.querySelectorAll('.qbreak-row').length,
          topGap:list.top-names.bottom,bottomGap:body.bottom-list.bottom,
          zoom:Number(p.querySelector('.acc-fit-content')?.style.zoom||1),row:parseFloat(p.querySelector('.acc-fit-content')?.style.getPropertyValue('--q-row'))||null,
          labelFont:Math.min(...[...p.querySelectorAll('.qlabel .nm')].map(n=>parseFloat(getComputedStyle(n).fontSize))),
          bars:[...p.querySelectorAll('.ct')].some(n=>getComputedStyle(n,'::before').content!=='none'),
          aligned:['.qsym','.nm'].every(selector=>{
            const xs=[...p.querySelectorAll('.qlabel '+selector)].map(n=>n.getBoundingClientRect().left);
            return Math.max(...xs)-Math.min(...xs)<1}),
          centered:(()=>{
            const labels=[...p.querySelectorAll('.qlabel')],badges=labels.map(n=>n.querySelector('.qsym').getBoundingClientRect()),
              texts=labels.map(n=>n.querySelector('.nm').getBoundingClientRect());
            const left=labels[0].previousElementSibling.getBoundingClientRect(),right=labels[0].nextElementSibling.getBoundingClientRect();
            return Math.abs((Math.min(...badges.map(r=>r.left))+Math.max(...texts.map(r=>r.right)))/2
              -(left.left+left.width/2+right.left+right.width/2)/2)<1})()};})()`);
      await shot('modern-quality-'+design+'-'+width+'x'+height);
      if (width === 1920 && height === 1080) await checkGreatHint();
      assert.equal(fit.rows,10); assert.equal(fit.centered,true,JSON.stringify(fit));
      assert.equal(fit.aligned,true,'Badges and text align in shared columns');
      assert.equal(fit.bars,false);
      assert.ok(fit.overflow<=1&&fit.windowOverflow<=1,JSON.stringify(fit));
      // Short panels tighten rows (never below 13px, 12px text) and scroll beyond that.
      assert.ok(fit.labelFont>=12&&fit.zoom===1,'Labels stay readable: '+JSON.stringify(fit));
      if(fit.content>fit.body+1)assert.equal(fit.row,13,'Scroll only at the minimum row height: '+JSON.stringify(fit));
      else assert.ok(Math.abs(fit.topGap-fit.bottomGap)<8,'List is vertically balanced: '+JSON.stringify(fit));
      evidence.push({design,...fit});
    }
  }
  assert.equal(await run("import('./analysis.js').then(m=>JSON.stringify({acc:m.S.acc,stats:m.S.gameStats,idx:m.S.idx,counts:m.S.counts,layout:m.S.layout}))"),original);
  await resize(1920,919);
  // Real pointer hover enlarges only the badge, leaving the text and rows fixed.
  for (const category of ['brilliant','inacc','blunder','book']) {
    const before = await run(`(()=>{const n=document.querySelector('[data-category="${category}"]'),r=n.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2,badge:n.querySelector('.qsym').getBoundingClientRect().width,
        text:n.querySelector('.nm').getBoundingClientRect().toJSON(),rows:[...document.querySelectorAll('.qbreak-row')].map(n=>n.getBoundingClientRect().top)}})()`);
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:before.x,y:before.y},review.sessionId);
    await sleep(220);
    const after = await run(`(()=>{const n=document.querySelector('[data-category="${category}"]');
      return {badge:n.querySelector('.qsym').getBoundingClientRect().width,text:n.querySelector('.nm').getBoundingClientRect().toJSON(),
        rows:[...document.querySelectorAll('.qbreak-row')].map(n=>n.getBoundingClientRect().top),
        label:n.getBoundingClientRect().toJSON(),left:n.previousElementSibling.getBoundingClientRect().right,right:n.nextElementSibling.getBoundingClientRect().left}})()`);
    assert.ok(after.badge>before.badge*1.3,JSON.stringify({category,before,after}));
    assert.deepEqual(after.text,before.text,'Label text stays fixed');
    assert.deepEqual(after.rows,before.rows);
    assert.ok(after.label.left>=after.left&&after.label.right<=after.right,'Enlargement leaves counts clear');
    await shot('modern-quality-hover-'+category);
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0},review.sessionId); await sleep(220);
  }
  await run("document.documentElement.dataset.theme='light'"); await shot('modern-quality-light');
  await run("document.documentElement.dataset.theme='dark'");
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]},review.sessionId);
  await run("document.querySelector('[data-category=brilliant]').focus()");
  assert.equal(await run("getComputedStyle(document.querySelector('[data-category=brilliant] .qsym')).transitionDuration"),'0s');
  assert.notEqual(await run("getComputedStyle(document.querySelector('[data-category=brilliant] .qsym')).transform"),'none');
  assert.equal(await run("getComputedStyle(document.querySelector('[data-category=brilliant]')).transform"),'none');
  await shot('modern-quality-keyboard');
  // Category labels are read-only for pointer and keyboard users.
  await run("document.querySelector('[data-category=brilliant]').click()");
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13},review.sessionId);
  assert.equal(await run("!!document.querySelector('.category-name-input,.category-name-reset')"),false);
  assert.equal(await run("document.querySelector('[data-category=brilliant] .nm').textContent"),'Brilliant');
  await fs.writeFile(path.join(out,'modern-quality.json'),JSON.stringify(evidence,null,2));
  console.log('Modern Quality passed eight viewports, exact overview headers, centered badge/text groups, no bars, badge-only enlargement, reduced motion and read-only categories. Screenshots: '+out);
}
