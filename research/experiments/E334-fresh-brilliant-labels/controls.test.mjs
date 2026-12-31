// Author-created setups, static app code and numerical test doubles only.
// No study data, app data files, real engine or actual E332 observations.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {setup} from '../E323-brilliant-evasions/panel.mjs';
import {select,bindTarget,band} from './selection.mjs';
import {compare} from './review.mjs';
import {summarize} from './summary.mjs';

const piece=square=>({square,type:'r',mateOnly:false,forcedReply:null,stalemate:false});
function screen(index=0,extra={}) {
  const offer=piece('a3');
  return {index,ply:2,top:true,check:true,key:'ordinary',comparison:'ordinary',
    offer,other:{...offer},exhausted:false,...extra};
}
test('in-check differences include both directions and replacement details, controls are disjoint',()=>{
  const rows=[screen(0),screen(1,{key:'outside',other:null,comparison:null}),
    screen(2,{offer:null,key:null}),screen(3,{other:piece('e3')}),
    screen(4,{other:{...piece('a3'),mateOnly:true},comparison:'refund'}),
    screen(5,{check:false}),screen(6,{key:'decisive',comparison:'decisive'}),
    screen(7,{offer:null,other:null,key:null,comparison:null,exhausted:true})];
  assert.deepEqual(select(rows).map(t=>t.kind),['control','removed','added','replacement','replacement']);
  assert.throws(()=>select([...rows,rows[0]]));
  assert.throws(()=>select([{...rows[1],check:false}]));
  assert.throws(()=>select([{...rows[0],comparison:null}]));
});
test('a standard-start prefix is aligned with actual, not recommended, move and preceding check',()=>{
  const moves=['e2e4','d7d5','f1b5','b8d7'];
  const g={moves,role:'test',sample:'general',weight:1,focal:'s',players:[{id:'s',color:'b',rating:1650}]};
  const query={kind:'control',record:screen(0,{ply:4,top:false})};
  const packed=[null,null,null,[['c7c6',0,null,0,1000,0],['b8d7',0,null,0,1000,0]]];
  const target=bindTarget(query,g,packed,g);
  assert.equal(target.played,'b8d7');
  assert.equal(target.compact.bestmove,'c7c6');
  assert.equal(target.band,'midHigh');
  const chess=new Chess(target.prior);
  assert.equal(chess.move('f1b5').after,target.before);
  assert(chess.isCheck());
  assert.equal(chess.move(target.played).after,target.after);
  assert.throws(()=>bindTarget(query,g,[...packed.slice(0,3),[packed[3][0]]],g));
  assert.throws(()=>bindTarget(query,{...g,role:'fit'},packed,g));
  assert.throws(()=>bindTarget(query,{...g,players:[{...g.players[0],color:'w'}]},packed,g));
  assert.deepEqual([799,800,1000,1400,1800,2000].map(band),['below','lower','midLow','midHigh','upper','high']);
});

// Exercise the actual binary classifier and verification acceptance source
// before admission. Only app startup, grade/UI side effects and score sources
// are replaced. The guarded study separately loads the complete app harness.
const source=readFileSync(new URL('../../../analysis.js',import.meta.url),'utf8');
function between(start,end) {
  const i=source.indexOf(start),j=source.indexOf(end,i+1);
  assert(i>=0&&j>i);
  return source.slice(i,j);
}
const declarations=[
  between('function scoreToCp(','function whiteRel('),
  between('function searchHistory(','function variationSearchHistory('),
  between('function annotationOutcome(','function sideAccuracies('),
  between('const SAC_VAL =','// Include the played game'),
  between('function _sacAt(','// Estimated ratings are reported'),
  between('function classifyLine(','function computeDerived('),
  between('function rememberAnnotationSearch(','function stopPanelPrecalculation(')
].join('\n');

function mockApp(candidate,book=false) {
  const S={settings:{}};
  const code=candidate?declarations.replace('if (!chess.attackers(square, _opp(color)).length &&',
    'if (!chess.isCheck() && !chess.attackers(square, _opp(color)).length &&'):declarations;
  const noop=()=>{};
  const scope={Chess,S,expectedPoints,SF19_OUTCOME,CLEAR_WIN_CP:500,reviewDepth:()=>16,
    CALIB:{clsWp:{good:2,inacc:5,blunder:20,mistake:10}},bookLookup:()=>book?true:undefined,
    engineContextKey:(fen,h)=>JSON.stringify([fen,h]),moveGrade:()=>null,
    paintBoard:noop,renderBestArrow:noop,renderReview:noop,renderStats:noop,renderGraph:noop,
    renderMoves:noop,saveToLibrary:noop,refreshGameStatistics:noop};
  scope.buildPositions=pgn=>{
    const chess=new Chess();
    chess.loadPgn(pgn);
    const moves=chess.history({verbose:true});
    return [{fen:moves[0].before},...moves.map(m=>({...m,fen:m.after}))];
  };
  scope.panelContextKey=i=>scope.engineContextKey(S.positions[i].fen,scope.searchHistory(S.positions,i));
  scope.computeDerived=()=>scope.classifyLine(S);
  runInNewContext(code,scope);
  return {state:S,context:{},call:(name,...args)=>scope[name](...args)};
}

