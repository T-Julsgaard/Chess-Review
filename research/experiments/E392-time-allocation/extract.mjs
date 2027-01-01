import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join,isAbsolute} from 'node:path';
import {execFileSync} from 'node:child_process';
import {json,hash,read} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
import {observations} from '../E315-moves-recognition/model.mjs';
import {index,validate,count,name} from '../E325-population-histories/source.mjs';
import {names} from '../E346-choice-habits/choices.mjs';
import {alignment} from '../E349-time-evidence/timing.mjs';
import {durations,recommendations,allocation} from './allocation.mjs';
import {capacity,analyze} from './pairs.mjs';

const month='2026-06';
const digest=x=>hash(JSON.stringify(x));
const ledger='research/datasets/D025-population-histories';
const modelPath='research/experiments/E346-choice-habits/models.json.gz';
const nodesPath=ledger+'/fit-nodes19.json.gz';

async function aligned(data,selected,fit,artifacts){
  const root=process.env.E392_STORE;
  assert(root&&isAbsolute(root));
  const pending=new Map(),output=new Map();
  for(const {i} of selected){
    const key=fit[i*3].locator.artifact;
    if(!pending.has(key))pending.set(key,[]);
    pending.get(key).push(i);
  }
  const {decodeFragment}=await import(pinned('research/d001-format.mjs'));
  const inv=await read(index(month));
  await locked(inv.code,inv.revision);
  assert.deepEqual(inv.data,{...data.receipt,purpose:'collect'});
  const src=(await data.readJson('tools/calibration/public/sources.json')).sources.find(s=>s.month===month);
  assert.equal(inv.source,hash(json(src)));
  const prior=await read('research/datasets/D017-longer-history/acquisition.json');
  assert.equal(prior.source,inv.source);
  assert.equal(inv.frames.length,count);
  assert(inv.frames.filter(f=>f.skip).length<=6);
  assert(prior.frames.every(f=>f.end<Math.floor(src.frames[0].archiveBytes*.86531)));
  const decode=new TextDecoder('utf-8',{fatal:true});
  for(const [j,f] of inv.frames.entries()){
    validate(src,f,inv.frames[j-1]);
    const artifact=name(month,j);
    if(f.skip||!pending.has(artifact))continue;
    const raw=await readFile(join(root,artifact));
    assert.equal(hash(raw),f.sha256);
    const frame=decodeFragment(raw,f);
    assert.equal(hash(frame),f.uncompressedSha256);
    artifacts[artifact]=f.sha256;
    for(const i of pending.get(artifact)){
      const g=fit[i*3],{start,end,sha256}=g.locator;
      assert(start>=0&&start<end&&end<=frame.length&&!output.has(i));
      const bytes=frame.subarray(start,end);
      assert.equal(hash(bytes),sha256);
      const color=g.players.find(p=>p.id===g.focal).color;
      output.set(i,alignment(decode.decode(bytes),g.clock,g.moves.length,color));
    }
    pending.delete(artifact);
  }
  assert(!pending.size&&output.size===selected.length);
  return output;
}

function pilot(n,total,start,before,extra){
  if(n===36){
    const projection=(before-start)/1000+(Date.now()-before)*total/36000+extra;
    console.log('Projected seconds',Math.round(projection));
    assert(projection<2700);
  }
  assert(Date.now()-start<2700000);
}

export async function extract(selected,ctx){
  const {data,verifyArtifact,feats,choice,manifest,revision,fit,rows,start,artifacts}=ctx;
  function verified(file,entry){
    assert(file===nodesPath||file===modelPath);
    assert(Number.isSafeInteger(entry.bytes)&&entry.bytes>0&&entry.bytes<512*2**20);
    const bytes=execFileSync('git',['show',revision+':'+file],{maxBuffer:entry.bytes+65536});
    assert.equal(hash(bytes),entry.sha256);
    artifacts[file]=entry.sha256;
    return JSON.parse(verifyArtifact(bytes,entry,file));
  }
  const inv=await read(ledger+'/scores.json');
  assert.equal(inv.stage,'collection');assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.id,feats.collection);assert.equal(inv.binding.dataset,feats.dataset);
  assert.equal(inv.binding.receipt,manifest.receipt);
  committed(inv.binding.code,inv.session.revision);
  const {config,digest:protocol}=inv.binding.protocols.nodes19;
  assert.equal(digest(config),protocol);
  assert.equal(config.majorVersion,19);
  assert.equal(config.loaderSha256,'d3344124ab067fb0b90ee77873bb8e9fbf5fc01bc525fe714b0f942581e889e6');
  assert.equal(config.wasmSha256,'57ac2d72312aba346760e3f173f687a8c211208e97a87268436f7f0e10bb5387');
  assert.deepEqual(config.budget,{kind:'nodes',value:20000});
  assert.equal(config.options.Threads,1);
  assert.equal(config.position,'startpos with full move history');
  assert.equal(inv.files[nodesPath].sha256,feats.artifacts[nodesPath]);
  const entries=verified(nodesPath,inv.files[nodesPath]);
  assert.equal(entries.length,fit.length);
  for(const [i,g] of fit.entries())assert.equal(entries[i][0],digest(g));
  const {Chess}=await import(pinned('lib/chess.js'));
  const invalid=await aligned(data,selected,fit,artifacts);
  const {quality}=await read('data/calibration.json');
  const survivors=[],reasons={};
  const before=Date.now();
  for(const [j,row] of selected.entries()){
    const i=row.i,g=fit[3*i],color=row.color,packed=entries[3*i][1];
    const {moves,pairs}=observations(Chess,g.moves,packed,color,quality);
    assert.equal(packed.length,g.moves.length);
    for(const [ply,pair] of pairs.entries())if(!pair)assert.equal(packed[ply],null);
    assert.equal(moves.length,g.decisionCounts[color]);
    assert.deepEqual(measures(moves),rows[i].q[0]);
    assert(invalid.has(i));
    const time=durations(g.clock,g.moves.length,color,g.timeControl,moves,invalid.get(i));
    if(time.reason)reasons[time.reason]=(reasons[time.reason]??0)+1;
    else survivors.push({...row,...time});
    pilot(j+1,selected.length,start,before,300);
  }
  const {report,selected:eligible}=capacity(survivors);
  const info={timed:report,reasons,protocol};
  if(!report.permitted)return {...info,stop:'timed support'};
  const model=verified(modelPath,choice.model);
  assert.deepEqual(model.names,names);
  const signals=[],begin=Date.now();
  let tied=0;
  for(const [j,r] of eligible.entries()){
    const line=fit[3*r.i].moves,best=entries[3*r.i][1].map(a=>a===null?null:a[0][0]);
    const roots=recommendations(Chess,line,r.color,best,model.weights,r.i,r.kept);
    const value=allocation(roots);
    if(value.reason)tied++;
    else signals.push({...r,...value});
    pilot(j+1,eligible.length,start,begin,60);
  }
  const last=capacity(signals).report;
  const full={...info,last,tied,weights:digest(model.weights.map(x=>x[1])),
    signalProof:digest(signals.map(({i,signal,rotation,pace,pairs})=>({i,signal,rotation,pace,pairs})))};
  if(!last.permitted)return {...full,stop:'choice support'};
  const {matches,results,pass}=analyze(signals);
  return {...full,matched:digest(matches),results,pass,stop:pass?null:'mechanism'};
}
