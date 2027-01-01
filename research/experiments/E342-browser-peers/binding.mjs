// Guarded entry point supplies archive bytes only after training admission.
import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {createPeerLab} from '../E337-peer-runtime/runtime.mjs';
import {encodeReference,sha256} from '../E337-peer-runtime/reference.mjs';
import {bind,proofPaths,modelPaths,shipped,openFits,dependencies} from '../E339-peer-parity/binding.mjs';
import {verifyColumns,completed,verifyViews} from '../E339-peer-parity/checks.mjs';
import {sources,study} from '../E339-peer-parity/sources.mjs';

export const proofs={main:study+'/main.json',replay:study+'/replay.json',results:study+'/results.json'};
export const allowed=[...Object.values(proofs),...Object.values(proofPaths),...Object.values(modelPaths),shipped];
const digest=value=>hash(json(value));
const normalized=bytes=>bytes.toString('utf8').replaceAll('\r\n','\n');
const oldInputs=[...Object.values(proofPaths),...Object.values(modelPaths),shipped].sort();
export function verifyRegistration({main,replay,results},receipt,code) {
  assert.equal(receipt.purpose,'train');
  assert.equal(main.stage,'main');
  assert.equal(replay.stage,'replay');
  for(const key of ['revision','role','code','receipt','inputs','binding','collection','membership',
    'protocols','fitRevision','priorRevision','result']) assert.deepEqual(main[key],replay[key],key);
  assert.match(main.revision,/^[0-9a-f]{40}$/);
  assert.equal(main.role,'training-reference parity only');
  assert.equal(main.receipt,digest(receipt));
  assert.deepEqual(Object.keys(main.inputs).sort(),oldInputs);
  assert.deepEqual(Object.keys(main.code).sort(),[...sources].sort());
  for(const path of sources) {
    assert.match(code[path],/^[0-9a-f]{64}$/);
    assert.equal(main.code[path],code[path],path);
  }
  for(const sha of Object.values(main.inputs)) assert.match(sha,/^[0-9a-f]{64}$/);
  assert.equal(main.result,digest(results));
  const {counts}=results.parity;
  assert.equal(counts.supportBits,5000);
  assert.equal(counts.ratings,5000);
  assert.equal(counts.available+counts.unsupported,5000);
  assert.ok(counts.available>0 && counts.ties>0);
  assert.equal(results.views.sides,4);
  assert.match(results.views.sha256,/^[0-9a-f]{64}$/);
  assert.match(results.payloadSha256,/^[0-9a-f]{64}$/);
  assert.equal(results.sizes.binary.raw,300649);
}

export async function artifacts({bytes,committed,code,receipt,verifyArtifact}) {
  assert.equal(receipt.purpose,'train');
  const matched={...code};
  function parse(paths,read) {
    return Object.fromEntries(Object.entries(paths).map(([name,path])=>{
      const text=normalized(read(path));
      matched[path]=hash(text);
      return [name,JSON.parse(text)];
    }));
  }
  const registered=parse(proofs,bytes);
  verifyRegistration(registered,receipt,code);
  const {main,results}=registered;
  committed(main.code,main.revision);
  function checked(path) {
    assert.ok(oldInputs.includes(path));
    const data=bytes(path);
    assert.equal(hash(data),main.inputs[path],path);
    return data;
  }
  const records=parse(proofPaths,checked);
  const binding=bind(records,receipt,matched);
  assert.deepEqual(main.binding,binding);
  for(const key of ['collection','membership','protocols']) assert.equal(main[key],records.run[key]);
  assert.equal(main.fitRevision,records.run.revision);
  assert.equal(main.priorRevision,records.old.revision);
  for(const run of [records.run,records.old]) committed(dependencies(run),run.revision);
  const fits=openFits(binding,checked,verifyArtifact);
  const payload=encodeReference(fits.reference,fits.models.five);
  verifyColumns(payload,fits.reference);
  const content=await sha256(payload);
  assert.equal(content,results.payloadSha256);
  const fixtures=completed(fits.calibration);
  assert.deepEqual(await verifyViews(fits,payload,content,fixtures),results.views);
  const expected=await projections(payload,content,fixtures.map(f=>f.state),fits.calibration);
  assert.equal(hash(JSON.stringify(expected)),results.views.sha256);
  const states=fixtures.map(({state:{calibrated,...state}})=>state);
  return {states,expected,payload,content,calibration:fits.calibration,verified:main.result};
}

export async function projections(payload,content,states,calibration) {
  const lab=createPeerLab({load:()=>new Response(payload),sha256:content});
  const sides=[];
  for(const state of states) {
    lab.view(state,calibration);
    await lab.settled();
    const view=lab.view(state,calibration);
    assert.equal(view.status,'ready');
    assert.ok(view.w && view.b);
    sides.push(view.w,view.b);
  }
  return sides;
}
