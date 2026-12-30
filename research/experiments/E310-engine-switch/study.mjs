import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {begin} from '../E282-rating-models/sample.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pair,line,summary,display} from './metrics.mjs';

const stage=process.argv[2], study='research/experiments/E310-engine-switch';
assert(['train','replay'].includes(stage));
const source='research/experiments/E282-rating-models/display.json';
const run=await begin('train');
const {meta,calibration}=run;
const code={...meta.code,...await fingerprints([source,study+'/study.mjs',study+'/plan.md',study+'/metrics.mjs',
  study+'/metrics.test.mjs',study+'/replay.ps1','analysis.js','tools/calibration/engine.mjs','tools/calibration/io.mjs'])};
committed(code,meta.revision);
const ui=await readFile('analysis.js','utf8');
assert(ui.includes('const round50 = (v) => Math.round(v / 50) * 50;'));
assert(ui.includes('round50(Math.max(0, Math.min(5000, value)))'));
const parent=await read(source);
for(const k of ['receipt','observations','dataset'])assert.equal(parent[k],meta[k]);
const fixed=[],depth=[];
for(const role of ['train','validation']){
  const a=await run.sample('sf18',role), b=await run.sample('sf19',role);
  assert.equal(a.moves.length,b.moves.length);
  assert.equal(b.moves.length,b.context.length);
  fixed.push(...pair(a.moves,b.moves).map(p=>line(p)));
  depth.push(...pair(a.context,b.context).map(p=>line(p,calibration)));
  console.log('Verified',role,depth.length,fixed.length);
}
assert.deepEqual(meta.inputs,parent.inputs);
assert.equal(depth.length,2552);
assert.equal(fixed.length,7500);
const validation=depth.filter(r=>r.role==='validation');
const anchor=parent.results.sf18.all.current;
assert.equal(validation.length,676);
assert.equal(anchor.sameBand,38);
assert.deepEqual({sides:validation.length,sameBand:validation.filter(r=>r.c18===display(r.rating)).length,
  exactHeader:validation.filter(r=>r.c18===r.rating).length,below:validation.filter(r=>r.c18<display(r.rating)).length,
  above:validation.filter(r=>r.c18>display(r.rating)).length},anchor);
const bands={all:[0,Infinity],under2500:[0,2500],under800:[0,800],from800:[800,1000],
  from1000:[1000,1400],from1400:[1400,1800],from1800:[1800,2500],from2500:[2500,Infinity]};
const results={anchor};
for(const role of ['pooled','train','validation']){
  const group=results[role]={};
  for(const [key,[low,high]] of Object.entries(bands)){
    const eligible=r=>(role==='pooled'||r.role===role)&&r.rating>=low&&r.rating<high;
    group[key]=summary(depth.filter(eligible),fixed.filter(eligible));
  }
}
assert.equal(head(),meta.revision);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const report={...meta,stage,seed:null,command:'node '+study+'/study.mjs '+stage,role:'development migration audit',
  code,durationMs:Date.now()-meta.start,result:hash(json(results))};
const out='research/runs/E310/'+stage+'-'+meta.start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:report,results,receipt:run.base.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,report.result,report.durationMs);
