import {calibratedReview} from '../../../lib/calibrated-review.js';
import {adapter,ordinary,exercise} from './flow.mjs';

const api=globalThis.browser ?? globalThis.chrome;
const asset=name=>api.runtime.getURL(name);
const config=await (await fetch(asset('callback.json'))).json();
const page=location.search==='?developer'?'developer':'ordinary';

async function send(data) {
  const response=await fetch(config.endpoint,{method:'POST',credentials:'omit',
    redirect:'error',cache:'no-store',body:JSON.stringify({page,...data})});
  if(!response.ok) throw Error('Local receipt failed');
}

async function start() {
  const get=async name=>{
    const response=await fetch(asset(name));
    if(!response.ok) throw Error('Missing local setup');
    return response.json();
  };
  const [states,calibration]=await Promise.all([get('controls.json'),get('calibration.json')]);
  for(const s of states) {
    s.calibrated=calibratedReview(s.positions,s.bests,calibration,s.players,s.settings.ratingMode);
  }
  const gate=adapter(async()=>{
    const [runtime,digest]=await Promise.all([
      import('../E337-peer-runtime/runtime.mjs'),import('../../../digest.js')
    ]);
    return {createPeerLab:runtime.createPeerLab,sha256:digest.sha256};
  },({signal})=>fetch(asset('reference.bin'),{cache:'no-store',signal}));
  const identity={agent:navigator.userAgent,protocol:location.protocol,visibility:document.visibilityState};
  if(page==='ordinary') {
    const result=await ordinary(states,gate);
    const exposed=performance.getEntriesByType('resource').map(e=>e.name);
    const unwanted=exposed.filter(url=>/E337-peer-runtime|reference\.bin|digest\.js/.test(url)).length;
    await send({identity,result,exposed:exposed.length,unwanted});
    location.replace(asset('audit.html')+'?developer');
    return;
  }
  const result=await exercise({states,calibration,gate,clock:()=>performance.now()});
  await send({identity,result});
}
try {await start();}
catch(error) {
  await send({failure:String(error?.message||'Browser error').slice(0,200)});
}
