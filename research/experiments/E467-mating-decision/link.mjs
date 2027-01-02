import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {clean,inspect} from '../E289-beginner-validation/tactics.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {relation} from './mate.mjs';

export function verifyFinish(b,moves,m,stored){
  assert(moves.length>1&&moves.includes(m));
  const e=inspect(b,moves,m);
  const {realized,...old}=stored;
  assert.deepEqual(e,old);
  assert(e.mate&&!e.drop&&!e.missedMate&&!e.offeredMate&&!realized);
  const alternative=moves.some(x=>x!==m&&clean(b,x));
  const flag=alternative&&!clean(b,m);
  assert.equal(e.missed,flag);assert.equal(e.adverse,flag);
  b._makeMove(m);
  assert(b.isCheckmate());assert.equal(b._moves().length,0);
  return Number(flag);
}

export function verifyGame(Chess,line,color,stored){
  const {events,...facts}=audit(Chess,line,color);
  assert.deepEqual(facts,stored);
  if(!facts.mate)return 0;
  assert.equal(facts.mate,1);
  const b=new Chess();
  for(const [i,v] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===v);
    assert(m);
    if(i===line.length-1){
      assert.equal(b.turn(),color);
      return verifyFinish(b,moves,m,events.at(-1));
    }
    b._makeMove(m);
  }
  throw Error('Empty mating history');
}

export async function link(rows,parent,data,verifyArtifact){
  const dir='research/datasets/D025-population-histories';
  const manifest=await read(dir+'/manifest.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const keys=[],jobs=[],edits=new Uint8Array(3*rows.length);
  let pos=0,mates=0;
  for(const role of ['fit','cal']){
    const path=dir+'/'+role+'.json.gz',entry=manifest.files[role];
    assert.equal(parent.artifacts[path],entry.sha256);
    const games=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(games.length,entry.games);
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      for(const g of triple){assert.equal(g.role,role);keys.push(hash(json(g)));}
      if(rating(triple[0])>=1800)continue;
      const p=rows[pos];
      assert.equal(p.sample,role==='cal'?'cal':triple[0].sample==='general'?'general':'supplement');
      assert.equal(p.pool,p.sample==='general'?parseInt(hash('E443:'+triple[0].focal).slice(0,8),16)%5:5);
      const {all,mate}=pairIndices(p.games);
      const mutual=['aligned','opposite'].includes(relation(all,mate));
      for(const [j,g] of triple.entries()){
        const h=p.games[j],color=side(g);
        assert.equal(h.y,rating(g));assert.equal(h.start,rating(triple[0]));
        assert.equal(h.tactics.n,g.decisionCounts[color]);assert.equal(h.n,h.tactics.n);
        if(h.tactics.mate)mates++;
        if(h.tactics.mate||(mutual&&mate.includes(j))){
          jobs.push({line:g.moves,color,tactics:h.tactics,index:pos*3+j});
        }
      }
      pos++;
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(pos,rows.length);
  assert.equal(keys.length,38286);assert(jobs.length>=50);
  const start=Date.now();
  for(const [i,j] of jobs.entries()){
    edits[j.index]=verifyGame(Chess,j.line,j.color,j.tactics);
    if(i===49){
      const projected=(Date.now()-start)*jobs.length/50000;
      console.log('legal replay projection',jobs.length,Math.round(projected));
      assert(projected<1200);
    }
    if(i%1000===999)console.log('legal games verified',i+1);
  }
  return {edits,counts:{all:keys.length,focal:edits.length,verified:jobs.length,mates,
    changed:edits.reduce((s,x)=>s+x,0)}};
}
