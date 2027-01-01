import test from 'node:test';
import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {report,replicate,wilson} from './metrics.mjs';
import {segment,admit,sequence,command,paired} from './proof.mjs';

const repeated=x=>[x,x,x];
const p=(headers,estimates,general=true)=>({general,games:headers.map((y,i)=>{
  const v=estimates[i];
  return {y,peers:v,moves:v,direct:v,rms:v,common:v!==null};
})});

test('three literal account matches and one repeated estimate are distinct events',()=>{
  const result=report([
    p([1500,1550,1600],[1500,1550,1600]),
    p([1400,1450,1500],repeated(1500)),
    p(repeated(1500),[1499,1498,1502]),
    p([1500,1600,1550],[1570,1350,1400])]);
  const {grid,raw,headers}=result.groups.under2000.peers;
  assert.equal(grid.constant,2);
  assert.deepEqual(grid.literal.cells,{both:1,matchedOnly:1,constantOnly:1,neither:1});
  assert.deepEqual(grid.literal.hist,[1,1,0,2]);
  assert.equal(grid.literal.alsoUnit,1);
  assert.equal(grid.literal.alsoRaw,1);
  assert.equal(grid.literal.varyingRaw,2);
  assert.equal(raw.constant,1);
  assert.equal(headers.changedBand.n,3);
  assert.equal(headers.constant.n,1);
  assert.equal(headers.changedBand.grid.literal.cells.both,0);
});

test('off-grid headers, exact raw equality, rounding boundaries and clamping',()=>{
  const x=report([p([1481,1502,1524],[1481,1502,1524]),
    p([1475,1500,1525],[1474.999,1475,1525]),
    p([1400,1401,1402],[-1,5001,1401.6])]).groups.under2000.moves;
  assert.equal(x.headers.withinBand.n,2);
  assert.equal(x.headers.changedBand.n,1);
  assert.equal(x.grid.literal.offGrid,0);
  assert.equal(x.grid.literal.games,1);
  assert.equal(x.grid.band.games,6);
  assert.equal(x.grid.band.all,1);
  assert.equal(x.raw.literal.games,4);
  assert.equal(x.unit.literal.games,6);
  assert.equal(x.clipped,2);
  assert.equal(x.grid.band.alsoUnit,1);
  assert.deepEqual(x.gridHeaderCount,[1,2,0,0]);
});

test('first rating determines membership and unsupported values never score',()=>{
  const a=p([799,905,905],[800,null,900]),b=p([1999,2001,2001],repeated(2000));
  const result=report([a,b,p(repeated(2000),repeated(2000)),p(repeated(700),repeated(700),false)]);
  const {under2000,general,expanded,upper,high}=result.groups;
  assert.equal(under2000.players,2);assert.equal(general.players,3);
  assert.equal(expanded.players,2);assert.equal(upper.players,1);assert.equal(high.players,1);
  assert.equal(under2000.direct.complete,1);assert.equal(under2000.direct.supported,5);
  assert.equal(under2000.direct.grid.band.games,5);
  assert.equal(under2000.direct.grid.band.all,1);
  assert.equal(result.paired.directVsMoves.complete,1);
  assert.throws(()=>report([p(repeated(1500),[1500,NaN,1500])]));
  assert.throws(()=>report([p(repeated(801),repeated(800),false)]));
});

test('E335 replication uses common actual/fixed coverage separately',()=>{
  const a=p(repeated(1300),repeated(1300)),b=p(repeated(1450),[1400,1450,1450]);
  b.games[1].common=false;
  b.games[0].rms=1450;
  const bin={n:6,supported:5,complete:3,actual:{methods:{
    shipped:{match:.8,identical:1},rms:{match:1,identical:1}}}};
  assert.equal(replicate([a.games,b.games],bin).rms.match,5);
  assert.equal(report([a,b]).groups.general.rms.grid.band.all,2);
  assert.throws(()=>replicate([a.games,b.games],{...bin,complete:6}));
  assert.throws(()=>replicate([a.games,b.games],{...bin,supported:6}));
});

test('matched-pair transitions use the joint denominator for each method family',()=>{
  const a=p(repeated(1100),[1000,1050,1100]),b=p(repeated(1500),repeated(1500));
  const c=p(repeated(1500),repeated(1500));
  for(const g of a.games)g.direct=1100;
  b.games[0].rms=1400;
  c.games[1].rms=null;c.games[1].common=false;
  const {paired}=report([a,b,c]);
  assert.equal(paired.directVsMoves.literal.added,1);
  assert.equal(paired.directVsMoves.complete,3);
  assert.equal(paired.rmsVsPeers.complete,2);
  assert.equal(paired.rmsVsPeers.band.removed,1);
  assert.equal(paired.rmsVsPeers.constant.removed,1);
});

test('zero observations and zero events have different uncertainty',()=>{
  assert.equal(wilson(0,0),null);
  const a=wilson(0,100),b=wilson(100,100);
  assert.equal(a.lower,0);assert(a.upper>.036&&a.upper<.038);
  assert.equal(b.upper,1);assert(Math.abs(1-b.lower-a.upper)<1e-12);
});

test('segments bind stage, offset, predecessor, contents and full segment size',()=>{
  const a=segment('main',null,0,['one']);
  assert.deepEqual(admit(a,'main',null,0,1),['one']);
  for(const args of [['replay',null,0,1],['main','other',0,1],['main',null,250,1],['main',null,0,2]])
    assert.throws(()=>admit(a,...args));
  a.payload.players[0]='changed';
  assert.throws(()=>admit(a,'main',null,0,1));
  assert.deepEqual(sequence(['000250','incomplete-'+'a'.repeat(36),'000000'],251),['000000','000250']);
  assert.throws(()=>sequence(['000250'],501));
  assert.throws(()=>sequence(['000000','000250'],250));
  assert.throws(()=>sequence(['000000','corrupt'],501));
});

test('a resumed replay must agree on observations, environment and results',()=>{
  const revision='a'.repeat(40);
  function fixture(stage,overrides={}){
    const receipt=Buffer.from(json({purpose:'test'})),results=Buffer.from(json({ok:true}));
    const run=Buffer.from(json({stage,task:'test',revision,command:command(stage,revision),resumed:stage==='main'?2:0,
      chain:hash(stage),observations:hash('rows'),result:hash(results),receipt:hash(receipt),...overrides}));
    return {receipt,results,run};
  }
  const main=fixture('main'),replay=fixture('replay');
  assert.equal(paired(main,replay,revision).observations,hash('rows'));
  for(const wrong of [main,fixture('replay',{observations:hash('changed')}),fixture('replay',{cpu:'other'}),
    fixture('replay',{revision:'b'.repeat(40)}),{...replay,results:Buffer.from('{}')}])
    assert.throws(()=>paired(main,wrong,revision));
});
