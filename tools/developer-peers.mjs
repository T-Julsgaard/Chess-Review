// From the repository root with the E281_SOURCE verification checkout:
// npm --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose train
// node tools/developer-peers.mjs [--check]
// Only the frozen June fit reference is needed. No games or search jobs.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {contextualRating} from '../lib/public-scoring.js';
import {hash, read} from '../research/experiments/E281-paired-accuracy/panel.mjs';
import {permission} from '../research/experiments/E284-high-ratings/source.mjs';
import {display} from '../research/experiments/E285-engine-performance/performance.mjs';
import {soften} from '../research/experiments/E313-narrow-peers/model.mjs';
import {matched} from '../research/experiments/E322-weighted-histories/inputs.mjs';

const source = 'research/experiments/E330-peer-quality';
const destination = 'data/developer/e335.json.gz';
const [mode, ...rest] = process.argv.slice(2);
assert((mode === undefined || mode === '--check') && !rest.length);
const {data, verifyArtifact} = await permission('train');
const proof = await matched(source, 'train', 'train', data.receipt);
assert.equal(proof.role, 'June general fit');
assert.equal(proof.model.sha256, '9a8efc76b9e9c02fcaf44fae16887541eac58dcf502ac28d55d159b7f45277f5');
const path = source + '/models.json.gz';
const reference = JSON.parse(verifyArtifact(await readFile(path), proof.model, path));
assert.equal(reference.length, 30000);
const calibration = await read('data/calibration.json');
const groups = new Map();
for (const {rating, rms} of reference) {
  assert(Number.isInteger(rating) && rating > 0 && rating < 2500);
  assert(Number.isFinite(rms) && rms >= 0 && rms <= 100);
  if (!groups.has(rating)) groups.set(rating, []);
  groups.get(rating).push(rms);
}
// Preserve the full empirical distribution, including exact ties. Sorting
// independently within rating bins removes all order and history linkage.
const bins = [...groups].sort(([a], [b]) => a - b);
for (const [, values] of bins) values.sort((a, b) => a - b);
const bundle = {
  schema: 'e335-sf19lite-rms-v1',
  source: proof.model.sha256,
  version: calibration.version,
  contextVersion: calibration.context.sf19.candidateVersion,
  ratingVersion: calibration.movesOnly.sf19.candidateVersion,
  slopePerPawn: calibration.quality.outcome.slopePerPawn,
  temperature: calibration.quality.choice.temperature,
  bins,
};

// Reordering changes floating-point summation at the last few bits.
// Check the original and bundled references, including ties and extremes.
const original = {bandwidth: 200, peers: reference.map(({rating, rms}) => ({rating, quality: rms, weight: 1}))};
const packed = {bandwidth: 200, peers: bins.flatMap(([rating, values]) =>
  values.map(quality => ({rating, quality, weight: 1})))};
assert.equal(packed.peers.length, reference.length);
for (const rating of [400, 800, 1200, 1802, 2200, 2500, 3200, 5000]) {
  for (const q of [0, 50, 80, 95, 100, reference[0].rms, reference.at(-1).rms]) {
    const a = contextualRating(rating, q, 10, original);
    const b = contextualRating(rating, q, 10, packed);
    assert.equal(a.adjusted, b.adjusted);
    if (!a.adjusted) continue;
    assert(Math.abs(a.percentile - b.percentile) < 1e-11);
    assert.equal(display(soften(rating, a.rating)), display(soften(rating, b.rating)));
  }
}
const bytes = gzipSync(JSON.stringify(bundle), {level: 9});
if (mode === '--check') assert(bytes.equals(await readFile(destination)), 'Developer Peers model differs');
else await writeFile(destination, bytes);
console.log({source: bundle.source, sha256: hash(bytes), bytes: bytes.length, min: bins[0][0],
  max: bins.at(-1)[0], effectiveAt3200: contextualRating(3200, 100, 10, packed).effectiveSides});
