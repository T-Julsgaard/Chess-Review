import {trials,exercise} from './protocol.js';

const emit=event=>console.info('save-check:'+JSON.stringify(event));
const host={
  async open(arm) {
    const frame=document.createElement('iframe');
    const loaded=new Promise(resolve=>frame.onload=resolve);
    frame.src=arm+'.html';
    document.body.append(frame);
    await loaded;
    const api=frame.contentWindow.audit;
    if(!api) throw Error('E375 document failed to initialize');
    return {api,close:()=>frame.remove()};
  },
  async waitUntilBlocked(doc) {
    const until=performance.now()+5000;
    while(!doc.api.blocked()) {
      if(performance.now()>until) throw Error('E375 did not reach pre-write boundary');
      await new Promise(resolve=>setTimeout(resolve,10));
    }
  },
  barrier:()=>navigator.locks.request('chess-review-library',()=>true)
};

try {
  if(!navigator.locks || !chrome.storage.local) throw Error('Required extension APIs unavailable');
  if(Object.keys(await chrome.storage.local.get(null)).length) throw Error('Unexpected nonempty extension');
  for(const trial of trials) {
    const start=performance.now();
    const trace=await exercise(trial,host);
    emit({type:'trial',...trial,elapsed:performance.now()-start,trace});
  }
  await host.barrier();
  const data=await chrome.storage.local.get(null);
  emit({type:'done',workers:0,keys:Object.keys(data).sort(),records:data.library.map(r=>r.id).sort()});
} catch(error) {
  emit({type:'failed',error:String(error?.stack||error)});
}
