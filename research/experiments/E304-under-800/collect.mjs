import {mkdir,readFile,writeFile,statfs,unlink} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {study,ledger,panel} from './panel.mjs';
import {panel as single,ledger as D19,study as E303} from '../E303-beginner-evidence/panel.mjs';
import {panel as independent,ledger as D18,study as E299} from '../E299-independent-ranks/panel.mjs';
import {panel as development} from '../E298-performance-loss/panel.mjs';
import {ledger as D17} from '../E297-longer-history/source.mjs';
import {ledger as D16,study as E296,panel as previous} from '../E296-protect-strength/panel.mjs';
import {study as E297} from '../E297-longer-history/panel.mjs';
import {ledger as D15,study as E295} from '../E295-recovery/panel.mjs';
import {ledger as D14,study as E294} from '../E294-decisive-mistakes/panel.mjs';
import {ledger as D13,study as E293} from '../E293-strength-performance/panel.mjs';
import {ledger as D12,study as E292} from '../E292-peer-confirmation/panel.mjs';
import {ledger as D11,study as E290} from '../E290-beginner-peers/panel.mjs';
import {ledger as D7,study as E7} from '../E287-decision-evidence/panel.mjs';
import {ledger as D8,study as E8} from '../E288-performance-tails/panel.mjs';
import {ledger as D9,study as E9} from '../E289-beginner-validation/panel.mjs';
import {recover} from '../E285-engine-performance/cache.mjs';
import {study as prior} from '../E285-engine-performance/lines.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {hash,json,head,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {configs,sharedPrefixes,digest,atomic,searchGame,pack,unpack,projection} from '../E282-rating-models/evidence.mjs';
import {committed,encode,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {Engine} from '../../../tools/calibration/engine.mjs';

const root='research/runs/E304/search',pause=root+'/pause',status=root+'/status.json';
const action=process.argv[2]||'run';
await mkdir(root,{recursive:true});
const request=()=>writeFileSync(pause,new Date().toISOString());
if(action==='pause')request();
if(['pause','status'].includes(action)){
  console.log(existsSync(status)?await read(status):'Not started',{pause:existsSync(pause)});
}else{
  assert(['run','resume'].includes(action));
  const lock=await acquire('E304-fixed-nodes');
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
    if(existsSync(ledger+'/test-scores.json'))return;
    if(stopping())return;
    process.on('SIGINT',request);process.on('SIGTERM',request);
    await update();
    const revision=head(),protocols=await configs(),names=['nodes19','nodes18'];
    const {games,manifest,membership,data,verifyArtifact,Chess}=await panel('collect');
    await update('validating earlier histories');
    const d19=await single('collect');
    assert.deepEqual(d19.data.receipt,data.receipt);
    const d18=await independent('collect');
    assert.deepEqual(d18.data.receipt,data.receipt);
    const d17=await development('collect');
    assert.deepEqual(d17.data.receipt,data.receipt);
    const d16=await previous('collect'),d15=d16.prior;
    assert.deepEqual(d16.data.receipt,data.receipt);
    const d14=d15.prior,d13=d14.prior,d12=d13.prior,d11=d12.prior,d9=d11.prior;
    state.total=games.length*2;
    await update('validating caches');
    const {caches,parents,receipt}=await recover(protocols);
    assert.deepEqual(receipt,data.receipt);
    const earlier=await read(prior+'/observations.json');
    assert.equal(earlier.id,digest(earlier.binding));
    assert.deepEqual(earlier.binding.protocols,protocols);
    assert.deepEqual(earlier.binding.parents,parents);
    const archive=prior+'/lines.json.gz';
    const synthetic=JSON.parse(verifyArtifact(await readFile(archive),earlier.artifact,archive));
    const histories=[];
    for(const [dir,source,prefix=''] of [[D7,d9.prior.prior],[D8,d9.prior],[D9,d9],
      [D11,{manifest:d11.manifest,games:d11.reference},'reference-'],
      [D11,{manifest:d11.manifest,games:d11.test},'test-'],[D12,d12,'test-'],[D13,d13,'test-'],[D14,d14,'test-'],[D15,d15,'test-'],[D16,d16,'test-'],[D17,d17,'first3-'],[D18,d18,'test-'],[D19,d19,'test-']]){
      const frozen=await read(dir+'/'+prefix+'scores.json');
      assert.equal(frozen.id,digest(frozen.binding));
      assert.deepEqual(frozen.binding.protocols,protocols);
      assert.equal(frozen.binding.dataset,hash(json(source.manifest)));
      assert.equal(frozen.binding.receipt,hash(json(receipt)));
      committed(frozen.binding.code,frozen.session.revision);
      assert.deepEqual(frozen.binding.code,await fingerprints(Object.keys(frozen.binding.code)));
      if(dir===D17)assert.equal(frozen.binding.membership,d17.membership);
      if(dir===D18)assert.equal(frozen.binding.membership,d18.membership);
      if(dir===D19)assert.equal(frozen.binding.membership,d19.membership);
      histories.push({dir,source,frozen,prefix});
    }
    const code=await fingerprints([...collectorFiles,study+'/plan.md',study+'/prior.mjs',E303+'/panel.mjs',E303+'/prior.mjs',D19+'/test-scores.json',E299+'/source.mjs',E299+'/panel.mjs',E299+'/prior.mjs',D18+'/test-scores.json',D17+'/first3-scores.json','research/experiments/E298-performance-loss/panel.mjs',E297+'/panel.mjs',E297+'/source.mjs',E296+'/panel.mjs',E296+'/source.mjs',D16+'/test-scores.json',E295+'/panel.mjs',E295+'/source.mjs',D15+'/test-scores.json',E294+'/panel.mjs',E294+'/source.mjs',D14+'/test-scores.json',D13+'/test-scores.json',E293+'/panel.mjs',D12+'/test-scores.json',E292+'/panel.mjs',D11+'/reference-scores.json',D11+'/test-scores.json',E290+'/panel.mjs',D9+'/scores.json',E9+'/panel.mjs',E9+'/extra.mjs',D8+'/scores.json',E8+'/panel.mjs',D7+'/scores.json',E7+'/panel.mjs',study+'/panel.mjs',study+'/collect.mjs',
      ...['panel','compact','runner','evidence'].map(n=>'research/experiments/E282-rating-models/'+n+'.mjs'),
      'research/experiments/E283-performance-review/fresh.mjs',
      'research/experiments/E284-high-ratings/source.mjs','research/experiments/E284-high-ratings/panel.mjs',
      prior+'/lines.mjs',prior+'/cache.mjs',prior+'/observations.json',
      'research/experiments/E008-human-quality-curves/code/queries.mjs']);
    committed(code,revision);
    const binding={dataset:hash(json(manifest)),code,protocols,parents,membership,seed:304,
      receipt:hash(json(receipt)),workers:12,role:'independent test collection'};
    const id=digest(binding),session={revision,command:'node '+study+'/collect.mjs '+action,
      cpu:os.cpus()[0].model,node:process.version,platform:process.platform,started};
    await writeFile(root+'/session-'+started+'.json',json({binding,session,receipt}),{flag:'wx'});
    const shared=sharedPrefixes(games),known={},reuse={};
    const key=(a,r)=>a.join(' ')+'|'+(r||'');
    // Retain earlier observations only when the exact history and
    // restriction can be requested by this panel. Decode every row.
    const wanted=new Set();
    for(const g of games){
      const history=[];
      for(const move of g.moves){
        wanted.add(key(history,null));wanted.add(key(history,move));
        history.push(move);
      }
    }
    for(const n of names){
      const pool=known[n]=new Map();
      for(const {dir,source,frozen,prefix} of histories){
        const path=dir+'/'+prefix+n+'.json.gz';
        const entries=JSON.parse(verifyArtifact(await readFile(path),frozen.files[path],path));
        assert.equal(entries.length,source.games.length);
        for(const [i,[id,rows]] of entries.entries()){
          const g=source.games[i];
          assert.equal(id,digest(g));assert.equal(rows.length,g.moves.length);
          const history=[];
          for(const [ply,pair] of rows.entries()){
            for(const [j,row] of pair.entries()){
              const k=key(history,j?g.moves[ply]:null),value=decode(row);
              if(wanted.has(k))pool.set(k,value);
            }
            history.push(g.moves[ply]);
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
      for(const g of games){
        const history=[];
        for(const u of g.moves){
          for(const r of [null,u]){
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
      s.done++;s.compressed+=bytes.length;s.workerMs+=p.workerMs;s.plies+=p.rows.length;
      s.calls+=p.calls;s.hits+=p.hits;
    }
    for(const n of names){
      stats[n]={done:0,compressed:0,workerMs:0,plies:0,calls:0,hits:0,totalPlies:games.reduce((s,g)=>s+g.moves.length,0)};
      for(const i of games.keys())if(existsSync(file(n,i)))accept(n,i,await readFile(file(n,i)));
    }
    async function batch(n,stage){
      const list=games.map((_,i)=>i).filter(i=>(stage!=='pilot'||i<12)&&!seen.has(file(n,i)));
      if(stopping()||!list.length)return;
      const {bavail,bsize}=await statfs(root);
      assert(bavail*bsize>4*2**30);
      const pool=[],cfg=protocols[n];
      try{
        for(let i=0;i<Math.min(12,list.length);i++)pool.push(new Engine(cfg.path));
        const identities=await Promise.all(pool.map(async e=>(await e.init(cfg.config)).identity));
        assert.equal(new Set(identities).size,1);
        state.workers=pool.length;
        await update(stage+' '+n);
        const jobs=await Promise.allSettled(pool.map(async engine=>{
          try{
            while(!stopping()&&list.length){
              const i=list.shift();
              const p=await searchGame(engine,games[i],cfg,reuse[n],shared,signature(n,i),stopping);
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
    for(const n of names)await batch(n,'pilot');
    if(stopping())return;
    const pilot=root+'/pilot.json';
    if(!existsSync(pilot))await atomic(pilot,json({id,stats,projection:projection(stats)}));
    const first=await read(pilot);
    assert.equal(first.id,id);assert.deepEqual(first.projection,projection(first.stats));
    assert(first.projection.hours<=3&&first.projection.bytes<=256*2**20,'Pilot over limit');
    {
      const stage='test';
      for(const n of names)await batch(n,stage);
      if(stopping())return;
      await update('verifying '+stage);
      const files={};
      for(const n of names){
        const all=[];
        for(const [i,g] of games.entries()){
          if(stopping())return;
          const bytes=await readFile(file(n,i));
          assert.equal(hash(bytes),seen.get(file(n,i)));
          const board=new Chess(),p=unpack(bytes,signature(n,i));
          all.push([digest(g),p.rows.map((rows,j)=>{
            verifyLegal(board,rows,g.moves[j]);
            return rows.map(r=>{
              const v=r.rawInfo?encode(r):[r.bestmove,r.score.cp??null,r.score.mate??null,...(r.score.wdl||[])];assert.deepEqual(decode(v),{bestmove:r.bestmove,score:r.score});return v;
            });
          })]);
        }
        const raw=Buffer.from(JSON.stringify(all)),gz=gzipSync(raw),dest=ledger+'/'+stage+'-'+n+'.json.gz';
        files[dest]={bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)};
        if(existsSync(dest))assert.equal(hash(await readFile(dest)),hash(gz));
        else await atomic(dest,gz);
      }
      assert.deepEqual(await fingerprints(Object.keys(code)),code);assert.deepEqual(await configs(),protocols);
      const checks=Object.fromEntries([...seen].sort());
      assert.equal(Object.keys(checks).length,2*games.length);
      const inventory=ledger+'/'+stage+'-scores.json';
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
    await update('complete');
  }
  try{await run();if(existsSync(pause)&&state.phase!=='complete')await update('paused')}
  catch(e){state.error=e.message.slice(0,200);await update('failed');throw e}
  finally{lock.close()}
}
