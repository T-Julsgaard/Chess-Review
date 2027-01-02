import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {pinned} from '../E284-high-ratings/source.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {band} from '../E473-mate-consequences/panel.mjs';

const curve=s=>expectedPoints(s,{slopePerPawn:.5});
export function warning(best,played){
  const a=engineExpectedPoints(best),b=engineExpectedPoints(played);
  const x=curve(best),y=curve(played);
  return {immediate:played.mate===-1&&best.mate!==-1,
    delayed:played.mate===-1&&best.mate< -1,
    forced:played.mate<0&&!(best.mate<0),miss:best.mate===1&&!(played.mate>0),
    drop:a>=.35&&b<=.10,best:a,played:b,curveBest:x,curvePlayed:y,
    bestMate:best.mate??0,playedMate:played.mate??0};
}

export function allows(b,m){
  b._makeMove(m);
  try{
    return b._moves().some(reply=>{
      b._makeMove(reply);
      try{return b.isCheckmate();}finally{b._undoMove();}
    });
  }finally{b._undoMove();}
}

export function scan(Chess,line,color,packed,quality){
  assert.equal(packed.length,line.length);
  const b=new Chess(),events=[],roots=[];
  for(const [ply,u] of line.entries()){
    const moves=b._moves(),m=moves.find(t=>uci(t)===u);
    assert(m);
    if(b.turn()===color&&moves.length>1){
      const scores=packed[ply].map(decode);
      assert.equal(scores.at(-1).bestmove,u);
      assert.equal(scores.length,scores[0].bestmove===u?1:2);
      const best=moves.find(t=>uci(t)===scores[0].bestmove);
      assert(best);
      const w=warning(scores[0].score,scores.at(-1).score);
      // The prediction has no access to the board verification or actual reply.
      if(w.immediate){
        assert(allows(b,m));assert(!allows(b,best));
      }
      roots.push({ply,legal:moves.length});
      events.push(w);
    }else assert.equal(packed[ply],null);
    b._makeMove(m);
  }
  const obs=decisions(packed,roots,line,quality);
  for(const [i,t] of obs.entries()){
    const w=events[i];
    assert.equal(t.ply,roots[i].ply+1);assert.equal(t.bestExpected,w.best);assert.equal(t.played,w.played);
    w.quality=t.quality;w.top=t.top;
  }
  return {roots,events};
}

export function align(roots,events,incidents,realized){
  const seen=new Set();
  for(const e of incidents){
    const j=e.decision-1,w=events[j];
    assert(!seen.has(j));seen.add(j);
    assert.equal(roots[j].ply,e.ply);
    assert.equal(w.bestMate===1,e.bestMateOne);assert.equal(w.playedMate===-1,e.playedMatedOne);
    w.offered=!!e.offered;w.missed=!!e.missed;w.taken=e.reply==='mated';
  }
  for(const [i,w] of events.entries()){
    if(w.immediate)assert(w.offered);
    if(realized?.[i].realized)w.realized=true;
  }
}

function flagged(record){
  if(record.old===1)return true;
  return Object.values(record.switches).some(({combined:g})=>g.baseline||g.chrono||g.balanced);
}

function recover(Chess,g,packed,color,quality,record,d){
  const {roots,events}=scan(Chess,g.moves,color,packed,quality);
  assert.equal(roots.length,g.decisionCounts[color]);
  assert.equal(record.n,events.length);
  assert.deepEqual(events.map(w=>[w.best,w.quality]),record.quality);
  assert.deepEqual(d.corrected,record.risk);
  let realized;
  if(flagged(record)&&record.risk.realized){
    const {events:details,...tactics}=audit(Chess,g.moves,color);
    assert.deepEqual(tactics,record.tactics);
    realized=details;
  }
  align(roots,events,d.incidents,realized);
  if(flagged(record))assert.equal(events.filter(w=>w.realized).length,record.risk.realized);
  assert.equal(events.filter(w=>w.offered).length,record.risk.offered);
  assert.equal(events.some(w=>w.taken),record.taken);
  const {old,type,unsupported,risk,status,taken,unproved,allProved,switches}=record;
  return {old,type,unsupported,risk,status,taken,unproved,allProved,switches,
    indexed:flagged(record)||!risk.realized,events};
}

export async function collect(rows,facts,parent,data,verifyArtifact){
  const root='research/datasets/D025-population-histories';
  const manifest=await read(root+'/manifest.json'),inventory=await read(root+'/scores.json');
  assert.equal(hash(json(manifest)),parent.dataset);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.equal(inventory.stage,'collection');
  assert.equal(inventory.binding.dataset,parent.dataset);
  assert.equal(inventory.id,digest(inventory.binding));assert.equal(inventory.id,parent.collection);
  assert.deepEqual(inventory.binding.protocols,await configs());
  assert.equal(parent.protocols,hash(json(inventory.binding.protocols)));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side,rating,validate}=await import('../E325-population-histories/panel.mjs');
  const calibration=await read('data/calibration.json');
  const get=async(path,entry)=>{
    assert.equal(parent.artifacts[path],entry.sha256);
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  };
  const keys=[],diagnostics=[];
  let pos=0,processed=0;
  for(const role of ['fit','cal']){
    const prefix=root+'/'+role,sf=prefix+'-nodes19.json.gz';
    const games=await get(prefix+'.json.gz',manifest.files[role]);
    const scores=await get(sf,inventory.files[sf]);
    assert.equal(games.length,scores.length);
    assert.equal(games.length,manifest.files[role].games);
    const before=Date.now();
    for(let i=0;i<games.length;i+=3){
      const triple=games.slice(i,i+3);
      validate(triple);
      const sample=role==='cal'?'cal':triple[0].sample==='general'?'general':'supplement';
      const y=rating(triple[0]),p=y<1800?rows[pos]:null;
      if(p){
        assert.equal(p.sample,sample);
        assert.equal(p.pool,sample==='general'?parseInt(hash('E443:'+triple[0].focal).slice(0,8),16)%5:5);
      }
      const checked=[];
      for(const [j,g] of triple.entries()){
        const [key,packed]=scores[i+j],d=facts[keys.length];
        keys.push(hash(json(g)));
        assert.equal(g.role,role);assert.equal(key,digest(g));
        assert.equal(d.sample,sample);assert.equal(d.yBand,band(y));
        if(!p)continue;
        const record=p.games[j];
        assert.equal(record.y,rating(g));assert.equal(record.start,y);
        checked.push(recover(Chess,g,packed,side(g),calibration.quality,record,d));
        if(++processed===60){
          const seconds=(Date.now()-before)*29385/60000;
          console.log('pilot seconds',Math.round(seconds));assert(seconds<3200);
        }
      }
      if(p){
        const {weight,stratum,band,pool}=p;
        diagnostics.push({sample,weight,stratum,band,pool,games:checked});pos++;
      }
      if((i+3)%6000===0)console.log('verified histories',pos);
    }
  }
  assert.equal(pos,rows.length);assert.equal(processed,29385);
  assert.equal(hash(json(keys)),parent.membership);assert.equal(keys.length,facts.length);
  return diagnostics;
}
