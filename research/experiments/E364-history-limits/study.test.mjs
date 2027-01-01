import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E297-longer-history/metrics.mjs';
import {report as parent} from '../E361-six-games/effects.mjs';
import {oracle,effect,blocks,shared} from './limits.mjs';
import {paired,report,parity} from './metrics.mjs';
import {decodeScores,pairedRuns,validate,coverageHeader} from './proof.mjs';

test('reconstruction preserves separate dense and focal coverage before the complete report',()=>{
  const first={done:6645,plies:426536},last={done:6645,plies:211776};
  const coverage=coverageHeader(first,last);
  assert.deepEqual(coverage,{first:{games:6645,decisions:422086,checked:45},
    last:{games:6645,decisions:211776,checked:0}});
  const report={groups:{test:1},screen:{status:'synthetic'}};
  assert.notEqual(digest({coverage,...report}),digest(report));
  assert.throws(()=>coverageHeader({...first,plies:422086},last));
  assert.throws(()=>coverageHeader(first,{...last,done:6644}));
});

const near=(x,y)=>assert(Math.abs(x-y)<1e-8);
const seq=(a,b)=>[a,a,a,b,b,b];
const row=(a,l,y,later=y)=>({fold:0,general:true,ratings:seq(y,later),
  direct:seq(a,l),shipped:seq(a+25,l-50),base:seq(a+75,l-15)});

test('Projection reaches both optima and respects equality and clipping for both directions',()=>{
  const ends=[-1,0,24,25,575,776,800,824,825,826,850,875,4975,5001];
  for(const a of ends)for(const l of ends)for(const y of [10,775,800,820,825,875,1100]){
    const {p,guarded,visible}=oracle(a,l,y);
    for(const v of [p,guarded,visible]){
      assert(v>=Math.min(a,l)&&v<=Math.max(a,l));
      if(a<=y)assert(v>=a);
      if(a>=y)assert(v<=a);
      if(display(a)<=display(y))assert(display(v)>=display(a));
      if(display(a)>=display(y))assert(display(v)<=display(a));
    }
    for(let i=0;i<=32;i++){
      const v=a+(l-a)*(i/32);
      assert(Math.abs(p-y)<=Math.abs(v-y));
      assert(Math.abs(display(p)-y)<=Math.abs(display(v)-y));
    }
    assert(visible===a||display(visible)!==display(a));
  }
  assert.deepEqual(oracle(1024,700,1001),{p:1001,guarded:1024,visible:1024});
  assert.deepEqual(oracle(976,1111,980),{p:980,guarded:976,visible:976});
  assert.deepEqual(oracle(1040,1030,980),{p:1030,guarded:1030,visible:1040});
});

test('One common weight has asymmetric open and closed display boundaries',()=>{
  const d={a:800,l:750,y:850},u={a:800,l:850,y:750};
  const down=shared([d]),up=shared([u]),both=shared([d,u]);
  assert.equal(down.rawDown,1);assert.equal(up.rawUp,1);assert(!both.rawPositive);
  assert.deepEqual(down.displayed.both,{upper:.5,inclusive:true,positive:true,halfAllowed:true,fullAllowed:false});
  assert.deepEqual(up.displayed.both,{upper:.5,inclusive:false,positive:true,halfAllowed:false,fullAllowed:false});
  assert.deepEqual(both.displayed.both,up.displayed.both);
  assert(!shared([{a:825,l:700,y:850}]).displayed.both.positive);
  assert(shared([{a:800,l:775,y:800}]).displayed.both.fullAllowed);
  const x=shared([{a:800,l:825,y:800}]).displayed.both;
  assert.equal(x.upper,1);assert(!x.inclusive&&!x.fullAllowed);
  assert(shared([{a:-1,l:-600,y:800},{a:5000,l:5300,y:800}]).displayed.both.fullAllowed);
  assert.equal(shared([]),null);
});

test('Exact rational comparison distinguishes adjacent thresholds despite decimal proximity',()=>{
  const above=shared([{a:800,l:850-1e-13,y:700}]).displayed.up;
  const below=shared([{a:800,l:850+1e-13,y:700}]).displayed.up;
  assert(above.halfAllowed&&!below.halfAllowed);
  const tied=shared([{a:1100,l:1000,y:1200},{a:800,l:900,y:700}]).displayed.both;
  assert.equal(tied.upper,.25);assert(!tied.inclusive);
});

