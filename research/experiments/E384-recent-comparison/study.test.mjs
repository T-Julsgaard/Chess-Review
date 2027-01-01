import assert from 'node:assert/strict';
import test from 'node:test';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {chronology,game,compare,verdict,link} from './comparison.mjs';
import {report} from './metrics.mjs';
import {command,paired} from './proof.mjs';

const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const zero={score:{cp:0,wdl:[0,1000,0]}},loss={score:{mate:-2}};
function sample(n,incidents,off=0,skip=0){
  return game(list(n,i=>({ply:2*i,legal:2})),
    list(n,i=>i>=n-skip?[loss]:i>=off&&i<off+incidents?[zero,loss]:[zero]));
}
const scores=(a,b,c,off=0)=>[a,b,c].map(x=>sample(20,x,off));

test('strict recorded starts and matched opponents and clock',()=>{
  const games=list(3,i=>({focal:'x',id:'g'+i,sourceMonth:'2026-07',date:'2026.07.31',
    at:'2026.07.31 21:00:0'+i,timeControl:'60+0',players:[{id:'x'},{id:i}]}));
  chronology(games);
  for(const x of [{timeControl:'60+1'},{at:games[0].at},{at:'2026.07.31 24:00:00'},
    {date:'2026.07.30'},{id:games[0].id},{players:games[0].players}])
    assert.throws(()=>chronology([games[0],{...games[1],...x},games[2]]));
  assert.throws(()=>chronology([...games].reverse()));
});

test('both scales and both references are mandatory, with explicit abstention reasons',()=>{
  assert.equal(verdict([.05,.04999999999999]),'fewer');
  assert.equal(verdict([-.05,-.04999999999]),'weak');
  assert.equal(verdict([.05,0]),'tie');
  assert.equal(verdict([.05,0,-.01]),'mixed');
  assert.equal(compare([sample(12,1,0,3),sample(10,1),sample(10,0)]).current,'thin');
  assert.equal(compare([sample(10,1),sample(15,1),sample(15,0)]).current,'fewer');
  assert.equal(compare([sample(10,1),sample(15,1),sample(16,0)]).current,'imbalance');
  assert.equal(compare([sample(20,1,0,4),sample(20,1),sample(20,0)]).current,'imbalance');
  const wdl=game(list(20,i=>({ply:i,legal:3})),
    list(20,()=>[zero,{score:{cp:-10,wdl:[0,800,200]}}]));
  assert.equal(wdl.wdl.incidents,20);
  assert.equal(wdl.curve.incidents,0);
  assert.equal(compare([wdl,wdl,sample(20,0)]).current,'tie');
  const mixed=compare(scores(0,2,1));
  assert.equal(mixed.current,'mixed');
  assert.deepEqual(mixed.one,['more','fewer']);
  assert.deepEqual(mixed.pivotal,[]);
});

test('incident removal keeps denominators and game identity, evidence attaches separately',()=>{
  const games=scores(1,1,0),rev=compare(games);
  assert.deepEqual(rev.rotations,['tie','tie','fewer']);
  assert.deepEqual(rev.pivotal,[0,1]);
  assert.deepEqual(compare(scores(2,2,0)).pivotal,[]);
  assert.deepEqual(compare(scores(0,0,1)).pivotal,[2]);
  assert.deepEqual(compare(scores(0,0,2)).pivotal,[]);
  const risks=n=>list(3,i=>list(20,j=>i===n&&j===0));
  const evidence=link({nodes19:games},{nodes19:rev},risks(2),[1,1,1]);
  assert.equal(evidence.reviews.nodes19.current,'fewer');
  assert.equal(evidence.legal,'more');
  assert.equal(evidence.same,true);
  assert.deepEqual(evidence.adverse,[2]);
  assert.throws(()=>link({nodes19:games,nodes18:[sample(18,1),...games.slice(1)]},{},risks(1),[1,0,1]));
  assert.throws(()=>link({nodes19:games},{},[[],[],[]],[0,0,0]));
});

