import test from 'node:test';
import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {evidence,external,exclusions} from './admission.mjs';

const forbid=()=>{throw Error('forbidden input');};
function model(k,base){
  return {source:'rich',names:[k],impute:{},initial:base,
    trees:[{name:k,cut:1,left:{value:-10},right:{value:20}}]};
}
const direct=model('feature',900),history=model('span',855);
const synthetic=()=>({single:[1,2,3].map(feature=>({feature})),plain:{span:0}});
const fixture=()=>({role:'fit',sample:'below',weight:1,y:755,gameY:[755,802,770],
  direct:[890,920,920],x:synthetic(),get P(){return forbid();},get q(){return forbid();}});

test('B replays every game and H sees only the plain triple',()=>{
  const x={...synthetic(),get y(){return forbid();},get sample(){return forbid();},
    get rich(){return forbid();},get P(){return forbid();},get direct(){return forbid();}};
  assert.deepEqual(external(x,direct,history),{B:910,H:845,observations:[890,920,920]});
  assert.deepEqual(evidence(fixture(),direct,history),{B:910,H:845,y:755,sample:'below'});
  const changed=fixture();
  changed.role='cal';changed.sample='general';changed.y=changed.gameY[0]=1760;changed.weight=6;
  assert.deepEqual(evidence(changed,direct,history),{B:910,H:845,y:1760,sample:'general'});
});

test('reject equal-average misalignments, swapped inputs, bad labels and role drift',()=>{
  for(const change of [
    r=>r.direct.reverse(),r=>{r.x.plain.span=Infinity;},
    r=>{r.x.single[0].y=5;},r=>{r.y++;},r=>{r.role='test';},
    r=>{r.gameY[0]=r.y=820;},r=>{r.weight=0;},r=>{r.role='cal';}
  ]){
    const row=fixture();change(row);
    assert.throws(()=>evidence(row,direct,history),assert.AssertionError);
  }
  assert.throws(()=>external(synthetic(),history,direct),assert.AssertionError);
});

const key=id=>hash('D025:'+id);
function identities(){
  const group=(id,n)=>Array.from({length:n},(_,i)=>({
    ...(n===6?{sourceMonth:'2026-06',fold:4}:{sourceMonth:'2026-08',role:'fit',sample:'lower',weight:1}),
    id:id+'g'+i,focal:id,players:[{id},{id:id+i}]
  }));
  return [{people:[key('new')],games:[key('game')]},group('old',6),group('extra',3)];
}

test('all earlier accounts and games including late opponents must be disjoint',()=>{
  assert.deepEqual(exclusions(...identities()),{reservedGames:1,reservedAccounts:1,
    priorGames:9,priorAccounts:11});
  for(const change of [
    ([r])=>r.people.push(key('old5')),([r])=>r.games.push(key('extrag0')),
    ([r])=>r.people.push(key('extra')),([r])=>r.people.push(key('new')),
    ([,a,b])=>{b[0].players[1].id=a[0].players[1].id;},
    ([,a])=>{a[2].fold=0;},([,,b])=>{b[0].role='cal';}
  ]){
    const cases=identities();change(cases);
    assert.throws(()=>exclusions(...cases),assert.AssertionError);
  }
});
