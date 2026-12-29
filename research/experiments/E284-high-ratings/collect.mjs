import {mkdir,readFile,writeFile,statfs,unlink} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {fresh,ledger as priorLedger} from '../E283-performance-review/fresh.mjs';
import {study,ledger} from './source.mjs';
import {openPanel} from './panel.mjs';
import {hash,json,head,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {configs,imports,sharedPrefixes,digest,atomic,searchGame,pack,unpack,validate,projection,
  queue,root as old} from '../E282-rating-models/evidence.mjs';
import {committed,encode,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {Engine} from '../../../tools/calibration/engine.mjs';

const root='research/runs/E284/search',pause=root+'/pause',status=root+'/status.json';
const action=process.argv[2]||'run';
await mkdir(root,{recursive:true});
const request=()=>writeFileSync(pause,new Date().toISOString());
if(action==='pause')request();
if(['pause','status'].includes(action)){
  console.log(existsSync(status)?await read(status):'Not started',{pause:existsSync(pause)});
}else{
  assert(['run','resume'].includes(action));
  const lock=await acquire('E284-fixed-nodes');
  let failed=false;
  const stopping=()=>failed||existsSync(pause);
  const started=Date.now(),state={phase:'admission',done:0,workers:0},stats={};
  let chain=Promise.resolve();
  function update(phase){
    if(phase)state.phase=phase;
    const bytes=json({...state,time:new Date().toISOString(),stats});
    chain=chain.then(()=>atomic(status,bytes));
    return chain;
  }
  async function run(){
    if(action==='resume'&&existsSync(pause))await unlink(pause);
    if(existsSync(ledger+'/scores.json'))return;
    if(stopping())return;
    process.on('SIGINT',request);process.on('SIGTERM',request);
    await update();
    const {base,games:older,manifest:previous}=await fresh('collect'),protocols=await configs();
    const {manifest,roster:{test:games}}=await openPanel('collect',['test'],base);
    const prior=await read(priorLedger+'/scores.json'),checks5=await read('research/runs/E283/search/checks.json');
    assert.equal(prior.id,digest(prior.binding));
    assert.equal(prior.binding.dataset,hash(json(previous)));
    assert.deepEqual(prior.binding.protocols,protocols);
    assert.equal(prior.checks,hash(json(checks5)));
    committed(await fingerprints([priorLedger+'/scores.json']),head());
    state.total=games.length*2;
    await update('validating caches');
    const revision=head(),names=['nodes19','nodes18'];
    const book=await read('research/datasets/D004-rating-prefix/observations.json');
    assert.equal(book.dataset,hash(json(base.d004)));
    assert.deepEqual(book.protocols,protocols);
    const prev=await read(old+'/inventory.json');
    assert.equal(book.inventory,hash(json(prev)));
    const {caches,parents}=await imports(base,protocols);
    const helpers=['panel','compact','runner','evidence'].map(n=>'research/experiments/E282-rating-models/'+n+'.mjs');
    const code=await fingerprints([...collectorFiles,...helpers,'research/experiments/E283-performance-review/fresh.mjs',study+'/source.mjs',study+'/panel.mjs',study+'/collect.mjs',
      'research/experiments/E008-human-quality-curves/code/queries.mjs']);
    committed(code,revision);
    const binding={dataset:hash(json(manifest)),code,protocols,prior:hash(json(book)),parents,D005:hash(json(prior)),seed:284,
      receipt:hash(json(base.receipt)),workers:12,role:'blind raw collection'};
    const id=digest(binding),session={revision,command:'node '+study+'/collect.mjs '+action,
      cpu:os.cpus()[0].model,node:process.version,platform:process.platform,started};
    await writeFile(root+'/session-'+started+'.json',json({binding,session,receipt:base.receipt}),{flag:'wx'});
    const shared=sharedPrefixes(games),needed=new Set();
    for(const g of games)for(let i=0;i<g.moves.length;i++)needed.add(g.moves.slice(0,i).join(' '));
    const file=(n,i)=>root+'/'+n+'-'+i+'.gz';
    const signature=(n,i)=>({id,n,i,game:digest(games[i])});
    const seen=new Map();
    function accept(n,i,bytes){
      const p=unpack(bytes,signature(n,i));
      validate(p,games[i],caches[n],shared);
      assert(!seen.has(file(n,i)));
      seen.set(file(n,i),hash(bytes));
      state.done++;
      const s=stats[n];
      s.done++;s.compressed+=bytes.length;s.workerMs+=p.workerMs;s.plies+=p.rows.length;
      s.calls+=p.calls;s.hits+=p.hits;
    }
    for(const n of names){
      stats[n]={done:0,compressed:0,workerMs:0,plies:0,calls:0,hits:0,totalPlies:games.reduce((s,g)=>s+g.moves.length,0)};
      for(const [i,g] of queue(base.games,n).entries()){
        if(stopping())return;
        const path=n+'/'+String(i).padStart(4,'0')+'.json.gz';
        const bytes=await readFile(old+'/'+path);
        assert.equal(hash(bytes),prev.files[path].sha256);
        const p=unpack(bytes,{runHash:book.runHash,protocol:n,index:i,game:digest(g)});
        validate(p,g,caches[n],needed);
      }
      for(const [i,g] of older.entries()){
        if(stopping())return;
        const path='research/runs/E283/search/'+n+'-'+i+'.gz';
        const bytes=await readFile(path);
        assert.equal(hash(bytes),checks5[path]);
        validate(unpack(bytes,{id:prior.id,n,i,game:digest(g)}),g,caches[n],needed);
      }
      for(const i of games.keys())if(existsSync(file(n,i)))accept(n,i,await readFile(file(n,i)));
    }
    async function batch(n,pilot){
      const list=games.map((_,i)=>i).filter(i=>(!pilot||i<12)&&!seen.has(file(n,i)));
      if(stopping()||!list.length)return;
      const {bavail,bsize}=await statfs(root);
      assert(bavail*bsize>8*2**30);
      const pool=[],cfg=protocols[n];
      try{
        for(let i=0;i<Math.min(12,list.length);i++)pool.push(new Engine(cfg.path));
        const identities=await Promise.all(pool.map(async e=>(await e.init(cfg.config)).identity));
        assert.equal(new Set(identities).size,1);
        state.workers=pool.length;
        await update((pilot?'pilot ':'full ')+n);
        const jobs=await Promise.allSettled(pool.map(async engine=>{
          try{
            while(!stopping()&&list.length){
              const i=list.shift();
              const p=await searchGame(engine,games[i],cfg,caches[n],shared,signature(n,i),stopping);
              if(!p)return;
              const bytes=pack(p);
              assert(!existsSync(file(n,i)));
              await atomic(file(n,i),bytes);
              const saved=await readFile(file(n,i));
              assert.equal(hash(bytes),hash(saved));
              accept(n,i,saved);
              if(stats.nodes19.plies&&stats.nodes18.plies)state.remainingMin=Number(Object.values(stats)
                .reduce((a,t)=>a+(t.totalPlies-t.plies)*t.workerMs/t.plies/720000,0).toFixed(2));
              await update();
            }
          }catch(e){failed=true;throw e}
        }));
        const error=jobs.find(j=>j.status==='rejected');
        if(error)throw error.reason;
      }finally{
        await Promise.all(pool.map(async e=>{
          if(e.child.exitCode!==null||e.child.signalCode!==null)return;
          const exited=once(e.child,'exit');e.close();await exited;
        }));
        state.workers=0;
      }
    }
    for(const n of names)await batch(n,true);
    if(stopping())return;
    const pilot=root+'/pilot.json';
    if(!existsSync(pilot))await atomic(pilot,json({id,stats,projection:projection(stats)}));
    const first=await read(pilot);
    assert.equal(first.id,id);assert.deepEqual(first.projection,projection(first.stats));
    assert(first.projection.hours<=1.5&&first.projection.bytes<=512*2**20,'Pilot over limit');
    for(const n of names)await batch(n,false);
    if(stopping())return;
    assert.equal(state.done,state.total);
    await update('verifying scores');
    const files={};
    for(const n of names){
      const all=[];
      for(const [i,g] of games.entries()){
        if(stopping())return;
        const bytes=await readFile(file(n,i));
        assert.equal(hash(bytes),seen.get(file(n,i)));
        const board=new base.Chess(),p=unpack(bytes,signature(n,i));
        all.push([digest(g),p.rows.map((rows,j)=>{
          verifyLegal(board,rows,g.moves[j]);
          return rows.map(r=>{
            const v=encode(r);assert.deepEqual(decode(v),{bestmove:r.bestmove,score:r.score});return v;
          });
        })]);
      }
      const raw=Buffer.from(JSON.stringify(all)),gz=gzipSync(raw),dest=ledger+'/'+n+'.json.gz';
      files[dest]={bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)};
      if(existsSync(dest))assert.equal(hash(await readFile(dest)),hash(gz));
      else await atomic(dest,gz);
    }
    assert.deepEqual(await fingerprints(Object.keys(code)),code);assert.deepEqual(await configs(),protocols);
    const checks=Object.fromEntries([...seen].sort());
    await atomic(root+'/checks.json',json(checks));
    await atomic(ledger+'/scores.json',json({binding,id,session,files,stats,pilot:first,checks:hash(json(checks)),elapsedMs:Date.now()-started}));
    await update('complete');
  }
  try{await run();if(existsSync(pause)&&state.phase!=='complete')await update('paused')}
  catch(e){state.error=e.message.slice(0,200);await update('failed');throw e}
  finally{lock.close()}
}
