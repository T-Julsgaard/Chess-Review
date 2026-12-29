import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {DEFAULT_POSITION} from '../lib/chess.js';
import {PositionEditor, checkedPosition, EMPTY} from '../lib/learning/position-editor.js';
import {LearningWorkspace} from '../lib/learning/workspace.js';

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
  click('Cancel');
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
  click('Load');
  assert.equal(w.currentFen(),fen);
  click('Start analysis');
  await w.analysisRequest;
  assert.equal(get('.study-score').textContent,'-0.31');
  assert.equal(get('.study-pv').textContent,'O-O');
  square('a1');square('a2');
  assert.equal(w.currentFen(),fen);
  click('Play best move');
  await w.analysisRequest;
  assert.deepEqual(history.at(-1),{initialFen:fen,moves:['e8g8']});
  assert.equal(get('.study-moves').textContent,'18… O-O');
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
  w.study.worker.onmessage({data:{placement:'7k/8/8/8/8/8/8/K7',uncertain:['a1']}});
  assert.ok(get('[data-square=a1].setup-uncertain'));
  click('Rotate position');
  assert.ok(get('[data-square=h8].setup-uncertain'));
  assert.equal(w.currentFen(),'7K/8/8/8/8/8/8/k7 w - - 0 1');
  w.study.scan(file);
  const worker = w.study.worker;
  await w.navigate('openings');
  assert.ok(worker.stopped);
});
