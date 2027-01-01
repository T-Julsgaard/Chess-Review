import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noOrdinary,game,triple,cases,summarize} from './repeat.mjs';
import {add,reach} from './analysis.mjs';

test('event instrumentation leaves every E321 check and summary intact',()=>{
  const text=p=>readFileSync(new URL(p,import.meta.url),'utf8').replaceAll('\r','');
  const instrumented=text('events.mjs').split('\n').filter(l=>!l.endsWith('// E408')).join('\n')
    .replace('color,moves,events) {','color,moves) {');
  assert.equal(instrumented,text('../E321-sf19-histories/mistakes.mjs'));
});
test('exact probability agrees with exhaustive allocations, including empty strata',()=>{
  for(let n=0;n<=7;n++)for(let m=0;m<=n;m++)for(let k=0;k<=n;k++){
    let all=0,pressure=0;
    for(let b=0;b<2**n;b++){
      if(b.toString(2).split('1').length-1!==k)continue;
      all++;pressure+=Number(b<2**m);
    }
    assert(Math.abs(noOrdinary(n,m,k)-pressure/all)<1e-12);
  }
  assert.throws(()=>noOrdinary(3,4,0));
});
const row=(pressure,adverse,choices=20)=>({early:false,choices,pressure,
  contestedPosition:true,contested:adverse,adverse,loose:false});
test('two hits in one game are not a cross-game repeat',()=>{
  const no=[row(0,false)],twice=[row(0,true),row(0,true)];
  const a=summarize([twice,no,no]),b=summarize([twice,no,[row(0,true)]]);
  assert.equal(a.adverse.events,2);assert.equal(a.adverse.repeated,0);
  assert.equal(b.adverse.repeated,1);assert.equal(b.adverse.variable,0);
  assert.equal(b.loose.repeated,0);
});
test('three independent games match the exact cross-product count',()=>{
  const a=game([row(0,true),row(1,false)],'adverse');
  const b=game([row(0,true),row(0,false),row(1,false)],'adverse');
  const c=game([row(0,false),row(1,true),row(1,false),row(1,false)],'adverse');
  const v=triple([a,b,c]);
  let repeat=0;
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)for(let k=0;k<4;k++)
    repeat+=Number(Number(i===0)+Number(j<2)+Number(k===0)>=2);
  assert(Math.abs(v.expected-repeat/24)<1e-12);
  assert.equal(v.variable,1);assert.equal(v.repeated,1);
});
test('opening, contested status and legal count separate exchange sets',()=>{
  for(const field of [{early:true},{contestedPosition:false},{choices:21}]){
    const g=game([row(0,true),{...row(1,false),...field}],'adverse');
    assert.equal(g.probability,1);assert.equal(g.flexible,0);
  }
});
test('the first clock reading supplies no elapsed time and a missing ply fails',()=>{
  const move=ply=>({ply,loss:.15,bestExpected:.9,legalChoices:20});
  const time={rows:[{loss:.15,pressure:0,early:true}]};
  const events=[{ply:2,loose:false,adverse:true},{ply:18,loose:true,adverse:true}];
  const v=cases([move(2),move(18)],events,time,'b');
  assert.equal(v.length,1);assert(v[0].contested&&v[0].loose);
  assert.throws(()=>cases([move(2),move(16)],events,time,'b'));
});
test('matched input dimensions and order are explicit',()=>{
  const a=summarize([[row(0,true)],[row(1,true)],[row(0,true)]]);
  const data=[{i:8,x:Array(202).fill(0)}],record=[8,Array(17).fill(0),a];
  const output=add(data,[record])[0].x;
  assert.equal(output.length,240);assert.deepEqual(output.slice(-3),[1,1,0]);
  assert.throws(()=>add(data,[[9,...record.slice(1)]]));
});
test('best amounts protect rounded ties and leave missing clocks alone',()=>{
  const a=summarize([[row(0,true)],[row(0,true)],[]]);
  const rows=[700,980,975,810].map((y,i)=>({i,y,B:1000,H:600}));
  const map=new Map([[0,a],[1,a],[2,a]]);
  const v=reach(rows,map,true);
  assert.equal(v.repeats,3);assert.equal(v.admitted,1);assert.equal(v.ceiling,75);
  assert.equal(v.unconditionalWorse,2);
});
