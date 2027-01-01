// Observe application promises without returning their (usually undefined)
// fulfillment values to the asynchronous condition poller.
export async function condition(fn){
  const value=await fn();
  if(typeof value!=='boolean')throw Error('E382 wait condition must resolve to a boolean');
  return value;
}
export function queueMonitor(){
  const watched=new WeakMap();
  return function idle({owner,foreground,analyzing,retrying,activeWrites,pending,saving}){
    if(owner){
      // A timer publishes the promise after the owner itself. A completed
      // owner is retained until cancellation or a context change.
      const promise=owner.promise;
      if(!promise)return false;
      if(!watched.has(promise)){
        const state={done:false,rejected:false};
        watched.set(promise,state);
        promise.then(()=>{state.done=true;},error=>{state.rejected=true;state.error=error;});
      }
      const state=watched.get(promise);
      if(state.rejected)throw state.error;
      if(!state.done)return false;
    }
    // A flush starts an asynchronous write without awaiting it. A genuine
    // failed snapshot is allowed to remain visible once that write settles.
    return !foreground&&!analyzing&&!retrying&&activeWrites===0&&
      [...pending.values()].every(s=>s.failed===true&&!saving.has(s));
  };
}
