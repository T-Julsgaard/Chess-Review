import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';

export const arms=['independent','repeated','sham'];
const clip=x=>Math.max(-250,Math.min(250,x));

// Input ordinals identify *training* players only. Index the packed games
// without changing histogram, sample or summation order between treatments.
export function grouping(ordinals,arm){
  const n=ordinals.length;
  assert(arms.includes(arm)&&n>=7&&new Set(ordinals).size===n);
  assert(ordinals.every(i=>Number.isSafeInteger(i)&&i>=0));
  if(arm==='independent')return null;
  if(arm==='repeated')return Uint32Array.from({length:3*n},(_,i)=>i);
  const order=ordinals.map((id,i)=>({key:hash('E383:'+id),id,i}))
    .sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:a.id-b.id);
  const list=new Uint32Array(3*n);
  for(let i=0;i<n;i++){
    list[3*i]=3*order[i].i;
    list[3*i+1]=3*order[(i+1)%n].i+1;
    list[3*i+2]=3*order[(i+3)%n].i+2;
  }
  assert.equal(new Set(list).size,3*n);
  return list;
}

// z = target residual - fitted residual = negative total prediction error.
export function negative(z,list,out){
  for(let i=0;i<z.length;i++)out[i]=clip(z[i]);
  if(!list)return out;
  for(let k=0;k<list.length;k+=3){
    const i=list[k],j=list[k+1],l=list[k+2];
    const a=clip(z[i]-z[j]),b=clip(z[i]-z[l]),c=clip(z[j]-z[l]);
    out[i]+=.25*(a+b);
    out[j]+=.25*(c-a);
    out[l]-=.25*(b+c);
  }
  return out;
}

// Specialize E322's histogram booster to unit weights. Integer counts are
// exact. Traversal, rank conventions, split ties and numeric order match.
export function prepare(rows){
  const n=rows.length,names=Object.keys(rows[0].rich);
  assert(n%3===0&&n>=21);
  assert(names.length&&!names.some(k=>/rating|target|opponent|result|player|split|outcome|weight|sample|fold|clock/i.test(k)));
  for(const r of rows){
    assert(r.split==='train'&&r.weight===1&&Number.isFinite(r.ratingTarget));
    assert.deepEqual(Object.keys(r.rich),names);
    assert(Object.values(r.rich).every(Number.isFinite));
  }
  const target=Float64Array.from(rows,r=>r.ratingTarget),sorted=target.slice().sort();
  const initial=(sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2;
  const bins=names.map(name=>{
    const values=Float64Array.from(rows,r=>r.rich[name]),rank=values.slice().sort();
    const cuts=[...new Set(Array.from({length:31},(_,i)=>rank[Math.floor((i+1)*n/32)]))];
    const index=new Uint8Array(n);
    for(let i=0;i<n;i++){
      let j=0;
      while(j<cuts.length&&values[i]>cuts[j])j++;
      index[i]=j;
    }
    return {name,cuts,index};
  });
  return {n,target,initial,bins,names};
}

export function boost({n,target,initial,bins,names},list){
  assert(list===null||list.length===n);
  const settings={kind:'boost',rounds:240,depth:4,clock:false};
  const trees=[],values=new Float64Array(n).fill(initial),z=new Float64Array(n),errors=new Float64Array(n);
  const counts=new Uint32Array(32),sums=new Float64Array(32);
  const ids=Uint32Array.from({length:n},(_,i)=>i),tmp=new Uint32Array(n);
  function split(subset,depth){
    const size=subset.length;
    let sum=0;
    for(let i=0;i<size;i++)sum+=errors[subset[i]];
    let winner=null,best=0;
    if(depth&&size>=80)for(const bin of bins){
      const {cuts,index}=bin;
      counts.fill(0);sums.fill(0);
      for(let i=0;i<size;i++){
        const id=subset[i],slot=index[id];
        counts[slot]++;
        sums[slot]+=errors[id];
      }
      let left=0,partial=0;
      for(let j=0;j<cuts.length;j++){
        left+=counts[j];partial+=sums[j];
        const right=size-left;
        if(left<40||right<40)continue;
        const gain=partial**2/(left+10)+(sum-partial)**2/(right+10)-sum**2/(size+10);
        if(gain>best){
          best=gain;winner={bin,j,left};
        }
      }
    }
    if(!winner){
      const value=.05*sum/(size+10);
      assert(Number.isFinite(value));
      for(let i=0;i<size;i++)values[subset[i]]+=value;
      return {value};
    }
    const {bin:{index,name,cuts},j,left}=winner;
    let a=0,b=left;
    for(let i=0;i<size;i++){
      const id=subset[i];
      tmp[index[id]<=j?a++:b++]=id;
    }
    assert(a===left&&b===size);
    subset.set(tmp.subarray(0,size));
    return {name,cut:cuts[j],left:split(subset.subarray(0,left),depth-1),
      right:split(subset.subarray(left),depth-1)};
  }
  const work=new Uint32Array(n);
  for(let t=0;t<settings.rounds;t++){
    for(let i=0;i<n;i++)z[i]=target[i]-values[i];
    negative(z,list,errors);
    work.set(ids);
    trees.push(split(work,settings.depth));
  }
  return {source:'rich',names,impute:{},settings,initial,trees};
}
