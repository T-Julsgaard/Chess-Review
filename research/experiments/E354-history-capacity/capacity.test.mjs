import test from 'node:test';
import assert from 'node:assert/strict';
import {cohort,screen,earliest,assign,capacity} from './capacity.mjs';

// Fabricated metadata and legal-eligibility stubs only. No actual games,
// identities, calibration files or engine outputs.
const day='2026.06.01';
const hour=i=>String(i).padStart(2,'0')+':00:00';
const baseline=(focal,role='fit',rating=725,weight=1,sample='general')=>[1,2,3].map(i=>({
  role,sample,weight,sourceMonth:'2026-06',timeControl:'180+2',focal,at:day+' '+hour(i),
  players:[{id:focal,rating},{id:focal+i,rating:rating+100}]
}));

function fixture(...players){
  const pool=cohort(players.flat()),seen=new Set();
  const blocked={blockedGame:id=>id==='used',
    blockedPlayer:id=>pool.has(id)||id==='previous'||id==='unscored'||id==='reserved'};
  function offer(a,b,i,{id=a+'-'+b+'-'+i,black=false,valid=true,rating=725,other=800,tags={},game={}}={}){
    const players=[{id:a,rating},{id:b,rating:other}];
    if(black)players.reverse();
    players[0].color='w';players[1].color='b';
    const g={id,date:day,timeControl:'180+2',players,...game};
    const t={UTCTime:hour(i),Termination:'Normal',...tags};
    screen(pool,blocked,seen,g,t,()=>valid?{id,players,decisionCounts:{w:12,b:25},locator:{sha256:'proof'}}:null);
  }
  return {pool,offer};
}

test('June roles, chronology, opponents, controls and grouping fail closed',()=>{
  const base=baseline('a');
  for(const changed of [{role:'test'},{sourceMonth:'2026-07'},{at:base[0].at},
    {players:base[0].players},{timeControl:'180+3'},{focal:'x'}]){
    assert.throws(()=>cohort([base[0],base[1],{...base[2],...changed}]));
  }
  assert.throws(()=>cohort([...base,...base]));
  assert.throws(()=>cohort(baseline('x','test')));
  assert.throws(()=>cohort(baseline('x','cal',643,1,'below')));
});

test('screen only admits later eligible games with fresh opponents and legal replay',()=>{
  const {pool,offer}=fixture(baseline('a'),baseline('b','cal'));
  offer('a','c',3);
  offer('a','c',4,{game:{timeControl:'180+0'}});
  offer('a','c',4,{tags:{Termination:'Time forfeit'}});
  offer('a','c',4,{tags:{BlackTitle:'BOT'}});
  offer('a','c',4,{rating:2500,other:2400});
  offer('a','c',4,{rating:700,other:901});
  offer('a','c',4,{id:'used'});
  for(const id of ['previous','unscored','reserved','b'])offer('a',id,4);
  offer('a','c',4,{valid:false});
  offer('a','d',4,{black:true,rating:2300,other:2499});
  offer('a','d',4,{black:true});
  assert.deepEqual(pool.get('a').count,{appearances:14,later:13,sameControl:12,
    eligible:8,newGame:7,freshOpponent:3,unique:2,legal:1});
  assert.equal(pool.get('b').count.freshOpponent,0);
  assert.equal(capacity(pool).coverage.fit.all.horizons[4].decisions,25);
});

test('exact independent feasibility handles tied timestamps and blocked opponents',()=>{
  const options=[['x',4],['y',4],['x',5],['z',6]].map(([other,at])=>({other,at}));
  assert.deepEqual(earliest(options,3,new Set()).map(v=>v.other),['y','x','z']);
  assert.deepEqual(earliest(options,3,new Set(['z'])),[]);
  assert.equal(earliest(options.slice(0,2),2,new Set()).length,0);
});

test('all small time/opponent grids agree with independent subset enumeration',()=>{
  const grid=Array.from({length:9},(_,i)=>({at:Math.floor(i/3),other:i%3}));
  for(let mask=0;mask<512;mask++){
    const options=grid.filter((_,i)=>mask&(1<<i));
    const max=[false,false,false,false];
    for(let sub=mask;sub;sub=(sub-1)&mask){
      const a=grid.filter((_,i)=>sub&(1<<i));
      if(a.length<=3&&new Set(a.map(x=>x.at)).size===a.length&&
        new Set(a.map(x=>x.other)).size===a.length)max[a.length]=true;
    }
    for(const n of [1,2,3])assert.equal(earliest(options,n,new Set()).length===n,max[n]);
  }
});

test('prefer complete histories, then assign nested prefixes without sharing across roles',()=>{
  const {pool,offer}=fixture(baseline('a'),baseline('b','cal'));
  offer('b','x',4);
  offer('b','v',5);
  offer('a','z',6);
  offer('a','x',4);
  offer('a','y',5);
  offer('a','z',7);
  const a=capacity(pool);
  const b=capacity(new Map([...pool.entries()].reverse()));
  assert.deepEqual(a,b);
  assert.equal(a.coverage.fit.below.horizons[6].extraGames,3);
  assert.equal(a.coverage.cal.below.horizons[5].lost.assigned,1);
  assert.equal(a.coverage.cal.below.horizons[4].stages.assigned,1);
  assert.equal(a.coverage.cal.high.horizons[4].rate,null);
  assert(a.thresholds[6].assigned.includes('below'));
});

test('independent upper bound differs from realized allocation under a shared opponent',()=>{
  const {pool,offer}=fixture(baseline('a'),baseline('b','cal'));
  for(const id of ['a','b']){
    offer(id,'x',4);
    offer(id,id+'-one',5);
    offer(id,id+'-two',6);
  }
  const rows=assign(pool);
  assert.deepEqual(rows.map(r=>r.independent),[3,3]);
  assert.deepEqual(rows.map(r=>r.selected.length),[3,2]);
  assert.equal(new Set(rows.flatMap(r=>r.selected.map(v=>v.other))).size,5);
});

test('weighted rates, supplements, starting bands and label independence',()=>{
  const {pool,offer}=fixture(baseline('a','cal',1050,3),baseline('b','cal',2050,1),
    baseline('c','fit',888,1,'lower'));
  offer('a','x',4,{rating:1350,other:1550,game:{result:'0-1'}});
  offer('c','y',4,{rating:850,other:900});
  const v=capacity(pool);
  assert.equal(v.coverage.cal.all.horizons[4].rate,.5);
  assert.equal(v.coverage.cal.all.horizons[4].weightedRate,.75);
  assert.equal(v.coverage.cal.midLow.horizons[4].extraGames,1);
  assert.equal(v.coverage.fitSupplement.lower.horizons[4].rate,1);
  assert.equal(v.coverage.fitSupplement.lower.horizons[4].weightedRate,null);
  assert.equal(v.coverage.fitGeneral.all.players,0);
});
