import assert from 'node:assert/strict';
import test from 'node:test';
import {gzipSync} from 'node:zlib';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {command,verifyReference,paired} from './proof.mjs';
import {describe,evidence,report,screen,status} from './metrics.mjs';

const item=v=>({o:20,l:3,c:1,v});
function sample(p,opts={}){
  const x={severe:false,lostMate:false,veto:false,wdl:{point:item(.2)},curve:{point:item(.2)},...opts};
  const pool=Array.from({length:200},(_,i)=>[item(i<p?.3:.1)]);
  return describe(x,{wdl:pool,curve:pool});
}
const game=(raw,adverse=0,rounded=raw,extra={})=>({raw,rounded,severe:false,lostMate:false,vetoed:false,
  tactics:{n:20,rate:adverse/20,adverse,realized:0,mate:0,missed:0,offered:0,...extra},result:1});
const player=(y,stratum,weight,a,b,c)=>({y,stratum,weight,games:[game(a),game(b,4),game(c,1)]});

test('raw thresholds govern, rounding sensitivity leaves veto and missing support intact',()=>{
  assert.equal(sample(180).raw,1);
  assert.equal(sample(179).raw,0);assert.equal(sample(179).rounded,1);
  assert.equal(sample(179,{veto:true}).rounded,0);
  assert.equal(sample(182,{veto:true,lostMate:true}).vetoed,true);
  assert.equal(sample(20).raw,-1);
  assert.equal(sample(21).raw,0);
  assert.equal(sample(200,{curve:{point:null}}).raw,null);
  assert.deepEqual(sample(165),sample(165,{rating:2450,result:0}));
});
test('opposite directions are counted separately even when both games receive a low flag',()=>{
  const x=evidence([game(-1),game(-1,4),game(-1,1)]);
  assert.equal(x['exceptional.cleanerLow'],1);
  assert.equal(x['exceptional.otherLow'],1);
  assert.equal(x['all.wrong'],1);
  assert.equal(x['all.netLow'],0);assert.equal(x['all.net'],0);
  assert.equal(x.lowTwice,1);assert.equal(x.lowThrice,1);
  assert.equal(x.cleanConflict,1);
});
test('partial support gives one observed event and no credit for the missing game',()=>{
  const x=evidence([game(null),game(-1,4),game(null,1)]);
  assert.equal(x['all.missing'],1);assert.equal(x['all.complete'],0);
  assert.equal(x['all.net'],.5);assert.equal(x['all.completeNet'],0);
  assert.equal(x.unsupportedTwice,1);assert.equal(x.unsupportedThrice,0);
  assert.equal(x.cleanMissing,1);assert.equal(x.cleanConflict,0);
  assert.equal(x.central,0);
});
test('audit selection ignores scores, rounded change and risk probes are separate',()=>{
  const x=evidence([game(0,0,1),game(1,4,1,{missed:1,realized:1}),game(0,1)]);
  assert.equal(x['all.netHigh'],-1);
  assert.equal(x['all.highChange'],1);assert.equal(x['all.netChange'],.5);
  assert.equal(x['same.pairs'],1);
  assert.equal(x['exceptional.otherHigh'],1);
  assert.equal(x.mateConflict,1);assert.equal(x.materialConflict,1);
  assert.equal(x.adverseConflict,1);
  const none=evidence([game(1),game(-1),game(0)]);
  assert.equal(none['all.pairs'],0);assert.equal(none['all.missing'],0);
});
test('June inverse inclusion weights restore the combined denominator while preserving raw counts',()=>{
  const rows=[player(745,'below',1,1,-1,0),player(1250,'midLow',4,-1,1,1),
    player(1900,'upper',2,1,-1,1),player(2000,'upper',2,null,0,0)];
  const r=report(rows,'june');
  assert.equal(r.groups.general.weight,9);
  const g=r.groups.under2000.metrics;
  assert.equal(g['all.net'].d,3);
  assert.equal(g['all.net'].n,1);
  assert.equal(g['all.net'].weightedN,-1);
  assert.equal(g['all.net'].rate,-1/7);
  assert.equal(g['all.net'].effective,49/21);
  assert.equal(g['all.net'].ci,null);
  assert.equal(r.groups.upper.players,1);
  assert.equal(r.groups.high.players,1);
  assert.equal(r.groups.high.metrics.unsupported.rate,1/3);
  assert.equal(r.groups.midHigh.metrics.low.rate,null);
  assert(!r.screen.pass);
  assert.throws(()=>report([player(745,'below',0,1,-1,0)],'june'));
});
test('July extras never enter natural results, player resampling preserves three-game clustering',()=>{
  const rows=Array.from({length:80},(_,i)=>player(750,'below',1,...Array(3).fill(i%2?-1:1)));
  rows.push(player(750,'below',0,null,null,null));
  const result=report(rows,'july');
  assert.equal(result.groups.below.players,80);
  assert.equal(result.groups.expanded.players,81);
  assert.equal(result.groups.general.metrics.unsupported.n,0);
  assert.equal(result.groups.expanded.metrics.unsupportedThrice.n,1);
  assert.equal(result.groups.below.metrics.low.rate,.5);
  assert.deepEqual(result.groups.below.metrics.low.ci,result.groups.below.metrics.lowThrice.ci);
  assert(result.groups.below.metrics.low.ci[0]<.42);
  assert.equal(result.groups.below.metrics['all.net'].ci,null);
  assert.deepEqual(result,report(rows,'july'));
});
test('gates cannot hide a negative direction, excess beginner risk or insufficient support',()=>{
  const primary={supported:{rate:.70},low:{rate:.15},high:{rate:.03},'all.net':{rate:.1,ci:[.01,.2]},
    'exceptional.net':{rate:.2,ci:[.01,.4]},'exceptional.netHigh':{players:40,rate:.3},
    'exceptional.netLow':{players:40,rate:.1}};
  const beginner={'all.cleanerLow':{rate:.10,players:40},'all.otherHigh':{rate:.10,players:40}};
  const table={under2000:{metrics:primary},below:{metrics:beginner},lower:{metrics:structuredClone(beginner)}};
  assert(status(screen(table).checks).pass);assert(status(screen(table).beginner).pass);
  primary['exceptional.netLow'].rate=0;
  assert(!status(screen(table).checks).pass);
  beginner['all.otherHigh'].rate=.11;
  assert.deepEqual(status(screen(table).beginner).failed,['below.otherHigh']);
  beginner['all.cleanerLow'].players=39;
  assert.deepEqual(status(screen(table).beginner).unresolved,['below.cleanerLow']);
});
test('both local references must match each other and the exact signed-off parent bytes',()=>{
  const labels={membership:'a',sample:'b',collection:'c'};
  const rows={nodes19:Array(4500).fill(null),nodes18:Array(4500).fill(null)};
  const raw=Buffer.from(JSON.stringify({...labels,rows})),gz=gzipSync(raw);
  const reference={sha256:hash(gz),bytes:gz.length,uncompressedSha256:hash(raw)};
  const record={...labels,reference};
  assert.deepEqual(verifyReference(gz,Buffer.from(gz),record),rows.nodes19);
  assert.throws(()=>verifyReference(gz,raw,record));
  assert.throws(()=>verifyReference(gz,gz,{...record,sample:'other'}));
  assert.throws(()=>verifyReference(gz,gz,{...record,reference:{...reference,uncompressedSha256:'wrong'}}));
});
test('July admission rejects divergent June records, swapped stages, wrong purpose and payload drift',()=>{
  const revision='a'.repeat(40),task='train';
  const create=(stage,purpose=task)=>{
    const receipt=Buffer.from(json({purpose})),results=Buffer.from(json({ok:true}));
    const run=Buffer.from(json({stage,task,revision,command:command(task,stage,revision),
      durationMs:stage==='main'?7:9,result:hash(results),receipt:hash(receipt)}));
    return {receipt,results,run};
  };
  const a=create('main'),b=create('replay');
  assert(paired(a,b,revision,task).prior.ok);
  assert.throws(()=>paired(b,a,revision,task));
  assert.throws(()=>paired(a,create('replay','test'),revision,task));
  assert.throws(()=>paired(a,{...b,results:Buffer.from('{}')},revision,task));
  assert.throws(()=>paired(a,b,'b'.repeat(40),task));
});
