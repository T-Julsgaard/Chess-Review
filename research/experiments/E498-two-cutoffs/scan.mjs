import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {nested,extract,examples as lateExamples,columns as lateColumns} from '../E493-step-benefit/steps.mjs';
import {fit,path,examples,columns,report as previous} from '../E497-joint-steps/joint.mjs';

const keys=['plain','pace'],abs=Math.abs;
const empty=()=>new Float64Array(9);
const add=(a,b)=>{for(let k=0;k<9;k++)a[k]+=b[k];};
const enough=(a,b)=>a>=b-1e-7;
const desc=(a,b)=>b-a;
const ordered=set=>[...set].sort(desc);

export function safe(t,value){
  return [t.B,t.R].every(v=>!(value<v&&v<=t.y)&&
    !(display(value)<display(v)&&(display(v)<=t.y||display(v)===display(t.y))));
}

export function change(t,a,b){
  const v=empty(),i=bands.indexOf(band(t.y));
  assert(i>=0);
  if(i<4){
    v[i]=abs(display(a)-t.y)-abs(display(b)-t.y);
    v[i+4]=abs(a-t.y)-abs(b-t.y);
  }
  v[8]=Number(!safe(t,b))-Number(!safe(t,a));
  return v;
}

export function points(rows,early,late){
  const v=empty();
  for(const t of rows){
    let value=t.top;
    for(const step of t.steps){
      if(step.a<=early||step.b<=late)break;
      value=step.value;
    }
    const metrics=change(t,t.y<1000?t.B:t.R,value);
    metrics[8]=Number(!safe(t,value));
    add(v,metrics);
  }
  return v;
}

function prepare(rows){
  const A=new Set(),B=new Set();
  for(const r of rows)for(const {a,b} of r.steps){
    if(Number.isFinite(a))A.add(a);
    if(Number.isFinite(b))B.add(b);
  }
  const first=ordered(A),second=ordered(B);
  const x=new Map(first.map((a,i)=>[a,i+1])),y=new Map(second.map((b,i)=>[b,i+1]));
  x.set(Infinity,0);y.set(Infinity,0);
  const events=Array.from({length:x.size},()=>[]);
  for(const r of rows){
    const base=change(r,r.y<1000?r.B:r.R,r.top);
    assert(safe(r,r.top));
    base[8]=0;
    events[0].push({j:0,v:base});
    let prev=r.top;
    for(const {a,b,value} of r.steps){
      assert(value<prev&&x.has(a)&&y.has(b));
      const v=change(r,prev,value);
      assert(v[8]>=0);
      events[x.get(a)].push({j:y.get(b),v});
      prev=value;
    }
  }
  return {first,second,events};
}

export function sweep(rows,visit){
  const {first,second,events}=prepare(rows);
  const columns=Array.from({length:second.length+1},empty);
  for(const [i,changes] of events.entries()){
    for(const {j,v} of changes)add(columns[j],v);
    const v=empty();
    for(let j=0;j<columns.length;j++){
      add(v,columns[j]);
      visit(v,first[i]??-Infinity,second[j]??-Infinity);
    }
  }
  return {early:first.length+1,late:second.length+1};
}