const cases={fewer:compare(scores(1,1,0)),more:compare(scores(0,0,1)),tie:compare(scores(0,0,0))};
const row=(a,b,legal=a,y=1200,general=true)=>({general,y,legal,adverse:[0,2],
  same:true,short:false,reviews:{...(a?{nodes18:cases[a]}:{}),nodes19:cases[b]}});

test('directional transfer includes abstentions, neutral rotation and exact game-ply localization',()=>{
  const p=row('fewer','fewer');
  p.reviews.nodes19=compare(scores(1,1,0,1));
  const r=report([p,row('fewer','tie'),row('tie','more'),row('fewer','more'),
    row('fewer','more','tie',250),row('fewer','more','tie',250,false),
    row('fewer','more','tie',2000)],'transfer');
  const a=r.groups.primary.nodes18.fewer;
  assert.equal(r.groups.primary.players,5);
  assert.equal(r.groups.general.players,6);
  assert.equal(r.groups.below.players,1);
  assert.equal(r.groups.expanded_below.players,2);
  assert.equal(r.groups.high.players,1);
  assert.equal(a.n,4);
  assert.equal(a.expected,4/15);
  assert.equal(a.observedMinusRotation,8/15);
  assert.equal(a.transfer.retention,.25);
  assert.equal(a.transfer.unconfirmed,1);
  assert.equal(a.transfer.opposite,2);
  assert.equal(a.transfer.sharedOverlap.pivotal.union,4);
  assert.equal(a.transfer.sharedOverlap.pivotal.both,0);
  assert.equal(a.sensitivity.legalOverlap.pivotal.both,4);
  assert.equal(r.intervals['nodes18.fewer.retention'].ci,null);
  assert.equal(r.screen.pass,false);
});

test('both signs and builds must pass, any reversal vetoes transfer, no degenerate limits',()=>{
  const input=['fewer','more'].flatMap(s=>[
    ...list(80,()=>row(s,s)),...list(10,()=>row(s,'tie')),...list(10,()=>row('tie',s))]);
  const a=report(input,'transfer');
  assert.equal(a.screen.pass,true);
  assert.deepEqual(a.intervals,report(input,'transfer').intervals);
  assert.equal(a.intervals['nodes18.fewer.net'].ci,null);
  const b=report([...input,row('more','fewer')],'transfer');
  assert.equal(b.screen.pass,false);
  assert(b.screen.failed.includes('nodes18.more.noFlips'));
  assert(b.screen.failed.includes('nodes19.fewer.noFlips'));
});

test('legal comparison needs directed support even if the net is positive',()=>{
  const input=['fewer','more'].flatMap(s=>[
    ...list(39,()=>row(null,s,s)),...list(11,()=>row(null,s,'tie'))]);
  const a=report(input,'legal');
  assert.equal(a.groups.primary.nodes19.fewer.legal.net,39/50);
  assert.equal(a.screen.pass,false);
  assert(a.screen.unresolved.includes('nodes19.fewer.directed'));
  assert.equal(report([...input,row(null,'fewer','more'),row(null,'more','fewer')],'legal').screen.pass,true);
});

test('proof binds role, command, metadata, input purpose and actual result bytes',()=>{
  const rev='a'.repeat(40);
  function exportRow(stage,meta={},purpose='test'){
    const receipt=Buffer.from(json({purpose})),results=Buffer.from(json({screen:{pass:true}}));
    const run=Buffer.from(json({stage,task:'transfer',revision:rev,command:command('transfer',stage,rev),
      receipt:hash(receipt),result:hash(results),observations:'same',...meta}));
    return {receipt,results,run};
  }
  const main=exportRow('main'),replay=exportRow('replay');
  assert.equal(paired(main,replay,rev,'transfer').prior.screen.pass,true);
  for(const row of [main,exportRow('replay',{command:'different'}),exportRow('replay',{observations:'different'}),
    exportRow('replay',{},'train'),{...replay,results:Buffer.from('{}')}])
    assert.throws(()=>paired(main,row,rev,'transfer'));
  assert.throws(()=>paired(main,replay,rev,'legal'));
});
