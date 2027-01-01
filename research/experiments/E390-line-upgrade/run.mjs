import assert from 'node:assert/strict';
import {availableParallelism} from 'node:os';
import {arms,baseline,hash,lock} from './source.mjs';
import {cases,trial,verify} from './study.mjs';

const [ref,mode,...rest]=process.argv.slice(2);
assert(!rest.length&&(!mode||mode==='--trace'));
assert.equal(availableParallelism(),1);
const inputs=lock(ref);
const timeout=setTimeout(()=>{console.error('E390 deadline exceeded');process.exit(1);},120000);
const traces=[],results=[];
try{
  for(const scenario of cases)for(const arm of arms){
    const t=await trial(arm,scenario);
    traces.push(t);
    try{results.push(verify(t));}catch(error){
      console.error(JSON.stringify(t));
      throw error;
    }
  }
  assert.deepEqual(lock(ref),inputs);
  console.log(JSON.stringify({ref,baseline,inputs,synthetic:true,node:process.version,
    digest:hash(JSON.stringify(traces)),results,...(mode?{traces}:{})},null,2));
}finally{clearTimeout(timeout);}
