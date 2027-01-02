import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';

const scales=['grid','raw'],beginners=bands.slice(0,2);
const count=(rows,f)=>sum(rows,t=>Number(f(t)));
const totals=rows=>each(scales,s=>sum(rows,t=>t[s].gain));
const eps=1e-7;

export function project(t,key,features){
  const benefit=key==='pace'?t.pred.clock:t.pred.summary;
  const [base,inc]=features[t.i].x.slice(7,9);
  const x=[t.p,benefit,t.simple,...Object.values(t.pred)];
  assert([...x,base,inc].every(Number.isFinite));
  if(t.safe)assert(scales.every(s=>t[s].gain>=0));
  return {x,cell:[display(t.R),base,inc,+t.clock].join('/'),safe:t.safe,
    b:bands.indexOf(band(t.y)),grid:t.grid,raw:t.raw,original:t.use.original};
}

export function requirement(rows){
  return [0,1,2,3].flatMap(b=>{
    const f=totals(rows.filter(t=>t.b===b&&t.original));
    return scales.map(s=>b<2?f[s]:0);
  });
}

export function dominates(a,b,mode){
  if(mode==='cell'&&a.cell!==b.cell)return false;
  if(mode==='benefit')return a.x[1]>=b.x[1];
  if(a.x[0]<b.x[0]||mode==='safety')return a.x[0]>=b.x[0];
  if(a.x[1]<b.x[1])return false;
  if(mode==='pair')return true;
  for(let i=2;i<a.x.length;i++)if(a.x[i]<b.x[i])return false;
  return true;
}

export function closure(rows,mode){
  const bad=rows.filter(t=>!t.safe);
  return rows.map(t=>{
    let blocked=0,intermediate=0;
    for(const a of bad)if(dominates(a,t,mode)){
      blocked++;
      if(a.b===2||a.b===3)intermediate++;
    }
    assert(t.safe||blocked);
    return {t,blocked,intermediate};
  });
}

// To include a row, at least its count of dominating unsafe rows must be paid.
// Relax overlap, simultaneous decisions, harm and all negative contributions.
export function necessary(tagged,metric,s,goal){
  if(goal<=eps)return 0;
  let points=0;
  for(const a of tagged.slice().sort((x,y)=>x[metric]-y[metric])){
    points+=Math.max(0,a.t[s].gain);
    if(points+eps>=goal)return a[metric];
  }
  throw Error('reference exceeds positive mass');
}

export function ceiling(rows,mode,targets){
  const tagged=closure(rows,mode);
  const open=tagged.filter(a=>!a.blocked).map(a=>a.t);
  for(const a of tagged)if(a.blocked)assert(!open.some(t=>dominates(a.t,t,mode)));
  const groups=each(bands.slice(0,4),(b)=>{
    const i=bands.indexOf(b),part=tagged.filter(a=>a.t.b===i);
    const set=open.filter(t=>t.b===i),safe=part.filter(a=>a.t.safe);
    const bounds=each(['blocked','intermediate'],metric=>each(scales,s=>
      necessary(part,metric,s,targets[2*i+scales.indexOf(s)])));
    return {n:part.length,safe:safe.length,open:set.length,
      blockedByIntermediate:count(safe,a=>a.intermediate>0),gains:totals(set),bounds};
  });
  const min=metric=>Math.max(...beginners.flatMap(b=>Object.values(groups[b].bounds[metric])));
  const pass=beginners.every((b,i)=>scales.every((s,j)=>groups[b].gains[s]+eps>=targets[2*i+j]));
  return {n:open.length,groups,pass,atLeast:min('blocked'),atLeastIntermediate:min('intermediate')};
}

function levels(rows,j){
  return [Infinity,...new Set(rows.map(t=>t.x[j]).sort((a,b)=>b-a))];
}

function tracker(){
  return {pairs:0,beginner:0,joint:0,protected:0,maxSafe:0,minUnsafe:null,minJointUnsafe:null};
}

function record(obj,n,bad,g,targets){
  obj.pairs++;
  if(!bad&&n>obj.maxSafe)obj.maxSafe=n;
  for(let j=0;j<4;j++)if(g[j]+eps<targets[j])return;
  obj.beginner++;
  if(obj.minUnsafe===null||bad<obj.minUnsafe)obj.minUnsafe=bad;
  for(let j=4;j<8;j++)if(g[j]+eps<targets[j])return;
  obj.joint++;
  if(obj.minJointUnsafe===null||bad<obj.minJointUnsafe)obj.minJointUnsafe=bad;
  if(!bad)obj.protected++;
}

// Scan the full product of distinct thresholds without splitting ties.
// Preserve duplicate selections as threshold pairs, never interpret as frequencies.
export function sweep(rows,targets){
  const p=levels(rows,0),q=levels(rows,1);
  const order=rows.slice().sort((a,b)=>b.x[1]-a.x[1]);
  const all=tracker(),safety=tracker(),benefit=tracker();
  for(const a of p){
    let j=0,n=0,bad=0;
    const g=new Float64Array(8);
    for(const b of q){
      while(j<order.length&&order[j].x[1]>=b){
        const t=order[j++];
        if(t.x[0]<a)continue;
        n++;
        if(!t.safe)bad++;
        if(t.b<4){
          g[2*t.b]+=t.grid.gain;
          g[2*t.b+1]+=t.raw.gain;
        }
      }
      record(all,n,bad,g,targets);
      if(a===p[p.length-1])record(benefit,n,bad,g,targets);
      if(b===q[q.length-1])record(safety,n,bad,g,targets);
    }
    assert.equal(j,rows.length);
  }
  assert.equal(all.pairs,p.length*q.length);
  return {all,safety,benefit};
}

export function report(cases,previous,features){
  const analysis=each(['plain','pace'],key=>{
    const rows=cases[key].map(t=>project(t,key,features));
    const targets=requirement(rows);
    const ref=previous.analysis[key].groups;
    assert.equal(rows.length,ref.general.n);
    assert.equal(count(rows,t=>t.safe),ref.general.safe);
    for(const [i,b] of beginners.entries())for(const [j,s] of scales.entries()){
      assert(targets[2*i+j]>0);
      near(targets[2*i+j]/ref[b].n,ref[b].policies.original[s].gain);
    }
    const limits=each(['safety','benefit','pair','all','cell'],m=>ceiling(rows,m,targets));
    const scan=sweep(rows,targets);
    for(const k of ['safety','benefit'])assert.equal(scan[k].maxSafe,limits[k].n);
    assert(scan.all.maxSafe<=limits.pair.n);
    if(scan.all.minUnsafe!==null)assert(scan.all.minUnsafe>=limits.pair.atLeast);
    if(scan.all.protected)assert(limits.pair.pass);
    for(const [a,b] of [['safety','pair'],['benefit','pair'],['pair','all'],['all','cell']]){
      assert(limits[a].n<=limits[b].n&&limits[a].atLeast>=limits[b].atLeast);
    }
    return {targets,limits,scan};
  });
  return {forecasts:previous.forecasts,analysis};
}
