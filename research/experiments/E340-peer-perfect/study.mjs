import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {encode,decode} from '../E282-rating-models/compact.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {display,route} from '../E285-engine-performance/performance.mjs';
import {study as prior,names,cases,verifyLine} from '../E285-engine-performance/lines.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {game,forecast} from '../E315-moves-recognition/model.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {score,qualities} from '../E330-peer-quality/quality.mjs';
import {contextPeers} from '../../../lib/public-scoring.js';
import {headers,aggregate} from './metrics.mjs';

const [stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert(['main','replay'].includes(stage));
const study='research/experiments/E340-peer-perfect';
const dir=k=>'research/experiments/'+k;
const old=dir('E313-narrow-peers'),single=dir('E315-moves-recognition'),june=dir('E330-peer-quality');
const e3=dir('E283-performance-review'),e4=dir('E284-high-ratings'),six='research/datasets/D006-high-ratings';
const code=await fingerprints([
  ...['plan.md','metrics.mjs','metrics.test.mjs','study.mjs','replay.ps1'].map(k=>study+'/'+k),
  'lib/public-scoring.js','lib/chess.js','data/calibration.json',prior+'/observations.json',
  prior+'/lines.mjs',prior+'/performance.mjs',six+'/scores.json',six+'/manifest.json',
  old+'/model.mjs',old+'/replay.json',single+'/model.mjs',june+'/quality.mjs',
  ...[old,single,june,e3,e4].map(f=>f+'/train.json'),
  ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
    'E284-high-ratings/source','E289-beginner-validation/scores','E322-weighted-histories/inputs',
    'E311-sf19-peers/model','E008-human-quality-curves/code/queries','E302-zero-opportunity/metrics',
    'E294-decisive-mistakes/legal','E290-beginner-peers/board'].map(k=>dir(k+'.mjs'))]);
await locked(code,revision);
const {data,verifyArtifact}=await permission('train');
const receipt=hash(json(data.receipt)),artifacts={};
const {Chess}=await import(pinned('lib/chess.js'));
async function artifact(file,entry){
  artifacts[file]=entry.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),entry,file));
}
async function tree(folder){
  const inv=[single,june].includes(folder)?
    await matched(folder,'train','train',data.receipt):await read(folder+'/train.json');
  await locked(inv.code,inv.revision);assert.equal(inv.receipt,receipt);
  if(folder===old){
    const repeat=await read(folder+'/replay.json');
    for(const k of ['code','inputs','model','receipt','result'])assert.deepEqual(inv[k],repeat[k]);
  }
  return artifact(folder+'/models.json.gz',inv.model);
}

const synthetic=await read(prior+'/observations.json'),protocols=await configs();
const parent=await read(six+'/scores.json'),manifest=await read(six+'/manifest.json');
for(const rec of [synthetic,parent]){
  await locked(rec.binding.code,rec.session.revision);
  assert.equal(rec.id,digest(rec.binding));assert.deepEqual(rec.binding.protocols,protocols);
}
assert.equal(synthetic.binding.parents.at(-1),hash(json(parent)));
assert.equal(parent.binding.dataset,hash(json(manifest)));
assert.equal(synthetic.binding.receipt,manifest.admission);
const lines=await artifact(prior+'/lines.json.gz',synthetic.artifact);
const cal=await read('data/calibration.json'),models={cal,e3:await tree(e3),e4:await tree(e4)};
const e315=await tree(single),e313=await tree(old),reference=await tree(june);
assert.equal(reference.length,30000);
const groups=new Map();
for(const line of lines){
  const {id,n,source,i}=line.signature;
  assert.equal(id,synthetic.id);
  assert(names.includes(n)&&names.includes(source)&&cases[i]);
  verifyLine(Chess,line,i,n===source);
  const k=[n,source,i].join('/');
  assert(!groups.has(k));groups.set(k,line);
  for(const row of line.rows.flat())if(row.rawInfo)validateSearch(row);
}
assert.equal(groups.size,96);
const pools={shipped:cal.context.sf19.model,fiveSoft:e313.five,
  june:{bandwidth:200,peers:reference.map(r=>({rating:r.rating,weight:1}))}};
const support=Object.fromEntries(headers.map(h=>[h,Object.fromEntries(Object.entries(pools).map(([k,p])=>{
  const {effectiveSides,supported}=contextPeers(h,p);
  return [k,{effectiveSides,supported}];
}))]));
const results={support},before=Date.now();
for(const source of names){
  const rows=cases.map(({color},i)=>{
    const line=groups.get(['nodes19',source,i].join('/'));
    assert.deepEqual(line.moves,groups.get([source,source,i].join('/')).moves);
    const packed=line.rows.map(row=>row.map(r=>{
      const {cp,mate,wdl}=r.score;
      // E285 contains both validated UCI returns and earlier compact cache hits.
      const compact=r.rawInfo?encode(r):[r.bestmove,cp??null,mate??null,...(wdl??[])];
      const check=decode(compact);
      assert.equal(check.bestmove,r.bestmove);
      assert.equal(check.score.cp??null,cp??null);
      assert.equal(check.score.mate??null,mate??null);
      assert.deepEqual(check.score.wdl??[],wdl??[]);
      return compact;
    }));
    const [{moves,rich}]=game(Chess,line.moves,'180+0',packed,models,[color]);
    const quality=qualities(moves);
    assert(quality);
    const strength=forecast(e315,rich);
    const values={};
    for(const h of headers){
      const out=score(moves,h,e313,cal,reference,true);
      const current=route(moves,'sf19',h,cal);
      assert.equal(current.moves,strength.shipped);
      assert.equal(current.method==='context',support[h].shipped.supported);
      const shipped=current.method==='context'?display(current.value):null;
      assert.equal(!!out,Object.values(support[h]).every(x=>x.supported));
      if(out)assert.equal(out.shipped,shipped);
      values[h]={shipped,fiveSoft:out?.fiveSoft??null,fresh:out?.fresh??null,rms:out?.rms??null};
    }
    if(i===0&&source==='nodes19')assert((Date.now()-before)*48<1800000);
    return {key:digest(line.moves),n:moves.length,top:moves.filter(m=>m.top).length,
      quality:quality.rms,strength,headers:values};
  });
  const a=results[source]=aggregate(rows);
  assert.equal(a.moves.shipped.median,source==='nodes19'?3100:2550);
  assert.equal(a.first,source==='nodes19'?719:478);
  assert.equal(a.decisions,source==='nodes19'?719:706);
}
const self=results.nodes19;
results.checks={perfect:self.perfect===24&&self.first===self.decisions,
  supported:headers.filter(h=>h<2000).every(h=>self.peers[h].scores.rms.n===24),
  positive:headers.filter(h=>h<2000).every(h=>self.peers[h].scores.rms.above===24)};
results.pass=Object.values(results.checks).every(Boolean);
const out='research/runs/E340/'+stage+'-'+start;
assert.equal(head(),revision);
await locked(code,revision);
assert(Buffer.byteLength(json(results))<4*2**20);
const record={stage,revision,code,command:'node '+study+'/study.mjs '+stage,
  role:'synthetic lines and frozen models',receipt,collection:synthetic.id,artifacts,
  result:hash(json(results)),seed:null,workers:1,protocols,
  node:process.version,platform:process.platform,cpu:os.cpus()[0].model,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
await mkdir(out,{recursive:true});
for(const [k,v] of Object.entries({run:record,results,receipt:data.receipt})){
  await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
}
console.log(out,record.result,record.durationMs);
