import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {workspaceMessages} from '../lib/i18n/workspace-messages.js';
import {buttonResponse} from '../lib/button-preview-service.js';

const controller=readFileSync(new URL('../button-preview-content.js',import.meta.url),'utf8');
const chess=readFileSync(new URL('../content.js',import.meta.url),'utf8');
const lichess=readFileSync(new URL('../lichess-content.js',import.meta.url),'utf8');
const native='<a href="/analysis/game/live/12345678?tab=review" class="cc-button-component">Game Review</a>';
const row='<div class="game-review-buttons-component">'+native+'</div>';
const modal='<div class="game-over-modal-shell-buttons">'+native+'<div class="game-over-secondary-actions-row-component"></div></div>';
const profile='<div class="sidebar-content">'+row+'<div class="game-buttons-container-component">Replay</div></div>';
const follow='<div class="rcontrols"><div class="follow-up"><a class="fbt" href="/12345678/analysis">Analysis board</a><button class="rematch">Rematch</button></div></div>';

function page(t,html,{site='chess',path,reply,prepare}={}) {
  const origin=site==='chess'?'https://www.chess.com':'https://lichess.org';
  const dom=new JSDOM(html,{url:origin+(path || (site==='chess'?'/game/live/12345678':'/12345678')),runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,sent=[],frames=[],timeouts=new Map(),intervals=new Map(),changes=[];let sequence=0;
  t.after(()=>w.close());w.console={log(){},info(){},warn(){}};w.fetch=async()=>{throw Error('no logo in DOM fixture');};
  w.setTimeout=(fn,delay)=>{const id=++sequence;timeouts.set(id,{fn,delay});return id;};w.clearTimeout=id=>timeouts.delete(id);
  w.setInterval=(fn,delay)=>{const id=++sequence;intervals.set(id,{fn,delay});return id;};w.clearInterval=id=>intervals.delete(id);
  w.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};
  const pending=[];
  w.chrome={runtime:{getURL:p=>p,onMessage:{addListener(){}},sendMessage:message=>{
    sent.push(message);if(message.type==='cancelButtonPreview')return Promise.resolve();
    if(reply && message.type==='buttonPreview')return Promise.resolve(reply(message));
    return new Promise((resolve,reject)=>pending.push({message,resolve,reject}));
  }},storage:{onChanged:{addListener:fn=>changes.push(fn)}}};
  prepare?.(w);
  w.eval(controller);w.eval(site==='chess'?chess:lichess);
  return {w,sent,pending,changes,timeouts,intervals,
    buttons:()=>[...w.document.querySelectorAll('.chess-analyzer-free-review,.chess-analyzer-review')],
    refresh:()=>w.ChessReviewButtonPreview.refresh(),
    resolve(result,index=0){pending.filter(p=>p.message.type==='buttonPreview')[index].resolve(result);},
    async flush(){for(let i=0;i<10;i++){await Promise.resolve();frames.splice(0).forEach(fn=>fn());}}
  };
}
const result=(key='chesscom:12345678')=>({ok:true,key,estimated:true,accuracy:{w:91.24,b:72.06},players:{w:'Alice',b:'Bob'},counts:{w:{brilliant:2,great:1},b:{brilliant:0,great:3}}});

test('highlights switch with the board and a saved review replaces estimates on both buttons',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+modal+profile);await p.flush();
  const counts={w:{best:12,miss:2,blunder:1},b:{best:4}};
  const totals={w:{miss:46,blunder:8},b:{best:360}};
  p.resolve(buttonResponse({...result(),counts,totals}));await p.flush();
  const summaries=p.buttons().map(b=>b.querySelector('.chess-review-button-summary'));
  assert.equal(summaries.length,2);
  for(const s of summaries){
    assert.equal(s.textContent,'Alice9.0×12Best2.3×2Miss0.8×1Blunder');
    assert.match(s.title,/Average score × Moves\nAlice played with 91.2% accuracy/);
    assert.equal(s.querySelectorAll('img').length,0);
    assert.equal(s.querySelectorAll('.chess-review-grade').length,3);
    assert.equal(s.querySelector('.chess-review-highlight').getAttribute('aria-label'),'Best · 12 Moves · Average score 9.0');
    const row=s.firstChild;p.refresh();assert.equal(s.firstChild,row);
  }
  p.w.document.querySelector('wc-chess-board').classList.add('flipped');p.refresh();
  for(const s of summaries)assert.equal(s.textContent,'Bob9.0×4Best–×0Mistake–×0Blunder');
  p.changes[0]({library:{newValue:[]}},'local');await p.flush();
  p.resolve(buttonResponse({...result(),me:'w',estimated:false,counts:{w:{...counts.w,brilliant:1},b:{}},totals}),1);await p.flush();
  for(const s of summaries){
    assert.equal(s.textContent,'10.0×1Brilliant9.0×12Best2.3×2Miss0.8×1Blunder');
    assert.match(s.title,/From your saved full review/);
  }
});

