import assert from 'node:assert/strict';
import {readFile,mkdir,readdir,writeFile,rename} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {basename,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

export const study='research/experiments/E387-account-matches';
export const command=(stage,revision)=>'node --max-old-space-size=6144 '+study+'/study.mjs '+stage+' '+revision;
export const chunk=250;
const digits=x=>String(x).padStart(6,'0');
export function segment(binding,previous,at,players){
  const payload={binding,previous,at,players};
  return {payload,sha256:hash(json(payload))};
}
export function admit(record,binding,previous,at,size){
  const {payload,sha256}=record;
  assert.equal(sha256,hash(json(payload)));
  assert.equal(payload.binding,binding);
  assert.equal(payload.previous,previous);
  assert.equal(payload.at,at);
  assert(Array.isArray(payload.players)&&payload.players.length===size);
  return payload.players;
}
export function sequence(entries,n){
  const list=entries.filter(s=>!/^incomplete-[0-9a-f-]{36}$/.test(s)).sort();
  assert(list.length<=Math.ceil(n/chunk));
  for(const [i,s] of list.entries())assert.equal(s,digits(i*chunk));
  return list;
}

// A fully written directory is renamed once. An existing nonempty destination
// cannot be overwritten by a second successful writer. Never share stages.
export async function checkpoints(stage,binding,n){
  assert(['main','replay'].includes(stage)&&basename(process.cwd())===stage);
  for(const dir of ['..','../..'])assert.match(basename(resolve(dir)),/^[0-9a-f]{32}$/);
  assert.equal(basename(resolve('../../..')),'E387');
  const root=resolve('../../checkpoints',stage);
  await mkdir(root,{recursive:true});
  const list=sequence(await readdir(root),n);
  let at=0,previous=null;
  return {get resumed(){return list.length;},
    async next(make){
      assert(at<n);
      const size=Math.min(n-at,chunk),name=digits(at),dst=root+'/'+name;
      let record;
      if(at/chunk<list.length){
        record=JSON.parse(await readFile(dst+'/scores.json','utf8'));
        admit(record,binding,previous,at,size);
      }else{
        record=segment(binding,previous,at,make(at,size));
        admit(record,binding,previous,at,size);
        const dir=root+'/incomplete-'+randomUUID();
        await mkdir(dir);
        await writeFile(dir+'/scores.json',json(record),{flag:'wx'});
        await rename(dir,dst);
      }
      at+=size;previous=record.sha256;
      return record.payload.players;
    },
    finish(){assert.equal(at,n);return previous;}
  };
}

export function paired(a,b,revision) {
  assert.match(revision,/^[0-9a-f]{40}$/);
  function checked(row,stage){
    const r=JSON.parse(row.run);
    assert.equal(r.task,'test');
    assert.equal(r.command,command(stage,revision));
    assert.equal(r.stage,stage);
    assert.equal(r.revision,revision);
    assert.equal(r.receipt,hash(row.receipt));
    assert.equal(JSON.parse(row.receipt).purpose,'test');
    assert.equal(r.result,hash(row.results));
    assert.match(r.observations,/^[0-9a-f]{64}$/);
    assert.match(r.chain,/^[0-9a-f]{64}$/);
    // Only the stage and its independently verifiable checkpoint chain differ.
    for(const k of ['durationMs','command','stage','chain','resumed','pilotSeconds'])delete r[k];
    return r;
  }
  const main=checked(a,'main');
  assert.deepEqual(main,checked(b,'replay'));
  assert(a.receipt.equals(b.receipt)&&a.results.equals(b.results));
  return {result:main.result,proof:hash(json(main)),observations:main.observations};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  async function load(dir) {
    const row={};
    for(const k of ['run','receipt','results'])row[k]=await readFile(dir+'/'+k+'.json');
    return row;
  }
  const [a,b,revision]=process.argv.slice(2);
  console.log('Verified pair',paired(await load(a),await load(b),revision));
}
