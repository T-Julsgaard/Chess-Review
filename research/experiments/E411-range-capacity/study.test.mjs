import test from 'node:test';
import assert from 'node:assert/strict';
import {capacity,boundary,costs,menu} from './capacity.mjs';

const row=(P,L,U,y)=>({P,L,U,y,left:L,right:U});

test('exhaustive intervals agree at grid edges and just inside and outside',()=>{
  for(const P of [0,250,1200,4800,5000]){
    const L=Math.max(0,P-250),U=Math.min(5000,P+350);
    for(const y of [0,1,399,400,401,749,799,800,801,1200,1551,2000,2001,4999,5000]){
      const r=capacity(row(P,L,U,y));
      let fixed=Infinity,flexible=false,shift=Infinity;
      for(let l=0;l<=P;l+=50)for(let u=P;u<=5000;u+=50){
        if(y<l||y>u)continue;
        if(l<=L&&u===U)fixed=Math.min(fixed,u-l);
        if(u-l>800)continue;
        flexible=true;
        if(u<=U&&y<L)shift=Math.min(shift,U-u);
      }
      assert.equal(r.fixed,fixed);
      assert.equal(r.flexible,flexible);
      assert.equal(r.shift,shift===Infinity?null:shift);
    }
  }
});

test('85 percent target minimizes count, cap and total needed displacement',()=>{
  const base=y=>row(1200,950,1550,y);
  const a=boundary([...Array(14).fill(base(1050)),...[750,749,740,601,400,399].map(base)]);
  assert.equal(a.target,17);
  assert.equal(a.fixed,15);
  assert.equal(a.cap,850);
  assert.equal(a.moves,2);
  assert.equal(a.points,100);
  assert.equal(a.maximum,19);
  assert.equal(a.impossible,1);
});

test('upper misses stay unreachable when widening down only',()=>{
  const a=boundary([row(950,800,1100,1101)]);
  assert.equal(a.cap,null);
  assert.equal(a.moves,null);
  assert.equal(a.highRecoverable,1);
});

test('expansion clips to headroom and scores at exact y',()=>{
  const r=row(1250,1050,1750,945);
  assert.deepEqual(costs([r],800),{count:0,width:800,score:900,newPossible:1,possible:1});
  assert.equal(costs([r],100).width,800);
  assert.equal(costs([r],50).newPossible,0);
  assert.throws(()=>costs([r],25));
});

test('joint constraints can exclude every useful shared policy',()=>{
  const g={below:[row(900,800,1200,750)],lower:[row(950,900,1200,850)],
    midLow:[row(1200,1000,1500,1100)],midHigh:[row(1450,1250,1750,1550)]};
  const m=menu(g);
  assert.equal(m.beginner,16);
  assert.equal(m.middle,1);
  assert.equal(m.both,0);
  assert.equal(m.best,0);
  const n=menu({...g,midLow:[row(1200,950,1750,1100)],midHigh:[row(1450,1050,1850,1550)]});
  assert.equal(n.best,1);
  assert.equal(n.strict,16);
});
