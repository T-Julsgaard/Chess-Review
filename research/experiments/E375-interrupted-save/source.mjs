import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {read,head,modules,hash,assembled} from '../E366-browser-queue/source.mjs';

export {hash,head};
export const dir='research/experiments/E375-interrupted-save';
export const baseline='04d8d996dccbaa97c8d6e813dfd2006209639aee';
const old='research/experiments/E367-verification-identity/driver.js';
const policy='research/experiments/E372-saved-verification/policy.mjs';
const runtime=[...modules,'lib/brilliant-moves.js','lib/button-preview.js','lib/button-insights.js',
  'lib/move-explanation.js','lib/library-capacity.js'];
const prior=[old,policy,'analysis.js','scripts/load-unpacked.mjs','research/experiments/E366-browser-queue/source.mjs'];
const own=['plan.md','source.mjs','run.mjs','check.mjs','driver.js','policy.js','client.js','protocol.js','oracle.mjs','study.test.mjs'];
function slice(text,from,to) {
  const start=text.indexOf(from),end=text.indexOf(to,start+1);
  assert(start>=0&&end>start,from);
  return text.slice(start,end);
}
function change(text,from,to) {
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,to);
}

export function code(arm) {
  assert(['stock','guarded'].includes(arm));
  const app=read('analysis.js');
  const get=(a,b)=>slice(app,a,b);
  const driver=change(read(dir+'/driver.js'),'  /* restore excerpt */',
    get('  S.reviewDepth = validReviewDepth(payload.depth)','  document.title ='));
  const scripts=[
    get('function myResult()','function reviewDepth()'),
    get('function scoringSettingsSnapshot()','function openScreenSizePreview()'),
    get('function saveToLibrary()','// The library import drives'),
    slice(read(old),'const pgn=','const builds=()=>'),
    driver
  ];
  let source=assembled(app,scripts.join('\n'),false);
  // Instrument both arms with the same error observer.
  source=change(source,'console.warn("library save failed", error); return false;',
    'failures.push(error.message); console.warn("library save failed", error); return false;');
  if(arm==='guarded') {
    source=change(source,'  /* archive handling */',`  if(disable18 && saved.engineBuild==='nnue' &&
      saved.bests?.[0]?.calibration?.build==='nnue') {
    readOnly=true;
    S.settings.enginePath='nnue'; // Local archival view only, no preference writes.
  }`);
    source=change(source,'(!saved.engineBuild || Object.hasOwn(ENGINE_BUILDS, saved.engineBuild))',
      "(!saved.engineBuild || ['nnue','sf19lite'].includes(saved.engineBuild))");
    source=change(source,'  const root = state.bests[index], extra = root?.annotationSearch;',
      `  const root = state.bests[index], extra = root?.annotationSearch;
  if (state===S && extra && brilliant && S.settings.classifyLines===1 && !accepted(index,extra)) return root;`);
    source=change(source,'    _pendingReviewSaves.set(pendingKey, snapshot);',
      `    if(action) snapshot.delta=structuredClone(action);
    _pendingReviewSaves.set(pendingKey, snapshot);`);
    source=change(source,'    const change = update(current);','    const change = await update(current);');
    source=change(source,'    const saved = await updateLibrary(library => {','    const saved = await updateLibrary(async library => {');
    source=change(source,'      const prev = library.find(game => game.id === resolvedId);',
      `      const prev = library.find(game => game.id === resolvedId);
      if(snapshot.delta) return annotatedChange(snapshot,library,prev,resolvedId);`);
  }
  return `import {primary,merged,canonical} from './policy.js';
import {reusable,catalog} from './saved.mjs';
import {scoringEvidenceComplete,ratingEvidenceComplete} from './lib/calibrated-review.js';
import {brilliantMoves} from './lib/brilliant-moves.js';
import {reviewButtonSummary} from './lib/button-preview.js';
import {trimLibrary} from './lib/library-capacity.js';
`+source;
}

const frozen=(ref,file)=>execFileSync('git',['show',ref+':'+file],{maxBuffer:4*1024*1024,windowsHide:true});
export function checkRuntime() {
  const hashes={};
  for(const name of [...prior,...runtime]) {
    hashes[name]=hash(frozen(baseline,name));
    assert.equal(hash(read(name)),hashes[name],name);
  }
  return hashes;
}

export function sources(ref) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  const hashes=checkRuntime(),files={};
  for(const name of own) hashes[dir+'/'+name]=hash(read(dir+'/'+name));
  for (const [name,value] of Object.entries(hashes)) assert.equal(hash(frozen(ref,name)),value,name);
  for (const name of runtime) files[name]=read(name);
  for (const name of ['client.js','protocol.js','policy.js']) files[name]=read(dir+'/'+name);
  files['saved.mjs']=change(read(policy),'../../../lib/chess.js','./lib/chess.js');
  for(const arm of ['stock','guarded']) files[arm+'.js']=code(arm);
  for(const name of ['audit','stock','guarded']) {
    files[name+'.html']='<!doctype html><meta charset="utf-8"><title>E375</title><body><script type="module" src="'+
      (name==='audit'?'client':name)+'.js"></script>';
  }
  files['manifest.json']=JSON.stringify({name:'E375 save boundary',manifest_version:3,version:'1.0',permissions:['storage'],
    content_security_policy:{extension_pages:"default-src 'self'; connect-src 'none'; script-src 'self'; object-src 'none'; worker-src 'none'; frame-src 'self'"}});
  assert(!Object.keys(files).some(path=>path.includes('stockfish')||path.endsWith('.wasm')));
  return {hashes,files,packageHashes:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]))};
}
