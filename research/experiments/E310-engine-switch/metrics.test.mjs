import test from 'node:test';
import assert from 'node:assert/strict';
import {pair,line,shifts,display,summary} from './metrics.mjs';
const a={id:'a',color:'w',rating:1100,n:20,split:'train',shipped:1000,quality:70,sf18Quality:70};
test('display clamps before rounding and rejects missing predictions',()=>{
  assert.deepEqual([-10,24,25,4999,5200].map(display),[0,0,50,5000,5000]);
  assert.throws(()=>display(null));
});
test('join rejects missing, duplicate and inconsistent records',()=>{
  assert.throws(()=>pair([a],[a,a]));
  for(const x of [{color:'b'},{rating:1101},{n:19},{split:'test'}])assert.throws(()=>pair([a],[{...a,...x}]));
});
test('strict reversal excludes ties and includes exact thresholds',()=>{
  const x=shifts([{id:'a',rating:950,x:900,y:1000},{id:'a',rating:1000,x:1000,y:500}],'x','y');
  assert.deepEqual([x.games,x.reversed,x.ge100,x.ge300,x.ge500,x.mean],[1,1,2,1,1,-200]);
});
test('unsupported peer falls back to the correct engine and stays out of paired peers',()=>{
  const model=n=>({bandwidth:200,peers:Array.from({length:n},()=>({weight:1,quality:70,rating:1100}))});
  const r=line([a,{...a,shipped:850}],{context:{model:model(5),sf19:{model:model(30)}}});
  const s=summary([r],[r]);
  assert.deepEqual([r.c18,r.c19,r.bridge,s.toPeer,s.peerBoth.sides,s.movesAll.loweredAgain],[1000,1100,null,1,0,1]);
  assert.equal(summary([],[]).movesAll.mae19,null);
});