test('a spectator with no board orientation gets labelled totals and weighted grades',async t=>{
  const p=page(t,profile);await p.flush();
  p.resolve(buttonResponse({...result(),counts:{w:{excellent:3},b:{excellent:1}},totals:{w:{excellent:240},b:{excellent:72}}}));
  await p.flush();
  const s=p.buttons()[0].querySelector('.chess-review-button-summary');
  assert.equal(s.textContent,'White + Black–×0Best7.8×4Excellent–×0Mistake');
  assert.match(s.title,/White ~91.2% · Black ~72.1%/);
});

test('returning to the game after saving a full review replaces the estimate',async t=>{
  const p=page(t,modal);await p.flush();
  p.resolve({...result(),me:'b'});await p.flush();
  const button=p.buttons()[0];
  assert.match(button.textContent,/You played with ~72.1% accuracy/);
  let hidden=true;Object.defineProperty(p.w.document,'hidden',{get:()=>hidden});
  p.changes[0]({library:{newValue:[]}},'local');await p.flush();
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
  hidden=false;p.w.document.dispatchEvent(new p.w.Event('visibilitychange'));await p.flush();
  p.resolve({...result(),me:'b',estimated:false,accuracy:{w:73,b:90}},1);await p.flush();
  assert.match(button.textContent,/You played with 90.0% accuracy/);
});

test('denied preview waits for this game to arrive in cache instead of polling',async t=>{
  const p=page(t,modal);await p.flush();
  p.resolve({key:'chesscom:12345678',ok:false,retry:false});await p.flush();
  assert.ok(![...p.timeouts.values()].some(timer=>timer.delay===2000));
  p.changes[0]({'gamecache:chesscom:11111111':{newValue:{}}},'local');
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
  p.changes[0]({'gamecache:chesscom:12345678':{newValue:{}}},'local');await p.flush();
  p.resolve({...result(),me:'w'},1);await p.flush();
  assert.match(p.buttons()[0].textContent,/You played with ~91.2% accuracy/);
});

test('a Chess.com archive miss explains the delay and leaves the button ready to retry', async t => {
  const p = page(t, modal);
  await p.flush();
  const [button] = p.buttons();
  button.click();
  const wait = [...p.timeouts.values()].find(timer => timer.delay === 2500);
  wait.fn();
  assert.match(button.textContent, /Waiting for Chess.com/);
  assert.equal(button.disabled, true);
  const error = 'Game missing from Chess.com’s public archives. If it just ended, retry in a few minutes or paste the PGN now.';
  p.pending.find(entry => entry.message.type === 'freeGameReview').resolve({ok:false, code:'ARCHIVE_MISS', error});
  await p.flush();
  assert.equal(button.disabled, false);
  assert.match(button.textContent, /Not in archive — retry/);
  assert.match(button.textContent, /Share → PGN → Paste in Chess Review/);
  assert.equal(button.title, error);
  p.refresh();
  assert.match(button.textContent, /Share → PGN/);
  button.click();
  assert.equal(button.title, '');
  assert.equal(p.sent.filter(msg => msg.type === 'freeGameReview').length, 2);
});

