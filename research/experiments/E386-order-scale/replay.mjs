import assert from 'node:assert/strict';
import {fold} from '../E380-tail-information/tails.mjs';
import {single,combine} from '../E383-repeat-training/repeat.mjs';
import {arms} from '../E383-repeat-training/boost.mjs';
import {hash} from '../E281-paired-accuracy/panel.mjs';

export const digest=value=>hash(JSON.stringify(value));

export function verifyValues({general,extras},prior){
  assert.equal(digest(general),prior.held);
  assert.equal(digest(extras),prior.supplemental);
}

// Recreate the E383 prediction arrays in their original order. Only
// deserialize the five final model bundles. Never fit a model here.
export function reconstruct(items,models){
  const general=items.filter(r=>r.sample==='general');
  const extra=items.filter(r=>r.sample!=='general');
  assert(items.every(r=>r.role==='fit'&&r.weight===1));
  assert.equal(models.length,5);
  for(const m of models){
    assert.deepEqual(Object.keys(m),arms);
    for(const key of arms){
      assert.equal(m[key].source,'rich');
      assert.equal(m[key].names.length,119);
      assert.equal(m[key].trees.length,240);
    }
  }
  const counts=models.map((_,f)=>({f,fit:0,held:0}));
  function predict(r,model){
    return [0,1,2].map(j=>single(model,r.x.single[j],r.direct[j]));
  }
  const label=({sample,y,gameY},values)=>({sample,y,ratings:gameY,values});
  const held=general.map((r,i)=>{
    const f=fold(i);
    counts[f].held++;
    return label(r,predict(r,models[f]));
  });
  const extras=extra.map(r=>label(r,combine(models.map(m=>predict(r,m)))));
  for(const c of counts)c.fit=general.length-c.held;
  return {general:held,extras,counts};
}
