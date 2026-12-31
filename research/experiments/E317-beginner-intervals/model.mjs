import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {enrich} from '../E284-high-ratings/style.mjs';
import {board} from '../E290-beginner-peers/board.mjs';
import {band} from '../E294-decisive-mistakes/panel.mjs';

export const bands=['below','lower','midLow','midHigh','upper'];
export const samples=['general',...bands];
export const subset=(rows,k)=>rows.filter(r=>k==='general'?r.general:band(r.y)===k);
export const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const clip=x=>Math.max(0,Math.min(1,x));

export function inputs(Chess,moves,timeControl,prior){
  const pair=board(Chess,moves,timeControl,null);
  return Object.fromEntries(['w','b'].map(c=>{
    const row=enrich(prior.index,pair[c]);
    assert(!row.complete);
    const plain=estimate(prior.plain,row);
    return [c,{...row.rich,plain}];
  }));
}

export function train(rows){
  assert(rows.every(x=>x.role==='fit'));
  const fit=f=>fitMoves(rows.map(({rich,y})=>({rich,split:'train',ratingTarget:f(y,rich.plain)})),
    {kind:'boost',rounds:240,depth:4,clock:false});
  return {residual:fit((y,x)=>y-x),low:fit(y=>y<1000?100:0)};
}

export function predict(models,rich){
  const row={rich};
  return {plain:rich.plain,delta:estimate(models.residual,row),signal:estimate(models.low,row)};
}
export function combine(scores,n){
  assert([1,3].includes(n)&&scores.length>=n);
  const average=k=>mean(scores.slice(0,n).map(x=>x[k]));
  const plain=average('plain'),delta=average('delta'),signal=average('signal');
  assert([plain,delta,signal].every(Number.isFinite));
  const weight=clip((signal-20)/45)*clip((1450-plain)/300);
  const correction=weight*Math.min(0,Math.max(-300,delta));
  return {plain,signal,delta,direct:plain+delta,local:plain+correction,correction};
}

export function quantile(values,p){
  assert(values.length&&values.every(Number.isFinite)&&p>0&&p<=1);
  return values.slice().sort((a,b)=>a-b)[Math.ceil(p*values.length)-1];
}
export function offset(scores){
  const rank=Math.ceil(.9*(scores.length+1));
  assert(rank<=scores.length&&scores.every(Number.isFinite));
  return scores.slice().sort((a,b)=>a-b)[rank-1];
}

// Distance and all ranking inputs are observable from the games.
// A reference history contributes only its score vector and signed error.
export function reference({local,signal,correction,y}){
  return {local,signal,correction,error:y-local};
}
export function shape(pool,{local,signal,correction}){
  assert(pool.length>=120);
  const distance=x=>((x.local-local)/200)**2+((x.signal-signal)/30)**2+((x.correction-correction)/150)**2;
  const near=pool.map(x=>[distance(x),x.error]).sort((a,b)=>a[0]-b[0]).slice(0,120).map(x=>x[1]);
  return [local+quantile(near,.05),local+quantile(near,.95)];
}
export function calibrate(reserved,calibration){
  assert(reserved.every(x=>x.role==='shape')&&calibration.every(x=>x.role==='calibration'));
  const pool=reserved.map(reference);
  const scored=calibration.map(r=>{
    const [lo,hi]=shape(pool,r);
    return {...r,score:Math.max(lo-r.y,r.y-hi)};
  });
  const symmetric=offset(subset(scored,'general').map(r=>Math.abs(r.local-r.y)));
  const offsets=Object.fromEntries(samples.map(k=>[k,offset(subset(scored,k).map(r=>r.score))]));
  return {pool,symmetric,offsets,worst:Math.max(...Object.values(offsets))};
}
export function range(lo,hi){
  assert(Number.isFinite(lo)&&Number.isFinite(hi)&&lo<=hi);
  const lower=50*Math.floor(lo/50),upper=50*Math.ceil(hi/50);
  return {lo,hi,lower,upper,shown:upper-lower<=800};
}
export function intervals(model,row){
  const [lo,hi]=shape(model.pool,row);
  const adjust=d=>range(lo-d,hi+d);
  return {symmetric:range(row.local-model.symmetric,row.local+model.symmetric),
    local:adjust(model.offsets.general),conservative:adjust(model.worst)};
}
