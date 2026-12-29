import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints,contextPeers,contextualRating,ratingGameQuality,
  movesOnlyRating} from '../../../lib/public-scoring.js';
import {equivalent} from '../E283-performance-review/candidate.mjs';

export const display=v=>Number.isFinite(v)?50*Math.round(Math.max(0,Math.min(5000,v))/50):null;
export function choice(pair,outcome){
  const best=pair[0],played=pair.at(-1),first=best.bestmove===played.bestmove;
  assert.equal(pair.length,first?1:2);
  const a=best.score,b=played.score;
  const wdl=Math.max(0,engineExpectedPoints(a)-engineExpectedPoints(b));
  const cp=Math.max(0,expectedPoints(a,outcome)-expectedPoints(b,outcome));
  const loss=Math.max(cp,wdl);
  const tied=!first&&equivalent(a,b);
  const mateChange=(a.mate!=null||b.mate!=null)&&a.mate!==b.mate;
  return {first,tied,near:first||tied||loss<=.02+1e-12,loss,wdl,cp,mateChange,
    contested:engineExpectedPoints(a)>.05&&engineExpectedPoints(a)<.95};
}
export function summarize(choices){
  const n=choices.length,count=k=>choices.filter(r=>r[k]).length;
  const first=count('first'),ties=count('tied'),near=count('near'),contested=count('contested');
  const worst=choices.reduce((a,r)=>Math.max(a,r.loss),0);
  const supported=n>=10&&contested>=5;
  const high=k=>supported&&10*k>=9*n&&worst<=.10+1e-12;
  return {n,first,ties,near,contested,worst,mateChanges:count('mateChange'),
    supported,exactHigh:high(first+ties),high:high(near)};
}
export function card(rows,pairs,outcome){
  const decisions=rows.map(r=>{
    assert(r.eligible&&r.legalChoices>1);
    const x=choice(pairs[r.ply-1],outcome);
    assert.equal(x.first,r.top);assert.equal(x.wdl,r.loss);
    return x;
  });
  const result=summarize(decisions);
  return {result,decisions};
}
// SF18's supported context requires separate depth evidence. Never pass
// fixed-node WDL as its accuracy. A known fallback is computable here.
export function route(rows,engine,rating,calibration){
  assert(['sf18','sf19'].includes(engine));
  const moves=movesOnlyRating(rows,calibration.movesOnly[engine].model);
  const model=engine==='sf19'?calibration.context.sf19.model:calibration.context.model;
  const supported=contextPeers(rating,model)?.supported===true;
  if(!supported)return {method:'moves',moves,value:moves};
  if(engine==='sf18')return {method:'requiresDepth',moves,value:null};
  if(!rows.length)return {method:'empty',moves,value:null};
  const c=contextualRating(rating,ratingGameQuality(rows),rows.length,model);
  assert(c.adjusted);
  return {method:'context',moves,value:c.rating};
}
export function intervention(rows,decisions,engine,rating,calibration){
  const before=route(rows,engine,rating,calibration);
  const i=decisions.reduce((best,d,j)=>best<0||d.loss>decisions[best].loss?j:best,-1);
  if(i<0||decisions[i].loss<.10-1e-12)return {before};
  const trial=rows.map((r,j)=>i===j?{...r,top:true,loss:0,cpLoss:0,quality:100}:r);
  const after=route(trial,engine,rating,calibration);
  assert.equal(after.method,before.method);
  return {before,after,wdlFlat:decisions[i].wdl===0};
}
export function describe(x){
  const counts=[x.n,x.first,x.ties,x.near,x.contested,x.mateChanges];
  assert(counts.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=x.n));
  assert(x.first+x.ties<=x.near);
  if(!x.n)return 'No nonforced decisions.';
  const words=[x.first+' of '+x.n+' nonforced moves matched the first choice.'];
  if(x.ties)words.push(x.ties+' more had identical scores.');
  if(x.near>x.first+x.ties)words.push((x.near-x.first-x.ties)+' more stayed within the loss threshold.');
  if(x.mateChanges)words.push('The mate score changed on '+x.mateChanges+' decisions.');
  if(!x.supported)words.push('Too few competitive decisions for a comparison.');
  else if(x.high)words.push('High agreement with this analysis.');
  return words.join(' ');
}
