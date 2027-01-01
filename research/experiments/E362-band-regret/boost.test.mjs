import {test} from 'node:test';
import assert from 'node:assert/strict';
import {training,gradients,fit,score} from './boost.mjs';

const rows=()=>Array.from({length:180},(_,i)=>{
  const y=[700,900,1200,1550,1925,2150][i%6];
  const B=y+(y<1000?280:i%2?40:-70);
  return {role:'fit',sample:'general',y,B,H:y+25,rich:{refMean:B,quality:i%6}};
});
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,[x,y].join(' vs '));

test('goals and emphasis respond to group shortfalls, not the group size',()=>{
  const data=rows(),s=training(data),v=data.map(()=>0);
  const a=gradients(s,v,true),b=gradients(s,v,false);
  assert(a.log.shares[0]>a.log.shares[2]);
  assert(b.log.shares.every(x=>Math.abs(x-1/6)<1e-9));
  assert.equal(s.goal[2],0);
  assert(s.goal[0]>0&&s.goal[1]>0);
  const z=gradients(s,data.map(r=>r.y-r.B),true);
  assert(z.log.shares[0]<a.log.shares[0]);
});

test('direction is the negative derivative of total cost including adaptive weights',()=>{
  const data=rows();
  data[0].sample='below';
  data[1].sample='lower';
  const s=training(data);
  const v=data.map((r,i)=>i===2?-20:i%2?19:-68);
  for(const adaptive of [true,false]){
    const objective=values=>{
      const h=e=>Math.abs(e)<=50?e*e/100:Math.abs(e)-25;
      let natural=0;
      const regret=s.goal.slice();
      for(const [i,r] of data.entries()){
        const b=r.B,v=values[i];
        const cost=h(b+v-r.y)-h(b-r.y)+(b<=r.y?h(Math.max(-v,0)):0);
        if(r.sample==='general')natural+=cost;
        regret[i%6]+=cost/30;
      }
      const mean=regret.reduce((a,b)=>a+b)/6;
      const pressure=adaptive?25*Math.log(regret.reduce((a,b)=>a+Math.exp(b/25),0)):mean;
      return .25*mean+.25*natural/178+.5*pressure;
    };
    const g=gradients(s,v,adaptive);
    for(const i of [0,1,2,3,4,5,8,10]){
      const eps=.001;
      const d=(objective(v.with(i,v[i]+eps))-objective(v.with(i,v[i]-eps)))/(2*eps);
      near(d,-g.steps[i]/(25*v.length));
    }
  }
});

test('downward movement is penalized on a displayed tie even above raw target',()=>{
  const a=rows();
  a[3].B=a[3].y+10;
  const s=training(a);
  const v=a.map(()=>-10);
  const g=gradients(s,v,false);
  near(g.steps[3]/g.weights[3],5);
});

test('held-out labels never enter prediction and training is deterministic',()=>{
  const data=rows();
  const a=fit(data,true),b=fit(data,true);
  assert.deepEqual(a,b);
  const r=data[0],value=score(r,a.model);
  assert(Number.isFinite(value)&&value<r.B);
  assert.equal(value,score({...r,get y(){throw Error('leak')},get sample(){throw Error('leak')}},b.model));
  assert.equal(a.model.trees.length,240);
  assert.equal(a.log.length,5);
});

test('missing bands, invalid roles and direct target columns fail closed',()=>{
  assert.throws(()=>training(rows().filter(r=>r.y>=800)));
  assert.throws(()=>training(rows().map(r=>({...r,role:'cal'}))));
  assert.throws(()=>fit(rows().map(r=>({...r,rich:{y:r.y}})),true));
});
