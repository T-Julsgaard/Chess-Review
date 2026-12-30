import assert from 'node:assert/strict';
import {mean} from '../E282-rating-models/metrics.mjs';
import {distribution} from '../E282-rating-models/peers.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {lookup} from '../E290-beginner-peers/peers.mjs';
import {folds} from './folds.mjs';

export const grid=['joint','conditional'].flatMap(mode=>[50,100].flatMap(width=>
  [30,75].flatMap(gap=>[.5,1].map(amount=>({mode,width,gap,amount})))));
const normalized=a=>{const s=a.reduce((n,x)=>n+x,0);return a.map(x=>x/s)};
export function pool(rows,e,fold){
  const keep=r=>r.role==='train'?r.y<2500:r.role==='reference'&&r.y<1000&&r.fold!==fold;
  return rows.filter(keep).map(r=>({old:r.role==='train',rating:r.y,quality:r[e].quality,gap:r.gap}));
}
export function balance(peers,y,settings=grid){
  const nearest=a=>{
    assert(a.length>=180);
    const sorted=a.map(r=>Math.abs(r.rating-y)).sort((u,v)=>u-v);
    return a.filter(r=>Math.abs(r.rating-y)<=sorted[179]).sort((u,v)=>u.quality-v.quality);
  };
  const old=nearest(peers.filter(p=>p.old)),f=Math.min(1,Math.max(0,(1000-y)/100));
  const expanded=f?nearest(peers):old;
  const list=[...new Set(old.concat(expanded))].sort((a,b)=>a.quality-b.quality);
  const a=new Set(old),b=new Map(expanded.map((r,i)=>[r,i]));
  function mixture(w){
    return list.map(r=>(a.has(r)?(1-f)/old.length:0)+(b.has(r)?f*w[b.get(r)]:0));
  }
  function reweight({mode,width,gap,amount}){
    // Smoothed density ratio in rating and opponent-gap cells, in the
    // local support. Keep every observed peer with strictly positive mass.
    const bucket=r=>Math.floor(r.rating/width);
    const key=r=>bucket(r)+':'+Math.sign(r.gap)*Number(Math.abs(r.gap)>gap);
    const counts=g=>Map.groupBy(g,key);
    const x=counts(old),z=counts(expanded),u=Map.groupBy(old,bucket),v=Map.groupBy(expanded,bucket);
    const ratios=expanded.map(r=>{
      const k=key(r),conditional=mode==='conditional';
      const n=conditional?u.get(bucket(r))?.length:old.length;
      if(!n)return 1;
      const expected=(x.get(k)?.length??0)*(conditional?v.get(bucket(r)).length:expanded.length)/n;
      return (expected+4)/(z.get(k).length+4);
    });
    if(mode==='conditional'){
      const sums=new Map();
      expanded.forEach((r,i)=>sums.set(bucket(r),(sums.get(bucket(r))??0)+ratios[i]));
      expanded.forEach((r,i)=>ratios[i]*=v.get(bucket(r)).length/sums.get(bucket(r)));
    }
    const target=normalized(ratios);
    return mixture(target.map(v=>amount*v+(1-amount)/expanded.length));
  }
  const weights=f?[mixture(expanded.map(()=>1/expanded.length)),...settings.map(reweight)]:
    [old.map(()=>1)];
  return q=>{
    const v=weights.map(w=>{
      const {rank,crps,effective}=distribution(list,w,q);
      return {rank,crps:crps*100,effective};
    });
    return f?v:Array(settings.length+1).fill(v[0]);
  };
}
function summary(rows,i){
  const a=rows.map(r=>r.values[i]),crps=mean(a.map(v=>v.crps));
  const top=mean(a.map(v=>Number(flag(v.rank)===1))),bottom=mean(a.map(v=>Number(flag(v.rank)===-1)));
  const blocks=[...Map.groupBy(rows,r=>r.game).values()];
  const gain=mean(rows.map(r=>r.values[0].crps-r.values[i].crps));
  const per=rows.length/blocks.length;
  const centered=blocks.map(g=>g.reduce((s,r)=>s+r.values[0].crps-r.values[i].crps-gain,0)/per);
  const sd=Math.sqrt(centered.reduce((s,x)=>s+x*x,0)/(blocks.length-1));
  const margin=.01*(crps+gain);
  // 80% power, two-sided family of two builds, 5% family-wise.
  const projectedGames=i?Math.ceil(((2.242+.842)*sd/margin)**2):null;
  return {games:blocks.length,sides:a.length,top,bottom,error:Math.abs(top-.2)+Math.abs(bottom-.2),
    effective:mean(a.map(v=>v.effective)),crps,gain,relative:gain/(crps+gain),sd,projectedGames};
}
export function evaluate(rows,e){
  const dev=rows.filter(r=>r.role!=='train'&&r.y<2500);
  const results=[];
  let unchanged=0;
  for(const fold of [null,...folds]){
    const target=dev.filter(r=>fold===null?r.role==='validation':r.role==='reference'&&r.fold===fold);
    const peers=pool(rows,e,fold);
    const control=lookup({original:peers.filter(r=>r.old).length,
      rows:peers.map(p=>({rating:p.rating,[e]:p.quality}))},e);
    for(const r of target){
      const q=r[e].quality,baseline=control(r.y,q).expanded;
      const values=balance(peers,r.y)(q);
      assert(Math.abs(values[0].rank-baseline.rank)<1e-10&&Math.abs(values[0].crps-baseline.crps)<1e-10);
      if(r.y>=1000){
        assert(values.every(v=>v.rank===baseline.rank&&v.crps===baseline.crps));
        unchanged++;
      }else results.push({game:r.game,role:r.role,y:r.y,values});
    }
  }
  assert.equal(unchanged+results.length,dev.length);
  const groups={below:results.filter(r=>r.y<800),lower:results.filter(r=>r.y>=800),
    validation:results.filter(r=>r.role==='validation'),all:results};
  const alternatives=[null,...grid].map((setting,i)=>({setting,...Object.fromEntries(
    Object.entries(groups).map(([k,a])=>[k,summary(a,i)]))}));
  const [base,...other]=alternatives;
  for(const x of other)x.pass=x.all.relative>=.01&&x.validation.gain>=0&&['below','lower'].every(
    k=>x[k].gain>=0&&x[k].error<=base[k].error+1e-12);
  return {unchanged,alternatives,passed:other.filter(x=>x.pass).length};
}
