import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {gain,interval} from '../E501-fixed-action/compare.mjs';

const names=['summary','clock'],scales=['grid','raw'];
const count=(rows,f)=>sum(rows,t=>Number(f(t)));
const byBand=['general',...bands];
const forms=['exact','rank','control','pooled'];

export function blocks(rows,form){
  assert(forms.includes(form));
  const result=new Map();
  for(const t of rows){
    const id=[t.fold,t.clock];
    if(form==='exact'||form==='rank')id.push(display(t.R));
    if(form==='exact'||form==='control')id.push(t.base,t.inc);
    const key=JSON.stringify(id);
    if(!result.has(key))result.set(key,[]);
    result.get(key).push(t);
  }
  return [...result.values()];
}

export function assign(cell){
  const n=count(cell,t=>t.cost);
  const win=each(names,key=>new Set(cell.slice().sort((a,b)=>
    b.pred[key]-a.pred[key]||a.i-b.i).slice(0,n).map(t=>t.i)));
  const p=n/cell.length;
  return cell.map(t=>({...t,p,selected:{cost:t.cost,...each(names,k=>win[k].has(t.i))}}));
}

// Optimal value in one group, counting every other player's contribution as zero.
// Each objective has its own optimizer. The optima need not be simultaneous.
export function extreme(cell,k,fn,max){
  assert(Number.isInteger(k)&&k>=0&&k<=cell.length);
  const values=cell.map(fn);
  assert(values.every(Number.isFinite));
  return values.sort((a,b)=>max?b-a:a-b).slice(0,k).reduce((a,b)=>a+b,0);
}

export function bounds(cells,b){
  const member=t=>b==='general'||t.band===b;
  const n=sum(cells,c=>count(c,member));
  if(!n)return {n};
  const optimize=(f,max=false)=>sum(cells,c=>extreme(c,count(c,t=>t.cost),t=>member(t)?Number(f(t)):0,max));
  return {n,minCuts:optimize(()=>1),maxCuts:optimize(()=>1,true),
    ...each(scales,s=>({
      maxGain:optimize(t=>t[s].gain,true)/n,minFurther:optimize(t=>t[s].further),
      minWorse:optimize(t=>t[s].gain<0),minProtected:optimize(t=>t[s].further||t[s].tie)
    }))};
}

export function rowsFor(data,rows){
  assert.equal(new Set(rows.map(r=>r.i)).size,rows.length);
  return rows.map(t=>{
    const [base,inc]=data[t.i].x.slice(7,9);
    assert([base,inc,t.pred.summary,t.pred.clock].every(Number.isFinite));
    const grid=gain(t,t.v,true),raw=gain(t,t.v,false);
    assert.equal(grid.start-grid.end,50);
    assert(raw.end<raw.start);
    return {...t,base,inc,band:band(t.y),grid,raw};
  });
}

function summarize(rows,bound){
  const n=rows.length;
  assert.equal(bound.n,n);
  if(!n)return {n};
  const selected=each(['cost',...names],name=>{
    const chosen=rows.filter(t=>t.selected[name]);
    assert(chosen.length>=bound.minCuts&&chosen.length<=bound.maxCuts);
    return {cuts:chosen.length,...each(scales,s=>{
      const value=sum(chosen,t=>t[s].gain)/n;
      const worse=count(chosen,t=>t[s].gain<0);
      const further=count(chosen,t=>t[s].further);
      const protectedCuts=count(chosen,t=>t[s].further||t[s].tie);
      const limit=bound[s];
      assert(value<=limit.maxGain+1e-8&&worse>=limit.minWorse);
      assert(further>=limit.minFurther&&protectedCuts>=limit.minProtected);
      return {gain:value,worse,further,protectedCuts};
    })};
  });
  const expected=each(scales,s=>sum(rows,t=>t[s].gain*t.p)/n);
  const paired=each(scales,s=>each(['cost','summary'],name=>interval(rows,t=>
    t[s].gain*(Number(t.selected.clock)-Number(t.selected[name])))));
  return {n,selected,expected,paired,bound};
}

