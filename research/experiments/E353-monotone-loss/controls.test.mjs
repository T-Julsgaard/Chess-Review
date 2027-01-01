import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {board} from '../E290-beginner-peers/board.mjs';
import {game} from '../E315-moves-recognition/model.mjs';
import {band} from '../E341-move-response/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {features,fit,gradient,predict,verify} from './model.mjs';
import {rescore} from './rescore.mjs';
import {report} from './metrics.mjs';

const line=Array(5).fill(['g1f3','g8f6','f3g1','f6g8']).flat();
const style=board(Chess,line,'180+0',null).w.rich;
const moves=Array.from({length:16},(_,i)=>({ply:2*i+1,bestExpected:[0,.05,.95,1,.6][i%5],
  draw:.1,balanced:0,material:30-i}));
const losses=[.5,.4,.4,.35,.3,.2,.1,.1,.05,.01,.001,0,0,.7,1,.5];
const make=(arm,loss)=>features({...style,castle:arm},moves,moves.map(()=>loss));
const rows=Array.from({length:240},(_,i)=>{
  const arm=i%2,loss=i%3/4,y=1450+arm*400-loss*700;
  return {role:'fit',x:make(arm,loss),w:i%5===0?.25:1,direct:y+100,y};
});

test('Labels and time controls cannot enter predictions',()=>{
  const x=features(style,moves,losses);
  const changed=moves.map(m=>({...m,rating:999,mate:6,loss:.4,top:true,quality:20}));
  const y=features({...style,initial:900,increment:20,account:5,direct:9,result:0},changed,losses);
  assert.deepEqual(x,y);
  assert.equal(x.L_worst2,.7);
  assert.equal(x.L_worst4,.5);
  assert.throws(()=>features(style,moves,losses.with(0,-.1)));
  assert.throws(()=>features(style,moves,losses.with(1,NaN)));
  assert.throws(()=>features(style,moves.slice(1),losses));
  assert.throws(()=>fit(rows.with(0,{...rows[0],x:{...x,y:400}})));
  assert.throws(()=>fit(rows.with(0,{...rows[0],role:'cal'})));
  assert.throws(()=>fit(rows.with(0,{...rows[0],w:0})));
});

test('Gradient penalizes excess error, with extra protection for existing lows and middle ratings',()=>{
  assert.equal(gradient(1500,1400,1450),50);
  assert.equal(gradient(1500,1400,1350),300);
  assert.equal(gradient(1500,1600,1650),-250);
  assert.equal(gradient(800,700,650),250);
  assert.equal(gradient(800,900,950),-200);
  assert.equal(gradient(800,800,400),750);
});

test('Deterministic learner and round trip obey shape for each root, including tied order statistics',()=>{
  const model=fit(rows),saved=JSON.parse(JSON.stringify(model));
  assert.deepEqual(model,fit(rows));
  verify(saved);
  assert(predict(saved,make(1,0))>predict(saved,make(0,0)));
  assert(predict(saved,make(0,0))-predict(saved,make(0,.5))>150);
  for(const arm of [0,1]){
    const f=l=>features({...style,castle:arm},moves,l);
    const original=f(losses),before=predict(saved,original);
    for(let i=0;i<losses.length;i++){
      for(const q of [0,.5,1]){
        const v=losses[i]*q,next=f(losses.with(i,v)),after=predict(saved,next);
        for(const [k,x] of Object.entries(original))assert(k.startsWith('L_')?next[k]<=x:next[k]===x);
        assert(after>=before+model.slope*(losses[i]-v)/losses.length-1e-8);
        assert(display(after)>=display(before));
      }
    }
  }
  const bad={name:'L_worst2',cut:.1,left:{value:-2},right:{value:3}};
  saved.trees[0]=bad;
  assert.throws(()=>verify(saved));
  saved.trees[0]={...bad,left:{name:'board_length',cut:.5,left:{value:9},right:{value:9}}};
  assert.throws(()=>verify(saved));
  saved.trees[0]={...bad,name:'account'};
  assert.throws(()=>verify(saved));
});

test('Synthetic sparse game checks all 118 first-game fields and E348 reversal against correction',()=>{
  const packed=line.map((m,i)=>i%2?null:[[m,0,null,400,200,400]]);
  packed[0]=[['b1c3',0,null,400,200,400],['g1f3',-200,null,50,100,850]];
  const g={moves:line,timeControl:'180+0',decisionCounts:{w:10,b:10}};
  const models={
    e3:{sf19:{plain:{constant:1300}}},
    e4:{index:{line:{},single:{},sequence:{},local:{}},plain:{model:{constant:1300},offset:0,center:1300}},
    cal:{quality:{outcome:{slopePerPawn:.5},choice:{temperature:4}},
      movesOnly:{sf19:{model:{featureNames:['topRate'],center:[0],scale:[1],coefficients:[1000,500]}}}}
  };
  const [{rich}]=game(Chess,line,g.timeControl,packed,models,['w']);
  models.single={tree:{source:'rich',initial:1400,names:Object.keys(rich),impute:{},
    trees:[{name:'errorRate',cut:.08,left:{value:-100},right:{value:0}}]},offset:0};
  const control={role:'cal',sample:'general',y:1234,weight:3,q:[{n:10}],x:{single:[rich]},direct:[1400]};
  const model=fit(rows);
  const score=(r,m)=>rescore(Chess,models,g,'w',packed,r,m);
  const r=score(control,model);
  assert.equal(r.after.shipped-r.before.shipped,50);
  assert.equal(r.after.direct-r.before.direct,-100);
  assert(r.after.monotone>r.before.monotone);
  assert.throws(()=>score({...control,direct:[1350]},model));
  const training=score({...control,role:'fit',sample:'lower',weight:1});
  assert.equal(training.w,.25);
  assert.equal(predict(model,training.x),r.before.monotone);
  assert.throws(()=>score({...control,role:'test'},model));
});

const sample=(y,direct,monotone,w=1)=>({n:20,y,w,band:band(y),before:{direct,shipped:direct,monotone}});
test('Risk includes equality on each scale, with weighted errors and explicit empty support',()=>{
  const data=report([sample(800,805,764),sample(1300,1300,1200,3)]);
  const {general:g}=data.groups;
  assert.equal(g.raw.strength.comparison.direct.further.n,1);
  assert.equal(g.raw.strength.comparison.direct.further.rate,.75);
  assert.equal(g.shown.strength.comparison.direct.further.n,2);
  assert.equal(g.raw.strength.stats.monotone.mae,84);
  assert.equal(g.shown.strength.stats.monotone.mae,87.5);
  assert.equal(g.raw.response.monotone.up.rate,null);
  assert.equal(data.groups.below.raw.strength.comparison.direct.gain.point,null);
  assert.equal(data.response,false);
  assert.equal(data.pass,false);
});

test('Response alone cannot pass safety, and an observed raw reversal aborts',()=>{
  const a=sample(700,1100,1000);
  a.loss=.4;a.after={direct:900,shipped:1100,monotone:1200};
  const result=report([a,sample(1600,1500,1450)]);
  assert(result.response);
  assert(!result.gates.direct.shown.noFurther&&!result.pass);
  a.after.monotone=a.before.monotone;
  assert.throws(()=>report([a]));
});
