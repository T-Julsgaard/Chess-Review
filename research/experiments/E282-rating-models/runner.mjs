import {createServer} from 'node:net';
import {existsSync,writeFileSync} from 'node:fs';
import {mkdir,readFile,unlink,writeFile,readdir} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {once} from 'node:events';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import os from 'node:os';
import assert from 'node:assert/strict';
import {Engine} from '../../../tools/calibration/engine.mjs';
import {head,hash,json,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {cohort,study} from './panel.mjs';
import {root,names,digest,configs,imports,atomic,space,queue,sharedPrefixes,
  unpack,pack,validate,searchGame,projection} from './evidence.mjs';

const pause=root+'/pause',status=root+'/status.json',limit=12;
const request=()=>writeFileSync(pause,new Date().toISOString(),{flush:true});
const isPaused=()=>existsSync(pause);
const pipeName='E282-'+hash(resolve(root).toLowerCase()).slice(0,20);
export async function acquire(name=pipeName){
  const server=createServer(socket=>socket.end());
  server.listen(process.platform==='win32'?'\\\\.\\pipe\\'+name:'\0'+name);
  await once(server,'listening');
  return server;
}
async function live(){
  try{const lock=await acquire();lock.close();return false}
  catch(e){if(e.code==='EADDRINUSE')return true;throw e}
}
export async function report(){
  const s=existsSync(status)?await read(status):{phase:'not started'};
  const active=await live();
  console.log({active,pauseRequested:isPaused(),lastUpdate:s.time,phase:s.phase,
    workers:active?s.workers:0,completed:s.done,total:s.total,
    estimatedHoursRemaining:s.remaining,projectedMiB:s.MiB,error:s.error});
  if(!active&&!['not started','paused','complete'].includes(s.phase))
    console.log('Controller stopped. Check any error before resuming.');
}
async function run(resume){
  const lock=await acquire();
  let failed=false;
  const start=Date.now(),state={pid:process.pid,workers:0,phase:'starting',done:0,total:12151};
  let writing=Promise.resolve();
  function update(phase){
    if(phase)state.phase=phase;
    state.time=new Date().toISOString();
    const bytes=json(state);
    writing=writing.then(()=>atomic(status,bytes));
    return writing;
  }
  const stopped=()=>failed||isPaused();
  const totals={},inventory={},queues={},shared={};
  process.on('SIGINT',request);
  process.on('SIGTERM',request);
  try{
    if(resume&&isPaused())await unlink(pause);
    if(stopped())return;
    if(existsSync(root+'/inventory.json')){state.done=state.total;await update('complete');return}
    await update('verifying source permissions and hashes');
    const cwd=resolve(process.env.E281_SOURCE||'scratch/verify-d001-qJi4j5');
    const {stdout}=await promisify(execFile)(process.execPath,
      ['research/preflight.mjs','D001','D002','--purpose','collect'],{cwd,windowsHide:true});
    await writeFile(root+'/preflight-'+start+'.txt',stdout,{flag:'wx'});
    if(stopped())return;
    await update('reconstructing and checking the panel');
    const base=await cohort('collect');
    if(stopped())return;
    await update('checking prior observations');
    const protocols=await configs(),{caches,parents}=await imports(base,protocols);
    const code=await fingerprints([...collectorFiles,study+'/panel.mjs',study+'/evidence.mjs',
      study+'/runner.mjs','research/experiments/E008-human-quality-curves/code/queries.mjs']);
    const binding={protocols,code,parents,dataset:hash(json(base.d004)),admission:base.receipt,
      seed:282,limit,role:'blind raw collection only'};
    const session={revision:head(),command:'node '+study+'/runner.mjs '+(resume?'resume':'run'),
      node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,start};
    const runHash=digest(binding);
    await writeFile(root+'/session-'+start+'.json',json({...session,runHash}),{flag:'wx'});
    const header=root+'/header.json';
    if(existsSync(header))assert.equal(digest((await read(header)).binding),runHash,'Incompatible run');
    else await atomic(header,json({binding,session}));
    const file=(n,i)=>n+'/'+String(i).padStart(4,'0')+'.json.gz';
    const signature=(n,i)=>({runHash,protocol:n,index:i,game:digest(queues[n][i])});
    function accept(n,i,bytes){
      const payload=unpack(bytes,signature(n,i)),g=queues[n][i];
      validate(payload,g,caches[n],shared[n]);
      const name=file(n,i);
      assert(!inventory[name]);
      inventory[name]={bytes:bytes.length,sha256:hash(bytes)};
      const stats=totals[n];
      stats.workerMs+=payload.workerMs;
      stats.plies+=g.moves.length;
      stats.compressed+=bytes.length;
      stats.calls+=payload.calls;
      stats.hits+=payload.hits;
      stats.done++;
      state.done++;
    }
    await update('validating checkpoints');
    for(const n of names){
      const games=queues[n]=queue(base.games,n);
      shared[n]=sharedPrefixes(games);
      totals[n]={total:games.length,totalPlies:games.reduce((s,g)=>s+g.moves.length,0),
        done:0,workerMs:0,compressed:0,plies:0,calls:0,hits:0};
      await mkdir(root+'/'+n,{recursive:true});
      const files=new Set(await readdir(root+'/'+n));
      for(let i=0;i<games.length;i++){
        if(stopped())return;
        if(files.has(file(n,i).split('/')[1]))accept(n,i,await readFile(root+'/'+file(n,i)));
      }
    }
    state.progress=totals;
    assert.equal(names.reduce((s,n)=>s+queues[n].length,0),state.total);
    function estimate(){
      let remaining=0;
      for(const t of Object.values(totals)){
        if(!t.plies)return;
        remaining+=(t.totalPlies-t.plies)*t.workerMs/t.plies/limit/3600000;
      }
      state.remaining=Number(remaining.toFixed(2));
      state.MiB=Math.round(projection(totals).bytes/2**20);
    }
    async function batch(n,pilot){
      const games=queues[n],p=protocols[n];
      const pending=games.map((_,i)=>i).filter(i=>(!pilot||i<limit)&&!inventory[file(n,i)]);
      if(!pending.length||stopped())return;
      if(pilot)assert(pending.every(i=>games[i].split==='train'));
      assert(await space()>=8*2**30,'Free space under 8 GiB');
      const engines=[];
      try{
        await update((pilot?'pilot ':'collecting ')+n);
        for(let i=0;i<Math.min(limit,pending.length);i++)engines.push(new Engine(p.path));
        const identities=await Promise.all(engines.map(async e=>(await e.init(p.config)).identity));
        assert.equal(new Set(identities).size,1);
        state.workers=engines.length;
        totals[n].identity=identities[0];
        await update();
        let k=0;
        const results=await Promise.allSettled(engines.map(async engine=>{
          try{
            while(!stopped()&&k<pending.length){
              const i=pending[k++],path=root+'/'+file(n,i);
              const row=await searchGame(engine,games[i],p,caches[n],shared[n],signature(n,i),stopped);
              if(!row)return;
              assert(!existsSync(path),'Refusing to overwrite evidence');
              const bytes=pack(row);
              await atomic(path,bytes);
              const saved=await readFile(path);
              assert.equal(hash(saved),hash(bytes));
              accept(n,i,saved);
              if(state.done%100===0)assert(await space()>=8*2**30,'Free space under 8 GiB');
              estimate();
              await update();
            }
          }catch(e){failed=true;throw e}
        }));
        const error=results.find(r=>r.status==='rejected');
        if(error)throw error.reason;
      }finally{
        await Promise.all(engines.map(async e=>{
          if(e.child.exitCode!==null||e.child.signalCode!==null)return;
          const exited=once(e.child,'exit');
          e.close();await exited;
        }));
        state.workers=0;
      }
    }
    for(const n of names)await batch(n,true);
    if(stopped())return;
    const pilot=root+'/pilot.json';
    if(!existsSync(pilot))await atomic(pilot,json({runHash,totals,projected:projection(totals)}));
    const prior=await read(pilot);
    assert.equal(prior.runHash,runHash);
    assert.deepEqual(prior.projected,projection(prior.totals));
    assert(prior.projected.pass,'Pilot exceeded 36 h or 4 GiB. Review pilot.json.');
    for(const n of names)await batch(n,false);
    if(stopped())return;
    assert.equal(state.done,state.total);
    assert.deepEqual(await fingerprints(Object.keys(code)),code);
    assert.deepEqual(await configs(),protocols);
    await update('verifying final bytes');
    for(const [file,entry] of Object.entries(inventory)){
      if(stopped())return;
      assert.equal(hash(await readFile(root+'/'+file)),entry.sha256);
    }
    await atomic(root+'/inventory.json',json({runHash,totals,files:inventory}));
    await update('complete');
  }catch(e){
    state.error=String(e.message).slice(0,240);
    await update('failed');
    await writeFile(root+'/error-'+start+'.txt',e.stack);
    throw e;
  }finally{
    try{if(isPaused()&&!['complete','failed'].includes(state.phase))await update('paused')}
    finally{lock.close();process.off('SIGINT',request);process.off('SIGTERM',request)}
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await mkdir(root,{recursive:true});
  const action=process.argv[2];
  if(action==='pause'){request();console.log('Pause requested. Wait for active: false before shutdown.')}
  else if(['run','resume'].includes(action)){
    try{await run(action==='resume')}
    catch(e){if(e.code!=='EADDRINUSE')throw e;console.log('Another controller is running.')}
  }else if(action!=='status')throw Error('Use run, pause, resume or status');
  await report();
}
