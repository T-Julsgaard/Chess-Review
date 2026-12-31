import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {permission} from '../E284-high-ratings/source.mjs';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {summarize} from './model.mjs';

const study='research/experiments/E320-terminal-draw';
const source='research/datasets/D018-independent-ranks';
const [stage,revision]=process.argv.slice(2);
const start=Date.now();
let phase='initialization';

async function locked(meta,ref) {
  assert.match(ref,/^[0-9a-f]{40}$/);
  committed(meta,ref);
  assert.deepEqual(await fingerprints(Object.keys(meta)),meta);
}

async function main() {
  assert(['main','replay'].includes(stage));
  assert.match(revision,/^[0-9a-f]{40}$/);
  phase='admission';
  const {data,verifyArtifact}=await permission('test');
  const files=[
    ...['plan.md','study.mjs','run.ps1','model.mjs','model.test.mjs'].map(k=>study+'/'+k),
    ...['manifest.json','registration-replay.json','test-scores.json'].map(k=>source+'/'+k),
    ...['E281-paired-accuracy/panel.mjs','E282-rating-models/compact.mjs','E282-rating-models/evidence.mjs',
      'E282-rating-models/panel.mjs','E284-high-ratings/source.mjs','E008-human-quality-curves/code/queries.mjs']
      .map(x=>'research/experiments/'+x),
    'lib/chess.js','lib/public-scoring.js','data/calibration.json','research/data-policy.mjs',
    'research/d001-format.mjs','research/fresh-format.mjs','tools/calibration/core.mjs',
    'tools/calibration/io.mjs','tools/calibration/engine.mjs','package.json'
  ];
  const code=await fingerprints(files);
  await locked(code,revision);
  // Same public coefficients and math as E316. No new fitted inputs.
  assert.equal(code['data/calibration.json'],'22366593977f4f910c060050ec2c6757b74c002924f8bc33cb8ee78792b55781');
  assert.equal(code['lib/public-scoring.js'],'36268fb6dce224d4f55cd9a2f3f3b8df195f6f5821c2ae7314d502b5ef28c705');
  const calibration=await read('data/calibration.json');

  phase='registered derivative verification';
  const manifest=await read(source+'/manifest.json');
  const registration=await read(source+'/registration-replay.json');
  assert.equal(manifest.id,'D018');
  assert.equal(manifest.role,'independent test');
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  for(const name of ['code','receipt','counts','quotas','accounts','games','file'])
    assert.deepEqual(manifest[name],registration[name]);
  await locked(manifest.code,manifest.revision);
  const inv=await read(source+'/test-scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.stage,'test');
  assert.equal(inv.binding.role,'independent test collection');
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,await configs());

  async function artifact(file,meta) {
    return JSON.parse(verifyArtifact(await readFile(file),meta,file));
  }
  const scores=source+'/test-nodes19.json.gz';
  const games=await artifact(source+'/test.json.gz',manifest.file);
  const entries=await artifact(scores,inv.files[scores]);
  const membership=hash(json(games.map(g=>hash(json(g)))));
  assert.equal(membership,inv.binding.membership);
  assert.equal(games.length,5160);
  assert.equal(games.length,manifest.games);
  assert.equal(entries.length,games.length);
  const ids=new Set(),people=new Set();
  for(let i=0;i<games.length;i+=3) {
    const group=games.slice(i,i+3),accounts=new Set();
    for(const [j,g] of group.entries()) {
      assert(g.focal===group[0].focal && (!j || g.at>group[j-1].at));
      assert(g.players.length===2 && g.players.some(p=>p.id===g.focal));
      assert(g.players.every(p=>p.rating>0 && p.rating<2500));
      for(const player of g.players) accounts.add(player.id);
      ids.add(g.id);
      assert(entries[i+j][0]===digest(g) && entries[i+j][1].length===g.moves.length);
    }
    assert.equal(accounts.size,4);
    for(const id of accounts) people.add(id);
  }
  assert.equal(ids.size,games.length);
  assert.equal(people.size,6880);
  assert.equal(people.size,manifest.accounts);
  phase='paired calculation';
  const results=summarize(games,entries,calibration);
  assert.equal(results.all.plies,335164);
  assert.equal(results.focal.sides,5160);
  assert.equal(results.all.sides,10320);
  assert.equal(results.focal.baselineMatchesRecorded,388);
  phase='final integrity';
  await locked(code,revision);
  const record={stage,revision,command:'node '+study+'/study.mjs '+stage+' '+revision,
    role:'D018 exposed test diagnostic only',seed:null,workers:1,code,
    source:'E299 frozen registration and verified SF19 observations',games:games.length,people:people.size,
    collection:inv.id,collectionRevision:inv.session.revision,registrationRevision:manifest.revision,
    registration:hash(json(manifest)),membership,gameFile:manifest.file,scoreFile:inv.files[scores],
    engine:inv.binding.protocols.nodes19,receipt:hash(json(data.receipt)),result:hash(json(results)),
    node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0].model,
    durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  const out='research/runs/E320/'+stage+'-'+start;
  await mkdir(out,{recursive:true});
  for(const [name,value] of Object.entries({run:record,results,receipt:data.receipt}))
    await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
  console.log(out,record.result,record.durationMs);
}

try {await main();}
catch (error) {
  // Do not leak data rows through failed assertions or parser errors.
  const where=String(error.stack).split('\n').filter(l=>/E320-terminal-draw\/.*mjs:\d+/.test(l)).slice(0,3);
  console.error('E320 aborted',phase,error.code||error.name,where);
  process.exitCode=1;
}
