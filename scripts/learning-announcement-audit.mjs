import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

import {INTRO_STEPS} from '../lib/learning-announcement.js';
const KEYS = "['introTour:seen','introTour:explanationsPending','learningAnnouncement:puzzles:seen','learningAnnouncement:puzzles:disabled']";

export async function auditLearning({review, call, evaluate, waitFor, sleep, out}) {
  const run = expression => evaluate(review, expression);
  const screenshot = async name => {
    const shot = await call('Page.captureScreenshot', {format:'png'}, review.sessionId);
    await fs.writeFile(path.join(out, name + '.png'), Buffer.from(shot.data, 'base64'));
  };
  const absent = "!document.querySelector('.learning-announcement, .learning-announcement-arrows, .learning-announcement-target')";
  const resize = async (width,height) => {
    await call('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:false}, review.sessionId);
    await sleep(800);
  };
  const check = async (index, offset = 0) => {
    const item = INTRO_STEPS[index];
    await waitFor(review, `document.querySelector('.learning-announcement')?.dataset.step === '${index + 1 - offset}'`, item.title);
    await sleep(600);
    const g = await run(`(() => {
      const card = document.querySelector('.learning-announcement'), r = card.getBoundingClientRect();
      const target = document.querySelector('${item.target}'), b = target.getBoundingClientRect();
      const path = document.querySelector('.learning-announcement-arrow');
      const dots = [...card.querySelectorAll('.learning-announcement-steps i')];
      return {title:card.querySelector('h2').textContent,
        dots:dots.map(dot=>dot.classList.contains('active')),
        round:dots.every(dot=>dot.offsetWidth>0 && dot.offsetWidth===dot.offsetHeight && getComputedStyle(dot).borderRadius==='50%'),
        colors:dots.map(dot=>getComputedStyle(dot).backgroundColor),
        buttons:[...card.querySelectorAll('button')].filter(button=>button.offsetWidth).map(button=>button.textContent),
        selected:target.matches('.learning-announcement-target'),
        visible:b.top>=0 && b.bottom<=innerHeight && b.width>0,
        hit:target.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
        arrow:getComputedStyle(path).display!=='none',
        inside:r.left>=10 && r.top>=40 && r.right<=innerWidth-10 && r.bottom<=innerHeight-10,
        overflow:card.scrollWidth>card.clientWidth+1 || card.scrollHeight>card.clientHeight+1,
        same:!window.firstCard || card===window.firstCard, x:r.x,y:r.y, width:innerWidth, height:innerHeight,
        section:document.querySelector('.has-profile')?'playstyle':document.querySelector('.has-learning')?'learn':'review'};
    })()`);
    const label = JSON.stringify(g);
    assert.equal(g.title, item.title, label);
    assert.deepEqual(g.dots, INTRO_STEPS.slice(offset).map((_,i)=>i===index-offset),label);
    assert.ok(g.round && new Set(g.colors).size===2,label);
    assert.equal(g.colors[index-offset],'rgb(127, 180, 95)',label);
    assert.deepEqual(g.buttons,index<2 ? [] : ['Next'],label);
    assert.ok(g.same && g.selected && g.inside && !g.overflow,label);
    assert.equal(g.section,item.section || 'review',label);
    assert.ok(g.visible && g.arrow && g.hit,label);
    return g;
  };
  const coachPlacement = `(() => {
      const card = document.querySelector('.learning-announcement').getBoundingClientRect();
      const coach = document.querySelector('.coach-mount').getBoundingClientRect();
      const panel = document.querySelector('.insight-panel').getBoundingClientRect();
      const clear = box => card.bottom <= box.top || card.top >= box.bottom || card.right <= box.left || card.left >= box.right;
      const onScreen = coach.height > 0 && coach.top >= 0 && coach.bottom <= innerHeight && panel.bottom <= innerHeight;
      return {card,coach,panel,clear:onScreen && clear(coach) && clear(panel)};
    })()`;
  const checkCoach = async name => {
    await waitFor(review,"!!document.querySelector('.coach-frame.ready') && !document.querySelector('.coach-transition')",'Coach entrance');
    const placement = await run(coachPlacement);
    assert.ok(placement.clear,JSON.stringify(placement));
    await screenshot(name);
  };
  // Sample painted positions during the handoff. Endpoint screenshots alone
  // miss a card that moves to a temporary layout and then doubles back.
  const trace = async (name, step, section) => {
    const frames = await run(`new Promise(resolve => {
      const card = window.firstCard, frames = [], start = performance.now();
      const rail = document.querySelector('.section-rail');
      const sample = () => {
        const r = card.getBoundingClientRect();
        const ms = Math.round(performance.now()-start);
        frames.push({ms, x:Math.round(r.x), y:Math.round(r.y), step:+card.dataset.step,
          target:card.style.transform, rail:rail.dataset.current,
          section:document.querySelector('.has-profile')?'playstyle':document.querySelector('.has-learning')?'learn':'review',
          opacity:+getComputedStyle(card).opacity, connected:card.isConnected,
          focused:document.activeElement===card.querySelector('button')});
        if (ms > 8000 || (+card.dataset.step === ${step} && !card.querySelector('button').hasAttribute('aria-busy')
          && !card.getAnimations({subtree:true}).some(a=>a.playState==='running'))) return resolve(frames);
        requestAnimationFrame(sample);
      };
      sample();
      const button=card.querySelector('button');
      button.focus();button.click();button.click();
    })`);
    await fs.writeFile(path.join(out,name+'.json'),JSON.stringify(frames));
    const last = frames.at(-1);
    console.log(name, frames.length, 'frames, card at', frames[1]?.ms, 'ms,', section, 'at',
      frames.find(f=>f.section===section)?.ms, 'ms');
    assert.ok(last.ms < 8000, name+' timed out');
    assert.ok(frames.every(f=>f.connected && f.opacity>.99), name+' flashed or was replaced');
    assert.ok(frames.slice(1).every(f=>f.focused), name+' moved focus away from Next');
    assert.ok(frames.slice(1).every(f=>f.step===step && f.target===last.target && f.rail===section),
      name+' delayed or retargeted the card');
    assert.equal(last.section, section);
    if (section==='playstyle') assert.ok(frames.every(f=>f.section!=='review'), name+' flashed Review');
    for (const axis of ['x','y']) {
      const distance = frame => Math.abs(last[axis]-frame[axis]);
      assert.ok(frames.slice(1).every((f,i)=>distance(f)<=distance(frames[i])+1), name+' reversed on '+axis);
    }
  };
  const next = () => run(`(() => {
    const button=document.querySelector('.learning-announcement-dismiss');
    button.focus();button.click();button.click();
  })()`);
  // Reset only this disposable audit profile to exercise another first open: a new
  // installation (the install marker), or an updating user who saw the old note.
  const fresh = async ({updating = false} = {}) => {
    const marker = updating ? "{'learningAnnouncement:puzzles:seen':true,'introTour:newInstall':false}" : "{'introTour:newInstall':true}";
    await run(`chrome.storage.local.remove(${KEYS}).then(()=>{${KEYS}.forEach(k=>localStorage.removeItem(k));return chrome.storage.local.set(${marker});})`);
    await call('Page.reload', {}, review.sessionId);
    await waitFor(review, "!!document.querySelector('.section-btn[data-section=playstyle]')", 'Reloaded review');
    if (updating) await sleep(1200);
    else { await waitFor(review, "!!document.querySelector('.learning-announcement')", 'Fresh intro'); await sleep(500); }
  };
  const reloadShowsNothing = async message => {
    await call('Page.reload', {}, review.sessionId); await sleep(1200);
    await waitFor(review, "!!document.querySelector('.section-btn[data-section=playstyle]')", 'Reloaded review');
    assert.equal(await run("!!document.querySelector('.learning-announcement')"), false, message);
  };

  await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'no-preference'}]}, review.sessionId);
  await call('Page.bringToFront',{},review.sessionId);
  const base = await run('location.origin');
  await call('Page.navigate',{url:base+'/analysis.html?workspace=blank'},review.sessionId);
  await waitFor(review,"!!document.querySelector('#archive-username')",'Blank workspace');
  await sleep(1200);
  await fresh();
  await run("window.firstCard=document.querySelector('.learning-announcement');true");
  for (const [width,height] of [[1366,900],[1280,720],[960,800],[500,800],[1920,1080]]) {
    await resize(width,height);
    await check(0);
    await screenshot('intro-search-'+width);
  }
  // Exercise the real form, list and game-opening path with an offline archive response.
  await run(`(() => {
    const request = window.fetch;
    window.fetch = (url,...args) => String(url).includes('/player/introtest/games/')
      ? Promise.resolve(Response.json({games:[{
          url:'https://www.chess.com/game/live/123456789',end_time:Math.floor(Date.now()/1000),
          white:{username:'introtest'},black:{username:'Example'},
          pgn:'[White "introtest"]\\n[Black "Example"]\\n[Result "1-0"]\\n\\n1. e4 e5 2. Nf3 Nc6 1-0'
        }]})) : request(url,...args);
    const input=document.querySelector('#archive-username');
    input.value='introtest'; input.dispatchEvent(new Event('input'));
    document.querySelector('.archive-submit').click();
  })()`);
  const game = await check(1);
  await screenshot('intro-list');
  await run(`(() => {
    const card = window.firstCard;
    window.gameGlides = [];
    card.addEventListener('transitionrun', event => {
      if(event.target===card && event.propertyName==='transform') window.gameGlides.push({
        target:card.style.transform, checked:document.querySelector('.ip-explanations-toggle')?.getAttribute('aria-checked')
      });
    });
    document.querySelector('.archive-game').click();
  })()`);
  await waitFor(review,"!!document.querySelector('.ip-explanations-toggle.learning-announcement-target')",'Live switch');
  // Measure the brief exit inside the page. A full-size screenshot can take
  // longer than the animation on a busy machine.
  await run(`(() => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector('.coach-transition .coach-frame.ready') ||
          document.querySelector('.ip-explanations-toggle')?.getAttribute('aria-checked')!=='true') return;
      window.exitPlacement = ${coachPlacement};
      watch.disconnect();
    });
    watch.observe(document.querySelector('.coach-mount'),{subtree:true,attributes:true,attributeFilter:['class']});
  })()`);
  const demo = await check(2);
  const glides = await run("window.gameGlides.slice()");
  assert.ok(glides.length===1 && (demo.x!==game.x || demo.y!==game.y),'Card should glide directly to Insights: '+JSON.stringify(glides));
  assert.equal(glides[0].checked,'false','The switch starts off as the card approaches the coach');
  await checkCoach('coach-visible');
  await waitFor(review,"!document.querySelector('.learning-announcement-dismiss').hasAttribute('aria-disabled')",'Engine demo');
  const exit = await run("window.exitPlacement");
  assert.ok(exit?.clear,'Coach exit: '+JSON.stringify(exit));
  assert.equal(await run("document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked')"),'true');
  assert.equal(await run("!!document.querySelector('.coach-frame')"),false);
  // Try the real switch both ways, then use the same card to finish the tour.
  for (const enabled of [false,true]) {
    await run("document.querySelector('.ip-toggle-thumb').click()");
    await waitFor(review, enabled ? "!document.querySelector('.coach-frame')" :
      "!!document.querySelector('.coach-frame.ready') && !document.querySelector('.coach-transition')", 'Manual coach toggle');
    assert.equal(await run("document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked')"),String(enabled));
    await check(2);
  }
  for (let index=2;index<6;index++) {
    if (index>2) await trace('transition-'+index, index+1, ['review','learn','playstyle'][index-3]);
    await check(index);
    await screenshot('intro-'+index);
    for(const [width,height] of [[1366,900],[500,800],[1920,1080]]) {
      await resize(width,height);
      await check(index);
      if (width!==1920) await screenshot('intro-'+index+'-'+width);
    }
  }
  await next();
  await waitFor(review, absent, 'Dismissal cleanup');
  assert.equal(await run("!!document.querySelector('.has-profile, .has-learning')"),false);
  await reloadShowsNothing('Finishing the tour must not show it again');
  assert.equal(await run("document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked')"),'true');
  // Direct game launches start at the engine step, with four dots.
  for (const [width,height] of [[1366,900],[1280,720],[500,800]]) {
    await resize(width,height);
    await fresh();
    await check(2,2);
    await checkCoach('coach-visible-'+width);
    if (width===1280) {
      await run("window.firstCard=document.querySelector('.learning-announcement');true");
      await waitFor(review,"!window.firstCard.querySelector('button').hasAttribute('aria-disabled')",'Engine demo');
      for (const [i,section] of ['review','learn','playstyle'].entries()) {
        await trace('laptop-'+section,i+2,section);
        await check(i+3,2);
      }
      await next();
      await waitFor(review, absent, 'Dismissal cleanup');
    }
  }
  await resize(1920,1080);
  // Closing or reloading without pressing Next must already suppress it.
  await fresh();
  await reloadShowsNothing('An unacknowledged intro must not repeat');

  await fresh();
  await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  assert.equal(await run(absent), true, 'Escape ends the tour');
  await reloadShowsNothing('Escape must not show the tour again');

  await fresh();
  await run("document.querySelector('.section-btn[data-section=playstyle]').click()");
  assert.equal(await run(absent), true, 'Opening the profile ends the tour');
  await reloadShowsNothing('Using a button must not show the tour again');

  await fresh({updating: true});
  assert.equal(await run(absent), true, 'Updating users never get the tour');
  await reloadShowsNothing('Updating users never get the tour, even after a reload');

  await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]}, review.sessionId);
  await fresh();
  await check(2,2);
  assert.equal(await run("document.querySelector('.learning-announcement').getAnimations().length"),0);
  await waitFor(review,"!document.querySelector('.learning-announcement-dismiss').hasAttribute('aria-disabled')",'Reduced-motion explanations');
  assert.equal(await run("document.querySelector('.learning-announcement-dismiss').click();document.querySelector('.learning-announcement').dataset.step"),'2');
  await check(3,2);
  await run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  assert.equal(await run(absent),true);
  await reloadShowsNothing('Reduced-motion tour must not show again');
  console.log('Intro tour passed. Screenshots: '+out);
}
