import {trials} from './trials.js';
const emit=event=>console.info('identity-check:'+JSON.stringify(event));
try {
  let workers=0;
  for(const [index,{arm,name,scenario}] of trials.entries()) {
    const start=performance.now();
    const {exercise}=await import('./'+arm+'.js?trial='+index);
    const {trace,signals,label}=await exercise({arm,name,scenario});
    workers+=trace.workers.length;
    emit({type:'trial',trace,signals,label,elapsed:performance.now()-start});
  }
  emit({type:'done',workers});
} catch(error) {
  emit({type:'failed',error:String(error?.stack||error)});
}
