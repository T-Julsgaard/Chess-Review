import assert from 'node:assert/strict';
import {each,signs} from './comparison.mjs';

const states=[...signs,'thin','imbalance','mixed','tie','weak'];
const count=(a,fn)=>a.filter(fn).length;
const sum=(a,fn)=>a.reduce((s,p)=>s+fn(p),0);
const ratio=(s,n)=>n?s/n:null;
const other=sign=>signs.find(k=>k!==sign);
const target=id=>id%3===2;

function overlap(rows,left,right) {
  let a=0,b=0,both=0,anyPlayer=0,bothPlayer=0,atTarget=0,commonTarget=0;
  for(const p of rows){
    const l=left(p),r=right(p),set=new Set(r);
    const shared=l.filter(id=>set.has(id));
    a+=l.length;b+=r.length;both+=shared.length;
    if(l.length||r.length)anyPlayer++;
    if(shared.length)bothPlayer++;
    if(l.some(target)||r.some(target))atTarget++;
    if(shared.some(target))commonTarget++;
  }
  return {a,b,both,union:a+b-both,jaccard:ratio(both,a+b-both),anyPlayer,bothPlayer,atTarget,commonTarget};
}

function direction(rows,key,sign,peer) {
  const view=p=>p.reviews[key],active=rows.filter(p=>view(p).current===sign);
  const rotate=sum(rows,p=>count(view(p).rotations,s=>s===sign));
  const n=active.length,expected=ratio(rotate,3*rows.length);
  const same=count(active,p=>p.legal===sign),opposite=count(active,p=>p.legal===other(sign));
  const sets=['incidents','dual','pivotal'],get=p=>view(p).pivotal;
  const out={n,rate:ratio(n,rows.length),rotatedCalls:rotate,expected,
    observedMinusRotation:ratio(3*n-rotate,3*rows.length),
    legal:{same,opposite,unresolved:n-same-opposite,net:ratio(same-opposite,n)},
    sensitivity:{none:count(active,p=>!get(p).length),one:count(active,p=>get(p).length===1),
      many:count(active,p=>get(p).length>1),target:count(active,p=>get(p).some(target)),
      prior:count(active,p=>get(p).some(id=>!target(id))),
      legalOverlap:each(sets,k=>overlap(active,p=>view(p)[k],p=>p.adverse))}};
  if(peer){
    const dest=p=>p.reviews[peer].current;
    const shared=active.filter(p=>dest(p)===sign),flips=count(active,p=>dest(p)===other(sign));
    out.transfer={same:shared.length,opposite:flips,unconfirmed:n-shared.length-flips,
      retention:ratio(shared.length,n),
      sharedOverlap:each(sets,k=>overlap(shared,p=>view(p)[k],p=>p.reviews[peer][k]))};
  }
  return out;
}

function table(rows,builds) {
  return {players:rows.length,...each(builds,key=>{
    const current=p=>p.reviews[key].current,one=p=>p.reviews[key].one;
    const single=[0,1].map(i=>({
      fewer:count(rows,p=>one(p)[i]==='fewer'),more:count(rows,p=>one(p)[i]==='more'),
      extra:count(rows,p=>signs.includes(one(p)[i])&&!signs.includes(current(p)))
    }));
    const counts=each(states,s=>count(rows,p=>current(p)===s));
    assert.equal(sum(states,s=>counts[s]),rows.length);
    return {counts,single,conflicting:count(rows,p=>one(p).every(s=>signs.includes(s))&&one(p)[0]!==one(p)[1]),
      ...each(signs,s=>direction(rows,key,s,builds.find(k=>k!==key)))};
  })};
}

