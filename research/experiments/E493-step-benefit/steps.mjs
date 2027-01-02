import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each,groups,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,metrics,change,sum} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {opportunity} from '../E418-switch-benefit/switch.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';

const keys=['plain','pace'],rules=['full','boundary','equal','simple'];
const folds=[0,1,2,3,4],count=(rows,f)=>sum(rows,r=>Number(f(r)));

export function extract(archive,i,key,outer){
  const t=archive.held[i],test=t.fold===outer;
  const set=archive.deletions[i];
  assert.deepEqual(set.map(r=>r.omitted),folds.filter(k=>k!==t.fold));
  const inner=test?null:set.find(r=>r.omitted===outer)[key];
  const R=test?t[key]:inner.rank,fraction=test?t.decision[key].protected:inner.fraction;
  const {B,H,y,fold}=t;
  assert([R,B,H,y].every(Number.isFinite));
  assert.equal(opportunity(t,R),fraction!==null);
  if(fraction!==null)assert(Number.isFinite(fraction));
  return {i,B,H,R,y,fold,clock:archive.clock[i],fraction,
    n:fraction===null?0:(display(R)-display(H))/50};
}

export function columns({B,R,H,n,fraction},j,rule){
  assert(Number.isInteger(j)&&j>=0&&j<n);
  const boundary=display(R)-50*j-25;
  if(rule==='boundary')return [boundary];
  const progress=(j+.5)/n;
  const x=[B,R,H,R-H,boundary,B-boundary,R-boundary,H-boundary,progress];
  if(rule!=='simple')x.push(fraction,progress*fraction);
  assert(x.every(Number.isFinite));
  return x;
}

export function examples(r,rule,weight){
  const out=[];
  for(let j=0;j<r.n;j++){
    const start=display(r.R)-j*50;
    const gain=(Math.abs(start-r.y)-Math.abs(start-50-r.y))/50;
    out.push({weight:weight/r.n,target:gain-Number(start<=r.y),x:columns(r,j,rule)});
  }
  return out;
}

export function step(r,score){
  let j=0;
  while(j<r.n&&score(j)>0)j++;
  if(!j)return r.R;
  if(j===r.n)return r.H;
  const v=r.R+(r.H-r.R)*(j/r.n);
  assert.equal(display(v),display(r.R)-50*j);
  return v;
}

function fit(rows){
  const pool=rows.filter(t=>t.clock);
  const sizes=each(bands,b=>count(pool,t=>band(t.y)===b));
  assert(Object.values(sizes).every(n=>n>0));
  const fits=each(rules,rule=>{
    const train=pool.flatMap(r=>examples(r,rule,rule==='equal'?1:.5+pool.length/(12*sizes[band(r.y)])));
    return solve(train,train[0].x.length);
  });
  return {fits,sizes,eligible:count(pool,r=>r.n>0),steps:sum(pool,r=>r.n)};
}

export function apply(r,fits){
  return each(rules,k=>step(r,j=>predict(fits[k],columns(r,j,k))));
}

export function nested(archive){
  const proof=[],out=each(keys,()=>[]);
  for(const k of folds){
    const fits={},summary={};
    const sets=each(keys,key=>archive.held.map((_,i)=>extract(archive,i,key,k)));
    for(const key of keys){
      const train=sets[key].filter(t=>t.fold!==k);
      const learned=fit(train);
      fits[key]=learned.fits;
      summary[key]={training:train.length,inputs:digest(train),sizes:learned.sizes,
        eligible:learned.eligible,steps:learned.steps,model:digest(learned.fits)};
    }
    const replay=JSON.parse(JSON.stringify(fits));
    for(const key of keys){
      const test=sets[key].filter(r=>r.fold===k);
      assert.equal(test.length+summary[key].training,archive.held.length);
      for(const [j,t] of test.entries()){
        const use=t.clock?key:'plain';
        if(!t.clock)assert.deepEqual(t,sets.plain[t.i]);
        const values=apply(t,fits[use]);
        assert.deepEqual(apply({...t,y:test[test.length-1-j].y},replay[use]),values);
        out[key].push({...t,values,S:t.fraction>0?t.H:t.R});
      }
    }
    proof.push({k,summary});
  }
  for(const key of keys){
    out[key].sort((a,b)=>a.i-b.i);
    assert.equal(out[key].length,archive.held.length);
    assert(out[key].every((r,i)=>r.i===i));
  }
  return {proof,out};
}

export function history(rows,grid){
  let inherited=0,added=0;
  for(const t of rows){
    const first=change(t,t.R,grid),last=change(t,t.value,grid);
    assert(last.end<=first.end);
    if(first.further){assert(last.further);inherited++;}
    else if(last.further)added++;
  }
  return {inherited,added,partial:count(rows,t=>t.value<t.R&&t.value>t.H),
    full:count(rows,t=>t.value<t.R&&t.value===t.H),
    newCuts:count(rows,t=>t.S===t.R&&t.value<t.R),
    canceled:count(rows,t=>t.S<t.R&&t.value===t.R)};
}

function score(rows,key,rule,prior,base){
  const values=rows.map(t=>({...t,value:rule==='switch'?t.S:t.values[rule]}));
  const scales=each(['grid','raw'],s=>{
    const grid=s==='grid';
    const table=each(Object.keys(groups),g=>{
      const set=values.filter(t=>groups[g].includes(band(t.y)));
      const {required,n}=prior[s].groups[g];
      assert.equal(n,set.length);
      const fromB=metrics(set,'value','full',grid);
      const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
      const fromS=metrics(set.map(t=>({...t,B:t.S})),'value','full',grid);
      const path=history(set,grid);
      assert.equal(path.inherited+path.added,fromB.further);
      assert.equal(path.full+path.partial,fromR.cuts);
      if(rule==='switch'){
        const ref=base.results[key].protected.scales[s].table[g];
        assert.deepEqual(fromB,ref.fromB);
        assert.deepEqual(fromR,ref.fromR);
      }
      return {n,required,fromB,fromR,fromS,path};
    });
    return {table,checks:checks(table)};
  });
  let intervals=null;
  if(rule==='full'){
    const C=values.map(t=>display(t.S)),R=values.map(t=>display(t.value));
    const limits=paired({C,R,O:R,S:C},values.map(t=>t.y));
    intervals=each(Object.keys(groups),g=>{
      near(limits[g].total.mean,scales.grid.table[g].fromS.gain);
      return limits[g].total;
    });
  }
  const pass=!base.sparse.length&&Object.values(scales).every(({checks:c})=>
    c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
  return {scales,pass,intervals};
}

export function report(archive,prior,base){
  const {proof,out}=nested(archive);
  const analysis=each(keys,key=>each(['switch',...rules],rule=>score(out[key],key,rule,prior,base)));
  return {proof,forecasts:digest(out),analysis,sparse:base.sparse};
}
