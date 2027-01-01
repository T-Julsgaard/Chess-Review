import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Hash the history ordinal, never any identifying or chess data.
export function order(i){
  assert(Number.isSafeInteger(i)&&i>=0);
  return createHash('sha256').update('E346:'+i).digest().readUInt32BE();
}
export const band=y=>{
  assert(y>0&&y<2500);
  return y<1000?0:y<1800?1:2;
};

function logits(w,options){
  const values=new Float64Array(options.length);
  let largest=-Infinity;
  for(let i=0;i<options.length;i++){
    const x=options[i];
    let dot=0;
    for(let j=0;j<w.length;j++)dot+=x[j]*w[j];
    values[i]=dot;
    if(dot>largest)largest=dot;
  }
  let sum=0;
  for(let i=0;i<values.length;i++)sum+=Math.exp(values[i]-largest);
  const c=largest+Math.log(sum);
  assert(Number.isFinite(c));
  for(let i=0;i<values.length;i++)values[i]-=c;
  return values;
}
export function checked({played,options},width){
  assert(options.length>1&&Number.isInteger(played)&&played>=0&&played<options.length);
  for(const x of options){
    assert(x.length===width);
    for(let i=0;i<width;i++)assert(Math.abs(x[i])<=1&&typeof x[i]==='number');
  }
}
export function step(w,move,rate,penalty){
  const {options,played}=move;
  const p=logits(w,options);
  const gradient=Float64Array.from(options[played]);
  for(let i=0;i<p.length;i++){
    const prob=Math.exp(p[i]),x=options[i];
    for(let j=0;j<w.length;j++)gradient[j]-=prob*x[j];
  }
  for(let j=0;j<w.length;j++)w[j]+=rate*(gradient[j]-penalty*w[j]);
}
export function learner(width,total){
  assert(Number.isInteger(total)&&total>0&&Number.isInteger(width)&&width>0);
  let count=0,used=0;
  const w=new Float64Array(width),sum=new Float64Array(width);
  return {
    add(move){
      checked(move,width);
      assert(count<total);
      step(w,move,.12/Math.sqrt(1+count/2000),.0005);
      if(++count>Math.floor(total/2)){
        used++;
        for(let j=0;j<width;j++)sum[j]+=w[j];
      }
    },
    finish(){
      assert(count===total&&used===Math.ceil(count/2));
      const result=Array.from(sum,x=>x/used);
      assert(result.every(Number.isFinite));
      return result;
    }
  };
}

export function evidence(weights,decisions){
  assert(weights.length===3&&weights.every(w=>w.length===weights[0].length&&w.length));
  assert(decisions.length>0);
  const accum=[0,0,0];
  let early=0,late=0,ne=0,positive=0,options=0;
  for(const d of decisions){
    checked(d,weights[0].length);
    const logs=weights.map(w=>logits(w,d.options)[d.played]);
    for(let k=0;k<3;k++)accum[k]+=logs[k]+Math.log(d.options.length);
    const gap=logs[0]-logs[1];
    if(d.ply<20){early+=gap;ne++}else late+=gap;
    positive+=Number(gap>0);options+=d.options.length;
  }
  return {n:decisions.length,accum,early,late,ne,positive,options};
}

export function summary(games){
  assert(games.length===3&&games.every(g=>g.n>0&&Number.isInteger(g.n)));
  const sum=f=>games.reduce((s,g)=>s+f(g),0),n=sum(g=>g.n);
  const [a,b,c]=[0,1,2].map(k=>sum(g=>g.accum[k])/n);
  const gaps=games.map(g=>(g.accum[0]-g.accum[1])/g.n);
  const ne=sum(g=>g.ne);
  const x={habitLow:a,habitMid:b,habitHigh:c,habitLM:a-b,habitHM:c-b,
    habitNet:sum(g=>g.accum[0]-g.accum[1]),
    habitEarly:sum(g=>g.early)/(ne+5),habitLate:sum(g=>g.late)/(n-ne+5),
    habitShare:sum(g=>g.positive)/n,habitMin:Math.min(...gaps),
    habitMax:Math.max(...gaps),habitCount:gaps.filter(v=>v>0).length};
  assert(Object.values(x).every(Number.isFinite));
  return x;
}
