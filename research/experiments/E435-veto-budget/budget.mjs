import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {change,sum,band} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';

const eps=1e-7;
const scales=['grid','raw'];
const count=(a,f)=>sum(a,r=>Number(f(r)));
const enough=(p,need)=>p.grid+eps>=need.grid&&p.raw+eps>=need.raw;
const values=f=>each(scales,f);
const total=a=>values(s=>sum(a,r=>r[s]));
const minus=(a,b)=>values(s=>a[s]-b[s]);
const positive=(a,s)=>sum(a,r=>Math.max(0,r[s]));
const ratio=(x,y)=>y?x/y:null;

function frontier(states){
  states.sort((a,b)=>b.grid-a.grid||b.raw-a.raw);
  let best=-Infinity;
  return states.filter(x=>{
    if(x.raw<=best)return false;
    best=x.raw;
    return true;
  });
}

// Keep the maximal achievable raw sums as display gain decreases.
// Working backwards over costs prevents reusing the current action.
export function minimum(options,need){
  const dp=[[{grid:0,raw:0,mask:0n}]];
  for(const [j,v] of options.entries()){
    assert([0,1].includes(v.cost)&&scales.every(s=>Number.isFinite(v[s])));
    if(v.grid<=0&&v.raw<=0)continue;
    const bit=1n<<BigInt(j);
    for(let i=dp.length-1;i>=0;i--){
      const next=dp[i].map(r=>({grid:r.grid+v.grid,raw:r.raw+v.raw,mask:r.mask|bit}));
      dp[i+v.cost]=frontier([...(dp[i+v.cost]??[]),...next]);
    }
  }
  for(const [cost,list] of dp.entries()){
    const item=list.find(p=>enough(p,need));
    if(!item)continue;
    const chosen=options.filter((_,j)=>item.mask&(1n<<BigInt(j)));
    const achieved=total(chosen);
    for(const s of scales)near(achieved[s],item[s]);
    assert(enough(achieved,need));
    assert.equal(sum(chosen,r=>r.cost),cost);
    return {cost,achieved,chosen:chosen.length,witness:digest(chosen.map(r=>r.j))};
  }
  return null;
}

function oneScale(options,needed,s){
  let x=sum(options,v=>v.cost===0?Math.max(0,v[s]):0),n=0;
  if(x+eps>=needed)return 0;
  for(const v of options.filter(r=>r.cost&&r[s]>0).sort((a,b)=>b[s]-a[s])){
    x+=v[s];n++;
    if(x+eps>=needed)return n;
  }
  return null;
}

export function guaranteed(items,slack){
  if(scales.some(s=>slack[s]<-eps))return null;
  const pool=items.filter(v=>v.grid>0||v.raw>0);
  return Math.min(...scales.map(s=>{
    let left=slack[s];
    const sorted=pool.map(r=>r[s]).sort((a,b)=>b-a);
    for(const [i,x] of sorted.entries()){
      left-=x;
      if(left < -eps)return i;
    }
    return pool.length;
  }));
}

export function solve(items,need,beginner,protect){
  const free=items.filter(r=>!protect||!r.forbidden);
  const forced=items.length-free.length;
  const options=free.map(r=>({j:r.j,cost:Number(!beginner||r.grid>0),
    ...values(s=>beginner?r[s]:-r[s])}));
  const target=beginner?need:minus(need,total(free));
  const answer=minimum(options,target);
  const offset=beginner?0:forced;
  const individual=values(s=>{
    const n=oneScale(options,target[s],s);
    return n===null?null:n+offset;
  });
  const joint=answer?answer.cost+offset:null;
  if(answer)for(const s of scales)assert(individual[s]!==null&&individual[s]<=joint);
  return {forced,individual,joint,answer};
}

const controls=['original','exposure','material','both','revert'];
export function audit(group,key,required,kind){
  const n=group.length;
  const base=values(s=>sum(group,r=>change(r,r[key],s==='grid').gain));
  const need=values(s=>kind==='beginner'?required[s]*n-base[s]:Math.max(0,-base[s]));
  const items=[];
  for(const r of group){
    const R=r[key],chosen=policy(r,key,'protected');
    if(chosen===R)continue;
    const delta=values(s=>change({B:R,y:r.y},chosen,s==='grid'));
    assert(delta.raw.cut&&delta.grid.cut);
    items.push({j:r.j,grid:delta.grid.gain,raw:delta.raw.gain,
      forbidden:delta.grid.further||delta.grid.tie||delta.raw.further,
      delta,exposure:r.exposure,material:r.material});
  }
  const pos=values(s=>positive(items,s));
  const summary={n,base,required,need,switched:items.length,positive:pos,
    wins:values(s=>count(items,r=>r[s]>0)),forbidden:count(items,r=>r.forbidden),
    opposite:values(s=>{
      const other=s==='grid'?'raw':'grid';
      return {tie:count(items,r=>r[s]>0&&r[other]===0),worse:count(items,r=>r[s]>0&&r[other]<0)};
    })};
  if(kind==='beginner'||kind==='middle'){
    const beginner=kind==='beginner';
    summary.means=solve(items,need,beginner,false);
    summary.protected=solve(items,need,beginner,true);
    if(beginner){
      summary.necessary=values(s=>ratio(Math.max(0,need[s]),pos[s]));
      summary.guaranteed=guaranteed(items,minus(total(items),need));
    }
  }
  summary.controls=each(controls,mode=>{
    const kept=items.filter(r=>mode==='original'||(mode==='both'?r.material&&r.exposure:
      mode!=='revert'&&r[mode]));
    const retained=new Set(kept.map(r=>r.j));
    const gains=total(kept);
    const metrics=values(s=>{
      const toB=group.map(r=>change(r,retained.has(r.j)?r.H:r[key],s==='grid'));
      near(sum(toB,r=>r.gain)/n,(base[s]+gains[s])/n);
      return {B:(base[s]+gains[s])/n,R:gains[s]/n,
        furtherB:count(toB,r=>r.further),tieB:count(toB,r=>r.tie),
        further:count(kept,r=>r.delta[s].further),tie:count(kept,r=>r.delta[s].tie),
        positive:ratio(positive(kept,s),pos[s]),wins:count(kept,r=>r[s]>0)};
    });
    return {veto:items.length-kept.length,forbidden:count(kept,r=>r.forbidden),
      targets:enough(gains,need),metrics};
  });
  return summary;
}

export function report(sets,original){
  return each(models,key=>{
    const prior=original.results[key].protected.scales;
    const rows=sets.original.map((r,j)=>({...r,j,...each(['material','exposure'],a=>
      policy(sets[a][j],key,'protected')===r.H&&r.H!==r[key])}));
    return each([...bands.slice(0,4),'general'],b=>{
      const group=b==='general'?rows:rows.filter(r=>band(r.y)===b);
      const kind=b==='general'?'general':bands.slice(0,2).includes(b)?'beginner':'middle';
      const result=audit(group,key,values(s=>prior[s].table[b].required),kind);
      for(const s of scales){
        const {fromB,fromR}=prior[s].table[b],v=result.controls.original.metrics[s];
        near(fromB.gain,v.B);near(fromR.gain,v.R);
        assert.equal(result.switched,fromR.cuts);
        assert.equal(v.further,fromR.further);
        assert.equal(v.furtherB,fromB.further);
        assert.equal(result.controls.revert.metrics[s].furtherB,
          Math.min(...controls.map(k=>result.controls[k].metrics[s].furtherB)));
      }
      return result;
    });
  });
}
