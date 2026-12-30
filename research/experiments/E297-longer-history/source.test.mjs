import test from 'node:test';
import assert from 'node:assert/strict';
import {validate as frame} from './source.mjs';
test('archive range admits bounded consecutive frames only',()=>{
  const s={month:'2026-06',url:'synthetic',frames:[{archiveBytes:1e9,start:600000000,end:600000005}]};
  const f={url:s.url,archiveBytes:1e9,start:761290001,end:761290050,bytes:50};
  frame(s,f);
  frame(s,f,{end:f.start-1});
  assert.throws(()=>frame(s,f,{end:f.start}));
  for(const x of [{url:'other'},{archiveBytes:42},{bytes:49},{bytes:9*2**20},{start:1,end:50}])
    assert.throws(()=>frame(s,{...f,...x}));
  assert.throws(()=>frame({...s,frames:[{...f}]},f));
  const saved={...s,frames:[{...f,sha256:'example'}]};
  frame(saved,{...f,skip:'registered',sha256:'example'});
  assert.throws(()=>frame(saved,{...f,skip:'registered',sha256:'wrong'}));
  assert.throws(()=>frame(saved,{...f,skip:'registered',sha256:'example',bytes:49,end:f.end-1}));
});
