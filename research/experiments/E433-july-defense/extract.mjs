import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {hash,read} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {material} from '../E431-stationary-targets/material.mjs';
import {defense} from '../E432-material-defense/defense.mjs';
import {measures} from '../E311-sf19-peers/model.mjs';
import {observations} from '../E315-moves-recognition/model.mjs';
const digest=x=>hash(JSON.stringify(x));
const ledger='research/datasets/D026-fresh-confirmation';
const nodesPath=ledger+'/test-nodes19.json.gz';

function pilot(n,total,start,before,extra){
  if(n===36){
    const projection=(before-start)/1000+(Date.now()-before)*total/36000+extra;
    console.log('Projected seconds',Math.round(projection));
    assert(projection<2700);
  }
  assert(Date.now()-start<2700000);
}

export async function extract(selected,ctx){
  const {verifyArtifact,feats,manifest,revision,fit,rows,start,artifacts}=ctx;
  function verified(file,entry){
    assert(file===nodesPath);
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
  const {quality}=await read('data/calibration.json');
  const evidence=[],before=Date.now();
  for(const [j,{i}] of selected.entries()){
    const pending=[];
    for(let k=0;k<3;k++){
      const index=3*i+k,g=fit[index],packed=entries[index][1];
      assert.equal(g.sample,'general');
      assert.equal(g.sample,rows[i].sample);
      const color=g.players.find(p=>p.id===g.focal).color;
      const {moves,pairs}=observations(Chess,g.moves,packed,color,quality);
      for(const [ply,pair] of pairs.entries())if(!pair)assert.equal(packed[ply],null);
      assert.equal(moves.length,g.decisionCounts[color]);
      assert.deepEqual(measures(moves),rows[i].q[k]);
      const stats=material(Chess,g.moves,color,moves,packed);
      const archived=rows[i].x.singleRich[k].tactic_other*(moves.length+5);
      const other=Math.round(archived);
      assert(Math.abs(archived-other)<1e-8&&other>=stats.newly+stats.attacked);
      pending.push({...stats,other,defense:defense(Chess,g.moves,color,moves,packed)});
    }
    evidence.push([i,pending]);
    pilot(j+1,selected.length,start,before,600);
    if((j+1)%1000===0)console.log('Verified histories',j+1);
  }
  assert.equal(evidence.length,selected.length);
  return evidence;
}
