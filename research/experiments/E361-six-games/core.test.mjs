// Authored synthetic positions. Mock UCI records exercise exact binding
// and cache behavior, without Stockfish, game files or fitted parameters.
import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {pack,unpack,sharedPrefixes} from '../E282-rating-models/evidence.mjs';
import {mask,searchGame,key} from '../E314-fresh-800/sparse.mjs';
import {asCompact,checkCompact,checkPayload,count,insert,limit,pilot,projection} from './core.mjs';

const players=[{color:'w',id:'light'},{color:'b',id:'dark'}];
const moves='f2f3 e7e5 h2h3 d8h4 g2g3'.split(' ');
const game={players,moves,focal:'light',decisionCounts:{w:2,b:2}};
const signature={id:'synthetic',i:1,n:'nodes19',game:'example'};
const shared=sharedPrefixes([game,game]);
const selected=mask(Chess,game,'w');
const budget={kind:'nodes',value:20000};
const cfg={config:{budget}};
const compact=bestmove=>({bestmove,score:{cp:2,wdl:[5,991,4]}});
function raw(bestmove){
  const line='info depth 10 score cp 2 wdl 5 991 4 nodes 20000 pv '+bestmove;
  return {...compact(bestmove),pv:bestmove,nodes:20000,depth:10,elapsedMs:1,rawInfo:line,finalSearchInfo:line};
}
const fake=log=>({async search(history,r,value){
  assert.deepEqual(value,budget);
  log.push(key(history,r));
  return raw(r??(history.length?'h2h3':'e2e4'));
}});
const run=(engine,cache)=>searchGame(engine,game,cfg,cache,shared,signature,()=>false,selected);

test('pilot spans queue and projects time at eight workers and bounded bytes',()=>{
  assert.equal(limit,8);
  assert.equal(count,6645);
  assert.equal(new Set(pilot).size,24);
  assert(pilot[0]>0&&pilot.at(-1)<count);
  const a={done:24,workerMs:720000,compressed:1000,plies:100,totalPlies:4000};
  assert.deepEqual(projection(a),{hours:1,bytes:40000,pass:true});
  assert.equal(projection({...a,workerMs:1500000}).pass,false);
  assert.equal(projection({...a,compressed:4*2**20}).pass,false);
  assert.throws(()=>projection({...a,done:23}));
});

test('same pending prefix shared across workers, played restriction distinct, forced and opposing moves skipped',async()=>{
  assert.deepEqual([...selected],[0,2]);
  const calls=[],cache=new Map();
  const [a,b]=await Promise.all([run(fake(calls),cache),run(fake(calls),cache)]);
  assert.deepEqual(calls,['|','|f2f3','f2f3 e7e5|']);
  assert.equal(a.calls+b.calls,3);
  assert.equal(a.hits+b.hits,3);
  assert.equal(a.rows[1],null);
  assert.equal(a.rows[4],null);
  const observed=new Map();
  for(const p of [a,b])checkPayload(Chess,game,p,new Map(),shared,observed);
  const c=await run(fake(calls),observed);
  assert.equal(c.calls,0);assert.equal(c.hits,3);
  checkPayload(Chess,game,c,new Map(),shared,new Map());
});

test('archived exact hits require matching scores at full prefix and restriction',async()=>{
  const known=new Map([['|',compact('e2e4')],['|f2f3',compact('f2f3')],['e7e5|',compact('g2g4')]]);
  const calls=[],p=await run(fake(calls),new Map(known));
  assert.deepEqual(calls,['f2f3 e7e5|']);
  assert.equal(p.hits,2);
  checkPayload(Chess,game,p,known,shared,new Map());
  assert.throws(()=>checkPayload(Chess,game,p,new Map(),shared,new Map()));
  assert.throws(()=>insert(known,'|',compact('d2d4')));
});

test('checkpoint corruption, wrong identity, raw proof and root mismatch fail',async()=>{
  const p=await run(fake([]),new Map()),bytes=pack(p);
  assert.deepEqual(unpack(bytes,signature),p);
  assert.throws(()=>unpack(bytes,{...signature,i:9}));
  const damaged=Buffer.from(bytes);
  damaged[damaged.length-5]^=1;
  assert.throws(()=>unpack(damaged,signature));
  for(const edit of [
    q=>q.rows[0][0].score.cp++,
    q=>q.rows[0][0].score.wdl[0]++,
    q=>q.rows[0][0].nodes++,
    q=>q.rows[0][1].restricted='e2e4',
    q=>q.rows[0][0].bestmove='f3f5',
    q=>q.rows[0][0].rawInfo+=' lowerbound',
    q=>q.rows[0].pop(),
    q=>q.rows[2]=null,
    q=>q.rows[4]=q.rows[2],
    q=>q.calls++
  ]){
    const changed=structuredClone(p);edit(changed);
    assert.throws(()=>checkPayload(Chess,game,changed,new Map(),shared,new Map()));
  }
});

test('full dense and focal compact paths require matching ordered legal games',async()=>{
  const p=await run(fake([]),new Map());
  const sparse=p.rows.map(pair=>pair===null?null:pair.map(asCompact));
  const dense=sparse.map((pair,i)=>pair??[asCompact(compact(game.moves[i]))]);
  const checks=new Map();
  checkCompact(Chess,game,dense,false,shared,checks);
  checkCompact(Chess,game,sparse,true,shared,checks);
  assert.throws(()=>checkCompact(Chess,game,sparse,false,shared,checks));
  assert.throws(()=>checkCompact(Chess,game,dense,true,shared,checks));
  assert.throws(()=>checkCompact(Chess,{...game,focal:'dark'},sparse,true,shared,checks));
  sparse[0][0][1]++;
  assert.throws(()=>checkCompact(Chess,game,sparse,true,shared,checks));
});

test('an unrestricted exact recovery costs two calls, preserving its original key',async()=>{
  const p=await run(fake([]),new Map());
  p.rows[0][0].exactRecovery=true;p.calls++;
  checkPayload(Chess,game,p,new Map(),shared,new Map());
  p.rows[0][1].exactRecovery=true;p.calls++;
  assert.throws(()=>checkPayload(Chess,game,p,new Map(),shared,new Map()));
});
