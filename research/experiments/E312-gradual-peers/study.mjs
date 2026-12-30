import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {Worker} from 'node:worker_threads';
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

import {study as prior,ledger,panel} from '../E298-performance-loss/panel.mjs';
import {decisions,measures} from '../E311-sf19-peers/model.mjs';
import {trainPeers,gradual,measure} from './model.mjs';
import {report,laterOutcomes} from './metrics.mjs';
import {compare} from './tactics.mjs';

await main();

function tactical(jobs){
  return new Promise((resolve,reject)=>{
    const w=new Worker(new URL('../E311-sf19-peers/audit-worker.mjs',import.meta.url),{workerData:{jobs,chess:pinned('lib/chess.js')}});
    let rates;
    w.once('message',r=>{rates=r});
    w.once('error',reject);
    w.once('exit',code=>code===0&&rates?.length===jobs.length?resolve(rates):reject(Error('Incomplete tactical audit')));
  });
}
async function main(){
  const study='research/experiments/E312-gradual-peers',stage=process.argv[2];
  assert(['train','replay'].includes(stage));
  const run=await begin('train');
  const {meta,calibration:cal,base}=run;
  const code={...meta.code,...await fingerprints([
    ...['study.mjs','plan.md','metrics.mjs','model.mjs','metrics.test.mjs','replay.ps1',
      'tactics.mjs','RUNNER.md'].map(f=>study+'/'+f),
    ...['audit-worker.mjs','model.mjs','metrics.mjs'].map(f=>'research/experiments/E311-sf19-peers/'+f),
    'research/experiments/E289-beginner-validation/tactics.mjs',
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
  const out='research/runs/E312/'+stage+'-'+meta.start;
  await mkdir(out,{recursive:true});
  const save=(file,bytes)=>writeFile(out+'/'+file,bytes,{flag:'wx'});
  await save('receipt.json',json(base.receipt));
  const tactics={nodes18:{},depth18:{}},others={};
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
        if(!models){rows.push({role,rating,q:{...measures(moves),...gradual(moves)}});continue}
        compare(tactics,base.Chess,g,color,roots[color],moves,packed[i][1],others,cal.quality);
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
  const models=trainPeers(train),raw=Buffer.from(JSON.stringify(models)),bytes=gzipSync(raw);
  await save('models.json.gz',bytes);
  console.log('Trained',train.length,'SF19 sides',hash(raw));
  for(const name of Object.keys(tactics)){
    const file=d4+'/'+name+'-validation.json.gz',entry=inventory.files[file];
    assert.equal(old.inputs[file],entry.sha256);
    meta.inputs[file]=entry.sha256;
    const packed=JSON.parse(base.verifyArtifact(await readFile(file),entry,file));
    const games=queue(base.games,name).filter(g=>g.split==='validation');
    assert.equal(games.length,name==='nodes18'?900:338);
    assert.equal(packed.length,games.length);
    others[name]=new Map(games.map((g,i)=>{
      assert.equal(packed[i][0],digest(g));
      return [g.id,packed[i][1]];
    }));
    assert.equal(others[name].size,games.length);
  }
  const dev=await sides('validation',models);
  assert.equal(dev.length,1800);
  const val=laterOutcomes(dev);
  assert.equal(dev.filter(r=>r.shipped.shown===r.account).length,130);
  for(const [name,counts] of Object.entries(tactics)){
    const n=queue(base.games,name).filter(g=>g.split==='validation')
      .reduce((sum,g)=>sum+g.decisionCounts.w+g.decisionCounts.b,0);
    assert.equal(counts.all.n,n);
    assert.equal(counts.capture.n+counts.other.n,n);
  }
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
  console.log('Input checks passed. Starting two legal audit workers');
  const tasks=[0,1].map(i=>tactical(jobs.slice(i*3323,(i+1)*3323)));
  const rates=(await Promise.all(tasks)).flat();
  const groups=[];
  for(const [i,g] of games.entries()){
    if(i%3===0)groups.push([]);
    assert.equal(g.focal,games[i-i%3].focal);
    const {color,rating}=g.players.find(p=>p.id===g.focal);
    const roots=indices(Chess,g)[color];
    const moves=decisions(packed[i][1],roots,g.moves,cal.quality);
    groups.at(-1).push({...measure(moves,rating,models,cal,true),player:groups.length,stratum:g.stratum,general:g.sample==='general',
      tactics:{rate:rates[i]},result:result(g)});
    if((i+1)%1500===0)console.log('Scored',i+1);
  }
  const performance=report(groups);
  const results={training:{sides:train.length,trimmed:train.filter(r=>r.q.trim).length},validation:val,tactics,performance};
  assert.equal(head(),meta.revision);
  assert.deepEqual(code,await fingerprints(Object.keys(code)));
  const record={...meta,stage,seed:311,command:'node '+study+'/study.mjs '+stage,role:'development only',
    code,d017:{dataset:inv.binding.dataset,collection:inv.id,parent:parent.result},
    model:{sha256:hash(bytes),uncompressedSha256:hash(raw),bytes:bytes.length},
    workers:2,durationMs:Date.now()-meta.start,result:hash(json(results))};
  await save('results.json',json(results));await save('run.json',json(record));
  console.log(out,record.result,record.durationMs);
}
