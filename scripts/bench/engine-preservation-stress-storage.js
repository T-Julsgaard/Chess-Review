// Intercept only analysis.js in a disposable extension frame. Reads and writes go
// to the actual profile unless a single matching fault has been armed by the test.
export function wrapStorage(api) {
  const local=api.storage.local;
  const fault=window.storageFault={next:null,hits:[],writes:[],reads:[],arm(method,key,reason) {
    if(this.next)throw Error('Fault already armed');
    this.next={method,key,reason};
  }};
  function maybeFail(method,key){
    const f=fault.next;
    if(!f||f.method!==method||key!==f.key)return;
    fault.hits.push(f);
    fault.next=null;
    throw Error(f.reason);
  }
  const wrapper={
    async get(keys){
      if(typeof keys==='string'){
        if(keys==='library'||keys.startsWith('analysis:'))fault.reads.push(keys);
        maybeFail('get',keys);
      }
      return local.get(keys);
    },
    async set(items){
      const ids=Object.keys(items).filter(k=>k.startsWith('analysis:'));
      for(const key of ids)maybeFail('set',key);
      await local.set(items);
      fault.writes.push(...ids);
    },
    remove:local.remove.bind(local),
    clear:local.clear.bind(local),
  };
  return Object.create(api,{storage:{value:Object.create(api.storage,{local:{value:wrapper}})}});
}
