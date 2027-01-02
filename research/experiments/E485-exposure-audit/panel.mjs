import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,configs} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {clean,gain} from '../E289-beginner-validation/tactics.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {eligible,locate} from '../E484-material-warning/exposure.mjs';
import {predict} from '../E484-material-warning/cost.mjs';

export function targets(rows){
  return paired(rows).flatMap(p=>p.games.map(game=>{
    const methods=['peers','moves'].filter(m=>game.switches[m].combined.chrono);
    const mate=game.events.some(w=>w.immediate);
    const focus=p.sample!=='supplement'&&p.band==='lower'&&game.type==='split'&&p.pair?.[0]===game&&methods.includes('peers');
    return {methods,game,events:game.events,focus:!!focus,sample:p.sample,band:p.band,mate};
  }));
}

export function addCase(Chess,g,color,packed,rec,queries,mask){
  const {events,methods,sample,band,mate,focus}=rec;
  const {n,plies,hits}=locate(Chess,g.moves,color);
  assert.equal(n,events.length);
  if(!mate)assert.deepEqual(hits,mask);
  const out=[],b=new Chess();
  let index=0;
  for(const [ply,played] of g.moves.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===played);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      const k=index++,w=events[k],raw=packed[ply].map(decode);
      assert.equal(plies[k],ply);
      assert.equal(raw.at(-1).bestmove,played);
      assert.equal(w.top,raw[0].bestmove===played);
      assert.equal(raw.length,w.top?1:2);
      const info=warning(raw[0].score,raw.at(-1).score);
      for(const [key,v] of Object.entries(info))assert.equal(w[key],v);
      w.exposed=hits.includes(k);
      w.prediction=predict(w);
      if(w.realized)assert(w.exposed);
      if(w.exposed){
        const history=g.moves.slice(0,ply);
        const root=queries.push({history,played,fen:b.fen()})-1;
        b._makeMove(m);
        const legal=b._moves(),choices=legal.filter(t=>clean(b,t,gain(m))).map(uci);
        assert(choices.length);
        const reply=g.moves[ply+1]??null;
        assert(!reply||legal.some(t=>uci(t)===reply));
        const add=u=>queries.push({history:history.concat(played),played:u,fen:b.fen()})-1;
        const captures=choices.map(add),i=choices.indexOf(reply);
        const actual=i>=0?captures[i]:reply?add(reply):null;
        assert.equal(!!w.realized,i>=0);
        if(w.realized)w.binding=digest([history,played,reply]);
        b._undoMove();
        out.push({methods,sample,band,mate,focus,root,captures,actual,warning:w.prediction.both,
          type:i>=0?'realized':reply?'declined':'absent'});
      }
    }
    b._makeMove(m);
  }
  assert.equal(index,n);
  const veto=events.some(w=>w.prediction.both);
  for(const item of out)item.veto=veto;
  return out;
}

export async function collectCases(Chess,rows,masks,parent,data,verifyArtifact){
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
  assert.equal(pool.length,masks.length);
  for(const [i,t] of pool.entries()){
    if(!eligible(t.game)){assert.equal(masks[i],null);continue;}
    const hits=masks[i];
    assert(Array.isArray(hits));
    assert.deepEqual(t.events.flatMap((w,k)=>hits.includes(k)?[k]:[]),hits);
    for(const [k,w] of t.events.entries()){
      w.exposed=hits.includes(k);
      if(w.realized)assert(w.exposed);
    }
  }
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
        if(!rec.methods.length)continue;
        cases.push(...addCase(Chess,g,side(g),packed,rec,queries,masks[pos-1]).map(c=>({...c,gameId:pos-1})));
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(pos,pool.length);
  return {queries,cases};
}
