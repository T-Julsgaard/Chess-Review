import test from 'node:test';
import assert from 'node:assert/strict';
import {paired,evaluate,decide} from './metrics.mjs';
import {control} from './candidate.mjs';

test('bootstrap keeps both players together and weights each qualifying side once',()=>{
  const values=[{game:0,x:0},{game:0,x:6},{game:1,x:12}];
  const result=paired(values,r=>r.x);
  assert.deepEqual(result,{games:2,sides:3,gain:6,lower:3,upper:12});
  assert.deepEqual(result,paired(values,r=>r.x));
});
test('intermediate protections reject any observed loss or excessive uncertainty',()=>{
  const x={games:50,maeGain:0,relative:0,strength:{bias:100,sub800:0},
    candidate:{bias:40,sub800:.005},hidden:{mae:80},plain:{mae:100},radiusGain:.5};
  const b={beginner:x,middle:x,lower:x,ordinary:x,midLow:x,midHigh:x,upper:x,
    under1000:{relative:.012,local:{error:.01},expanded:{coverage:1,error:.02}}};
  const ci={beginner:{games:90,gain:40,lower:5},middle:{games:120,gain:0,lower:-9.9},
    peer:{games:105,lower:.001}};
  assert(decide(b,ci,400,true).movesPass);
  assert(decide(b,ci,400,true).peersPass);
  assert(!decide(b,ci,399,true).peersPass);
  assert(!decide(b,ci,400,false).peersPass);
  for(const middle of [{gain:-.001},{lower:-10},{games:99}]){
    assert(!decide(b,{...ci,middle:{...ci.middle,...middle}},400,true).movesPass);
  }
  assert.equal(decide({...b,upper:{...x,games:39}},ci,400,true).moves.upper,null);
});
test('replay of the unchanged option preserves both methods for intermediate players',()=>{
  const db={original:180,rows:Array.from({length:180},()=>({rating:1000,sf19:-.1,sf18:-.1}))};
  const rows=[700,810,1100,1150,1599,1920].map((rating,i)=>{
    const x={plain:1300,strength:1200,shipped:1100,first:1050,extra:1030,quality:-.2,
      local:0,peers:180,radius:Math.abs(rating-1000),context:.1};
    return {game:i>>1,source:'test',rating,stratum:'ordinary',risk:0,board:{plain:1500,timed:1200},
      sf19:{...x,baseline:.11},sf18:x,complete:true};
  });
  const result=evaluate(rows,db,{sf19:control,sf18:control});
  for(const e of ['sf19','sf18']){
    assert.equal(result[e].ci.middle.gain,0);
    assert.equal(result[e].unchanged,4);
    assert.equal(result[e].ci.peer.gain,0);
    assert.equal(result[e].slices.middle.games,2);
    assert.equal(result[e].slices.middle.sides,3);
    assert(!result[e].gates.movesPass&&!result[e].gates.peersPass);
  }
});
