import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,groups,each,paired,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,metrics,sum} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';
import {nested,extract} from '../E493-step-benefit/steps.mjs';
import {fit,path,decompose,report as previous} from '../E497-joint-steps/joint.mjs';

const keys=['plain','pace'],rules=['cost','neutral','unit'],sides=['up','down'];
const count=(rows,f)=>sum(rows,r=>Number(f(r)));
const abs=Math.abs;

export function options(t,side){
  const {B,R,H,n,fraction}=t;
  assert(sides.includes(side));
  const values=side==='up'?path(t).slice(0,-1).reverse():
    Array.from({length:n},(_,j)=>j+1===n?H:R+(H-R)*((j+1)/n));
  return values.map((value,i)=>{
    const grid=display(value),gap=abs(grid-display(R)),raw=abs(value-R);
    const size=gap?(gap+raw)/2:raw;
    assert(size>0);
    if(side==='up')assert(value>R&&value<=B);
    else assert(value<R&&value>=H&&gap===50*(i+1));
    const pos=(i+1)/values.length,s=fraction??0;
    const x=[B,R,H,B-R,R-H,value,grid,(value+R)/2,pos,size,Number(fraction!==null),s,s*pos];
    assert(x.every(Number.isFinite));
    return {value,grid,gap,size,x};
  });
}

export function target(t,a,rule){
  const cost=v=>rule!=='neutral'&&t.y>=1000&&t.y<1800&&v<0?2*v:v;
  const raw=cost(abs(t.R-t.y)-abs(a.value-t.y));
  const grid=cost(abs(display(t.R)-t.y)-abs(a.grid-t.y));
  return (a.gap?(raw+grid)/2:raw)/a.size;
}

export function choose(t,actions,score){
  let best={value:t.R,points:0,size:0};
  for(const a of actions){
    const points=score?a.size*score(a):a.points;
    assert(Number.isFinite(points));
    if(points>best.points||(points===best.points&&
      (a.size<best.size||a.size===best.size&&a.value>best.value))){
      best={value:a.value,points,size:a.size};
    }
  }
  return best;
}

function train(rows){
  const pool=rows.filter(t=>t.clock);
  const sizes=each(bands,b=>count(pool,t=>band(t.y)===b));
  assert(Object.values(sizes).every(v=>v>0));
  const fits=each(sides,side=>{
    const candidates=pool.map(t=>options(t,side));
    return each(rules,k=>{
      const coll=pool.flatMap((t,i)=>{
        const weight=k==='unit'?1:.5+pool.length/(12*sizes[band(t.y)]);
        return candidates[i].map(a=>({weight:weight/candidates[i].length,target:target(t,a,k),x:a.x}));
      });
      return solve(coll,coll[0].x.length);
    });
  });
  return {fits,proof:{inputs:digest(pool),models:digest(fits),sizes}};
}

export function apply(t,fits){
  const actions=each(sides,k=>options(t,k));
  const choices=each(rules,k=>each(sides,s=>choose(t,actions[s],a=>predict(fits[s][k],a.x))));
  const values=each(rules,k=>choose(t,Object.values(choices[k])).value);
  for(const s of sides)values[s]=choices.cost[s].value;
  const feasible=[...new Set([display(t.R),...sides.flatMap(k=>actions[k].map(a=>a.grid))])].sort((a,b)=>a-b);
  return {values,both:sides.every(k=>actions[k].length),feasible};
}

export function learn(archive,baseline){
  const out=each(keys,()=>[]),proof=[];
  for(let k=0;k<5;k++){
    const sets=each(keys,key=>archive.held.map((_,i)=>extract(archive,i,key,k)));
    const fitted=each(keys,key=>train(sets[key].filter(t=>t.fold!==k)));
    const replay=JSON.parse(JSON.stringify(fitted));
    for(const key of keys){
      const test=sets[key].filter(t=>t.fold===k);
      for(const [j,t] of test.entries()){
        const use=t.clock?key:'plain',base=baseline[key][t.i];
        for(const z of ['B','H','R','i','fold','clock','fraction'])assert.equal(base[z],t[z]);
        const v=apply(t,fitted[use].fits);
        assert.deepEqual(v,apply({...t,y:test[test.length-1-j].y},replay[use].fits));
        out[key].push({...t,...v,prior:base.values.joint});
      }
    }
    proof.push({k,...each(keys,key=>fitted[key].proof)});
  }
  for(const key of keys){
    out[key].sort((a,b)=>a.i-b.i);
    assert.equal(out[key].length,archive.held.length);
    assert(out[key].every((r,i)=>r.i===i));
  }
  out.pace.forEach((r,i)=>{if(!r.clock)assert.deepEqual(r.values,out.plain[i].values);});
  return {out,proof};
}

