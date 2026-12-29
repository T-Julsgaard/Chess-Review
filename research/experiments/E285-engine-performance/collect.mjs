import {mkdir,readFile,writeFile,unlink,statfs} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {once} from 'node:events';
import os from 'node:os';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Engine} from '../../../tools/calibration/engine.mjs';
import {hash,json,head,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest,atomic,pack,unpack} from '../E282-rating-models/evidence.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {recover} from './cache.mjs';
import {cases,names,study,verifyLine} from './lines.mjs';

const root='research/runs/E285/search',pause=root+'/pause',status=root+'/status.json';
await mkdir(root,{recursive:true});
const request=()=>writeFileSync(pause,new Date().toISOString());
const action=process.argv[2]||'run';
if(action==='pause')request();
if(['pause','status'].includes(action)){
  console.log(existsSync(status)?await read(status):'Not started',{pause:existsSync(pause)});
}else{
  assert(['run','resume'].includes(action));
  const lock=await acquire('E285-legal-lines'),started=Date.now();
  const state={phase:'admission',done:0,total:96,workers:0,calls:0,hits:0,workerMs:0};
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
    const revision=head(),protocols=await configs();
    const code=await fingerprints([...collectorFiles,...['collect.mjs','cache.mjs','lines.mjs','plan.md'].map(f=>study+'/'+f),
      ...['runner','panel','evidence','compact'].map(f=>'research/experiments/E282-rating-models/'+f+'.mjs'),
      'research/experiments/E283-performance-review/fresh.mjs','research/experiments/E284-high-ratings/source.mjs',
      'research/experiments/E284-high-ratings/panel.mjs','research/experiments/E008-human-quality-curves/code/queries.mjs']);
    committed(code,revision);
    const {caches,parents,Chess,receipt}=await recover(protocols);
    const binding={protocols,code,parents,seed:285,receipt:hash(json(receipt)),workers:12};
    const id=digest(binding),session={revision,command:'node '+study+'/collect.mjs '+action,
      cpu:os.cpus()[0].model,platform:process.platform,node:process.version,started};
    await writeFile(root+'/session-'+started+'.json',json({binding,session,receipt}),{flag:'wx'});
    const saved=new Map(),pending={nodes19:new Map(),nodes18:new Map()};
    const key=(history,restricted)=>history.join(' ')+'|'+(restricted||'');
    const path=(n,source,i)=>root+'/'+n+'-'+source+'-'+i+'.gz';
    function accept(n,source,i,bytes){
      const p=unpack(bytes,{id,n,source,i});
      verifyLine(Chess,p,i,n===source);
      const history=[];
      for(const [j,line] of p.rows.entries()){
        for(const [k,row] of line.entries()){
          const restriction=k?p.moves[j]:null;
          if(row.rawInfo)validateSearch(row);
          else assert.deepEqual(row,caches[n](history,restriction));
          pending[n].set(key(history,restriction),row);
        }
        history.push(p.moves[j]);
      }
      if(n!==source)assert.deepEqual(p.moves,saved.get(path(source,source,i)).moves);
      saved.set(path(n,source,i),p);
      state.done++;state.calls+=p.calls;state.hits+=p.hits;state.workerMs+=p.workerMs;
    }
    const pools=names.map(n=>[n,n]).concat(names.map((n,i)=>[n,names[1-i]]));
    for(const [n,s] of pools)for(const i of cases.keys()){
      if(stop())return;
      if(existsSync(path(n,s,i)))accept(n,s,i,await readFile(path(n,s,i)));
    }
    async function batch(n,source,pilot){
      const work=[...cases.keys()].filter(i=>(!pilot||i<2)&&!saved.has(path(n,source,i)));
      if(!work.length||stop())return;
      const {bavail,bsize}=await statfs(root);
      assert(bavail*bsize>4*2**30);
      const cfg=protocols[n],pool=[];
      try{
        for(let i=0;i<Math.min(12,work.length);i++)pool.push(new Engine(cfg.path));
        await Promise.all(pool.map(e=>e.init(cfg.config)));
        state.workers=pool.length;
        await update((pilot?'pilot ':'full ')+n+' reviewing '+source);
        const jobs=await Promise.allSettled(pool.map(async e=>{
          try{
            while(work.length&&!stop()){
              const i=work.shift(),rule=cases[i],board=new Chess(),moves=[],rows=[];
              const begin=Date.now(),original=n===source?null:saved.get(path(source,source,i));
              let calls=0,hits=0;
              async function query(restricted){
                const k=key(moves,restricted),hit=pending[n].get(k)||caches[n](moves,restricted);
                if(hit){hits++;return hit}
                const task=e.search(moves,restricted,cfg.config.budget).then(r=>{
                  calls+=r.exactRecovery?2:1;
                  const row={...r,restricted};validateSearch(row);return row;
                });
                pending[n].set(k,task);return task;
              }
              for(let j=0;j<60&&!board.isGameOver();j++){
                if(stop())return;
                const best=await query(null);
                const u=original?original.moves[j]:j===rule.ply?rule.move:best.bestmove;
                const line=u===best.bestmove?[best]:[best,await query(u)];
                board.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
                moves.push(u);rows.push(line);
              }
              const bytes=pack({signature:{id,n,source,i},moves,rows,calls,hits,workerMs:Date.now()-begin});
              await atomic(path(n,source,i),bytes);
              accept(n,source,i,await readFile(path(n,source,i)));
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
    for(const [n,s] of pools)await batch(n,s,true);
    if(stop())return;
    const pilot=[...saved.values()].filter(p=>p.signature.i<2);
    assert.equal(pilot.length,8);
    const projectedMinutes=pilot.reduce((a,p)=>a+p.workerMs,0)/60000;
    const projectedBytes=pilot.reduce((a,p)=>a+pack(p).length,0)*12;
    await update('pilot complete');
    assert(projectedMinutes<=45&&projectedBytes<=256*2**20);
    for(const [n,s] of pools)await batch(n,s,false);
    if(stop())return;
    assert.equal(state.done,96);
    const lines=pools.flatMap(([n,s])=>cases.map((_,i)=>saved.get(path(n,s,i))));
    const raw=Buffer.from(JSON.stringify(lines)),gz=gzipSync(raw);
    assert.deepEqual(code,await fingerprints(Object.keys(code)));
    assert.deepEqual(protocols,await configs());
    await atomic(study+'/lines.json.gz',gz);
    const artifact={sha256:hash(gz),bytes:gz.length,uncompressedSha256:hash(raw)};
    await atomic(study+'/observations.json',json({id,binding,session,artifact,projectedMinutes,projectedBytes,
      stats:{...state,phase:'complete'},elapsedMs:Date.now()-started}));
    await update('complete');
  }
  try{await run();if(existsSync(pause))await update('paused')}
  catch(e){state.error=e.message.slice(0,130);await update('failed');throw e}
  finally{lock.close()}
}
