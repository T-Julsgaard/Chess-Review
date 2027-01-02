import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {DEFAULT_POSITION} from '../lib/chess.js';
import {PositionEditor, checkedPosition, EMPTY} from '../lib/learning/position-editor.js';
import {LearningWorkspace} from '../lib/learning/workspace.js';
import {COACHES, chooseMove, engineOptions, searchPlan} from '../lib/learning/coaches.js';
import {workspaceMessages} from '../lib/i18n/workspace-messages.js';
import {WORKSPACE_LANGUAGES, createTranslator, loadLanguage} from '../lib/i18n/index.js';
import {createWorkspaceLocalization} from '../lib/i18n/workspace.js';
import {readFileSync} from 'node:fs';

async function setup(t,engine) {
  const dom = new JSDOM('<div id="root"><div class="app"></div></div>',{url:'https://extension.test'});
  const document = dom.window.document;
  const w = new LearningWorkspace({document,storage:{async get(){return {};},async set(){}},
    makePiece:()=>document.createElement('img'),createAnalysisEngine:()=>engine});
  t.after(async()=>{await w.close();dom.window.close();});
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({schema:1,puzzles:[{rating:1400,themes:[]}]})}));
  await w.open();
  await w.navigate('analysis');
  const get = selector=>w.root.querySelector(selector);
  const click = label=>get('[data-focus="study-'+label+'"]').click();
  const square = sq=>get('[data-square='+sq+']').click();
  return {w,get,click,square};
}

test('editor handles incomplete positions, en passant and castling before engine use',()=>{
  const d = new PositionEditor();
  assert.equal(d.fen(),DEFAULT_POSITION);
  d.put('h4','R','h1');
  assert.equal(d.rights,'Qkq');
  d.put('e3','K');
  assert.equal(d.get('e1'),undefined);
  assert.equal(d.rights,'kq');
  assert.throws(()=>checkedPosition(EMPTY),/king/);
  assert.throws(()=>checkedPosition('8/8/8/8/8/8/4k3/4K3 w - - 0 1'),/in check/);
  assert.throws(()=>checkedPosition('4k3/8/8/8/8/8/8/4K3 w K - 0 1'),/castling/);
  assert.throws(()=>checkedPosition('4k3/8/8/8/8/8/8/4K3 w - e6 0 1'),/en passant/);
  assert.throws(()=>checkedPosition('4k3/8/8/8/8/8/8/4K3 w - - 0 1abc'),/fields/);
  assert.throws(()=>checkedPosition('4k3/8/8/8/8/QQ6/PPPPPPPP/4K3 w - - 0 1'),/pieces/);
  const fen = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 27';
  assert.equal(checkedPosition(fen).fen(),fen);
});

test('place, erase, relocate and flip pieces and correct errors without losing the diagram',async t=>{
  const {w,get,click,square} = await setup(t);
  click('Clear board');
  click('Start analysis');
  assert.ok(get('.study-error'));
  assert.ok(!w.puzzleAnalysis);
  for(const [code,sq] of [['k','h8'],['K','a1'],['Q','b3']]) {
    get('[data-focus=piece-'+code+']').click();
    square(sq);
  }
  click('Eraser');
  square('b3');
  click('Eraser');
  square('a1');square('c1');
  click('Flip board');
  assert.equal(get('[data-square]').dataset.square,'h1');
  assert.equal(w.currentFen(),'7k/8/8/8/8/8/8/2K5 w - - 0 1');
  click('Black');
  click('Start analysis');
  assert.equal(w.puzzleAnalysis.chess.turn(),'b');
  assert.equal(get('.study-head h2').textContent,'Draw');
  click('Edit position');
  click('Clear board');
  click('Back to analysis');
  assert.equal(w.currentFen(),'7k/8/8/8/8/8/8/2K5 b - - 0 1');
});

