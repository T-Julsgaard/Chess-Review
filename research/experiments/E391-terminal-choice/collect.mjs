import assert from 'node:assert/strict';
import {existsSync,writeFileSync} from 'node:fs';
import {mkdir,readFile,statfs,unlink,writeFile} from 'node:fs/promises';
import {resolve,basename} from 'node:path';
import {once} from 'node:events';
import {gzipSync} from 'node:zlib';
import {Engine} from '../../../tools/calibration/engine.mjs';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {atomic,pack,unpack} from '../E282-rating-models/evidence.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {admit,choose,digest,phases,schedule} from './choice.mjs';
import {loaded,environment,study} from './source.mjs';

const [action,revision]=process.argv.slice(2);
assert(['run','resume'].includes(action)&&process.argv.length===4);
assert.match(revision,/^[0-9a-f]{40}$/);
const base=resolve('../..');
assert.equal(basename(base),revision);
assert.equal(basename(resolve('../../..')),'E391');
const root=base+'/search',pause=base+'/pause',status=base+'/status.json';
const request=()=>writeFileSync(pause,'pause',{flush:true});
const state={phase:'admission',revision,done:0,reused:0,resumed:0,workers:0,workerMs:0,pid:process.pid};
const update=phase=>atomic(status,json({...state,phase,time:new Date().toISOString()}));
const lock=await acquire('E391-terminal-choice');
try{
  await mkdir(root,{recursive:true});
  if(action==='resume'&&existsSync(pause))await unlink(pause);
  process.on('SIGINT',request);process.on('SIGTERM',request);
  if(!existsSync(base+'/observations.json')){
    await update('admission');
    await collect();
  }
  await update(existsSync(base+'/observations.json')?'complete':'paused');
}catch(e){
  state.error=e.message.slice(0,200);await update('failed');throw e;
}finally{lock.close()}

async function collect(){
  const start=Date.now();
  const {roots,cache,id,binding,cal,receipt}=await loaded(revision,'collect');
  const session={...environment(),revision,started:start,command:'node '+study+'/collect.mjs '+action+' '+revision};
  await writeFile(root+'/session-'+start+'.json',json({id,binding,receipt,session}),{flag:'wx'});
  const space=await statfs(root);
  assert(space.bavail*space.bsize>2**30);
  const blocks=[],summary={};
  let used=0,selected=roots;
  for(const phase of phases){
    if(existsSync(pause))return;
    if(phase==='review')selected=choose(roots,cache,cal.quality.outcome);
    const {jobs,reused,needed,n,nodes}=schedule(phase,selected,cache);
    state.reused+=reused;
    state.phaseJobs=jobs.length;state.phaseDone=0;
    await update(phase);
    const cfg=(nodes===20000?binding.protocols:binding.deep)[n];
    assert.deepEqual(cfg.config.budget,{kind:'nodes',value:nodes});
    const pilot=new Set([...new Set(jobs.map(q=>q.index))].slice(0,2));
    const s=summary[phase]={needed,reused,planned:jobs.length,nodes,n,projection:null,workerMs:0,pilot:0};
    let engine,bytes=0;
    try{
      for(const job of jobs){
        if(existsSync(pause))return;
        if(!pilot.has(job.index)&&!s.projection)checkPilot();
        const signature={id,phase,job},path=root+'/'+job.key+'.gz';
        const r=selected[job.index];
        if(!existsSync(path)){
          if(!engine){
            engine=new Engine(cfg.path);await engine.init(cfg.config);
            state.workers=1;
          }
          if(existsSync(pause))return;
          const begin=Date.now();
          const search=await engine.search(r.history,job.move,cfg.config.budget);
          const row={...search,restricted:job.move};
          const value={signature,row,workerMs:Date.now()-begin,environment:environment()};
          await atomic(path,pack(value));
        }else state.resumed++;
        const data=await readFile(path),p=unpack(data,signature);
        assert.deepEqual(p.environment,environment());
        assert(Number.isSafeInteger(p.workerMs)&&p.workerMs>=0);
        admit(job,p.row,r,cache);
        blocks.push(p);state.done++;state.phaseDone++;
        if(pilot.has(job.index))s.pilot++;
        state.workerMs+=p.workerMs;s.workerMs+=p.workerMs;
        bytes+=data.length;used+=data.length;
        assert(used<=32*2**20&&s.workerMs<=1800000);
        if(state.phaseDone===1||state.phaseDone%20===0)await update(phase);
      }
      if(!s.projection&&jobs.length)checkPilot();
      function checkPilot(){
        assert(s.pilot&&state.phaseDone===s.pilot);
        const scale=jobs.length/s.pilot;
        s.projection={workerMs:s.workerMs*scale,bytes:bytes*scale};
        console.log(phase,s.projection,'queries',jobs.length,'reused',reused);
        assert(s.projection.workerMs<=1800000&&s.projection.bytes<=32*2**20);
      }
    }finally{
      if(engine&&engine.child.exitCode===null&&engine.child.signalCode===null){
        const exited=once(engine.child,'exit');
        engine.close();await exited;
      }
      state.workers=0;
    }
  }
  if(existsSync(pause))return;
  const raw=Buffer.from(JSON.stringify(blocks)),gz=gzipSync(raw);
  assert(gz.length<=32*2**20);
  const artifact={sha256:hash(gz),bytes:gz.length,uncompressedSha256:hash(raw)};
  const selection=digest(selected.map(r=>[r.key,r.choice]));
  await locked(binding.code,revision);
  await atomic(base+'/searches.json.gz',gz);
  await atomic(base+'/observations.json',json({id,binding,receipt,session,artifact,selection,summary,
    count:blocks.length,costMs:state.workerMs,elapsedMs:Date.now()-start}));
  console.log('Searches',blocks.length,'worker seconds',state.workerMs/1000,'inventory',base+'/observations.json');
}
