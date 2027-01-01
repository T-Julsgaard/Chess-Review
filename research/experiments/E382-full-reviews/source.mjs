import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {extensionEntries,privatePackagePath} from '../../../scripts/package-inputs.mjs';
import {dir,baseline,own,read,assembled} from './assemble.mjs';

export {dir,baseline};
export const hash=data=>createHash('sha256').update(data).digest('hex');
const git=args=>execFileSync('git',args,{encoding:'utf8',maxBuffer:12*1024*1024,windowsHide:true});
export const head=()=>git(['rev-parse','HEAD']).trim();
const inputs=[...extensionEntries.filter(p=>!['data','manifest.json'].includes(p)),
  'data/book.json','data/calibration.json','data/coaches','data/coaches-anim'];
const tree=ref=>git(['ls-tree','-r','-z',ref,'--',...inputs]);
const pinned=(ref,path)=>git(['show',ref+':'+path]);
export function sources(ref,arm) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  assert(['stock','guarded'].includes(arm));
  const files={},hashes={},prior=['scripts/load-unpacked.mjs','scripts/package-inputs.mjs',
    'scripts/bench/engine-preservation-client.js','analysis.js'];
  for(const name of [...prior,...own.map(f=>dir+'/'+f)]) {
    const source=pinned(ref,name);
    if(prior.includes(name))assert.equal(hash(pinned(baseline,name)),hash(source),name);
    assert.equal(hash(read(name)),hash(source),name);
    hashes[name]=hash(source);
  }
  const fixture=pinned(baseline,prior[2]).split('\n').find(line=>line.startsWith('const pgn='));
  assert(read(dir+'/fixture.js').includes('export '+fixture));
  const manifest={manifest_version:3,version:'0.7.1',default_locale:'en',name:'E382 isolated review '+arm,
    permissions:['storage','unlimitedStorage'],
    content_security_policy:{extension_pages:"default-src 'self'; connect-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; worker-src 'self'; object-src 'none'; frame-src 'self'"}};
  files['analysis.js']=assembled(read('analysis.js'),arm);
  files['manifest.json']=JSON.stringify(manifest);
  files['audit.html']='<!doctype html><meta charset="utf-8"><title>E382</title><body><script type="module" src="client.js"></script>';
  for(const name of ['client.js','fixture.js','probe.js','policy.js','idle.js']) files[name]=read(dir+'/'+name);
  const index=tree(ref);
  assert.equal(hash(index),hash(tree(baseline)),'Application inputs moved');
  const list=index.split('\0').filter(Boolean).map(line=>{
    assert.match(line,/^100(644|755) blob [0-9a-f]{40}\t/);
    const file=line.split('\t')[1];
    assert(!privatePackagePath(file)&&!file.includes('..')&&!/[\\:]/.test(file));
    return file;
  });
  assert(list.includes('analysis.html')&&list.includes('engine/stockfish-nnue.wasm')&&list.includes('engine/stockfish-19-lite-single.wasm'));
  const generated=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,hash(v)]));
  return {files,list,lock:{tree:hash(index),hashes,generated}};
}

export function prepare(root,app,ref,arm) {
  const {files,list,lock}=sources(ref,arm);
  assert.match(root,/^research\/runs\/E382\/run-[A-Za-z0-9_-]+$/);
  assert.equal(resolve(app,'..'),resolve(root));
  const archive=root+'/pinned.tar';
  git(['archive','--format=tar','--output='+archive,ref,'--',...inputs]);
  execFileSync('tar',['-xf',archive,'-C',app],{windowsHide:true});
  assert.equal(hash(read(app+'/analysis.js')),lock.hashes['analysis.js']);
  for(const [name,value] of Object.entries(files))
    writeFileSync(app+'/'+name,value,{flag:name==='analysis.js'?'w':'wx'});
  const packageHash=fingerprint(app,list,files);
  return {lock,packageHash};
}
export function fingerprint(app,list,files){
  const paths=[...new Set([...list,...Object.keys(files)])].sort();
  const values=paths.map(name=>{
    const sha=hash(readFileSync(app+'/'+name));
    if(Object.hasOwn(files,name))assert.equal(sha,hash(files[name]),name);
    return [name,sha];
  });
  return {files:values.length,digest:hash(JSON.stringify(values)),engines:Object.fromEntries(values.filter(([k])=>k.endsWith('.wasm')))};
}
