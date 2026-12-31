import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {measure} from '../E313-narrow-peers/model.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {panel,study as prior,ledger,rating,side} from '../E321-sf19-histories/panel.mjs';
import {report,score} from './metrics.mjs';

const [stage,revision] = process.argv.slice(2), start = Date.now();
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const study = 'research/experiments/E324-peer-visibility';
const peers = 'research/experiments/E313-narrow-peers';
const code = await fingerprints([
  ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(name => study + '/' + name),
  ...['manifest.json','registration-replay.json','scores.json'].map(name => ledger + '/' + name),
  ...['panel.mjs','source.mjs','prior.mjs','test.json','test-replay.json','test-results.json'].map(name => prior + '/' + name),
  peers + '/train.json',peers + '/replay.json','data/calibration.json','lib/public-scoring.js',
  ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
    'E284-high-ratings/source','E285-engine-performance/performance','E289-beginner-validation/scores',
    'E289-beginner-validation/tactics','E293-strength-performance/performance',
    'E294-decisive-mistakes/legal','E294-decisive-mistakes/audit','E294-decisive-mistakes/blind',
    'E302-zero-opportunity/metrics','E311-sf19-peers/model','E313-narrow-peers/model',
    'E314-fresh-800/sparse','E314-fresh-800/metrics','E315-moves-recognition/metrics']
    .map(name => 'research/experiments/' + name + '.mjs')
]);
await locked(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership} = await panel('test');
const receipt = hash(json(data.receipt));
const out = 'research/runs/E324/' + stage + '-' + start;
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
const file = ledger + '/test-nodes19.json.gz', modelPath = peers + '/models.json.gz';
assert.equal(main.artifacts[file],inventory.files[file].sha256);
const fit = await read(peers + '/train.json'), check = await read(peers + '/replay.json');
await locked(fit.code,fit.revision);
for (const k of ['code','inputs','model','receipt','result']) assert.deepEqual(fit[k],check[k],k);
assert.equal(fit.receipt,hash(json({...data.receipt,purpose:'train'})));
const artifact = async (path, entry) => JSON.parse(verifyArtifact(await readFile(path),entry,path));
const models = await artifact(modelPath,fit.model), entries = await artifact(file,inventory.files[file]);
const calibration = await read('data/calibration.json');
assert.equal(games.length,877 * 3);
assert.equal(entries.length,games.length);
const seen = new Map(), coverage = {decisions:0,skipped:0,queries:0,repeated:0,parity:0};
function checkedMoves(g, i) {
  const [signature,packed] = entries[i];
  assert.equal(signature,digest(g));
  assert.equal(packed.length,g.moves.length);
  const roots = indices(Chess,g)[side(g)], selected = new Set(roots.map(r => r.ply));
  const b = new Chess(), history = [];
  for (const [j,pair] of packed.entries()) {
    const played = g.moves[j];
    if (selected.has(j)) {
      const decoded = pair.map(decode);
      verifyLegal(b,decoded,played);
      coverage.decisions++;
      for (const [k,r] of decoded.entries()) {
        const token = key(history,k ? played : null);
        coverage.queries++;
        if (seen.has(token)) {
          assert.deepEqual(seen.get(token),r);
          coverage.repeated++;
        } else seen.set(token,r);
      }
    } else {
      skip(b,pair,played);
      coverage.skipped++;
    }
    history.push(played);
  }
  return decisions(packed,roots,g.moves,calibration.quality);
}

const histories = [];
for (let offset = 0; offset < games.length; offset += 3) {
  const first = games[offset], y = rating(first), weight = first.weight;
  const triple = [];
  for (let i = offset; i < offset + 3; i++) {
    const g = games[i];
    assert.equal(g.role,'test');
    assert.equal(g.focal,first.focal);
    assert.equal(g.weight,weight);
    const {events,...tactics} = audit(Chess,g.moves,side(g));
    const moves = checkedMoves(g,i);
    assert.equal(events.length,moves.length);
    assert.equal(tactics.n,moves.length);
    const actual = score(moves,rating(g),models,calibration);
    const fixed = rating(g) === y ? actual : score(moves,y,models,calibration);
    // Compare the support-aware path with E313's original scorer on a
    // fixed sample. Unsupported estimates can never enter pair ranking.
    if (actual && (i < 12 || i % 100 === 0)) {
      const old = measure(moves,rating(g),models,calibration);
      assert.equal(actual.account,display(rating(g)));
      for (const k of ['shipped','ending','five','fiveSoft']) assert.equal(actual[k],old[k].shown);
      coverage.parity++;
    }
    triple.push({actual,fixed,tactics,result:result(g)});
  }
  histories.push({y,weight,games:triple});
  if (histories.length === 4 || histories.length % 200 === 0) console.log('Verified histories',histories.length);
}
seen.clear();
assert.equal(coverage.decisions + coverage.skipped,games.reduce((s,g) => s + g.moves.length,0));
assert.equal(coverage.decisions,games.reduce((s,g) => s + g.decisionCounts[side(g)],0));
const results = {coverage,...report(histories)};
assert(Math.abs(results.groups.general.players.weighted - 8000) < 1e-6);
assert.equal(histories.length - results.groups.general.players.n,manifest.quotas.below);
await locked(code,revision);
const meta = {stage,revision,command:'node ' + study + '/study.mjs ' + stage + ' ' + revision,
  role:'exposed D024 test diagnostic',seed:324,bootstrap:5000,workers:1,code,
  engine:'frozen nodes19, no new searches',protocols:hash(json(inventory.binding.protocols)),
  receipt,dataset:main.dataset,collection:inventory.id,membership,
  artifacts:{[modelPath]:fit.model.sha256,[file]:inventory.files[file].sha256},
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,result:hash(json(results))};
await save('results',results);
await save('run',meta);
console.log(out,meta.result,meta.durationMs);
