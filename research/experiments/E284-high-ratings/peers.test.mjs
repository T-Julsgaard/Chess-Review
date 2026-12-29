import test from 'node:test';
import assert from 'node:assert/strict';
import {maximum} from './peers.mjs';
test('do not pass the recorded rating through as an adjusted maximum',()=>{
  const peers=Array.from({length:10},()=>({rating:2400,quality:90,weight:1}));
  const insufficient=maximum({bandwidth:200,peers});
  assert(insufficient.every(r=>!r.adjusted&&r.value===null));
  const supported=maximum({bandwidth:200,peers:[...peers,...peers,...peers]});
  assert(supported.every(r=>r.adjusted&&r.value>r.rating));
});
