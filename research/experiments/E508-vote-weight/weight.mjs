import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {sum} from '../E415-direction-costs/direction.mjs';
import {profile} from '../E505-depth-capacity/depth.mjs';
import {report as reproduce,records,predict,paired} from '../E507-held-ordering/references.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
const scales=['grid','raw'];
const beginners=bands.slice(0,2);
const count=(rows,f)=>sum(rows,t=>Number(f(t)));

export function terms(row){
  const {yes,no,scores,safe}=row;
  const k=yes+no,p=scores.model;
  assert([yes,no].every(n=>Number.isSafeInteger(n)&&n>=0));
  const q=k?yes/k:p,d=q-p,e=Number(safe)-p;
  near(scores.votes,p+k/(k+8)*d);
  return {k,p,q,d,e,a:d*d,h:e*d};
}

export function optimum(rows,mode){
  assert(['global','increasing','free'].includes(mode));
  const bins=new Map();
  for(const {a,h,k} of rows){
    if(!a){assert(h===0);continue;}
    const i=mode==='global'?0:k;
    const t=bins.get(i)??{a:0,h:0,levels:[i]};
    t.a+=a;t.h+=h;
    bins.set(i,t);
  }
  const blocks=[];
  for(const cell of [...bins.values()].sort((a,b)=>a.levels[0]-b.levels[0])){
    blocks.push(cell);
    while(mode==='increasing'&&blocks.length>1){
      const x=blocks.at(-2),y=blocks.at(-1);
      if(x.h/x.a<=y.h/y.a)break;
      blocks.pop();blocks.pop();
      blocks.push({a:x.a+y.a,h:x.h+y.h,levels:x.levels.concat(y.levels)});
    }
  }
  const weights=new Map();
  for(const b of blocks)for(const k of b.levels)weights.set(k,clamp(b.h/b.a));
  const effect=rows.map(({k,d,e})=>{
    const weight=weights.get(mode==='global'?0:k)??0;
    return e*e-(e-weight*d)**2;
  });
  const total=sum(effect,t=>t);
  near(total,sum(blocks,b=>{
    const w=clamp(b.h/b.a);
    return 2*w*b.h-w*w*b.a;
  }));
  assert(total>=-1e-8);
  return {gain:total/rows.length,levels:weights.size,blocks:blocks.length};
}

export function blend(rows){
  const data=rows.map(terms);
  const own=optimum(data,'global'),ordered=optimum(data,'increasing'),flex=optimum(data,'free');
  const actual=sum(data,t=>t.e**2-(t.e-t.k/(8+t.k)*t.d)**2)/rows.length;
  assert(flex.gain+1e-9>=ordered.gain&&ordered.gain+1e-9>=Math.max(own.gain,actual));
  return {actual,own,ordered,flex};
}

export function signal(rows){
  // Incremental effect of the actual safe identities above geometry at the original score.
  const slope=t=>2*(Number(t.safe)-t.scores.model)*(t.scores.votes-t.scores.geometry);
  const derivative=paired(rows,slope);
  const curvature=sum(rows,t=>(t.scores.votes-t.scores.geometry)**2)/rows.length;
  const upper=curvature?Math.max(0,derivative.mean)**2/(4*curvature):0;
  return {derivative,curvature,upper};
}

// At any fixed count, higher model score and vote fraction cannot reverse a cut.
// Grant each count its own unrestricted monotone rule, including a separate zero-count rule.
export function admits(a,b){
  return a.k===b.k&&a.p>=b.p&&a.q>=b.q;
}

export function limits(rows,base,relax){
  const unsafe=t=>relax?t.low:!t.safe;
  const bad=rows.filter(unsafe);
  const admitted=rows.filter(t=>!bad.some(a=>admits(a,t)));
  assert(admitted.every(t=>!unsafe(t)));
  const remaining=new Set(admitted);
  const blocked=rows.filter(t=>!remaining.has(t));
  assert(admitted.every(t=>!blocked.some(a=>admits(a,t))));
  const field=relax?'best':'limit';
  const byBand=each(beginners,b=>{
    const i=bands.indexOf(b),same=t=>t.b===i;
    const eligible=rows.filter(same),ok=admitted.filter(same);
    const {n}=base[b];
    return {n,eligible:eligible.length,zero:count(eligible,t=>!t.k),admitted:ok.length,
      noVotes:count(ok,t=>!t.k),
      ...each(scales,s=>{
        const {gain,required}=base[b][s];
        const max=gain+sum(ok,t=>t[field][s])/n;
        return {gain,required,max,possible:max+1e-9>=required};
      })};
  });
  return {eligible:rows.length,admitted:admitted.length,byBand,
    possible:beginners.every(b=>scales.every(s=>byBand[b][s].possible))};
}

export function report(cases,previous,features,archive,prior,direction,level,comparison,ref){
  assert.deepEqual(reproduce(cases,previous,features,archive,prior,direction,level,comparison),ref);
  const analysis=each(['plain','pace'],key=>{
    const rows=predict(records(cases,key,features));
    const baseline=ref.analysis[key];
    assert.equal(digest(rows.map(t=>[t.input.id,t.scores])),baseline.forecasts);
    const mix=blend(rows);
    near(mix.actual,baseline.general.brierSaved.model.mean);
    const data=rows.map((r,j)=>{
      const t=cases[key][j];
      assert.equal(t.i,r.input.id);
      return {...profile(t,key,features),...terms(r)};
    });
    const base=level.analysis[key].base;
    const strict=limits(data,base,false),loose=limits(data,base,true);
    assert(strict.admitted<=loose.admitted);
    for(const b of beginners)for(const s of scales)
      assert(strict.byBand[b][s].max<=loose.byBand[b][s].max+1e-8);
    const folds=each([0,1,2,3,4],k=>blend(rows.filter(t=>t.input.fold===k)));
    const groups=each(bands.slice(0,4),b=>{
      const part=rows.filter(t=>t.b===bands.indexOf(b));
      return {n:part.length,signal:signal(part)};
    });
    return {base:baseline.general.brier.model,mix,signal:signal(rows),folds,groups,strict,loose};
  });
  return {forecasts:ref.forecasts,analysis};
}
