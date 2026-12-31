// Authored controls only. Never import the guarded study entry point here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {pool,rows,review} from '../E337-peer-runtime/synthetic.mjs';
import {encodeReference,sha256,readReference,BYTES} from '../E337-peer-runtime/reference.mjs';
import {bind,openFits,proofPaths,modelPaths,june,prior,ledger,shipped,dependencies} from './binding.mjs';
import {verifyColumns,compareFits,completed,verifyViews} from './checks.mjs';
import {sizeReport,budget,cost,summarize} from './cost.mjs';
import {study,sources} from './sources.mjs';

const synthetic={models:{five:pool()},reference:rows(i=>({rating:300+(i*73)%2100,rms:(i%401)/4})),
  calibration:review().calibration};
const payload=encodeReference(synthetic.reference,synthetic.models.five);
const digest=await sha256(payload);
const model=await readReference(new Response(payload),digest);
const sha=value=>hash(json(value));
const plain=value=>hash(JSON.stringify(value));

test('source-only exports cover the declared static code dependencies and omit fitted files',()=>{
  const shell=readFileSync(study+'/replay.ps1','utf8').replaceAll('\r\n','\n');
  const list=shell.split('$paths=@(\n')[1].split('\n)')[0].split('\n').map(s=>s.trim().slice(1,-1));
  assert.deepEqual(list,sources);
  assert.equal(new Set(list).size,list.length);
  for(const path of list) {
    assert.ok(path==='package.json'||/\.(?:mjs|js|ps1|md)$/.test(path),path);
    if (!/\.m?js$/.test(path)) continue;
    const source=readFileSync(path,'utf8');
    for (const match of source.matchAll(/^(?:import|export)\s+(?:[^;'"]*?\sfrom\s*)?['"](\.[^'"]+)['"]/gm)) {
      const file=posix.join(posix.dirname(path),match[1]);
      assert.ok(list.includes(file),file);
    }
  }
});

function provenance() {
  const receipt={purpose:'train',fixture:true};
  const rev='1'.repeat(40), fake=hash('synthetic'), shape={sha256:fake,uncompressedSha256:fake,bytes:1024};
  const manifest={id:'D025',design:{fit:{strata:{data:10000}}},receipt:sha({...receipt,purpose:'collect'})};
  const config={majorVersion:19,budget:{kind:'nodes',value:20000},
    options:{Hash:32,Threads:1,MultiPV:1,'Skill Level':20,UCI_LimitStrength:false,UCI_ShowWDL:true,UCI_Chess960:false},
    position:'startpos with full move history',reset:'ucinewgame + Clear Hash + isready before every search',
    perspective:'side to move at root',network:'nn-61e7af4bb97d.nnue',
    loaderSha256:'d3344124ab067fb0b90ee77873bb8e9fbf5fc01bc525fe714b0f942581e889e6',
    wasmSha256:'57ac2d72312aba346760e3f173f687a8c211208e97a87268436f7f0e10bb5387'};
  const protocols={nodes19:{config,digest:plain(config)}};
  const fitting=ledger+'/fit-nodes19.json.gz';
  const binding={protocols,dataset:sha(manifest),receipt:manifest.receipt};
  const inventory={binding,id:plain(binding),stage:'collection',files:{[fitting]:{sha256:fake}}};
  const earlier={[prior+'/model.mjs']:fake,'lib/public-scoring.js':fake,[shipped]:fake};
  const old={stage:'train',receipt:sha(receipt),result:fake,model:shape,code:earlier,inputs:{},revision:rev};
  const oldReplay=structuredClone({...old,stage:'replay'});
  const code={...earlier,[june+'/quality.mjs']:fake,[proofPaths.old]:sha(old),
    [proofPaths.oldReplay]:sha(oldReplay),[proofPaths.manifest]:sha(manifest),[proofPaths.inventory]:sha(inventory)};
  const result={sides:30000,histories:10000};
  const run={stage:'main',task:'train',role:'June general fit',receipt:sha(receipt),result:sha(result),
    dataset:sha(manifest),collection:inventory.id,protocols:sha(protocols),membership:fake,
    artifacts:{[modelPaths.models]:fake,[fitting]:fake},code,revision:rev,model:shape};
  const replay=structuredClone({...run,stage:'replay'});
  return {records:{run,replay,result,old,oldReplay,manifest,inventory},receipt,code:structuredClone(code)};
}

test('training and replay proofs, earlier dependency, role and calibration are mandatory',()=>{
  const {records,receipt,code}=provenance();
  const extra={...records.old.code,'unregistered.mjs':hash('x'),'other/results.json':hash('y')};
  assert.deepEqual(dependencies({code:extra}),records.old.code);
  assert.equal(bind(records,receipt,code).calibration,hash('synthetic'));
  assert.throws(()=>bind(records,{...receipt,purpose:'test'},code));
  assert.throws(()=>bind(records,receipt,{...code,[june+'/quality.mjs']:hash('stale')}));
  for (const mutate of [
    r=>r.run.stage='replay', r=>r.replay.model.sha256=hash('other'),
    r=>r.oldReplay.stage='train', r=>r.oldReplay.model.bytes++,
    r=>r.oldReplay.receipt=hash('no'), r=>r.result.sides--,
    r=>r.manifest.design.fit.strata.data++, r=>r.inventory.binding.protocols.nodes19.config.options.Hash=16,
    r=>r.run.task=r.replay.task='test',
    r=>r.run.artifacts[modelPaths.models]=r.replay.artifacts[modelPaths.models]=hash('wrong'),
    r=>r.run.code[shipped]=r.replay.code[shipped]=hash('replaced'),
    r=>r.run.code['../game.pgn']=r.replay.code['../game.pgn']=hash('forbidden'),
  ]) {
    const changed=structuredClone(records);
    mutate(changed);
    assert.throws(()=>bind(changed,receipt,code));
  }
});

test('both synthetic model files require size and byte identities before decode',()=>{
  const store={}, binding={};
  store[shipped]=Buffer.from(json(synthetic.calibration));
  binding.calibration=hash(store[shipped]);
  for (const [name,value] of [['reference',synthetic.reference],['models',{five:pool(5700)}]]) {
    const plain=Buffer.from(JSON.stringify(value)), data=gzipSync(plain);
    store[modelPaths[name]]=data;
    binding[name]={bytes:data.length,sha256:hash(data),uncompressedSha256:hash(plain)};
  }
  function verify(bytes,entry,name) {
    assert.ok(Object.values(modelPaths).includes(name));
    assert.equal(bytes.length,entry.bytes);
    assert.equal(hash(bytes),entry.sha256);
    const decoded=gunzipSync(bytes);
    assert.equal(hash(decoded),entry.uncompressedSha256);
    return decoded;
  }
  const load=b=>openFits(b,name=>store[name],verify);
  assert.equal(load(binding).reference.length,30000);
  assert.throws(()=>load({...binding,calibration:hash('wrong')}));
  for (const key of ['models','reference']) for (const field of ['sha256','uncompressedSha256','bytes']) {
    const bad=structuredClone(binding);
    bad[key][field]=field==='bytes'?0:hash('wrong');
    assert.throws(()=>load(bad));
  }
});

test('synthetic numerical pilot exercises ties, coverage, exact oracle, controls and both views',async()=>{
  verifyColumns(payload,synthetic.reference);
  const damaged=payload.slice();
  damaged[60024]^=1;
  assert.throws(()=>verifyColumns(damaged,synthetic.reference));
  const result=compareFits(synthetic,model,{ratings:[1,1200,1225,5000]});
  assert.equal(result.counts.ratings,4);
  assert.ok(result.counts.ties>0 && result.counts.controls>0);
  assert.equal(result.counts.available+result.counts.unsupported,4);
  const broken={...model,prior:()=>false};
  assert.throws(()=>compareFits(synthetic,broken,{ratings:[1200]}));
  const views=await verifyViews(synthetic,payload,digest,completed(synthetic.calibration));
  assert.equal(views.sides,4);
});

test('fake clock, excluded warmups, pilot stops, nearest-rank p95 and byte accounting',async()=>{
  let tick=0,steps=0;
  const report=await cost({fixtures:completed(synthetic.calibration),calibration:synthetic.calibration,
    payload,sha256:digest,clock:()=>tick++,check:()=>steps++});
  assert.equal(steps,28);
  assert.equal(tick,28*3*2);
  for(const metric of Object.values(report)) {
    assert.equal(metric.samples.length,25);
    assert.equal(metric.p95,1);
    assert.equal(metric.passes,true);
  }
  assert.equal(summarize(Array.from({length:25},(_,i)=>i),23).p95,23);
  assert.equal(summarize(Array(25).fill(8),8).passes,false);
  assert.throws(()=>budget(0,7200,40));
  assert.throws(()=>budget(0,1200000,41));
  budget(0,7199,40);
  assert.equal(sizeReport(payload,synthetic.reference).binary.raw,BYTES);
});
