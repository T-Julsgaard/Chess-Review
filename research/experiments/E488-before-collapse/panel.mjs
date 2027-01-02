import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,configs} from '../E282-rating-models/evidence.mjs';

import {band} from '../E473-mate-consequences/panel.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {decision} from '../E485-exposure-audit/combined.mjs';
import {addGame} from '../E486-whole-pair-audit/panel.mjs';
import {modes,qualify} from '../E487-before-mate/panel.mjs';

export const loss=w=>Math.min(w.best-w.played,w.curveBest-w.curvePlayed);
export const substantial=w=>loss(w)>=.10-1e-12;
export function keep(g,m){
  return Number(decision(g,m,'both')||qualify(g,m)&&!g.events.some(substantial));
}
export function identify(p,player,g,j){
  const gameId=player*3+j,old=g.old===1;
  const methods=modes.filter(m=>decision(g,m,'start'));
  const source=old?'old':methods[0];
  const target=p.sample!=='supplement'&&p.band==='lower'&&g.type==='split'&&p.pair?.[0]===g&&methods.includes('peers');
  const offer=g.events.some(w=>w.immediate);
  const restored=methods.filter(m=>qualify(g,m)&&!decision(g,m,'both'));
  const proposed=restored.filter(m=>keep(g,m));
  const affected=!!source&&offer;
  const eligible=!offer&&(old||!!(source&&decision(g,source,'both')));
  const delta=(m,sel)=>x=>sel(x,m)-decision(x,m,'both');
  const earlier=x=>decision(x,'peers','start')-decision(x,'peers','both');
  const regression=p.sample!=='supplement'&&p.pair?.[0]===g&&earlier(g)>earlier(p.pair[1]);
  const adverse=modes.filter(m=>p.sample!=='supplement'&&p.pair?.[1]===g&&
    delta(m,qualify)(g)>delta(m,qualify)(p.pair[0]));
  return {player,gameId,sample:p.sample,band:p.band,n:g.risk.n,source:source??null,
    target,affected,eligible,methods,restored,proposed,regression,adverse};
}

export function match(pool){
  const fixed=pool.filter(x=>x.target||x.affected);
  const used=new Set(fixed.map(t=>t.player)),out=fixed.slice();
  for(const a of fixed.filter(t=>t.affected)){
    const candidates=pool.filter(x=>x.eligible&&!used.has(x.player)&&x.source===a.source&&
      x.band===a.band&&x.sample===a.sample);
    const different=x=>Number(x.methods.join()!==a.methods.join());
    candidates.sort((c,d)=>different(c)-different(d)||Math.abs(c.n-a.n)-Math.abs(d.n-a.n)||c.gameId-d.gameId);
    if(!candidates.length)continue;
    const c=candidates[0];
    out.push({...c,control:true,matched:a.gameId});
    used.add(c.player);
  }
  return out;
}

export function select(rows){
  const pool=paired(rows).flatMap((p,i)=>p.games.map((g,j)=>identify(p,i,g,j)));
  const cases=match(pool);
  assert.equal(cases.filter(c=>c.target).length,12);
  assert.equal(cases.filter(c=>c.affected).length,11);
  assert.equal(cases.filter(c=>c.regression).length,2);
  for(const m of modes)assert.equal(cases.filter(c=>c.adverse.includes(m)).length,1);
  return cases;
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
  const cases=select(rows),keys=[],queries=[];
  const selected=new Map(cases.map(t=>[t.gameId,t]));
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
      const y=rating(triple[0]),id=y<1800?pos++:null;
      for(const [j,g] of triple.entries()){
        const [key,packed]=scores[i+j];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(key,digest(g));
        if(id===null)continue;
        const rec=selected.get(id*3+j);
        if(!rec)continue;
        assert.equal(rec.sample,role==='cal'?'cal':g.sample==='general'?'general':'supplement');
        assert.equal(rec.band,['below','lower','midLow','midHigh'][band(y)]);
        const t=rows[id].games[j],color=side(g);
        assert.equal(t.risk.n,g.decisionCounts[color]);assert.equal(t.risk.n,rec.n);
        rec.game=addGame(Chess,g.moves,color,packed,t,queries);
      }
    }
  }
  assert.equal(hash(json(keys)),parent.membership);assert.equal(pos,rows.length);
  assert(cases.every(c=>c.game?.length===c.n));
  return {queries,cases};
}
