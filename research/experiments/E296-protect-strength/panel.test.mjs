import test from 'node:test';
import assert from 'node:assert/strict';
import {bucket,targets} from './panel.mjs';
import {validate} from '../E294-decisive-mistakes/panel.mjs';

test('reject duplicate opponents, nonchronological groups and switching time controls',()=>{
  const games=[1,2,3].map(i=>({at:String(i),stratum:'lower',timeControl:'180+0',sourceMonth:'synthetic',
    focal:'one',players:[{id:'one',rating:990+i*9},{id:'other'+i,rating:1000}]}));
  validate(games);
  for(const x of [{timeControl:'300+0'},{players:games[0].players},{at:'2'},{focal:'two'}])
    assert.throws(()=>validate([games[0],games[1],{...games[2],...x}]));
});
import {validate as frame} from './source.mjs';
test('archive range admits bounded consecutive frames only',()=>{
  const s={month:'2026-06',url:'synthetic',frames:[{archiveBytes:1e9,start:600000000,end:600000005}]};
  const f={url:s.url,archiveBytes:1e9,start:531230001,end:531230050,bytes:50};
  frame(s,f);
  frame(s,f,{end:f.start-1});
  assert.throws(()=>frame(s,f,{end:f.start}));
  for(const x of [{url:'other'},{archiveBytes:42},{bytes:49},{bytes:9*2**20},{start:1,end:50}])
    assert.throws(()=>frame(s,{...f,...x}));
  assert.throws(()=>frame({...s,frames:[{...f}]},f));
});
test('general sampling precedes every rating quota, including upper bands',()=>{
  for(const band of ['below','lower','midLow','midHigh','upper']){
    assert.equal(bucket({calibrate:targets.calibrate,general:targets.general-1},band),'general');
    assert.equal(bucket({calibrate:targets.calibrate,general:targets.general},band),band);
  }
  assert.equal(targets.upper,0);
  assert.equal(bucket({calibrate:599,general:0},'below'),'calibrate');
});
