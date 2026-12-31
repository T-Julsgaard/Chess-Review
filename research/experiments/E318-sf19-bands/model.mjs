import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';

export const thresholds=[800,1000,1400,1800];
export const names=['below','lower','midLow','midHigh','upper'];
export const label=y=>thresholds.reduce((n,t)=>n+Number(y>=t),0);
const clamp=(v,d=0)=>Math.min(1-d,Math.max(d,v));
const logistic=z=>1/(1+Math.exp(-z));
const logit=p=>Math.log(clamp(p,.005)/clamp(1-p,.005));

// Equal-weight isotonic projection. A later threshold must contain
// all observations under any earlier one.
export function ordered(values){
  assert(values.length===4&&values.every(Number.isFinite));
  const blocks=[];
  for(const x of values){
    blocks.push({mean:clamp(x),n:1});
    while(blocks.length>1&&blocks.at(-2).mean>blocks.at(-1).mean){
      const b=blocks.pop(),a=blocks.pop(),n=a.n+b.n;
      blocks.push({mean:(a.n*a.mean+b.n*b.mean)/n,n});
    }
  }
  return blocks.flatMap(b=>Array(b.n).fill(b.mean));
}
export function distribution(c){
  assert(c.length===4&&c.every((p,i)=>Number.isFinite(p)&&p>=0&&p<=1&&(!i||c[i-1]<=p)));
  const mass=[...c,1].map((x,i)=>x-(i?c[i-1]:0));
  const confidence=Math.max(...mass),top=mass.lastIndexOf(confidence);
  return {c,mass,confidence,top,select:confidence>=.65?top:5};
}

export function boost(rows){
  assert(rows.length>0&&rows.every(r=>r.role==='fit'&&Number.isFinite(r.y)));
  return thresholds.map(t=>fitMoves(rows.map(({rich,y})=>({
    rich,split:'train',ratingTarget:y<t?100:0
  })),{kind:'boost',clock:false,depth:4,rounds:240}));
}
export function score(trees,rich){
  return ordered(trees.map(m=>estimate(m,{rich})/100));
}
function fitMap(rows,i){
  const examples=rows.map(({y,raw})=>[logit(raw[i]),Number(y<thresholds[i])]);
  let intercept=0,slope=1;
  for(let iter=0;iter<1000;iter++){
    let b=0,m=0;
    for(const [x,y] of examples){
      const error=logistic(intercept+slope*x)-y;
      b+=error;m+=error*x;
    }
    intercept-=.1*(b/examples.length+.002*intercept);
    slope=Math.max(0,slope-.1*(m/examples.length+.002*(slope-1)));
  }
  assert(Number.isFinite(intercept)&&Number.isFinite(slope));
  return {intercept,slope};
}
export function calibrate(rows){
  assert(rows.length&&rows.every(r=>r.role==='cal'&&r.sample==='general'&&Number.isFinite(r.y)));
  return thresholds.map((_,i)=>fitMap(rows,i));
}
export function apply(maps,raw){
  return ordered(maps.map(({intercept,slope},i)=>logistic(intercept+slope*logit(raw[i]))));
}
export function prior(rows){
  assert(rows.length&&rows.every(r=>r.role==='cal'&&r.sample==='general'&&Number.isFinite(r.y)));
  return thresholds.map((t,i)=>(rows.filter(r=>r.y<t).length+(i+1)*.5)/(rows.length+2.5));
}
export function cap(base,c){
  return c[0]>=.5?Math.min(base,750):c[1]>=.5?Math.min(base,950):base;
}
export function infer({original,extra,constant},rich){
  const out={constant:distribution(constant)};
  for(const [name,model] of Object.entries({original,extra})){
    const raw=score(model.trees,rich);
    out[name+'Raw']=distribution(raw);
    out[name]=distribution(apply(model.maps,raw));
  }
  return out;
}
