// Native-extension regression: authored finished-game fixtures, actual content
// scripts, real Stockfish/WASM, Chrome offscreen host and Firefox background.
// Browser profiles, injected audit hooks and screenshots stay under scratch/.
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {cmd} from 'web-ext';
import {loadUnpacked} from './load-unpacked.mjs';
import {files,directories} from './package-inputs.mjs';

const root=process.cwd(), out=await fs.mkdtemp(path.join(root,'scratch/button-browser-'));
const packaged=process.argv.includes('--packaged');
const localArchive=process.argv.includes('--archive-only') && !packaged;
const record=packaged ? JSON.parse(await fs.readFile(JSON.parse(await fs.readFile(
  path.join(root,'web-ext-artifacts/latest-release.json'),'utf8')).recordPath,'utf8')) : null;
async function prepare(browser) {
  const source=path.join(out,browser);
  const input=packaged ? record.packages.find(p=>p.browser===browser).sourceDir : root;
  await fs.mkdir(source);
  for(const name of [...files,...directories]) await fs.cp(path.join(input,name),path.join(source,name),{recursive:true});
  const manifest=JSON.parse(await fs.readFile(path.join(input,'manifest.json')));
  if(packaged) assert.equal(await fs.readFile(path.join(source,'lib/direct-game.js'),'utf8'),
    await fs.readFile(path.join(root,'lib/direct-game.js'),'utf8'), 'Packaged lookup must match the checkout');
  return {source,manifest};
}
const pgn='[Event "Button regression"]\n[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';
const settings={enginePath:'nnue',engineDepth:16,engineWorkers:2,sound:false,depthBumped:true};
const seed={settingsResetFor040:true,settings,library:[],username:'Alice',
  'gamecache:chesscom:12345678':{data:{url:'https://www.chess.com/game/live/12345678',pgn,white:{username:'Alice'},black:{username:'Bob'}}},
  'gamecache:lichess:abcdefgh':{data:pgn}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),results=[];
