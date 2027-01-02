import test from 'node:test';
import assert from 'node:assert/strict';
import {bound,pattern,ceiling} from './votes.mjs';
import {arms} from '../E428-beginner-augmentation/augment.mjs';

test('optimistic bounds enclose exhaustive choices including losses and empty sets',()=>{
  let seed=430;
  const draw=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
  for(let trial=0;trial<100;trial++){
    const cells=Array.from({length:draw(9)},()=>({gain:draw(201)-75,cost:draw(5)}));
    const base=draw(80)-40,goal=draw(350);
    let best=-Infinity,free=-Infinity,least=Infinity;
    for(let i=0;i<2**cells.length;i++){
      let total=base,cost=0;
      for(const [j,c] of cells.entries())if(i&(1<<j)){total+=c.gain;cost+=c.cost;}
      best=Math.max(best,total);
      if(!cost)free=Math.max(free,total);
      if(total>=goal)least=Math.min(least,cost);
    }
    const b=bound(cells,base,10,goal/10);
    assert.equal(b.safe,free/10);
    assert.equal(b.unconstrained,best/10);
    assert.equal(b.minimum===null,least===Infinity);
    if(b.minimum!==null)assert(b.minimum<=least);
  }
});

test('fractional payment rounds up and uses the least costly gain first',()=>{
  assert.equal(bound([{gain:80,cost:4},{gain:100,cost:2}],0,1,110).minimum,3);
  assert.equal(bound([{gain:80,cost:4}],0,1,81).minimum,null);
});

test('all-negative votes still form an eligible pattern and harm across bands counts',()=>{
  const a={pace:1150,H:800,B:1150,bits:'0000'};
  const rows=[{...a,y:700},{...a,y:900},{...a,y:1200}];
  const prior={groups:Object.fromEntries(['below','lower'].map(b=>[b,
    {changes:{pace:{full:{gain:0}}},required:80,n:1}]))};
  const joint=ceiling(rows,'pace',true,prior);
  assert.equal(joint.below.safe,0);
  assert.equal(joint.lower.minimum,1);
  rows[2].bits='0001';
  const separate=ceiling(rows,'pace',true,prior);
  assert.equal(separate.below.safe,350);
  assert.equal(separate.lower.safe,150);
});

test('put own protected votes first, missing opportunities and zero margin cannot vote yes',()=>{
  const held=Object.fromEntries(arms.map((a,j)=>[a,[{plain:850,pace:1250,B:1350,H:900,
    decision:{plain:{natural:null,protected:null},pace:{natural:-1,protected:j}}}]]));
  assert.equal(pattern(held,0,'pace'),'0111000000000000');
  assert.equal(pattern(held,0,'plain'),'0000011100000000');
  held.fixed[0].decision.plain.protected=1;
  assert.throws(()=>pattern(held,0,'plain'));
});
