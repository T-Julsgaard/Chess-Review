import {test} from 'node:test';
import assert from 'node:assert/strict';
import {probability,accepts,cells,randomizer,samples} from './shuffle.mjs';

const r=(x,safe,cell='A',b=0)=>({x,order:[0],cell,safe,b,choice:safe?{grid:10,raw:12}:null});
const mixed=[r([1,1],true),r([1,1],false),r([0,2],true),r([0,0],true)];
const near=(x,y)=>assert(Math.abs(x-y)<1e-10);

test('the assigned safe person occupies one slot in its own dominating set',()=>{
  near(probability(10,4,1),1);
  near(probability(10,4,2),1/3);
  near(probability(10,4,3),1/12);
  near(probability(10,4,5),0);
  near(probability(3,0,1),0);
  near(probability(1,1,1),1);
  assert.throws(()=>probability(2,1,3));
});
function permutations(v){
  if(v.length<2)return [v];
  return v.flatMap(i=>permutations(v.filter(j=>j!==i)).map(rest=>[i,...rest]));
}
test('exact expectation agrees with all label assignments including ties',()=>{
  const c=cells(mixed)[0],counts=[0,0,0,0];
  const all=permutations(c.id);
  for(const a of all)for(const i of c.id)if(accepts(c.matrix,c.players,a,i))counts[a[i]]++;
  for(const i of c.id)near(counts[i]/all.length,mixed[i].safe?c.p:0);
  assert.deepEqual(c.selected,[false,false,true,false]);
  assert.equal(c.tied,1);
  assert.equal(c.reverse,1);
  assert.equal(c.favorable,0);
  near(c.fixed,1/3);
});
test('singletons and homogeneous groups remain separate',()=>{
  const [a,b,c]=cells([r([1],false),r([0],true,'B'),r([1],true,'C'),r([0],true,'C')]);
  assert.equal(a.p,0);
  assert.equal(b.p,1);
  assert.equal(c.p,1);
  assert.equal(c.fixed,1);
});
test('forecast coordinates resolve an otherwise forced comparison',()=>{
  const a=cells([r([1],true),r([2],false)])[0];
  assert.equal(a.p,.5);
  assert.equal(a.fixed,0);
  const b=cells([{...r([1],true),order:[1]},r([2],false)])[0];
  assert.equal(b.fixed,1);
  assert.equal(b.p,1);
});
test('shuffles preserve identities and replay from the same seed',()=>{
  const f=randomizer(506),g=randomizer(506);
  const a=[0,1,2,3,4],b=a.slice();
  for(let i=0;i<20;i++){f(a);g(b);assert.deepEqual(a,b);assert.equal(new Set(a).size,5);}
  assert.throws(()=>randomizer(0));
});
test('null assignments move observed benefits together and preserve inactive denominators',()=>{
  const spec={gain:10,required:25,actual:20,random:20};
  const item={n:10,grid:spec,raw:spec};
  const table={general:{chosen:1,expected:1},below:item,lower:item};
  const run=()=>samples(cells(mixed),table,200);
  const a=run();
  assert.deepEqual(a,run());
  assert.equal(a.pass,0);
  near(a.metrics[1].mean-10,1.2*(a.metrics[0].mean-10));
  near(a.metrics[2].mean,10);
  near(a.metrics[3].mean,10);
  assert(a.volume.sd>0);
});
