import assert from 'node:assert/strict';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {measure} from '../E313-narrow-peers/model.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';
import {game,forecast} from './model.mjs';
import {strength,performance} from './metrics.mjs';
import {packet} from './review.mjs';

export async function evaluate({task,Chess,games,entries,models,model,trained,save,meta,dir}){
  const paired=task==='D021',rows=[],groups=[];
  const peers=paired?await trained(dir('E313-narrow-peers')):null;
  const people=new Set();
  function evaluateSide(i,line){
    const g=games[i],{color,rating}=g.players.find(p=>p.id===g.focal);
    const [side]=game(Chess,line.moves,g.timeControl,entries[i][1].slice(0,line.moves.length),models,[color]);
    const values=forecast(model,side.rich);
    if(line.moves.length===g.moves.length)assert.equal(side.moves.length,g.decisionCounts[color]);
    if(!paired)return {rating,values,general:g.sample==='general'};
    const r=measure(side.moves,rating,peers,models.cal);
    const c=contextualRating(rating,r.q.five,side.moves.length,peers.five);
    assert.equal(c.rating,r.five.raw);
    Object.assign(values,{current:r.shipped.raw,hard:r.ending.raw,smaller:r.fiveSoft.raw,percentile:c.percentile});
    const {events,...tactics}=audit(Chess,line.moves,color);
    assert.equal(events.length,side.moves.length);
    return {i,line,values,rating,tactics,result:result(g)};
  }
  for(const [i,g] of games.entries()){
    const row=evaluateSide(i,{moves:g.moves,side:g.players.find(p=>p.id===g.focal).color});
    if(!paired||i%3===0){
      assert(!people.has(g.focal));people.add(g.focal);rows.push(row);
      if(paired)groups.push([]);
    }
    if(paired)groups.at(-1).push(row);
    if((i+1)%500===0)console.log('Scored',i+1);
  }
  assert.equal(people.size,{D019:3660,D020:1217,D021:720}[task]);
  const out=strength(task,rows);
  if(paired){
    const prev=dir('E314-fresh-800'),a=await read(prev+'/test.json'),before=await read(prev+'/results.json');
    assert.equal(a.result,hash(json(before)));assert.equal(a.receipt,meta.receipt);
    assert.equal(a.collection,meta.collection);assert.equal(a.membership,meta.membership);
    out.performance=performance(groups);
    for(const [name,ranks] of [['all',before.ranks.all],['exceptional',before.ranks.exceptional]]){
      const p=out.performance[name];
      assert.equal(p.n,ranks.n);
      for(const [k,old] of Object.entries({shipped:'moves',current:'shipped',hard:'ending',smaller:'fiveSoft',percentile:'percentile'})){
        assert.equal(p[k].wins,ranks[old].wins);assert.equal(p[k].ties,ranks[old].ties);
        if(name==='exceptional'){
          assert.equal(p[k].high,before.strong[old].cleanHigh);
          assert.equal(p[k].low,before.strong[old].worseLow);
        }
      }
    }
    const {summary,publicPacket,privatePredictions}=packet(Chess,groups,(r,line)=>evaluateSide(r.i,line));
    out.review=summary;meta.review={};
    for(const [k,obj] of Object.entries({publicPacket,privatePredictions})){
      const raw=json(obj);meta.review[k]=hash(raw);await save(k+'.json',raw);
    }
  }
  return out;
}
