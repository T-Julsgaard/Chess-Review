import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {read,hash,json} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {inspect} from './checks.mjs';
import {study} from './cases.mjs';

const {data}=await permission('inspect');
const admission=hash(json(data.receipt));
const sets=[];
for(const stage of ['test','replay']){
  const meta=await read(study+'/'+stage+'.json');
  assert.equal(meta.stage,stage);
  assert.equal(meta.receipt,admission);
  await locked(meta.code,meta.revision);
  const bytes=await readFile(study+'/'+stage+'-results.json');
  assert.equal(hash(bytes),meta.result);
  const {rows,checks}=JSON.parse(bytes);
  assert.deepEqual(checks,inspect(rows,stage));
  assert.deepEqual(checks.failures,[]);
  for(const {elapsedMs,t} of rows){
    assert(elapsedMs>=0);
    assert.equal(t.visibility,'visible');
    assert.equal(t.visible,2);
  }
  sets.push({meta,rows:rows.map(({elapsedMs,...r})=>r)});
}
const [a,b]=sets;
for(const k of ['code','revision','version','input','origin','receipt','export','hook','browser']){
  assert.deepEqual(a.meta[k],b.meta[k],k);
}
assert.deepEqual(a.rows,b.rows);
console.log('Verified both exports, input, receipt and all 34 untimed browser observations',hash(json(a.rows)));