// Witness with optional abstention. Keep safe original beginner choices first,
// then other safe beginners and finally other safe players.
export function witness(cells){
  const keep=t=>scales.every(s=>!t[s].further&&!t[s].tie&&t[s].gain>=0);
  const picked=[];
  let abstain=0,unsafe=0;
  for(const c of cells){
    const quota=count(c,t=>t.cost);
    const priority=t=>t.y<1000?(t.cost?0:1):2;
    const pool=c.filter(keep).sort((a,b)=>priority(a)-priority(b)||a.i-b.i);
    const selected=pool.slice(0,quota);
    picked.push(...selected);
    abstain+=quota-selected.length;
    unsafe+=Math.max(0,quota-pool.length);
    assert(c.filter(t=>t.cost&&t.y<1000&&keep(t)).every(t=>selected.includes(t)));
  }
  assert.equal(unsafe,abstain);
  const all=cells.flat();
  const groups=each(byBand,b=>{
    const inBand=t=>b==='general'||t.band===b;
    const n=count(all,inBand);
    if(!n)return {n};
    const set=picked.filter(inBand),original=all.filter(t=>inBand(t)&&t.cost);
    return {n,cuts:set.length,originalUnsafe:count(original,t=>!keep(t)),
      ...each(scales,s=>sum(set,t=>t[s].gain)/n)};
  });
  const retained=['below','lower'].every(b=>scales.every(s=>!groups[b].n||
    groups[b][s]*groups[b].n+1e-8>=sum(all,t=>t.cost&&t.band===b?t[s].gain:0)));
  return {abstain,cuts:picked.length,groups,retained};
}

export function analyze(rows,form){
  const cells=blocks(rows,form),assigned=cells.flatMap(assign).sort((a,b)=>a.i-b.i);
  const movable=assigned.filter(t=>t.p>0&&t.p<1);
  const groups=each(byBand,b=>summarize(assigned.filter(t=>b==='general'||t.band===b),bounds(cells,b)));
  for(const k of names)assert.equal(groups.general.selected[k].cuts,groups.general.selected.cost.cuts);
  const safe=witness(cells);
  const forced=count(assigned,t=>t.p===1);
  assert.equal(forced+count(movable,t=>t.cost),groups.general.selected.cost.cuts);
  assert.equal(safe.abstain+safe.cuts,groups.general.selected.cost.cuts);
  return {blocks:cells.length,forced,singletonCuts:count(cells,c=>c.length===1&&c[0].cost),
    forcedHolds:count(assigned,t=>t.p===0),safe,movable:movable.length,movableCuts:count(movable,t=>t.cost),
    changed:count(assigned,t=>t.selected.clock&&!t.selected.summary),
    groups};
}

export function report(data,out,previous){
  const rows=rowsFor(data,out.pace);
  const analysis=each(forms,k=>analyze(rows,k));
  for(const b of byBand){
    const prior=previous.analysis.pace.groups[b],pooled=analysis.pooled.groups[b];
    assert.equal(prior.n,pooled.n);
    if(!prior.n)continue;
    for(const k of ['cost',...names]){
      for(const s of scales){
        const m=prior.models[k][s],t=pooled.selected[k];
        assert.equal(t.cuts,m.n);
        near(t[s].gain,m.gain);
        for(const z of ['worse','further'])assert.equal(t[s][z],m[z]);
      }
    }
    for(const [tight,loose] of [['exact','rank'],['exact','control'],['rank','pooled'],['control','pooled']]){
      const a=analysis[tight].groups[b],d=analysis[loose].groups[b];
      assert.deepEqual(a.selected.cost,d.selected.cost);
      for(const s of scales){
        assert(a.bound[s].maxGain<=d.bound[s].maxGain+1e-8);
        for(const z of ['minWorse','minFurther','minProtected'])assert(a.bound[s][z]>=d.bound[s][z]);
      }
    }
  }
  return {predictions:previous.predictions,analysis};
}
