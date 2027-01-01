// No guarded entry point import, browser, web-ext launch, game or fitted model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {posix} from 'node:path';
import JSZip from 'jszip';
import {calibratedReview} from '../../../lib/calibrated-review.js';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {pool,rows,review} from '../E337-peer-runtime/synthetic.mjs';
import {encodeReference,sha256} from '../E337-peer-runtime/reference.mjs';
import {createPeerLab} from '../E337-peer-runtime/runtime.mjs';
import {completed} from '../E339-peer-parity/checks.mjs';
import {sources as previous} from '../E339-peer-parity/sources.mjs';
import {verifyRegistration,projections,allowed,proofs} from './binding.mjs';
import {adapter,ordinary,exercise} from './flow.mjs';
import {inspect,ordinaryCheck} from './checks.mjs';
import {study,inspectZip,resources,peerFiles} from './bundle.mjs';
import {sources} from './sources.mjs';

const payload=encodeReference(rows(),pool());
const content=await sha256(payload);
const calibration=review().calibration;
const original=completed(calibration).map(f=>f.state);
const controls=JSON.parse(JSON.stringify(original.map(({calibrated,...state})=>state)));
const expected=await projections(payload,content,original,calibration);
const digest=value=>hash(json(value));

test('source-only export list closes static imports and excludes data',()=>{
  const shell=readFileSync(study+'/replay.ps1','utf8').replaceAll('\r\n','\n');
  const included=shell.split('$paths=@(\n')[1].split('\n)')[0].split('\n').map(s=>s.trim().slice(1,-1));
  assert.deepEqual(included,sources);
  assert.equal(new Set(included).size,included.length);
  for(const path of included) {
    assert.ok(/^package(-lock)?\.json$/.test(path) || /\.(mjs|js|md|ps1)$/.test(path),path);
    if(!/\.m?js$/.test(path)) continue;
    const source=readFileSync(path,'utf8');
    for(const match of source.matchAll(/^(?:import|export)\s+(?:[^;'"]*?\sfrom\s*)?['"](\.[^'"]+)['"]/gm)) {
      const file=posix.join(posix.dirname(path),match[1]);
      assert.ok(included.includes(file),file);
    }
  }
  assert.ok(allowed.every(file=>!included.includes(file) && !/D026|\.pgn|\/test[-.]/.test(file)));
});

test('registration binds both E339 stages, code, inputs and deterministic result',()=>{
  const receipt={purpose:'train',fixture:true};
  const results={views:{sides:4,sha256:hash(JSON.stringify(expected))},payloadSha256:content,
    sizes:{binary:{raw:300649}},parity:{counts:{ratings:5000,available:4999,unsupported:1,ties:2,supportBits:5000}}};
  const code=Object.fromEntries(previous.map(path=>[path,hash(path)]));
  const inputs=Object.fromEntries(allowed.filter(p=>!Object.values(proofs).includes(p)).map(path=>[path,hash(path)]));
  const main={stage:'main',code,inputs,result:digest(results),receipt:digest(receipt),
    revision:'0'.repeat(40),role:'training-reference parity only',binding:{reference:'fixture'},
    collection:content,membership:content,protocols:content,fitRevision:'1'.repeat(40),priorRevision:'2'.repeat(40)};
  const records={main,replay:structuredClone({...main,stage:'replay'}),results};
  verifyRegistration(records,receipt,code);
  assert.throws(()=>verifyRegistration(records,{...receipt,purpose:'test'},code));
  for(const mutate of [
    r=>r.replay.stage='main', r=>r.replay.binding.reference='bad',
    r=>r.main.inputs['other.json']=r.replay.inputs['other.json']=content,
    r=>r.main.code[previous[0]]=r.replay.code[previous[0]]=hash('different'),
    r=>r.results.payloadSha256=hash('different'),
    r=>{r.results.parity.counts.ratings--;r.main.result=r.replay.result=digest(r.results);},
  ]) {
    const changed=structuredClone(records);
    mutate(changed);
    assert.throws(()=>verifyRegistration(changed,receipt,code));
  }
});

const identity={agent:'Chrome/150',protocol:'chrome-extension:',visibility:'visible'};
test('ordinary page refuses every non-RMS selection without loading any reference or module',async()=>{
  const fail=()=>{throw Error('Dormant path loaded resources');};
  const result=await ordinary(controls,adapter(fail,fail));
  const row={page:'ordinary',result,identity,unwanted:0,exposed:0};
  ordinaryCheck(row,'chrome');
  assert.throws(()=>ordinaryCheck({...row,unwanted:1},'chrome'));
  assert.throws(()=>ordinaryCheck(row,'firefox'));
  ordinaryCheck({...row,identity:{agent:'Firefox/150',protocol:'moz-extension:'}},'firefox');
});

test('fake clock and memory file verify the browser flow, cancellation, retry and exact display',async()=>{
  const states=structuredClone(controls);
  for(const s of states) {
    s.calibrated=calibratedReview(s.positions,s.bests,calibration,s.players,s.settings.ratingMode);
  }
  const gate=()=>adapter(async()=>({createPeerLab,sha256:content}),()=>new Response(payload));
  let tick=0;
  const off={page:'ordinary',result:await ordinary(states,gate()),identity,unwanted:0,exposed:0};
  const result=await exercise({states,calibration,gate:gate(),clock:()=>tick++});
  const on={page:'developer',identity,result};
  const checked=inspect([off,on],'chrome',expected);
  assert.equal(checked.cold.first,3);
  assert.equal(checked.stable.files,35);
  assert.equal(checked.stable.visible.length,4);
  assert.ok(Object.values(checked.delta).every(d=>d===0));
  for(const sample of Object.values(checked.warm)) {
    assert.equal(sample.samples.length,25);
    assert.equal(sample.p95,1);
  }
  for(const mutate of [
    r=>r.files++,r=>r.safety.aborted=false,r=>r.safety.corruptLoads++,
    r=>r.expected[0].w.estimate+=50,r=>r.expected[1].b.quality+=.001,
    r=>r.samples.alternating.pop(),r=>r.timing.toHeaders=1e6,
  ]) {
    const changed=structuredClone(result);
    mutate(changed);
    assert.throws(()=>inspect([off,{...on,result:changed}],'chrome',expected));
  }
});

test('browser bundles differ only by requested controls and four developer additions',()=>{
  const inputs={states:controls,calibration,payload,content};
  for(const browser of ['chrome','firefox']) {
    const read=file=>Buffer.from('fixture '+file);
    const {base,added}=resources(browser,inputs,read);
    assert.deepEqual(Object.keys(added),[...peerFiles,'reference.bin','digest.js']);
    assert.equal(hash(added['reference.bin']),content);
    assert.equal(Object.keys(added).some(p=>Object.hasOwn(base,p)),false);
    assert.equal(Object.hasOwn(base,'launch.js'),browser==='firefox');
    assert.equal(Object.hasOwn(base,'callback.json'),false);
    const manifest=JSON.parse(base['manifest.json']);
    assert.deepEqual(manifest.host_permissions,['http://127.0.0.1/*']);
    assert.equal(manifest.permissions,undefined);
    assert.throws(()=>resources(browser,{...inputs,content:hash('wrong')},read));
  }
});

test('small generated ZIP accepts byte-exact entries and rejects missing, extra or changed files',async()=>{
  const file='lib/synthetic.js',data=Buffer.from('fixture');
  const doc=new JSZip();
  doc.file(file,data);
  const bytes=await doc.generateAsync({type:'nodebuffer',compression:'DEFLATE'});
  await inspectZip(bytes,{[file]:data});
  await assert.rejects(inspectZip(bytes,{}));
  await assert.rejects(inspectZip(bytes,{[file]:Buffer.from('changed')}));
  await assert.rejects(inspectZip(bytes,{[file]:data,missing:data}));
});

test('memory bundle runs the client and makes no ordinary reference requests',async()=>{
  // Separate module identities model two documents. Only this serial test
  // process sees the fake page globals. No browser, profile or local server.
  const {base,added}=resources('chrome',{states:controls,calibration,payload,content},readFileSync);
  const endpoint='memory:report', replies=[];
  const files={...base,...added,'callback.json':Buffer.from(JSON.stringify({endpoint}))};
  for(const page of ['ordinary','developer']) {
    const root='chrome-extension://'+page+'/', loaded=[],requests=[],navigation=[],startup=[];
    let tick=0;
    const asset=address=>{
      assert.ok(address.startsWith(root),'Non-fixture address '+address);
      const file=address.slice(root.length);
      assert.ok(Object.hasOwn(files,file),'Missing bundle entry '+file);
      return files[file];
    };
    const mock={
      chrome:{runtime:{getURL:name=>root+name}},
      location:{protocol:'chrome-extension:',search:page==='ordinary'?'':'?developer',
        replace:target=>navigation.push(target)},
      document:{visibilityState:'visible'},navigator:{userAgent:'Chrome/150'},
      performance:{now:()=>tick++,getEntriesByType:()=>[]},
      fetch:async(address,options)=>{
        if(address===endpoint) {
          assert.equal(options.method,'POST');
          replies.push(JSON.parse(options.body));
          return new Response('ok');
        }
        requests.push(address.slice(root.length));
        return new Response(asset(address));
      },
    };
    const saved=Object.fromEntries(Object.keys(mock).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
    const hooks=registerHooks({
      resolve(specifier,context,next) {
        if(!context.parentURL?.startsWith(root) && !specifier.startsWith(root)) return next(specifier,context);
        const url=new URL(specifier,context.parentURL).href;
        assert.ok(url.startsWith(root),'External module in browser bundle');
        if(context.parentURL===root+'start.js') startup.push(url);
        return {url,shortCircuit:true};
      },
      load(url,context,next) {
        if(!url.startsWith(root)) return next(url,context);
        loaded.push(url.slice(root.length));
        return {source:asset(url),format:'module',shortCircuit:true};
      },
    });
    try {
      for(const [key,value] of Object.entries(mock))
        Object.defineProperty(globalThis,key,{value,configurable:true});
      assert.ok(files['audit.html'].toString().includes('src="start.js"'));
      await import(root+'start.js');
      await import(root+study+'/client.mjs');
    } finally {
      hooks.deregister();
      for(const [key,descriptor] of Object.entries(saved)) {
        if(descriptor) Object.defineProperty(globalThis,key,descriptor);
        else delete globalThis[key];
      }
    }
    assert.deepEqual(startup,[root+study+'/client.mjs']);
    assert.equal(replies.at(-1)?.failure,undefined);
    assert.equal(replies.at(-1)?.page,page);
    assert.deepEqual(navigation,page==='ordinary'?[root+'audit.html?developer']:[]);
    for(const file of [...peerFiles,'digest.js']) assert.equal(loaded.includes(file),page==='developer',file);
    assert.deepEqual(requests.filter(name=>name!=='reference.bin'),['callback.json','controls.json','calibration.json']);
    assert.equal(requests.filter(name=>name==='reference.bin').length,page==='ordinary'?0:35);
  }
  assert.equal(replies.length,2);
  assert.equal(inspect(replies,'chrome',expected).stable.visible.length,4);
});
