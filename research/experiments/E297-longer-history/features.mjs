import {mkdir,readFile,writeFile,unlink} from 'node:fs/promises';
import {existsSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import os from 'node:os';
import assert from 'node:assert/strict';
import {board,predict} from '../E290-beginner-peers/board.mjs';
import {enrich} from '../E284-high-ratings/style.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {deps} from '../E296-protect-strength/board.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {atomic} from '../E282-rating-models/evidence.mjs';
import {acquire} from '../E282-rating-models/runner.mjs';
import {panel,study,ledger,rating,side} from './panel.mjs';

export const root='research/runs/E297';
const work=root+'/features',pause=work+'/pause',status=work+'/status.json';
const prior='research/experiments/E290-beginner-peers';
export const input=games=>games.map(g=>({moves:g.moves,color:side(g),timeControl:g.timeControl,clock:g.clock}));
export function features(Chess,model,{moves,timeControl,clock,color}){
  const x=board(Chess,moves,timeControl,clock)[color];
  const {plain,timed}=predict(model,x),{rich}=enrich(model.index,x);
  assert([...Object.values(rich),plain,timed].every(Number.isFinite));
  if(x.complete)assert(Object.values(x.clock).every(Number.isFinite));
  else assert.equal(plain,timed);
  return {rich,clock:x.complete?x.clock:null,plain,timed};
}
const request=()=>writeFileSync(pause,new Date().toISOString());
async function collect(action){
  const replay=action==='replay',start=Date.now(),revision=head();
  if(action==='resume'&&existsSync(pause))await unlink(pause);
  if(existsSync(pause))return;
  process.on('SIGINT',request);process.on('SIGTERM',request);
  const state={phase:'verifying data',done:0};
  const update=phase=>atomic(status,json({...state,phase,time:new Date().toISOString()}));
  await update('verifying data');
  const code=await fingerprints([...deps,ledger+'/manifest.json',
    ...['features','panel','prior','source'].map(k=>study+'/'+k+'.mjs'),
    'research/experiments/E291-error-direction/base.mjs','research/experiments/E282-rating-models/evidence.mjs']);
  await locked(code,revision);
  const {data,verifyArtifact,games,manifest,Chess}=await panel('train');
  const meta=await read(prior+'/train.json');
  await locked(meta.code,meta.revision);
  assert.equal(hash(json(data.receipt)),meta.receipt);
  const path=prior+'/model.json.gz';
  const fit=JSON.parse(verifyArtifact(await readFile(path),meta.model,path));
  const binding={code,dataset:hash(json(manifest)),model:meta.model.sha256,receipt:meta.receipt,
    games:games.length,players:games.length/6,batch:25};
  const id=hash(json(binding));
  await writeFile(work+'/receipt-'+start+'.json',json(data.receipt),{flag:'wx'});
  const rows=[],hashes=[];
  state.total=binding.players;
  for(let offset=0;offset<state.total;offset+=binding.batch){
    if(existsSync(pause)){await update('paused');return}
    const file=work+'/'+id+'-'+offset+'.json.gz';
    if(!existsSync(file)){
      const players=[];
      for(let j=offset;j<Math.min(offset+binding.batch,state.total);j++){
        const group=games.slice(j*6,j*6+6),g=group[0];
        const series=input(group).map(x=>features(Chess,fit,x));
        players.push({fold:g.fold,sample:g.sample,start:g.stratum,target:rating(g),series});
      }
      const [bytes,proof]=pack({id,offset,players});
      await atomic(file+'.proof',json(proof));
      await atomic(file,bytes);
    }
    const bytes=await readFile(file),digest=hash(bytes);
    const chunk=JSON.parse(verifyArtifact(bytes,await read(file+'.proof'),file));
    assert.equal(chunk.id,id);assert.equal(chunk.offset,offset);
    assert.equal(chunk.players.length,Math.min(binding.batch,state.total-offset));
    for(const [j,row] of chunk.players.entries()){
      const g=games[(j+offset)*6];
      assert(row.target===rating(g)&&row.fold===g.fold&&row.sample===g.sample&&row.start===g.stratum);
      assert.equal(row.series.length,6);
    }
    rows.push(...chunk.players);hashes.push(digest);state.done=rows.length;
    await update('extracting');
    if(state.done===25||state.done%250===0)console.log('Verified player features',state.done);
  }
  const [bytes,file]=pack(rows),destination=study+'/features.json.gz';
  assert.equal(rows.length,state.total);
  const record={binding,id,revision,command:'node '+study+'/features.mjs '+action,
    file,batches:hash(json(hashes)),durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    cpu:os.cpus()[0].model,node:process.version,platform:process.platform};
  await locked(code,revision);
  if(replay){
    const first=await read(study+'/features.json');
    for(const k of ['id','file','batches'])assert.deepEqual(record[k],first[k]);
  }
  await writeFile(replay?root+'/features.json.gz':destination,bytes,{flag:'wx'});
  await writeFile(replay?root+'/features.json':study+'/features.json',json(record),{flag:'wx'});
  await update('complete');
  console.log('Feature rows',rows.length,'SHA-256',file.sha256,'bytes',file.bytes,'ms',record.durationMs);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const action=process.argv[2];await mkdir(work,{recursive:true});
  if(action==='pause')request();
  else if(action==='status')console.log(existsSync(status)?await read(status):'Not started');
  else{
    assert(['run','replay','resume'].includes(action));
    const lock=await acquire('E297-features-'+action.replace('resume','run'));
    try{await collect(action)}finally{lock.close()}
  }
}
