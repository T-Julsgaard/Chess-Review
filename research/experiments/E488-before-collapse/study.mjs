import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {report as mates} from '../E474-alternative-mates/analysis.mjs';
import {evaluate as replay} from '../E480-search-warnings/warnings.mjs';
import {evaluate} from '../E481-cost-of-material/material.mjs';
import {reconstruct} from '../E482-longer-mates/jobs.mjs';
import {resolve,basename} from 'node:path';
import {gzipSync} from 'node:zlib';
import {digest} from '../E282-rating-models/evidence.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {collectCases} from './panel.mjs';
import {workers,collect} from '../E483-deeper-material/deeper.mjs';
import {report as earlierReport} from '../E483-deeper-material/measure.mjs';
import {collectCases as earlierCases} from '../E483-deeper-material/panel.mjs';
import {validateProofs} from '../E484-material-warning/exposure.mjs';
import {measure} from '../E484-material-warning/cost.mjs';
import {compare} from '../E485-exposure-audit/combined.mjs';
import {report as exposureReport} from '../E485-exposure-audit/measure.mjs';
import {collectCases as exposureCases} from '../E485-exposure-audit/panel.mjs';
import {seedExact} from '../E485-exposure-audit/cache.mjs';
import {collectCases as wholeCases} from '../E486-whole-pair-audit/panel.mjs';
import {report as wholeReport} from '../E486-whole-pair-audit/measure.mjs';
import {collectCases as offerCases} from '../E487-before-mate/panel.mjs';
import {report as offerReport} from '../E487-before-mate/measure.mjs';
import {replay as replayLegal} from '../E487-before-mate/legal.mjs';
import {report} from './measure.mjs';