export function scan(rows,targets){
  const count={cells:0,beginners:0,intermediate:0,means:0,protected:0,protectedMeans:0};
  const best={minBeginner:null,minJoint:null,intermediate:[null,null],safe:[null,null]};
  const n=rows.filter(t=>band(t.y)==='lower').length;
  assert(n>0);
  const zero=points(rows,0,0);
  let minFirst=Infinity,minSecond=Infinity;
  for(const r of rows)for(const {a,b} of r.steps){
    if(a>0)minFirst=Math.min(a,minFirst);
    if(b>0)minSecond=Math.min(b,minSecond);
  }
  let checked=0;
  const bounds=sweep(rows,(v,a,b)=>{
    count.cells++;
    const low=enough(v[0],targets[0])&&enough(v[1],targets[1])&&enough(v[4],targets[4])&&enough(v[5],targets[5]);
    const mid=enough(v[2],0)&&enough(v[3],0)&&enough(v[6],0)&&enough(v[7],0);
    const bad=v[8];
    if(low){
      count.beginners++;
      if(best.minBeginner===null||bad<best.minBeginner)best.minBeginner=bad;
      if(mid){
        count.means++;
        if(best.minJoint===null||bad<best.minJoint)best.minJoint=bad;
        if(!bad)count.protectedMeans++;
      }
    }
    if(mid){
      count.intermediate++;
      update(best.intermediate,v);
    }
    if(!bad){
      count.protected++;
      update(best.safe,v);
    }
    if(!checked&&a<minFirst&&b<minSecond){
      for(let i=0;i<9;i++)assert(Math.abs(zero[i]-v[i])<1e-7);
      checked++;
    }
  });
  function update(z,v){
    if(z[0]===null||v[1]>z[0])z[0]=v[1];
    if(z[1]===null||v[5]>z[1])z[1]=v[5];
  }
  for(const k of ['intermediate','safe'])best[k]=best[k].map(v=>v===null?null:v/n);
  assert.equal(checked,1);
  assert.equal(count.cells,bounds.early*bounds.late);
  return {bounds,count,best,originalUnsafe:zero[8]};
}

function models(pool,kind){
  const rules=kind==='early'?['joint','equal','unpenalized']:['full','boundary','equal','simple'];
  const build=kind==='early'?examples:lateExamples;
  const counts=each(bands,b=>sum(pool,r=>Number(band(r.y)===b)));
  return each(rules,k=>{
    const train=pool.flatMap(r=>build(r,k,k==='equal'?1:.5+pool.length/(12*counts[band(r.y)])));
    return solve(train,train[0].x.length);
  });
}

export function line(t,first,second){
  const p=path(t),steps=[];
  let a=Infinity,b=Infinity;
  for(let j=0;j+1<p.length;j++){
    a=Math.min(a,first(columns(t,p,j)));
    assert(Number.isFinite(a));
    steps.push({a,b,value:p[j+1]});
  }
  for(let j=0;j<t.n;j++){
    b=Math.min(b,second(lateColumns(t,j,'full')));
    assert(Number.isFinite(b));
    const value=j+1===t.n?t.H:t.R+(t.H-t.R)*((j+1)/t.n);
    assert.equal(display(value),display(t.R)-50*(j+1));
    steps.push({a,b,value});
  }
  return {B:t.B,R:t.R,y:t.y,top:p[0],steps};
}

function rebuild(archive,earlier,joint){
  const out=each(keys,()=>[]);
  for(let k=0;k<5;k++){
    const sets=each(keys,key=>archive.held.map((_,i)=>extract(archive,i,key,k)));
    const fits=each(keys,key=>{
      const pool=sets[key].filter(t=>t.clock&&t.fold!==k);
      const early=models(pool,'early'),late=models(pool,'late');
      assert.equal(digest(early),joint.proof[k][key].models);
      assert.equal(digest(late),earlier.proof[k].summary[key].model);
      return {early:early.joint,late:late.full};
    });
    for(const key of keys)for(const t of sets[key]){
      if(t.fold!==k)continue;
      const use=fits[t.clock?key:'plain'];
      const row=line(t,x=>predict(use.early,x),x=>predict(use.late,x));
      const accepted=row.steps.filter(v=>v.a>0&&v.b>0);
      assert.equal(accepted.at(-1)?.value??row.top,joint.out[key][t.i].values.joint);
      out[key].push(row);
    }
  }
  return out;
}

export function report(archive,prior,base,original,combined){
  const ref=previous(archive,prior,base,original);
  assert.equal(hash(json(ref)),combined);
  const earlier=nested(archive),joint=fit(archive,earlier.out);
  assert.equal(digest(joint.out),ref.forecasts);
  assert.deepEqual(joint.proof,ref.proof);
  const paths=rebuild(archive,earlier,joint);
  const targets=['grid','raw'].flatMap(s=>bands.slice(0,4).map(b=>{
    const t=prior[s].groups[b];
    return t.required*t.n;
  }));
  const analysis=each(keys,key=>{
    assert.equal(paths[key].length,10000);
    return scan(paths[key],targets);
  });
  return {analysis,paths:digest(paths),targets};
}
