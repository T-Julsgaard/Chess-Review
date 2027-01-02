import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {band,sum,change} from '../E415-direction-costs/direction.mjs';

const levels=[1,2,4,8,'any'],sets=['base','sorted','ordered'],modes=['free','monotone'];
const scales=['raw','grid'],arms=['pace','plain'];
const count=(rows,p)=>sum(rows,r=>Number(p(r)));

export function floor(v,y){
  const d=display(v);
  return Math.max(0,v<=y?v:0,d<=y||d===display(y)?d-25:0);
}
export function vector(r,set){
  const base=[r.B,r.H,r.plain,r.pace];
  if(set==='base')return base;
  return base.concat(set==='ordered'?r.game:r.game.slice().sort((a,b)=>a-b));
}

// Every admissible prediction at x must clear this lower envelope.
// At positive distances round down slightly to favor the proposed repair.
export function envelope(x,witnesses){
  const bounds=each(modes,()=>each(levels,()=>0));
  for(const z of witnesses){
    let up=0,down=0;
    for(let i=0;i<x.length;i++){
      const delta=z.x[i]-x[i];
      up=Math.max(up,delta);down=Math.max(down,-delta);
    }
    for(const mode of modes){
      const d=mode==='free'?Math.max(up,down):up;
      const b=bounds[mode];
      if(d===0){
        for(const k of levels)b[k]=Math.max(b[k],z.floor);
      }else if(z.floor-d>b[8]){
        for(const k of [1,2,4,8])b[k]=Math.max(b[k],z.floor-k*d-1e-8);
      }
    }
  }
  return bounds;
}

export function evidence(r,arm,grid){
  const D=grid?display:v=>v,proposal=D(r[arm]);
  const [a,b,c]=r.game;
  const votes=count([(a+b)/2,(a+c)/2,(b+c)/2],v=>D(v)>proposal);
  const low=count(r.game,v=>D(v)<=r.y);
  return {...change(r,r[arm],grid),votes,low};
}

function summary(rows,arm,grid,p){
  const values=rows.map(r=>evidence(r,arm,grid));
  const baseline=p.changes[arm].full,n=p.n;
  assert.equal(values.length,n);
  const harmed=values.filter(v=>v.further);
  assert.equal(harmed.length,baseline.further);
  const unsafe=values.filter(v=>v.further||v.tie);
  const low=[0,1,2,3].map(i=>count(harmed,r=>r.low===i));
  const veto=each([0,1,2,3,4],k=>{
    const reversed=v=>v.cut&&v.votes>=k;
    const gain=sum(values,v=>reversed(v)?0:v.gain)/n;
    return {reversed:count(values,reversed),gain,vsRank:gain-baseline.gain,
      unsafe:count(unsafe,v=>!reversed(v)),further:count(harmed,v=>!reversed(v)),
      beneficialLost:sum(values,v=>reversed(v)?Math.max(0,v.gain):0)/n};
  });
  near(veto[4].gain,baseline.gain);assert.equal(veto[0].unsafe,0);
  assert.equal(sum(low,v=>v),baseline.further);
  return {n,low,veto};
}

function limits(rows,arm,prior){
  const targets=rows.filter(r=>r.y<1000);
  const result=each(sets,set=>{
    const witnesses=rows.map(r=>({x:vector(r,set),floor:Math.max(floor(r.B,r.y),floor(r[arm],r.y))}));
    const bounds=targets.map(r=>({r,b:envelope(vector(r,set),witnesses)}));
    return each(modes,mode=>each(levels,k=>each(bands.slice(0,2),g=>{
      const part=bounds.filter(v=>band(v.r.y)===g),n=part.length;
      return each(scales,s=>{
        const p=prior[s].groups[g];
        assert.equal(n,p.n);
        const gain=sum(part,({r,b})=>change(r,Math.max(r.y,b[mode][k]),s==='grid').gain)/n;
        return {gain,required:p.required,excluded:gain+1e-8<p.required};
      });
    })));
  });
  for(const set of sets)for(const mode of modes)for(const g of bands.slice(0,2))for(const s of scales){
    let prev=-Infinity;
    for(const k of levels){
      const score=(a,m)=>result[a][m][k][g][s].gain;
      const v=score(set,mode);
      assert(v+1e-8>=prev&&v+1e-8>=score('base',mode)&&v<=score(set,'free')+1e-8);
      if(set==='ordered')assert(v+1e-8>=score('sorted',mode));
      prev=v;
    }
  }
  return result;
}

export function report(rows,prior){
  assert(rows.every(r=>r.game.length===3&&[r.y,...vector(r,'ordered')].every(Number.isFinite)));
  return each(arms,arm=>({
    evidence:each(scales,s=>each([...bands,'general'],g=>summary(
      rows.filter(r=>g==='general'||band(r.y)===g),arm,s==='grid',prior[s].groups[g]))),
    limits:limits(rows,arm,prior)
  }));
}
