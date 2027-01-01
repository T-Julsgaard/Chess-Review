import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {posix} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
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
import {observe,compare,aggregate} from '../E369-choice-evidence/metrics.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {builds,scales,each,evaluate,index,point,measure} from './loss.mjs';
import {human,tables} from './metrics.mjs';

const [task,stage,revision]=process.argv.slice(2),start=Date.now();
assert(['train','control','human'].includes(task)&&['main','replay'].includes(stage)&&process.argv.length===5);
assert.match(revision,/^[0-9a-f]{40}$/);
assert.equal(os.availableParallelism(),1);
const exp='research/experiments/',study=exp+'E371-comparable-loss';
const e369=exp+'E369-choice-evidence',e298=exp+'E298-performance-loss',d17='research/datasets/D017-longer-history';
const e340=exp+'E340-peer-perfect',e355=exp+'E355-peer-transfer',e299=exp+'E299-independent-ranks';
const d6='research/datasets/D006-high-ratings',d18='research/datasets/D018-independent-ranks';
const files=(dir,paths)=>paths.map(k=>dir+'/'+k);
const required=task==='train'?
  files(e298,['test.json','replay.json','results.json','panel.mjs']):task==='control'?
  [...files(e340,['main.json','replay.json','results.json']),prior+'/observations.json',
    ...files(d6,['scores.json','manifest.json'])]:
  [...files(e355,['test.json','test-replay.json','test-results.json']),
    ...files(e299,['panel.mjs','source.mjs','prior.mjs','test.json','replay.json','results.json']),
    ...files(d18,['test-scores.json','manifest.json','acquisition.json'])];
