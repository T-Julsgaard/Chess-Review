import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {extensionEntries} from '../../../scripts/package-inputs.mjs';
import {read} from '../E382-full-reviews/assemble.mjs';
import {head,hash,sources as stock,fingerprint} from '../E382-full-reviews/source.mjs';
import {dir,baseline,own,prior,build} from './assemble.mjs';

export {head,hash,dir,baseline,fingerprint};
const git=args=>execFileSync('git',args,{encoding:'utf8',maxBuffer:12*1024*1024,windowsHide:true});
const inputs=[...extensionEntries.filter(p=>!['data','manifest.json'].includes(p)),
  'data/book.json','data/calibration.json','data/coaches','data/coaches-anim'];
export function sources(ref){
  assert.match(ref,/^[a-f0-9]{40}$/);
  const {files,list,lock:original}=stock(baseline,'stock');
  const hashes={};
  for(const name of [...prior,...own.map(f=>dir+'/'+f)]) {
    const expected=hash(git(['show',ref+':'+name]));
    assert.equal(hash(read(name)),expected,name);
    if(prior.includes(name))assert.equal(hash(git(['show',baseline+':'+name])),expected,name);
    hashes[name]=expected;
  }
  assert.equal(hash(git(['ls-tree','-r','-z',ref,'--',...inputs])),original.tree);
  Object.assign(files,build(files['analysis.js']));
  files['manifest.json']=files['manifest.json'].replace('E382 isolated review stock','E385 isolated peers');
  const generated=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]));
  return {files,list,lock:{original,hashes,generated}};
}
export function prepare(root,app,ref){
  const {files,list,lock}=sources(ref);
  assert.match(root,/^research\/runs\/E385\/run-[A-Za-z0-9_-]+$/);
  assert.equal(resolve(app,'..'),resolve(root));
  const archive=root+'/pinned.tar';
  git(['archive','--format=tar','--output='+archive,ref,'--',...inputs]);
  execFileSync('tar',['-xf',archive,'-C',app],{windowsHide:true});
  assert.equal(hash(read(app+'/analysis.js')),lock.original.hashes['analysis.js']);
  for(const [name,value] of Object.entries(files))
    writeFileSync(app+'/'+name,value,{flag:name==='analysis.js'?'w':'wx'});
  return {lock,packageHash:fingerprint(app,list,files)};
}
