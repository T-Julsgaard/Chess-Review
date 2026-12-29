import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rank,lookup,flag,compare,evaluate,interval} from './measure.mjs';

test('midranks, effective support, no extrapolated verdict for thin peers',()=>{
  const a=Array.from({length:40},(_,i)=>({rating:700,value:i%2}));
  assert.deepEqual(rank(a,0),{rank:.25,effective:40});
  assert.equal(rank(a,1).rank,.75);
  assert.equal(rank(a.slice(1,30),1).rank,null);
  assert.equal(rank([...a,{rating:2450,value:1}],1,2450).rank,null);
  assert.deepEqual([.2,.2001,.7999,.8].map(flag),[-1,0,0,1]);
});
test('a different account header can move only the peer rank',()=>{
  const row=(rating,value)=>{
    const x={quality:value,shipped:1000+value,strength:900+value};
    return {rating,sf18:x,sf19:x};
  };
  const lookupRank=lookup(Array.from({length:100},(_,i)=>i<50?row(700,-1):row(1800,0)));
  const a=lookupRank(row(700,-.5)),b=lookupRank(row(1800,-.5));
  assert.equal(a.sf18.moves,.5);assert.equal(a.sf19.moves,b.sf19.moves);
  assert.equal(a.sf19.e284,b.sf19.e284);assert.equal(a.sf19.current,b.sf19.current);
  assert(a.sf19.context>.99&&b.sf19.context<.01);
});
function pair(id){
  function side(win){
    const x={wdl:win?.05:.08,baseline:.5,current:.5,moves:win?.8:.2,context:win?.8:.2,
      e284:.5,effective:100,shipped:1200,strength:1200,contextRating:1200};
    return {rating:1200,sf19:{...x},sf18:{...x}};
  }
  return {id,band:'middle',win:side(true),loss:side(false)};
}
const sample=n=>Array.from({length:n},(_,i)=>pair(i));
test('only the opposite build assigns the aligned, similar and reverse groups',()=>{
  const rows=sample(52);
  rows[0].win.sf18.wdl=.2;rows[1].win.sf18.wdl=.08;
  rows[0].win.sf19.moves=.2;rows[0].loss.sf19.moves=.8;
  const [context,a,b]=evaluate(rows).main;
  assert.equal(a.primary.n,50);assert.equal(a.primary.gain,1);assert.equal(a.primary.lower,1);
  assert.equal(a.slices.reverse.proposed.reverseSeparated,1);assert.equal(a.slices.similar.n,1);
  assert.equal(b.primary.n,52);assert.equal(context.primary.n,50);
  assert.equal(a.groups.all.proposed.both,51);assert.deepEqual(a.failures,[]);
  assert.throws(()=>evaluate([pair(0),pair(0)]));
});
test('do not discard unsupported cases silently or declare a small sample conclusive',()=>{
  const rows=sample(50);
  for(const p of rows.slice(0,3))p.loss.sf19.baseline=null;
  const a=compare(rows,'sf19','baseline','context');
  assert.equal(a.primary.n,47);assert.equal(a.coverage,.94);
  assert(a.failures.includes('coverage'));assert(a.unresolved.includes('primary'));
});
test('wrong-way flags and ordering are guarded separately from the primary interval',()=>{
  const rows=sample(100);
  for(const p of rows){
    p.win.sf19.baseline=.6;
    if(p.id<11){p.win.sf19.context=.1;p.loss.sf19.context=.9}
  }
  const a=compare(rows,'sf19','baseline','context');
  assert(a.primary.lower>0);
  assert.deepEqual(a.failures,['winLow','lossHigh','order/all','order/middle']);
  assert.deepEqual(interval([0,0,0]),{gain:0,lower:0,upper:0});
  assert.deepEqual(interval([1,0,-1]),interval([1,0,-1]));
});
test('display rounding is distinct from raw error and a separated rank',()=>{
  const rows=sample(1);
  rows[0].win.sf19.shipped=1224;rows[0].loss.sf19.shipped=1175;
  const result=evaluate(rows);
  assert.equal(result.bands.all.sf19.shipped.unchanged,2);
  assert.equal(result.bands.all.sf19.shipped.mae,24.5);
  assert.equal(result.stability.moves.sameExtreme,2);
});
