import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,configs} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';
import {warning,allows} from '../E480-search-warnings/panel.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {decision} from '../E485-exposure-audit/combined.mjs';

export const modes=['peers','moves'];
export function qualify(g,m){
  return Number(!!decision(g,m,'material')&&
    g.events.every(w=>!w.immediate||w.bestMate< -1));
}
export function targets(rows){
  return paired(rows).flatMap(p=>p.games.map(game=>{
    const methods=modes.filter(m=>decision(game,m,'start'));
    const restored=methods.filter(m=>qualify(game,m)&&!decision(game,m,'both'));
    const old=game.old===1,high=old||methods.length>0;
    const loss=g=>decision(g,'peers','start')-decision(g,'peers','both');
    const regression=p.sample!=='supplement'&&p.pair?.[0]===game&&loss(game)>loss(p.pair[1]);
    return {methods,restored,old,high,regression:!!regression,sample:p.sample,band:p.band,events:game.events};
  }));
}

export function scan(Chess,line,color,packed,rec,queries,gameId){
  const b=new Chess(),out=[];
  const {events,...info}=rec;
  let index=0;
  for(const [ply,played] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===played);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      const w=events[index++];
      if(w.immediate){
        assert(w.offered);
        const raw=packed[ply].map(decode);
        verifyLegal(new Chess(b.fen()),raw,played);
        const scores=warning(raw[0].score,raw.at(-1).score);
        for(const [k,v] of Object.entries(scores))assert.equal(w[k],v);
        const best=moves.find(t=>uci(t)===raw[0].bestmove);
        assert(best&&allows(b,m)&&!allows(b,best));
        const q=info.high||w.delayed?
          queries.push({history:line.slice(0,ply),played,fen:b.fen()})-1:null;
        out.push({...info,gameId,q,delayed:w.delayed,taken:w.taken,
          low:w.best<=.05&&w.curveBest<=.05});
      }
    }
    b._makeMove(m);
  }
  assert.equal(index,events.length);
  return out;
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
  const pool=targets(rows),keys=[],queries=[],cases=[];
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
        if(!rec.events.some(w=>w.immediate))continue;
        cases.push(...scan(Chess,g.moves,side(g),packed,rec,queries,pos-1));
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(pos,pool.length);
  assert.equal(cases.length,4530);
  assert.equal(cases.filter(c=>c.delayed).length,1335);
  assert.equal(new Set(cases.filter(c=>c.regression).map(c=>c.gameId)).size,2);
  assert.equal(queries.length,cases.filter(c=>c.high||c.delayed).length);
  return {queries,cases};
}
