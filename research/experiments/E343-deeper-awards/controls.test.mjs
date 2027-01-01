// Synthetic legal positions and numerical test doubles only. The actual
// DOM application and calibrated observations run only after admission.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {digest} from '../E282-rating-models/evidence.mjs';
import {setup} from '../E323-brilliant-evasions/panel.mjs';
import {classifier} from '../E323-brilliant-evasions/runtime.mjs';
import {classify} from '../E329-brilliant-depth/metrics.mjs';
import {compare} from '../E333-fresh-verification/metrics.mjs';
import {cacheControls} from './admission.mjs';
import {affected,arms,bind,id,pilot,rootKey,route,workClass} from './selection.mjs';
import {replay} from './review.mjs';
import {summarize,crossCheck} from './summary.mjs';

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

function mockApp(book=false) {
  const S={settings:{}};
  const code=declarations;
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

const clean=()=>({fresh:new Map(),checks:new Map(),prior:new Map()});
const line=(pv,score,multipv=1,depth=16)=>({pv,score,multipv,depth,bound:'exact'});

function fixture(scores,orientation='white') {
  const p=setup(12,orientation),move=p.evasions.find(m=>m.lan===p.played);
  const offer=classifier().boardGate(move,p.prior).offer;
  assert(offer);
  const initial=p.prior,moves=[p.checking,p.played],root=rootKey(initial,[p.checking]);
  const meta={index:0,ply:2,under:true,general:true,band:'lower',top:true,voluntary:true};
  const pairs={};
  for(const [j,k] of arms.entries()) {
    const score=scores[j],bestmove=p.played;
    const {key}=classify([{score,bestmove}],bestmove,offer);
    meta[k]=key;
    pairs[k]={key,route:route(key,score),root:{score,bestmove,playedScore:score,
      lines:j?[line(bestmove,score,1,13)]:[],calibration:{build:'sf19lite'}}};
  }
  return {meta,initial,prior:initial,before:p.fen,after:move.after,moves,played:p.played,pairs,offer,root};
}

function engine(item,top={cp:670},second=100) {
  const identity='synthetic';
  const alternative=new Chess(item.before).moves({verbose:true}).find(m=>m.lan!==item.played).lan;
  const lines=[line(item.played,top),line(alternative,{cp:second},2)];
  const calls={score:0,verify:0};
  const check=input=>{
    assert.equal(input.played,item.played);
    assert.deepEqual(input.history,{initialFen:item.initial,moves:item.moves.slice(0,-1)});
  };
  return {identity,lines,calls,
    async score([input]) {
      check(input);calls.score++;
      const root=structuredClone(item.pairs.from.root);
      root.lines=[line(item.played,root.score,1,11)];
      return {identity,value:[{root}]};
    },
    async verify(input) {
      check(input);calls.verify++;
      return {identity,value:{result:{bestmove:item.played,lines}}};
    }};
}
const cp=cp=>({cp}),mate=mate=>({mate});
const awards=row=>arms.map(k=>row.status[k].award);

test('guaranteed equal routes skip app and searches, including equal mate distances',async()=>{
  for(const scores of [[cp(0),cp(450),cp(-30)],[cp(-80),cp(-220),cp(-66)],
    [cp(600),cp(500),cp(1100)],[mate(3),mate(3),mate(3)]]) {
    const item=fixture(scores);
    assert(!affected(item));
    assert.equal((await replay(item,{},clean(),{})).status,null);
  }
  assert(affected(fixture([mate(2),mate(3),mate(2)])));
  assert(affected(fixture([cp(540),mate(2),cp(520)])));
});

test('same eligibility, different exact mates can change final award and reuse one check',async()=>{
  for(const o of ['white','black']) {
    const item=fixture([mate(3),mate(4),mate(4)],o),cache=clean(),e=engine(item,mate(4));
    assert.equal(workClass(item,cache,false),'recover');
    const before=structuredClone(item);
    const result=await replay(item,mockApp(),cache,e);
    assert.deepEqual(awards(result),[false,true,true]);
    assert.deepEqual(item,before);
    assert.equal(workClass(item,cache,false),'app');
    await assert.rejects(replay(item,mockApp(),cache,{}));
    assert.deepEqual(await replay(item,mockApp(),cache,e),result);
    assert.deepEqual(e.calls,{score:1,verify:1});
  }
});

test('near to decisive uses archived top token only, and the same board may be a book override',async()=>{
  const item=fixture([cp(-80),cp(600),cp(0)]),e=engine(item),cache=clean();
  assert.equal(workClass(item,cache,false),'verify');
  assert.equal(workClass(item,cache,true),'app');
  assert.deepEqual(awards(await replay(item,mockApp(),cache,e)),[false,true,true]);
  assert.deepEqual(e.calls,{score:0,verify:1});
  const book=await replay(item,mockApp(true),clean(),{});
  assert.deepEqual(awards(book),[false,false,false]);
  assert(book.status.middle.book);
  const loser=engine(item,cp(600),520);
  assert.deepEqual(awards(await replay(item,mockApp(),clean(),loser)),[false,false,true]);
  await assert.rejects(replay({...item,prior:item.before},mockApp(),clean(),e));
});

test('withheld verification remains pending, no evidence can leak across arms',async()=>{
  const item=fixture([cp(620),cp(0),cp(550)]),e=engine(item);
  e.lines[1].bound='upperbound';
  const result=await replay(item,mockApp(),clean(),e);
  assert.deepEqual(awards(result),[false,true,false]);
  assert(result.status.from.verification.pending&&result.status.final.verification.pending);
  assert.equal(result.status.middle.verification,null);
  const wrong=engine(item);
  wrong.score=async()=>({identity:wrong.identity,value:[{root:{...item.pairs.from.root,score:cp(621)}}]});
  await assert.rejects(replay(item,mockApp(),clean(),wrong));
});

test('E334 evidence by exact history is checked before reuse, including prior agreement',async()=>{
  const item=fixture([cp(540),cp(0),cp(600)]),e=engine(item),cache=clean();
  const result=await replay(item,mockApp(),cache,e);
  const {award,...s}=result.status.from;
  const prior={base:{...s,final:award},bookMatch:false};
  cache.prior.set(id(item.meta),prior);
  const next=await replay(item,mockApp(),cache,{identity:e.identity});
  assert(next.overlap);
  prior.base.final=!award;
  await assert.rejects(replay(item,mockApp(),cache,e));
  prior.base.final=award;
  cache.fresh.get(item.root).value.lines[0].score=cp(599);
  await assert.rejects(replay(item,mockApp(),cache,e));
  assert.deepEqual(e.calls,{score:1,verify:1});
});

test('paired summary includes unchanged people and counts masked, new and unresolved changes',async()=>{
  const rows=[];
  for(const [j,scores] of [[cp(0),cp(-80),cp(-70)],[cp(-80),cp(0),cp(-90)],
    [cp(600),cp(600),cp(600)],[cp(0),cp(610),cp(550)],[cp(-80),cp(500),cp(0)]].entries()) {
    const item=fixture(scores),e=engine(item);
    if(j===4)e.lines[1].bound='upperbound';
    item.meta.index=j*3;
    rows.push(await replay(item,mockApp(),clean(),e));
  }
  const report=summarize(rows);
  assert.equal(report.groups.all.actual.fixed,1);
  assert.equal(report.groups.under.actual.broke,1);
  assert.equal(report.groups.all.unresolved,1);
  assert.equal(report.groups.all.conservativeNet,-1);
  assert.equal(report.groups.all.guaranteedEqual,1);
  assert.equal(report.intervals.all.n,5);
  assert(!report.pass);
  const base=compare(rows.map((r,j)=>({...r,proof:[{key:'synthetic-'+j,recovered:false}]})),15,300);
  crossCheck(report.groups,base);
  base.byOriginal.near.wide.net++;
  assert.throws(()=>crossCheck(report.groups,base));
  const wrong=structuredClone(rows);
  wrong[3].status=null;
  assert.throws(()=>summarize(wrong));
  const mixed=structuredClone(rows);
  mixed[1].index=mixed[0].index;
  mixed[1].ply++;
  const overlap=summarize(mixed);
  assert.equal(overlap.groups.all.actual.mixed,1);
  assert.equal(overlap.groups.all.actual.mixedGames,1);
  assert.throws(()=>summarize([...rows,rows[0]]));
  assert.deepEqual(pilot({one:[1],none:[],many:[2,3,4,5,6,7,8]}).map(p=>p.sample.length),[1,6]);
});

test('deeper observation bindings enforce budget, restriction, order and actual move',async()=>{
  const moves=['e2e4','e7e5','d1h5','b8c6','h5e5'],played=moves.at(-1),history=moves.slice(0,-1);
  const g={moves,role:'test',sample:'general',focal:'x',weight:1,players:[{id:'x',color:'w',rating:1750}]};
  const offer={square:'e5',type:'q',mateOnly:false,forcedReply:null,stalemate:false};
  const record={offer,other:offer,key:'ordinary',index:0,ply:5,top:true,check:false};
  const packed=(u,v)=>[u,v,null,0,1000,0];
  const proof=(value,u,v,restricted=null)=>({key:digest([history,restricted,{kind:'nodes',value}]),
    packed:packed(u,v),depth:12,nodes:value,pv:digest(u),recovered:false});
  const entry=[digest(g),[null,null,null,null,[packed(played,0)]]];
  const row={index:0,ply:5,general:true,under:true,top:true,voluntary:true,detailChanged:false,
    game:entry[0],from:'ordinary',middle:'near',final:'ordinary',
    proof:[proof(200000,'h5f3',-70),proof(200000,played,-80,played)],reference:[proof(1000000,played,10)]};
  const input=()=>bind(record,row,g,entry,g,new Map());
  const item=input();
  assert.equal(item.played,played);
  assert.equal(item.pairs.middle.root.lines[0].pv,'h5f3');
  assert.equal(item.pairs.middle.root.playedScore.cp,-80);
  assert.deepEqual(awards(await replay(item,mockApp(),clean(),{})),[true,false,true]);
  row.proof[1].key=row.proof[0].key;
  assert.throws(input);
  row.proof[1]=proof(1000000,played,-80,played);
  assert.throws(input);
  row.proof[1]=proof(200000,played,-80,played);
  row.ply--;
  assert.throws(input);
});

test('a different verified top is a completed rejection, not an unresolved search',async()=>{
  const item=fixture([cp(540),cp(0),cp(650)]),e=engine(item);
  const other=e.lines[1].pv;
  e.verify=async()=>({identity:e.identity,value:{result:{bestmove:other,
    lines:[line(other,cp(670)),line(item.played,cp(200),2)]}}});
  const result=await replay(item,mockApp(),clean(),e);
  assert.deepEqual(awards(result),[false,true,false]);
  assert.deepEqual(result.status.from.verification,
    {received:true,pending:false,sameTop:false,sameMate:null});
  assert.deepEqual(result.status.final.verification,result.status.from.verification);
});

test('no prior search is required, prior recovery must match its original target',()=>{
  const moves=['e2e4','d7d5','f1b5','b8d7'],identity='synthetic';
  const g={moves,role:'test',sample:'general',focal:'x',weight:1,players:[{id:'x',color:'b',rating:1750}]};
  const kind='removed',entry=[digest(g),[null,null,null,[['b8d7',600,null,0,1000,0]]]];
  const record={offer:{square:'d7',type:'n'},key:'decisive',other:null,comparison:null,index:0,ply:4,top:true};
  const row={index:0,ply:4,kind,top:true,supplement:false,band:'midHigh',
    base:{screen:'decisive',requested:false},candidate:{screen:null,requested:false}};
  const input=()=>cacheControls([row],[{record,kind}],[g],[entry],identity);
  assert.equal(input().checks.size,0);
  row.base.requested=true;
  row.check={bestmove:'b8d7'};
  row.fresh={identity,lines:[line('b8d7',{cp:600,wdl:[0,1000,0]})]};
  assert.equal(input().checks.size,1);
  row.fresh.lines[0].pv='c7c6';
  assert.throws(input);
});
