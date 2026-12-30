import test from 'node:test';
import assert from 'node:assert/strict';
import {local,grid} from './context.mjs';
import {fit,apply,design} from './direct.mjs';
import {lookup} from '../E290-beginner-peers/peers.mjs';

test('integer distance search reproduces exact old percentiles and includes ties',()=>{
  const a=Array.from({length:600},(_,i)=>({old:i<450,quality:-(i%10)/10,rating:500+2*i%500,
    length:3+i%2,legal:2+i%3}));
  const ref=lookup({original:450,rows:a.map(p=>({rating:p.rating,sf19:p.quality}))},'sf19');
  const score=local(a);
  for(const y of [400,800,900,930,999,1000,2440]){
    const v=score(y,{legal:2,length:3},-.4),b=ref(y,-.4).expanded;
    assert.equal(v.length,grid.length+1);
    for(const k of ['crps','rank','effective'])assert(Math.abs(v[0][k]-b[k])<1e-8);
    if(y>=1000)assert(v.every(x=>x.rank===b.rank));
    else assert(v.some(x=>x.rank!==v[0].rank));
  }
});
test('direct corrections taper, respect clock limits and refuse validation training',()=>{
  assert.throws(()=>fit([{role:'validation'}],'sf19',{}));
  const stats={cpMean:2,top:.3,length:3};
  const x=design({plain:1900,prior:1200,stats},800,1500,.4,
    {undefended:1,development:.2,later_exposed:.1,miss:.1});
  assert(x.every(v=>v===0));
  for(const shift of [600,-400,50]){
    const p=apply({plain:540,base:440},shift);
    assert(p.value>=400&&Math.abs(p.hidden-p.value)<=100&&Math.abs(p.hidden-540)<=200);
  }
});
