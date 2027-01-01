import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {assembled,read,hash,head,modules} from '../E366-browser-queue/source.mjs';
import {cases} from '../E367-verification-identity/study.mjs';

export {hash,head};
export const dir='research/experiments/E368-browser-identity';
export const baseline='9ced9b345738ba26a86d13c34579dbf2a0c94ee8';
const e367='research/experiments/E367-verification-identity';
const names=['healthy19','healthy18','single-boot-fault','no-preferred19','no-preferred18',
  'fallback-review','wrong-major','no-name','renamed-during-search','renamed-then-restored',
  'no-boot','two-search-faults','dead-at-every-root','reboot-after-success','cancel-during-boot',
  'cancel-before-failure','cancel-during-search'];
export const trials=names.flatMap((name,n)=>{
  const arms=['stock','pinned'];
  if(['reboot-after-success','dead-at-every-root','cancel-before-failure'].includes(name)) arms.splice(1,0,'bounded');
  const scenario=name==='cancel-before-failure'?{interrupt:'startup',boot:'once'}:cases[name];
  assert(scenario);
  return (n%2?arms.reverse():arms).map(arm=>({arm,name,scenario}));
});

function slice(source,a,b) {
  const i=source.indexOf(a),j=source.indexOf(b,i);
  assert(i>=0&&j>i,a);
  return source.slice(i,j);
}

export function assembledArm(arm) {
  assert(['stock','bounded','pinned'].includes(arm));
  const app=read('analysis.js');
  const render=slice(app,'function renderEngineCurrent()','// Panel evidence is separate');
  const complete=slice(app,'function completeAnalysis(','function canRestoreAnalysis(');
  const label=slice(app,'const ENGINE_NAME =','\n')+'\n'+slice(app,'function activeEngineName()','// Shared on-demand');
  const raw=read(e367+'/driver.js');
  const driver=raw.replace('function renderEngine() {}',`function renderEngine() {
    document.querySelector('output').textContent=activeEngineName();
  }`).replace('initialise(scenario);',`
let record;
export async function exercise({arm,name,scenario}) {
  record={arm,name,workers:[],searches:[],saves:[],accepted:[],protocolErrors:[]};
  initialise(scenario);
  renderEngine();`).replace('\n({\n  begin:', '\nconst api=({\n  begin:')+`
  const result=await session(record,scenario,api);
  return {...result,label:document.querySelector('output').textContent};
}
`;
  assert(driver.includes('const api=({')&&driver.includes('export async function exercise'));
  const prefix=`import {session} from './session.js';
import {scoringEvidenceComplete,ratingEvidenceComplete} from './lib/calibrated-review.js';\n`;
  let code=assembled(app,[render,complete,label,driver].join('\n'),arm!=='stock');
  if(arm==='pinned') {
    // Invoke the frozen pure string transformation, without importing a new
    // policy into either the upstream VM or production application.
    const factory=slice(read(e367+'/study.mjs'),'function change(','const plain=');
    const proposal=runInNewContext(factory+'\nproposal',{assert});
    code=read(e367+'/pinned.js')+'\n'+proposal(code);
  }
  return prefix+code;
}

export function assembledProbe() {
  const pinned=read(e367+'/pinned.js');
  return "import {Engine} from './engine/uci.js';\n"+
    slice(pinned,'class CheckedEngine','function currentVerification')+'\n'+read(dir+'/probe.js');
}

function manifest(kind) {
  const connect=kind==='probe'?"'self'":"'none'";
  return JSON.stringify({name:'E368 isolated '+kind,version:'1.0',manifest_version:3,
    content_security_policy:{extension_pages:`default-src 'self'; connect-src ${connect}; object-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'`}});
}
const html=file=>'<!doctype html><meta charset="utf-8"><title>E368</title><output></output><script type="module" src="'+file+'"></script>';

export function sources(ref) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  const hashes={};
  const get=(rev,file)=>execFileSync('git',['show',rev+':'+file],{maxBuffer:12*1024*1024,windowsHide:true});
  const lock=(file,raw=false)=>{
    const data=get(ref,file);
    assert.equal(hash(raw?readFileSync(file):read(file)),hash(data),file);
    if(!file.startsWith(dir+'/')) assert.equal(hash(get(baseline,file)),hash(data),file);
    hashes[file]=hash(data);
    return data;
  };
  const app={},probe={};
  for(const file of modules) app[file]=lock(file);
  for(const file of ['engine/uci.js','engine/progress.js','lib/chess.js','browser-compat.js']) probe[file]=app[file];
  for(const file of ['analysis.js','scripts/load-unpacked.mjs','lib/calibrated-search.js',
    'research/experiments/E366-browser-queue/source.mjs',e367+'/study.mjs',e367+'/pinned.js',e367+'/driver.js']) lock(file);
  for(const name of ['plan.md','source.mjs','run.mjs','check.mjs','oracle.mjs','study.test.mjs','probe.js']) lock(dir+'/'+name);
  for(const name of ['client.js','session.js','peer.js']) app[name]=lock(dir+'/'+name);
  app['trials.js']='export const trials='+JSON.stringify(trials)+';\n';
  for(const arm of ['stock','bounded','pinned']) app[arm+'.js']=assembledArm(arm);
  app['manifest.json']=manifest('faults');
  app['audit.html']=html('client.js');
  probe['manifest.json']=manifest('probe');
  probe['audit.html']=html('probe.js');
  probe['probe.js']=assembledProbe();
  const checks=JSON.parse(lock('engine/checksums.json'));
  assert.equal(checks.length,4);
  for(const {file,sha256} of checks) {
    assert.match(file,/^stockfish-(nnue|19-lite-single)\.(js|wasm)$/);
    const data=lock('engine/'+file,true);
    assert.equal(hash(data),sha256);
    probe['engine/'+file]=data;
  }
  assert.equal(Object.keys(probe).filter(f=>f.startsWith('engine/stockfish-')).length,4);
  assert(!Object.keys(app).some(f=>f.startsWith('engine/stockfish-')||f.endsWith('.wasm')));
  assert(!probe['peer.js']&&!probe['session.js']);
  const packages={app,probe};
  const packageHashes={};
  for(const [prefix,files] of Object.entries(packages)) for(const [name,data] of Object.entries(files))
    packageHashes[prefix+'/'+name]=hash(data);
  return {hashes,packages,packageHashes};
}
