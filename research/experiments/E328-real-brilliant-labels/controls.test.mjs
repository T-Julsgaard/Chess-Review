// Static application declarations, chess rules and synthetic fixtures only.
// No project data files, games, research observations or engine launch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {setup} from '../E323-brilliant-evasions/panel.mjs';
import {proveLocal,follow} from './local.mjs';
import {summarize} from './summary.mjs';

function example(id,orientation='white') {
  const p=setup(id,orientation);
  const move=p.evasions.find(m=>m.lan===p.played);
  return {p,move,offer:{square:p.target,type:p.piece}};
}
test('local oracle distinguishes a discovered attack from a genuine alternative',()=>{
  for(const orientation of ['white','black']) for(const id of [12,14]) {
    const {move,offer}=example(id,orientation);
    const result=proveLocal(move,offer,false);
    assert.equal(result.result,id===12?'save':'unavoidable');
    assert.equal(result.best,id===12?3:-1);
    assert.equal(result.choices,2);
    assert.equal(proveLocal(move,offer,true).reason,'board-budget');
    assert.equal(proveLocal(move,offer,false,1).reason,'oracle-budget');
  }
});
test('follow the original rook when a different piece initiates castling',()=>{
  const move=new Chess('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1').move('O-O');
  assert.equal(follow('h1','r',move),'f1');
  assert.equal(follow('a1','r',move),'a1');
});

function classifier(book) {
  const source=readFileSync(new URL('../../../analysis.js',import.meta.url),'utf8');
  function between(start,end) {
    const i=source.indexOf(start),j=source.indexOf(end,i+1);
    assert(i>=0&&j>i);
    return source.slice(i,j);
  }
  const code=[
    between('function scoreToCp(','function whiteRel('),
    between('function annotationOutcome(','function sideAccuracies('),
    between('const SAC_VAL =','// Include the played game'),
    between('function _sacAt(','// Estimated ratings are reported'),
    between('function classifyLine(','function computeDerived(')
  ].join('\n');
  return runInNewContext(code+'\nclassifyLine',{Chess,expectedPoints,SF19_OUTCOME,
    CALIB:{clsWp:{good:2,inacc:5,blunder:20,mistake:10}},CLEAR_WIN_CP:500,
    bookLookup:fen=>fen===book?true:undefined,moveGrade:()=>null});
}
test('actual binary gate ignores preceding scores, honors book and sees prior board',()=>{
  const {p,move}=example(14);
  const prior=new Chess(p.prior).move(p.checking);
  for(const book of [null,move.after]) {
    const classify=classifier(book);
    for(const previous of [null,{cp:400},{cp:-520},{mate:2},{mate:-2}]) for(const cp of [0,-100]) {
      const s={positions:[{fen:p.prior},{...prior,fen:p.fen},{...move,fen:move.after}],
        bests:[previous?{bestmove:p.checking,score:previous,playedScore:previous,lines:[]}:null,
          {bestmove:p.played,score:{cp},playedScore:{cp},lines:[]},null],
        evals:[null,null,null],settings:{enginePath:'sf19lite',classifyLines:1},total:2};
      classify(s);
      assert.equal(s.classif[2]==='brilliant',!book&&cp===0);
      assert.equal(s.classif[2]==='book',!!book);
    }
  }
});

test('summaries separate games, histories, prior screening and actual label changes',()=>{
  const rows=Array.from({length:22},(_,i)=>{
    const blank={first:false,final:false,book:false,requested:false};
    return {index:Math.floor(i/2),ply:i+2,under2000:i<12,screen:i===0?'ordinary':i===1?'decisive':'outside',
      base:{...blank},candidate:{...blank},local:{result:i?'unknown':'unavoidable'}};
  });
  rows[0].base.first=rows[0].base.final=true;
  rows[1].base.requested=true;
  rows[1].base.verification={received:true,pending:false,sameTop:true,sameMate:false};
  rows[1].fresh={};
  const result=summarize(rows);
  assert.equal(result.primary,1);
  assert.equal(result.all.games,11);
  assert.equal(result.all.players,4);
  assert.equal(result.under2000.players,2);
  assert.equal(result.decisive.differentMate,1);
  assert.equal(result.all.removedByProof.unavoidable,1);
  assert.throws(()=>summarize(rows.slice(1)));
  assert.throws(()=>summarize([...rows.slice(0,-1),rows[0]]));
});
