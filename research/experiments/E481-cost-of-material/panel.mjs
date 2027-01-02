import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {clean,gain,inspect} from '../E289-beginner-validation/tactics.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';

// E294 requires both an actual clean capture and an avoidable exposure.
// Check the necessary reply first, before spending time on alternatives.
export function locate(Chess,line,color){
  const b=new Chess(),hits=[];
  let n=0;
  for(const [ply,u] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===u);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      if(line[ply+1]){
        b._makeMove(m);
        const reply=b._moves().find(t=>uci(t)===line[ply+1]);
        assert(reply);
        const capture=clean(b,reply,gain(m));
        b._undoMove();
        if(capture&&inspect(b,moves,m).drop)hits.push(n);
      }
      n++;
    }
    b._makeMove(m);
  }
  return {n,hits};
}

export function link(g,mask){
  assert.equal(g.events.length,g.risk.n);
  assert.equal(mask.length,g.risk.realized);
  for(const [i,j] of mask.entries())assert(Number.isInteger(j)&&j>=0&&j<g.events.length&&(!i||j>mask[i-1]));
  if(g.indexed)assert.deepEqual(g.events.flatMap((e,i)=>e.realized?[i]:[]),mask);
  for(const j of mask)g.events[j].realized=true;
  g.indexed=true;
}

export function finishes(rows,facts,proofs){
  const all=rows.flatMap(p=>p.games);
  let i=0,j=0;
  for(const [k,d] of facts.entries()){
    const g=d.yBand<4?all[i++]:null;
    let misses=0;
    for(const incident of d.incidents.filter(e=>e.missed)){
      const v=proofs[j++];
      assert.equal(v.i,k);assert.equal(v.ply,incident.ply);
      if(!g)continue;
      const w=g.events[incident.decision-1];
      assert(w.missed&&w.depth===undefined);
      assert([0,1,2].includes(v.depth));
      w.depth=v.depth;w.stopped=v.stopped;misses++;
    }
    if(!g)continue;
    assert.deepEqual(g.risk,d.corrected);
    assert.equal(g.risk.missed,misses);
    assert.equal(g.events.filter(e=>e.missed).length,misses);
    assert.equal(g.unproved,g.events.some(e=>e.missed&&!e.depth));
  }
  assert.equal(i,all.length);assert.equal(j,proofs.length);
}

export async function collect(rows,facts,proofs,parent,data,verifyArtifact){
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const keys=[],masks=[];
  let pos=0;
  for(const role of ['fit','cal']){
    const path=root+'/'+role+'.json.gz',entry=manifest.files[role];
    assert.equal(parent.artifacts[path],entry.sha256);
    const games=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(games.length,entry.games);
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      const sample=role==='cal'?'cal':triple[0].sample==='general'?'general':'supplement';
      const y=rating(triple[0]),p=y<1800?rows[pos++]:null;
      if(p){
        assert.equal(p.sample,sample);
        assert.equal(p.pool,sample==='general'?parseInt(hash('E443:'+triple[0].focal).slice(0,8),16)%5:5);
      }
      for(const [j,g] of triple.entries()){
        const d=facts[keys.length];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(d.sample,sample);assert.equal(d.yBand,band(y));
        if(!p)continue;
        const t=p.games[j],color=side(g);
        assert.deepEqual(t.risk,d.corrected);assert.equal(t.risk.n,g.decisionCounts[color]);
        const {n,hits}=t.risk.realized?locate(Chess,g.moves,color):{n:t.risk.n,hits:[]};
        assert.equal(t.risk.n,n);
        link(t,hits);masks.push(hits);
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(keys.length,facts.length);
  assert.equal(pos,rows.length);assert.equal(masks.length,3*pos);
  finishes(rows,facts,proofs);
  return masks;
}
