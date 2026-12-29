import test from 'node:test';
import assert from 'node:assert/strict';
import {inputs,equivalent,predict,choose} from './candidate.mjs';
import {paired,evaluate} from './audit.mjs';
import {Chess} from '../../../lib/chess.js';
import {evidence} from '../E282-rating-models/features.mjs';

const line='d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5 g1f3 c7c5 e1g1 b8c6 a2a3 b4c3 b2c3 d5c4 d3c4 d8c7'.split(' ');
const quality={outcome:{slopePerPawn:.4},choice:{temperature:4}};
const score={cp:23,wdl:[130,850,20]};
const raw=line.map(bestmove=>[{bestmove,score}]);
const timed=line.map((_,i)=>180-i);
function sample(clock,pairs=raw){
  const sides=evidence(Chess,line,clock,'180+2',pairs,quality);
  return inputs(sides.w,pairs,'180+2',clock);
}
const extreme={plain:{constant:1500},timed:{impute:{fast:0},constant:1e6}};
test('clock gaps never enter timing, including a missing first move or a clock gain',()=>{
  const x=sample(timed);
  assert(x.complete);
  assert(!('clockCoverage' in x.clock));
  assert.equal(predict(extreme,x).value,1600);
  for(const clock of [null,[],timed.with(0,null),timed.with(5,null),timed.with(8,900),timed.slice(1)]){
    const row=sample(clock);
    assert.equal(row.complete,false);
    assert.equal(predict(extreme,row).value,1500);
  }
  assert.equal(predict(extreme,{...x,clock:{}}).value,1500);
  assert.equal(predict({...extreme,timed:{...extreme.timed,constant:-1e6}},x).value,1400);
});
test('equal lines retain strength features while literal best counts change',()=>{
  const x=sample(timed),y=sample(timed,raw.with(0,[{bestmove:'e2e4',score},raw[0][0]]));
  assert.deepEqual(x.rich,y.rich);assert.equal(x.equal,y.equal);assert.equal(x.first-y.first,1);
  assert(!equivalent({cp:900,wdl:[1000,0,0]},{cp:800,wdl:[1000,0,0]}));
  assert(!equivalent({mate:1},{mate:3}));assert(equivalent({mate:-2},{mate:-2}));
  assert(!equivalent({mate:1},score));assert(!equivalent(score,{...score,wdl:[129,851,20]}));
});
test('peer boundary never changes method and moves are independent of header and comparison',()=>{
  const x={decisions:27,first:17,equal:18,contested:17,scope:'lichess-blitz',value:2014,
    effective:22,rank:.944,mode:'context',rating:3021};
  const review=globalThis.E283.review;
  assert.equal(review(x).percentile,94);
  for(let rating=400;rating<=3500;rating++){
    for(const effective of [0,19.999,20,20.001,100]){
      const r=review({...x,rating,effective});
      assert(!('estimate' in r));
      assert.equal(r.type,effective>=20?'comparison':'evidence');
      assert.equal(review({...x,mode:'moves',rating,effective}).estimate,2000);
    }
  }
  for(const input of [{equal:27},{contested:3},{scope:'bot'},{scope:'other'},{first:3,equal:4,decisions:8,contested:6}]){
    for(const mode of ['moves','context'])assert.equal(review({...x,...input,mode}).type,'evidence');
  }
  assert.equal(review({...x,rating:null}).reason,'unknown');
  assert.equal(review({...x,mode:'moves',value:NaN}).reason,'range');
  assert.throws(()=>review({...x,first:100}));
});
test('resampling keeps opposite sides together and cannot pass through abstention',()=>{
  const rows=Array.from({length:300},(_,j)=>[1,-1].map(s=>({id:j,stratum:'ordinary',rating:1500,
    n:12,contested:8,equal:12,first:12,shipped:1500+40+s,previous:1500,refit:1500,previousPlain:1500,
    full:1500,complete:false}))).flat();
  const interval=paired(rows,'shipped','full');assert.equal(interval.games,300);assert(Math.abs(interval.lower-40)<1e-10&&interval.upper===interval.lower);
  const result=evaluate(rows,extreme,evaluate(rows,extreme));
  assert.equal(result.ordinary.display.perfect,600);assert.equal(result.ordinary.full.sides,600);
  assert.deepEqual(result.full.unresolved,['lower','upper']);
  assert.throws(()=>choose([],[{split:'test'}]));
});
