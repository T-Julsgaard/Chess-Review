import assert from 'node:assert/strict';

// Only compare against qualified, unrecognized majority decisions.
// A human tie is reported separately. An estimator tie receives half credit.
export function compareVotes(key,votes){
  assert.equal(key.batch,votes.batch);
  const byId=new Map(votes.pairs.map(p=>[p.id,p.consensus]));
  assert.equal(key.pairs.length,byId.size);assert.equal(votes.pairs.length,byId.size);
  const out={decisive:0,ties:0,unresolved:0,good:0,bad:0,ordinary:0,excluded:0,models:{}};
  for(const p of key.pairs){
    const labels=byId.get(p.id);assert(labels);byId.delete(p.id);
    const decisive=['a','b'].includes(labels.cleaner);
    out[decisive?'decisive':labels.cleaner==='tie'?'ties':'unresolved']++;
    for(const k of ['a','b'])out[['good','bad','ordinary'].includes(labels[k])?labels[k]:'excluded']++;
    for(const [name,v] of Object.entries(p.signals)){
      const r=out.models[name]??={correct:0,tied:0,credit:0,good:0,bad:0,opposite:0,ordinaryExtreme:0};
      if(decisive){
        if(v.cleaner===labels.cleaner){r.correct++;r.credit++}
        if(v.cleaner==='tie'){r.tied++;r.credit+=.5}
      }
      for(const k of ['a','b']){
        const truth={good:1,bad:-1,ordinary:0}[labels[k]];
        if(truth==null)continue;
        if(!truth)r.ordinaryExtreme+=Number(v[k]!==0);
        else if(v[k]===truth)r[labels[k]]++;
        else if(v[k]===-truth)r.opposite++;
      }
    }
  }
  return out;
}
