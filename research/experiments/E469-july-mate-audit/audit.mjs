import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {report} from '../E335-peer-confirmation/metrics.mjs';
import {edit,relation} from '../E467-mating-decision/mate.mjs';
import {verifyFinish} from '../E467-mating-decision/link.mjs';

export function flag(Chess,line,color,tactics,events){
  assert.equal(events.length,tactics.n);
  assert.equal(events.filter(e=>e.mate).length,tactics.mate);
  if(!tactics.mate)return 0;
  assert.equal(tactics.mate,1);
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
  throw Error('Missing final position');
}

export function table(histories,coverage){
  const t=report(histories);
  const paired=t.groups.under2000.all.actual.paired;
  const extra={againstShipped:paired.shipped.lower>0,againstFresh:paired.fresh.lower>0};
  return {coverage,...t,extra,pass:t.primary.decision==='follow up'&&Object.values(extra).every(Boolean)};
}

const band=y=>y<800?'generalBelow':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':y<2000?'upper':'high';
const cohorts=['all','same','exceptional','material','mate'];
const make=()=>({players:0,mates:0,corrected:0,affected:0,
  ...Object.fromEntries(cohorts.map(k=>[k,{neither:0,exit:0,entry:0,aligned:0,opposite:0,different:0}]))});

export function revise(rows,mask){
  assert.equal(mask.length,rows.length*3);
  const movement={};
  const revised=rows.map(({y,weight,games},i)=>{
    assert(weight===1||weight===0&&y<800);
    const flags=mask.slice(i*3,i*3+3);
    const next=games.map((g,j)=>edit(g,flags[j]));
    const a=pairIndices(games),b=pairIndices(next);
    assert.deepEqual(a.mate,b.mate);
    const keys=weight?['general',band(y)]:['supplement'];
    if(weight&&y<2000)keys.push('under2000');
    if(y<800)keys.push('below');
    for(const k of keys){
      const g=movement[k]??=make();
      g.players++;
      g.affected+=Number(flags.some(Boolean));
      g.corrected+=flags.reduce((s,v)=>s+v,0);
      g.mates+=games.reduce((s,v)=>s+v.tactics.mate,0);
      for(const c of cohorts)g[c][relation(a[c],b[c])]++;
    }
    return {y,weight,games:next};
  });
  return {movement,revised};
}

export function check(old,next,movement){
  assert.deepEqual(old.coverage,next.coverage);
  assert.deepEqual(Object.keys(old.groups),Object.keys(next.groups));
  for(const [key,g] of Object.entries(old.groups)){
    const h=next.groups[key],t=movement[key]??make();
    for(const k of ['players','complete','bins','mate']){
      assert(Object.hasOwn(g,k));
      assert.deepEqual(g[k],h[k],key+' '+k);
    }
    assert.equal(t.players,g.players.n);
    for(const k of cohorts){
      const v=t[k],both=v.aligned+v.opposite+v.different;
      assert.equal(both+v.exit,g[k].eligible.n);
      assert.equal(both+v.entry,h[k].eligible.n);
      assert.equal(both+v.entry+v.exit+v.neither,t.players);
    }
  }
}
