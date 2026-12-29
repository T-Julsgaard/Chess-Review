import {mkdir,readFile,writeFile,unlink,statfs} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {once} from 'node:events';
import os from 'node:os';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Engine,engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {digest,atomic,pack,unpack} from '../E282-rating-models/evidence.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {study,sample} from './sample.mjs';
import {names} from '../E285-engine-performance/lines.mjs';
import {verify} from './verify.mjs';

const root='research/runs/E286/search',pause=root+'/pause',status=root+'/status.json';
await mkdir(root,{recursive:true});
const request=()=>writeFileSync(pause,new Date().toISOString());
const action=process.argv[2]||'run';
if(action==='pause')request();
if(['pause','status'].includes(action)){
  console.log(existsSync(status)?await read(status):'Not started',{pause:existsSync(pause)});
}else{
  assert(['run','resume'].includes(action));
  const lock=await acquire('E286-deeper-review'),started=Date.now();
  const state={phase:'admission',done:0,total:0,workers:0,calls:0,workerMs:0};
  let failed=false,chain=Promise.resolve();
  const stop=()=>failed||existsSync(pause);
  function update(phase){
    if(phase)state.phase=phase;
    const s=json({...state,time:new Date().toISOString()});
    return chain=chain.then(()=>atomic(status,s));
  }
  async function run(){
    if(existsSync(study+'/observations.json'))return;
    if(action==='resume'&&existsSync(pause))await unlink(pause);
    process.on('SIGINT',request);process.on('SIGTERM',request);
    await update();
    const revision=head();
    const code=await fingerprints([study+'/collect.mjs',study+'/verify.mjs']);
    committed(code,revision);
    const {binding,queries,Chess,receipt}=await sample('collect');
    const {protocols}=binding,id=digest({binding,code}),session={revision,command:'node '+study+'/collect.mjs '+action,
      cpu:os.cpus()[0].model,platform:process.platform,node:process.version,started};
    await writeFile(root+'/session-'+started+'.json',json({binding,session,receipt}),{flag:'wx'});
    const saved=new Map(),path=(n,i)=>root+'/'+n+'-'+i+'.gz';
    function accept(n,i,bytes){
      const p=unpack(bytes,{id,n,i,key:digest(queries[n][i])});
      verify(Chess,queries[n][i],p,id,n,i);
      saved.set(path(n,i),p);
      state.done++;state.calls+=p.calls;state.workerMs+=p.workerMs;
    }
    for(const n of names)for(const i of queries[n].keys()){
      if(stop())return;
      state.total++;
      if(existsSync(path(n,i)))accept(n,i,await readFile(path(n,i)));
    }
    async function batch(n,pilot){
      const work=[...queries[n].keys()].filter(i=>(!pilot||i<4)&&!saved.has(path(n,i)));
      if(!work.length||stop())return;
      const {bavail,bsize}=await statfs(root);
      assert(bavail*bsize>4*2**30);
      const cfg=protocols[n],pool=[];
      try{
        for(let i=0;i<Math.min(12,work.length);i++)pool.push(new Engine(cfg.path));
        await Promise.all(pool.map(e=>e.init(cfg.config)));
        state.workers=pool.length;
        await update((pilot?'pilot ':'full ')+n);
        const jobs=await Promise.allSettled(pool.map(async e=>{
          try{
            while(work.length&&!stop()){
              const i=work.shift(),q=queries[n][i],begin=Date.now(),rows=[];
              let calls=0;
              async function search(restricted){
                const row=await e.search(q.history,restricted,cfg.config.budget);
                calls+=row.exactRecovery?2:1;
                rows.push({...row,restricted});
              }
              await search(null);
              for(const move of q.played){
                if(stop())return;
                if(move!==rows[0].bestmove)await search(move);
              }
              const bytes=pack({signature:{id,n,i,key:digest(q)},rows,calls,workerMs:Date.now()-begin});
              await atomic(path(n,i),bytes);
              accept(n,i,await readFile(path(n,i)));
              await update();
            }
          }catch(e){failed=true;throw e}
        }));
        const error=jobs.find(j=>j.status==='rejected');if(error)throw error.reason;
      }finally{
        await Promise.all(pool.map(async e=>{
          if(e.child.exitCode!==null||e.child.signalCode!==null)return;
          const exited=once(e.child,'exit');e.close();await exited;
        }));
        state.workers=0;
      }
    }
    for(const n of names)await batch(n,true);
    if(stop())return;
    const pilot=[...saved.values()].filter(p=>p.signature.i<4);
    assert.equal(pilot.length,8);
    const scale=p=>queries[p.signature.n].length/4;
    const projectedMinutes=pilot.reduce((a,p)=>a+p.workerMs*scale(p),0)/720000;
    const projectedBytes=pilot.reduce((a,p)=>a+pack(p).length*scale(p),0);
    await update('pilot complete');
    assert(projectedMinutes<=45&&projectedBytes<=256*2**20);
    for(const n of names)await batch(n,false);
    if(stop())return;
    assert.equal(state.done,state.total);
    const lines=Object.fromEntries(names.map(n=>[n,queries[n].map((_,i)=>saved.get(path(n,i)))]));
    const raw=Buffer.from(JSON.stringify(lines)),gz=gzipSync(raw);
    assert.deepEqual(code,await fingerprints(Object.keys(code)));
    for(const {path,config} of Object.values(protocols))
      assert.deepEqual(config,await engineConfig(path,{kind:'nodes',value:160000}));
    await atomic(study+'/searches.json.gz',gz);
    const artifact={sha256:hash(gz),bytes:gz.length,uncompressedSha256:hash(raw)};
    await atomic(study+'/observations.json',json({id,code,binding,session,artifact,projectedMinutes,projectedBytes,
      stats:{...state,phase:'complete'},elapsedMs:Date.now()-started}));
    await update('complete');
  }
  try{await run();if(existsSync(pause))await update('paused')}
  catch(e){state.error=e.message.slice(0,130);await update('failed');throw e}
  finally{lock.close()}
}
