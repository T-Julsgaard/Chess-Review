import assert from 'node:assert/strict';
import test from 'node:test';
import {gzipSync} from 'node:zlib';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {each,index,percentile} from '../E371-comparable-loss/loss.mjs';
import {report} from '../E377-broad-tails/metrics.mjs';
import {command,verifyPeers,paired} from './proof.mjs';
import {assess,bin,bins,distribution,lookup,record} from './peers.mjs';
import {compare,evidence,asPlayers,screen} from './effects.mjs';

const item=v=>v===null?null:{o:10,c:.5,l:3,v};
const side=(v,veto=false)=>({wdl:{point:item(v)},curve:{point:item(v)},severe:veto,lostMate:false,veto});
const cell=(k,v,n=200)=>Array.from({length:3*n},()=>({bin:k,wdl:v,curve:v}));
const ref=index(cell('beginner',.3).map(g=>({wdl:item(g.wdl),curve:item(g.curve)})));
const model=lookup([...cell('beginner',.3),...cell('midLow',.1),...cell('midHigh',.2),...cell('upper',.5)]);

test('reference and query bins are pregame-specific and do not accept missing ratings',()=>{
  assert.deepEqual([799,999,1000,1399,1400,1799,1800,2499].map(bin),bins.flatMap(x=>[x,x]));
  for(const y of [0,null,2500,NaN])assert.equal(bin(y),null);
  assert.deepEqual(record(side(.2),1400),{bin:'midHigh',wdl:.2,curve:.2});
  const x=assess(side(.2),null,999,ref,model.pools);
  assert.equal(x.peer.raw,null);assert.equal(x.intersection.raw,null);
  assert.equal(x.legacy.raw,1);
});
test('one player has one unit per eligible cell and scale, even across a boundary',()=>{
  const rows=[];
  for(let i=0;i<200;i++){
    rows.push({bin:'beginner',wdl:i<100?.4:0,curve:0},
      {bin:'beginner',wdl:i<100?null:0,curve:null},
      {bin:'midLow',wdl:.2,curve:i?0:null});
  }
  const {pools,support}=lookup(rows);
  assert.equal(support.beginner.wdl.games,300);
  assert.equal(support.beginner.wdl.accounts,200);
  assert.equal(pools.beginner.wdl.percentile(.2),.5);
  assert.equal(pools.midLow.wdl.percentile(.2),.5);
  assert.equal(pools.midLow.curve.percentile(.2),null);
  assert.equal(pools.broad.wdl.percentile(.2),(3/4+1/6)/2);
  assert.throws(()=>lookup(rows.slice(1)));
});
test('integer weights reproduce direct equal-player midranks including tolerance ties',()=>{
  const rows=cell('upper',.2,400);
  for(const [i,g] of rows.entries())g.wdl=i%10===8?null:(i%71)/100;
  const ref=index(rows.map(g=>({wdl:item(g.wdl),curve:item(g.curve)})));
  const dist=distribution(rows,'broad','wdl');
  for(const v of [0,.205,.41,.42-1e-12,.42+1e-12,.42+2e-12,1]){
    assert(Math.abs(dist.percentile(v)-percentile(item(v),ref.wdl).unmatched)<1e-12);
  }
});
test('adjacent boundaries can flip signs, legacy and broad stay constant, no intersection override',()=>{
  const a=assess(side(.2),999,999,ref,model.pools);
  const b=assess(side(.2),1000,999,ref,model.pools);
  assert.equal(a.peer.raw,1);assert.equal(b.peer.raw,-1);
  assert.equal(b.fixed.raw,1);assert.equal(b.intersection.raw,0);
  assert.equal(a.broad.raw,b.broad.raw);
  assert.deepEqual(a.legacy,b.legacy);
  assert.deepEqual(a.edges[0],{left:1,right:-1,local:true});
  assert.equal(a.edges[1].local,false);
  const veto=assess(side(.2,true),999,999,ref,model.pools);
  assert.equal(veto.peer.raw,0);assert(veto.peer.vetoed);
  assert.equal(assess(side(null),999,999,ref,model.pools).peer.raw,null);
});
const g=(a,b,n)=> {
  const score=raw=>({raw,rounded:raw,vetoed:false});
  return {legacy:{...score(a),severe:false,lostMate:false,result:1,
    tactics:{n:20,adverse:n,rate:n/20,realized:0,offered:0,missed:0,mate:0}},
    peer:score(b),fixed:score(a),broad:score(a),intersection:score(b===null?null:a===b?a:0),
    edges:[0,1,2].map(i=>({left:a,right:b,local:!i}))};
};
const triple=(a,b,c,d)=>[g(a,b,0),g(c,d,4),g(0,0,1)];
test('new events cannot inflate retention and unsupported events are counted as lost',()=>{
  const x=evidence(triple(1,null,1,-1));
  assert.equal(x['kept.all.cleanerHigh'],0);assert.equal(x['missing.all.cleanerHigh'],1);
  assert.equal(x['withdrawn.all.cleanerHigh'],0);
  assert.equal(x['withdrawn.all.otherHigh'],1);
  assert.equal(x['new.exceptional.otherLow'],1);assert.equal(x['kept.exceptional.otherLow'],0);
  assert.equal(x['vs.legacy.all.net'],.5);
  assert.equal(x['edge1000.local.flip'],1);
  assert.equal(x['edge1400.local'],0);
  assert.equal(x.fixedChange,2);
});
test('paired changes preserve raw and weighted counts and whole-player limits',()=>{
  const players=Array.from({length:100},(_,i)=>({y:700,stratum:'below',weight:1,
    games:triple(1,i%2?1:0,-1,-1)}));
  players.push({y:1200,stratum:'midLow',weight:3,games:triple(-1,1,-1,-1)});
  const a=compare(players,'june'),b=report(asPlayers(players,'peer'),'june');
  assert.equal(a.under2000.metrics['peer.all.net'].rate,b.groups.under2000.metrics['all.net'].rate);
  assert.equal(a.under2000.metrics['vs.legacy.all.net'].weightedN,-22);
  assert.equal(a.below.metrics['kept.all.cleanerHigh'].rate,.5);
  assert(a.below.metrics['kept.all.cleanerHigh'].ci[0]<.45);
  assert.equal(a.below.metrics['kept.all.otherLow'].ci,null);
  assert.equal(a.high.metrics['legacy.all.net'].rate,null);
  assert.equal(a.upper.metrics['kept.all.otherHigh'].ci,null);
  const jul=compare([...players.slice(0,100),{...players[0],weight:0}],'july');
  assert.equal(jul.expanded.players,101);assert.equal(jul.below.players,100);
});
test('June feasibility stops on inadequate reference support, July additionally checks retention and harm',()=>{
  const r={screen:{checks:{net:true}}};
  const m=each(['under2000','below','lower','midLow','midHigh'],()=>({metrics:{
    'vs.legacy.supported':{players:40,rate:-.03},
    'kept.all.cleanerHigh':{players:40,rate:.9},'kept.all.otherLow':{players:40,rate:.9},
    'vs.legacy.all.net':{players:40,rate:-.02},'vs.legacy.lowTwice':{players:40,rate:.02}
  }}));
  const s=structuredClone(model.support);
  assert(screen(r,m,s,'june').pass);assert(screen(r,m,s,'july').pass);
  s.beginner.curve.accounts=199;assert(!screen(r,m,s,'june').pass);
  s.beginner.curve.accounts=200;r.screen.checks.net=null;assert(!screen(r,m,s,'june').pass);
  r.screen.checks.net=true;
  m.midHigh.metrics['vs.legacy.lowTwice'].rate=.021;
  m.under2000.metrics['kept.all.otherLow'].rate=.89;
  m.lower.metrics['vs.legacy.supported'].rate=-.031;
  m.midLow.metrics['vs.legacy.all.net'].players=39;
  const check=screen(r,m,s,'july');
  assert(!check.pass);assert.equal(check.failed.length,3);assert.equal(check.unresolved.length,1);
});
test('local peer archive must reproduce both committed compression proofs',()=>{
  const data=Buffer.from(JSON.stringify(Array(30000).fill(null))),bytes=gzipSync(data);
  const entry={bytes:bytes.length,sha256:hash(bytes),uncompressedSha256:hash(data)};
  assert.equal(verifyPeers(bytes,bytes,entry).length,30000);
  assert.throws(()=>verifyPeers(bytes,data,entry));
  assert.throws(()=>verifyPeers(bytes,bytes,{...entry,uncompressedSha256:'wrong'}));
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