const self='research/experiments/E488-before-collapse',root='research/runs/E488';
const paths=["research/experiments/E473-mate-consequences","research/experiments/E474-alternative-mates","research/experiments/E479-supported-switch","research/experiments/E480-search-warnings","research/experiments/E481-cost-of-material","research/experiments/E483-deeper-material","research/experiments/E484-material-warning","research/experiments/E485-exposure-audit","research/experiments/E486-whole-pair-audit","research/experiments/E487-before-mate"];
let phase='verification';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),workers);
  const external=resolve(process.env.E488_RUN);
  assert.match(basename(external),/^[0-9a-f]{32}$/);
  assert.equal(resolve('../..'),external);
  const {data,verifyArtifact}=await permission('train');
  const sources=[];
  for(const d of paths)sources.push(await matched(d,'train','train',data.receipt));
  const [legal,proof,switches,parent,material,deep,prior,exposure,whole,last]=sources;
  assert.equal(last.original,whole.result);
  assert.deepEqual(last.whole,whole.proof);
  assert.equal(whole.original,exposure.result);
  assert.deepEqual(whole.paired,exposure.proof);
  assert.equal(exposure.original,prior.result);
  assert.deepEqual(exposure.deep,deep.proof);
  assert.deepEqual(exposure.exposures,prior.evidence);
  assert.equal(prior.original,deep.result);
  assert.deepEqual(prior.deep,deep.proof);
  assert.equal(deep.original,material.result);
  assert.deepEqual(deep.masks,material.evidence);
  assert.equal(material.original,parent.result);
  assert.deepEqual(material.warnings,parent.evidence);
  assert.equal(parent.original,switches.result);
  assert.deepEqual(parent.games,legal.evidence);
  assert.deepEqual(parent.proofs,proof.evidence);
  assert.equal(proof.original,legal.result);
  for(const src of sources)for(const k of ['dataset','membership','collection','protocols'])assert.equal(src[k],parent[k]);
  const records=await fingerprints(paths.flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...last.code,...await fingerprints(
    ['study.mjs','plan.md','replay.ps1','panel.mjs','measure.mjs','study.test.mjs'].map(k=>self+'/'+k))};
  await locked(records,revision);await locked(code,revision);
  async function get(name,entry){
    const base=root+'/held/'+name+'-';
    const a=await readFile(base+'main.json.gz'),b=await readFile(base+'replay.json.gz');
    assert(a.equals(b)&&a.length===entry.bytes);
    return JSON.parse(verifyArtifact(a,entry,name+'.json.gz'));
  }
  phase='verify paired inputs';
  const games=await get('games',legal.evidence),proofs=await get('proofs',proof.evidence);
  const rows=await get('warnings',parent.evidence);
  assert.equal(rows.length,9795);
  assert.equal(hash(json(mates(games,proofs))),proof.result);
  const original=replay(rows,await read(paths[2]+'/train-results.json'));
  assert.equal(hash(json(original)),parent.result);
  phase='material evidence';
  const masks=await get('masks',material.evidence);
  reconstruct(rows,games,proofs,masks);
  const baseline=evaluate(rows,original);
  assert.equal(hash(json(baseline)),material.result);
  phase='verify material positions';
  const {Chess}=await import(pinned('lib/chess.js'));
  const before=await earlierCases(Chess,rows,baseline,parent,data,verifyArtifact);
  assert.equal(digest([before.cases,before.queries]),deep.selection);
  const old=await get('deep',deep.proof);
  await validateProofs(before.queries,old,deep.configs,Chess);
  const previous=earlierReport(before.cases,old);
  assert.equal(hash(json(previous)),deep.result);
  phase='verify exposures';
  const exposures=await get('exposures',prior.evidence);
  const initial=await exposureCases(Chess,rows,exposures,parent,data,verifyArtifact);
  const after=measure(rows,original,before.cases,before.queries,old,previous);
  assert.equal(hash(json(after)),prior.result);
  phase='combined policies';
  const policies=compare(rows,original,after);
  assert.equal(digest([initial.cases,initial.queries]),exposure.selection);
  const recent=await get('paired',exposure.proof);
  await validateProofs(initial.queries,recent,exposure.configs,Chess);
  assert.deepEqual(exposure.configs,deep.configs);
  assert.equal(hash(json({policies,...exposureReport(initial.cases,recent,previous)})),exposure.result);
  phase='whole comparisons';
  const full=await wholeCases(Chess,rows,parent,data,verifyArtifact);
  assert.equal(digest(full),whole.selection);
  const gamesProof=await get('whole',whole.proof);
  assert.deepEqual(whole.configs,deep.configs);
  await validateProofs(full.queries,gamesProof,whole.configs,Chess);
  assert.equal(hash(json(wholeReport(full,gamesProof,policies))),whole.result);
  phase='offer selection';
  const offers=await offerCases(Chess,rows,parent,data,verifyArtifact);
  assert.equal(digest(offers),last.selection);
  const saved=await get('offers',last.proof);
  assert.deepEqual(last.configs,deep.configs);
  await validateProofs(offers.queries,saved.results,last.configs,Chess);
  const stats=replayLegal(Chess,offers.cases,offers.queries,saved.proofsBefore);
  const qualification=offerReport(rows,policies,offers.cases,saved.results,stats);
  assert.equal(hash(json(qualification)),last.result);
  phase='prior decisions';
  const selectionPanel=await collectCases(Chess,rows,parent,data,verifyArtifact);
  const {cases,queries}=selectionPanel;
  const receipt=hash(json(data.receipt)),selection=digest(selectionPanel);
  const binding=digest({revision,selection,receipt,code,records,workers});
  console.log('games and requests',cases.length,queries.length);
  phase='deep comparison';
  const reused=await seedExact(queries,old.concat(recent,gamesProof,saved.results),deep.configs,binding,external,stage);
  const searches=await collect(queries,Chess,binding,external,stage);
  if(!searches){process.exitCode=75;return;}
  phase='measure confirmation';
  const {results,summary}=searches;
  assert.deepEqual(searches.configs,deep.configs);
  await validateProofs(queries,results,searches.configs,Chess);
  phase='preceding decisions';
  const output=report(rows,qualification,selectionPanel,results,offers,saved.results,stats);
  const raw=Buffer.from(JSON.stringify(results)),compressed=gzipSync(raw);
  assert(compressed.length<16*2**20);
  const archive={bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(raw)};
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<7200000);
  const record={stage,revision,task:'train',role:'June earlier declines',original:last.result,offers:last.proof,whole:whole.proof,paired:exposure.proof,reused,deep:deep.proof,exposures:prior.evidence,masks:material.evidence,proof:archive,artifacts:parent.artifacts,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt:hash(json(data.receipt)),warnings:parent.evidence,games:legal.evidence,proofs:proof.evidence,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,
    workers,selection,binding,configs:searches.configs,summary,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    protocols:parent.protocols,engine:'packaged SF19 Lite and SF18 at 500k nodes',seed:488,bootstrap:5000,
    result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  await writeFile(out+'/proof.json.gz',compressed,{flag:'wx'});
  console.log(out,record.result,durationMs,archive.bytes);
}
run().catch(error=>{
  console.error('E488 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