test('FEN load and legal moves use the selected side, move number and history',async t=>{
  const history = [];
  const {w,get,click,square} = await setup(t,{
    async analyse(fen,depth,n,line){history.push(line);return {score:{cp:31},pv:line.moves.length?'e1e2':'e8g8'};},
    stop(){},cancelPending(){},terminate(){}
  });
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 18';
  const input = get('.study-input input');
  input.value=fen;
  input.dispatchEvent(new w.doc.defaultView.Event('input'));
  assert.equal(w.currentFen(),fen,'a complete FEN loads as soon as it is pasted');
  click('Start analysis');
  await w.analysisRequest;
  assert.equal(get('.study-score').textContent,'-0.31');
  assert.equal(get('.study-pv').textContent,'O-O');
  assert.ok(get('.study-pv').hidden,'a single best move is shown just once');
  assert.match(get('.study-reasons').textContent,/Black castles kingside/);
  square('a1');square('a2');
  assert.equal(w.currentFen(),fen);
  click('Play best move');
  await w.analysisRequest;
  assert.deepEqual(history.at(-1),{initialFen:fen,moves:['e8g8']});
  assert.equal(get('.study-moves').textContent,'18… O-O');
  assert.match(get('.study-reasons').textContent,/Last move O-O.*Black castles kingside/);
  assert.ok(get('.evalbar'));
  click('Edit position');
  assert.ok(!get('.evalbar'));
});

test('forked lines retain continuations and survive Learn navigation',async t=>{
  const {w,get,click} = await setup(t);
  click('Start analysis');
  for(const move of ['e2e4','e7e5','g1f3'])w.submitMove(move);
  w.stepPuzzleAnalysis(1);
  w.submitMove('c7c5');
  w.stepPuzzleAnalysis(1);
  assert.equal(get('.study-branches button').textContent,'e5');
  get('.study-branches button').click();
  assert.deepEqual(w.puzzleAnalysis.line,['e2e4','e7e5','g1f3']);
  get('[data-focus=next]').click();
  assert.equal(w.puzzleAnalysis.index,3);
  const fen = w.currentFen();
  await w.navigate('openings');
  assert.equal(w.puzzleAnalysis,null);
  await w.navigate('analysis');
  assert.equal(w.currentFen(),fen);
  assert.ok(get('.study-engine'));
});

test('editing leaves the original line and orientation intact until a new position is accepted',async t=>{
  const {w,get,click}=await setup(t);
  assert.deepEqual([...w.root.querySelectorAll('.study-edit-tools button')].map(b=>b.dataset.focus),
    ['study-Eraser','study-Clear board','study-Start position','study-Flip board']);
  click('Start analysis');
  w.submitMove('e2e4');
  const fen=w.currentFen();
  click('Edit position');
  assert.equal(get('.study-tabs'),null);
  assert.equal(get('.study-actions').children.length,1);
  click('Start position');
  assert.ok(get('[data-focus="study-Analyse new position"]'));
  await w.navigate('play');click('Black');
  assert.match(get('.coach-side').textContent,/You play as/);
  await w.navigate('analysis');
  click('Back to analysis');
  assert.equal(w.flipped,false);
  assert.equal(w.currentFen(),fen);
  assert.equal(get('.study-moves').textContent,'1. e4');
  click('Edit position');click('Start position');click('Analyse new position');
  assert.equal(w.currentFen(),DEFAULT_POSITION);
  assert.equal(w.puzzleAnalysis.index,0);
});

test('Play can use a position from Analysis or reset it without changing the original',async t=>{
  const {w,get,click}=await setup(t);
  const fen='r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 18';
  w.study.typeFen(fen);
  assert.equal(get('.coach-roster'),null);
  await w.navigate('play');
  assert.equal(get('.learn-nav [aria-current]').textContent,'Play');
  assert.equal(get('.study-tabs, .study-palette'),null);
  assert.equal(w.currentFen(),fen);
  assert.equal(w.flipped,true);
  click('Start position');
  assert.equal(w.currentFen(),DEFAULT_POSITION);
  assert.equal(w.flipped,false);
  await w.navigate('analysis');
  assert.equal(w.currentFen(),fen);
  assert.equal(get('.learn-nav [aria-current]').textContent,'Analysis');
  assert.ok(get('.study-palette'));
});

