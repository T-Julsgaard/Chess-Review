import test from 'node:test';
import assert from 'node:assert/strict';
import {score} from '../E452-rating-contrasts/ratings.mjs';
import {windowAfter,isolatedQuality,credit,postCheck,contrasts,split,analyze} from './influence.mjs';
const at=(x,y=x)=>({best:[x,x],played:[y,y]});
const clean=()=>at(.5);
const read=trace=>windowAfter(trace,0,trace.map((_,i)=>({adverse:i===2})));
test('return is counted once, at the first new opportunity',()=>{
  const x=read([at(.6,.1),at(.05),at(.25,.2),at(.45)]);
  assert(x.lost&&x.returned&&!x.retained);assert.equal(x.available,2);
  assert.equal(x.steady,null);assert.equal(x.adverse,null);
  assert(read([at(.6,0),at(.3,.25)]).retained);
});
test('both scales and a complete later window are required',()=>{
  const tail=Array.from({length:10},clean);
  const a=read([at(.8,0),at(.95),...tail,at(.7,0)]);
  assert(a.steady&&a.adverse===1);
  tail[8]={best:[.6,.6],played:[.6,.5]};
  assert.equal(read([at(.8,0),...tail]).steady,false);
  tail[8]={best:[.09,.6],played:[.09,.6]};
  assert.equal(read([at(.8,0),...tail]).steady,null);
});
test('setting the error to perfect retains its denominator and original input',()=>{
  const m=[60,80].map(quality=>({quality,bestExpected:.5,eligible:true}));
  assert.equal(isolatedQuality(m,0),100-Math.sqrt(200));
  assert.equal(m[0].quality,60);
});
test('one discordant continuation per player and no imputation',()=>{
  const player=entries=>({games:entries.map(early=>({early}))});
  const a={steady:true,adverse:1},b={steady:false,adverse:2};
  assert.deepEqual(postCheck([player([b,a,b]),player([null,null,a]),player([a,a,{...b,adverse:1}])]),
    {n:2,win:1,tie:1,loss:0});
});
const game=(v,early=null)=>({early,peers:score(1800-v),rms:score(v),moves:score(1800-v),direct:score(v)});
test('credit is limited to isolated steady cases and cannot lower the score',()=>{
  const a=game(800,{isolated:true,steady:null}),b=game(800,{isolated:true,steady:true});
  for(const g of [a,b])credit(g,score(1100));
  assert.equal(a.selective.shown,800);assert.equal(b.selective.shown,1100);
  assert.throws(()=>credit(game(900),score(1000)));
  assert.throws(()=>credit(b,score(700)));
});
test('both games can contain a loss, no mixing of clean-only and worse-only',()=>{
  const a=game(800,{isolated:true,steady:true}),b=game(950);
  credit(a,score(1000));credit(b,b.rms);
  const cells=split([[a,b],[a,a],[b,b],[b,a]]);
  assert.equal(cells.both.length,1);assert.equal(cells.cleanIsolatedSteady.length,1);
  assert.equal(cells.worse.length,1);assert.equal(cells.neither.length,1);
  const r=contrasts([[a,b],[b,a]]);
  assert.equal(r.bothLost,1);assert.equal(r.bothGained,1);
  assert.equal(r.undoPeerLoss,1);assert.equal(r.erasePeerGain,1);
});
test('empty controls cannot authorize further changes',()=>{
  const r=analyze([]);
  assert(!r.screen.cal.positive&&!r.screen.general.protection);
});
