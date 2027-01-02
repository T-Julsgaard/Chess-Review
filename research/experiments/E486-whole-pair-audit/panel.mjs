import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,configs} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {select} from './select.mjs';

export function addGame(Chess,line,color,packed,t,queries){
  const b=new Chess(),game=[];
  const {events,n,realized}=audit(Chess,line,color);
  assert.equal(n,t.events.length);assert.equal(realized,t.risk.realized);
  assert.equal(packed.length,line.length);
  for(const [ply,played] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===played);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      const k=game.length,e=events[k],w=t.events[k];
      const raw=packed[ply].map(decode);
      verifyLegal(new Chess(b.fen()),raw,played);
      const scores=warning(raw[0].score,raw.at(-1).score);
      for(const [key,v] of Object.entries(scores))assert.equal(w[key],v);
      assert.equal(!!w.realized,e.realized);
      assert.equal(!!w.offered,e.offeredMate);
      const q=queries.push({history:line.slice(0,ply),played,fen:b.fen()})-1;
      game.push({q,adverse:e.adverse&&!e.mate,drop:e.drop,realized:e.realized,
        offered:e.offeredMate,missed:e.missedMate,immediate:w.immediate,
        joint:!!w.prediction?.both});
    }else assert.equal(packed[ply],null);
    b._makeMove(m);
  }
  assert.equal(game.length,n);
  assert.equal(game.filter(e=>e.adverse).length,t.risk.adverse);
  return game;
}

export async function collectCases(Chess,rows,parent,data,verifyArtifact){
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json'),inventory=await read(root+'/scores.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.equal(inventory.binding.dataset,parent.dataset);assert.equal(inventory.stage,'collection');
  assert.equal(inventory.id,digest(inventory.binding));assert.equal(inventory.id,parent.collection);
  assert.deepEqual(inventory.binding.protocols,await configs());
  assert.equal(parent.protocols,hash(json(inventory.binding.protocols)));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  async function get(path,entry){
    assert.equal(parent.artifacts[path],entry.sha256);
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  const {cases,matches}=select(rows),keys=[],queries=[];
  const selected=new Map(cases.map(t=>[t.id,t]));
  assert.equal(cases.length,selected.size);
  let pos=0;
  for(const role of ['fit','cal']){
    const prefix=root+'/'+role,sf=prefix+'-nodes19.json.gz';
    const games=await get(prefix+'.json.gz',manifest.files[role]);
    const scores=await get(sf,inventory.files[sf]);
    assert.equal(games.length,scores.length);
    assert.equal(games.length,manifest.files[role].games);
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      const y=rating(triple[0]),id=y<1800?pos++:null,rec=selected.get(id);
      if(rec)rec.games=[null,null];
      for(const [j,g] of triple.entries()){
        const [key,packed]=scores[i+j];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(key,digest(g));
        if(!rec)continue;
        assert.equal(rec.sample,role==='cal'?'cal':g.sample==='general'?'general':'supplement');
        assert.equal(rec.band,['below','lower','midLow','midHigh'][band(y)]);
        const order=rec.indices.indexOf(j);
        if(order<0)continue;
        const t=rows[id].games[j],color=side(g);
        assert.equal(t.risk.n,g.decisionCounts[color]);assert.equal(t.risk.n,rec.lengths[order]);
        rec.games[order]=addGame(Chess,g.moves,color,packed,t,queries);
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(pos,rows.length);
  assert(cases.every(c=>c.games.every(g=>g?.length)));
  return {queries,cases,matches};
}
