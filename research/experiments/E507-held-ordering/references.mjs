import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {sum} from '../E415-direction-costs/direction.mjs';
import {decide} from '../E503-first-step-safety/safety.mjs';
import {dominates,project} from '../E504-monotone-safety/limits.mjs';
import {report as reproduce} from '../E506-group-sparsity/shuffle.mjs';

const names=['model','cell','blend','geometry','votes'];
const controls=names.slice(0,-1);
const count=(rows,f)=>sum(rows,t=>Number(f(t)));

export function split(t,base,inc){
  const cell=[display(t.B),display(t.H),base+'+'+inc].join(':');
  const bucket=id=>parseInt(hash(id+':'+cell).slice(0,8),16)%5;
  assert.equal(bucket('E404'),t.fold);
  return {cell,part:bucket('E507')};
}

export function records(cases,key,features){
  const people=cases[key].map(t=>{
    const f=project(t,key,features);
    const {cell,part}=split(t,...features[t.i].x.slice(7,9));
    const input={id:t.i,fold:t.fold,cell,part,group:f.cell,clock:t.clock,p:t.p,
      x:f.x.concat(-t.B,-t.R,t.R-t.H)};
    return {input,safe:t.safe,b:f.b,grid:f.grid,raw:f.raw};
  });
  assert.equal(people.length,new Set(people.map(t=>t.input.id)).size);
  return people;
}

export function votes(query,refs){
  const p=query.p,n=refs.length;
  assert(p>=0&&p<=1);
  let lower=0,upper=0,yes=0,no=0,ties=0,k=0;
  for(const {input:t,safe} of refs){
    assert(t.id!==query.id&&t.cell!==query.cell&&t.fold===query.fold&&t.part!==query.part);
    assert(t.group===query.group&&t.clock===query.clock);
    assert(typeof safe==='boolean'&&t.x.length===query.x.length);
    k+=Number(safe);
    const a=dominates(query,t,'all'),b=dominates(t,query,'all');
    if(a&&b)ties++;
    if(a){lower++;if(safe)yes++;}
    if(b){upper++;if(!safe)no++;}
  }
  const comparable=lower+upper-ties;
  assert(yes+no<=comparable&&comparable<=n);
  const cell=(1+k)/(2+n),blend=(8*p+k)/(8+n);
  const adjust=(y,z)=>(8*p+y)/(8+y+z);
  const scores={model:p,cell,blend,geometry:adjust(cell*lower,(1-cell)*upper),votes:adjust(yes,no)};
  assert(Object.values(scores).every(v=>v>=0&&v<=1));
  return {n,k,lower,upper,ties,comparable,yes,no,scores};
}

function buckets(rows,key){
  const result=new Map();
  for(const r of rows){
    const id=key(r.input);
    if(!result.has(id))result.set(id,[]);
    result.get(id).push(r);
  }
  return [...result.values()];
}

const cluster=t=>t.fold+'/'+t.group;
export function predict(rows){
  const output=[];
  for(const group of buckets(rows,cluster)){
    for(const fold of buckets(group,t=>t.part)){
      const holdout=new Set(fold.map(t=>t.input.id));
      const refs=group.filter(t=>!holdout.has(t.input.id)).map(({input,safe})=>({input,safe}));
      const q=fold.map(t=>t.input);
      const scores=q.map(t=>votes(t,refs));
      const copy=JSON.parse(JSON.stringify(refs));
      assert.deepEqual(scores,q.map(t=>votes(t,copy)));
      for(const [j,t] of fold.entries())output.push({...t,...scores[j]});
    }
  }
  assert.equal(rows.length,output.length);
  return output.sort((a,b)=>a.input.id-b.input.id);
}

