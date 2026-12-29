import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {ratingStats,interval,compare} from './metrics.mjs';
import {decode,encode,verifyLegal} from './compact.mjs';
import {stress} from './stress.mjs';

test('compact score round trip allows mate, preserves WDL and rejects illegal roots',()=>{
  for(const score of [{mate:3},{mate:-5,wdl:[0,0,1000]},{cp:0,wdl:[10,990,0]}]){
    const x={bestmove:'a2a3',score};
    assert.deepEqual(decode(encode({...x,pv:x.bestmove,rawInfo:'info depth 3 nodes 99 pv a2a3',depth:3,nodes:99})),x);
    const b=new Chess();
    assert.throws(()=>verifyLegal(b,[{bestmove:'a2a6'},x],x.bestmove));
    verifyLegal(b,[x],x.bestmove);
  }
  assert.throws(()=>decode(['e2e4',3,null]));
});
test('paired intervals resample games, not individual colors',()=>{
  const rows=[0,1,2].flatMap(id=>[1,-1].map(x=>({id,candidate:2,published:3+x})));
  assert.deepEqual(interval(rows,'published'),{games:3,gain:1,lower:1,upper:1});
  assert.equal(ratingStats([{rating:200},{rating:400}],()=>300).mae,100);
});
test('large overall gains can fail an adequately represented group',()=>{
  const rows=Array.from({length:500},(_,id)=>({id,rating:id<50?2550:1300,candidate:id<50?150:30,
    published:100,color:'b',month:'2026-07',increment:3,n:20}));
  const dev=compare(rows,'moves',['published']);
  const result=compare(rows,'moves',['published'],dev);
  assert(result.tests.published.pass);
  assert.deepEqual(result.blocked,[['rating/2500+','published']]);
  assert(!result.pass);
});
test('synthetic stress fixture replays legally and compares the fallback',()=>{
  const model={featureNames:['topRate'],coefficients:[1000,500],center:[0],scale:[1]};
  const cal={quality:{outcome:{slopePerPawn:.4},choice:{temperature:4}},movesOnly:{sf19:{model}}};
  const constant={constant:1800};
  const result=stress(Chess,cal,'sf19',{best:constant,noClock:constant,scale:0},
    ()=>({rank:.5,effective:50}),{peers:[{quality:80,weight:1,rating:1500}],bandwidth:200});
  assert.equal(result.boundaries[3200].current,1500);
  assert.equal(result.scenarios['10-top'].candidate,1800);
});
