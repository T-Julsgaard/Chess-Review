import test from 'node:test';
import assert from 'node:assert/strict';
import {choose,quality,attach,paired,screen,evaluate} from './selection.mjs';
const game=(old=-1,wdl=-1)=>({id:0,sample:'cal',band:'lower',pos:1,
  trace:Array.from({length:11},(_,i)=>({best:[.6,.6],
    played:[i===old||i===wdl?.3:.6,i===old?.3:.6],loss:i===old?.3:0,
    missedMate:false,offeredMate:false,adverse:false,realized:i===old}))});
const best={packed:['a1b1',null,2]},other={packed:['a1c1',null,-2]};
const strong={sf19:[best,other],sf18:[best,other]},weak={sf19:[best],sf18:[best,other]};
test('new warnings, earlier selections, retained decisions and abstentions are disjoint',()=>{
  assert.equal(choose(game()).kind,'none');
  assert.equal(choose(game(-1,10)).kind,'none');
  assert.equal(choose(game(-1,9)).kind,'added');
  assert.equal(choose(game(5,9)).kind,'same');
  const r=choose(game(4,1));assert.equal(r.kind,'moved');
  assert.equal(r.note.i,1);assert.equal(r.fallback.i,4);
  assert(!r.note.confirmed&&r.old.confirmed);
});
test('mismatched scales stop the evaluation',()=>{
  const x=game(0);x.trace[0].loss=.4;assert.throws(()=>choose(x));
});
test('both builds must support a large WDL drop and either can promote to best',()=>{
  const a=quality(strong),b=quality(weak);
  assert(a.wdl&&a.joint&&a.material&&!a.small&&!a.top);
  assert(!b.wdl&&!b.joint&&!b.material&&b.small&&b.top);
});
test('never transfer an earlier choice to the original deep proof',()=>{
  const r=choose(game(3,1)),v={...r,control:0,fresh:0};
  const [a]=attach([v],[strong],[weak]);
  assert(a.original.joint&&!a.candidate.joint);
  assert.throws(()=>attach([{...v,control:1}],[strong],[weak]));
  assert.throws(()=>attach([v],[strong],[]));
});
test('paired uncertainty groups multiple games under one player',()=>{
  const rows=Array.from({length:120},(_,i)=>({id:i>>1,old:{confirmed:true},note:{confirmed:!!(i%2)},
    original:quality(strong),candidate:quality(i%2?strong:weak)}));
  const x=paired(rows,451);assert.equal(x.players,60);assert.equal(x.wdl,null);
  assert.equal(x.hitChange,null);assert.equal(x.sizeChange,null);
  const y=paired(rows.map((v,id)=>({...v,id})),451);
  assert(y.wdl[0]<.5&&y.wdl[1]>.5);assert(y.hitChange[1]<0);
});
test('preserving earlier corroborated choices is a separate requirement',()=>{
  const g=()=>({extraLimits:{players:50,wdl:[.8,.99]},matched:{ci:[.15,.5]},
    added:{n:100,wdl:90,material:97,top:0,other:7,clean:2,otherHits:3,cleanHits:1},
    earlier:{hits:1,material:6,top:0},displaced:{hits:1,material:6}});
  const samples={cal:{lower:g(),midLow:g()},general:{lower:g(),midLow:g()}};
  assert(screen(samples).replace);samples.general.midLow.earlier.hits=0;
  assert(!screen(samples).replace&&screen(samples).fallback);
  samples.cal.lower.added.top=1;assert(!screen(samples).fallback);
});
test('end-to-end comparison distinguishes net gains from displacement',()=>{
  const entries=[{...choose(game(5,2)),control:0,fresh:0},{...choose(game(-1,3)),fresh:1},
    {...choose(game(0)),control:1},choose(game())];
  const empty={total:{total:0,n:0,hits:0}};
  const x=evaluate(entries,[strong,strong],[weak,strong],{cal:{lower:{total:{total:4,n:2,hits:2}}},
    general:{lower:empty},supplement:{lower:empty}});
  const r=x.samples.cal.lower;
  assert.equal(r.current.n,3);assert.equal(r.current.hits,1);assert.equal(r.fallback.hits,2);
  assert.equal(r.changes.confirmed.loss,1);assert.equal(r.untouched,1);assert(!x.replace);
});