const select=r=>decide(r.scores.votes);
export function matched(rows){
  const changes=new Map();
  const broad=t=>[t.fold,t.part,+t.clock].join('/');
  for(const cell of buckets(rows,broad)){
    const n=count(cell,select);
    for(const k of controls){
      cell.sort((a,b)=>b.scores[k]-a.scores[k]||a.input.id-b.input.id);
      for(const [i,t] of cell.entries()){
        if(!changes.has(t.input.id))changes.set(t.input.id,{votes:select(t)});
        changes.get(t.input.id)[k]=i<n;
      }
    }
  }
  for(const cell of buckets(rows,t=>cluster(t)+'/'+t.part)){
    const freq=count(cell,select)/cell.length;
    for(const t of cell)changes.get(t.input.id).random=freq;
  }
  const out=rows.map(t=>({...t,use:changes.get(t.input.id)}));
  for(const k of [...controls,'random'])near(sum(out,t=>Number(t.use[k])),count(out,select));
  return out;
}

const loss=(r,k)=>(Number(r.safe)-r.scores[k])**2;

export function paired(rows,fn,reps=5000){
  if(!rows.length)return null;
  const cells=buckets(rows,cluster).map(c=>[c.length,sum(c,fn)]);
  const mean=sum(rows,fn)/rows.length;
  assert(Number.isFinite(mean));
  if(cells.length<20||rows.length<100)return {mean,clusters:cells.length};
  let seed=507;
  const draws=Array.from({length:reps},()=>{
    let n=0,v=0;
    for(let i=0;i<cells.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const [m,s]=cells[Math.floor(cells.length*seed/4294967296)];
      n+=m;v+=s;
    }
    return v/n;
  }).sort((a,b)=>a-b);
  return {mean,clusters:cells.length,lo:draws[Math.floor(.025*reps)],hi:draws[Math.ceil(.975*reps)-1]};
}

function table(rows,detail){
  const n=rows.length;
  if(!n)return {n};
  const brier=each(names,k=>sum(rows,t=>loss(t,k))/n);
  const support={none:count(rows,t=>!t.n),incomparable:count(rows,t=>t.n&&!t.comparable),
    comparable:count(rows,t=>t.comparable>0),votes:count(rows,t=>t.yes+t.no>0),
    both:count(rows,t=>t.yes>0&&t.no>0),yesOnly:count(rows,t=>t.yes>0&&!t.no),
    changedWithoutComparison:count(rows,t=>!t.comparable&&select(t))};
  assert.equal(n,support.none+support.incomparable+support.comparable);
  const same=each([...names,'random'],k=>{
    const mass=f=>sum(rows,t=>Number(t.use[k])*Number(f(t)));
    return {n:mass(()=>1),unsafe:mass(t=>!t.safe),worse:mass(t=>t.grid.gain<0),
      further:mass(t=>t.grid.further),grid:mass(t=>t.grid.gain)/n,raw:mass(t=>t.raw.gain)/n};
  });
  const result={n,safe:count(rows,t=>t.safe),support,brier,same};
  if(detail){
    result.brierSaved=each(controls,k=>paired(rows,t=>loss(t,k)-loss(t,'votes')));
    result.gridSaved=each([...controls,'random'],k=>paired(rows,t=>
      (Number(t.use.votes)-Number(t.use[k]))*t.grid.gain));
  }
  return result;
}

export function report(cases,previous,features,archive,prior,direction,level,comparison){
  assert.deepEqual(reproduce(cases,previous,features,archive,prior,direction,level),comparison);
  const analysis=each(['plain','pace'],key=>{
    const rows=matched(predict(records(cases,key,features)));
    const ref=previous.analysis[key].groups.general;
    const general=table(rows,true);
    near(general.brier.model,ref.brier);
    assert.equal(general.n,ref.n);
    assert.equal(general.safe,ref.safe);
    const groups=each(bands.slice(0,4),b=>table(rows.filter(t=>t.b===bands.indexOf(b)),true));
    const folds=each([0,1,2,3,4],k=>table(rows.filter(t=>t.input.fold===k),false));
    const signal=['model','blend','geometry'].every(k=>general.brierSaved[k].lo>0)
      &&count(Object.values(folds),f=>f.brier.model>f.brier.votes)>=4;
    return {general,groups,folds,signal,forecasts:digest(rows.map(t=>[t.input.id,t.scores]))};
  });
  return {forecasts:comparison.forecasts,analysis};
}
