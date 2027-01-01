import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

export const blocks=['base','shipped','sequence','remaining'];
export const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,'Non-additive attribution');
const sum=a=>a.reduce((s,v)=>s+v,0);
const fact=[1,1,2,6,24];
// Chance that a specific subset of n peers comes before the target.
const chance=(k,n)=>fact[k]*fact[n-k]/fact[n+1];
const bits=n=>n?1+bits(n&(n-1)):0;

export function shapley(values){
  assert(values.length===16&&values.every(Number.isFinite));
  const result=each(blocks,(key)=>{
    const bit=1<<blocks.indexOf(key);
    let value=0;
    for(let i=0;i<16;i++)if(!(i&bit))value+=chance(bits(i),3)*(values[i|bit]-values[i]);
    return value;
  });
  close(sum(Object.values(result)),values[15]-values[0]);
  return result;
}

// A leaf is a constant times an indicator that every split on its path
// is satisfied. Each distinct switch can be constrained only once.
// Ignore unchanged splits and sum over just the reachable leaves.
function allocate(path,value,feature){
  for(const [name,target] of path){
    const peers=new Map();
    let earlier=0,later=0,possible=true;
    for(const [other,r] of path){
      if(other===name)continue;
      if(r.block===target.block){
        if(r.after)earlier++;else later++;
      }else if(peers.has(r.block)&&peers.get(r.block)!==r.after){
        // No order with this entire other block before or after us
        // can satisfy a mixture of original and updated inputs.
        possible=false;break;
      }else peers.set(r.block,r.after);
    }
    if(!possible)continue;
    const before=[...peers.values()].filter(Boolean).length;
    const p=chance(before,peers.size)*chance(earlier,earlier+later);
    feature[name]+=(target.after?1:-1)*p*value;
  }
}

function owen(tree,a,b,groups){
  const path=new Map(),feature=each(tree.names,()=>0);
  function visit(node,depth){
    if(!node.name){
      assert(Number.isFinite(node.value));
      if(path.size)allocate(path,node.value,feature);
      return;
    }
    const {name,cut,left,right}=node;
    assert(depth<4&&Number.isFinite(cut)&&Object.hasOwn(groups,name));
    const old=a[name]<=cut?left:right,updated=b[name]<=cut?left:right;
    if(old===updated)return visit(old,depth+1);
    if(path.has(name))return visit(path.get(name).after?updated:old,depth+1);
    path.set(name,{block:groups[name],after:false});
    visit(old,depth+1);
    path.get(name).after=true;
    visit(updated,depth+1);
    path.delete(name);
  }
  for(const root of tree.trees)visit(root,0);
  return feature;
}

export function decompose(tree,a,b,sequenceKeys){
  assert(tree.source==='rich'&&tree.trees.length&&Number.isFinite(tree.initial));
  assert.deepEqual(Object.keys(a),tree.names);
  assert.deepEqual(Object.keys(b),tree.names);
  assert(['base','shipped',...sequenceKeys].every(k=>Object.hasOwn(a,k)));
  const groups=each(tree.names,k=>{
    assert([a[k],b[k]].every(Number.isFinite));
    if(k.startsWith('board_'))assert.equal(a[k],b[k]);
    if(k==='base'||k==='shipped')return k;
    return sequenceKeys.includes(k)?'sequence':'remaining';
  });
  const raw=Array.from({length:16},(_,mask)=>{
    const rich=each(tree.names,k=>(mask&(1<<blocks.indexOf(groups[k])))?b[k]:a[k]);
    return estimate(tree,{rich});
  });
  const scale=values=>({
    before:values[0],after:values[15],parts:shapley(values),
    reverted:each(blocks,k=>values[15^(1<<blocks.indexOf(k))])
  });
  const feature=owen(tree,a,b,groups),direct=scale(raw);
  for(const k of blocks){
    const names=tree.names.filter(name=>groups[name]===k);
    close(sum(names.map(name=>feature[name])),direct.parts[k]);
  }
  return {raw:direct,shown:scale(raw.map(display)),feature,groups};
}
