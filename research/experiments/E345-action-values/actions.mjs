import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {grid,proposal} from '../E336-direction-risk/model.mjs';

// Order implements the tie break. Doing nothing wins every tie at zero.
export const shifts=[50,-50,150,-150,300,-300];
export const objectives=['plain','protected'];
export const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
export const band=y=>Number(y>=800)+Number(y>=1000)+Number(y>=1400)+Number(y>=1800)+Number(y>=2000);
export const gain=(b,c,y)=>Math.abs(b-y)-Math.abs(c-y);

export function target(b,y,a,objective){
  assert(Number.isFinite(b)&&y>0&&y<2500&&shifts.includes(a)&&objectives.includes(objective));
  const g=gain(b,b+a,y)/Math.abs(a);
  if(objective==='plain')return g;
  const middle=y>=1000&&y<1800;
  return g-(middle?Math.max(-g,0):0)-Number(unsafe(b,b+a,y));
}

export function masses(rows){
  const n=rows.filter(r=>r.sample==='general').length;
  const counts=Array(6).fill(0);
  for(const {role,sample,y,weight} of rows){
    assert(role==='fit'&&weight===1&&Number.isFinite(y)&&y>0&&y<2500);
    assert(sample==='general'||sample===(y<800?'below':'lower')&&y<1000);
    counts[band(y)]++;
  }
  assert(n>0&&counts.slice(0,5).every(c=>c>0));
  const weights=rows.map(({sample,y})=>(sample==='general' ? .5 : 0)+(y<2000 ? .1*n/counts[band(y)] : 0));
  assert(Math.abs(weights.reduce((s,w)=>s+w,0)-n)<1e-6);
  return weights;
}

export function best(b,utilities){
  assert(Number.isFinite(b)&&utilities.length===shifts.length&&utilities.every(Number.isFinite));
  let amount=0,score=0;
  for(const [i,a] of shifts.entries()){
    if(b+a<0||b+a>5000||grid(b+a)===grid(b))continue;
    const value=Math.abs(a)*utilities[i];
    assert(Number.isFinite(value));
    if(value>score){amount=a;score=value;}
  }
  return {amount,score};
}

export function train(rows,H){
  const weights=masses(rows);
  const vectors=rows.map((r,i)=>{
    const {b,rich}=proposal(r,H);
    if(i===35)console.log('Verified 36 fit histories');
    return {b,rich,y:r.y,weight:weights[i]};
  });
  return each(objectives,key=>shifts.map(a=>{
    const model=fitWeighted(vectors.map(({b,rich,y,weight})=>({
      split:'train',weight,rich,ratingTarget:target(b,y,a,key)
    })));
    console.log('Fitted',key,a);
    return model;
  }));
}

// No target, role, clock readings or sampling information enters a forecast.
export function forecast({x,direct},H,models){
  const {b,h,rich,shipped}=proposal({x,direct},H);
  assert([b,h,shipped].every(Number.isFinite));
  return {B:b,H:h,shipped,...each(objectives,key=>
    best(b,models[key].map(model=>estimate(model,{rich}))))};
}
