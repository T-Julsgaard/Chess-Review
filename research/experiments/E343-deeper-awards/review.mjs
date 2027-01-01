import assert from 'node:assert/strict';
import {app,loadGame} from '../../../tests/helpers/app.mjs';
import {makePgn} from '../E326-brilliant-verification/cases.mjs';
import {score,verify} from '../E326-brilliant-verification/engine.mjs';
import {arms,id,affected,eligible,rootKey} from './selection.mjs';

const observation=({bestmove,score,playedScore})=>({bestmove,score,playedScore});
const bookAt=(a,item)=>a.call('bookLookup',item.after)!==undefined;

function prepare(a,item) {
  const s=loadGame(a,makePgn(item));
  s.activeEngineBuild='sf19lite';
  Object.assign(s.settings,{enginePath:'sf19lite',engineDepth:16,engineHash:16,
    engineSkill:20,classifyLines:1,engineLines:1});
  const i=s.total,root=i-1,p=s.positions[i];
  assert.equal(i,item.moves.length);
  assert.equal(s.positions[0].fen,item.initial);
  assert.equal(s.positions[root-1].fen,item.prior);
  assert.equal(s.positions[root].fen,item.before);
  assert.equal(p.fen,item.after);
  assert.equal(p.from+p.to+(p.promotion||''),item.played);
  const history=structuredClone(a.call('searchHistory',s.positions,root));
  assert.deepEqual(history,{initialFen:item.initial,moves:item.moves.slice(0,-1)});
  assert.equal(rootKey(history.initialFen,history.moves),item.root);
  const input={history,fen:item.before,played:item.played};
  return {a,s,i,root,input,bookMatch:bookAt(a,item)};
}

async function recover(item,ctx,cache,engine) {
  const original=item.pairs.from.root;
  assert.equal(original.bestmove,item.played);
  if(!cache.fresh.has(item.root)) {
    const result=await engine.score([ctx.input],ctx.s.settings,ctx.a.context.__publicCalibration);
    assert.equal(result.identity,engine.identity);
    const root=result.value[0].root;
    assert.deepEqual(observation(root),observation(original));
    const value={identity:result.identity,lines:root.lines,recovered:!!root.exactRecovery};
    cache.fresh.set(item.root,{source:'E343',value});
  }
  const {value}=cache.fresh.get(item.root);
  assert.equal(value.identity,engine.identity);
  assert.equal(value.lines.length,1);
  const line=value.lines[0];
  assert.equal(line.pv.split(' ')[0],item.played);
  assert.deepEqual(line.score,original.score);
  assert.equal(line.bound,'exact');
  assert.equal(line.multipv,1);
  assert(Number.isInteger(line.depth)&&line.depth>0);
  return {...original,lines:value.lines};
}

async function deliver(item,ctx,cache,engine) {
  const {a,s,root}=ctx;
  if(!cache.checks.has(item.root)) {
    const result=await engine.verify(ctx.input);
    assert.equal(result.identity,engine.identity);
    cache.checks.set(item.root,{source:'E343',value:result.value.result});
  }
  const check=cache.checks.get(item.root).value;
  const received=a.call('rememberAnnotationSearch',root,a.call('panelContextKey',root),2,structuredClone(check));
  const primary=s.bests[root];
  return {received,pending:s.brilliantChecks.includes(root),sameTop:primary.bestmove===check.bestmove,
    sameMate:primary.score.mate==null?null:primary.score.mate===check.lines?.[0]?.score?.mate};
}

async function classify(item,k,ctx,cache,engine) {
  const {a,s,i,root,bookMatch}=ctx,{key,root:pair}=item.pairs[k];
  const expected=key==='decisive'&&!bookMatch;
  const primary=k==='from'&&expected?await recover(item,ctx,cache,engine):pair;
  // Only legal history is shared between arms. No previous annotation,
  // verification, cached offer or fallback score may cross that boundary.
  s.bests=s.positions.map(()=>null);
  s.evals=s.positions.map(()=>null);
  s._sacCache=[];s._forcedCache=[];s._offers=[];
  s.bests[root]=structuredClone(primary);
  a.call('classifyLine',s);
  const start=s.classif[i],first=start==='brilliant',book=start==='book';
  assert(start&&s.annotationEvidence[i]?.paired);
  assert.deepEqual(s.annotationEvidence[i].best,primary.score);
  assert.deepEqual(s.annotationEvidence[i].played,primary.playedScore);
  assert.equal(first,key==='ordinary'&&!bookMatch);
  if(eligible(key)) assert.equal(book,bookMatch);
  const requested=s.brilliantChecks.includes(root);
  assert.equal(requested,expected);
  const verification=requested?await deliver(item,ctx,cache,engine):null;
  const award=s.classif[i]==='brilliant';
  assert(s.classif[i]);
  if(verification&&!verification.received) assert(verification.pending);
  if(award&&!first) assert(verification?.received&&!verification.pending&&
    verification.sameTop&&verification.sameMate!==false);
  // Strip only the secondary result before requiring exact immutability.
  const {annotationSearch,...after}=s.bests[root];
  assert.equal(!!annotationSearch,!!verification?.received);
  assert.deepEqual(after,primary);
  assert.equal(a.call('_sacAt',i,s),true);
  assert.deepEqual(structuredClone(s._offers[i]),item.offer);
  return {first,book,requested,verification,award};
}

export async function replay(item,a,cache,engine) {
  const routes=arms.map(k=>item.pairs[k].route);
  const row={...item.meta,root:item.root,routes};
  if(!affected(item)) return {...row,status:null};
  const ctx=prepare(a,item),status={};
  for(const k of arms) status[k]=await classify(item,k,ctx,cache,engine);
  const prior=cache.prior.get(id(item.meta));
  if(prior) {
    assert.equal(ctx.bookMatch,prior.bookMatch);
    for(const k of ['first','book','requested','verification']) assert.deepEqual(status.from[k],prior.base[k]);
    assert.equal(status.from.award,prior.base.final);
  }
  return {...row,status,bookMatch:ctx.bookMatch,overlap:!!prior};
}

export function reviewer(book,cache,identity) {
  const cleanups=[];
  const a=app({after:f=>cleanups.push(f)});
  a.context.__epd=book;
  a.run('CALIB=__publicCalibration; BOOK=__epd');
  assert.equal(a.run('CALIB.clsWp.good'),2);
  assert.equal(a.run('S.settings.classifyLines'),1);
  for(const name of ['paintBoard','renderBestArrow','renderReview','renderStats','renderGraph',
    'renderMoves','saveToLibrary']) a.replace(name,()=>{});
  return {close(){for(const f of cleanups) f();},
    bookMatch:item=>bookAt(a,item),
    analyze:item=>replay(item,a,cache,{score,verify,identity})};
}
