import {test} from 'node:test';
import assert from 'node:assert/strict';
import {project,dominates,closure,ceiling,necessary,sweep,requirement} from './limits.mjs';

const r=(a,b,k,safe=true,g=safe?50:-50,h=g,cell='c')=>({
  x:[a,b],b:k,safe,grid:{gain:g},raw:{gain:h},cell,original:k<2&&safe});
const sample=[r(.7,.5,0),r(.7,.5,2,false),r(.8,.3,1),r(.5,.2,3,false),r(.8,.6,1),r(.4,.7,2)];

test('unsafe ties block both coordinates and lower scores',()=>{
  const [a,b,c,d]=closure(sample,'pair');
  assert.equal(a.intermediate,1);
  assert.equal(b.blocked,1);
  assert.equal(c.blocked,0);
  assert.equal(d.blocked,2);
});
test('maximal safe selection agrees with exhaustive monotone subsets including ties',()=>{
  for(const mode of ['safety','benefit','pair','all','cell']){
    const possible=new Set();
    for(let i=0;i<2**sample.length;i++){
      const selected=sample.filter((_,j)=>i&(1<<j));
      if(selected.some(t=>!t.safe))continue;
      if(selected.some(t=>sample.some(a=>dominates(a,t,mode)&&!selected.includes(a))))continue;
      for(const row of selected)possible.add(row);
    }
    const result=closure(sample,mode).filter(a=>!a.blocked);
    assert.deepEqual(new Set(result.map(a=>a.t)),possible);
  }
});
test('independent extra coordinates and separate cells can resolve conflicts',()=>{
  const a={...sample[0],x:[.7,.5,.9]},b={...sample[1],x:[.7,.5,.3]};
  assert(dominates(b,a,'pair'));
  assert(!dominates(b,a,'all'));
  assert(dominates({...b,x:a.x},a,'all'));
  assert(!dominates({...b,x:a.x,cell:'z'},a,'cell'));
});
test('full sweep counts distinct cutoffs without splitting tied levels',()=>{
  const goals=requirement(sample),a=sweep(sample,goals);
  assert.equal(a.all.pairs,30);
  assert.equal(a.all.minUnsafe,1);
  assert.equal(a.all.protected,0);
  assert.equal(a.all.joint,1);
  assert.equal(a.all.maxSafe,2);
  assert.equal(a.safety.pairs,5);
  assert.equal(a.benefit.pairs,6);
  assert.equal(a.safety.maxSafe,2);
  assert.equal(a.benefit.maxSafe,2);
});
test('both scales and both intermediate bands are necessary, including overshoot',()=>{
  const rows=[r(1,1,0),r(1,1,1),r(1,1,2,false,12,-2),r(1,1,3,true,20,20)];
  const result=sweep(rows,requirement(rows));
  assert.equal(result.all.beginner,1);
  assert.equal(result.all.joint,0);
  assert.equal(result.all.minJointUnsafe,null);
  rows.push(r(1,1,2,true,40,2));
  assert.equal(sweep(rows,requirement(rows)).all.minJointUnsafe,1);
});
test('optimistic lower bound includes positive contributions from unsafe cases',()=>{
  const rows=[r(1,1,2,false),r(.8,.7,1,false,10,-10),r(.8,.6,1),r(1,1,1)];
  const tagged=closure(rows,'pair').filter(a=>a.t.b===1);
  assert.equal(necessary(tagged,'blocked','grid',50),1);
  assert.equal(necessary(tagged,'blocked','grid',60),2);
  assert.equal(necessary(tagged,'intermediate','raw',100),1);
  const c=ceiling(rows,'pair',requirement(rows));
  assert(!c.pass);
  assert.equal(c.atLeast,2);
  assert.equal(c.atLeastIntermediate,1);
});
test('all safe includes the full selection, all unsafe only the empty one',()=>{
  const rows=[r(.5,.5,0),r(.5,.5,1)];
  const s=sweep(rows,requirement(rows));
  assert.equal(s.all.protected,1);
  assert.equal(s.all.maxSafe,2);
  assert.equal(sweep([r(.5,.5,3,false)],Array(8).fill(0)).all.maxSafe,0);
});
test('bands and gain values cannot enter the score coordinates',()=>{
  const t={i:0,R:1200,p:.5,simple:.6,pred:{clock:.3,summary:.1},y:1300,clock:true,
    grid:{gain:-50},raw:{gain:-46},safe:false,use:{original:true}};
  const f=[{x:[0,0,0,0,0,0,0,180,2]}];
  assert.deepEqual(project(t,'pace',f).x,project({...t,y:800},'pace',f).x);
  assert.throws(()=>project({...t,p:NaN},'pace',f));
});
