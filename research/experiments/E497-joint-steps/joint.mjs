import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,groups,each,paired,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,metrics,sum,change} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';
import {nested,extract,report as previous} from '../E493-step-benefit/steps.mjs';

const keys=['plain','pace'],rules=['joint','equal','unpenalized'];
const arms=[...rules,'skipTies','stop','original'];
const count=(rows,f)=>sum(rows,r=>Number(f(r)));

export function path({B,R}){
  assert(Number.isFinite(B)&&Number.isFinite(R));
  if(B<=R)return [R];
  const d=(display(B)-display(R))/50,n=Math.max(d,1);
  const a=Array.from({length:n+1},(_,j)=>j===n?R:B+(R-B)*(j/n));
  for(const [j,v] of a.entries()){
    if(j)assert(v<a[j-1]);
    assert.equal(display(v),display(B)-(d?50*j:0));
  }
  return a;
}

export function target(start,end,y,penalty){
  assert(start>end);
  const value=(a,b)=>Math.max(-1,Math.min(1,(Math.abs(a-y)-Math.abs(b-y))/(a-b)))-
    Number(penalty&&a<=y);
  const raw=value(start,end);
  return display(start)===display(end)?raw:(raw+value(display(start),display(end)))/2;
}

export function columns({B,R,H,fraction},p,j){
  assert(Number.isInteger(j)&&j>=0&&j+1<p.length);
  const mid=(p[j]+p[j+1])/2,f=(j+.5)/(p.length-1),s=fraction??0;
  const x=[B,R,H,B-R,R-H,mid,B-mid,R-mid,H-mid,f,Number(fraction!==null),s,s*f];
  assert(x.every(Number.isFinite));
  return x;
}

export function examples(r,rule,weight){
  const p=path(r);
  return p.slice(1).map((v,j)=>({x:columns(r,p,j),weight:weight/(p.length-1),
    target:target(p[j],v,r.y,rule!=='unpenalized')}));
}

export function decide(r,T,score,skip=false){
  assert(T<=r.R);
  const p=path(r);
  if(skip&&display(r.B)===display(r.R))return T;
  for(let j=0;j+1<p.length;j++){
    const v=score(columns(r,p,j));
    assert(Number.isFinite(v));
    if(v<=0)return p[j];
  }
  return T;
}

function train(rows){
  const pool=rows.filter(t=>t.clock);
  const sizes=each(bands,b=>count(pool,t=>band(t.y)===b));
  assert(Object.values(sizes).every(n=>n>0));
  const fits=each(rules,k=>{
    const coll=pool.flatMap(r=>examples(r,k,k==='equal'?1:.5+pool.length/(12*sizes[band(r.y)])));
    return solve(coll,coll[0].x.length);
  });
  return {fits,proof:{inputs:digest(pool),models:digest(fits),sizes,
    n:pool.length,eligible:count(pool,r=>r.B>r.R),steps:sum(pool,r=>path(r).length-1)}};
}

function apply(t,T,fits){
  const values=each(rules,k=>decide(t,T,x=>predict(fits[k],x)));
  values.skipTies=decide(t,T,x=>predict(fits.joint,x),true);
  values.stop=Math.max(t.R,values.joint);
  values.original=T;
  return values;
}

export function fit(archive,original){
  const proof=[],out=each(keys,()=>[]);
  for(let k=0;k<5;k++){
    const sets=each(keys,key=>archive.held.map((_,i)=>extract(archive,i,key,k)));
    const models=each(keys,key=>train(sets[key].filter(t=>t.fold!==k)));
    const replay=JSON.parse(JSON.stringify(models));
    for(const key of keys){
      const test=sets[key].filter(t=>t.fold===k);
      for(const [j,t] of test.entries()){
        const use=t.clock?key:'plain',prev=original[key][t.i];
        for(const z of ['B','H','R','i','fold','clock','fraction'])assert.equal(prev[z],t[z]);
        const T=prev.values.full;
        const values=apply(t,T,models[use].fits);
        assert.deepEqual(apply({...t,y:test[test.length-1-j].y},T,replay[use].fits),values);
        out[key].push({...t,T,S:prev.S,values});
      }
    }
    proof.push({k,...each(keys,key=>models[key].proof)});
  }
  for(const key of keys){
    out[key].sort((a,b)=>a.i-b.i);
    assert.equal(out[key].length,archive.held.length);
    assert(out[key].every((r,i)=>r.i===i));
  }
  out.pace.forEach((r,i)=>{if(!r.clock)assert.deepEqual(r.values,out.plain[i].values);});
  return {out,proof};
}

