import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {prepare,score} from '../../../scripts/bench/engine-blind.mjs';
import {compareVotes} from './votes.mjs';

const study='research/experiments/E315-moves-recognition';
const [run,dest,...responses]=process.argv.slice(2);
assert(/^D021-main-\d+$/.test(run)&&/^kit-[a-zA-Z0-9-]+$/.test(dest));
const root='research/runs/E315/',from=root+run+'/',out=root+dest;
const revision=head(),{data}=await permission('test');
const code=await fingerprints([study+'/kit.mjs',study+'/votes.mjs',study+'/D021.json',study+'/D021-replay.json',
  'scripts/bench/engine-blind.mjs','scripts/bench/engine-blind.template.html','lib/chess.js']);
committed(code,revision);
const parent=await read(study+'/D021.json'),replay=await read(study+'/D021-replay.json');
await locked(parent.code,parent.revision);
assert.deepEqual(parent,await read(from+'run.json'));
assert.equal(hash(json(data.receipt)),parent.receipt);
assert.equal(parent.result,replay.result);assert.deepEqual(parent.review,replay.review);
async function admitted(k){
  const bytes=await readFile(from+k+'.json');
  assert.equal(hash(bytes),parent.review[k]);
  return JSON.parse(bytes);
}
const record={revision,code,parent:parent.result,source:parent.review,receipt:data.receipt,run,dest};
if(!responses.length){
  const packet=await admitted('publicPacket');
  prepare(packet,out,3);
  const files=await fingerprints(['private-key.json','reviewer-01.html','reviewer-02.html','reviewer-03.html'].map(f=>out+'/'+f));
  await writeFile(out+'/receipt.json',json({...record,files}),{flag:'wx'});
  console.log('Prepared',packet.pairs.length,'pairs, three counterbalanced local copies in',out);
}else{
  const log=await read(out+'/receipt.json');
  assert.deepEqual(log.source,parent.review);assert.deepEqual(log.receipt,data.receipt);
  assert.deepEqual(log.files,await fingerprints(Object.keys(log.files)));
  const votes=score(await read(out+'/private-key.json'),await Promise.all(responses.map(read)));
  const result=compareVotes(await admitted('privatePredictions'),votes);
  const summary={...record,votes,inputs:Object.values(await fingerprints(responses)),result};
  await writeFile(out+'/scored-'+Date.now()+'.json',json(summary),{flag:'wx'});
  console.log('Responses',votes.received,'eligible',votes.qualified,'decisive comparisons',result.decisive);
}
