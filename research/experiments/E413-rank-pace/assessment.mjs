import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,exchange,paired,near} from '../E386-order-scale/order.mjs';
import {contrast,sequence,optimum} from '../E401-history-order/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {prepare} from '../E410-pace-ranges/ranges.mjs';
import {solve,predict} from './ridge.mjs';

const beginners=bands.slice(0,2),middle=bands.slice(2,4);
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);
const sorted=x=>x.slice().sort((a,b)=>a-b);
const models=['plain','pace'];

export function ranks(values){
  const ordered=sorted(values),rank=new Map();
  for(let i=0;i<values.length;){
    let j=i+1;
    while(j<ordered.length&&ordered[j]===ordered[i])j++;
    rank.set(ordered[i],(i+j)/(2*ordered.length));
    i=j;
  }
  return values.map(v=>rank.get(v));
}

export function fit(rows,k,d=190){
  const training=rows.filter(r=>r.fold!==k&&r.timing);
  const held=rows.filter(r=>r.fold===k);
  const cells=new Set(training.map(r=>r.cell));
  assert(held.length&&held.every(r=>!cells.has(r.cell)));
  const targets=ranks(training.map(r=>r.y));
  const entries=training.map((r,j)=>({x:r.x.concat(r.timing),target:targets[j]}));
  const plain=solve(entries,d),pace=solve(entries,d+12);
  near(plain.intercept,.5);near(pace.intercept,.5);
  const predictions=held.map(({x,timing,i})=>{
    const a=predict(plain,x);
    return {i,plain:a,pace:timing?predict(pace,x.concat(timing)):a};
  });
  return {predictions,proof:{k,n:training.length,test:held.length,
    plain:digest(plain),pace:digest(pace),forecasts:digest(predictions)}};
}

export function bound(rows,key,objective,cap){
  const table=sequence(rows.map(r=>({B:r.B,y:r.y,H:r[key]})),cap,objective);
  const required=sum(objective,b=>Math.max(0,sum(rows.filter(r=>band(r.y)===b),
    r=>Math.abs(display(r.B)-r.y)-Math.abs(display(r.H)-r.y)))/2);
  const free=optimum(table,0),safe=optimum(table);
  assert(free>=safe);
  const curve=[];
  let last=free;
  for(let p=1;p<=65536;p*=2){
    const value=optimum(table,p);
    assert(value>=safe&&value<=last&&Number.isSafeInteger(value));
    curve.push({p,value,minimum:Math.max(0,Math.ceil((required-value)/p))});
    last=value;
  }
  return {required,safe,free,levels:table.levels,curve,minimum:Math.max(...curve.map(r=>r.minimum))};
}

function limits(rows,key,cap){
  const targets={...each(beginners,b=>bound(rows,key,[b],cap)),both:bound(rows,key,beginners,cap)};
  return {targets,minimum:Math.max(...Object.values(targets).map(t=>t.minimum))};
}

export function assess(rows,ordered,grid,reps=5000){
  const project=grid?display:x=>x;
  const y=rows.map(r=>r.y),B=rows.map(r=>project(r.B));
  const plain=ordered.plain.map(project),pace=ordered.pace.map(project);
  const totals=(a,b)=>paired({C:a,R:b,O:b,S:a},y,reps);
  const deltas={plain:totals(B,plain),pace:totals(B,pace),added:totals(plain,pace)};
  const groupsOut=each(Object.keys(groups),g=>{
    const ids=rows.map((_,i)=>i).filter(i=>groups[g].includes(band(y[i])));
    const n=ids.length;
    if(!n)return {n};
    const error=v=>sum(ids,i=>Math.abs(v[i]-y[i]))/n;
    const start=error(B),history=error(rows.map(r=>project(r.H)));
    const output=each(models,key=>{
      const v=key==='plain'?plain:pace;
      const cuts=ids.filter(i=>v[i]<B[i]),mae=error(v);
      near(start-mae,deltas[key][g].total.mean);
      return {mae,gain:deltas[key][g].total,cuts:cuts.length,further:cuts.filter(i=>B[i]<=y[i]).length,
        tie:grid?cuts.filter(i=>B[i]===display(y[i])).length:null};
    });
    near(output.plain.mae-output.pace.mae,deltas.added[g].total.mean);
    return {n,start,history,required:Math.max(0,(start-history)/2),...output,added:deltas.added[g].total};
  });
  const retained=beginners.every(b=>groupsOut[b].pace.gain.mean>0&&groupsOut[b].pace.gain.mean>=groupsOut[b].required);
  const losses=[...middle,'upper','under2000','general'].filter(b=>groupsOut[b].pace.gain.mean<0);
  const unsafe=!!(groupsOut.general.pace.further||groupsOut.general.pace.tie);
  return {groups:groupsOut,retained,losses,unsafe};
}

export function report(people,cache,prior){
  const prepared=prepare(people,cache);
  assert.equal(digest(prepared.rows),prior.input);
  const rows=people.map((r,j)=>({...r,timing:prepared.rows[j].extra?.slice(-12)??null}));
  const fits=[0,1,2,3,4].map(k=>{
    const result=fit(rows,k),labels=rows.filter(r=>r.fold===k).map(r=>r.y);
    const changed=rows.map(r=>r.fold===k?{...r,y:labels.pop()}:r);
    assert(changed.some((r,i)=>r.y!==rows[i].y));
    assert.deepEqual(fit(changed,k),result);
    return result;
  });
  const map=new Map(fits.flatMap(f=>f.predictions.map(r=>[r.i,r])));
  assert.equal(map.size,10000);
  const data=rows.map(({i,B,H,y,fold})=>({B,H,y,fold,...map.get(i)}));
  const select=(key,b)=>data.filter(r=>band(r.y)===b).map(r=>({B:r[key],H:r.pace}));
  const comparisons=each(['B','plain'],key=>each(beginners,a=>each(middle,b=>contrast(select(key,a),select(key,b)))));
  const broad=Object.values(comparisons).every(c=>beginners.every(a=>middle.every(b=>c[a][b].lower>0)));
  const list=k=>data.map(r=>r[k]);
  const ordered=each(models,k=>{
    const v=exchange(list('B'),list(k),list('fold')).O;
    assert.deepEqual(sorted(v.map(display)),sorted(list('B').map(display)));
    return v;
  });
  const raw=assess(data,ordered,false),grid=assess(data,ordered,true);
  const sparse=bands.filter(b=>grid.groups[b].n<100);
  const pass=broad&&!sparse.length&&[raw,grid].every(s=>s.retained&&!s.losses.length&&!s.unsafe);
  return {input:prior.input,proof:fits.map(f=>f.proof),scores:digest(data),matched:digest(ordered),
    comparisons,broad,raw,grid,sparse,pass,
    limits:each(models,key=>({replacement:limits(data,key,false),cap:limits(data,key,true)}))};
}
