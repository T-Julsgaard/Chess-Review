import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';

const settings={kind:'boost',rounds:240,depth:4,clock:false};
const thresholds=[800,1000];
const varying=['base','shipped','second','third','steady','repeatErrors','errorRate','longest','recoveries','after'];
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const sum=(a,f)=>a.reduce((x,y)=>x+y.weight*f(y),0);
const vector=(games,key)=>games.map(g=>g[key]);

// Group *before* extracting any labels. No E315 direct prediction is
// supplied to the trainable models because D017 helped fit that tree.
export function features(games){
  assert.equal(games.length,3);
  const single=vector(games,'rich'),tactics=vector(games,'tactics');
  for(const [a,source] of [[single,false],[tactics,true]]){
    const keys=Object.keys(a[0]);
    assert(keys.length>0&&keys.every(k=>k.startsWith('tactic_')===source));
    assert(keys.every(k=>!/rating|target|opponent|player|split|result|outcome|direct|clock|weight/i.test(k)));
    for(const g of a){
      assert.deepEqual(Object.keys(g),keys);
      assert(Object.values(g).every(Number.isFinite));
    }
  }
  const combine=a=>Object.fromEntries(Object.keys(a[0]).map(k=>[k,mean(vector(a,k))]));
  const plain=combine(single);
  for(const k of varying){
    const x=vector(single,k);
    assert(x.every(Number.isFinite));
    plain['span_'+k]=Math.max(...x)-Math.min(...x);
  }
  const rich={...plain,...combine(tactics)};
  for(const k of Object.keys(tactics[0])){
    const x=vector(tactics,k);
    rich['count_'+k]=x.filter(v=>v>0).length;
    rich['peak_'+k]=Math.max(...x);
  }
  return {plain,rich,single,singleRich:single.map((v,i)=>({...v,...tactics[i]}))};
}

export function group(games){
  const first=games[0];
  assert(games.every(g=>g.focal===first.focal&&g.role===first.role&&g.weight===first.weight&&
    g.sample===first.sample&&g.y>0&&g.y<2500));
  assert(new Set(vector(games,'opponent')).size===3);
  assert(games.every((g,i)=>!i||g.at>games[i-1].at));
  return {y:first.y,role:first.role,sample:first.sample,weight:first.weight,
    base:mean(vector(games,'direct')),shipped:mean(games.map(g=>g.rich.shipped)),x:features(games)};
}

const sigmoid=z=>1/(1+Math.exp(-z));
function logit(p){
  const v=Math.max(.005,Math.min(.995,p));
  return Math.log(v/(1-v));
}
export function ordered(a,b){
  assert([a,b].every(v=>v>=0&&v<=1));
  return a>b?[(a+b)/2,(a+b)/2]:[a,b];
}
const isCal=r=>r.role==='cal'&&r.sample==='general'&&Number.isFinite(r.weight)&&r.weight>=1&&Number.isFinite(r.y);
export function probabilityMap(rows,t){
  assert(rows.length&&rows.every(isCal)&&thresholds.includes(t));
  const evidence=rows.map(({y,weight,raw})=>[logit(raw),Number(y<t),weight]);
  const total=sum(rows,()=>1);
  // A half success and a half failure at logit zero keep the
  // intercept finite. Minimize weighted logistic loss with slope
  // penalty .001*(slope-1)^2, subject to nonnegative slope.
  const penalty=.002*total;
  function profile(slope){
    let lo=-32-6*slope,hi=-lo;
    for(let i=0;i<55;i++){
      const b=(hi+lo)/2;
      let d=sigmoid(b)-.5;
      for(const [x,y,w] of evidence)d+=w*(sigmoid(b+slope*x)-y);
      assert(Number.isFinite(d));
      if(d<0)lo=b;
      else hi=b;
    }
    const intercept=(lo+hi)/2;
    let derivative=penalty*(slope-1);
    for(const [x,y,w] of evidence)derivative+=w*x*(sigmoid(intercept+slope*x)-y);
    return {intercept,derivative};
  }
  let lo=0,hi=1;
  while(profile(hi).derivative<0){hi*=2;assert(hi<=4096)}
  for(let i=0;i<48;i++){
    const m=(lo+hi)/2;
    if(profile(m).derivative<0)lo=m;
    else hi=m;
  }
  const slope=lo,{intercept}=profile(slope);
  return {intercept,slope};
}
export function affine(rows){
  assert(rows.length&&rows.every(isCal));
  const n=sum(rows,()=>1),x=sum(rows,r=>r.raw)/n,y=sum(rows,r=>r.y)/n;
  const variance=sum(rows,r=>(r.raw-x)**2);
  const slope=variance?Math.max(0,sum(rows,r=>(r.raw-x)*(r.y-y))/variance):0;
  assert(Number.isFinite(x+y+slope));
  return {slope,intercept:y-slope*x};
}
const points=['plain','rich','single','singleRich'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const predict=(tree,rich)=>estimate(tree,{rich});
const point=(tree,x)=>Array.isArray(x)?mean(x.map(g=>predict(tree,g))):predict(tree,x);

export function train(fit,cal){
  assert(fit.length&&fit.every(r=>r.role==='fit'&&r.weight===1));
  assert(cal.length&&cal.every(isCal));
  function build(key,label){
    return fitMoves(fit.flatMap(r=>[r.x[key]].flat().map(rich=>({
      split:'train',ratingTarget:label(r.y),rich
    }))),settings);
  }
  const trees=each(points,k=>build(k,Number));
  const maps=each([...points,'base'],k=>affine(cal.map(r=>({...r,
    raw:k==='base'?r.base:point(trees[k],r.x[k])}))));
  const classifiers=thresholds.map(t=>{
    const tree=build('rich',y=>y<t?100:0);
    const map=probabilityMap(cal.map(r=>({...r,raw:predict(tree,r.x.rich)/100})),t);
    return {tree,map};
  });
  return {trees,maps,classifiers};
}
export function infer({trees,maps,classifiers},x,base){
  const raw={base,...each(points,k=>point(trees[k],x[k]))};
  const scaled=each(Object.keys(raw),k=>maps[k].intercept+maps[k].slope*raw[k]);
  const p=classifiers.map(({tree,map})=>sigmoid(map.intercept+map.slope*logit(predict(tree,x.rich)/100)));
  const [p800,p1000]=ordered(...p);
  return {raw,scaled,p800,p1000,repaired:p[0]>p[1]};
}
