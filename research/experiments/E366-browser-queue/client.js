import {trials} from './protocol.mjs';
import {exercise as stock} from './stock.js';
import {exercise as bounded} from './bounded.js';

const emit=event=>console.info('queue-check:'+JSON.stringify(event));
try {
  let workers=0;
  for (const {arm,scenario} of trials) {
    const start=performance.now();
    const trace=await ({stock,bounded})[arm](scenario);
    workers+=trace.workers.length;
    emit({type:'trial',arm,trace,elapsed:performance.now()-start});
  }
  emit({type:'done',workers});
} catch(error) {
  emit({type:'failed',error:String(error?.stack||error)});
}
