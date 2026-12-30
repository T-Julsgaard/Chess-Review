import assert from 'node:assert/strict';
import {measure as original} from '../E294-decisive-mistakes/loss.mjs';
export {decisions} from '../E294-decisive-mistakes/loss.mjs';

// Retrospective, postgame computation only. Earlier recovered episodes
// contribute every decision at full weight, including any genuine error.
export function measure(rows){
  const base=original(rows);
  let start=-1,count=0,sum=0;
  for(const [i,x] of rows.entries()){
    if(x.best>=.25){
      start=x.best>=.35&&x.played<=.10?i:-1;
      count=0;sum=0;
    }else if(start>=0&&x.best<=.10){
      count++;sum+=x.loss;
    }
  }
  const sustained=count>=5;
  const final=sustained?(base.quality*rows.length+.75*sum)/(rows.length-.75*count):base.quality;
  assert(final>=-1-1e-12&&final<=1e-12);
  return {...base,final,sustained,terminalCount:count,terminalStart:start<0?null:start+1};
}
