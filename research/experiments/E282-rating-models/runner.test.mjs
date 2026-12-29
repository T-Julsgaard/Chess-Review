import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {acquire} from './runner.mjs';
import {clocks} from './panel.mjs';
import {pack,unpack,validate,searchGame,sharedPrefixes,projection,queue} from './evidence.mjs';

const game={id:'a',moves:['e2e4','e7e5'],split:'train',depth:true};
const other={...game,id:'b',moves:['e2e4','c7c5'],depth:false};
const cfg={config:{budget:{}}};
function fake(){
  return {calls:0,async search(history,restricted){
    this.calls++;
    const bestmove=restricted||(history.length?'c7c5':'e2e4');
    const info='info depth 1 score cp 2 wdl 1 998 1 pv '+bestmove;
    return {bestmove,rawInfo:info,pv:bestmove,nodes:1,elapsedMs:1,score:{cp:2,wdl:[1,998,1]},finalSearchInfo:info};
  }};
}
test('interruption discards in-flight evidence, resume reuses validated prefixes',async()=>{
  const e=fake(),cache=new Map(),shared=sharedPrefixes([game,other]),sig={run:'a'};
  assert.equal(await searchGame(e,game,cfg,cache,shared,sig,()=>e.calls>0),null);
  const a=await searchGame(e,game,cfg,new Map(),shared,sig,()=>false);
  assert.equal(a.calls,3);
  const bytes=pack(a),saved=unpack(bytes,sig),fresh=new Map();
  validate(saved,game,fresh,shared);
  assert.equal((await searchGame(e,other,cfg,fresh,shared,{},()=>false)).calls,0);
  assert.throws(()=>unpack(bytes,{run:'b'}));
  assert.throws(()=>unpack(bytes.subarray(0,-4),sig));
  saved.rows[1].pop();
  assert.throws(()=>validate(saved,game));
});
test('controller lock is exclusive and recovers after exit',async()=>{
  const key='E282test'+process.pid;
  const first=await acquire(key);
  try{await assert.rejects(acquire(key),{code:'EADDRINUSE'})}
  finally{first.close();await once(first,'close')}
  (await acquire(key)).close();
});
test('roles, depth selection and incomplete clocks',()=>{
  const games=[{...other,split:'test'},game,other];
  assert.deepEqual(queue(games,'depth18'),[game]);
  assert.equal(queue(games,'nodes18').at(-1).split,'test');
  assert.deepEqual(clocks('[%clk 0:02:21.5]',1),[141.5]);
  assert.equal(clocks('[%clk 0:02:21]',2),null);
});
test('pilot caps apply across protocols and all twelve workers',()=>{
  const a={plies:60,totalPlies:6000,workerMs:4320000,compressed:100};
  assert.equal(projection({a,b:a,c:a}).hours,30);
  assert(!projection({a,b:a,c:a,d:a}).pass);
  assert(!projection({a:{...a,compressed:50000000}}).pass);
});
