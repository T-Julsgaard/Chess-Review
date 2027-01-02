import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {skip} from '../E314-fresh-800/sparse.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {measure} from '../E371-comparable-loss/loss.mjs';
import {losses} from '../E441-severe-recovery/severe.mjs';
import {classify} from '../E447-missing-comparisons/missing.mjs';

const points=x=>[engineExpectedPoints(x),expectedPoints(x,{slopePerPawn:.5})];
function verify(Chess,game,color,entry,profile,v){
  const [signature,rows]=entry;
  assert.equal(signature,digest(game));
  assert.equal(rows.length,game.moves.length);
  const roots=indices(Chess,game)[color],pairs=[],board=new Chess();
  for(const [j,row] of rows.entries()){
    if(roots[pairs.length]?.ply===j){
      const decoded=row.map(decode);
      verifyLegal(board,decoded,game.moves[j]);
      pairs.push(decoded);
    }else skip(board,row,game.moves[j]);
  }
  assert.equal(pairs.length,roots.length);
  assert.deepEqual(losses(pairs),profile);
  const x=measure(roots,pairs);
  assert([x.wdl,x.curve].some(s=>s.point===null));
  const {events,...tactics}=audit(Chess,game.moves,color);
  assert.deepEqual(tactics,v.tactics);assert.equal(events.length,pairs.length);
  const status=classify(v,profile);
  const trace=pairs.map((pair,i)=>{
    const best=points(pair[0].score),played=points(pair.at(-1).score);
    const loss=Math.max(0,Math.min(...best.map((x,j)=>x-played[j])));
    assert.equal(loss,profile.all[i]);
    const {realized,missedMate,offeredMate,adverse,drop}=events[i];
    return {ply:roots[i].ply,best,played,loss,realized,missedMate,offeredMate,adverse,drop};
  });
  const gates=['wdl','curve'].map(k=>({
    opportunities:x[k].plies.length,competitive:trace.filter(t=>{
      const a=t.best[k==='wdl'?0:1];
      return a>.05&&a<.95;
    }).length
  }));
  const limited=gates.some(g=>g.opportunities<10),thin=gates.some(g=>g.competitive<5);
  assert(limited||thin);
  if(status.reason==='opportunity')assert(limited&&!thin);
  return {trace,gates,limited,thin,reason:status.reason};
}

export async function build({data,verifyArtifact},cal,fit){
  const {Chess}=await import(pinned('lib/chess.js'));
  const {rating,side,validate}=await import('../E325-population-histories/panel.mjs');
  const dir='research/datasets/D025-population-histories';
  const manifest=await read(dir+'/manifest.json'),inv=await read(dir+'/scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(manifest.id,'D025');
  assert.equal(inv.stage,'collection');
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.deepEqual(inv.binding.protocols,await configs());
  const output=[],artifacts={};
  const get=async(path,entry,parent)=>{
    assert.equal(parent.artifacts[path],entry.sha256);
    artifacts[path]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  };
  for(const [role,{players,profiles,parent}] of [['cal',cal],['fit',fit]]){
    assert.equal(parent.collection,inv.id);assert.equal(parent.dataset,inv.binding.dataset);
    assert.equal(parent.protocols,hash(json(inv.binding.protocols)));
    const path=dir+'/'+role,packed=path+'-nodes19.json.gz';
    const games=await get(path+'.json.gz',manifest.files[role],parent);
    const scores=await get(packed,inv.files[packed],parent);
    assert.equal(hash(json(games.map(g=>hash(json(g))))),parent.membership);
    assert.equal(games.length,players.length*3);assert.equal(scores.length,games.length);
    let checked=0;
    const before=Date.now();
    const total=players.filter(p=>p.y<1800).flatMap(p=>p.games).filter(g=>g.legacy.raw===null).length;
    for(const [i,p] of players.entries()){
      const triple=games.slice(3*i,3*i+3);
      validate(triple);
      assert.equal(triple[0].role,role);
      assert.equal(triple[0].sourceMonth,'2026-06');
      assert.equal(rating(triple[0]),p.y);
      assert.equal(triple[0].sample,p.sample??'general');
      if(p.y>=1800)continue;
      const sample=role==='cal'?'cal':p.sample==='general'?'general':'supplement';
      const selection=pairIndices(p.games.map(g=>g.legacy));
      const pair=selection.all;
      for(const [j,{legacy:v}] of p.games.entries()){
        if(v.raw!==null)continue;
        const g=triple[j],index=3*i+j;
        const info=verify(Chess,g,side(g),scores[index],profiles[index],v);
        const pos=pair?.indexOf(j)??-1;
        output.push({sample,band:band(p.y),id:i,index,pos,exceptional:pos>=0&&!!selection.exceptional,
          longPair:pos>=0&&pair.every(z=>p.games[z].legacy.tactics.n>=20),...info});
        checked++;
        if(checked===36){
          const projected=(Date.now()-before)*total/36000;
          console.log(role,'projected seconds',Math.round(projected));assert(projected<900);
        }
      }
    }
    assert.equal(checked,total);console.log(role,'verified unsupported',total);
  }
  return {output,artifacts};
}
