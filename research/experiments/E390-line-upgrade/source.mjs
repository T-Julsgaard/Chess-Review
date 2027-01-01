import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {assembled as queue,read,hash,head,modules} from '../E366-browser-queue/source.mjs';
import {assembled as tagged} from '../E382-full-reviews/assemble.mjs';

export const dir='research/experiments/E390-line-upgrade';
export const baseline='42175aab308a0f1b3081d053a723e958d4d1659c';
export {head,hash};
const fixture='research/experiments/E367-verification-identity/driver.js';
const prior=['analysis.js',fixture,'research/experiments/E366-browser-queue/source.mjs',
  'research/experiments/E372-saved-verification/policy.mjs',
  ...['assemble.mjs','policy.js','actions.js'].map(name=>'research/experiments/E382-full-reviews/'+name),
  ...modules,'lib/brilliant-moves.js','lib/button-preview.js','lib/button-insights.js',
  'lib/move-explanation.js','lib/library-capacity.js'];
const own=['plan.md','source.mjs','driver.js','policy.mjs','study.mjs','study.test.mjs','run.mjs'];
export function lock(ref){
  assert.match(ref,/^[0-9a-f]{40}$/);
  assert.equal(head(),ref);
  const hashes={};
  for(const name of [...prior,...own.map(f=>dir+'/'+f)]){
    const value=hash(read(name));
    for(const commit of prior.includes(name)?[baseline,ref]:[ref]){
      const raw=execFileSync('git',['show',commit+':'+name],{maxBuffer:4*1024*1024,windowsHide:true});
      assert.equal(hash(raw),value,name);
    }
    hashes[name]=value;
  }
  return hashes;
}

function section(source,a,b){
  const start=source.indexOf(a),end=source.indexOf(b,start+1);
  assert(start>=0&&end>start,a);
  return source.slice(start,end);
}
function change(text,a,b){
  assert.equal(text.split(a).length,2,a);
  return text.replace(a,()=>b);
}

export const arms=['stock','guarded','upgrade'];
export function program(arm){
  assert(arms.includes(arm));
  const app=tagged(read('analysis.js'),arm==='stock'?'stock':'guarded');
  const get=(a,b)=>section(app,a,b);
  const driver=change(read(dir+'/driver.js'),'/* restore */',
    get('  S.reviewDepth = validReviewDepth(payload.depth)','  document.title ='));
  const scripts=[
    get('let _settingsWriteQueue =','async function setSetting('),
    get('async function setEngineSetting(','function applySettings()'),
    get('function myResult()','function reviewDepth()'),
    get('function scoringSettingsSnapshot()','function openScreenSizePreview()'),
    get('function saveToLibrary(kind,approval)','// The library import drives'),
    section(read(fixture),'const pgn=','const builds=()=>'),
    driver
  ];
  let source=queue(app,scripts.join('\n'),false).replace(/^import .+;$/gm,'');
  if(arm==='upgrade'){
    source=change(source,'    snapshot.origin=probe.base;',`    snapshot.origin=probe.base;
    snapshot.context=S.positions.slice(0,-1).map((position,i)=>({
      key:panelContextKey(i),fen:position.fen,depth:reviewDepth(),build:S.activeEngineBuild
    }));`);
    source=change(source,'decide(snapshot.origin,row,prev,','extended(snapshot.context,snapshot.origin,row,prev,');
  }
  return source;
}