export function reassign(rows,k){
  const blocks=new Map();
  for(const t of rows){
    const id=[t.fold,t.clock,display(t.R),...t.feasible].join('/');
    assert(t.feasible.includes(display(t.values[k])));
    if(!blocks.has(id))blocks.set(id,[]);
    blocks.get(id).push(t);
  }
  const totals=each([...bands,'general'],()=>({n:0,changed:0,variable:0,movableChanged:0,
    actual:0,expected:0,harm:0,expectedHarm:0}));
  for(const group of blocks.values()){
    const hist=new Map();
    for(const t of group){
      const value=display(t.values[k]);
      hist.set(value,(hist.get(value)??0)+1);
    }
    for(const t of group){
      const start=display(t.R),end=display(t.values[k]);
      const gain=x=>abs(start-t.y)-abs(x-t.y);
      const harm=x=>start<=t.y?Math.max(0,start-x):0;
      let expected=0,expectedHarm=0;
      for(const [x,n] of hist){
        assert(t.feasible.includes(x));
        expected+=n*gain(x)/group.length;
        expectedHarm+=n*harm(x)/group.length;
      }
      for(const b of [band(t.y),'general']){
        const v=totals[b];
        v.n++;v.changed+=Number(start!==end);v.variable+=Number(hist.size>1);
        v.movableChanged+=Number(hist.size>1&&start!==end);
        v.actual+=gain(end);v.expected+=expected;v.harm+=harm(end);v.expectedHarm+=expectedHarm;
      }
    }
  }
  for(const t of Object.values(totals))if(t.n){
    t.actual/=t.n;t.expected/=t.n;t.extra=t.actual-t.expected;t.supported=t.movableChanged>=100;
  }
  return totals;
}

function score(rows,key,arm,prior,base){
  const values=rows.map(t=>({...t,value:t.values[arm]}));
  return each(['grid','raw'],s=>{
    const grid=s==='grid';
    const table=each(Object.keys(groups),g=>{
      const set=values.filter(t=>groups[g].includes(band(t.y)));
      const {required,n}=prior[s].groups[g];
      assert.equal(n,set.length);
      const fromB=metrics(set,'value','full',grid);
      const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
      const fromJoint=metrics(set.map(t=>({...t,B:t.prior})),'value','full',grid);
      const fromNeutral=metrics(set.map(t=>({...t,B:t.values.neutral})),'value','full',grid);
      const d=decompose(set,grid),both=decompose(set.filter(t=>t.both),grid,n);
      near(d.up.gain+d.down.gain,fromR.gain);
      near(fromB.gain-base.analysis[key].variants.joint[s].table[g].fromB.gain,fromJoint.gain);
      assert.equal(d.inherited+d.added,fromB.further);
      assert.equal(d.inherited+d.removed,prior[s].groups[g].changes[key].full.further);
      return {n,required,fromB,fromR,fromJoint,fromNeutral,d,both};
    });
    return {table,checks:checks(table)};
  });
}

export function report(archive,prior,base,original,combined){
  const ref=previous(archive,prior,base,original);
  assert.equal(hash(json(ref)),combined);
  const earlier=nested(archive),joint=fit(archive,earlier.out);
  assert.equal(digest(joint.out),ref.forecasts);
  assert.deepEqual(joint.proof,ref.proof);
  const {out,proof}=learn(archive,joint.out);
  const analysis=each(keys,key=>{
    const rows=out[key];
    const variants=each([...rules,...sides],k=>score(rows,key,k,prior,ref));
    const matched=each(['cost','neutral'],k=>reassign(rows,k));
    for(const [k,v] of Object.entries(matched))for(const [g,t] of Object.entries(v)){
      const m=variants[k].grid.table[g].fromR;
      near(t.actual,m.gain);assert.equal(t.changed,m.changed);
    }
    const C=rows.map(t=>display(t.values.neutral)),R=rows.map(t=>display(t.values.cost));
    const limits=paired({C,R,O:R,S:C},rows.map(t=>t.y));
    const intervals=each(Object.keys(groups),g=>{
      near(limits[g].total.mean,variants.cost.grid.table[g].fromNeutral.gain);
      return limits[g].total;
    });
    const pass=!ref.sparse.length&&Object.values(variants.cost).every(({checks:c})=>
      c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
    return {variants,matched,intervals,pass};
  });
  return {proof,forecasts:digest(out),analysis,sparse:ref.sparse};
}
