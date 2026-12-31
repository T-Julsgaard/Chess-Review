// Rerun prior assertions on the complete coordinated-clear and reload draft.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const evidence='f47add5a25e450376d46298d734d335cbf14f001';
const pinned=path=>execFileSync('git',['show',evidence+':'+path],{encoding:'utf8',windowsHide:true});
const docs='docs/benchmarks/2026-12-30-engine-retirement/';
const base='scripts/bench/engine-recovery-';
const [browser,...requested]=process.argv.slice(2);
assert(['chrome','firefox'].includes(browser),'Supply one browser');
const suites=requested.length?requested:['boundary','lifecycle','durable'];
assert(suites.every(name=>['boundary','lifecycle','durable'].includes(name)),'Unknown suite');
const scratch=await mkdtemp(resolve('scratch/recovery-boundary-regression-'));
const layers=[];
for(const name of ['RECOVERY-BOUNDARY','RECOVERY-BOUNDARY-RELOAD']){
  const path=docs+name+'.patch',copy=scratch+'/'+name+'.patch';
  await writeFile(copy,(await readFile(path,'utf8')).replaceAll('\r\n','\n'));
  layers.push([path,copy]);
}
for(const file of [docs+'RECOVERY-LIFECYCLE.patch',base+'lifecycle.mjs',base+'lifecycle-client.js']){
  assert.equal((await readFile(file,'utf8')).replaceAll('\r\n','\n'),pinned(file));
}
for(const suite of suites){
  console.log('Regression',browser,suite);
  const durable=suite==='durable';
  let src=suite==='boundary'?(await readFile(base+'boundary.mjs','utf8')).replaceAll('\r\n','\n')
    :pinned(base+(durable?'lifecycle-regression.mjs':'lifecycle.mjs'));
  function insert(before,after){
    assert.equal(src.split(before).length,2,before);
    src=src.replace(before,()=>after);
  }
  if(durable){
    const paths="[[earlier,scratch+'/earlier.patch'],[patch,scratch+'/layer.patch']]";
    insert(paths,paths+'.concat('+JSON.stringify(layers)+')');
  }else{
    const hook="let src=pinned('scripts/bench/engine-durable.mjs');";
    const extra=suite==='boundary'?layers.slice(1):layers;
    insert(hook,'layers.push(...'+JSON.stringify(extra)+');\n'+hook);
    if(suite==='lifecycle'&&process.env.RECOVERY_LAUNCH_BEFORE){
      const limit=Date.parse(process.env.RECOVERY_LAUNCH_BEFORE);
      assert(Number.isFinite(limit));
      const start='async function start(browser,app,profile){';
      const marker="substitute('begin<45000','begin<70000');";
      insert(marker,marker+'\nsubstitute('+JSON.stringify(start)+','+
        JSON.stringify(start+'\n  assert(Date.now()<'+limit+',"Browser launch deadline reached");')+');');
    }
  }
  process.argv=[...process.argv.slice(0,2),...(durable?[]:['proposal']),browser];
  const file=scratch+'/'+suite+'.mjs';
  await writeFile(file,src);
  await import(pathToFileURL(file).href);
}
