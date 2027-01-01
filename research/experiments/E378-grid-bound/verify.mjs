// Independent check of the two lower bounds. Enumerate endpoint offsets
// directly. No optimizer, action-menu implementation or mixture solver.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {availableParallelism} from 'node:os';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {permission} from '../E284-high-ratings/source.mjs';
import {head,hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {unpack} from '../E325-population-histories/inputs.mjs';
import {evidence} from '../E376-grid-coverage/admission.mjs';
import {fitOnly} from './study.mjs';

const dir='research/experiments/E378-grid-bound';
const paths=['E315-moves-recognition','E321-sf19-histories','E325-population-histories','E376-grid-coverage']
  .map(k=>'research/experiments/'+k);
const [direct,history,june,grid]=paths;
const signature=value=>hash(JSON.stringify(value));
export function validate(training,controls,record,extra){
  const indices=extra?[2,3,0,1]:[2,3];
  const sums=Array(6).fill(0),natural=Array(6).fill(0);
  const buckets=Array.from({length:50},()=>[]);
  const bin=(cuts,value)=>cuts.reduce((n,t)=>n+Number(t<value),0);
  const {locations,displacements}=controls.control;
  for(const {B,H,y,sample} of training){
    const band=[800,1000,1400,1800,2000,2500].findIndex(x=>y<x);
    assert(band>=0&&Number.isInteger(y));
    sums[band]++;
    if(sample==='general')natural[band]++;
    const j=bin(locations,B);
    const id=5*j+bin(displacements[j],H-B);
    const target=y-50*Math.floor(B/50);
    const {left,right}=(band<2?controls.candidate:controls.control).actions[id];
    const cost=(a,b)=>b-a+20*Math.abs(target-Math.min(b,Math.max(a,target)));
    buckets[id].push({band,target,base:cost(-50*left,50*right),cost,
      active:sample==='general'&&indices.includes(band)});
  }
  const weights=record.weights.map(BigInt);
  assert(weights.length===(extra?10:8)&&weights.every(t=>t>=0n));
  const den=[...sums,...indices.map(i=>natural[i])].reduce((d,v)=>d*BigInt(v),1n);
  const misses=sums.map((n,k)=>weights[2+k]*den/BigInt(n));
  const utility=natural.map((n,k)=>k<4?(weights[[8,9,0,1][k]]??0n)*den/BigInt(n):0n);
  // Subtract the entire coverage allowance once per band. Compute
  // weighted excess costs per person independently of bound.mjs.
  let value=-150n*den*weights.slice(2,8).reduce((a,b)=>a+b,0n);
  for(const rows of buckets){
    assert(rows.length>0);
    let minimum=null,options=0;
    for(let lo=-750;lo<=0;lo+=50)for(let hi=50;hi-lo<=800;hi+=50){
      let v=0n;
      for(const row of rows){
        if(row.target<lo||row.target>hi)v+=1000n*misses[row.band];
        if(row.active)v+=utility[row.band]*BigInt(row.cost(lo,hi)-row.base);
      }
      if(minimum===null||v<minimum)minimum=v;
      options++;
    }
    assert.equal(options,136);
    value+=minimum;
  }
  assert(value>0n);
  const mid=weights[0]+weights[1];
  assert(mid>0n);
  const same=(bound,d)=>assert(value*BigInt(bound.denominator)===d*BigInt(bound.numerator));
  same(record.bounds.lower,den*weights.reduce((a,b)=>a+b,0n));
  same(record.bounds.middleFloor,den*mid);
}

async function main(){
  const rev=head(),start=Date.now();
  assert.equal(availableParallelism(),1);
  assert.equal(process.argv.length,3);assert.equal(process.argv[2],rev);
  const {data,verifyArtifact}=await permission('train');
  const files=['verify.mjs','train.json','train-replay.json','train-results.json','verify.test.mjs'].map(k=>dir+'/'+k);
  const code=await fingerprints(files);
  await locked(code,rev);
  const proof=await read(files[1]),second=await read(files[2]);
  assert.equal(proof.stage,'main');assert.equal(second.stage,'replay');
  for(const key of Object.keys(proof))if(!['durationMs','stage','command'].includes(key)){
    assert.deepEqual(proof[key],second[key]);
  }
  await locked(proof.code,proof.revision);await locked(proof.code,rev);
  await locked(proof.records,proof.revision);await locked(proof.records,rev);
  assert.equal(proof.task,'train');
  assert.equal(proof.receipt,hash(json(data.receipt)));
  const result=await read(files[3]);assert.equal(hash(json(result)),proof.result);
  async function artifact(folder,key='train'){
    const record=folder+'/'+key+'.json',meta=await read(record);
    assert.equal(hash(json(meta)),proof.records[record]);
    assert.equal(meta.receipt,proof.receipt);
    const entry=key==='train'?meta.model:meta.features;
    const file=folder+'/'+(key==='train'?'models':'features')+'.json.gz';
    assert.equal(entry.sha256,proof.artifacts[file]);
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
  const b=await artifact(direct),h=await artifact(history),model=await artifact(grid);
  const archive=await artifact(june,'features');
  archive.rows=fitOnly(archive.rows);
  const rows=unpack(archive,true).map(r=>evidence(r,b.tree,h.trees.plain));
  assert.equal(rows.length,10445);
  assert.equal(signature(rows),proof.priorProof.training);
  assert.equal(signature(model),proof.priorProof.grid);
  validate(rows,model,result.primary,false);
  validate(rows,model,result.retention,true);
  await locked(code,rev);
  const out='research/runs/E378/check-'+start;
  await mkdir(out,{recursive:true});
  await writeFile(out+'/receipt.json',json(data.receipt),{flag:'wx'});
  await writeFile(out+'/check.json',json({revision:rev,code,proof:proof.result,
    receipt:proof.receipt,role:'training proof verification only',seed:null,engine:'no searches',
    command:'node '+dir+'/verify.mjs '+rev,node:process.version,platform:process.platform,
    primary:true,retention:true,durationMs:Date.now()-start}),{flag:'wx'});
  console.log(out,'both training lower bounds verified');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{
  console.error('E378 secondary verification stopped',e.code??e.name,String(e.stack)
    .split('\n').filter(l=>/^\s+at .*E378-.*mjs:\d+/.test(l)).slice(0,4));
  process.exitCode=1;
});
