import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {revision,digest} from '../../../scripts/bench/engine-offer-delay-plan.mjs';
import {probe,probeFile,probeSha256} from './protocol.mjs';

export const dir='research/experiments/E358-cancel-check';
export const head=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true}).trim();

export function sources(ref) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  const bytes=(commit,file)=>execFileSync('git',['show',commit+':'+file],
    {windowsHide:true,maxBuffer:16*1024*1024});
  const hashes={},app={};
  function locked(file,original=false) {
    const data=bytes(ref,file);
    const local=file.endsWith('.wasm')?readFileSync(file):Buffer.from(readFileSync(file,'utf8').replaceAll('\r\n','\n'));
    hashes[file]=digest(data);
    assert.equal(digest(local),hashes[file],file);
    if(original) assert.equal(digest(bytes(revision,file)),hashes[file],file);
    return data;
  }
  assert.equal(digest(locked(probeFile)),probeSha256);
  for(const [file,expected] of Object.entries(probe.hashes)) {
    const runtime=!file.startsWith('scripts/');
    const data=locked(file,runtime);
    assert.equal(digest(data),expected,file);
    if(runtime) app[file]=data;
  }
  locked('scripts/load-unpacked.mjs',true);
  const {content_security_policy}=JSON.parse(locked('manifest.json',true));
  for(const name of ['plan.md','run.mjs','source.mjs','protocol.mjs','check.mjs','controller.mjs','client.js','study.test.mjs']) {
    const data=locked(dir+'/'+name);
    if(['controller.mjs','client.js'].includes(name)) app[dir+'/'+name]=data;
  }
  return {hashes,app,content_security_policy};
}
