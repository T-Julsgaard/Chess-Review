import assert from 'node:assert/strict';
import {project} from '../E357-strength-ranges/ranges.mjs';
import {score} from '../E357-strength-ranges/audit.mjs';

export const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>[800,1000,1400,1800,2000].filter(c=>y>=c).length;
const zeros=()=>bands.map(()=>0);
const anchor=B=>50*Math.floor(B/50);
const delta=r=>r.H-r.B;
function check({B,H}){
  assert(Number.isFinite(B)&&Number.isFinite(H));
}
function label(y){
  assert(Number.isFinite(y)&&y>0&&y<2500);
  return band(y);
}

// Equal-count thresholds use the lower order statistic. Repeated cut
// values go to the lower bin, and the same route is used after export.
function cuts(a,k){
  assert(a.length>=k);
  a.sort((a,b)=>a-b);
  return Array.from({length:k-1},(_,i)=>a[Math.ceil(a.length*(i+1)/k)-1]);
}
const bucket=(v,levels)=>levels.filter(c=>v>c).length;
function group({B,H},{locations,displacements}){
  check({B,H});
  const i=bucket(B,locations);
  return i*5+bucket(H-B,displacements[i]);
}
export function partition(general){
  general.forEach(check);
  const locations=cuts(general.map(r=>r.B),10);
  const displacements=Array.from({length:10},(_,i)=>{
    const rows=general.filter(r=>bucket(r.B,locations)===i);
    return cuts(rows.map(delta),5);
  });
  return {locations,displacements};
}

export const menu=Array.from({length:16},(_,i)=>
  Array.from({length:i+1},(_,left)=>({left,right:i+1-left}))).flat();

function limits(B,{left,right}){
  assert(Number.isInteger(left)&&Number.isInteger(right)&&left>=0&&right>=1&&left+right<=16);
  const base=anchor(B);
  return [base-left*50,base+right*50];
}
export function predict({B,H},rule){
  const k=group({B,H},rule);
  const [lo,hi]=limits(B,rule.actions[k]);
  assert(lo<=B&&B<=hi);
  const result=project(B,lo,hi);
  assert(result.shown&&result.lower===lo&&result.upper===hi);
  return result;
}

export function oracle(B,y){
  label(y);
  assert(Number.isFinite(B));
  const width=50*Math.ceil(Math.max(B,y)/50)-anchor(Math.min(B,y));
  return {width,possible:width<=800,below:y<B};
}

function options(rows){
  return menu.map(({left,right})=>{
    let cost=0;
    const misses=zeros();
    for(const {ref,y,b,general} of rows){
      const low=ref-50*left,high=ref+50*right;
      if(general)cost+=score(y,low,high);
      if(y<low||y>high)misses[b]++;
    }
    return {cost,misses};
  });
}
const change=(total,prev,next)=>({
  cost:total.cost-prev.cost+next.cost,
  misses:total.misses.map((v,i)=>v-prev.misses[i]+next.misses[i])
});
export function objective(total,n,counts){
  assert(n>0&&counts.length===6&&counts.every(c=>c>0));
  return total.cost/n+total.misses.reduce((p,m,i)=>p+10000*Math.max(0,m/counts[i]-.10)**2,0);
}

export function learn(rows){
  const general=rows.filter(r=>r.sample==='general');
  const structure=partition(general);
  const cells=Array.from({length:50},()=>[]),counts=zeros();
  for(const r of rows){
    const b=label(r.y);
    assert(r.sample==='general'||b<2&&r.sample===bands[b]);
    counts[b]++;
    cells[group(r,structure)].push({ref:anchor(r.B),y:r.y,b,general:r.sample==='general'});
  }
  assert(cells.every(c=>c.some(r=>r.general)));
  const costs=cells.map(options),n=general.length;
  const chosen=costs.map(list=>list.reduce((a,t,i)=>t.cost<list[a].cost?i:a,0));
  const empty={cost:0,misses:zeros()};
  const rule=()=>({...structure,actions:chosen.map(i=>menu[i])});
  const control=rule();
  let total=costs.reduce((a,list,j)=>change(a,empty,list[chosen[j]]),empty);
  const value=t=>objective(t,n,counts);
  const snapshot=()=>({objective:value(total),meanScore:total.cost/n,misses:total.misses.slice()});
  const trace=[snapshot()];
  let converged=false;
  for(let pass=0;pass<100;pass++){
    let changes=0;
    for(const [j,list] of costs.entries()){
      const prior=chosen[j],before=list[prior];
      let best=total;
      for(const [i,t] of list.entries()){
        const next=change(total,before,t);
        if(value(next)<value(best)-1e-9){
          chosen[j]=i;
          best=next;
        }
      }
      if(chosen[j]!==prior){
        assert(value(best)<value(total));
        total=best;
        changes++;
      }
    }
    trace.push({...snapshot(),changes});
    if(!changes){converged=true;break;}
  }
  assert(converged);
  return {model:{control,candidate:rule()},training:{general:n,counts,trace}};
}
