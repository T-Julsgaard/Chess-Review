import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {availableParallelism} from 'node:os';
import {legacy,fixture,virtualClock,evidence,requests,info,hashes,digest,read} from './fixture.mjs';
import {observe,sweep} from './watch.mjs';

export function held() {
  const clock=virtualClock(),signal=new AbortController(),pending=Promise.withResolvers();
  let active=true,terminate=0,send;
  const notices=[];
  const job={start(fn){send=fn;return pending.promise;},terminate(){terminate++;}};
  const result=observe({job,fen:requests[0].fen,clock,current:()=>active,signal:signal.signal,
    onSlow:notice=>notices.push(notice)});
  return {clock,signal,pending,notices,result,send,stale(){active=false;},terminated:()=>terminate};
}

export async function cases() {
  const observation={};
  for(const name of ['timely','progress','silent','repeated','endless','cancel','stale','late']) {
    const x=held(),{clock,send,pending,result}=x;
    if(name!=='silent') {
      clock.advance(4000);
      send(info(7,1,1000));send(info(7,2,1000));
    }
    switch(name) {
      case 'timely': clock.advance(8000);break;
      case 'progress':
        clock.advance(9000);send(info(14,1,12000));send(info(14,2,12000));
        clock.advance(7000);send(info(16,1,30000));send(info(16,2,30000));break;
      case 'silent': clock.advance(15000);break;
      case 'repeated':
        for(let i=0;i<3;i++) {
          clock.advance(5000);send(info(7,1,1000));send(info(7,2,1000));
        }
        break;
      case 'endless':
        for(let i=1;i<=6;i++) {clock.advance(10000);send(info(7,1,1000+i));}
        break;
      case 'cancel': x.signal.abort();break;
      case 'stale': x.stale();break;
      case 'late': clock.skip(18000);break;
    }
    const original=evidence();
    pending.resolve(original);
    const {value,...status}=await result;
    if(status.code==='completed') assert.strictEqual(value,original);
    else assert.equal(value,undefined);
    assert.equal(clock.size(),0);
    observation[name]={...status,terminations:x.terminated(),notices:x.notices};
  }
  return observation;
}

export async function baseline() {
  const app=fixture();
  const failure=await app.attempt();
  app.recover();
  const same=await app.attempt();
  app.reset();
  const reset=await app.attempt();
  app.reset();
  return {failure,same,reset};
}

export async function continuation(persist=false) {
  const clock=virtualClock(),app=fixture();
  let owned=0,opens=0;
  const result=await sweep({requests,clock,current:()=>true,deliver:app.deliver,
    open({id,attempt}) {
      assert.equal(owned++,0);
      opens++;
      return {
        start() {
          if(id===0&&(persist||attempt===1)) {
            clock.advance(15000);
            // A late apparently perfect result must never reach the receiver.
            return Promise.resolve(evidence(id));
          }
          return Promise.resolve(evidence(id));
        },
        terminate(){},release(){owned--;}
      };
    }});
  assert.equal(owned,0);
  return {...result,opens,stored:app.S.bests.map(b=>!!b.annotationSearch),unchanged:app.unchanged()};
}

export async function diagnostic() {
  return {source:{...hashes,files:Object.fromEntries(['watch.mjs','fixture.mjs','diagnostic.mjs',
    '../../../engine/progress.js','../../../lib/chess.js'].map(f=>[f,digest(read(f))]))},
    reference:{timely:await legacy(12000),slow:await legacy(20000)},
    currentScheduler:await baseline(),watch:await cases(),
    recovered:await continuation(),persistent:await continuation(true)};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  assert.equal(availableParallelism(),1);
  console.log(JSON.stringify(await diagnostic(),null,2));
}
