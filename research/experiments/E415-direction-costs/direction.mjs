import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near} from '../E386-order-scale/order.mjs';

export const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
export const sum=(rows,f)=>rows.reduce((s,r)=>s+f(r),0);
const count=(rows,f)=>sum(rows,r=>Number(f(r)));
const arms=['plain','pace'];
const policies=['full','down','up','step','stepDown','stepUp','protect'];
const project=grid=>grid?display:x=>x;

export function choose({B,y},score,key){
  const step=Math.max(B-50,Math.min(B+50,score));
  const protect=B<=y||display(B)<=y||display(B)===display(y);
  switch(key){
  case 'full':return score;
  case 'down':return Math.min(B,score);
  case 'up':return Math.max(B,score);
  case 'step':return step;
  case 'stepDown':return Math.min(B,step);
  case 'stepUp':return Math.max(B,step);
  case 'protect':return protect?Math.max(B,score):score;
  default:throw Error('unknown policy');
  }
}

export function change(r,score,grid){
  const D=project(grid),start=D(r.B),end=D(score);
  const old=Math.abs(start-r.y),after=Math.abs(end-r.y);
  return {gain:old-after,start,end,old,after,cut:end<start,
    further:end<start&&start<=r.y,tie:grid&&end<start&&start===display(r.y)};
}

export function metrics(rows,arm,key,grid){
  const values=rows.map(r=>change(r,choose(r,r[arm],key),grid));
  const n=rows.length;
  assert(n);
  const gain=sum(values,r=>r.gain)/n,harm=sum(values,r=>Math.max(0,-r.gain))/n;
  const help=sum(values,r=>Math.max(0,r.gain))/n;
  near(gain,help-harm);
  if(key.startsWith('step'))assert(values.every(r=>Math.abs(r.end-r.start)<=50+1e-9&&Math.abs(r.gain)<=50+1e-9));
  if(key==='protect')assert(values.every(r=>!r.further&&!r.tie));
  return {mae:sum(values,r=>r.after)/n,gain,harm,help,
    changed:count(values,r=>r.end!==r.start),cuts:count(values,r=>r.cut),
    worse:count(values,r=>r.gain<0),better:count(values,r=>r.gain>0),
    severe:count(values,r=>r.gain<=-100),major:count(values,r=>r.gain>=100),
    small:count(values,r=>r.gain<0&&r.gain>-100),
    smallHarm:sum(values,r=>r.gain<0&&r.gain>-100?-r.gain:0)/n,
    further:count(values,r=>r.further),tie:grid?count(values,r=>r.tie):null};
}

export function ideal(r,keys){
  const points=[r.B,...keys.map(k=>r[k])];
  assert(points.every(Number.isFinite));
  return Math.max(Math.min(...points),Math.min(r.y,Math.max(...points)));
}

export function bound(rows,keys,grid,required){
  const D=project(grid);
  const gains=[],remaining=[];
  for(const r of rows){
    const best=ideal(r,keys);
    const {gain,after}=change(r,best,grid);
    assert(gain>=0&&!change(r,best,grid).further);
    const residual=after-Math.abs(D(r.y)-r.y);
    assert(residual>=0);
    gains.push(gain);remaining.push(residual);
  }
  const total=sum(gains,x=>x),n=rows.length;
  const enough=v=>v>0&&v+1e-8>=required*n;
  remaining.sort((a,b)=>b-a);
  let current=total,k=0;
  while(k<n&&!enough(current))current+=remaining[k++];
  return {gain:total/n,minimumOutside:enough(current)?k:null};
}

export function group(rows,grid,prior){
  const n=rows.length;
  assert.equal(n,prior.n);
  const score=k=>sum(rows,r=>Math.abs(project(grid)(r[k])-r.y))/n;
  const start=score('B'),required=Math.max(0,(start-score('H'))/2);
  near(start,prior.start);near(required,prior.required);
  const changes=each(arms,arm=>{
    const v=each(policies,key=>metrics(rows,arm,key,grid));
    near(v.full.mae,prior[arm].mae);
    for(const k of ['cuts','further','tie'])assert.equal(v.full[k],prior[arm][k]);
    for(const [a,b,c] of [['full','down','up'],['step','stepDown','stepUp']]){
      for(const k of Object.keys(v[a]))if(k!=='mae'&&v[a][k]!==null)near(v[a][k],v[b][k]+v[c][k]);
    }
    return v;
  });
  const sets={plain:['plain'],pace:['pace'],joint:arms,history:[...arms,'H']};
  const ceilings=each(Object.keys(sets),key=>bound(rows,sets[key],grid,required));
  assert(ceilings.history.gain>=ceilings.joint.gain);
  for(const k of arms)assert(ceilings.joint.gain>=ceilings[k].gain&&ceilings[k].gain+1e-8>=changes[k].full.gain);
  return {n,start,required,changes,ceilings};
}

export function analyze(rows,grid,prior){
  const results=each(Object.keys(groups),g=>group(rows.filter(r=>groups[g].includes(band(r.y))),grid,prior[g]));
  const checks=each(arms,arm=>each(policies,key=>{
    const action=g=>results[g].changes[arm][key];
    const retained=bands.slice(0,2).every(b=>action(b).gain>0&&action(b).gain>=results[b].required);
    const losses=['midLow','midHigh','upper','under2000','general'].filter(b=>action(b).gain<0);
    const unsafe=!!(action('general').further||action('general').tie);
    return {retained,losses,unsafe};
  }));
  return {groups:results,checks};
}