const paths=new Set([...required,...files(d17,['manifest.json','first3-scores.json']),
  ...(task==='train'?[]:files(e369,[task+'.json',task+'-replay.json',task+'-results.json'])),
  ...files(study,['loss.mjs','plan.md','replay.ps1','study.mjs','metrics.mjs','study.test.mjs']),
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
const out='research/runs/E371/'+stage;
await mkdir(out,{recursive:true});
const trainDir='research/runs/E371/train';
const trainRole='D017 general first three only';
const trainFile='reference.json.gz';
const binding=async(receipt)=>{
  const priorRun=await read(trainDir+'/run.json'),entry=priorRun.reference;
  assert.equal(priorRun.stage,stage);
  assert.equal(priorRun.revision,revision);
  assert.equal(priorRun.task,'train');
  assert.equal(priorRun.role,trainRole);
  assert.equal(priorRun.protocols,hash(json(protocols)));
  assert.equal(priorRun.receipt,hash(json({...receipt,purpose:'train'})));
  assert.equal(priorRun.receipt,hash(await readFile(trainDir+'/receipt.json')));
  assert.equal(priorRun.result,hash(await readFile(trainDir+'/results.json')));
  assert.equal(priorRun.dataset,hash(json(await read(d17+'/manifest.json'))));
  assert.equal(priorRun.collection,(await read(d17+'/first3-scores.json')).id);
  await locked(priorRun.code,revision);
  const bytes=await readFile(trainDir+'/'+trainFile);
  assert.equal(bytes.length,entry.bytes);
  assert.equal(hash(bytes),entry.sha256);
  const raw=gunzipSync(bytes);
  assert.equal(hash(raw),entry.uncompressedSha256);
  const r=JSON.parse(raw);
  assert.equal(r.membership,priorRun.membership);
  assert.equal(r.sample,priorRun.sample);
  assert.equal(r.collection,priorRun.collection);
  const ref=each(builds,n=>{
    assert.equal(r.rows[n].length,4500);
    return index(r.rows[n]);
  });
  const result=await read(trainDir+'/results.json');
  assert.equal(result.role,trainRole);
  assert.deepEqual(result.reference,entry);
  return {ref,train:{result:priorRun.result,membership:r.membership,collection:r.collection,
    sample:r.sample,reference:entry,code:hash(json(priorRun.code)),receipt:priorRun.receipt}};
};
async function reference(){
  const {panel,ledger}=await import('../E298-performance-loss/panel.mjs');
  const {side}=await import('../E297-longer-history/panel.mjs');
  assert.equal(ledger,d17);
  const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('train');
  assert.equal(data.receipt.purpose,'train');
  assert.equal(manifest.id,'D017');
  assert.equal(manifest.role,'development');
  assert.equal(manifest.accounts,15505);
  assert.equal(manifest.quotas.general,1500);
  assert.equal(games.length,6645);
  assert(games.every(g=>g.sourceMonth==='2026-06'));
  const inv=await read(ledger+'/first3-scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.stage,'first3');
  assert.equal(inv.binding.membership,membership);
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,protocols);
  const a=await read(e298+'/test.json'),b=await read(e298+'/replay.json');
  assert.equal(a.stage,'train');assert.equal(b.stage,'replay');
  for(const k of ['code','collection','receipt','artifacts','dataset','result'])assert.deepEqual(a[k],b[k]);
  assert.equal(a.collection,inv.id);
  assert.equal(a.dataset,inv.binding.dataset);
  assert.equal(a.receipt,hash(json(data.receipt)));
  assert.equal(a.result,hash(json(await read(e298+'/results.json'))));
  await locked(a.code,a.revision);
  const sampleGames=games.filter(g=>g.sample==='general');
  assert.equal(sampleGames.length,4500);
  assert.equal(new Set(sampleGames.map(g=>g.focal)).size,1500);
  for(let i=0;i<4500;i+=3)assert(sampleGames.slice(i,i+3).every(g=>g.focal===sampleGames[i].focal));
  const sample=hash(json(sampleGames.map(g=>hash(json(g)))));
  artifacts[ledger+'/development.json.gz']=manifest.file.sha256;
  const coverage={},rows={},support={};
  for(const name of builds) {
    const path=ledger+'/first3-'+name+'.json.gz';
    assert.equal(a.artifacts[path],inv.files[path].sha256);
    const all=await artifact(verifyArtifact,path,inv.files[path]);
    assert.equal(all.length,games.length);
    const {session,inspect,clear}=verifier(Chess);
    coverage[name]=session;
    const before=Date.now(),values=rows[name]=[];
    for(const [i,g] of games.entries()) {
      const packed=inspect(g,all[i]),roots=indices(Chess,g)[side(g)];
      session.decisions+=roots.length;
      if(g.sample==='general')values.push(point(measure(roots,roots.map(r=>packed[r.ply].map(decode)))));
      if(i===35)assert((Date.now()-before)*games.length/36000<7200);
      if(!((i+1)%1200))console.log(name,'train games',i+1);
    }
    clear();
    assert.equal(session.decisions,games.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
    assert.equal(session.plies,games.reduce((s,g)=>s+g.moves.length,0));
    assert.equal(values.length,4500);
    const ref=index(values);
    support[name]=each(scales,k=>({accounts:ref[k].length,games:ref[k].flat().length}));
  }
  const raw=Buffer.from(JSON.stringify({membership,sample,collection:inv.id,rows})),gz=gzipSync(raw);
  const entry={bytes:gz.length,sha256:hash(gz),uncompressedSha256:hash(raw)};
  await writeFile(out+'/'+trainFile,gz,{flag:'wx'});
  return {results:{verified:games.length,players:1500,games:4500,coverage,support,reference:entry},
    receipt:data.receipt,proof:{reference:entry,membership,sample,dataset:a.dataset,collection:inv.id,
      parent:a.result,seed:null,bootstrap:0}};
}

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
  const priorRun=await matched(e369,task,task,data.receipt);
  assert.equal(priorRun.membership,membership);
  assert.equal(priorRun.parent,anchor.result);
  const {ref,train}=await binding(data.receipt);
  assert.notEqual(train.membership,membership);
  const coverage={},evidence=[],paired=[],summaries=[],contrasts=[];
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
      const pairs=roots.map(({ply})=>packed[ply].map(decode));
      const moves=roots.map(({ply},j)=>observe(pairs[j],outcome,ply));
      const x=measure(roots,pairs);
      if(name==='nodes18') {
        summaries.push(x);
        const {events,...tactics}=audit(Chess,g.moves,color);
        assert.equal(events.length,roots.length);
        contrasts.push({tactics,result:result(g)});
      } else summaries[i]=evaluate(summaries[i],x,ref);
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
  assert.equal(digest(players),priorRun.evidence);
  const observations=players.map(({general,y},i)=>({general,y,
    games:summaries.slice(3*i,3*i+3),selected:pairIndices(contrasts.slice(3*i,3*i+3))}));
  const results={coverage,...human(observations)};
  assert.equal(results.primary.players,1070);
  assert.equal(results.general.players,1200);
  assert.equal(results.enrolled.players,1720);
  assert.equal(results.primary.contrasts.nodes19.all.matched.n,560);
  assert.equal(results.enrolled.contrasts.nodes19.all.matched.n,961);
  return {results,receipt:data.receipt,proof:{evidence:digest(observations),membership,train,
    dataset:old.dataset,collection:inventory.id,parent:priorRun.result,seed:371,bootstrap:5000}};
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
  const {ref,train}=await binding(data.receipt);
  const priorRun=await matched(e369,task,task,data.receipt);
  assert.equal(priorRun.parent,a.result);
  const results={},evidence={},checks={},observations={};
  for(const source of builds){
    const scored=observations[source]=[];
    const histories=new Set(),scenarios=cases.map(({color},i)=>{
      const [left,right]=builds.map(n=>groups.get([n,source,i].join('/')));
      assert.deepEqual(left.moves,right.moves);
      histories.add(digest(left.moves));
      const board=new Chess(),x=[],y=[],roots=[];
      for(const [ply,move] of left.moves.entries()){
        const legal=board._moves(),m=legal.find(v=>uci(v)===move);
        assert(m);
        if(board.turn()===color&&legal.length>1){
          roots.push({ply,legal:legal.length});
          x.push(observe(left.rows[ply],outcome,ply));
          y.push(observe(right.rows[ply],outcome,ply));
        }
        board._makeMove(m);
      }
      const readSide=v=>measure(roots,roots.map(r=>v.rows[r.ply]));
      scored.push([evaluate(readSide(left),readSide(right),ref)]);
      return compare(x,y,turns(left.moves,color));
    });
    const row={histories:histories.size,...aggregate(scenarios.map(s=>[s]))};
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
    const cross=builds.find(n=>n!==source);
    const summary=tables(scored);
    results[source]={histories:row.histories,decisions:row.decisions,...summary};
    checks[source]=summary.matched.flags.high.from[cross].flags>=18;
  }
  assert.deepEqual(evidence,priorRun.evidence);
  results.controlScreen={checks,pass:Object.values(checks).every(Boolean)};
  return {results,receipt:data.receipt,proof:{evidence:digest(observations),train,dataset:'E285 synthetic lines',
    collection:synthetic.id,parent:priorRun.result,seed:null,bootstrap:0}};
}

const {results,receipt,proof}=await (task==='train'?reference():task==='human'?test():control());
const role=task==='train'?trainRole:task==='human'?'exposed D018 test, focal games':'exposed E285 synthetic controls';
const aggregateBytes=json({role,...results});
assert(Buffer.byteLength(aggregateBytes)<4*2**20);
await locked(code,revision);
const run={task,role,stage,revision,code,...proof,artifacts,protocols:hash(json(protocols)),
  command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage+' '+revision,
  receipt:hash(json(receipt)),result:hash(aggregateBytes),workers:1,engine:'saved scores only',
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform,durationMs:Date.now()-start};
for(const [k,v] of Object.entries({run:json(run),receipt:json(receipt),results:aggregateBytes}))
  await writeFile(out+'/'+k+'.json',v,{flag:'wx'});
console.log(out,run.result,run.durationMs);