function fixture(id=14,orientation='white',key='ordinary') {
  const p=setup(id,orientation),move=p.evasions.find(m=>m.lan===p.played);
  const score={cp:key==='decisive'?600:0};
  const offer=piece(p.target);
  const record=screen(id,{key,offer,other:id===12?offer:null,comparison:id===12?key:null});
  return {record,kind:id===12?'control':'removed',band:'midLow',supplement:false,
    initial:p.prior,prior:p.prior,before:p.fen,after:move.after,moves:[p.checking,p.played],played:p.played,
    compact:{bestmove:p.played,score,playedScore:score,lines:[],calibration:{build:'sf19lite'}}};
}
const apps=book=>({base:mockApp(false,book),candidate:mockApp(true,book)});
test('actual gate distinguishes unavoidable current awards from voluntary controls in both colors',async()=>{
  for(const orientation of ['white','black']) {
    const changed=await compare(fixture(14,orientation),apps(),{});
    const control=await compare(fixture(12,orientation),apps(),{});
    assert(changed.base.final&&!changed.candidate.final);
    assert.equal(changed.base.local.result,'unavoidable');
    assert(control.base.final&&control.candidate.final);
    assert.equal(control.base.local.result,'save');
    const result=summarize([changed,control]);
    assert.equal(result.primary.decisions,1);
    assert(result.eligibleForReview);
    assert.equal(result.controls.preservedControls,1);
    assert.equal(result.all.twoLineSearches,0);
  }
});
test('book precedence avoids both engine operations and prior mismatch is fatal',async()=>{
  const item=fixture(14,'white','decisive');
  const blocked=await compare(item,apps(true),{});
  assert(blocked.base.book&&blocked.candidate.book&&!blocked.base.final&&!blocked.fresh&&!blocked.check);
  await assert.rejects(compare({...item,prior:item.before},apps(),{}));
});

function fakeEngine(item,second=120,bound='exact') {
  const calls={score:0,verify:0};
  const line=(pv,cp,multipv,depth=16)=>({pv,score:{cp},bound:multipv===1?'exact':bound,multipv,depth});
  const alternative=new Chess(item.before).moves({verbose:true}).find(m=>m.lan!==item.played).lan;
  return {calls,
    async score([input]) {
      calls.score++;
      assert.equal(input.history.initialFen,item.initial);
      assert.deepEqual(input.history.moves,item.moves.slice(0,-1));
      assert.equal(input.played,item.played);
      const root={...item.compact,lines:[line(item.played,600,1,12)]};
      return {identity:'synthetic',value:[{root}]};
    },
    async verify(input) {
      calls.verify++;
      assert.equal(input.fen,item.before);
      const lines=[line(item.played,600,1),line(alternative,second,2)];
      return {identity:'synthetic',value:{result:{bestmove:item.played,lines}}};
    }};
}
test('two requesting arms share exactly one primary recovery and one verification',async()=>{
  const item=fixture(12,'white','decisive');
  const engine=fakeEngine(item);
  const r=await compare(item,apps(),engine);
  assert.deepEqual(engine.calls,{score:1,verify:1});
  assert(r.base.final&&r.candidate.final&&r.base.verification.received);
  const otherWin=await compare(item,apps(),fakeEngine(item,500));
  assert(!otherWin.base.final&&!otherWin.candidate.final);
  const withheld=await compare(item,apps(),fakeEngine(item,125,'upperbound'));
  assert(withheld.base.verification.pending&&!withheld.base.final);
  const mismatch=fakeEngine(item);
  mismatch.score=async()=>({value:[{root:{...item.compact,playedScore:{cp:599}}}]});
  await assert.rejects(compare(item,apps(),mismatch));
});
test('a candidate-only request is delivered only to that arm and cannot pass safety',async()=>{
  // Deliberately swap the test arms to exercise the reverse path.
  const item=fixture(14,'white','decisive'),r=item.record;
  item.kind='added';
  item.record={...r,offer:null,key:null,other:r.offer,comparison:r.key};
  const pair=apps(),engine=fakeEngine(item);
  const result=await compare(item,{base:pair.candidate,candidate:pair.base},engine);
  assert(!result.base.requested&&result.candidate.requested);
  assert(!result.base.final&&result.candidate.final);
  assert.deepEqual(engine.calls,{score:1,verify:1});
  const report=summarize([result]);
  assert(!report.guardrails.noAdded&&!report.eligibleForReview);
});
test('unknown and genuine losses never support the mechanism, missing controls remain unresolved',async()=>{
  const removed=await compare(fixture(),apps(),{});
  assert(!summarize([removed]).guardrails.positiveCoverage);
  assert(!summarize([]).eligibleForReview);
  assert.throws(()=>summarize([removed,removed]));
  const unknown=structuredClone(removed);
  unknown.base.local.result='unknown';
  const save=structuredClone(removed);
  save.index++;
  save.base.local.result='save';
  const result=summarize([unknown,save]);
  assert.equal(result.primary.decisions,0);
  assert(!result.guardrails.noLossWithSave&&!result.guardrails.noUnknownChange);
});
