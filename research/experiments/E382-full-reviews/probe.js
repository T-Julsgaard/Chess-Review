const args=new URLSearchParams(location.search);
export const probe={ticket:args.get('e382'),removed:args.has('removed'),results:[],primary:0,mounts:0,
  attempts:0,failed:0,workers:0,go:0,reads:0,activeWrites:0,external:0,errors:[]};
if(!probe.ticket || !/^[0-9a-f-]{36}$/.test(probe.ticket)) throw Error('E382 missing trial');
window.addEventListener('securitypolicyviolation',e=>{
  if(/^(https?|wss?|file):/.test(e.blockedURI)) probe.external++;
});
window.addEventListener('error',e=>{if(e.message)probe.errors.push(e.message);});
window.addEventListener('unhandledrejection',e=>probe.errors.push(String(e.reason)));
const WorkerConstructor=globalThis.Worker;
globalThis.Worker=class extends WorkerConstructor {
  constructor(url,...params) {
    super(url,...params);
    this.stockfish=String(url).includes('stockfish-');
    if(this.stockfish)probe.workers++;
  }
  postMessage(message,...args) {
    if(this.stockfish&&/^go /.test(message))probe.go++;
    return super.postMessage(message,...args);
  }
};
export function probeStorage(api){
  const local=api.storage.local;
  const wrapper={
    async get(keys){
      if(typeof keys==='string'&&keys.startsWith('analysis:'))probe.reads++;
      return local.get(keys);
    },
    async set(items){
      const ids=Object.keys(items).filter(key=>key.startsWith('analysis:'));
      if(ids.length) {
        probe.attempts++;
        if(probe.reject) {
          probe.reject=false; probe.failed++;
          throw Error('E382 one-shot pre-submission rejection');
        }
      }
      return local.set(items);
    },
    remove:local.remove.bind(local),
    clear:local.clear.bind(local)
  };
  return Object.create(api,{storage:{value:Object.create(api.storage,{local:{value:wrapper}})}});
}
