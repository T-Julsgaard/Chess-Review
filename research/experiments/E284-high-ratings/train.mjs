import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {hash,json,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {study,ledger,pinned} from './source.mjs';
import {openPanel} from './panel.mjs';
import {position} from './style.mjs';
import {fit} from './candidate.mjs';

export const dependencies=['plan.md','supplement.md','source.mjs','panel.mjs','style.mjs','candidate.mjs','train.mjs']
  .map(f=>study+'/'+f).concat(['moves','metrics','panel','compact'].map(n=>'research/experiments/E282-rating-models/'+n+'.mjs'),
    ['research/experiments/E281-paired-accuracy/panel.mjs',ledger+'/manifest.json',
      'tools/calibration/fit-rating.mjs','tools/calibration/fit-huber.mjs']);
export function prepare(Chess,g){
  const pair=position(Chess,g.moves,g.timeControl,g.clock);
  return g.players.map(({color,rating})=>({...pair[color],rating,ratingTarget:rating,split:g.split,stratum:g.stratum}));
}
export function runFit(Chess,roster){
  function rows(split){
    const games=roster[split];
    assert(games.every(g=>g.split===split));
    const a=games.flatMap(g=>prepare(Chess,g));
    console.log(split,games.length,'games prepared');
    return a;
  }
  return fit(rows('train'),rows('validation'));
}
export async function lockedCode(revision){
  const code=await fingerprints(dependencies);
  committed(code,revision);
  return code;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const start=Date.now(),revision=head(),code=await lockedCode(revision);
  const out='research/runs/E284/train-'+start;
  await mkdir(out,{recursive:true});
  const {manifest,roster,data}=await openPanel('train',['train','validation']);
  const {Chess}=await import(pinned('lib/chess.js'));
  await writeFile(out+'/receipt.json',json(data.receipt),{flag:'wx'});
  const {model,development}=runFit(Chess,roster);
  const raw=Buffer.from(JSON.stringify(model)),gz=gzipSync(raw);
  assert.deepEqual(code,await fingerprints(dependencies));
  const run={revision,code,stage:'train',command:'node '+study+'/train.mjs',node:process.version,
    cpu:os.cpus()[0].model,platform:process.platform,seed:284,dataset:hash(json(manifest)),
    receipt:hash(json(data.receipt)),durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    result:hash(json(development)),model:{bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)}};
  for(const [name,x] of Object.entries({'train.json':json(run),'development.json':json(development),'models.json.gz':gz}))
    await writeFile(out+'/'+name,x,{flag:'wx'});
  console.log(out,run.result,run.durationMs);
}
