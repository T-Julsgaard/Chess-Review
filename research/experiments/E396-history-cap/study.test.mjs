import assert from 'node:assert/strict';
import test from 'node:test';
import {estimates,prepare,limit,sample,evaluate} from './cap.mjs';

const r=(S,B,y,start=y)=>({S,B,y,start});
test('prior maximum can only undo a cut, missing inputs leave the display alone',()=>{
  assert.equal(estimates(1200,[1180,900,930]).cap,1180);
  assert.equal(estimates(1200,[1201,900,930]).cap,1200);
  for(const a of [null,[500,600],Array(3),[900,NaN,900]])assert.equal(estimates(1200,a).cap,1200);
  assert.throws(()=>prepare(r(1200,[1000,900],1110)));
});
test('an already-low row blocks equal or smaller gaps but not an incomparable triple',()=>{
  const rows=[r(1000,[900,800,700],1000),r(1100,[1000,900,800],700),
    r(900,[810,705,601],700),r(900,[810,701,599],700)];
  const full=limit(rows.map(prepare));
  assert.deepEqual(full.map(i=>[i.margins,i.withScore]),[[true,true],[true,false],[true,true],[false,false]]);
  assert.deepEqual(limit([...rows].reverse().map(prepare)).reverse(),full);
});
test('the ceiling respects a crossing at the nearer edge and protects grid ties',()=>{
  const s=sample(limit([prepare(r(1110,[800,900,910],1015)),prepare(r(1101,[800,900,910],1099))]),true);
  assert.equal(s.grid.cap.further,0);assert.equal(s.grid.cap.roundedTie,1);
  assert.equal(s.raw.cap.crossings,2);assert.equal(s.grid.cap.harm100,1);
  assert.equal(s.grid.ceilings.free.gain,35);assert.equal(s.raw.ceilings.free.gain,48.5);
});
test('all safe monotone assignments in a small exact grid respect the bound',()=>{
  const rows=limit([r(1000,[900,900,900],1000),r(1050,[950,950,950],815),
    r(1000,[950,950,950],850),r(1050,[900,950,950],995)].map(prepare));
  for(const key of ['margins','withScore']){
    const s=sample(rows,true);
    let valid=0;
    for(let n=0;n<81;n++){
      const delta=rows.map((_,j)=>50*(Math.floor(n/3**j)%3));
      if(delta[0]||rows.some((a,i)=>a.S-a.cap<delta[i]))continue;
      if(rows.some((a,i)=>rows.some((b,j)=>a.m.every((x,k)=>x>=b.m[k])&&
        (key==='margins'||a.S>=b.S)&&delta[i]<delta[j])))continue;
      valid++;
      assert(rows.every((a,i)=>!a[key]||!delta[i]));
      const gain=rows.reduce((v,a,i)=>v+Math.abs(a.S-a.y)-Math.abs(a.S-delta[i]-a.y),0)/rows.length;
      for(const scale of ['raw','grid'])assert(gain<=s[scale].ceilings[key].gain);
    }
    assert(valid>1);
  }
});
test('third-game target, separate supplements and a veto even after general success',()=>{
  const rows=[r(1000,[875,875,875],790,810)];
  const v=evaluate(rows,[r(850,[750,750,750],910,799)]);
  assert.equal(v.general.below.n,1);assert.equal(v.starting.lower.n,1);
  assert.equal(v.general.below.raw.ceilings.margins.gain,125);
  assert.equal(v.checks.raw.unsafe,true);assert.equal(v.decision,'reject');
  assert.equal(v.targeted.below.n,1);
});