test('Six-game gain separates opposing errors, drift and grid order, including a floating boundary',()=>{
  const c=blocks(seq(800,1200),1000,1200);
  assert.equal(c.raw.original.gain,200);
  assert.equal(c.raw.original.firstTerm,0);
  assert.equal(c.raw.original.cancellation,200);
  assert.equal(c.raw.later.cancellation,0);
  assert.equal(c.raw.deltaCeiling,200);
  const m=blocks(seq(824,850),830,830).shown.original;
  assert.equal(m.gain,10);assert.equal(m.firstTerm,5);assert.equal(m.cancellation,20);assert.equal(m.rounding,-15);
  const b=effect(800,850,825-1e-13,850,true);
  assert.equal(b.residual,-50);assert.equal(b.boundary,true);
  const p=blocks(seq(1200,1400),1000,950);
  assert(p.raw.original.highBoth&&p.raw.original.wrongRaise&&p.shown.original.hurt100);
  assert.equal(p.raw.original.ceiling,0);
});

test('Paired resampling reproduces E297 and leaves degenerate event intervals undefined',()=>{
  const a=[1,4,0,5,-4,11];
  const r=paired(a,{x:v=>v,twice:v=>2*v,none:()=>false});
  const old=interval(a);
  assert.equal(r.x.mean,old.gain);assert.equal(r.x.lower,old.lower);assert.equal(r.x.upper,old.upper);
  near(r.twice.upper,2*r.x.upper);
  assert.equal(r.none.lower,null);assert.equal(r.none.mean,0);
  assert.equal(paired([],{v:x=>x}).v.mean,null);
});

test('Diagnostic reconstructs E361 native estimates, counts and intervals on synthetic players',()=>{
  const rows=[row(800,1200,1000),row(700,300,800,700),row(820,1200,814,890),
    row(1100,1150,1234),row(1490,1440,1460),row(2000,1580,1900),{...row(1200,600,700),general:false}];
  const r=report(rows);
  parity(r,parent(rows));
  assert.equal(r.methods.direct.groups.general.n,6);
  assert.equal(r.methods.direct.groups.below.n,1);
  assert.equal(r.conclusion.enough,false);
  assert.equal(r.conclusion.constantPositiveViolatesLowerGuard,true);
  assert.equal(r.methods.direct.groups.belowGeneral.raw.original.gain,null);
});

test('Cached predictions require valid header, byte and decoded digests',()=>{
  const list=[row(750,990,860)],cache=gzipSync(JSON.stringify(list));
  assert.deepEqual(decodeScores(cache,hash(cache),digest(list)),list);
  const invalid=Buffer.from(cache);invalid[0]=0;
  assert.throws(()=>decodeScores(invalid,hash(invalid),digest(list)));
  assert.throws(()=>decodeScores(cache,digest(list),digest(list)));
  assert.throws(()=>decodeScores(cache,hash(cache),hash(cache)));
});

test('Reject mixed parent stages and changed held-out predictions despite a rewritten top-level digest',()=>{
  const sha='1'.repeat(64),revision='2'.repeat(40);
  const rows=Array.from({length:2215},(_,i)=>({...row(760,990,800),fold:i%5,general:i<1500}));
  const folds=[4,0,1,2,3].map(fold=>({fold,train:10632,held:443,general:300,
    training:sha,model:sha,predictions:digest(rows.filter(r=>r.fold===fold))}));
  const make=stage=>({stage,revision,workers:1,seed:297,bootstrap:20000,task:'train',
    role:'exposed D017 development, original five folds',receipt:sha,
    command:'node --max-old-space-size=6144 research/experiments/E361-six-games/study.mjs '+stage+' '+revision,
    scoreCache:sha,result:sha,direct:sha,dataset:sha,membership:sha,firstMembership:sha,lastMembership:sha,
    firstCollection:sha,lastCollection:sha,node:'node',arch:'arch',platform:'platform',cpu:'cpu',
    proof:{features:sha,scores:digest(rows),folds}});
  const a=make('main'),b=make('replay');
  pairedRuns(a,b,sha);validate(rows,a);
  assert.throws(()=>pairedRuns(a,{...b,cpu:'other'},sha));
  assert.throws(()=>pairedRuns(a,b,'2'.repeat(64)));
  rows[24].direct[4]++;
  assert.throws(()=>validate(rows,make('main')));
});
