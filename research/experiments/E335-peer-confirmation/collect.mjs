import {mkdir,readFile,writeFile,statfs,unlink} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {study,ledger,panel} from './panel.mjs';
import {addSparse,project,limit,requested,pilotIndices} from '../E325-population-histories/prefix.mjs';
import {side} from './panel.mjs';
import {mask,skip,key,searchGame} from '../E314-fresh-800/sparse.mjs';
import {recover} from '../E285-engine-performance/cache.mjs';
import {study as prior} from '../E285-engine-performance/lines.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {hash,json,head,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {configs,sharedPrefixes,digest,atomic,pack,unpack,projection} from '../E282-rating-models/evidence.mjs';
import {committed,encode,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {Engine} from '../../../tools/calibration/engine.mjs';

const root='research/runs/E335/search',pause=root+'/pause',status=root+'/status.json';
const action=process.argv[2]||'run';
await mkdir(root,{recursive:true});
const request=()=>writeFileSync(pause,new Date().toISOString());
if(action==='pause')request();
if(['pause','status'].includes(action)){
  console.log(existsSync(status)?await read(status):'Not started',{pause:existsSync(pause)});
}else{
  assert(['run','resume'].includes(action));
  const lock=await acquire('E335-fixed-nodes');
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
    if(existsSync(ledger+'/scores.json')){console.log('Complete inventory exists');return}
    if(stopping())return;
    process.on('SIGINT',request);process.on('SIGTERM',request);
    await update();
    const revision=head(),protocols=await configs(),names=['nodes19'];
    const {games,manifest,membership,data,verifyArtifact,Chess}=await panel('collect');
    await update('validating earlier histories');
    const selected=games.map(g=>mask(Chess,g,side(g)));
    state.total=games.length;
    await update('validating caches');
    const {caches,parents,receipt}=await recover(protocols);
    assert.deepEqual(receipt,data.receipt);
    const earlier=await read(prior+'/observations.json');
    assert.equal(earlier.id,digest(earlier.binding));
    assert.deepEqual(earlier.binding.protocols,protocols);
    assert.deepEqual(earlier.binding.parents,parents);
    const archive=prior+'/lines.json.gz';
    const synthetic=JSON.parse(verifyArtifact(await readFile(archive),earlier.artifact,archive));
    const histories=[],historyFiles=[];
    const sources=['D007-decision-evidence','D008-performance-tails','D009-beginner-validation',
      'D011-beginner-peers','D012-peer-confirmation','D013-repeat-players','D014-beginner-triplets',
      'D015-recovery','D016-protected-history','D017-longer-history','D018-independent-ranks',
      'D019-beginner-evidence','D020-under-800','D021-fresh-800','D023-sf19-bands','D024-history-calibration','D025-population-histories'];
    for(const source of sources)for(const prefix of source.startsWith('D00')||source.startsWith('D023')||source.startsWith('D024')||source.startsWith('D025')?['']:
      source.startsWith('D011')?['reference-','test-']:source.startsWith('D017')?['first3-']:['test-']){
      const dir='research/datasets/'+source;
      historyFiles.push(dir+'/manifest.json',dir+'/'+prefix+'scores.json');
      const frozen=await read(dir+'/'+prefix+'scores.json');
      assert.equal(frozen.id,digest(frozen.binding));
      assert.deepEqual(frozen.binding.protocols,protocols);
      assert.equal(frozen.binding.dataset,hash(json(await read(dir+'/manifest.json'))));
      assert.equal(frozen.binding.receipt,hash(json(receipt)));
      committed(frozen.binding.code,frozen.session.revision);
      assert.deepEqual(frozen.binding.code,await fingerprints(Object.keys(frozen.binding.code)));
      histories.push({dir,frozen,prefix});
    }
    const code=await fingerprints([...collectorFiles,...historyFiles,study+'/plan.md',study+'/prior.mjs',study+'/source.mjs',
      'research/experiments/E321-sf19-histories/prefix.mjs',
      study+'/panel.mjs',study+'/collect.mjs','research/experiments/E314-fresh-800/sparse.mjs','research/experiments/E325-population-histories/prefix.mjs',ledger+'/manifest.json',ledger+'/registration-replay.json',
      'research/experiments/E294-decisive-mistakes/legal.mjs',
      ...['panel','compact','runner','evidence'].map(n=>'research/experiments/E282-rating-models/'+n+'.mjs'),
      'research/experiments/E283-performance-review/fresh.mjs',
      'research/experiments/E284-high-ratings/source.mjs','research/experiments/E284-high-ratings/panel.mjs',
      prior+'/lines.mjs',prior+'/cache.mjs',prior+'/observations.json',
      'research/experiments/E008-human-quality-curves/code/queries.mjs']);
    committed(code,revision);
    const binding={dataset:hash(json(manifest)),code,protocols,parents,membership,seed:335,
      receipt:hash(json(receipt)),workers:limit,role:'independent confirmation, focal nonforced nodes19'};
    const id=digest(binding),session={revision,command:'node --max-old-space-size=8192 '+study+'/collect.mjs '+action,
      cpu:os.cpus()[0].model,node:process.version,platform:process.platform,started};
    await writeFile(root+'/session-'+started+'.json',json({binding,session,receipt}),{flag:'wx'});
    const shared=sharedPrefixes(games),known={},reuse={};
    // Retain earlier observations only when the exact history and
    // restriction can be requested by this panel. Each verified dense pair ends with the played move.
    const wanted=requested(games);
    for(const n of names){
      const pool=known[n]=new Map();
      for(const {dir,frozen,prefix} of histories){
        if(dir.endsWith('D023-sf19-bands')||dir.endsWith('D024-history-calibration')||dir.endsWith('D025-population-histories')){
          const previous=await read(dir+'/manifest.json'),membership=[];
          for(const role of ['fit','cal','test']){
            const path=dir+'/'+role+'-'+n+'.json.gz',input=dir+'/'+role+'.json.gz';
            const source=JSON.parse(verifyArtifact(await readFile(input),previous.files[role],input));
            const entries=JSON.parse(verifyArtifact(await readFile(path),frozen.files[path],path));
            assert(source.every(g=>g.role===role));
            membership.push(...source.map(g=>hash(json(g))));
            addSparse(pool,wanted,source,entries);
          }
          assert.equal(frozen.binding.membership,hash(json(membership)));
          continue;
        }
        const path=dir+'/'+prefix+n+'.json.gz';
        const entries=JSON.parse(verifyArtifact(await readFile(path),frozen.files[path],path));
        if(dir.endsWith('D021-fresh-800')){
          const manifest=await read(dir+'/manifest.json'),gameFile=dir+'/test.json.gz';
          const source=JSON.parse(verifyArtifact(await readFile(gameFile),manifest.file,gameFile));
          assert.equal(frozen.binding.membership,hash(json(source.map(g=>hash(json(g))))));
          addSparse(pool,wanted,source,entries);
          continue;
        }
        for(const [,rows] of entries){
          const history=[];
          for(const pair of rows){
            const played=pair.at(-1)[0];
            for(const [j,row] of pair.entries()){
              const k=key(history,j?played:null);
              if(wanted.has(k))pool.set(k,decode(row));
            }
            history.push(played);
          }
        }
      }
      for(const line of synthetic.filter(l=>l.signature.n===n)){
        assert.equal(line.signature.id,earlier.id);
        for(const [i,pair] of line.rows.entries())for(const [j,row] of pair.entries()){
          const {score,bestmove}=row;
          pool.set(key(line.moves.slice(0,i),j?line.moves[i]:null),{bestmove,score});
        }
      }
      for(const [i,g] of games.entries()){
        const history=[];
        for(const u of g.moves){
          if(selected[i].has(history.length))for(const r of [null,u]){
            const hit=caches[n](history,r);
            if(hit)pool.set(key(history,r),hit);
          }
          history.push(u);
        }
      }
      reuse[n]=new Map(pool);
    }
    wanted.clear();
    const file=(n,i)=>root+'/'+n+'-'+i+'.gz';
    const signature=(n,i)=>({id,n,i,game:digest(games[i])});
    const seen=new Map();
    function accept(n,i,bytes){
      const p=unpack(bytes,signature(n,i));
      const board=new Chess(),history=[];
      assert.equal(p.rows.length,games[i].moves.length);
      for(const [ply,pair] of p.rows.entries()){
        const u=games[i].moves[ply];
        if(!selected[i].has(ply)){skip(board,pair,u);history.push(u);continue}
        verifyLegal(board,pair,u);
        for(const [j,row] of pair.entries()){
          const restricted=j?u:null,k=key(history,restricted);
          if(row.rawInfo){validateSearch(row);encode(row);assert.equal(row.restricted,restricted)}
          else assert.deepEqual(row,known[n].get(k));
          if(shared.has(history.join(' ')))reuse[n].set(k,row);
        }
        history.push(u);
      }
      assert(!seen.has(file(n,i)));
      seen.set(file(n,i),hash(bytes));
      state.done++;
      const s=stats[n];
      s.done++;s.compressed+=bytes.length;assert(s.compressed<=512*2**20);s.workerMs+=p.workerMs;s.plies+=selected[i].size;
      s.calls+=p.calls;s.hits+=p.hits;
    }
    for(const n of names){
      stats[n]={done:0,compressed:0,workerMs:0,plies:0,calls:0,hits:0,totalPlies:selected.reduce((s,set)=>s+set.size,0)};
      for(const i of games.keys()){
        if(stopping())return;
        if(existsSync(file(n,i)))accept(n,i,await readFile(file(n,i)));
        if(i%1000===999)await update('validating checkpoints');
      }
    }
    const positions=pilotIndices(games.length);
    async function batch(n,stage){
      const list=games.map((_,i)=>i).filter(i=>(stage!=='pilot'||positions.has(i))&&!seen.has(file(n,i)));
      if(stopping()||!list.length)return;
      const {bavail,bsize}=await statfs(root);
      assert(bavail*bsize>4*2**30);
      const pool=[],cfg=protocols[n];
      try{
        for(let i=0;i<Math.min(limit,list.length);i++)pool.push(new Engine(cfg.path));
        const identities=await Promise.all(pool.map(async e=>(await e.init(cfg.config)).identity));
        assert.equal(new Set(identities).size,1);
        state.workers=pool.length;
        await update(stage+' '+n);
        const jobs=await Promise.allSettled(pool.map(async engine=>{
          try{
            while(!stopping()&&list.length){
              const i=list.shift();
              const p=await searchGame(engine,games[i],cfg,reuse[n],shared,signature(n,i),stopping,selected[i]);
              if(!p)return;
              const bytes=pack(p);
              assert(!existsSync(file(n,i)));
              await atomic(file(n,i),bytes);
              const saved=await readFile(file(n,i));
              assert.equal(hash(bytes),hash(saved));
              accept(n,i,saved);
              if(stats.nodes19.plies)state.remainingMin=Number(Object.values(stats)
                .reduce((a,t)=>a+(t.totalPlies-t.plies)*t.workerMs/t.plies/(60000*limit),0).toFixed(2));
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
    for(const n of names)await batch(n,'pilot');
    if(stopping())return;
    const pilot=root+'/pilot.json';
    if(!existsSync(pilot))await atomic(pilot,json({id,stats,projection:project(projection(stats))}));
    const first=await read(pilot);
    assert.equal(first.id,id);assert.deepEqual(first.projection,project(projection(first.stats)));
    assert(first.projection.pass&&first.projection.hours<=3.5,'Pilot over limit');
    {
      const stage='collection';
      for(const n of names)await batch(n,stage);
      if(stopping())return;
      await update('verifying '+stage);
      const files={};
      for(const n of names){
        const all=[];
        for(const [i,g] of games.entries()){
          if(stopping())return;
          if(i%1000===0){state.verified=i;await update()}
          const bytes=await readFile(file(n,i));
          assert.equal(hash(bytes),seen.get(file(n,i)));
          const board=new Chess(),p=unpack(bytes,signature(n,i));
          all.push([digest(g),p.rows.map((rows,j)=>{
            if(!selected[i].has(j)){skip(board,rows,g.moves[j]);return null}
            verifyLegal(board,rows,g.moves[j]);
            return rows.map(r=>{
              const v=r.rawInfo?encode(r):[r.bestmove,r.score.cp??null,r.score.mate??null,...(r.score.wdl||[])];assert.deepEqual(decode(v),{bestmove:r.bestmove,score:r.score});return v;
            });
          })]);
        }
        for(const role of Object.keys(manifest.files)){
          const part=all.filter((_,i)=>games[i].role===role);
          assert.equal(part.length,manifest.files[role].games);
          const raw=Buffer.from(JSON.stringify(part)),gz=gzipSync(raw),dest=ledger+'/'+role+'-'+n+'.json.gz';
          files[dest]={bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)};
          if(existsSync(dest))assert.equal(hash(await readFile(dest)),hash(gz));
          else await atomic(dest,gz);
        }
      }
      assert.deepEqual(await fingerprints(Object.keys(code)),code);assert.deepEqual(await configs(),protocols);
      const checks=Object.fromEntries([...seen].sort());
      assert.equal(Object.keys(checks).length,games.length);
      const inventory=ledger+'/scores.json';
      if(existsSync(inventory)){
        const before=await read(inventory);
        assert.equal(before.id,id);assert.deepEqual(before.files,files);
        assert.equal(before.checks,hash(json(checks)));
      }else{
        await atomic(root+'/'+stage+'-checks.json',json(checks));
        await atomic(inventory,json({stage,binding,id,session,files,stats,pilot:first,
          checks:hash(json(checks)),elapsedMs:Date.now()-started}));
      }
    }
    assert.equal(state.done,state.total);
    state.verified=state.total;
    await update('complete');
  }
  try{await run();if(existsSync(pause)&&state.phase!=='complete')await update('paused')}
  catch(e){state.error=e.message.slice(0,200);await update('failed');throw e}
  finally{lock.close()}
}
