import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {head} from '../E281-paired-accuracy/panel.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {rating,side} from '../E325-population-histories/panel.mjs';
import {scan,aggregate} from '../E327-brilliant-offers/metrics.mjs';
import {screen as study,source as admitted} from './admission.mjs';

const stage=process.argv[2],revision=head(),start=Date.now();
assert(['main','replay'].includes(stage));
const code=await fingerprints([
  ...['plan.md','study.mjs','admission.mjs','replay.ps1'].map(name=>study+'/'+name),
  ...['E327-brilliant-offers/metrics','E327-brilliant-offers/metrics.test',
    'E325-population-histories/panel','E325-population-histories/source','E325-population-histories/prior',
    'E322-weighted-histories/inputs','E323-brilliant-evasions/runtime','E314-fresh-800/sparse',
    'E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
    'E289-beginner-validation/scores','E291-error-direction/base'].map(k=>'research/experiments/'+k+'.mjs'),
  'data/calibration.json','lib/chess.js','lib/public-scoring.js','lib/game-statistics.js','lib/variant.js','analysis.js',
  ...['E325-population-histories/holdout','E325-population-histories/train',
    'E330-peer-quality/train'].flatMap(k=>['','-replay','-results'].map(s=>'research/experiments/'+k+s+'.json'))
]);
await locked(code,revision);
const {games,entries,receipt,provenance}=await admitted();
const out='research/runs/E332/'+stage+'-'+start;
await mkdir(out,{recursive:true});
const save=(name,value)=>writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
await save('receipt',receipt);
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
  const packed=entries[i][1];
  const {n,rows}=inspect(g,packed,i,side(g));
  cases.push(...rows);
  if(i%3===0)all.push({y:rating(g),band:band(rating(g)),weight:g.weight,games:[]});
  all.at(-1).games.push(n);
  if(i%3===2)assert.equal(all.at(-1).games.length,3);
  if(i===35){
    projected=(Date.now()-before)*games.length/36;
    console.log('Projected board scan seconds',Math.round(projected/1000));
    assert(projected<=5400000);
  }
  if(i%300===299)console.log('Scanned',i+1);
}
const results=aggregate(all);
assert.equal(results.general.moves+results.supplement.moves,games.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
assert.equal(results.general.histories,4056);assert.equal(results.supplement.histories,34);
const [bytes,proof]=pack(cases);
assert(bytes.length<32*2**20);
await writeFile(out+'/cases.json.gz',bytes,{flag:'wx'});
await save('results',results);
await locked(code,revision);
const record={stage,revision,code,command:'node '+study+'/study.mjs '+stage,
  role:'independent August board screen',receipt:provenance.receipt,provenance,
  proof,result:hash(json(results)),seed:null,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,projected,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
assert.equal(head(),revision);
await save('run',record);
console.log(out,record.result,record.durationMs);
