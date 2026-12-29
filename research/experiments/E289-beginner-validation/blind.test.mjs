import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {schedule,example,html} from './blind.mjs';
test('every reviewer order covers every pair once in separate blocks',()=>{
  const plan=schedule(170);
  assert.equal(plan.length,51);assert.deepEqual(plan,schedule(170));
  for(let i=0;i<3;i++){
    const rows=plan.filter(p=>p.order===i).flatMap(p=>p.assignments);
    assert.equal(new Set(rows.map(r=>r.id)).size,170);
    assert(rows.some(r=>r.flip)&&rows.some(r=>!r.flip));
  }
});
test('offline demo has only board frames and the focal color',async()=>{
  const demo=example();
  for(const g of demo.pairs.flat()){
    assert.deepEqual(Object.keys(g),['side','frames']);assert.equal(g.frames.length,9);
  }
  const get=async f=>(await readFile(new URL(f,import.meta.url),'utf8')).replaceAll('\r\n','\n');
  assert.equal(await get('./demo.html'),html(await get('./review.html'),demo));
});
