import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E324-peer-visibility/metrics.mjs';

export function projector(tree){
  assert(tree.source==='rich'&&tree.names.includes('second')&&!tree.linear);
  assert(!Object.keys(tree.impute).length);
  const cuts=new Set([1]);
  function visit(node){
    if(!node.name)return;
    if(node.name==='second'){
      assert(Number.isFinite(node.cut)&&node.cut>=0&&node.cut<=1);
      cuts.add(node.cut);
    }
    visit(node.left);visit(node.right);
  }
  tree.trees.forEach(visit);
  const end=[...cuts].sort((a,b)=>a-b);
  function project(rich){
    const s=rich.second;
    assert(Number.isFinite(s)&&s>=0&&s<=1);
    const i=end.findIndex(x=>s<=x);
    const values=end.map(second=>estimate(tree,{rich:{...rich,second}}));
    assert.equal(values[i],estimate(tree,{rich}));
    const upper=Math.max(...values.slice(i)),lower=Math.min(...values.slice(0,i+1));
    assert(lower<=values[i]&&values[i]<=upper&&Number.isFinite(upper-lower));
    return {upper,midpoint:lower+(upper-lower)/2};
  }
  return Object.assign(project,{intervals:end.length});
}

const each=(list,fn)=>Object.fromEntries(list.map(k=>[k,fn(k)]));
const methods=['direct','shipped','upper','midpoint'];
const scales={raw:x=>x,shown:display};
const bands=['below','lower','midLow','midHigh','upper','high'];
const sum=(list,f)=>list.reduce((s,r)=>s+r.w*f(r),0);
const mass=list=>sum(list,()=>1);
const avg=(list,f)=>list.length?sum(list,f)/mass(list):null;
const count=(rows,p)=>({n:rows.filter(p).length,rate:avg(rows,r=>Number(p(r)))});

export function compare(rows,method,scale,paired){
  const before=r=>scale(r.before[method]),base=r=>scale(r.before.direct);
  const diff=r=>before(r)-base(r);
  const error=r=>Math.abs(before(r)-r.y);
  const gain=r=>Math.abs(base(r)-r.y)-error(r);
  const changed=rows.filter(r=>r.after);
  const delta=r=>scale(r.after[method])-before(r);
  const old=r=>scale(r.after.direct)-base(r);
  const improvement=r=>Number(old(r)<0)-Number(delta(r)<0);
  const strength={
    mae:avg(rows,error),gain:interval(rows,gain),size:avg(rows,r=>Math.abs(diff(r))),
    up:count(rows,r=>diff(r)>0),down:count(rows,r=>diff(r)<0),
    further:count(rows,r=>diff(r)<0&&base(r)<=scale(r.y)),
    wrongRaise:count(rows,r=>diff(r)>0&&base(r)>=scale(r.y)),
    hurt:count(rows,r=>gain(r)<0),hurt100:count(rows,r=>gain(r)<=-100)
  };
  const response={
    old:count(changed,r=>old(r)<0),repaired:count(changed,r=>old(r)<0&&delta(r)>=0),
    introduced:count(changed,r=>old(r)>=0&&delta(r)<0),down:count(changed,r=>delta(r)<0),
    severe:count(changed,r=>delta(r)<=-100),newSevere:count(changed,r=>old(r)>-100&&delta(r)<=-100),
    up:count(changed,r=>delta(r)>0),tied:count(changed,r=>delta(r)===0),
    reduction:paired?interval(changed,improvement):{point:avg(changed,improvement)}
  };
  assert.equal(response.old.n-response.repaired.n+response.introduced.n,response.down.n);
  assert.equal(response.up.n+response.tied.n+response.down.n,changed.length);
  return {strength,response};
}

export function report(list){
  for(const r of list){
    for(const x of [r.before,r.after].filter(Boolean)){
      assert(methods.every(k=>Number.isFinite(x[k])));
      assert(x.upper>=x.direct);
    }
  }
  const group=(a,paired=false)=>({n:a.length,eligible:a.filter(r=>r.after).length,
    ...each(Object.keys(scales),s=>each(methods,k=>compare(a,k,scales[s],paired)))});
  const groups={general:group(list),under2000:group(list.filter(r=>r.y<2000),true),
    ...each(bands,b=>group(list.filter(r=>r.band===b)))};
  const screen=each(Object.keys(scales),s=>{
    const ref=groups.under2000[s].direct.response,u=groups.under2000[s].upper.response;
    const losses=['general','under2000',...bands.slice(0,5)].filter(k=>{
      const g=groups[k][s].upper.strength.gain.point;
      return !Number.isFinite(g)||g<0;
    });
    const half=ref.down.n>0&&2*u.down.rate<=ref.down.rate,stable=!u.newSevere.n;
    const visible=s==='raw'||u.up.rate>=ref.up.rate;
    assert.equal(groups.general[s].upper.strength.down.n,0);
    return {half,stable,visible,losses,pass:half&&stable&&visible&&!losses.length};
  });
  return {groups,screen,pass:screen.raw.pass&&screen.shown.pass};
}