test('a slow Lichess review names Lichess and offers paste on failure', async t => {
  const p = page(t, '<cg-container></cg-container>' + follow, {site:'lichess'});
  await p.flush();
  const [button] = p.buttons();
  button.click();
  const wait = [...p.timeouts.values()].find(timer => timer.delay === 2500);
  wait.fn();
  assert.match(button.textContent,/Waiting for Lichess/);
  p.pending.find(entry => entry.message.type === 'freeGameReview').resolve({ok:false,error:'Offline'});
  await p.flush();
  assert.match(button.textContent,/Paste a URL or PGN/);
  assert.doesNotMatch(button.textContent,/Chess\.com|Share/);
  assert.equal(button.disabled,false);
  assert.ok(![...p.timeouts.values()].includes(wait));
});

test('a failed archive request offers paste without claiming absence and clears on game change', async t => {
  const p = page(t, modal);
  await p.flush();
  const [button] = p.buttons();
  button.click();
  p.pending.find(entry => entry.message.type === 'freeGameReview').resolve({ok:false, code:'ARCHIVE_UNAVAILABLE', error:'Offline'});
  await p.flush();
  assert.match(button.textContent, /Share → PGN/);
  assert.doesNotMatch(button.textContent, /Not in archive/);
  p.w.history.pushState({}, '', '/game/live/87654321');
  p.refresh();
  assert.equal(button.title, '');
  assert.doesNotMatch(button.textContent, /Share → PGN/);
});

test('an archive hint clears when a later preview finds the game', async t => {
  const p = page(t, modal);
  await p.flush();
  const [button] = p.buttons();
  button.click();
  p.pending.find(entry => entry.message.type === 'freeGameReview').resolve({ok:false, code:'ARCHIVE_MISS', error:'Missing'});
  await p.flush();
  p.resolve(result());
  await p.flush();
  assert.equal(button.title, '');
  assert.match(button.textContent, /Analyze with Chess Review/);
  assert.doesNotMatch(button.textContent, /Share → PGN/);
});

test('site buttons follow the chosen language without replacing the game or accuracy markup', async t => {
  const p = page(t, modal, {reply: () => ({...result(), me: 'w'})});
  await p.flush();
  const [button] = p.buttons();
  const label = button.querySelector('.chess-analyzer-free-review-label');
  const summary = button.querySelector('.chess-review-button-summary');
  p.changes[0]({language:{newValue:'es'}}, 'local');
  const request = p.pending.find(entry => entry.message.type === 'reviewButtonLanguage');
  request.resolve(workspaceMessages('es'));
  await p.flush();
  assert.equal(p.buttons()[0], button);
  assert.equal(label.textContent, 'Analizar con Chess Review');
  assert.equal(summary.textContent, 'Tú · Precisión del ~91.2%');
  assert.equal(summary.querySelector('strong').textContent, '~91.2%');
  p.changes[0]({language:{newValue:'en'}}, 'local');
  assert.equal(label.textContent, 'Analyze with Chess Review');
  assert.equal(summary.textContent, 'You played with ~91.2% accuracy');
  assert.equal(p.sent.filter(msg => msg.type === 'buttonPreview').length, 1);
});

