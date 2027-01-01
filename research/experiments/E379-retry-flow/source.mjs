import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {read,hash,head} from '../E366-browser-queue/source.mjs';
import {code as savedCode,sources as savedSources} from '../E375-interrupted-save/source.mjs';

export {hash,head};
export const dir='research/experiments/E379-retry-flow';
export const baseline='4abb197218b25d4acd208cd4269ff9f036ecf54f';
const own=['plan.md','source.mjs','run.mjs','check.mjs','driver.js','protocol.js','oracle.mjs','study.test.mjs'];

function change(text,from,to) {
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,to);
}
function slice(text,start,end) {
  const i=text.indexOf(start),j=text.indexOf(end,i+1);
  assert(i>=0&&j>i,start);
  return text.slice(i,j);
}

// Reuse the two E375 save implementations, handler and synthetic fixture.
// Replace the direct one-shot call with the original background scheduler.
export function code(arm) {
  const app=read('analysis.js');
  const dom=slice(app,'function el(tag, props','const icon =');
  const status=slice(app,'const saveStatus = el("div",',';');
  let s=savedCode(arm);
  s=slice(s,"import {primary,merged,canonical}",'globalThis.audit={');
  s=change(s,slice(s,'async function annotate(index','async function observe(id)'),'');
  s=change(s,slice(s,"    if(fault==='before')",'    await storage.set(rows);'),
    '    beforeWrite();\n');
  s=change(s,'let fault=null,blocked=false,action=null,mounted=null,readOnly=false,lastWrite;',
    'let mounted=null,readOnly=false,lastWrite;');
  s=change(s,'    primary:await digest(primary(analysis)), raw:await digest(canonical(analysis)),',
    `    primary:await digest(primary(analysis)), raw:await digest(canonical(analysis)),
    history:await digest(canonical([4,6].map(i=>analysis.bests[i].annotationSearch||null))),
    library:await digest(canonical({...rec[0],savedAt:0})),`);
  s=change(s,'saveToLibrary=function() {','saveToLibrary=function(...args) {');
  s=change(s,'  lastWrite=rawSave();','  lastWrite=rawSave(...args);\n  if(tracking) writes.push(lastWrite);');
  if(arm==='guarded') {
    // All incoming verification data is bound to the review opened by this
    // document. Repeated entries must match. Never promote a flush to a
    // primary replacement just because the reply arrived asynchronously.
    s=change(s,'      saveToLibrary();\n      return true;', "      saveToLibrary('secondary');\n      return true;");
    s=change(s,'if (job.dirty && !job.cancelled && S.positions === positions) saveToLibrary();',
      "if (job.dirty && !job.cancelled && S.positions === positions) saveToLibrary('secondary');");
    s=change(s,'function saveToLibrary() {','function saveToLibrary(intent) {');
    s=change(s,'    if(action) snapshot.delta=structuredClone(action);',
      `    if(intent==='secondary') snapshot.delta={
      base:mounted,indices:openedChecks.filter(i=>!!snapshot.analysis.bests[i].annotationSearch)
    };`);
    s=change(s,'  const analysis=merged(current,snapshot.analysis,snapshot.delta,accepted);',
      `  const {base,indices}=snapshot.delta;
  if(!base || !indices.length || primary(snapshot.analysis)!==base) throw Error('E379 invalid proposal');
  if(current && primary(current)!==base) {
    snapshot.superseded=true;
    throw Error('E379 superseded');
  }
  let analysis=current;
  for(const index of indices) analysis=merged(analysis,snapshot.analysis,{base,index},accepted);`);
    s=change(s,'    snapshot.failed = !saved;',
      `    if(snapshot.superseded && _pendingReviewSaves.get(snapshot.pendingKey)===snapshot) {
      _pendingReviewSaves.delete(snapshot.pendingKey);
      superseded=snapshot.id;
    }
    snapshot.failed = !saved && !snapshot.superseded;`);
    s=change(s,'  UI.saveStatus.hidden = failures.length === 0;',
      `  if(!failures.length && superseded && currentGameId()===superseded) {
    UI.saveStatus.hidden=false;
    UI.saveStatus.replaceChildren(el('span',{},'This review changed elsewhere. Reopen it to see the saved version.'));
    return;
  }
  UI.saveStatus.hidden = failures.length === 0;`);
    s=change(s,'  if (!UI.saveStatus.firstChild) UI.saveStatus.append(',
      '  if (!UI.saveStatus.querySelector("button")) UI.saveStatus.replaceChildren(');
  }
  return s+'\n'+dom+'\n'+status+';\n'+read(dir+'/driver.js');
}

export function sources(ref) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  const {hashes,files}=savedSources(baseline);
  for(const name of own) hashes[dir+'/'+name]=hash(read(dir+'/'+name));
  for (const [name,value] of Object.entries(hashes)) {
    const bytes=execFileSync('git',['show',ref+':'+name],{maxBuffer:4*1024*1024,windowsHide:true});
    assert.equal(hash(bytes),value,name);
  }
  files['protocol.js']=read(dir+'/protocol.js');
  files['client.js']=change(files['client.js'],slice(files['client.js'],'  async waitUntilBlocked','  barrier:'),'');
  for(const arm of ['stock','guarded']) files[arm+'.js']=code(arm);
  for(const name of ['audit.html','stock.html','guarded.html','manifest.json','client.js'])
    files[name]=files[name].replaceAll('E375','E379');
  return {hashes,files,packageHashes:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]))};
}
