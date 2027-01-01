// Browser controls and timings. No automatic import of E337 on this path.
// The synthetic prechecks supply memory responses and a fake clock.
function requireState(ok,message) {
  if(!ok) throw Error(message);
}
const requireReady=view=>{
  requireState(view?.status==='ready' && view.w && view.b,'Unavailable projection');
  return view;
};
const unchanged=(actual,expected)=>requireState(JSON.stringify(actual)===JSON.stringify(expected),'Projection drift');

export function adapter(open,load) {
  const calls={modules:0,files:0};
  let instance;
  const fetchFile=options=>{calls.files++;return load(options);};
  async function activate(state) {
    if(state?.settings?.devRatingView!=='peer-rms') return null;
    if(!instance) {
      calls.modules++;
      instance=open();
    }
    return instance;
  }
  return {calls,activate,fetchFile};
}

export async function ordinary(states,gate) {
  let inactive=0;
  for(const state of states) for(const devRatingView of [undefined,'current','preview','model']) {
    const off={...state,settings:{...state.settings,devRatingView}};
    requireState(await gate.activate(off)===null,'Ordinary view activated developer modules');
    inactive++;
  }
  requireState(!gate.calls.modules && !gate.calls.files,'Unexpected ordinary request');
  return {inactive,...gate.calls};
}

function deferred() {
  let release;
  const promise=new Promise(resolve=>{release=resolve;});
  return {promise,release};
}
async function faults({make,read,states,expected,load,calibration}) {
  let forbidden=0;
  const cold=make(()=>{forbidden++;throw Error('Ineligible fetch');});
  const state=states[0];
  const off={...state,settings:{...state.settings,devRatingView:'current'}};
  requireState(cold.view(off,calibration).status==='inactive','Inactive path');
  requireState(cold.view({...state,analyzing:true},calibration).status==='unavailable','Incomplete path');
  requireState(cold.view({...state,headers:{Variant:'Chess960'}},calibration).status==='unavailable','Variant path');
  requireState(cold.view({...state,players:{}},calibration).status==='unavailable','Missing inputs');
  await cold.settled();
  requireState(!forbidden,'Ineligible request started');

  let requests=0,refreshes=0,aborted=false;
  const held=deferred(),started=deferred();
  const race=make(async options=>{
    if(++requests!==1) return load(options);
    options.signal.addEventListener('abort',()=>{aborted=true;},{once:true});
    const response=await load(options);
    started.release();
    await held.promise;
    return response;
  },()=>refreshes++);
  requireState(read(race,0).status==='loading' && read(race,1).status==='loading','Pending state');
  const stale=race.settled();
  await Promise.race([started.promise,stale.then(()=>{throw Error('Hold failed');})]);
  requireState(requests===1,'Duplicate request');
  race.cancel();
  requireState(aborted && read(race,1).retry && refreshes===1,'Cancel did not isolate');
  requireState(race.retry(states[1],calibration).status==='loading','Retry missing');
  await race.settled();
  unchanged(read(race,1),expected[1]);
  held.release();
  await stale;
  unchanged(read(race,1),expected[1]);
  requireState(requests===2 && refreshes===2,'Late publication');

  let corruptLoads=0;
  const bad=make(async options=>{
    const real=await load(options);
    if(++corruptLoads!==1) return real;
    const bytes=new Uint8Array(await real.arrayBuffer());
    requireState(real.ok && bytes.length===300649,'Bad control file');
    bytes[70000]^=1;
    return new Response(bytes);
  });
  requireState(read(bad,0).status==='loading','Digest load');
  await bad.settled();
  for(let n=0;n<3;n++) {
    const error=read(bad,0);
    requireState(error.status==='error' && error.retry===true && !error.w && !error.b,'Bad digest accepted');
  }
  requireState(corruptLoads===1 && bad.retry(states[0],calibration).status==='loading','Implicit retry');
  await bad.settled();
  unchanged(read(bad,0),expected[0]);
  requireState(corruptLoads===2,'Retry count');
  return {ineligible:4,requests,refreshes,aborted,corruptLoads};
}

export async function exercise({states,calibration,gate,clock}) {
  const before=JSON.stringify(states), first=clock();
  const {createPeerLab,sha256}=await gate.activate(states[0]);
  const imported=clock();
  const load=gate.fetchFile;
  const make=(request=load,refresh)=>createPeerLab({load:request,sha256,refresh});
  const read=(lab,i)=>lab.view(states[i],calibration);
  async function initial(lab,i) {
    requireState(read(lab,i).status==='loading','First load missing');
    await lab.settled();
    return read(lab,i);
  }
  let headers;
  const cold=make(async options=>{
    const response=await load(options);
    headers=clock();
    return response;
  });
  const a=await initial(cold,0),end=clock();
  const expected=[requireReady(a),requireReady(read(cold,1))];
  requireState(gate.calls.files===1 && gate.calls.modules===1 && headers!==undefined,'Lazy lifecycle');
  const timing={first:end-first,import:imported-first,toHeaders:headers-first};
  const rotating=make(),same=make();
  unchanged(await initial(rotating,1),expected[1]);
  unchanged(await initial(same,0),expected[0]);
  const samples={initial:[],alternating:[],repeat:[]};
  const keys=Object.keys(samples);
  for(let n=0;n<28;n++) {
    for(let offset=0;offset<3;offset++) {
      const key=keys[(n+offset)%3], i=key==='repeat'?0:n%2;
      const start=clock();
      const result=key==='initial'?await initial(make(),i):read(key==='repeat'?same:rotating,i);
      const ms=clock()-start;
      unchanged(result,expected[i]);
      if(n>=3) samples[key].push(ms);
    }
  }
  requireState(gate.calls.files===31,'Unexpected warm fetch');
  const safety=await faults({make,read,states,expected,load,calibration});
  requireState(gate.calls.files===35 && gate.calls.modules===1,'Unexpected request total');
  requireState(before===JSON.stringify(states),'Review changed');
  return {safety,expected,timing,samples,...gate.calls};
}