// Identical player draws for both signs, all measurements and both reviewers.
// Each per-player row contains a numerator and 0/1 denominator for each ratio.
function intervals(rows,builds){
  const n=rows.length,reps=5000,metrics=[];
  for(const k of builds)for(const sign of signs){
    const peer=builds.find(b=>b!==k),on=p=>p.reviews[k].current===sign;
    const call=(name,num,den=()=>true)=>metrics.push({key:k+'.'+sign+'.'+name,num,den});
    call('rate',p=>Number(on(p)));
    call('observedMinusRotation',p=>Number(on(p))-count(p.reviews[k].rotations,x=>x===sign)/3);
    call('net',p=>Number(p.legal===sign)-Number(p.legal===other(sign)),on);
    if(peer)call('retention',p=>Number(p.reviews[peer].current===sign),on);
  }
  const stride=2*metrics.length,values=new Float64Array(n*stride),totals=new Float64Array(stride);
  for(const [j,m] of metrics.entries()){
    m.samples=[];m.n=0;
    for(const [i,p] of rows.entries())if(m.den(p)){
      values[i*stride+j*2]=m.num(p);
      values[i*stride+j*2+1]=1;
      m.n++;
    }
  }
  let seed=384;
  if(n>=40)for(let b=0;b<reps;b++){
    totals.fill(0);
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const offset=Math.floor(seed/2**32*n)*stride;
      for(let j=0;j<stride;j++)totals[j]+=values[offset+j];
    }
    for(let j=0;j<metrics.length;j++){
      const d=totals[2*j+1];
      if(d)metrics[j].samples.push(totals[2*j]/d);
    }
  }
  return Object.fromEntries(metrics.map(({key,samples,n})=>{
    samples.sort((a,b)=>a-b);
    const lo=samples[124],hi=samples[4874];
    return [key,{denominator:n,ci:n>=40&&samples.length===reps&&hi-lo>1e-12?[lo,hi]:null}];
  }));
}

export function screens(primary,ci,builds){
  const checks={};
  for(const k of builds)for(const sign of signs){
    const prefix=k+'.'+sign+'.',d=primary[k][sign],limit=name=>ci[prefix+name].ci?.[0];
    checks[prefix+'emitters']=d.n>=40?true:null;
    if(builds.length===2){
      const t=d.transfer;
      checks[prefix+'retention']=d.n?t.retention>=.70:null;
      checks[prefix+'lower']=limit('retention')==null?null:limit('retention')>.50;
      checks[prefix+'noFlips']=d.n?t.opposite===0:null;
    }else{
      checks[prefix+'directed']=d.legal.same+d.legal.opposite>=40?true:null;
      checks[prefix+'lower']=limit('net')==null?null:limit('net')>0;
    }
  }
  const unresolved=Object.keys(checks).filter(k=>checks[k]==null);
  const failed=Object.keys(checks).filter(k=>checks[k]===false);
  return {pass:!unresolved.length&&!failed.length,unresolved,failed,checks};
}

export function report(players,task){
  assert(['transfer','legal'].includes(task));
  const builds=task==='transfer'?['nodes18','nodes19']:['nodes19'];
  for(const p of players){
    assert(Number.isFinite(p.y)&&p.y>=0&&p.y<2500);
    assert.deepEqual(Object.keys(p.reviews).sort(),builds);
    for(const k of builds)assert.equal(p.reviews[k].rotations[2],p.reviews[k].current);
  }
  const general=players.filter(p=>p.general),primary=general.filter(p=>p.y<2000);
  const groups={primary,general,same:primary.filter(p=>p.same),short:primary.filter(p=>p.short)};
  for(const [key,a,b] of [['below',0,800],['lower',800,1000],['midLow',1000,1400],['midHigh',1400,1800],['upper',1800,2000],['high',2000,2500]]){
    const band=p=>p.y>=a&&p.y<b;
    groups[key]=general.filter(band);
    if(a<800||task==='transfer'&&a<1800)groups['expanded_'+key]=players.filter(band);
  }
  const tables=each(Object.keys(groups),k=>table(groups[k],builds));
  const ci=intervals(primary,builds);
  return {groups:tables,intervals:ci,screen:screens(tables.primary,ci,builds)};
}