test('coach names switch language in place, including the rating label and live portrait',async t=>{
  const {w,get,click}=await setup(t);
  await w.navigate('play');
  const localization=createWorkspaceLocalization(w.root);
  const frame=get('.coach-frame'), first=get('.coach-roster button');
  await loadLanguage('zh-Hans');
  localization.setLanguage(createTranslator('zh-Hans'));
  assert.equal(get('.learn-nav [aria-current]').textContent,'对弈');
  assert.equal(first.title,'苏联老将');
  assert.equal(first.getAttribute('aria-label'),'苏联老将, 2700');
  assert.equal(get('.coach-stage h2').textContent,first.title);
  assert.equal(frame.title,first.title);
  get('[data-focus=coach-life_coach]').click();
  await Promise.resolve();
  assert.equal(get('.coach-stage h2').textContent,'朱莉');
  const julie=get('.coach-frame');
  localization.setLanguage(createTranslator('en'));
  assert.equal(get('.coach-frame'),julie);
  assert.equal(julie.title,'Julie');
  assert.equal(get('.coach-stage h2').textContent,'Julie');
});

test('coach selection replays a greeting only on request, respecting motion preferences',async t=>{
  const {w,get,click}=await setup(t);
  await w.navigate('play');
  const portrait=w.study.portrait, events=[];
  t.mock.method(portrait,'send',(...args)=>events.push(args));
  get('[data-focus=coach-professor]').click();
  const frame=get('.coach-frame');
  Object.defineProperty(frame,'contentDocument',{value:w.doc.implementation.createHTMLDocument()});
  frame.dispatchEvent(new w.doc.defaultView.Event('load'));
  assert.ok(events.some(([cmd,value])=>cmd==='raise'&&value));
  events.length=0;
  click('Black');
  assert.equal(events.length,0);
  get('[data-focus=coach-professor]').click();
  assert.ok(events.some(([cmd])=>cmd==='nod'));
  events.length=0;
  w.settings=()=>({uiAnim:false});
  get('[data-focus=coach-professor]').click();
  assert.equal(events.length,0);
});

