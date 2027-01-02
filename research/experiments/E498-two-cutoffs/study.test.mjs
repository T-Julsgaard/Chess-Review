import {test} from 'node:test';
import assert from 'node:assert/strict';
import {line,sweep,points,safe,scan} from './scan.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

function example(B,R,H,y,first,second){
  const n=second.length,t={B,R,H,y,n,fraction:n?.2:null};
  let i=0,j=0;
  const r=line(t,()=>first[i++],()=>second[j++]);
  assert.equal(first.length,i);
  return r;
}
const fixture=()=>[
  example(1092,1004,902,850,[.2,.1],[.3,.5]),
  example(1095,1000,900,1000,[.1,.4],[0,-.1]),
  example(1140,1200,1100,1450,[],[.8,.4]),
  example(1202,1200,1200,1250,[-.3],[]),
  example(751,753,701,740,[],[-.1]),
  example(1600,1550,1550,1620,[.5],[])
];
test('minimum prefix score blocks later positive steps after veto',()=>{
  const t=example(1100,1000,900,900,[-.1,.7],[.3,.8]);
  assert.deepEqual(t.steps.map(s=>s.a),[-.1,-.1,-.1,-.1]);
  assert.deepEqual(t.steps.map(s=>s.b),[Infinity,Infinity,.3,.3]);
  assert.equal(points([t],0,0)[1],0);
  assert.equal(points([t],-.2,.3)[1],100);
  assert.equal(points([t],-.2,.29)[1],200);
});
test('all cells including ties agree with direct player evaluation',()=>{
  const rows=fixture(),seen=new Set();
  const bounds=sweep(rows,(values,a,b)=>{
    const direct=points(rows,a,b);
    for(let i=0;i<9;i++)assert(Math.abs(direct[i]-values[i])<1e-8);
    seen.add([a,b].join('/'));
  });
  assert.equal(seen.size,bounds.early*bounds.late);
  assert.deepEqual(bounds,{early:5,late:6});
});
test('one player with overlapping violations counts once',()=>{
  assert.equal(safe({B:1200,R:1200,y:1199},1150),false);
  assert.equal(safe({B:1200,R:1200,y:1100},1150),true);
  assert.equal(safe({B:1203,R:1200,y:1210},1200),false);
  const x=example(1250,1200,1100,1350,[1],[1,1]);
  assert.equal(points([x],0,0)[8],1);
  assert.equal(points([x],1,0)[8],0);
});
test('zero or negative decisions and the empty first stage have a baseline cell',()=>{
  const rows=[example(850,900,800,875,[],[0,-1])];
  const result=scan(rows,Array(8).fill(0));
  assert.equal(result.count.cells,3);
  assert.equal(result.originalUnsafe,0);
  assert.equal(result.count.protected,1);
});
test('active thresholds can satisfy mean goals without individual safety',()=>{
  const rows=[example(1100,1100,1000,860,[],[1,1]),example(1100,1100,1050,1280,[],[1]),
    example(1100,1100,1050,1040,[],[1])];
  const goal=[0,80,0,0,0,80,0,0];
  const result=scan(rows,goal);
  assert.equal(result.count.beginners,1);
  assert.equal(result.count.means,1);
  assert.equal(result.count.protectedMeans,0);
  assert.equal(result.best.minBeginner,1);
  assert.equal(result.best.minJoint,1);
  assert.deepEqual(result.best.safe,[0,0]);
});
test('threshold control reconstructs all means and minimum harms',()=>{
  const rows=fixture(),targets=[0,20,0,0,0,20,0,0],v=scan(rows,targets);
  let min=Infinity,accepted=0;
  sweep(rows,(_,a,b)=>{
    const direct=points(rows,a,b);
    if(targets.every((t,i)=>direct[i]>=t-1e-7)){
      accepted++;
      min=Math.min(min,direct[8]);
    }
  });
  assert.equal(v.count.means,accepted);
  assert.equal(v.best.minJoint,Number.isFinite(min)?min:null);
});
test('exact raw endpoints at opposite display boundaries',()=>{
  const t=example(1124.999,975,924.999,900,[1,1],[1,1]);
  assert.deepEqual(t.steps.map(t=>display(t.value)),[1050,1000,950,900]);
  assert.equal(t.steps.at(-1).value,924.999);
});
