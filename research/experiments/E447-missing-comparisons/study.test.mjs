import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,contrast,compare} from './missing.mjs';

function example(n,c,raw=null,adverse=0){
  return classify({tactics:{n,adverse,rate:adverse/n,missed:0,offered:0,realized:0},raw},
    {all:Array(n).fill(0),contested:Array(c).fill(0)});
}
const ok=example(22,12,0),bad=example(22,7,null,3);
test('less than ten decisions alone precludes coverage',()=>{
  assert.equal(example(9,8).reason,'short');
  assert.throws(()=>example(9,5,0));
});
test('joint support gives sufficient but not necessary conditions',()=>{
  assert.equal(example(12,5).reason,'opportunity');
  assert.equal(example(12,4).reason,'unclear');
  assert.equal(example(12,4,-1).reason,'supported');
  assert.throws(()=>example(12,10));
  assert.throws(()=>example(12,13,1));
});
test('paired difference cancels joint failures and retains all four cells',()=>{
  const rows=[contrast(ok,ok,false),contrast(ok,bad,true),contrast(bad,ok,false),
    contrast(bad,bad,false),contrast(ok,bad,true)];
  const v=compare(rows,447);
  assert.deepEqual(v.counts,{complete:1,clean:1,other:2,both:1});
  assert.equal(v.delta,.2);assert.equal(v.incomplete.long,4);
  assert.equal(v.incomplete.certain,4);assert.equal(v.incomplete.exceptional,2);
  assert.equal(v.incomplete.other.twice,3);assert.equal(v.ci,null);
});
test('short, extended and known opportunity failures remain distinct',()=>{
  const short=example(8,3),unknown=example(27,4);
  const a=compare([contrast(short,bad,false),contrast(unknown,bad,false),contrast(ok,bad,false)],447);
  assert.equal(a.incomplete.long,2);assert.equal(a.incomplete.short,1);
  assert.equal(a.incomplete.certain,1);
});
test('early joint loss excludes later decisions and includes the tenth',()=>{
  const t={n:12,rate:0,adverse:0,missed:1,offered:0,realized:0};
  const all=Array(12).fill(0);all[10]=.4;
  const x=()=>classify({tactics:t,raw:null},{all,contested:[]});
  assert(!x().early);assert(x().mate);all[9]=.3;assert(x().early);
});
test('paired draw reproducibility and suppression for undefined estimates',()=>{
  const rows=Array.from({length:50},(_,i)=>contrast(ok,i%5?bad:ok,false));
  const result=compare(rows,447);
  assert.deepEqual(result,compare(rows,447));assert(result.ci[0]>0);
  assert.equal(compare([],447).delta,null);
  assert.equal(compare(rows.slice(0,39),447).ci,null);
  assert.equal(compare(rows.map(()=>rows[1]),447).ci,null);
});
