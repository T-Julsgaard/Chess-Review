import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,encode} from '../E282-rating-models/compact.mjs';
import {indices,uci} from '../E294-decisive-mistakes/legal.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {study as prior,names,cases,verifyLine} from '../E285-engine-performance/lines.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {verifier} from '../E355-peer-transfer/guards.mjs';
import {builds,observe,compare,aggregate,human} from './metrics.mjs';

const [task,stage,revision]=process.argv.slice(2),start=Date.now();
assert(['control','human'].includes(task)&&['main','replay'].includes(stage)&&process.argv.length===5);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const exp='research/experiments/',study=exp+'E369-choice-evidence';
const e340=exp+'E340-peer-perfect',e355=exp+'E355-peer-transfer',e299=exp+'E299-independent-ranks';
const d6='research/datasets/D006-high-ratings',d18='research/datasets/D018-independent-ranks';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const required=task==='control'?
  [...files(e340,['main.json','replay.json','results.json']),prior+'/observations.json',
    ...files(d6,['scores.json','manifest.json'])]:
  [...files(e355,['test.json','test-replay.json','test-results.json']),
    ...files(e299,['panel.mjs','source.mjs','prior.mjs','test.json','replay.json','results.json']),
    ...files(d18,['test-scores.json','manifest.json','acquisition.json'])];
const paths=new Set([...required,...files(study,['plan.md','replay.ps1','study.mjs','metrics.mjs','study.test.mjs']),
  'lib/chess.js','data/calibration.json','package.json','research/data-policy.mjs','research/fresh-format.mjs']);