test('all Chess.com placements share one local Manrope load and register font bytes rather than a page font URL',async t=>{
  const requests=[],faces=[];const bytes=new ArrayBuffer(8);
  const p=page(t,modal+profile,{prepare(w){
    Object.defineProperty(w.document,'fonts',{value:{add(face){faces.push(face);}}});
    w.fetch=async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>bytes};};
    w.FontFace=class {constructor(family,source,options){Object.assign(this,{family,source,options});}async load(){return this;}};
  }});await p.flush();
  assert.deepEqual(requests,['fonts/manrope.ttf']);assert.equal(faces.length,1);
  assert.equal(faces[0].source,bytes);assert.equal(faces[0].family,'Chess Review Manrope');assert.equal(faces[0].options.weight,'200 800');
  p.refresh();await p.flush();assert.equal(requests.length,1);assert.equal(p.buttons().length,2);
});
test('Lichess uses the page font and loads no bundled font',async t=>{
  const requests=[];
  const p=page(t,follow,{site:'lichess',prepare(w){
    Object.defineProperty(w.document,'fonts',{value:{add(){throw Error('No font should be added');}}});
    w.fetch=async url=>{requests.push(url);throw Error('no logo in DOM fixture');};
    w.FontFace=class {async load(){return this;}};
  }});await p.flush();
  assert.equal(p.buttons().length,1);assert.ok(!requests.some(url=>/fonts\//.test(url)));
});
test('a game played by the learned account says "You" and shows that side even against board orientation',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile);await p.flush();
  p.resolve({...result(),me:'b'});await p.flush();
  assert.equal(p.buttons()[0].querySelector('.chess-review-button-summary').textContent,'You played with ~72.1% accuracy');
});
test('without a learned account the bottom player is still named',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile);await p.flush();
  p.resolve({...result(),me:null});await p.flush();
  assert.equal(p.buttons()[0].querySelector('.chess-review-button-summary').textContent,'Alice played with ~91.2% accuracy');
});
test('an unavailable font never prevents button injection or accuracy from arriving',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile,{prepare(w){
    Object.defineProperty(w.document,'fonts',{value:{add(){throw Error('No font should be added');}}});
    w.FontFace=class {};w.fetch=async()=>({ok:false});
  }});await p.flush();p.resolve(result());await p.flush();
  assert.equal(p.buttons().length,1);assert.match(p.buttons()[0].textContent,/91.2% accuracy/);
});

const fixtures=[
  ['previous / other player game',profile],
  ['own game emphasis','<div class="game-review-emphasis-component"><div class="game-review-emphasis-content">'+row+'</div></div>'],
  ['own game coach','<div class="sidebar-content"><div class="coach-nudge-game-review-component"><div style="max-height:20dvh;overflow:hidden">'+row+'</div></div></div>'],
  ['modal',modal],
  ['modal fallback',modal.replace('game-over-modal-shell-buttons','future-modal-shell-buttons')],
  ['sidebar fallback',profile.replace('game-review-buttons-component','game-review-buttons-next')],
  ['emphasis fallback','<div class="game-review-emphasis-next">'+row+'</div>'],
];
for(const [name,html] of fixtures) test(`${name}: existing review placement gains a named accuracy summary`,async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+html);await p.flush();
  assert.equal(p.buttons().length,1);assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
  p.resolve(result());await p.flush();
  assert.equal(p.buttons()[0].querySelector('.chess-review-button-summary').textContent,'Alice played with ~91.2% accuracy');
  assert.equal(p.buttons()[0].querySelector('.chess-review-button-accuracy').textContent,'~91.2%');
  assert.doesNotMatch(p.buttons()[0].textContent,/Brilliant|Great/);
  assert.equal(p.buttons()[0].querySelector('.chess-review-button-arrow'),null);
  assert.match(p.buttons()[0].querySelector('.chess-review-button-summary').title,/depth 8/);
  const original=p.w.document.querySelector('.cc-button-component');assert.equal(original.textContent,'Game Review');
});