test('stale image reads are discarded and the detected placement stays editable',async t=>{
  const {w,get,click} = await setup(t);
  const file = {type:'image/png',size:50};
  w.doc.defaultView.Worker = class {
    postMessage(){}
    terminate(){this.stopped=true;}
  };
  w.study.scan(file);
  const first = w.study.worker;
  click('Clear board');
  first.onmessage({data:{placement:DEFAULT_POSITION.split(' ')[0],uncertain:[]}});
  assert.ok(first.stopped);
  assert.equal(w.currentFen(),EMPTY);
  w.study.scan(file);
  w.study.worker.onmessage({data:{placement:'7k/8/8/8/8/8/8/K7',uncertain:['a1'],flipped:true}});
  assert.ok(get('[data-square=a1].setup-uncertain'));
  assert.equal(w.currentFen(),'7k/8/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(get('[data-square]').dataset.square,'h1','the board faces the way the image does');
  w.study.scan(file);
  const worker = w.study.worker;
  await w.navigate('openings');
  assert.ok(worker.stopped);
});

function boardPointer({w,get}) {
  const view = w.doc.defaultView;
  const cell = (x,y)=>get('.learn-board').children[Math.floor(y/10)*8+Math.floor(x/10)];
  w.doc.elementFromPoint = cell;
  return (type,x,y,buttons=1,pointerId=1)=>{
    get('.learn-board').getBoundingClientRect = ()=>({width:80,height:80,left:0,top:0});
    const event = new view.PointerEvent(type,{bubbles:true,clientX:x,clientY:y,button:buttons===2?2:0,
      buttons:type==='pointerup'?0:buttons,pointerId,isPrimary:true});
    (type==='pointerdown'?cell(x,y):view).dispatchEvent(event);
  };
}

test('holding the eraser clears every square the pointer crosses',async t=>{
  const {w,get,click} = await setup(t);
  const fire = boardPointer({w,get});
  click('Eraser');
  assert.ok(get('.setup-erase'));
  fire('pointerdown',5,65);
  assert.equal(get('[data-square=a2] img'),null,'the first square clears on press');
  fire('pointermove',75,65); // One event across the whole rank.
  fire('pointerup',75,65);
  assert.equal(w.currentFen().split(' ')[0],'rnbqkbnr/pppppppp/8/8/8/8/8/RNBQKBNR');
  assert.ok(get('.setup-erase'),'the eraser stays selected');
  fire('pointermove',75,75);
  assert.ok(get('[data-square=h1] img'),'moving without the button held erases nothing');
});

test('a selected piece paints over occupied squares and right-drag temporarily erases',async t=>{
  const {w,get,click} = await setup(t);
  const fire = boardPointer({w,get});
  assert.equal(get('.study-palette [title]'),null);
  assert.equal(get('[data-focus=piece-b]').getAttribute('aria-label'),'Black bishop');
  click('Flip board');
  get('[data-focus=piece-b]').click();
  fire('pointerdown',5,15);
  assert.equal(w.study.draft.pieces.get('h2'),'b');
  fire('pointermove',55,15);
  fire('pointerup',75,15);
  assert.equal(get('.study-input input').value.split('/')[6],'bbbbbbbb');
  fire('pointerdown',5,25,2); // Start on empty h3.
  fire('pointermove',5,15,2);
  fire('pointermove',75,15,2);
  assert.equal(get('[data-square=a2] img'),null);
  fire('pointerup',75,15,2);
  assert.equal(get('[data-focus=piece-b]').getAttribute('aria-pressed'),'true');
  fire('pointerdown',5,25);
  assert.ok(get('[data-square=h3] img'));
  fire('pointermove',75,25,1,2);
  fire('pointercancel',75,25);
  fire('pointermove',75,25);
  assert.equal(w.currentFen().split('/').slice(5,7).join('/'),'7b/8');
});

test('painting a king keeps a single live image and removes its castling rights',async t=>{
  const {w,get} = await setup(t);
  const fire = boardPointer({w,get});
  get('[data-focus=piece-K]').click();
  fire('pointerdown',45,45);
  assert.equal(get('[data-square=e1] img'),null);
  fire('pointermove',75,45);
  assert.equal(get('[data-square=e4] img'),null);
  assert.ok(get('[data-square=h4] img'));
  fire('pointermove',75,35,0);
  assert.equal(w.cancelBoardInput,null);
  assert.equal(w.currentFen().split(' ')[2],'kq');
  assert.ok(get('[data-focus=castle-K]').disabled && get('[data-focus=castle-Q]').disabled);
});

test('castling checkboxes map each color and side to an independent FEN right',async t=>{
  const {w,get} = await setup(t);
  const fire = boardPointer({w,get});
  const box = r=>get('[data-focus=castle-'+r+']');
  for (const [r,name] of [['K','White Kingside'],['Q','White Queenside'],['k','Black Kingside'],['q','Black Queenside']]) {
    assert.equal(box(r).getAttribute('aria-labelledby').split(' ').map(id=>get('#'+id).textContent).join(' '),name);
    assert.ok(box(r).checked);
    box(r).click();
    assert.equal(w.currentFen().split(' ')[2],'KQkq'.replace(r,''));
    box(r).click();
    assert.equal(w.currentFen(),DEFAULT_POSITION);
  }
  fire('pointerdown',5,5,2);
  fire('pointerup',5,5,2);
  assert.ok(box('q').disabled && !box('q').checked);
  assert.equal(w.currentFen().split(' ')[2],'KQk');
});

// A coach that answers from a list of replies and records how it was asked.
function coachEngine(replies) {
  const log = {options:[],searches:[]};
  return {log,async setOptions(options){log.options.push(options);},
    async analyse(fen,depth,lines,history){
      log.searches.push({fen,depth,lines,moves:history.moves});
      const pv = replies.shift();
      return {bestmove:pv,score:{cp:20},pv,lines:[{pv,score:{cp:20}}]};
    },stop(){},cancelPending(){},terminate(){log.terminated=true;}};
}
const until = async (check,what)=>{
  for (let i=0;i<200;i++) { if (check()) return; await new Promise(done=>setTimeout(done,5)); }
  assert.fail(what);
};
async function coachSetup(t,replies) {
  const engine = coachEngine(replies), a = await setup(t,engine);
  a.w.settings = ()=>({uiAnim:false,moveAnim:false});
  await a.w.navigate('play');
  return {...a,log:engine.log,moves:()=>a.w.puzzleAnalysis?.line.join(' '),status:()=>a.get('.coach-status')?.textContent};
}

test('moving a piece starts a coach game without any engine advice on screen',async t=>{
  const {w,get,click,log,moves,status} = await coachSetup(t,['e7e5','b8c6']);
  assert.deepEqual([...w.root.querySelectorAll('.coach-roster button')].map(b=>b.title),COACHES.map(c=>c.name));
  assert.equal(get('.coach-stage h2').textContent,'Old Soviet');
  assert.equal(get('[data-focus="study-Flip board"]'),null);
  get('[data-focus=coach-mentor]').click();
  assert.equal(get('.coach-stage h2').textContent,'Ralph');
  assert.equal(get('[data-focus="study-Take back"]'),null);
  const frame = get('.coach-live iframe');
  w.submitMove('e2e4');
  assert.equal(status(),'Thinking…');
  assert.equal(get('.coach-commentary'),null);
  assert.equal(get('[data-focus="study-Flip board"]'),null);
  w.submitMove('d7d5');
  await until(()=>moves()==='e2e4 e7e5','the coach replies');
  assert.equal(status(),undefined);
  assert.equal(get('.coach-stage h2, .coach-rating'),null);
  assert.equal(w.root.querySelectorAll('.coach-commentary').length,1);
  const lines=get('.coach-stage .coach-copy .coach-commentary').textContent;
  assert.match(lines,/both claimed space in the center/);
  assert.doesNotMatch(lines,/Stockfish|best move|Nf3/);
  assert.deepEqual(log.options,[{'Skill Level':20,UCI_LimitStrength:true,UCI_Elo:1700}]);
  assert.equal(get('.coach-live iframe'),frame,'redraws must not reload the live portrait');
  assert.equal(get('.evalbar'),null);
  assert.equal(get('.puzzle-analysis-arrow'),null);
  w.submitMove('g1f3');
  await until(()=>moves()==='e2e4 e7e5 g1f3 b8c6','the second reply');
  assert.match(get('.coach-commentary').textContent,/pressure on my pawn.*my knight.*defend it/);
  w.stepPuzzleAnalysis(3);
  assert.match(get('.coach-commentary').textContent,/attacking my undefended pawn/);
  assert.doesNotMatch(get('.coach-commentary').textContent,/defend it/);
  w.stepPuzzleAnalysis(4);
  assert.deepEqual(log.searches[1].moves,['e2e4','e7e5','g1f3']);
  const takeBack = get('.coach-stage [data-focus="study-Take back"]');
  assert.equal(takeBack.disabled,false);
  takeBack.click();
  assert.equal(get('.coach-commentary').textContent,lines);
  assert.equal(moves(),'e2e4 e7e5','one step returns to the user’s previous turn');
  w.stepPuzzleAnalysis(0);
  assert.equal(get('.coach-commentary'),null);
  assert.equal(status(),'Looking back');
  assert.equal(log.searches.length,2,'looking back never makes the coach move');
  w.stepPuzzleAnalysis(2);
  click('Analyse game');
  await until(()=>get('.study-engine'),'the game opens in Analysis');
  assert.ok(log.terminated,'the limited engine is not reused for analysis');
  assert.ok(get('.study-engine'));
  assert.equal(moves(),'e2e4 e7e5');
  assert.equal(w.page,'analysis');
  w.submitMove('f1c4');
  await w.navigate('play');
  assert.equal(get('.coach-commentary').textContent,lines);
  assert.equal(moves(),'e2e4 e7e5','analysing a variation leaves the game unchanged');
  assert.equal(get('.coach-stage h2'),null);
});

test('coach premoves preview and play a chain once, starting with Black on a flipped board',async t=>{
  const {w,get,click,square,log,moves,status} = await coachSetup(t,['e2e4','g1f3','d2d3']);
  const queued = [];
  w.onPuzzlePremove = ()=>queued.push('move');
  click('Black');
  click('Start game');
  square('a2');square('a4');
  assert.ok(!w.premove,'the coach’s pieces cannot be queued');
  square('b8');square('c6');square('c6');square('b4');
  assert.deepEqual(w.premove.moves,['b8c6','c6b4']);
  assert.deepEqual(queued,['move','move']);
  assert.ok(get('[data-square=b4].premove img'));
  assert.equal(moves(),'');
  await until(()=>moves()==='e2e4 b8c6 g1f3 c6b4 d2d3','one premove per coach reply');
  assert.equal(log.searches.length,3);
  assert.equal(status(),undefined);
  assert.ok(get('.coach-commentary').textContent);
  assert.equal(get('.premove'),null);
  assert.equal(w.pendingOpponent,null);
});

for(const reply of ['d7d5','e7e5'])test(`a queued pawn capture waits for the coach to occupy the square after ${reply}`,async t=>{
  const {w,get,square,moves} = await coachSetup(t,[reply,'g8f6']);
  w.submitMove('e2e4');
  square('e4');square('d5');
  assert.ok(get('[data-square=d5].premove img'));
  assert.equal(moves(),'e2e4');
  await w.analysisRequest;
  assert.equal(moves(),reply==='d7d5'?'e2e4 d7d5 e4d5':'e2e4 e7e5');
  assert.equal(get('.premove'),null);
});

test('a coach check invalidates the premove and its continuation',async t=>{
  const {w,get,square,moves,status} = await coachSetup(t,['e7e5','f8b4']);
  w.submitMove('d2d4');
  await until(()=>moves()==='d2d4 e7e5','first reply');
  w.submitMove('d4e5');
  square('g1');square('f3');square('f3');square('g5');
  assert.equal(w.premove.moves.length,2);
  await until(()=>moves()==='d2d4 e7e5 d4e5 f8b4','the coach checks');
  assert.equal(status(),undefined);
  assert.equal(moves(),'d2d4 e7e5 d4e5 f8b4');
  assert.ok(w.puzzleAnalysis.chess.isCheck());
  assert.equal(get('.premove'),null);
  assert.equal(w.premove,null);
  square('c2');square('c3');
  assert.ok(moves().endsWith('c2c3'));
});

test('coach premoves are cleared on history navigation, takeback and switching to analysis',async t=>{
  const {w,get,click,square,moves} = await coachSetup(t,['e7e5']);
  w.submitMove('e2e4');
  square('g1');square('f3');
  assert.ok(w.premove);
  w.stepPuzzleAnalysis(0);
  square('g1');square('f3');
  assert.equal(get('.premove'),null);
  assert.equal(w.pendingOpponent,null);
  w.stepPuzzleAnalysis(1);
  square('g1');square('f3');
  assert.ok(w.premove);
  click('Take back');
  assert.equal(moves(),'');
  assert.equal(w.premove,null);
  w.submitMove('d2d4');
  square('g1');square('f3');
  assert.ok(w.premove);
  click('Analyse game');
  await until(()=>get('.study-engine'),'the game opens in Analysis');
  await w.analysisRequest;
  assert.equal(moves(),'d2d4');
  assert.equal(w.pendingOpponent,null);
  assert.equal(get('.premove'),null);
});

test('playing Black lets the coach open, and a finished game offers a rematch from the same position',async t=>{
  const {w,get,click,log,moves,status} = await coachSetup(t,['f2f3','g2g4']);
  click('Black');
  assert.equal(get('[data-square]').dataset.square,'h1');
  click('Start game');
  await until(()=>moves()==='f2f3','the coach opens');
  assert.equal(get('[data-focus="study-Take back"]').disabled,true);
  w.submitMove('e7e5');
  await until(()=>moves()==='f2f3 e7e5 g2g4','the reply');
  w.submitMove('d8h4');
  assert.equal(status(),'Checkmate. You won!');
  assert.equal(log.searches.length,2,'no search after the game ends');
  click('New game');
  assert.equal(w.currentFen(),DEFAULT_POSITION);
  assert.ok(get('.coach-roster'));
  click('Back to game');
  assert.equal(status(),'Checkmate. You won!');
});

test('leaving Learn mid-think resumes the coach’s turn, and an engine failure can be retried',async t=>{
  const {w,get,click,log,moves,status} = await coachSetup(t,['e7e5']);
  let fail = true;
  const engine = w.createAnalysisEngine, broken = {async setOptions(){},analyse(){return Promise.reject(Error('stopped'));},stop(){},cancelPending(){},terminate(){}};
  w.createAnalysisEngine = build=>{assert.equal(build,'nnue');return fail?broken:engine();};
  w.submitMove('e2e4');
  await until(()=>status()==='The coach could not move.','the failure is shown');
  await w.navigate('openings');
  fail = false;
  await w.navigate('play');
  await until(()=>moves()==='e2e4 e7e5','the coach moves after returning');
  assert.equal(log.searches.length,1);
});

test('unfinished positions explain why a coach game cannot start',async t=>{
  const {w,get,click} = await coachSetup(t,[]);
  await w.navigate('analysis');click('Clear board');await w.navigate('play');
  click('Start game');
  assert.match(get('.study-error').textContent,/king/);
  assert.ok(!w.puzzleAnalysis);
});

test('coaches are ordered by rating, and weaker ones slip further from the best move',()=>{
  const ratings = COACHES.map(c=>c.rating);
  assert.deepEqual(ratings,ratings.toSorted((a,b)=>b-a));
  assert.equal(COACHES[0].id,'old_soviet');
  assert.equal(COACHES[1].id,'kid_prodigy');
  assert.equal(COACHES.at(-1).id,'drunk_uncle');
  const lines = [[100,'e2e4'],[60,'d2d4'],[-300,'g2g4']].map(([cp,pv])=>({score:{cp},pv}));
  const share = (coach,move)=>Array.from({length:1000},(_,i)=>chooseMove(coach,{bestmove:'e2e4',lines},()=>i/1000)).filter(m=>m===move).length;
  const weak = COACHES.filter(c=>c.slip);
  for (let i=1;i<weak.length;i++) assert.ok(share(weak[i],'g2g4')>share(weak[i-1],'g2g4'));
  for (const coach of COACHES) {
    assert.equal(engineOptions(coach).UCI_LimitStrength,!coach.slip);
    assert.ok(searchPlan(coach).depth<=20);
    if (!coach.slip) assert.equal(share(coach,'e2e4'),1000);
  }
  assert.equal(chooseMove(weak[0],{bestmove:'a2a3',lines:[{score:{mate:1},pv:'a2a3'}]}),'a2a3');
});

test('every coach has a rig, a portrait and translated copy',()=>{
  const registry = readFileSync(new URL('../analysis.js',import.meta.url),'utf8').match(/const COACH_RIGS = \{([\s\S]*?)\n\};/)[1];
  assert.deepEqual(Object.fromEntries(COACHES.map(c=>[c.id,c.rig])),Object.fromEntries([...registry.matchAll(/(\w+): "([^"]+)"/g)].map(m=>m.slice(1))));
  for (const coach of COACHES) assert.match(readFileSync(new URL('../data/coaches-anim/thumbnails/'+coach.id+'.svg',import.meta.url),'utf8'),/<svg/);
  for (const language of WORKSPACE_LANGUAGES) {
    const messages = workspaceMessages(language);
    for (const text of [...COACHES.flatMap(c=>[c.about,'Coach: '+c.name]),'Learn: Play','You play as','Back to analysis','Back to game','Analyse new position','Start game','New game','Analyse game','Take back',
      'Select a piece, then drag to fill squares. Right-drag to erase.','Castling rights','Kingside','Queenside','Check each side where the king and rook have never moved.',
      'Your move','Thinking…','Looking back','The coach could not move.','Checkmate. You won!','Checkmate. You lost.','Stalemate','Draw']) {
      assert.ok(messages[text],language+': '+text);
    }
  }
});
