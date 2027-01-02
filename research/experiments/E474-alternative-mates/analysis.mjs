import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {move,prove} from './proof.mjs';

export async function collect(parent,diagnostics,data,verifyArtifact){
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const signatures=[],work=[];
  let index=0;
  for(const role of ['fit','cal']){
    const path=root+'/'+role+'.json.gz',entry=manifest.files[role];
    assert.equal(parent.artifacts[path],entry.sha256);
    const games=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(games.length,entry.games);
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      const y=rating(triple[0]),band=y<800?0:y<1000?1:y<1400?2:y<1800?3:y<2000?4:5;
      for(const g of triple){
        const d=diagnostics[index++];
        signatures.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(d.result,result(g));
        assert.equal(d.sample,role==='cal'?'cal':g.sample==='general'?'general':'supplement');
        assert.equal(band,d.yBand);assert.equal(d.corrected.n,g.decisionCounts[side(g)]);
        const misses=d.incidents.filter(e=>e.missed);
        assert.equal(misses.length,d.corrected.missed);
        if(misses.length)work.push({i:index-1,line:g.moves,color:side(g),misses});
      }
    }
  }
  assert.equal(index,38286);assert.equal(index,diagnostics.length);
  assert.equal(hash(json(signatures)),parent.membership);
  const total=work.reduce((s,w)=>s+w.misses.length,0);
  assert(total>=60);
  const start=Date.now(),certificates=[];
  for(const {i,line,color,misses} of work){
    const board=new Chess();
    let next=0,decision=0;
    for(const [ply,u] of line.entries()){
      const e=misses[next];
      if(!e)break;
      assert(e.ply>=ply);
      if(board.turn()===color&&board._moves().length>1)decision++;
      if(ply===e.ply){
        assert.equal(board.turn(),color);assert.equal(e.decision,decision);
        const proof=prove(board,u);
        certificates.push({i,ply,...proof});
        next++;
        const n=certificates.length;
        if(n===60){
          const seconds=(Date.now()-start)*total/60000;
          console.log('pilot seconds',Math.round(seconds));assert(seconds<2500);
        }
        if(n%500===0)console.log('missed opportunities checked',n,total);
      }
      board.move(move(u));
    }
    assert.equal(next,misses.length);
  }
  assert.equal(total,certificates.length);
  return certificates;
}

const n=(a,f)=>a.filter(f).length;
function count(events){
  const wins=events.filter(e=>e.depth);
  return {events:events.length,next:n(wins,e=>e.depth===1),second:n(wins,e=>e.depth===2),
    verified:wins.length,unresolved:n(events,e=>!e.depth&&!e.stopped),budget:n(events,e=>e.stopped),
    simultaneous:n(wins,e=>e.offered),large:n(wins,e=>e.large),
    won:n(wins,e=>e.result===1),drew:n(wins,e=>e.result===.5),lost:n(wins,e=>e.result===0),
    delivered:n(wins,e=>e.end==='delivered')};
}
function group(games){
  const all=games.flatMap(g=>g.events),first=games.map(g=>g.events[0]);
  const breakdown=events=>each(['mate','winning','large','unclear'],k=>count(events.filter(e=>e.missed===k)));
  return {all:count(all),first:count(first),allClasses:breakdown(all),firstClasses:breakdown(first),
    any:n(games,g=>g.events.some(e=>e.depth)),every:n(games,g=>g.events.every(e=>e.depth)),
    repeat:n(games,g=>g.events.length>1)};
}
export function report(diagnostics,proofs){
  const rows=[];
  let j=0;
  for(const [i,d] of diagnostics.entries()){
    const events=d.incidents.filter(e=>e.missed).map(e=>{
      const c=proofs[j++];
      assert.equal(c.i,i);assert.equal(c.ply,e.ply);
      assert.equal(!!c.proof,c.depth>0);
      assert.equal(c.stopped,c.complete<2&&!c.depth);
      return {...e,result:d.result,end:d.end,depth:c.depth,stopped:c.stopped};
    });
    if(events.length)rows.push({sample:d.sample,band:d.yBand,marker:d.marker,events});
  }
  assert.equal(j,proofs.length);
  const general=rows.filter(g=>g.sample!=='supplement');
  const view=a=>({total:group(a),...each(['initial','added','low'],k=>group(a.filter(g=>g.marker===k)))});
  return {nodes:proofs.reduce((s,v)=>s+v.nodes,0),all:group(rows),general:view(general),
    samples:each(['cal','general','supplement'],s=>each(s==='supplement'?[0,1]:[0,1,2,3,4,5],
      b=>view(rows.filter(g=>g.band===b&&g.sample===s))))};
}