test('modal and multiple sidebars share one job and preserve busy states during native updates',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+modal+profile+profile);await p.flush();
  assert.equal(p.buttons().length,3);assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
  const button=p.buttons()[0];button.click();await p.flush();
  p.resolve(result());p.w.document.querySelector('.game-over-modal-shell-buttons a').textContent='Updated review';await p.flush();
  assert.equal(button.disabled,true);assert.equal(button.querySelector('.chess-review-button-summary').hidden,true);
  assert.equal(button.getAttribute('aria-busy'),'true');assert.equal(button.classList.contains('is-opening'),true);
  assert.equal(button.querySelector('.chess-analyzer-free-review-label').textContent,'Opening review…');
  p.pending.find(x=>x.message.type==='freeGameReview').resolve({ok:true});await p.flush();
  assert.equal(button.disabled,false);assert.equal(button.querySelector('.chess-review-button-summary').hidden,false);
  assert.equal(button.getAttribute('aria-busy'),'false');assert.equal(button.classList.contains('is-opening'),false);
  assert.equal(p.buttons()[0],button);assert.equal(p.buttons().length,3);
});

for(const path of ['/game/daily/12345678?flip=true','/analysis/game/live/12345678/review?flip=1']) test(`black perspective survives ${path}`,async t=>{
  const p=page(t,profile,{path});await p.flush();p.resolve(result());await p.flush();
  assert.equal(p.buttons()[0].querySelector('.chess-review-button-summary').textContent,'Bob played with ~72.1% accuracy');
});
test('board flip updates the named score without starting another engine',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile);await p.flush();p.resolve(result());await p.flush();
  p.w.document.querySelector('wc-chess-board').classList.add('flipped');p.refresh();await p.flush();
  assert.match(p.buttons()[0].textContent,/Bob played with ~72.1%/);assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
});
test('unknown perspective shows both colours instead of claiming account ownership',async t=>{
  const p=page(t,profile);await p.flush();p.resolve(result());await p.flush();
  assert.match(p.buttons()[0].textContent,/White ~91.2% · Black ~72.1%/);
  assert.doesNotMatch(p.buttons()[0].textContent,/Your/);
});
test('a reused modal must not keep an old score when the native review link changes first',async t=>{
  const p=page(t,modal);await p.flush();p.resolve({...result(),me:'w'});await p.flush();
  const button=p.buttons()[0];
  assert.match(button.textContent,/91.2%/);
  p.w.document.querySelector('a').href='/analysis/game/live/87654321?tab=review';await p.flush();
  assert.doesNotMatch(button.textContent,/91.2%/);
  assert.match(button.textContent,/Waiting for Chess.com/);
  button.click();await p.flush();
  assert.ok(!p.sent.some(m=>m.type==='freeGameReview'));
  p.w.history.replaceState({},'','/game/87654321');
  p.w.dispatchEvent(new p.w.Event('popstate'));await p.flush();
  p.resolve({...result('chesscom:87654321'),me:'w',accuracy:{w:41.3,b:53}},1);await p.flush();
  assert.match(button.textContent,/41.3%/);
});
test('a detached and reinserted modal recovers its second line for a new game',async t=>{
  const p=page(t,modal);await p.flush();p.resolve({...result(),me:'w'});await p.flush();
  const root=p.w.document.querySelector('.game-over-modal-shell-buttons');
  root.remove();await p.flush();
  p.w.history.pushState({},'','/game/87654321');
  root.querySelector('a').href='/analysis/game/live/87654321?tab=review';
  p.w.document.body.append(root);await p.flush();
  assert.equal(p.buttons().length,1);assert.doesNotMatch(p.buttons()[0].textContent,/91.2%/);
  assert.equal(p.sent.at(-1).key,'chesscom:87654321');
  p.resolve({...result('chesscom:87654321'),me:'w',accuracy:{w:41.3,b:53}},1);await p.flush();
  assert.match(p.buttons()[0].textContent,/41.3%/);
});
test('a copied control or a removed summary is repaired and stays clickable',async t=>{
  const p=page(t,modal+profile);await p.flush();p.resolve({...result(),me:'w'});await p.flush();
  const root=p.w.document.querySelector('.game-over-modal-shell-buttons');
  root.replaceWith(root.cloneNode(true));await p.flush();
  for(const button of p.buttons())button.querySelector('.chess-review-button-summary').remove();
  await p.flush();
  assert.equal(p.buttons().length,2);
  for(const button of p.buttons()){
    assert.match(button.textContent,/91.2%/);
    button.click();assert.equal(button.disabled,true);
  }
  assert.equal(p.sent.filter(m=>m.type==='freeGameReview').length,2);
});
test('a cloned sidebar cannot leave a second untracked score behind',async t=>{
  const p=page(t,profile);await p.flush();p.resolve({...result(),me:'w'});await p.flush();
  const root=p.w.document.querySelector('.sidebar-content');
  const copy=root.cloneNode(true);
  copy.querySelector('a').href='/analysis/game/live/87654321?tab=review';
  p.w.history.pushState({},'','/game/87654321');
  root.replaceWith(copy);await p.flush();
  assert.equal(p.buttons().length,1);assert.doesNotMatch(copy.textContent,/91.2%/);
  p.resolve({...result('chesscom:87654321'),me:'w',accuracy:{w:41.3,b:53}},1);await p.flush();
  assert.match(copy.textContent,/41.3%/);
});
test('URL navigation immediately clears completed scores and busy state despite an old click',async t=>{
  const p=page(t,modal,{prepare:w=>Object.defineProperty(w,'navigation',{value:new w.EventTarget()})});
  await p.flush();p.resolve({...result(),me:'w'});await p.flush();
  const button=p.buttons()[0];button.click();
  p.w.history.pushState({},'','/game/87654321');
  p.w.navigation.dispatchEvent(new p.w.Event('currententrychange'));await p.flush();
  assert.doesNotMatch(button.textContent,/91.2%|Opening review/);
  assert.equal(button.querySelector('.chess-review-button-summary').hidden,false);
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1,'wait for the new native action');
  p.w.document.querySelector('a').href='/analysis/game/live/87654321?tab=review';await p.flush();
  p.resolve({...result('chesscom:87654321'),me:'w',accuracy:{w:41.3,b:53}},1);await p.flush();
  assert.match(button.textContent,/41.3%/);
  button.click();p.pending.find(x=>x.message.type==='freeGameReview').resolve({ok:false,code:'ARCHIVE_MISS'});await p.flush();
  assert.equal(button.disabled,true);assert.match(button.textContent,/Opening review/);
});
test('SPA navigation discards late scores and cancels the old job',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile);await p.flush();
  p.w.history.pushState({},'','/game/live/99999999');
  p.w.document.querySelector('a').href='/analysis/game/live/99999999?tab=review';
  p.resolve(result());await p.flush();
  assert.equal(p.sent.some(m=>m.type==='cancelButtonPreview' && m.key==='chesscom:12345678'),true);
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').at(-1).key,'chesscom:99999999');
  assert.doesNotMatch(p.buttons()[0].textContent,/91.2/);
  p.resolve(result('chesscom:99999999'),1);await p.flush();assert.match(p.buttons()[0].textContent,/91.2/);
});
test('pagehide cancels computation and removes its polling interval',async t=>{
  const p=page(t,profile);await p.flush();p.w.dispatchEvent(new p.w.Event('pagehide'));
  assert.equal(p.sent.at(-1).type,'cancelButtonPreview');assert.equal(p.intervals.size,0);
  p.resolve(result());await p.flush();assert.doesNotMatch(p.buttons()[0].textContent,/91.2/);
});
test('failed preview leaves review clickable and retries a delayed archive with a bounded backoff',async t=>{
  const p=page(t,profile);await p.flush();p.resolve({ok:false,key:'chesscom:12345678'});await p.flush();
  assert.equal(p.buttons()[0].disabled,false);assert.match(p.buttons()[0].textContent,/Open your full game review/);
  assert.doesNotMatch(p.buttons()[0].textContent,/unavailable/);
  for(const delay of [2000,5000,10000]) {
    const timer=[...p.timeouts.values()].find(x=>x.delay===delay);assert.ok(timer);timer.fn();await p.flush();
    p.pending.filter(x=>x.message.type==='buttonPreview').at(-1).resolve({ok:false,key:'chesscom:12345678'});await p.flush();
  }
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,4);
  p.buttons()[0].click();assert.equal(p.sent.at(-1).type,'freeGameReview');
});
test('a first game published after the early retries gets its estimate without a click',async t=>{
  const p=page(t,modal);await p.flush();
  for(const [index,delay] of [2000,5000,10000,20000,40000].entries()){
    p.resolve({ok:false,key:'chesscom:12345678',publicationPending:true},index);await p.flush();
    const timer=[...p.timeouts.values()].find(x=>x.delay===delay);
    assert.ok(timer,'missing retry after '+delay+' ms');
    assert.equal(p.buttons()[0].disabled,false);
    assert.match(p.buttons()[0].textContent,/Waiting for Chess.com/);
    timer.fn();await p.flush();
  }
  p.resolve({...result(),me:'w'},5);await p.flush();
  assert.match(p.buttons()[0].textContent,/You played with ~91.2% accuracy/);
});
test('saved accuracy replaces estimates and legacy move counts are never displayed on any placement',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+modal+profile);await p.flush();p.resolve(result());await p.flush();
  p.changes[0]({library:{newValue:[]}},'local');await p.flush();
  p.resolve({...result(),estimated:false,counts:{w:{brilliant:1,great:3},b:{brilliant:0,great:0}}},1);await p.flush();
  for(const button of p.buttons()) {
    assert.match(button.textContent,/Alice played with 91.2% accuracy/);assert.doesNotMatch(button.textContent,/~|Estimating|Brilliant|Great/);
  }
});
test('a retry paused in a hidden tab resumes when that tab becomes visible',async t=>{
  const p=page(t,profile);await p.flush();p.resolve({ok:false,key:'chesscom:12345678'});await p.flush();
  let hidden=true;Object.defineProperty(p.w.document,'hidden',{get:()=>hidden});
  p.w.document.dispatchEvent(new p.w.Event('visibilitychange'));
  [...p.timeouts.values()].find(x=>x.delay===2000).fn();await p.flush();
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
  hidden=false;p.w.document.dispatchEvent(new p.w.Event('visibilitychange'));await p.flush();
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,2);
  p.resolve(result(),1);await p.flush();assert.match(p.buttons()[0].textContent,/91.2/);
});
test('Vue replacement preserves the finished preview without duplicate requests',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile);await p.flush();p.resolve(result());await p.flush();
  p.w.document.querySelector('.sidebar-content').outerHTML=profile;await p.flush();
  assert.equal(p.buttons().length,1);assert.match(p.buttons()[0].textContent,/91.2/);
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
});

