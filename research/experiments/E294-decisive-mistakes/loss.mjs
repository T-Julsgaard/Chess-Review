import assert from 'node:assert/strict';
import {engineExpectedPoints} from '../../../lib/public-scoring.js';
import {choice} from '../E285-engine-performance/performance.mjs';
import {decode} from '../E282-rating-models/compact.mjs';

export function decisions(packed,indices,outcome){
  return indices.map(({ply,legal})=>{
    const pair=packed[ply].map(decode);
    const {wdl,cp}=choice(pair,outcome);
    return {legal,best:engineExpectedPoints(pair[0].score),
      played:engineExpectedPoints(pair.at(-1).score),loss:(wdl+cp)/2};
  });
}

// Never use a future evaluation to weight an earlier decision.
export function measure(rows){
  const n=rows.length;
  assert(n>0);
  let sum=0,mass=0,weighted=0,episode=false,first=null,recovered=false,
    discounted=0,firstDiscounted=0,drops=0,initialLegal=0;
  for(const [i,{legal,best,played,loss}] of rows.entries()){
    assert(legal>1&&[best,played,loss].every(x=>x>=0&&x<=1));
    if(i<10)initialLegal+=Math.log(legal);
    if(episode&&best>=.25){episode=false;recovered=true}
    const weight=episode&&best<=.10?.25:1;
    if(weight<1){
      discounted++;
      if(!recovered)firstDiscounted++;
    }
    sum+=loss;weighted+=weight*loss;mass+=weight;
    if(best>=.35&&played<=.10){
      assert.equal(weight,1);
      if(!first)first={at:i+1,prefix:-sum/(i+1),best,played,loss,legal};
      episode=true;drops++;
    }
  }
  return {quality:-sum/n,adjusted:-weighted/mass,n,drops,discounted,
    firstDiscounted,recovered,first,early:!!first&&first.at<=15&&n-first.at>=5,
    initialLegal:initialLegal/Math.min(10,n)};
}
