import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,configs} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {clean,gain,inspect} from '../E289-beginner-validation/tactics.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {classify} from '../E481-cost-of-material/material.mjs';

export function targets(rows){
  const pool=paired(rows);
  return pool.flatMap(p=>p.games.map(g=>{
    const methods=['peers','moves'].filter(m=>g.switches[m].combined.chrono&&!g.events.some(e=>e.immediate));
    const focus=p.sample!=='supplement'&&p.band==='lower'&&g.type==='split'&&p.pair?.[0]===g&&methods.includes('peers');
    return {methods,focus:!!focus,sample:p.sample,band:p.band,events:g.events};
  }));
}

export function addCase(Chess,g,color,packed,rec,queries){
  const b=new Chess(),out=[];
  let index=0;
  for(const [ply,played] of g.moves.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===played);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      const w=rec.events[index++];
      if(w.realized){
        const raw=packed[ply].map(decode);
        assert.equal(raw.at(-1).bestmove,played);
        assert(moves.some(t=>uci(t)===raw[0].bestmove));
        assert.equal(w.top,raw[0].bestmove===played);
        assert.equal(raw.length,w.top?1:2);
        const info=warning(raw[0].score,raw.at(-1).score);
        for(const [k,v] of Object.entries(info))assert.equal(w[k],v);
        assert(inspect(b,moves,m).drop);
        const kind=classify(w),history=g.moves.slice(0,ply);
        const root=queries.push({history,played,fen:b.fen()})-1;
        b._makeMove(m);
        const responses=b._moves(),reply=g.moves[ply+1],capture=responses.find(t=>uci(t)===reply);
        assert(capture&&clean(b,capture,gain(m)));
        const query=u=>queries.push({history:history.concat(played),played:u,fen:b.fen()})-1;
        const actual=query(reply);
        const quiet=kind==='substantial'||rec.focus?
          responses.filter(t=>!t.captured).map(t=>query(uci(t))):null;
        b._undoMove();
        const {methods,sample,band,focus}=rec;
        out.push({methods,sample,band,focus,kind,root,actual,quiet});
      }
    }
    b._makeMove(m);
  }
  assert.equal(index,rec.events.length);
  assert.equal(out.length,rec.events.filter(e=>e.realized).length);
  return out;
}

export async function collectCases(Chess,rows,baseline,parent,data,verifyArtifact){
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
  const pool=targets(rows),keys=[],queries=[],cases=[];
  assert.equal(pool.filter(g=>g.focus).length,12);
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
      const y=rating(triple[0]);
      for(const [j,g] of triple.entries()){
        const [key,packed]=scores[i+j];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(key,digest(g));
        if(y>=1800)continue;
        const rec=pool[pos++];
        assert.equal(rec.sample,role==='cal'?'cal':g.sample==='general'?'general':'supplement');
        assert.equal(rec.band,['below','lower','midLow','midHigh'][band(y)]);
        assert.equal(rec.events.length,g.decisionCounts[side(g)]);
        if(!rec.methods.length||!rec.events.some(e=>e.realized))continue;
        cases.push(...addCase(Chess,g,side(g),packed,rec,queries));
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(pos,pool.length);
  for(const v of Object.values(baseline.cells))for(const m of ['moves','peers']){
    const events=cases.filter(c=>c.sample===v.sample&&c.band===v.band&&c.methods.includes(m));
    assert.equal(events.length,v.methods[m].flagged.events);
    for(const [k,n] of Object.entries(v.methods[m].flagged.counts))assert.equal(events.filter(c=>c.kind===k).length,n);
  }
  return {queries,cases};
}
