import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {grid} from '../E336-direction-risk/model.mjs';
import {predictors} from '../E344-persistent-errors/model.mjs';

const six=()=>Array(6).fill(0);
const h=e=>Math.abs(e)<=50?e*e/100:Math.abs(e)-25;
const slope=e=>Math.min(1,Math.max(-1,e/50));

export function training(rows){
  const n=six(),goal=six();
  let general=0;
  const items=rows.map(({role,sample,B,H,y})=>{
    assert(role==='fit'&&Number.isFinite(B)&&Number.isFinite(H)&&y>0&&y<2500);
    const group=[800,1000,1400,1800,2000].filter(t=>y>=t).length;
    const natural=sample==='general';
    assert(natural||group===0&&sample==='below'||group===1&&sample==='lower');
    if(natural)general++;
    n[group]++;
    const base=h(B-y);
    if(group<2)goal[group]+=.5*(base-h(H-y));
    return {natural,group,base,y,B,risk:grid(B)<=grid(y)};
  });
  assert(general>0&&n.every(v=>v>0));
  return {items,general,n,goal:goal.map((v,k)=>Math.max(0,v/n[k]))};
}

export function gradients(sample,values,adaptive){
  const {items,general,n,goal}=sample;
  assert.equal(items.length,values.length);
  const cost=six(),weights=new Float64Array(items.length),steps=new Float64Array(items.length);
  for(const [i,{group,y,base,B,risk}] of items.entries()){
    const v=B+values[i],d=risk?Math.max(0,B-v):0;
    cost[group]+=h(v-y)-base+h(d);
    steps[i]=25*(slope(y-v)+slope(d));
  }
  const mean=cost.map((s,k)=>s/n[k]),regret=mean.map((v,k)=>v+goal[k]);
  const top=Math.max(...regret);
  const exp=regret.map(v=>adaptive?Math.exp((v-top)/25):1);
  const sum=exp.reduce((s,v)=>s+v,0);
  const allocation=exp.map(v=>.25/6+.5*v/sum);
  const shares=six();
  for(const [i,{group,natural}] of items.entries()){
    const w=allocation[group]/n[group]+(natural ? .25/general : 0);
    shares[group]+=w;
    weights[i]=w*items.length;
    steps[i]*=weights[i];
  }
  assert(Math.abs(shares.reduce((s,v)=>s+v,0)-1)<1e-9);
  return {weights,steps,log:{mean,regret,shares}};
}

function bins(rows,name){
  const data=rows.map(r=>r.rich[name]);
  assert(data.every(Number.isFinite));
  const sorted=data.slice().sort((a,b)=>a-b);
  const cuts=Array.from(new Set(Array.from({length:31},(_,i)=>
    sorted[Math.floor((i+1)*rows.length/32)])));
  const index=Uint8Array.from(data,x=>{
    const j=cuts.findIndex(t=>x<=t);
    return j<0?cuts.length:j;
  });
  return {name,cuts,index};
}

function split(cols,ids,depth,w,grad){
  let total=0,mass=0;
  for(const i of ids){total+=grad[i];mass+=w[i];}
  const leaf=()=>({value:.05*total/(mass+10)});
  if(!depth||ids.length<80)return leaf();
  let best=0,choice;
  for(const col of cols){
    const count=new Uint32Array(32),weight=new Float64Array(32),sum=new Float64Array(32);
    for(const i of ids){
      const j=col.index[i];
      count[j]++;weight[j]+=w[i];sum[j]+=grad[i];
    }
    let left=0,lw=0,ls=0;
    for(let j=0;j<col.cuts.length;j++){
      left+=count[j];lw+=weight[j];ls+=sum[j];
      if(left<40||ids.length-left<40)continue;
      const gain=ls**2/(lw+10)+(total-ls)**2/(mass-lw+10)-total**2/(mass+10);
      if(gain>best){best=gain;choice={col,j};}
    }
  }
  if(!choice)return leaf();
  const {col,j}=choice,left=[],right=[];
  for(const i of ids)(col.index[i]<=j?left:right).push(i);
  return {name:col.name,cut:col.cuts[j],left:split(cols,left,depth-1,w,grad),right:split(cols,right,depth-1,w,grad)};
}

export function fit(rows,adaptive){
  const sample=training(rows),names=Object.keys(rows[0].rich);
  assert(names.length&&!names.some(k=>!k||/rating|target|opponent|result|player|split|outcome|^weight$|^band$|^y$/i.test(k)));
  const cols=names.map(k=>bins(rows,k)),ids=rows.map((_,i)=>i);
  const model={source:'rich',names,initial:0,impute:{},trees:[]},log=[];
  const values=new Float64Array(rows.length);
  for(let i=0;i<=240;i++){
    const s=gradients(sample,values,adaptive);
    if(i%60===0)log.push({round:i,...s.log});
    if(i===240)break;
    const tree=split(cols,ids,4,s.weights,s.steps);
    model.trees.push(tree);
    for(const j of ids){
      let t=tree;
      while(t.name)t=rows[j].rich[t.name]<=t.cut?t.left:t.right;
      values[j]+=t.value;
    }
  }
  for(const i of ids)assert.equal(estimate(model,rows[i]),values[i]);
  return {model,log,goal:sample.goal,counts:sample.n};
}

export function input({x,q,direct}){
  const rich=predictors({x,q,direct}).persistent;
  return {B:rich.refMean,rich};
}
export function score({B,rich},model){
  assert(Number.isFinite(B)&&model.names.length===Object.keys(rich).length);
  return B+estimate(model,{rich});
}
