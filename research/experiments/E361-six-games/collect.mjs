import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,statfs,unlink} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {once} from 'node:events';
import {Engine} from '../../../tools/calibration/engine.mjs';
import {hash,json,head,read} from '../E281-paired-accuracy/panel.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {configs,sharedPrefixes,digest,atomic,pack,unpack} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {mask,searchGame} from '../E314-fresh-800/sparse.mjs';
import {limit,count,cap,pilot,projection,asCompact,checkPayload} from './core.mjs';

const root='research/runs/E361/search',pause=root+'/pause',status=root+'/status.json';
const study='research/experiments/E361-six-games',inventory=study+'/last3-scores.json';
const proof=study+'/last3-verification.json',archive=study+'/last3-nodes19.json.gz';
const pipe='E361-six-games',n='nodes19';
const [action,...extra]=process.argv.slice(2);
assert(!extra.length&&['run','pause','resume','status','pilot','verify'].includes(action));
const request=()=>writeFileSync(pause,new Date().toISOString(),{flush:true});
const paused=()=>existsSync(pause);
const file=i=>root+'/'+n+'-'+i+'.gz';
async function same(path,bytes){
  if(!existsSync(path))await atomic(path,bytes);
  assert.equal(hash(await readFile(path)),hash(bytes));
}
async function report(){
  let active=true;
  try{const lock=await acquire(pipe);lock.close();active=false}
  catch(e){if(e.code!=='EADDRINUSE')throw e}
  const s=existsSync(status)?await read(status):{phase:'not started'};
  console.log({...s,active,workers:active?s.workers:0,pauseRequested:paused(),
    sealed:existsSync(inventory),verified:existsSync(proof)});
}
function stats(totalPlies){
  return {done:0,compressed:0,workerMs:0,plies:0,calls:0,hits:0,totalPlies};
}
async function controller(){
  const lock=await acquire(pipe);
  const started=Date.now(),revision=head(),verify=action==='verify';
  const state={pid:process.pid,action,phase:'starting',workers:0,total:count,done:0};
  let chain=Promise.resolve(),failed=false;
  const stopping=()=>failed||paused();
  function update(phase){
    if(phase)state.phase=phase;
    const bytes=json({...state,time:new Date().toISOString()});
    chain=chain.then(()=>atomic(status,bytes));
    return chain;
  }
  async function run(){
    if(!verify&&existsSync(inventory)){await update('sealed, use verify');return}
    if(verify)assert(existsSync(inventory)&&existsSync(archive));
    if((action==='resume'||verify)&&paused())await unlink(pause);
    process.on('SIGINT',request);process.on('SIGTERM',request);
    if(paused())return;
    await update('D017 admission');
    const admission=await import('./admission.mjs');
    const {side}=await import('../E297-longer-history/panel.mjs');
    assert(admission.study===study&&admission.inventory===inventory&&admission.proof===proof&&admission.archive===archive);
    const base=await admission.admit('collect');
    const {last:games,Chess,data,binding:baseline}=base;
    if(stopping())return;
    await update('checking focal decisions');
    const selected=games.map(g=>mask(Chess,g,side(g)));
    const plies=selected.reduce((s,v)=>s+v.size,0);
    const total=state.stats=stats(plies),smoke=stats(plies);
    if(stopping())return;
    await update('checking historical caches');
    const {recoverQueries}=await import('./cache.mjs');
    const recovered=await recoverQueries(base,selected,stopping,update);
    if(stopping())return;
    const {known,parents}=recovered;
    const binding={...baseline,parents},id=digest(binding);
    const session={revision,command:'node --max-old-space-size=6144 '+study+'/collect.mjs '+action,
      cpu:os.cpus()[0].model,node:process.version,platform:process.platform,started};
    assert.equal(hash(json(data.receipt)),binding.receipt);
    await writeFile(root+'/session-'+started+'.json',json({binding,session,receipt:data.receipt}),{flag:'wx'});
    const origin=root+'/binding.json';
    if(verify)assert(existsSync(origin));
    await same(origin,json({binding,id,receipt:data.receipt}));
    const cfg=binding.protocols[n],shared=sharedPrefixes(games),seen=new Map(),observed=new Map();
    const signature=i=>({id,n,i,game:digest(games[i])});
    let identity;
    function bindIdentity(value){
      assert.match(value,/^Stockfish 19\b/);
      if(!identity)identity=value;
      assert.equal(identity,value);
    }
    function accept(i,bytes){
      const p=unpack(bytes,signature(i));
      bindIdentity(p.identity);
      checkPayload(Chess,games[i],p,known,shared,observed);
      assert(!seen.has(i));seen.set(i,hash(bytes));
      for(const s of pilot.includes(i)?[total,smoke]:[total]){
        s.done++;
        s.compressed+=bytes.length;
        assert(s.compressed<=cap);
        s.workerMs+=p.workerMs;s.plies+=selected[i].size;
        s.calls+=p.calls;s.hits+=p.hits;
      }
      state.done=total.done;
      state.remainingSearchMinutes=Number(((plies-total.plies)*total.workerMs/total.plies/limit/60000).toFixed(2));
    }
    await update('validating checkpoints');
    for(let i=0;i<count;i++){
      if(stopping())return;
      if(existsSync(file(i)))accept(i,await readFile(file(i)));
      else assert(!verify,'Missing checkpoint');
      if(i%500===499)await update();
    }
    // Preserve raw proof on shared prior jobs. New jobs also share pending
    // promises, so only one worker starts any particular prefix/restriction.
    const reuse=new Map([...known,...observed]);
    async function batch(indices,phase){
      const list=indices.filter(i=>!seen.has(i));
      if(!list.length||stopping())return;
      assert(!verify);
      const {bavail,bsize}=await statfs(root);
      assert(bavail*bsize>4*2**30);
      const pool=[];
      try{
        for(let i=0;i<Math.min(limit,list.length);i++)pool.push(new Engine(cfg.path));
        const initialized=await Promise.all(pool.map(e=>e.init(cfg.config)));
        for(const e of initialized)bindIdentity(e.identity);
        state.workers=pool.length;
        await update(phase);
        const jobs=await Promise.allSettled(pool.map(async engine=>{
          try{
            while(list.length&&!stopping()){
              const i=list.shift();
              // A normal pause drains the current game, retaining its proof.
              const p=await searchGame(engine,games[i],cfg,reuse,shared,signature(i),()=>failed,selected[i]);
              if(!p)return;
              const bytes=pack({...p,identity});
              assert(!existsSync(file(i)));
              await same(file(i),bytes);
              accept(i,bytes);
              await update();
            }
          }catch(e){failed=true;throw e}
        }));
        const error=jobs.find(j=>j.status==='rejected');
        if(error)throw error.reason;
      }finally{
        await Promise.all(pool.map(async e=>{
          if(e.child.exitCode!==null||e.child.signalCode!==null)return;
          const exit=once(e.child,'exit');e.close();await exit;
        }));
        state.workers=0;
      }
    }
    await batch(pilot,'pilot');
    if(stopping())return;
    const first={id,stats:smoke,projection:projection(smoke)};
    const pilotFile=root+'/pilot.json';
    if(verify)assert(existsSync(pilotFile));
    await same(pilotFile,json(first));
    state.projection=first.projection;
    assert(first.projection.pass,'Pilot over limit');
    if(action==='pilot'){await update('pilot complete');return}
    await batch([...games.keys()],'collection');
    if(stopping())return;
    assert.equal(total.done,count);assert.equal(total.plies,plies);
    const all=[],checks={};
    await update('rechecking raw proofs');
    for(const [i,g] of games.entries()){
      if(stopping())return;
      const bytes=await readFile(file(i));
      assert.equal(hash(bytes),seen.get(i));
      checks[file(i)]=seen.get(i);
      const p=unpack(bytes,signature(i));
      checkPayload(Chess,g,p,known,shared,observed);
      all.push([digest(g),p.rows.map(pair=>pair===null?null:pair.map(asCompact))]);
      state.verified=i+1;
      if(i%500===499)await update();
    }
    const raw=Buffer.from(JSON.stringify(all)),gzip=gzipSync(raw);
    const files={[archive]:{bytes:gzip.length,sha256:hash(gzip),uncompressedSha256:hash(raw)}};
    assert.deepEqual(base.verifyArtifact(gzip,files[archive],archive),raw);
    await locked(binding.code,revision);
    assert.deepEqual(await configs(),binding.protocols);
    const checksFile=root+'/checks.json';
    if(stopping())return;
    if(verify)assert(existsSync(checksFile));
    await same(checksFile,json(checks));
    await same(archive,gzip);
    const record={id,binding,stage:'last3',identity,files,checks:hash(json(checks)),stats:total,pilot:first};
    if(verify){
      const inv=await read(inventory);
      await locked(inv.binding.code,inv.session.revision);
      for(const [k,v] of Object.entries(record))assert.deepEqual(inv[k],v,k);
      const result={id,inventory:hash(json(inv)),files,checks:record.checks,parents:hash(json(parents)),
        receipt:binding.receipt,stats:total};
      await same(proof,json(result));
      await update('verified');
    }else{
      await same(inventory,json({...record,session,elapsedMs:Date.now()-started}));
      await update('sealed, use verify');
    }
  }
  try{
    await run();
    if(paused()&&!['verified','sealed, use verify'].includes(state.phase))await update('paused');
  }catch(e){
    state.failure={phase:state.phase,code:e.code||e.name,
      trace:String(e.stack).split('\n').filter(l=>/^\s+at .*E361-.*mjs:\d+/.test(l)).slice(0,4)};
    await update('failed');
    throw Error('E361 stopped. Check aggregate status.');
  }finally{lock.close()}
}

await mkdir(root,{recursive:true});
if(action==='pause')request();
else if(action!=='status')await controller();
await report();
