import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {movesOnlyRating} from '../../../lib/public-scoring.js';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {decisions,measures} from '../E311-sf19-peers/model.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {report as previous,localize} from '../E448-early-feedback/feedback.mjs';
import {score,apply,report} from '../E452-rating-contrasts/ratings.mjs';
import {gzipSync} from 'node:zlib';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {describe,credit,analyze} from './influence.mjs';

const self='research/experiments/E453-early-influence',root='research/runs/E453';
const dir=k=>'research/experiments/'+k;
const paths=['E448-early-feedback','E447-missing-comparisons','E441-severe-recovery','E443-peer-crossfit',
  'E330-peer-quality','E325-population-histories','E452-rating-contrasts'].map(dir);
let phase='admission';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),1);
  const {data,verifyArtifact}=await permission('train');
  const sources=[],files=[];
  for(const [i,d] of paths.entries()){
    const name=i===5?'features':'train';
    phase='match '+d;
    sources.push(await matched(d,name,name,data.receipt));
    files.push(...['','-replay','-results'].map(s=>d+'/'+name+s+'.json'));
  }
  const [parent,prior,cal,fit,trained,features,anchor]=sources;
  assert.equal(anchor.original,parent.result);
  assert.equal(parent.original,prior.result);
  assert.equal(parent.calibration,cal.result);assert.equal(parent.fit,fit.result);
  assert.equal(trained.membership,features.membership);assert.equal(trained.role,'June general fit');
  assert.deepEqual(parent.cache,cal.cache);assert.deepEqual(parent.fitCache,fit.cache);
  const records=await fingerprints(files);
  const code={...anchor.code,...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','influence.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  phase='verify caches';
  async function held(prefix,entry){
    const a=await readFile(root+'/held/'+prefix+'main.json.gz'),b=await readFile(root+'/held/'+prefix+'replay.json.gz');
    assert(a.equals(b)&&a.length===entry.bytes);
    return JSON.parse(verifyArtifact(a,entry,prefix+'held.json.gz'));
  }
  const events=await held('',parent.events);
  const check=previous(events,(await read(paths[1]+'/train-results.json')).samples);
  assert.equal(hash(json(check)),parent.result);
  const ledger='research/datasets/D025-population-histories';
  const manifest=await read(ledger+'/manifest.json'),inv=await read(ledger+'/scores.json');
  assert.equal(inv.id,digest(inv.binding));assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);assert.equal(inv.stage,'collection');
  for(const x of [parent,trained,features]){
    assert.equal(x.collection,inv.id);assert.equal(x.dataset,inv.binding.dataset);
  }
  assert.deepEqual(inv.binding.protocols,await configs());assert.equal(parent.protocols,hash(json(inv.binding.protocols)));
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const calibration=await read('data/calibration.json');
  const artifacts={...parent.artifacts};
  async function get(path,entry){
    if(artifacts[path])assert.equal(artifacts[path],entry.sha256);
    artifacts[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  const raw=await get(paths[5]+'/features.json.gz',features.features);
  const reference=await get(paths[4]+'/models.json.gz',trained.model);
  const index=raw.names.indexOf('shipped');
  assert(index>=0&&raw.rows.length===12762&&reference.length===30000);
  const folds=[],signatures=[],observed=[],referenceInputs=[];
  let offset=0,checked=0;
  for(const [role,ref] of [['fit',fit],['cal',cal]]){
    phase='histories '+role;
    const {players,profiles}=await held(role+'-',ref.cache);
    assert.equal(digest(players),ref.observations);
    const path=ledger+'/'+role,packed=path+'-nodes19.json.gz';
    const games=await get(path+'.json.gz',manifest.files[role]);
    const scores=await get(packed,inv.files[packed]);
    const keys=games.map(g=>hash(json(g)));
    assert.equal(hash(json(keys)),role==='cal'?parent.membership:parent.fitMembership);
    signatures.push(...keys);
    assert.equal(features.artifacts[packed],artifacts[packed]);
    assert.equal(games.length,players.length*3);assert.equal(scores.length,games.length);
    const local=events.filter(v=>(v.sample==='cal')===(role==='cal'));
    const marked=new Map(local.map(v=>[v.index,v]));assert.equal(marked.size,local.length);
    const before=Date.now();
    for(const [i,p] of players.entries()){
      const r=raw.rows[offset++],triple=games.slice(3*i,3*i+3);
      validate(triple);
      assert.equal(r.role,role);assert.equal(r.sample,p.sample??'general');
      assert.equal(r.gameY[0],p.y);assert.equal(triple[0].sample,r.sample);
      const sample=role==='cal'?'cal':p.sample==='general'?'general':'supplement';
      if(role==='fit')assert.equal(p.fold,parseInt(hash('E443:'+triple[0].focal).slice(0,8),16)%5);
      const selection=pairIndices(p.games.map(g=>g.legacy));
      const rows=triple.map((g,j)=>{
        const k=3*i+j,y=rating(g),[key,obs]=scores[k];
        assert.equal(key,digest(g));assert.equal(g.role,role);assert.equal(y,r.gameY[j]);
        const moves=decisions(obs,indices(Chess,g)[side(g)],g.moves,calibration.quality);
        const q=measures(moves),a=qualities(moves);
        assert.deepEqual(q,r.q[j]);assert(q.n>=10);
        const m=movesOnlyRating(moves,calibration.movesOnly.sf19.model);
        assert.equal(m,r.single[j][index]);assert(Number.isFinite(r.direct[j]));
        if(sample==='general'){
          assert.deepEqual({rating:y,...a},reference[folds.length]);
          folds.push(p.fold);
          referenceInputs.push(moves.map(m=>[m.bestExpected,m.quality]));
        }
        const unsupported=p.games[j].legacy.raw===null;
        const event=marked.get(k);
        assert.equal(!!event,p.y<1800&&unsupported);
        if(event){
          assert.equal(event.id,i);assert.equal(event.band,band(p.y));assert.equal(event.sample,sample);
          assert.equal(event.pos,selection.all?.indexOf(j)??-1);
          assert.equal(event.trace.length,q.n);checked++;
        }
        const note=event?localize(event.trace):null;
        const early=p.y<1800?describe(moves,obs,profiles[k],note,()=>{
          const {events,...facts}=audit(Chess,g.moves,side(g));
          assert.deepEqual(facts,p.games[j].legacy.tactics);
          assert.equal(events.length,moves.length);
          return events;
        }):null;
        if(event)assert.equal(!!early,!!note);
        return {early,quality:moves.map(m=>[m.bestExpected,m.quality]),tactics:p.games[j].legacy.tactics,y,start:p.y,wdl:q.wdl,squares:a.rms,n:q.n,moves:score(m),direct:score(r.direct[j]),
          unsupported,note};
      });
      if(p.y<1800)observed.push({ids:selection.all??null,sample,band:band(p.y),pool:sample==='general'?p.fold:5,games:rows,
        pair:selection.all?.map(j=>rows[j])??null,exceptional:!!selection.exceptional});
      if(i===11){
        const seconds=(Date.now()-before)*players.length/12000;
        console.log(role,'projected seconds',Math.round(seconds));assert(seconds<1800);
      }
    }
    console.log(role,'verified histories',players.length);
  }
  assert.equal(hash(json(signatures)),features.membership);
  assert.equal(offset,raw.rows.length);assert.equal(folds.length,reference.length);
  assert.equal(checked,events.length);assert.equal(checked,3295);
  phase='peer replays';
  const all=observed.flatMap(p=>p.games);
  assert.equal(all.filter(g=>g.note).length,1318);
  assert.equal(all.filter(g=>g.note?.confirmed).length,271);
  const checks=[apply(all,calibration.context.sf19.model,'peers')];
  for(let f=0;f<=5;f++){
    const peers=reference.filter((_,i)=>folds[i]!==f).map(v=>({rating:v.rating,weight:1,quality:v.rms}));
    const pool=observed.filter(p=>p.pool===f).flatMap(p=>p.games);
    checks.push(apply(pool,{bandwidth:200,peers},'rms'));
    const updated=pool.map(g=>({y:g.y,start:g.start,n:g.n,squares:g.early?.perfect??g.squares}));
    apply(updated,{bandwidth:200,peers},'rms');
    for(const [i,g] of pool.entries())credit(g,updated[i].rms);
    console.log('verified pool',f,peers.length,pool.length);
  }
  assert(all.every(g=>['peers','peersFixed','rms','rmsFixed'].every(k=>Object.hasOwn(g,k))));
  phase='comparisons';
  assert.equal(hash(json({total:observed.length,checks,...report(observed)})),anchor.result);
  const output=analyze(observed);
  const content=Buffer.from(JSON.stringify({referenceInputs,folds,rows:observed.map(p=>({
    ids:p.ids,exceptional:p.exceptional,band:p.band,sample:p.sample,pool:p.pool,games:p.games
  }))}));
  const payload=gzipSync(content),cache={sha256:hash(payload),uncompressedSha256:hash(content),bytes:payload.length};
  assert(cache.bytes<64*2**20);
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<2400000);
  const record={stage,revision,task:'train',role:'June early influence',original:anchor.result,cache,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),events:parent.events,artifacts,fit:fit.cache,cal:cal.cache,
    dataset:parent.dataset,collection:parent.collection,membership:features.membership,
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'saved SF19 observations only',seed:453,bootstrap:5000,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  await writeFile(out+'/observations.json.gz',payload,{flag:'wx'});
  console.log(out,record.result,durationMs,cache.bytes);
}
run().catch(error=>{
  console.error('E453 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