export function decompose(rows,grid,denominator=rows.length){
  const a=rows.map(t=>{
    const original=change(t,t.R,grid),last=change(t,t.value,grid);
    const up=change({...t,B:t.R},Math.max(t.R,t.value),grid);
    const down=change({...t,B:Math.max(t.R,t.value)},t.value,grid);
    near(up.gain+down.gain,last.gain-original.gain);
    return {original,last,up,down};
  });
  const split=k=>({gain:sum(a,r=>r[k].gain)/denominator,helped:count(a,r=>r[k].gain>0),
    hurt:count(a,r=>r[k].gain<0),changed:count(a,r=>r[k].start!==r[k].end)});
  const inherited=count(a,t=>t.original.further&&t.last.further);
  const removed=count(a,t=>t.original.further&&!t.last.further);
  const added=count(a,t=>!t.original.further&&t.last.further);
  return {n:a.length,inherited,removed,added,up:split('up'),down:split('down')};
}

function score(rows,key,arm,prior,base){
  const values=rows.map(r=>({...r,value:r.values[arm]}));
  return each(['grid','raw'],s=>{
    const grid=s==='grid';
    const table=each(Object.keys(groups),g=>{
      const set=values.filter(t=>groups[g].includes(band(t.y)));
      const {required,n}=prior[s].groups[g];
      assert.equal(n,set.length);
      const fromB=metrics(set,'value','full',grid);
      const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
      const fromT=metrics(set.map(t=>({...t,B:t.T})),'value','full',grid);
      const d=decompose(set,grid);
      near(d.up.gain+d.down.gain,fromR.gain);
      assert.equal(d.inherited+d.added,fromB.further);
      assert.equal(d.inherited+d.removed,prior[s].groups[g].changes[key].full.further);
      if(arm==='original'){
        const ref=base.analysis[key].full.scales[s].table[g];
        assert.deepEqual(fromB,ref.fromB);
        assert.deepEqual(fromR,ref.fromR);
      }
      const strata=arm==='joint'?each(['earlier','other'],a=>each(['switch','keep'],b=>
        decompose(set.filter(t=>(t.B>t.R)===(a==='earlier')&&(t.S<t.R)===(b==='switch')),grid,n))):null;
      return {n,required,fromB,fromR,fromT,d,strata};
    });
    return {table,checks:checks(table)};
  });
}

export function report(archive,prior,base,original){
  const ref=previous(archive,prior,base);
  assert.equal(hash(json(ref)),original);
  const earlier=nested(archive);
  assert.equal(digest(earlier.out),ref.forecasts);
  assert.deepEqual(earlier.proof,ref.proof);
  const {out,proof}=fit(archive,earlier.out);
  const analysis=each(keys,key=>{
    const rows=out[key];
    const variants=each(arms,k=>score(rows,key,k,prior,ref));
    const C=rows.map(t=>display(t.T)),R=rows.map(t=>display(t.values.joint));
    const limits=paired({C,R,O:R,S:C},rows.map(t=>t.y));
    const intervals=each(Object.keys(groups),g=>{
      near(limits[g].total.mean,variants.joint.grid.table[g].fromT.gain);
      for(const s of ['grid','raw'])near(variants.joint[s].table[g].d.up.gain,variants.stop[s].table[g].fromR.gain);
      return limits[g].total;
    });
    const pass=!ref.sparse.length&&Object.values(variants.joint).every(({checks:c})=>
      c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
    return {variants,intervals,pass};
  });
  return {proof,forecasts:digest(out),analysis,sparse:ref.sparse};
}
