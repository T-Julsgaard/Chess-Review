import test from 'node:test';
import assert from 'node:assert/strict';
import {compareVotes} from './votes.mjs';
test('synthetic consensus comparison keeps abstentions out of denominator',()=>{
  const keys={batch:'fixture',pairs:[1,2,3].map(id=>({id,signals:{x:{cleaner:'tie',a:1,b:1}}}))};
  const votes={batch:'fixture',pairs:[
    {id:3,consensus:{cleaner:'unresolved',a:'unresolved',b:'insufficient'}},
    {id:1,consensus:{cleaner:'a',a:'good',b:'bad'}},
    {id:2,consensus:{cleaner:'tie',a:'ordinary',b:'ordinary'}}]};
  const r=compareVotes(keys,votes);
  assert.deepEqual([r.decisive,r.ties,r.unresolved,r.good,r.bad,r.ordinary,r.excluded],[1,1,1,1,1,2,2]);
  assert.deepEqual(r.models.x,{correct:0,tied:1,credit:.5,good:1,bad:0,opposite:1,ordinaryExtreme:2});
  assert.throws(()=>compareVotes(keys,{...votes,batch:'other'}));
  assert.throws(()=>compareVotes(keys,{...votes,pairs:[votes.pairs[0]]}));
});
