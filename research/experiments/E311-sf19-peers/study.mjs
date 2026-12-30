import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest,queue} from '../E282-rating-models/evidence.mjs';
import {begin} from '../E282-rating-models/sample.mjs';
import {ledger as d4} from '../E282-rating-models/panel.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {study as prior,ledger,panel} from '../E298-performance-loss/panel.mjs';
import {decisions,measures,fit,evaluate,methods} from './model.mjs';
import {validation,checks} from './metrics.mjs';

// Workers only receive verified inputs from this file's guarded main thread.
if(!isMainThread){
  const {Chess}=await import(pinned('lib/chess.js'));
  const rates=workerData.map(({moves,color,n})=>{
    const a=audit(Chess,moves,color);
    assert.equal(a.n,n);
    return a.rate;
  });
  parentPort.postMessage(rates);
}else await main();

function tactical(jobs){
  return new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:jobs});
    let rates;
    w.once('message',r=>{rates=r});
    w.once('error',reject);
    w.once('exit',code=>code===0&&rates?.length===jobs.length?resolve(rates):reject(Error('Incomplete tactical audit')));
  });
}
function measure(moves,rating,models,cal){
  const row=evaluate(moves,rating,models,cal);
  if(row.q.trim)row.prefix=evaluate(moves.slice(0,row.q.cut),rating,models,cal);
  return row;
}
async function main(){
  const study='research/experiments/E311-sf19-peers',stage=process.argv[2];
  assert(['train','replay'].includes(stage));
  const run=await begin('train');
  const {meta,calibration:cal,base}=run;
  const code={...meta.code,...await fingerprints([
    ...['study.mjs','plan.md','metrics.mjs','model.mjs','metrics.test.mjs','replay.ps1'].map(f=>study+'/'+f),
    'research/experiments/E282-rating-models/display.json','research/experiments/E282-rating-models/peers.mjs',
    'research/experiments/E302-zero-opportunity/metrics.mjs','research/experiments/E285-engine-performance/performance.mjs',
    'research/experiments/E294-decisive-mistakes/audit.mjs','research/experiments/E294-decisive-mistakes/blind.mjs',
    'research/experiments/E294-decisive-mistakes/legal.mjs','research/experiments/E293-strength-performance/performance.mjs',
    prior+'/test.json',prior+'/results.json',prior+'/panel.mjs','tools/calibration/engine.mjs','tools/calibration/io.mjs'])};
  committed(code,meta.revision);
  const old=await read('research/experiments/E282-rating-models/display.json');
  for(const k of ['receipt','observations','dataset'])assert.equal(old[k],meta[k]);
  const inventory=await read(d4+'/observations.json');
  assert.equal(hash(json(inventory)),meta.observations);
  const out='research/runs/E311/'+stage+'-'+meta.start;
  await mkdir(out,{recursive:true});
  const save=(file,bytes)=>writeFile(out+'/'+file,bytes,{flag:'wx'});
  await save('receipt.json',json(base.receipt));
  async function sides(role,models){
    assert(['train','validation'].includes(role));
    const file=d4+'/nodes19-'+role+'.json.gz',entry=inventory.files[file];
    assert.equal(old.inputs[file],entry.sha256);
    meta.inputs[file]=entry.sha256;
    const packed=JSON.parse(base.verifyArtifact(await readFile(file),entry,file));
    const games=queue(base.games,'nodes19').filter(g=>g.split===role);
    assert.equal(games.length,packed.length);
    const rows=[];
    for(const [i,g] of games.entries()){
      assert.equal(packed[i][0],digest(g));
      const roots=indices(base.Chess,g);
      for(const player of g.players){
        const {color,rating}=player;
        const moves=decisions(packed[i][1],roots[color],g.moves,cal.quality);
        assert(moves.length>=10);
        if(!models){rows.push({role,rating,q:measures(moves)});continue}
        const row={...measure(moves,rating,models,cal),id:g.id};
        if(g.later?.focal===player.id){
          const {result:res,color:side,opponent}=g.later;
          assert(['1-0','0-1','1/2-1/2'].includes(res));
          row.later={opponent:opponent.rating,outcome:res==='1/2-1/2'?.5:Number(res===(side==='w'?'1-0':'0-1'))};
        }
        rows.push(row);
      }
    }
    return rows;
  }
  const train=await sides('train');
  assert.equal(train.length,5700);
  const models=fit(train),raw=Buffer.from(JSON.stringify(models)),bytes=gzipSync(raw);
  await save('models.json.gz',bytes);
  console.log('Trained',train.length,'SF19 sides',hash(raw));
  const dev=await sides('validation',models);
  assert.equal(dev.length,1800);
  const val=validation(dev,models);
  assert.equal(val.distribution.shipped.same,130);
  console.log('Validation checked',dev.length);
  const parent=await read(prior+'/test.json');
  await locked(parent.code,parent.revision);
  assert.equal(hash(json(await read(prior+'/results.json'))),parent.result);
  const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('train');
  const inv=await read(ledger+'/first3-scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,'first3');
  assert.equal(inv.id,digest(inv.binding));assert.equal(inv.id,parent.collection);
  assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,await configs());
  assert.equal(parent.receipt,hash(json(data.receipt)));
  assert.equal(meta.receipt,parent.receipt);
  const file=ledger+'/first3-nodes19.json.gz',entry=inv.files[file];
  assert.equal(parent.artifacts[file],entry.sha256);
  meta.inputs[file]=entry.sha256;
  const packed=JSON.parse(verifyArtifact(await readFile(file),entry,file));
  assert.equal(packed.length,games.length);assert.equal(games.length,6645);
  const jobs=games.map((g,i)=>{
    assert.equal(packed[i][0],digest(g));
    const {color}=g.players.find(p=>p.id===g.focal);
    return {moves:g.moves,color,n:g.decisionCounts[color]};
  });
  console.log('Input checks passed. Starting three legal audit workers');
  const tasks=[0,1,2].map(i=>tactical(jobs.slice(i*2215,(i+1)*2215)));
  const rates=(await Promise.all(tasks)).flat();
  const groups=[];
  for(const [i,g] of games.entries()){
    if(i%3===0)groups.push([]);
    assert.equal(g.focal,games[i-i%3].focal);
    const {color,rating}=g.players.find(p=>p.id===g.focal);
    const roots=indices(Chess,g)[color];
    const moves=decisions(packed[i][1],roots,g.moves,cal.quality);
    groups.at(-1).push({...measure(moves,rating,models,cal),stratum:g.stratum,general:g.sample==='general',
      tactics:{rate:rates[i]},result:result(g)});
    if((i+1)%1500===0)console.log('Scored',i+1);
  }
  const performance=checks(groups);
  const results={training:{sides:train.length,trimmed:train.filter(r=>r.q.trim).length},validation:val,performance};
  results.validation.fullCoverage=methods.every(k=>val.distribution[k].supported===dev.length);
  for(const k of ['accuracy','ending'])performance.decision[k].pass&&=results.validation.fullCoverage;
  assert.equal(head(),meta.revision);
  assert.deepEqual(code,await fingerprints(Object.keys(code)));
  const record={...meta,stage,seed:311,command:'node '+study+'/study.mjs '+stage,role:'development only',
    code,d017:{dataset:inv.binding.dataset,collection:inv.id,parent:parent.result},
    model:{sha256:hash(bytes),uncompressedSha256:hash(raw),bytes:bytes.length},
    workers:3,durationMs:Date.now()-meta.start,result:hash(json(results))};
  await save('results.json',json(results));await save('run.json',json(record));
  console.log(out,record.result,record.durationMs);
}