for(const site of ['chess','lichess']) {
  const html=site==='chess'?'<wc-chess-board></wc-chess-board>'+profile:'<cg-container></cg-container><div class="cg-wrap orientation-white"></div>'+follow;
  test(`${site}: interface motion follows its own setting without restarting the preview`,async t=>{
    const p=page(t,html,{site});await p.flush();const button=p.buttons()[0];
    assert.equal(button.dataset.motion,'on');
    p.changes[0]({settings:{newValue:{moveAnim:false,uiAnim:true}}},'local');assert.equal(button.dataset.motion,'on');
    p.changes[0]({settings:{newValue:{uiAnim:false}}},'local');assert.equal(button.dataset.motion,'off');
    p.changes[0]({settings:{newValue:{uiAnim:true}}},'sync');assert.equal(button.dataset.motion,'off');
    p.changes[0]({settings:{newValue:{uiAnim:true}}},'local');assert.equal(button.dataset.motion,'on');
    assert.equal(p.sent.filter(m=>m.type==='buttonPreview').length,1);
  });
  test(`${site}: unchanged accuracy keeps its markup and does not replay the reveal or live announcement`,async t=>{
    const p=page(t,html,{site});await p.flush();p.resolve(result(site==='chess'?'chesscom:12345678':'lichess:12345678'));await p.flush();
    const summary=p.buttons()[0].querySelector('.chess-review-button-summary'),value=summary.querySelector('strong');let mutations=0;
    const observer=new p.w.MutationObserver(records=>{mutations+=records.length;});observer.observe(summary,{childList:true,subtree:true});
    for(let i=0;i<5;i++)p.refresh();await p.flush();observer.disconnect();
    assert.equal(summary.querySelector('strong'),value);assert.equal(mutations,0);
  });
  test(`${site}: failed review opens immediately restore the resting animation state`,async t=>{
    const p=page(t,html,{site});await p.flush();const button=p.buttons()[0];button.click();
    assert.equal(button.classList.contains('is-opening'),true);assert.equal(button.getAttribute('aria-busy'),'true');
    p.pending.find(x=>x.message.type==='freeGameReview').resolve({ok:false,error:'Offline'});await p.flush();
    assert.equal(button.disabled,false);assert.equal(button.classList.contains('is-opening'),false);assert.equal(button.getAttribute('aria-busy'),'false');
    assert.match(button.textContent,/Couldn't open review/);
  });
}

for(const [name,html] of [['round',follow],['legacy',follow.replace('rcontrols','old-controls')],
  ['selector fallback',follow.replace('follow-up','future-follow-up')],['no analysis link',follow.replace(/<a.*?<\/a>/,'')]]) {
  test(`Lichess ${name}: summary and original review click work beneath the native action`,async t=>{
    const p=page(t,'<cg-container></cg-container><div class="cg-wrap orientation-black"></div>'+html,{site:'lichess',path:'/game/12345678abcd/black'});await p.flush();
    assert.equal(p.buttons().length,1);p.resolve(result('lichess:12345678'));await p.flush();
    const button=p.buttons()[0];assert.match(button.textContent,/Bob played with ~72.1% accuracy/);
    assert.ok(button.querySelector('.chess-analyzer-review-mark img'));button.click();await p.flush();
    assert.equal(button.disabled,true);assert.equal(button.querySelector('.chess-review-button-summary').hidden,true);
    assert.equal(p.sent.at(-1).type,'freeGameReview');assert.equal(p.sent.at(-1).gameKey,'https://lichess.org/game/12345678abcd/black');
    p.pending.find(x=>x.message.type==='freeGameReview').resolve({ok:true});await p.flush();assert.equal(button.disabled,false);
  });
}
for(const site of ['chess','lichess']) test(`${site}: an ongoing board without post-game controls never requests an analysis`,async t=>{
  const p=page(t,site==='chess'?'<wc-chess-board></wc-chess-board>':'<cg-container></cg-container>',{site});await p.flush();
  assert.equal(p.buttons().length,0);assert.equal(p.sent.length,0);
});

test('refreshes are driven by site re-checks and navigation; the poll is only a slow safety net',async t=>{
  const p=page(t,'<wc-chess-board></wc-chess-board>'+profile.replace('/game/live/12345678',''));await p.flush();
  assert.deepEqual([...p.intervals.values()].map(x=>x.delay),[10000],'one slow fallback poll, no per-second timer');
  p.resolve(result());await p.flush();assert.match(p.buttons()[0].textContent,/91.2/);
  // A site adapter re-check after an SPA navigation refreshes the preview without any poll tick.
  p.w.history.pushState({},'','/game/live/99999999');
  p.w.document.querySelector('.game-review-buttons-component').append(p.w.document.createElement('span'));await p.flush();
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').at(-1).key,'chesscom:99999999');
  assert.doesNotMatch(p.buttons()[0].textContent,/91.2/);
  // The fallback poll itself still works when it fires.
  p.w.history.pushState({},'','/game/live/55555555');
  [...p.intervals.values()][0].fn();await p.flush();
  assert.equal(p.sent.filter(m=>m.type==='buttonPreview').at(-1).key,'chesscom:55555555');
});