for(const path of paths) if(/\.[cm]?js$/.test(path)){
  const src=await readFile(path,'utf8');
  for(const [,file] of src.matchAll(/from\s*['"](\.[^'"]+\.[cm]?js)['"]/g))
    paths.add(posix.join(posix.dirname(path),file));
}
const code=await fingerprints([...paths]);
await locked(code,revision);
const protocols=await configs(),artifacts={};
const {quality:{outcome}}=await read('data/calibration.json');
async function artifact(verify,path,entry) {
  artifacts[path]=entry.sha256;
  return JSON.parse(verify(await readFile(path),entry,path));
}
const turns=(moves,color)=>Math.floor((moves.length+Number(color==='w'))/2);
async function test(){
  const {panel,ledger,rating,side,targets}=await import('../E299-independent-ranks/panel.mjs');
  assert.equal(ledger,d18);
  const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('test');
  assert.equal(data.receipt.purpose,'test');
  assert.equal(manifest.id,'D018');
  assert.deepEqual(manifest.quotas,targets);
  assert.equal(games.length,5160);
  assert.equal(manifest.accounts,6880);
  assert(games.every(g=>g.sourceMonth==='2026-07'));
  const inventory=await read(ledger+'/test-scores.json');
  await locked(inventory.binding.code,inventory.session.revision);
  assert.equal(inventory.binding.membership,membership);
  assert.equal(inventory.stage,'test');
  assert.equal(inventory.id,digest(inventory.binding));
  assert.equal(hash(json(manifest)),inventory.binding.dataset);
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.deepEqual(inventory.binding.protocols,protocols);
  const old=await read(e299+'/test.json'),repeat=await read(e299+'/replay.json');
  assert.equal(old.stage,'test');
  assert.equal(repeat.stage,'replay');
  for(const k of ['code','dataset','collection','receipt','artifacts','result']) assert.deepEqual(old[k],repeat[k],k);
  await locked(old.code,old.revision);
  assert.equal(old.receipt,hash(json(data.receipt)));
  assert.equal(old.dataset,inventory.binding.dataset);
  assert.equal(old.collection,inventory.id);
  assert.equal(old.result,hash(json(await read(e299+'/results.json'))));
  const anchor=await matched(e355,'test','test',data.receipt);
  assert.equal(anchor.role,'retrospective transfer on D018');
  assert.equal(anchor.membership,membership);
  assert.equal(anchor.protocols,hash(json(protocols)));
  for(const k of ['dataset','receipt','collection'])assert.equal(anchor[k],old[k]);
  artifacts[ledger+'/test.json.gz']=manifest.file.sha256;
  const coverage={},evidence=[],paired=[];
  for(const name of builds) {
    const path=ledger+'/test-'+name+'.json.gz';
    assert.equal(old.artifacts[path],inventory.files[path].sha256);
    const rows=await artifact(verifyArtifact,path,inventory.files[path]);
    assert.equal(rows.length,games.length);
    const {session,inspect,clear}=verifier(Chess);
    coverage[name]=session;
    const before=Date.now();
    for(const [i,g] of games.entries()) {
      const packed=inspect(g,rows[i]),color=side(g);
      const roots=indices(Chess,g)[color];
      session.decisions+=roots.length;
      const moves=roots.map(({ply})=>observe(packed[ply].map(decode),outcome,ply));
      if(name==='nodes18') evidence.push(moves);
      else {
        paired.push(compare(evidence[i],moves,turns(g.moves,color)));
        evidence[i]=null;
      }
      if(i===35) {
        const seconds=(Date.now()-before)*games.length/36000;
        console.log(name,'projected seconds',Math.round(seconds));
        assert(seconds<7200);
      }
      if(!((i+1)%1200)) console.log(name,'games',i+1);
    }
    clear();
    assert.equal(session.decisions,games.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
    assert.equal(session.plies,games.reduce((s,g)=>s+g.moves.length,0));
  }
  for(const [path,h] of Object.entries(artifacts)) assert.equal(anchor.artifacts[path],h);
  assert.deepEqual(coverage,(await read(e355+'/test-results.json')).coverage);
  const players=[];
  for(let i=0;i<games.length;i+=3) players.push({general:games[i].sample==='general',
    y:rating(games[i]),games:paired.slice(i,i+3)});
  const results={coverage,...human(players)};
  assert.equal(results.general.clusters,1200);
  assert.equal(results.enrolled.clusters,1720);
  assert.equal(results.enrolled.decisions,coverage.nodes18.decisions);
  return {results,receipt:data.receipt,proof:{evidence:digest(players),membership,
    dataset:old.dataset,collection:inventory.id,parent:anchor.result,seed:369,bootstrap:5000}};
}

async function control(){
  const {data,verifyArtifact}=await permission('train');
  assert.equal(data.receipt.purpose,'train');
  const {Chess}=await import(pinned('lib/chess.js'));
  const synthetic=await read(prior+'/observations.json');
  const parent=await read(d6+'/scores.json'),manifest=await read(d6+'/manifest.json');
  for(const rec of [synthetic,parent]){
    await locked(rec.binding.code,rec.session.revision);
    assert.equal(rec.id,digest(rec.binding));assert.deepEqual(rec.binding.protocols,protocols);
  }
  assert.equal(synthetic.binding.parents.at(-1),hash(json(parent)));
  assert.equal(parent.binding.dataset,hash(json(manifest)));
  assert.equal(synthetic.binding.receipt,manifest.admission);
  const a=await read(e340+'/main.json'),b=await read(e340+'/replay.json'),results340=await read(e340+'/results.json');
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
  for(const k of ['code','collection','receipt','artifacts','role','protocols','result'])assert.deepEqual(a[k],b[k]);
  await locked(a.code,a.revision);
  assert.equal(a.role,'synthetic lines and frozen models');
  assert.deepEqual(a.protocols,protocols);
  assert.equal(a.receipt,hash(json(data.receipt)));
  assert.equal(a.collection,synthetic.id);
  assert.equal(a.result,hash(json(results340)));
  const path=prior+'/lines.json.gz';
  assert.equal(a.artifacts[path],synthetic.artifact.sha256);
  const lines=await artifact(verifyArtifact,path,synthetic.artifact),groups=new Map();
  assert.deepEqual([...names].sort(),builds);
  for(const line of lines){
    const {id,n,source,i}=line.signature;
    assert.equal(id,synthetic.id);
    assert(names.includes(n)&&names.includes(source)&&Number.isInteger(i)&&cases[i]);
    verifyLine(Chess,line,i,n===source);
    const k=[n,source,i].join('/');
    assert(!groups.has(k));groups.set(k,line);
    for(const row of line.rows.flat()){
      const {cp,mate,wdl}=row.score;
      if(row.rawInfo)validateSearch(row);
      const check=decode(row.rawInfo?encode(row):[row.bestmove,cp??null,mate??null,...(wdl??[])]);
      assert.equal(check.bestmove,row.bestmove);
      assert.equal(check.score.cp??null,cp??null);
      assert.equal(check.score.mate??null,mate??null);
      assert.deepEqual(check.score.wdl??[],wdl??[]);
    }
  }
  assert.equal(groups.size,96);
  const results={},evidence={};
  for(const source of builds){
    const histories=new Set(),scenarios=cases.map(({color},i)=>{
      const [left,right]=builds.map(n=>groups.get([n,source,i].join('/')));
      assert.deepEqual(left.moves,right.moves);
      histories.add(digest(left.moves));
      const board=new Chess(),x=[],y=[];
      for(const [ply,move] of left.moves.entries()){
        const legal=board._moves(),m=legal.find(v=>uci(v)===move);
        assert(m);
        if(board.turn()===color&&legal.length>1){
          x.push(observe(left.rows[ply],outcome,ply));
          y.push(observe(right.rows[ply],outcome,ply));
        }
        board._makeMove(m);
      }
      return compare(x,y,turns(left.moves,color));
    });
    const row=results[source]={histories:histories.size,...aggregate(scenarios.map(s=>[s]))};
    evidence[source]=digest(scenarios);
    assert.equal(row.clusters,24);
    assert.equal(row.histories,23);
    assert.equal(row.perBuild[source].perfect,24);
    assert.equal(row.perBuild.nodes19.first,source==='nodes19'?719:478);
    assert.equal(row.decisions,source==='nodes19'?719:706);
    const prev=results340[source];
    assert.equal(row.clusters,prev.lines);
    assert.equal(row.histories,prev.histories);
    assert.equal(row.decisions,prev.decisions);
    assert.equal(row.perBuild.nodes19.first,prev.first);
  }
  return {results,receipt:data.receipt,proof:{evidence,dataset:'E285 synthetic lines',
    collection:synthetic.id,parent:a.result,seed:null,bootstrap:0}};
}

const {results,receipt,proof}=await (task==='human'?test():control());
const role=task==='human'?'exposed D018 test, focal games':'exposed E285 synthetic controls';
const aggregateBytes=json({role,...results});
assert(Buffer.byteLength(aggregateBytes)<4*2**20);
await locked(code,revision);
const run={task,role,stage,revision,code,...proof,artifacts,protocols:hash(json(protocols)),
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage+' '+revision,
  receipt:hash(json(receipt)),result:hash(aggregateBytes),workers:1,engine:'saved scores only',
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,durationMs:Date.now()-start};
const out='research/runs/E369/'+stage;
await mkdir(out,{recursive:true});
for(const [k,v] of Object.entries({run:json(run),receipt:json(receipt),results:aggregateBytes}))
  await writeFile(out+'/'+k+'.json',v,{flag:'wx'});
console.log(out,run.result,run.durationMs);