let firefoxReport,firefoxFontReport;
const server=http.createServer(async(req,res)=>{
  let body='';for await(const chunk of req)body+=chunk;
  if(req.method==='GET' && req.url==='/abcdefgh') {
    res.setHeader('Content-Type','text/html');
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'");
    res.end('<!doctype html><cg-container></cg-container><div class="cg-wrap orientation-white"></div><div class="rcontrols"><div class="follow-up"><a class="fbt">Analysis board</a></div></div>');return;
  }
  if(body){const report=JSON.parse(body);if(report.kind==='font')firefoxFontReport=report;else firefoxReport=report;}
  res.setHeader('Access-Control-Allow-Origin','*');res.end('ok');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const endpoint='http://127.0.0.1:'+server.address().port;

// In the temporary Chrome build only, publish the game for Bob on the
// last monthly recheck, after both time-control archives miss on each click.
function delayedArchive(pgn) {
  const originalFetch=globalThis.fetch;
  const game={url:'https://www.chess.com/game/live/87654321',pgn,white:{username:'Alice',result:'win'},
    black:{username:'Bob',result:'checkmated'},time_control:'180',time_class:'blitz',end_time:Math.floor(Date.now()/1000)};
  const older={...game,url:'https://www.chess.com/game/live/87654320'};
  globalThis.fetch=async (input,opts)=>{
    const url=String(input);
    if(url.startsWith('https://www.chess.com/callback/')){
      await chrome.storage.local.set({directRequested:true});
      if(!url.endsWith('/98765432'))return new Response(null,{status:404});
      const {directHits=0}=await chrome.storage.local.get('directHits');
      await chrome.storage.local.set({directHits:directHits+1});
      return Response.json({game:{id:98765432,isFinished:true,typeName:'Standard Chess',moveList:'nv0KoE7F',
        pgnHeaders:{White:'Alice',Black:'Bob',Result:'0-1',Site:'Chess.com'}}});
    }
    if(!url.startsWith('https://api.chess.com/'))return originalFetch(input,opts);
    if(url.endsWith('/archives'))return Response.json({archives:[]});
    if(url.endsWith('/live/180/0')){
      const {lookups=0}=await chrome.storage.local.get('lookups');
      await chrome.storage.local.set({lookups:lookups+1});
    }
    if(url.includes('/player/bob/') && !url.includes('/games/live/') && opts?.cache==='no-cache'){
      const {lookups}=await chrome.storage.local.get('lookups');
      if(lookups===4)return Response.json({games:[older,game]});
    }
    return Response.json({games:[older]});
  };
}
let chrome,ws,firefox;
try {
  const {source,manifest}=await prepare('chrome');
  if(!packaged){delete manifest.background.scripts;delete manifest.browser_specific_settings;}
  if(localArchive) {
    manifest.version_name=manifest.version+' (lookup diagnostics)';
    await fs.mkdir(path.join(source,'scratch'));
    await fs.writeFile(path.join(source,'scratch/direct-review.txt'),'local-test');
  }
  await fs.writeFile(path.join(source,'manifest.json'),JSON.stringify(manifest));
  await fs.writeFile(path.join(source,'audit.html'),'<!doctype html><script type="module" src="audit.js"></script>');
  await fs.writeFile(path.join(source,'audit.js'),"import {browserAPI} from './browser-compat.js';globalThis.api=browserAPI;");
  await fs.appendFile(path.join(source,'background.js'),'\n('+delayedArchive.toString()+')('+JSON.stringify(pgn)+');\n');
  const profile=path.join(out,'chrome-profile');
  chrome=spawn(process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',[
    // Keep the audit tab and offscreen preview responsive while the fixture is in front.
    '--headless=new','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling',
    '--no-first-run','--no-default-browser-check','--remote-debugging-port=0',
    '--remote-debugging-pipe','--enable-unsafe-extension-debugging',`--user-data-dir=${profile}`,'about:blank'],
    {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
  let info;for(let i=0;i<100;i++){try{info=await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8');break;}catch{await sleep(100);}}
  assert.ok(info,'Chrome debugging port');const [port,route]=info.trim().split(/\r?\n/);
  ws=new WebSocket(`ws://127.0.0.1:${port}${route}`);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;setTimeout(()=>j(Error('CDP unavailable')),10000).unref();});
  let sequence=0;const pending=new Map(),events=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}
    else{const handler=events.get(m.sessionId);if(typeof handler==='function')handler(m);}};
  const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'));},method==='Extensions.loadUnpacked'?120000:60000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params,sessionId}));});
  const tab=async(background=false)=>{const {targetId}=await call('Target.createTarget',{url:'about:blank',background});const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});return {targetId,sessionId};};
  const evaluate=async(t,expression)=>{const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},t.sessionId).catch(e=>{throw Error(e.message+' evaluating '+expression);});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  const wait=async(t,expression,label)=>{for(let i=0;i<200;i++){if(await evaluate(t,expression))return;await sleep(100);}throw Error(label+' unavailable');};
  console.log('Loading isolated Chrome extension');
  const id=await loadUnpacked(chrome,source);
  console.log('Loaded Chrome extension:',id);
  const audit=await tab(true);await call('Page.navigate',{url:`chrome-extension://${id}/audit.html`},audit.sessionId);await wait(audit,'!!globalThis.api','Audit');
  await wait(audit,"api.storage.local.get('settingsResetFor040').then(x=>x.settingsResetFor040===true)",'Install migration');
  // The install tab finishes migrating workspace preferences before showing the
  // tour. Seed the preview settings only after that independent write completes.
  await wait(audit,"api.storage.local.get('introTour:seen').then(x=>!!x['introTour:seen'])",'Welcome tour');
  await evaluate(audit,`api.storage.local.set(${JSON.stringify(seed)})`);
  const native='<a class="cc-button-component" href="/analysis/game/live/12345678?tab=review">Game Review</a>';
  const row='<div class="game-review-buttons-component">'+native+'</div>';
  const newGame='<div class="new-game-buttons-component"><div class="new-game-buttons-buttons"><button>New 1 min</button><button>Rematch</button></div></div>';
  const fixtures=[
    ['profile','<div class="sidebar-content">'+row+'<p>Replay controls</p></div>'],
    ['archive-actions','<div class="sidebar-content">'+row+newGame+'<p>Replay controls</p></div>'],
    ['emphasis','<div class="game-review-emphasis-component"><div class="game-review-emphasis-content">'+row+'</div></div>'],
    ['completed-emphasis','<div class="sidebar-content"><div class="game-review-emphasis-component game-review-emphasis-short" style="overflow:hidden"><div class="game-review-emphasis-content"><div class="quick-analysis-component">6 Great · 9 Best · 10 Excellent</div>'+row+newGame+'</div></div></div>'],
    ['coach','<div class="sidebar-content"><div class="coach-nudge-game-review-component"><div style="max-height:20dvh;overflow:hidden">'+row+'</div></div><p>Replay controls</p></div>'],
    ['modal','<div class="game-over-modal-shell-buttons">'+native+'<div class="game-over-secondary-actions-row-component">New game · Rematch</div></div>'],
    ['modal-native-gap','<div class="game-over-modal-shell-buttons" style="display:flex;flex-direction:column;gap:8px">'+native+'<div class="game-over-secondary-actions-row-component" style="padding:0">'+newGame+'</div></div>'],
    ['modal-scaled','<div class="game-over-modal-shell-buttons" style="display:flex;flex-direction:column;gap:8px;transform:scale(.85);transform-origin:top left">'+native+'<div class="game-over-secondary-actions-row-component">New game · Rematch</div></div>'],
    ['nested-modal','<div class="game-over-modal-shell-buttons"><div class="nested-modal-actions">'+native+newGame+'</div></div>'],
    ['both','<div class="sidebar-content">'+row+'</div><div class="game-over-modal-shell-buttons">'+native+'</div>'],
    ['lichess','<div class="rcontrols"><div class="follow-up"><a class="fbt" href="/abcdefgh/analysis">Analysis board</a><button class="rematch">Rematch</button></div></div>'],
  ];
  for(const [sourceName,name,from,to] of [['profile','profile-fallback','game-review-buttons-component','game-review-buttons-next'],
    ['modal','modal-fallback','game-over-modal-shell-buttons','future-modal-shell-buttons'],
    ['emphasis','emphasis-fallback','game-review-emphasis-content','game-review-emphasis-next']]) {
    fixtures.push([name,fixtures.find(f=>f[0]===sourceName)[1].replace(from,to)]);
  }
  fixtures.push(['lichess-metadata',fixtures.find(f=>f[0]==='lichess')[1]]);
  if(!process.argv.includes('--archive-only')){
  let clickTab;
  for(const [name,markup] of fixtures) {
    console.log('Checking Chrome fixture:',name);
    const t=await tab(),isLi=name.startsWith('lichess');
    const html=`<!doctype html><meta charset="utf-8">${name==='lichess-metadata'?'<meta property="og:url" content="https://lichess.org/abcdefgh">':''}<style>
      body{background:#262421;color:#fff;font:15px Arial;padding:18px;margin:0}.fixture{width:var(--width,288px)}
      .cc-button-component,.fbt{display:block;box-sizing:border-box;width:100%;padding:14px 8px;border-radius:6px;background:#81b64c;color:white;text-decoration:none;text-align:center;border:0}
      .game-over-secondary-actions-row-component{padding:15px;text-align:center}.follow-up{display:flex;flex-direction:column;gap:8px}
      .quick-analysis-component{font-size:12px;color:#a3bd7c;text-align:center;margin-bottom:14px}
      .new-game-buttons-buttons{display:flex;gap:8px;margin-top:8px}.new-game-buttons-buttons>button{flex:1;border:0;border-radius:4px;background:#ffffff12;color:#ddd;padding:12px;font:600 13px Arial}
      wc-chess-board,cg-container{display:block}</style><div class="fixture">${isLi?'<cg-container></cg-container><div class="cg-wrap orientation-black"></div>':'<wc-chess-board></wc-chess-board><div class="player-bottom"><a href="/member/Alice">Alice</a></div>'}${markup}</div>`;
    const headers=[{name:'Content-Type',value:'text/html'}];
    if(isLi)headers.push({name:'Content-Security-Policy',value:"default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'"});
    events.set(t.sessionId,m=>{if(m.method==='Fetch.requestPaused')void call('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,responseHeaders:headers,body:Buffer.from(html).toString('base64')},t.sessionId);});
    await call('Fetch.enable',{patterns:[{urlPattern:'*',resourceType:'Document'}]},t.sessionId);
    const started=Date.now();await call('Page.navigate',{url:isLi?'https://lichess.org/'+(name==='lichess-metadata'?'future/game/':'')+'abcdefgh':'https://www.chess.com/game/live/12345678'},t.sessionId);
    await wait(t,"!!document.querySelector('.chess-review-button-summary')",name+' injection');
    // Chess.com loads the bundled Manrope; Lichess reuses the page's own Noto Sans.
    if(!isLi)await wait(t,"[...document.fonts].some(f=>f.family==='Chess Review Manrope'&&f.status==='loaded')",name+' local Manrope font');
    assert.match(await evaluate(t,"getComputedStyle(document.querySelector('.chess-review-button-summary')).fontFamily"),isLi?/Noto Sans/:/Chess Review Manrope/);
    const previewButton = "document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review')";
    try {
      await wait(t, previewButton+".dataset.preview === 'ready'", name+' engine preview');
      await wait(t, previewButton+".dataset.insight === 'on'",name+' game insight');
    } catch (error) {
      console.error(await evaluate(t,"({hidden:document.hidden,preview:"+previewButton+".dataset.preview,summary:document.querySelector('.chess-review-button-summary').textContent})"));
      throw error;
    }
    const elapsedMs=Date.now()-started;
    const text=await evaluate(t,"document.querySelector('.chess-review-button-summary').textContent");
    // The test may have inferred the viewer's account after opening another fixture.
    if (!isLi) assert.match(text,/queen sacrifice/i);
    assert.equal(await evaluate(t,"document.querySelector('.chess-review-button-summary').querySelectorAll('br').length"),0);
    assert.doesNotMatch(text,/[≈?\r\n]/);
    const tooltip = await evaluate(t,"document.querySelector('.chess-review-button-summary').title");
    assert.match(tooltip,isLi?/(?:Bob|You) played with \d/ : /(?:Alice|You) played with \d/);
    await sleep(350);
    const widths=name==='completed-emphasis'?[220,288,585]:[220,288,360];
    for(const width of widths) {
      await evaluate(t,`document.querySelector('.fixture').style.setProperty('--width','${width}px');dispatchEvent(new Event('resize'))`);await sleep(60);
      const boxes=await evaluate(t,`[...document.querySelectorAll('.chess-analyzer-free-review,.chess-analyzer-review')].map(b=>{const r=b.getBoundingClientRect(),s=b.querySelector('.chess-review-button-summary').getBoundingClientRect();return {width:r.width,height:b.offsetHeight,summaryFits:s.left>=r.left&&s.right<=r.right&&s.bottom<=r.bottom,overflow:b.scrollWidth>b.clientWidth+1};})`);
      for(const b of boxes){assert.ok(b.height>=62);assert.ok(b.width<=width+1);assert.ok(b.summaryFits);assert.equal(b.overflow,false);}
      if(['completed-emphasis','nested-modal','archive-actions'].includes(name)) {
        const order=await evaluate(t,"(()=>{const c=document.querySelector('.cc-button-component').getBoundingClientRect(),b=document.querySelector('.chess-analyzer-free-review').getBoundingClientRect(),n=document.querySelector('.new-game-buttons-component').getBoundingClientRect();return {between:c.bottom<=b.top&&b.bottom<=n.top,one:document.querySelectorAll('.chess-analyzer-free-review').length===1,gap:b.top-c.bottom};})()");
        assert.equal(order.between,true);assert.equal(order.one,true);assert.ok(order.gap>=15.9,'Keep a full 16px gap below native Game Review');
      }
      if(name.startsWith('modal')||name==='nested-modal') {
        const gaps=await evaluate(t,"(()=>{const button=document.querySelector('.chess-analyzer-free-review'),c=document.querySelector('.cc-button-component').getBoundingClientRect(),b=button.getBoundingClientRect(),row=document.querySelector('.game-over-secondary-actions-row-component,.new-game-buttons-component'),n=(row.querySelector('button,a[href]')||row).getBoundingClientRect(),scale=b.width/button.offsetWidth;return [(b.top-c.bottom)/scale,(n.top-b.bottom)/scale];})()");
        for(const gap of gaps)assert.ok(Math.abs(gap-16)<=1,'Popup separates both native action rows by 16px, including during entrance scaling');
      }
      await call('Emulation.setDeviceMetricsOverride',{width:Math.max(430,width+40),height:650,deviceScaleFactor:1,mobile:false},t.sessionId);
      const clip=await evaluate(t,"(()=>{const r=document.querySelector('.fixture').getBoundingClientRect();return {x:Math.max(0,r.x-8),y:Math.max(0,r.y-8),width:r.width+16,height:r.height+16,scale:1};})()");
      const shot=await call('Page.captureScreenshot',{format:'png',clip},t.sessionId);await fs.writeFile(path.join(out,`${name}-${width}.png`),Buffer.from(shot.data,'base64'));
    }
    await call('DOM.enable',{},t.sessionId);await call('CSS.enable',{},t.sessionId);
    const {root:documentRoot}=await call('DOM.getDocument',{},t.sessionId);
    const {nodeId}=await call('DOM.querySelector',{nodeId:documentRoot.nodeId,selector:'.chess-analyzer-free-review,.chess-analyzer-review'},t.sessionId);
    const restingBackground=await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review')).backgroundColor");
    await call('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']},t.sessionId);await sleep(180);
    assert.notEqual(await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review')).backgroundColor"),restingBackground);
    assert.equal(await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review')).backgroundImage"),'none');
    assert.equal(await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review-logo,.chess-analyzer-review-logo')).animationName"),'none');
    await call('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['focus-visible']},t.sessionId);
    assert.equal(await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review')).outlineStyle"),'solid');
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]},t.sessionId);
    assert.equal(await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review'),'::after').animationName"),'none');
    assert.equal(await evaluate(t,"getComputedStyle(document.querySelector('.chess-review-button-summary')).animationName"),'none');
    assert.equal(await evaluate(t,"getComputedStyle(document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review')).transitionDuration"),'0s');
    await call('Emulation.setEmulatedMedia',{features:[]},t.sessionId);
    await call('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]},t.sessionId);
    if (name === 'profile' || name === 'lichess') {
      // Exercise the real service worker. It cannot dynamically import a locale.
      const languages = [
        ['pt-BR', 'Analisar no Chess Review'],
        ['tr', 'Chess Review ile analiz et'],
        ['id', 'Analisis dengan Chess Review'],
        ['fr', 'Analyser avec Chess Review'],
        ['it', 'Analizza con Chess Review'],
        ['vi', 'Phân tích với Chess Review'],
        ['de', 'Mit Chess Review analysieren'],
        ['pl', 'Analizuj w Chess Review'],
        ['uk', 'Аналіз у Chess Review'],
        ['ar', '\u2067حلّل في Chess Review\u2069'],
        ['hi', 'Chess Review में विश्लेषण'],
        ['zh-Hans', '用 Chess Review 分析'],
        ['da', 'Analysér med Chess Review'],
        ['en', 'Analyze with Chess Review'],
      ];
      const label = "document.querySelector('.chess-review-button-copy > :first-child').textContent";
      const copy = "document.querySelector('.chess-review-button-summary').textContent";
      const initial = await evaluate(t, copy);
      await evaluate(t, "document.querySelector('.fixture').style.setProperty('--width','220px');dispatchEvent(new Event('resize'))");
      for (const [language, expected] of languages) {
        await evaluate(audit, `api.storage.local.set(${JSON.stringify({language})})`);
        await wait(t, `${label} === ${JSON.stringify(expected)}`, `${name} button language ${language}`);
        if (language === 'en') assert.equal(await evaluate(t, copy), initial);
        else assert.notEqual(await evaluate(t,copy),initial);
        const fits = await evaluate(t, `(()=>{
          const button=document.querySelector('.chess-analyzer-free-review,.chess-analyzer-review');
          const bounds=button.getBoundingClientRect();
          return [...button.querySelector('.chess-review-button-copy').children].every(element=>{
            const rect=element.getBoundingClientRect();
            return rect.right<=bounds.right && rect.bottom<=bounds.bottom;
          }) && button.scrollWidth<=button.clientWidth+1;
        })()`);
        assert.ok(fits, `${name} button fits at 220px in ${language}`);
      }
      await evaluate(t, `document.querySelector('.fixture').style.setProperty('--width','${widths.at(-1)}px');dispatchEvent(new Event('resize'))`);
    }
    results.push({browser:'chrome',fixture:name,elapsedMs,text,widths});
    if(name==='profile')clickTab=t;else await call('Target.closeTarget',{targetId:t.targetId});
  }
  assert.deepEqual(await evaluate(audit,"api.storage.local.get('settings').then(x=>x.settings)"),settings);
  await evaluate(audit,`api.storage.local.set({settings:${JSON.stringify({...settings,uiAnim:false})}})`);
  await wait(clickTab,"document.querySelector('.chess-analyzer-free-review').dataset.motion==='off'",'Interface motion preference');
  assert.equal(await evaluate(clickTab,"getComputedStyle(document.querySelector('.chess-review-button-summary')).animationName"),'none');
  assert.equal(await evaluate(clickTab,"getComputedStyle(document.querySelector('.chess-analyzer-free-review')).transitionDuration"),'0s');
  await evaluate(audit,`api.storage.local.set({settings:${JSON.stringify(settings)}})`);
  await wait(clickTab,"document.querySelector('.chess-analyzer-free-review').dataset.motion==='on'",'Interface motion restored');
  const before=await call('Target.getTargets');
  const opening=await evaluate(clickTab,"(()=>{const b=document.querySelector('.chess-analyzer-free-review');b.click();return {busy:b.getAttribute('aria-busy'),opening:b.classList.contains('is-opening'),animation:getComputedStyle(b).animationName};})()");
  assert.deepEqual(opening,{busy:'true',opening:true,animation:'none'});
  let opened;
  for(let i=0;i<100;i++){const now=await call('Target.getTargets');opened=now.targetInfos.find(t=>t.url.includes(id+'/analysis.html#')&&!before.targetInfos.some(old=>old.targetId===t.targetId));if(opened)break;await sleep(100);}
  assert.ok(opened,'Review click opens the original full-review flow');
  const jobs=await evaluate(audit,"api.storage.local.get(null).then(x=>Object.entries(x).filter(([k])=>k.startsWith('job:')).map(([,v])=>v))");
  assert.ok(jobs.some(job=>job.pgn===pgn && !job.estimated && !job.accuracy));
  await call('Target.closeTarget',{targetId:opened.targetId});
  // Play a second ending from the same real position. White overlooks mate
  // in two, drops the queen and resigns. Both examples use the WASM preview.
  const missed = pgn.replaceAll('1-0','0-1').replace('16. Qb8+ Nxb8 17. Rd8#','16. Qc4 Qxc4');
  const summarySelector = "document.querySelector('.chess-review-button-summary')";
  const shotOfButton = async (label, width) => {
    await evaluate(clickTab,"document.querySelector('.fixture').style.setProperty('--width','"+width+"px');dispatchEvent(new Event('resize'))");await sleep(100);
    const clip=await evaluate(clickTab,"(()=>{const r=document.querySelector('.chess-analyzer-free-review').getBoundingClientRect();return {x:r.x-12,y:r.y-12,width:r.width+24,height:r.height+24,scale:2};})()");
    const shot=await call('Page.captureScreenshot',{format:'png',clip},clickTab.sessionId);
    await fs.writeFile(path.join(out,label+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
  };
  await call('Page.bringToFront',{},clickTab.sessionId);
  await wait(clickTab,summarySelector+"?.textContent.includes('queen sacrifice')",'Queen sacrifice');
  assert.equal(await evaluate(clickTab,summarySelector+".querySelectorAll('br').length"),0);
  for(const width of [220,360])await shotOfButton('queen-sacrifice',width);
  const visit = game => evaluate(clickTab,"history.replaceState({},'', '/game/live/"+game+"');document.querySelector('.game-review-buttons-component a').href='/analysis/game/live/"+game+"?tab=review'");
  const checkInsight = async (id, game, label, expected, flipped=false) => {
    const data={url:'https://www.chess.com/game/live/'+id,pgn:game,
      white:{username:flipped?'Bob':'Alice'},black:{username:flipped?'Alice':'Bob'}};
    await evaluate(audit,"api.storage.local.set("+JSON.stringify({['gamecache:chesscom:'+id]:{data}})+")");
    await evaluate(clickTab,"document.querySelector('wc-chess-board').classList.toggle('flipped',"+flipped+")");
    await visit(id);
    await wait(clickTab,summarySelector+"?.textContent === "+JSON.stringify(expected),label).catch(async error=>{
      console.error(label,await evaluate(clickTab,summarySelector+"?.textContent"));
      throw error;
    });
    assert.equal(await evaluate(clickTab,summarySelector+".querySelectorAll('br').length"),0);
    for(const width of [220,360])await shotOfButton(label,width);
  };
  await checkInsight('45678901',missed,'mate-in-two','You had mate in 2 on move 16.');
  // Black was already losing when 17...Qxe8 allowed mate in one. White
  // captured the queen instead. Prefer the less obvious tactical fact.
  const defense = '[White "Bob"]\n[Black "Alice"]\n[Result "1-0"]\n[Termination "Bob won by resignation"]\n\n' +
    '1. c4 e5 2. Nc3 Bc5 3. e3 d6 4. d4 exd4 5. exd4 Bb6 6. Nf3 a6 7. a3 Nd7 8. Be2 Ba7 9. O-O Ne7 10. Be3 O-O 11. Re1 f6 12. Qc2 Ng6 13. Bd3 Re8 14. Bxg6 hxg6 15. Qxg6 Qe7 16. Bh6 Qf7 17. Rxe8+ Qxe8 18. Qxe8+ Kh7 19. Be3 b6 20. Qh5+ Kg8 21. Nh4 Nf8 22. Ng6 Nxg6 23. Qxg6 Bd7 24. Bh6 1-0';
  await checkInsight('56789012',defense,'hidden-mate','Your opponent had mate in 1 on move 18.',true);
  const fork = "[White \"Alice\"]\n[Black \"Bob\"]\n[Result \"0-1\"]\n[SetUp \"1\"]\n[FEN \"4k3/8/8/7q/4N3/8/8/4K3 w - - 0 41\"]\n\n41. Kd2 Qd5+ 0-1";
  await checkInsight('67890123',fork,'knight-fork','You missed a knight fork on move 41.');
  const queen = "[White \"Alice\"]\n[Black \"Bob\"]\n[Result \"0-1\"]\n\n1. e4 e5 2. Qg4 Nf6 3. d3 Nxg4 0-1";
  await checkInsight('78901234',queen,'lost-queen','You blundered your queen on move 3.');
  await visit('12345678');
  await wait(clickTab,summarySelector+"?.textContent.includes('queen sacrifice')",'Original game');
  const savedSummary={version:5,accuracy:{w:98.1,b:73.2},insights:{w:{kind:'brilliant',move:16},both:{kind:'brilliant',move:16}}};
  await evaluate(audit,"api.storage.local.set("+JSON.stringify({library:[{url:'https://www.chess.com/game/live/12345678',pgn,buttonSummary:savedSummary}]})+")");
  await wait(clickTab,summarySelector+"?.textContent.includes('brilliant')",'Saved insight replaces estimate');
  // Ignore incomplete legacy counts. Pair saved accuracy with local estimates.
  await evaluate(audit,`api.storage.local.set({library:[{url:'https://www.chess.com/game/live/12345678',pgn:${JSON.stringify(pgn)},buttonSummary:{version:1,accuracy:{w:98.1,b:73.2},counts:{w:{brilliant:2,great:1},b:{brilliant:0,great:0}}}}]})`);
  await wait(clickTab,"document.querySelector('.chess-review-button-summary').title.includes('98.1%') && document.querySelector('.chess-review-button-summary').textContent.includes('queen sacrifice')",'Saved review refresh');
  for(const width of [220,360]) {
    await evaluate(clickTab,`document.querySelector('.fixture').style.setProperty('--width','${width}px');dispatchEvent(new Event('resize'))`);await sleep(60);
    assert.ok(await evaluate(clickTab,"(()=>{const b=document.querySelector('.chess-analyzer-free-review'),s=b.querySelector('.chess-review-button-summary'),r=b.getBoundingClientRect(),sr=s.getBoundingClientRect();return sr.bottom<=r.bottom&&b.scrollWidth<=b.clientWidth+1;})()"));
    const saved=await call('Page.captureScreenshot',{format:'png'},clickTab.sessionId);await fs.writeFile(path.join(out,`saved-accuracy-${width}.png`),Buffer.from(saved.data,'base64'));
  }
  // Keep the tab, DOM and browser history alive across games. Use deliberately
  // different saved accuracies to distinguish a real refresh from the old text.
  await call('Page.bringToFront',{},clickTab.sessionId);
  const nextGames=[['23456789',42.3],['34567890',76.4]];
  const nextData=await evaluate(audit,"api.storage.local.get('library')");
  for(const [gameId,score] of nextGames) {
    const url='https://www.chess.com/game/live/'+gameId;
    nextData['gamecache:chesscom:'+gameId]={data:{...seed['gamecache:chesscom:12345678'].data,url}};
    nextData.library.push({url,pgn,buttonSummary:{version:1,accuracy:{w:score,b:70}}});
  }
  await evaluate(audit,`api.storage.local.set(${JSON.stringify(nextData)})`);
  const line="document.querySelector('.chess-review-button-summary')";
  const action="document.querySelector('.game-review-buttons-component a')";
  await wait(clickTab,line+".title.includes('98.1%')",'First game score');
  await evaluate(clickTab,"history.pushState({},'', '/game/23456789')");
  await sleep(250);
  assert.doesNotMatch(await evaluate(clickTab,line+'.title'),/98\.1%/,'Navigation alone clears the old score');
  await evaluate(clickTab,action+".href='/analysis/game/live/23456789?tab=review'");
  await wait(clickTab,line+".title.includes('42.3%')",'URL changed before review link');
  await evaluate(clickTab,action+".href='/analysis/game/live/34567890?tab=review'");
  await sleep(250);
  assert.doesNotMatch(await evaluate(clickTab,line+'.title'),/42\.3%/,'Review link alone clears the old score');
  await evaluate(clickTab,"history.replaceState({},'', '/game/live/34567890')");
  await wait(clickTab,line+".title.includes('76.4%')",'Review link changed before URL');
  await evaluate(clickTab,line+'.remove()');
  await wait(clickTab,line+"?.title.includes('76.4%')",'Repaired accuracy line');
  await evaluate(clickTab,"(()=>{const row=document.querySelector('.sidebar-content');row.replaceWith(row.cloneNode(true))})()");
  await sleep(250);
  assert.equal(await evaluate(clickTab,"document.querySelectorAll('.chess-review-button-summary').length"),1);
  await wait(clickTab,line+"?.title.includes('76.4%')",'Cloned sidebar accuracy');
  results.push({browser:'chrome',fixture:'consecutive-games',scores:[98.1,42.3,76.4]});
  await call('Target.closeTarget',{targetId:clickTab.targetId});
  await sleep(300);
  const contexts=await evaluate(audit,"api.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT']})");assert.equal(contexts.length,0,'Idle preview document closes');
  }
  console.log('Checking Chrome fixture: delayed Chess.com archive');
  const delayed=await tab();
  const markup='<wc-chess-board></wc-chess-board><div class="player-bottom"><a href="/member/Alice">Alice</a></div>'+
    '<div class="player-top"><a href="/member/Bob">Bob</a></div>'+fixtures.find(([name])=>name==='modal')[1].replace('12345678','87654321');
  events.set(delayed.sessionId,m=>{
    if(m.method==='Fetch.requestPaused')void call('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:200,
      responseHeaders:[{name:'Content-Type',value:'text/html'}],body:Buffer.from(markup.replace('87654321',new URL(m.params.request.url).pathname.split('/').at(-1))).toString('base64')},delayed.sessionId);
  });
  await call('Fetch.enable',{patterns:[{urlPattern:'*',resourceType:'Document'}]},delayed.sessionId);
  await call('Page.navigate',{url:'https://www.chess.com/game/87654321'},delayed.sessionId);
  const button="document.querySelector('.chess-analyzer-free-review')";
  const state=()=>evaluate(audit,"api.storage.local.get(['lookups','pendingError','gamecache:chesscom:87654321'])");
  await wait(delayed,'!!'+button,'Review button');
  await evaluate(delayed,button+'.click()');
  await wait(delayed,button+'.title.includes("few minutes") && !'+button+'.disabled','Recovery label');
  assert.ok(await evaluate(delayed,button+'.textContent.includes("Share → PGN")'));
  const miss=await state();
  assert.equal(miss.lookups,2);
  assert.ok(miss.pendingError);
  assert.ok(!miss['gamecache:chesscom:87654321']);
  await evaluate(delayed,button+'.click()');
  await wait(delayed,'!'+button+'.disabled && !'+button+'.title','Recovered button');
  await wait(audit,"api.storage.local.get('gamecache:chesscom:87654321').then(x=>!!x['gamecache:chesscom:87654321'])",'Recovered game cache');
  const recovered=await state();
  assert.equal(recovered.lookups,4);
  assert.equal(await evaluate(audit,"api.storage.local.get('directRequested').then(x=>!!x.directRequested)"),true);
  assert.ok(!recovered.pendingError);
  assert.equal(recovered['gamecache:chesscom:87654321'].data.url,'https://www.chess.com/game/live/87654321');
  assert.equal(recovered['gamecache:chesscom:87654321'].data.pgn,pgn);
  assert.equal((await call('Target.getTargets')).targetInfos.filter(x=>x.url.includes(id+'/analysis.html#')).length,1);
  results.push({browser:'chrome',fixture:'delayed-archive'});
  {
    const lastSource=()=>evaluate(audit,"api.storage.session.get('lastReviewLookup').then(x=>x.lastReviewLookup)");
    if(localArchive)assert.match(await lastSource(),/^Public API \(monthly\).*Direct HTTP 404$/);
    console.log('Checking Chrome fixture: direct finished game');
    await call('Page.navigate',{url:'https://www.chess.com/game/98765432'},delayed.sessionId);
    await call('Page.bringToFront',{},delayed.sessionId);
    await wait(delayed,'!!'+button+' && location.pathname.endsWith("98765432")','New review button');
    await wait(delayed,button+".dataset.preview==='ready'",'Direct game accuracy');
    const preview=await evaluate(delayed,button+".querySelector('.chess-review-button-summary').innerText");
    assert.match(preview,/mate/i);
    if(localArchive)assert.match(await lastSource(),/^Public API \(monthly\).*Direct HTTP 404$/,'Preview leaves click diagnostic intact');
    results.push({browser:'chrome',fixture:'direct-game-preview',preview});
    await evaluate(delayed,button+'.click()');
    await wait(delayed,'!'+button+'.disabled && !'+button+'.title','Direct review');
    await wait(audit,"api.storage.local.get('gamecache:chesscom:98765432').then(x=>x['gamecache:chesscom:98765432']?.data.pgn.includes('Qh4#'))",'Direct PGN cached');
    assert.equal((await call('Target.getTargets')).targetInfos.filter(x=>x.url.includes(id+'/analysis.html#')).length,2);
    assert.equal((await state()).lookups,4);
    if(localArchive)assert.match(await lastSource(),/^Cache \(direct\)/);
    await evaluate(delayed,button+'.click()');
    await wait(delayed,'!'+button+'.disabled','Cached review');
    if(localArchive)assert.match(await lastSource(),/^Cache \(direct\)/);
    assert.equal((await state()).lookups,4);
    assert.equal(await evaluate(audit,"api.storage.local.get('directHits').then(x=>x.directHits)"),1,'Preview and reviews reuse the direct download');
    if(packaged)assert.equal(await lastSource(),undefined,'Developer diagnostics stay off in packages');
    results.push({browser:'chrome',fixture:'direct-game'});
  }
  ws.close();ws=null;chrome.kill();chrome=null;

  if(!process.argv.includes('--chrome-only') && !process.argv.includes('--archive-only')){
  // Firefox supports workers directly in its background document. The test-only
  // hook exercises that real context; it is never present in source or packages.
  const {source,manifest:ff}=await prepare('firefox');
  if(!packaged){delete ff.background.service_worker;ff.permissions=ff.permissions.filter(p=>p!=='offscreen');}
  ff.host_permissions.push('http://127.0.0.1/*');
  ff.web_accessible_resources[0].matches.push('http://127.0.0.1/*');
  ff.content_scripts.push({matches:['http://127.0.0.1/*'],js:['button-preview-content.js','lichess-content.js','font-audit.js'],css:['content-button.css'],run_at:'document_idle'});
  await fs.writeFile(path.join(source,'manifest.json'),JSON.stringify(ff));
  await fs.appendFile(path.join(source,'background.js'),`\nbrowserAPI.runtime.onInstalled.addListener(()=>browserAPI.tabs.create({active:false,url:browserAPI.runtime.getURL('firefox-audit.html')}));
browserAPI.runtime.onMessage.addListener((m,s,reply)=>{if(m?.type!=='preview-native-audit')return;createPreviewRunner(browserAPI)(m.pgn).then(summary=>reply({ok:true,summary}),e=>reply({ok:false,error:e.message}));return true;});\n`);
  await fs.appendFile(path.join(source,'background.js'),`\nbrowserAPI.runtime.onMessage.addListener((m,s,reply)=>{if(m?.type!=='preview-font-audit')return;fetch(${JSON.stringify(endpoint)},{method:'POST',body:JSON.stringify({kind:'font',...m.report})}).then(()=>reply({ok:true}));return true;});\n`);
  await fs.writeFile(path.join(source,'font-audit.js'),`(async()=>{for(let i=0;i<200;i++){const loaded=[...document.fonts].some(f=>f.family==='Chess Review Manrope'&&f.status==='loaded');if(loaded){await browserAPI.runtime.sendMessage({type:'preview-font-audit',report:{ok:true,font:getComputedStyle(document.querySelector('.chess-review-button-summary')).fontFamily}});return;}await new Promise(r=>setTimeout(r,50));}await browserAPI.runtime.sendMessage({type:'preview-font-audit',report:{ok:false,error:'Manrope did not load under strict page CSP'}});})();`);
  await fs.writeFile(path.join(source,'firefox-audit.html'),'<!doctype html><script type="module" src="firefox-audit.js"></script>');
  await fs.writeFile(path.join(source,'firefox-audit.js'),`import {browserAPI as api} from './browser-compat.js';
try{for(let i=0;i<200;i++){if((await api.storage.local.get('introTour:seen'))['introTour:seen'])break;await new Promise(r=>setTimeout(r,25));}await api.storage.local.set(${JSON.stringify({settingsResetFor040:true,settings})});const start=performance.now();const result=await api.runtime.sendMessage({type:'preview-native-audit',pgn:${JSON.stringify(pgn)}});const after=await api.storage.local.get('settings');await fetch(${JSON.stringify(endpoint)},{method:'POST',body:JSON.stringify({...result,browser:'firefox',elapsedMs:performance.now()-start,settings:after.settings})});}catch(e){await fetch(${JSON.stringify(endpoint)},{method:'POST',body:JSON.stringify({ok:false,error:e.message})});}`);
  firefox=await cmd.run({sourceDir:source,artifactsDir:out,firefox:process.env.FIREFOX_PATH||'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
    firefoxProfile:await fs.mkdtemp(path.join(out,'firefox-profile-')),keepProfileChanges:true,target:['firefox-desktop'],args:['-headless'],noReload:true,noInput:true,startUrl:[endpoint+'/abcdefgh']});
  for(let i=0;i<300&&(!firefoxReport||!firefoxFontReport);i++)await sleep(100);
  assert.ok(firefoxReport?.ok,JSON.stringify(firefoxReport));assert.equal(firefoxReport.summary.estimated,true);
  assert.ok(firefoxReport.summary.accuracy.w>0);assert.ok(firefoxReport.summary.insights.w.kind === 'queenMate');assert.deepEqual(firefoxReport.settings,settings);results.push(firefoxReport);
  assert.ok(firefoxFontReport?.ok,JSON.stringify(firefoxFontReport));assert.match(firefoxFontReport.font,/Noto Sans/);results.push({browser:'firefox',...firefoxFontReport});
  }
  await fs.writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify({out,results},null,2));
} finally {ws?.close();chrome?.kill();if(firefox)await firefox.exit();server.close();}
