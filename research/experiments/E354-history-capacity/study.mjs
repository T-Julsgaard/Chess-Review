import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {panel} from '../E325-population-histories/panel.mjs';
import {frames,ledger,index} from '../E325-population-histories/source.mjs';
import {roster} from '../E335-peer-confirmation/prior.mjs';
import {cohort,screen,capacity} from './capacity.mjs';

const study='research/experiments/E354-history-capacity';
const latest='research/datasets/D026-fresh-confirmation',month='2026-06';
const start=Date.now(),revision=head(),stage=process.argv[2];
const budget=()=>{
  assert(Date.now()-start<3600000);
  assert(process.memoryUsage().rss<7*2**30&&process.resourceUsage().maxRSS<7*2**20);
};
let phase='approval';

// D026 membership only. Use its frozen roster, including unscored people,
// without reading any July games, scores, frame cache or fitted artifacts.
async function exclusions(base,pool){
  const before=await roster(base);
  const m=await read(latest+'/manifest.json'),replay=await read(latest+'/registration-replay.json');
  assert.equal(m.id,'D026');
  await locked(m.code,m.revision);
  assert.equal(m.receipt,hash(json(base.data.receipt)));
  for(const key of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded'])
    assert.deepEqual(m[key],replay[key]);
  const path=latest+'/roster.json.gz';
  const reserve=JSON.parse(base.verifyArtifact(await readFile(path),m.excluded,path));
  const people=new Set(reserve.people),ids=new Set(reserve.games);
  assert.equal(ids.size,m.games);assert.equal(people.size,m.accounts);
  for(const focal of pool.keys()){
    assert(before.blockedPlayer(focal));
    assert(!people.has(hash('D026:'+focal)));
  }
  return {blockedGame:id=>ids.has(hash('D026:'+id))||before.blockedGame(id),
    blockedPlayer:id=>people.has(hash('D026:'+id))||before.blockedPlayer(id),
    fingerprint:hash(json(m)),roster:m.excluded.sha256,code:m.code};
}

async function main(){
  assert(['main','replay'].includes(stage));
  const base=await permission('collect');
  const source=base.sources.find(s=>s.month===month);
  const {receipt:approval}=await base.approve(source.url);
  const initial=await fingerprints([
    ...['study.mjs','plan.md','capacity.mjs','capacity.test.mjs','replay.ps1'].map(k=>study+'/'+k),
    ...[ledger,latest].flatMap(d=>[d+'/manifest.json',d+'/registration-replay.json']),
    index(month),'research/experiments/E335-peer-confirmation/prior.mjs',
    'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E282-rating-models/compact.mjs',
    'research/experiments/E289-beginner-validation/scores.mjs']);
  await locked(initial,revision);
  const acquisition=await read(index(month));
  assert.deepEqual(approval,acquisition.receipt);
  assert.deepEqual(base.data.receipt,acquisition.data);
  const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
  phase='June baseline';
  const {games,manifest,membership,data}=await panel('train');
  assert.deepEqual({...data.receipt,purpose:'collect'},base.data.receipt);
  const receipts={train:data.receipt,collect:base.data.receipt,source:approval};
  const out='research/runs/E354/'+stage+'-'+start;
  await mkdir(out,{recursive:true});
  const save=(file,raw)=>writeFile(out+'/'+file,raw,{flag:'wx'});
  await save('receipt.json',json(receipts));
  assert.equal(games.length,12762*3);
  const pool=cohort(games);
  assert.equal(pool.size,12762);
  games.length=0;
  phase='exclusions';
  const blocked=await exclusions(base,pool);
  const code={...manifest.code,...blocked.code,...acquisition.code,...initial};
  await locked(code,revision);
  budget();
  phase='June frame scan';
  const reference=manifest.counts[month];
  assert.equal(reference.frames,383);
  const before=Date.now(),pilots=[],seen=new Set();
  const scan={frames:0,complete:0,metadata:0,focalGames:0,invalid:0};
  for await(const {artifact,frame} of frames(base.data,month)){
    for(const {start,end} of recordsIn(frame)){
      scan.complete++;
      const bytes=frame.subarray(start,end);
      let g;
      try{g=metadata(bytes,month)}catch{scan.metadata++;continue}
      if(!g.players.some(p=>pool.has(p.id)))continue;
      scan.focalGames++;
      const {tags}=tagsFor(bytes);
      screen(pool,blocked,seen,g,tags,()=>{
        try{return normalize(bytes,month,{artifact,start,end})}
        catch{scan.invalid++;return null}
      });
    }
    scan.frames++;
    budget();
    if([12,96].includes(scan.frames)){
      const seconds=Math.ceil((before-start+(Date.now()-before)*reference.frames/scan.frames)/1000)+60;
      const pilot={frames:scan.frames,projectedSeconds:seconds,peakKiB:process.resourceUsage().maxRSS};
      console.log(pilot);
      pilots.push(pilot);assert(seconds<3600);
    }
    if(scan.frames%48===0)console.log('Verified frames',scan.frames);
  }
  for(const k of ['frames','complete','metadata'])assert.equal(scan[k],reference[k]);
  phase='allocation';
  const {coverage,thresholds,allocation}=capacity(pool);
  const {fit,cal,fitGeneral}=coverage;
  assert.equal(fit.all.players,10445);assert.equal(cal.all.players,2317);
  assert.equal(fitGeneral.all.players,10000);
  assert.equal(cal.below.players,45);
  assert.equal(fit.all.opportunities.unique+cal.all.opportunities.unique,seen.size);
  assert.equal(fit.all.opportunities.legal+cal.all.opportunities.legal+scan.invalid,seen.size);
  const raw=json({scan,coverage,thresholds,allocation});
  phase='lock verification';
  assert.equal(head(),revision);
  await locked(code,revision);
  const meta={task:'capacity',stage,revision,code,role:'June fit and calibration availability only',
    command:'node --max-old-space-size=6144 '+study+'/study.mjs '+stage,seed:354,engines:[],
    node:process.version,platform:process.platform,cpu:os.cpus()[0].model,receipt:hash(json(receipts)),
    dataset:hash(json(manifest)),membership,June:hash(json(acquisition)),D025:manifest.excluded.sha256,
    D026:blocked.fingerprint,D026Roster:blocked.roster,allocation,result:hash(raw),
    pilots,peakKiB:process.resourceUsage().maxRSS,durationMs:Date.now()-start};
  budget();
  assert(Buffer.byteLength(raw+json(meta)+json(receipts))<4*2**20);
  await save('results.json',raw);
  await save('run.json',json(meta));
  console.log(out,meta.result,meta.durationMs);
}

main().catch(error=>{
  const trace=String(error.stack).split('\n').filter(l=>/^\s+at .*E354-.*mjs:\d+/.test(l)).slice(0,4);
  console.error('E354 stopped',phase,error.code||error.name,trace);
  process.exitCode=1;
});
