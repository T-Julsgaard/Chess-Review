import {test} from 'node:test';
import assert from 'node:assert/strict';
import {comparison} from './comparison.mjs';

const settings={bandwidth:200,mix:1};
const train=Array.from({length:50},(_,i)=>({split:'train',quality:40+i,context:{pieces:20},rating:1700}));
const game={n:20,context:{pieces:20},legacy:{contestedFraction:.7},sf18Quality:52,sf19Quality:88};
const sample={game,matches:{equal:13,first:12},scope:'lichess-blitz',rating:1650};

test('context uses the engine-specific game quality and never returns strength',()=>{
  const a=comparison('sf18',train,settings)(sample),b=comparison('sf19',train,settings)(sample);
  assert.equal(a.type,'comparison');assert.equal(a.percentile,25);assert.equal(a.label,'Below typical');
  assert.equal(b.type,'comparison');assert.equal(b.percentile,97);assert.equal(b.label,'Exceptional game');
  assert(!('estimate' in a)&&!('estimate' in b));
  assert.throws(()=>comparison('other',train,settings));
  assert.throws(()=>comparison('sf18',train,settings)({...sample,game:{...game,sf18Quality:null}}));
});
test('a changing panel cannot switch methods, including zero support or irrelevant recordings',()=>{
  for(const size of [1,5,19,21,30]){
    const fn=comparison('sf19',train.slice(0,size),settings);
    const r=fn(sample);
    assert.equal(r.type,size<20?'evidence':'comparison');
    assert(!('estimate' in r));
    assert.equal(fn({...sample,scope:'bot'}).reason,'bot');
    assert.equal(fn({...sample,scope:'unknown'}).reason,'pool');
    assert.equal(fn({...sample,rating:null}).reason,'unknown');
    assert.equal(fn({...sample,matches:{equal:20,first:19}}).reason,'perfect');
  }
});
test('ties get half credit and absence of rating does not fabricate a comparison',()=>{
  const fn=comparison('sf19',train.map(p=>({...p,quality:88})),settings);
  const tie=fn(sample);
  assert.equal(tie.percentile,50);
  assert.equal(tie.label,'Typical game');
  for(const rating of [0,null,undefined,NaN])assert.equal(fn({...sample,rating}).type,'evidence');
});
