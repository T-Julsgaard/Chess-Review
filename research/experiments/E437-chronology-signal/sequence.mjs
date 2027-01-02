import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {solve,predict} from '../E413-rank-pace/ridge.mjs';
import {band,change,sum} from '../E415-direction-costs/direction.mjs';

const scales=['raw','grid'],folds=[0,1,2,3,4],groups=[...bands,'general'];
const mean=(a,f)=>sum(a,f)/a.length;
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
export function features({B,H,game},index){
  const [lo,mid,hi]=game.slice().sort((a,b)=>a-b);
  const x=[B,H,lo,mid,hi,hi-lo,Math.abs(H-B)];
  if(index===null)return x;
  const [a,b,c]=permutations[index].map(i=>game[i]);
  return x.concat([c-a,2*b-a-c,Math.sign(c-a),Math.sign(b-a),Math.sign(c-b),
    Math.abs(c-b)-Math.abs(b-a)]);
}

export function crossfit(rows,label,draw){
  const data=rows.map((r,i)=>({i,fold:r.fold,target:r[label]-r.B,
    x:features(r,draw===null?null:Math.floor(6*draw()))}));
  const pred=new Array(data.length).fill(null),d=data[0].x.length;
  const proof=folds.map(k=>{
    const train=data.filter(r=>r.fold!==k),test=data.filter(r=>r.fold===k);
    assert(test.length&&train.length);
    const model=solve(train,d),copy=JSON.parse(JSON.stringify(model));
    for(const {i,x} of test){
      assert.equal(pred[i],null);
      pred[i]=rows[i].B+predict(model,x);
      assert.equal(pred[i],rows[i].B+predict(copy,x));
    }
    return {k,train:train.length,test:test.length,fit:digest(model)};
  });
  assert(pred.every(Number.isFinite));
  return {pred,proof,digest:digest(pred)};
}

export function compare(rows,label,base,real,grid){
  return rows.map((r,i)=>{
    const y=r[label],b=change({B:r.B,y},base[i],grid),a=change({B:r.B,y},real[i],grid);
    const rank=change({B:r.pace,y},real[i],grid);
    return {band:band(y),before:b.after,after:a.after,gain:b.after-a.after,
      vsB:a.gain,vsRank:rank.gain,unsafe:Number(a.further||a.tie),
      unsafeBase:Number(b.further||b.tie),unsafeRank:Number(rank.further||rank.tie)};
  });
}

function stats(rows,draw){
  const n=rows.length,gain=mean(rows,r=>r.gain),values=rows.map(r=>r.gain);
  const samples=new Float64Array(5000);
  for(let i=0;i<samples.length;i++){
    let total=0;
    for(let j=0;j<n;j++)total+=values[Math.floor(n*draw())];
    samples[i]=total/n;
  }
  samples.sort();
  const result={n,gain,lower:samples[125],upper:samples[4874],
    base:mean(rows,r=>r.before),ordered:mean(rows,r=>r.after),vsB:mean(rows,r=>r.vsB),
    vsRank:mean(rows,r=>r.vsRank),unsafe:sum(rows,r=>r.unsafe),
    unsafeBase:sum(rows,r=>r.unsafeBase),unsafeRank:sum(rows,r=>r.unsafeRank),
    helped:sum(rows,r=>Number(r.gain>0)),hurt:sum(rows,r=>Number(r.gain<0))};
  near(gain,result.base-result.ordered);
  return result;
}

export function report(rows,prior){
  assert.equal(rows.length,10000);
  assert(rows.every(r=>folds.includes(r.fold)&&r.game.length===3&&
    [...r.game,r.start,r.y,r.B,r.H,r.pace].every(Number.isFinite)));
  const boot=random(1437);
  const main=each(['y','start'],label=>{
    const a=crossfit(rows,label,null),b=crossfit(rows,label,()=>0);
    const results=each(scales,s=>{
      const values=compare(rows,label,a.pred,b.pred,s==='grid');
      return each(groups,g=>{
        const out=stats(values.filter(r=>g==='general'||r.band===g),boot);
        if(label==='y'){
          const control=prior[s].groups[g];
          assert.equal(out.n,control.n);
          near(out.vsB,control.start-out.ordered);
          near(out.vsRank,control.changes.pace.full.mae-out.ordered);
        }
        return out;
      });
    });
    const control=({proof,digest})=>({proof,digest});
    return {results,base:control(a),ordered:control(b)};
  });
  const draw=random(437);
  const shuffles=Array.from({length:99},()=>{
    const {pred,proof,digest:output}=crossfit(rows,'y',draw);
    const gains=each(scales,s=>main.y.results[s].general.base-
      mean(pred.map((v,i)=>change(rows[i],v,s==='grid').after),v=>v));
    return {gains,fit:digest(proof),output};
  });
  const placebo=each(scales,s=>{
    const values=shuffles.map(r=>r.gains[s]).sort((a,b)=>a-b);
    const beat=values.filter(v=>v>=main.y.results[s].general.gain).length;
    return {asGood:beat,lower:values[2],median:values[49],upper:values[96]};
  });
  const gate=scales.every(s=>{
    const r=main.y.results[s];
    return r.general.lower>0&&placebo[s].asGood<=4&&
      bands.slice(0,4).every(g=>r[g].gain>=0);
  });
  return {main,placebo,shuffleProof:digest(shuffles),gate};
}
