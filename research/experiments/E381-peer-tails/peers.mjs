import assert from 'node:assert/strict';
import {each,flag,scales} from '../E371-comparable-loss/loss.mjs';
import {describe} from '../E377-broad-tails/metrics.mjs';

export const cuts=[1000,1400,1800];
export const bins=['beginner','midLow','midHigh','upper'];
export const methods=['peer','legacy','broad','fixed','intersection'];
export function bin(y) {
  if(!Number.isInteger(y)||y<=0||y>=2500)return null;
  return bins[cuts.filter(c=>y>=c).length];
}
export const record=(x,y)=>({bin:bin(y),...each(scales,k=>x[k].point?.v??null)});

// One player contributes six units per supported scale and comparison.
// Six is divisible by 1, 2 and 3. No player receives extra mass for length.
export function distribution(rows,cell,key) {
  const values=[];
  let accounts=0;
  for(let i=0;i<rows.length;i+=3){
    const games=rows.slice(i,i+3).filter(g=>(cell==='broad'||g.bin===cell)&&g[key]!==null);
    if(!games.length)continue;
    accounts++;
    for(const g of games){
      assert(Number.isFinite(g[key])&&g[key]>=0&&g[key]<=1);
      values.push([g[key],6/games.length]);
    }
  }
  values.sort((a,b)=>a[0]-b[0]);
  const v=values.map(pair=>pair[0]),sum=[0];
  for(const [,mass] of values)sum.push(sum.at(-1)+mass);
  assert.equal(sum.at(-1),accounts*6);
  function bound(x,upper){
    let lo=0,hi=v.length;
    while(lo<hi){
      const m=(lo+hi)>>1,d=v[m]-x;
      if(upper?d<=1e-12:d< -1e-12)lo=m+1;
      else hi=m;
    }
    return sum[lo];
  }
  function percentile(x){
    if(accounts<200||x===null)return null;
    return (2*sum.at(-1)-bound(x,false)-bound(x,true))/(2*sum.at(-1));
  }
  return {accounts,games:v.length,percentile};
}
export function lookup(rows) {
  assert(rows.length>0&&rows.length%3===0);
  assert(rows.every(g=>bins.includes(g.bin)));
  const pools=each([...bins,'broad'],cell=>each(scales,k=>distribution(rows,cell,k)));
  const support=each(Object.keys(pools),cell=>each(scales,k=>{
    const {accounts,games}=pools[cell][k];
    return {accounts,games};
  }));
  return {pools,support};
}
const joint=(a,b)=>a===null||b===null?null:a===b?a:0;
export function assess(x,y,first,ref,pools) {
  const legacy=describe(x,ref);
  const old={raw:legacy.raw,rounded:legacy.rounded,vetoed:legacy.vetoed};
  const cells=each(Object.keys(pools),cell=>{
    const p=scales.map(k=>pools[cell][k].percentile(x[k].point?.v??null));
    return {raw:flag(p,x.veto),rounded:flag(p.map(v=>v===null?null:Math.round(100*v)/100),x.veto),
      vetoed:x.veto&&flag(p,false)===1};
  });
  const selected=k=>cells[bin(k)]??{raw:null,rounded:null,vetoed:false};
  const peer=selected(y);
  const intersection={raw:joint(peer.raw,old.raw),rounded:joint(peer.rounded,old.rounded)};
  const edges=cuts.map((c,i)=>({left:cells[bins[i]].raw,right:cells[bins[i+1]].raw,
    local:Math.min(Math.abs(c-y),Math.abs(c-1-y))<=25}));
  return {legacy,peer,fixed:selected(first),intersection,broad:cells.broad,edges};
}
