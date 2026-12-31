import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {panel,study as prior,ledger,rating,side} from '../E321-sf19-histories/panel.mjs';
import {scan,aggregate} from './metrics.mjs';

const [stage,revision] = process.argv.slice(2), start = Date.now();
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const study = 'research/experiments/E327-brilliant-offers';
const code = await fingerprints([
  ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(name => study + '/' + name),
  ...['manifest.json','registration-replay.json','scores.json'].map(name => ledger + '/' + name),
  ...['panel.mjs','source.mjs','prior.mjs','test.json','test-replay.json','test-results.json'].map(name => prior + '/' + name),
  'data/calibration.json','lib/public-scoring.js','lib/chess.js','lib/game-statistics.js','analysis.js',
  'research/experiments/E323-brilliant-evasions/runtime.mjs','research/experiments/E291-error-direction/base.mjs',
  ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
    'E284-high-ratings/source','E285-engine-performance/performance','E289-beginner-validation/scores',
    'E289-beginner-validation/tactics','E293-strength-performance/performance',
    'E294-decisive-mistakes/legal','E294-decisive-mistakes/audit','E294-decisive-mistakes/blind',
    'E302-zero-opportunity/metrics','E311-sf19-peers/model','E313-narrow-peers/model',
    'E314-fresh-800/sparse','E314-fresh-800/metrics','E315-moves-recognition/metrics']
    .map(name => 'research/experiments/' + name + '.mjs')
]);
await locked(code,revision);
const {data,verifyArtifact,games,manifest,membership} = await panel('test');
const receipt = hash(json(data.receipt));
const out = 'research/runs/E327/' + stage + '-' + start;
await mkdir(out,{recursive:true});
const save = (name, value) => writeFile(out + '/' + name + '.json',json(value),{flag:'wx'});
await save('receipt',data.receipt);

const inventory = await read(ledger + '/scores.json');
await locked(inventory.binding.code,inventory.session.revision);
assert.equal(inventory.stage,'collection');
assert.equal(inventory.id,digest(inventory.binding));
assert.equal(inventory.binding.dataset,hash(json(manifest)));
assert.equal(inventory.binding.receipt,manifest.receipt);
assert.deepEqual(inventory.binding.protocols,await configs());
// The collection inventory includes every role. Bind its test subset to
// the earlier test runs, then verify every ordered game digest independently.
const main = await read(prior + '/test.json'), replay = await read(prior + '/test-replay.json');
assert.equal(main.stage,'main');
assert.equal(replay.stage,'replay');
assert.equal(main.task,'test');
for (const k of ['task','revision','code','dataset','membership','receipt','collection','artifacts','result']) {
  assert.deepEqual(main[k],replay[k],k);
}
await locked(main.code,main.revision);
assert.equal(main.dataset,inventory.binding.dataset);
assert.equal(main.receipt,receipt);
assert.equal(main.result,hash(json(await read(prior + '/test-results.json'))));
assert.equal(main.membership,membership);
assert.equal(main.collection,inventory.id);
const file=ledger+'/test-nodes19.json.gz';
assert.equal(main.artifacts[file],inventory.files[file].sha256);
const entries=JSON.parse(verifyArtifact(await readFile(file),inventory.files[file],file));
assert.equal(games.length,877*3);assert.equal(entries.length,games.length);
const calibration=await read('data/calibration.json');
const cut=calibration.clsWp?.good??2;
assert.equal(cut,2);
const source=(await readFile('analysis.js','utf8')).replaceAll('\r\n','\n');
for(const rule of ['minAfterPawns: -0.5','clearlyWinningPawns: CLEAR_WIN_CP / 100',
  'if (wp >= t.good) r = "good"','return 100 * expectedPoints(score, annotationOutcome(i, state))',
  'if (!decisive) return _sacAt(i, state) && !state._offers[i]?.mateOnly'])
  assert(source.includes(rule));
const band=y=>['below','lower','midLow','midHigh','upper','high'][[800,1000,1400,1800,2000].filter(t=>y>=t).length];
const inspect=scan(cut),cases=[],all=[];
const before=Date.now();
let projected;
for(const [i,g] of games.entries()){
  const [signature,packed]=entries[i];
  assert.equal(signature,digest(g));
  const {n,rows}=inspect(g,packed,i,side(g));
  cases.push(...rows);
  if(i%3===0)all.push({y:rating(g),band:band(rating(g)),weight:g.weight,games:[]});
  all.at(-1).games.push(n);
  if(i%3===2)assert.equal(all.at(-1).games.length,3);
  if(i===11){
    projected=(Date.now()-before)*games.length/12;
    console.log('Projected board scan seconds',Math.round(projected/1000));
    assert(projected<=3600000);
  }
  if(i%300===299)console.log('Scanned',i+1);
}
const results=aggregate(all);
assert.equal(results.general.moves+results.supplement.moves,81465);
assert.equal(results.general.histories,794);assert.equal(results.supplement.histories,83);
const [bytes,proof]=pack(cases);
assert(bytes.length<256*2**20);
await writeFile(out+'/cases.json.gz',bytes,{flag:'wx'});
await save('results',results);
await locked(code,revision);
const record={stage,revision,code,command:'node '+study+'/study.mjs '+stage+' '+revision,
  role:'exposed test board screen',receipt,dataset:main.dataset,collection:inventory.id,
  membership,scores:inventory.files[file].sha256,proof,result:hash(json(results)),seed:null,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,projected,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await save('run',record);
console.log(out,record.result,record.durationMs);
