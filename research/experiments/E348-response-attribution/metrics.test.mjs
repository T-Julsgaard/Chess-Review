import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {estimate} from '../E282-rating-models/moves.mjs';
import {game} from '../E315-moves-recognition/model.mjs';
import {band,intervention} from '../E341-move-response/metrics.mjs';
import {blocks,each,shapley,decompose} from './attribute.mjs';
import {report} from './metrics.mjs';
import {rescore} from './rescore.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-8);
const split=(name,left,right,cut=.5)=>({name,cut,
  left:typeof left==='number'?{value:left}:left,right:typeof right==='number'?{value:right}:right});
const model=(x,trees,initial=1400)=>({source:'rich',initial,names:Object.keys(x),impute:{},trees});
const orig={base:0,shipped:0,seq:0,s2:0,x:0,z:0,board_fixed:3};
const changed={base:1,shipped:1,seq:1,s2:1,x:1,z:1,board_fixed:3};
const seq=['seq','s2'];

function permutations(a){
  if(!a.length)return [[]];
  return a.flatMap((v,i)=>permutations(a.filter((_,j)=>i!==j)).map(p=>[v,...p]));
}

test('exact Shapley values share interactions and preserve null blocks',()=>{
  const values=Array.from({length:16},(_,i)=>10+5*(i&1)-((i&6)===6?30:0));
  const parts=shapley(values);
  near(parts.base,5);near(parts.shipped,-15);near(parts.sequence,-15);near(parts.remaining,0);
  assert.throws(()=>shapley([1,2]));
});

test('tree path attribution agrees with exhaustive block and feature orders',()=>{
  const trees=[
    split('seq',split('x',7,split('s2',15,45)),split('base',split('shipped',3,6),-10)),
    split('base',split('seq',30,split('s2',27,8)),split('shipped',-2,10)),
    split('x',split('z',40,split('seq',-10,63)),split('s2',-3,split('z',4,22))),
    split('x',split('x',11,999),split('x',-999,15)),
    split('x',split('base',-39,split('x',-5,100,-.2)),split('seq',4,7)),
    split('board_fixed',100,split('s2',9,0))
  ];
  const tree=model(orig,trees);
  for(const [a,b] of [[orig,changed],[changed,orig],[orig,{...changed,x:0,seq:0}]]){
    const explain=decompose(tree,a,b,seq);
    const total=each(tree.names,()=>0);
    let count=0;
    for(const order of permutations(blocks)){
      let choices=[[]];
      for(const k of order){
        const names=tree.names.filter(n=>explain.groups[n]===k);
        choices=choices.flatMap(v=>permutations(names).map(p=>v.concat(p)));
      }
      for(const list of choices){
        const rich={...a};
        let score=estimate(tree,{rich});
        for(const name of list){
          rich[name]=b[name];
          const next=estimate(tree,{rich});
          total[name]+=next-score;
          score=next;
        }
        count++;
      }
    }
    assert.equal(count,288);
    for(const k of tree.names)near(explain.feature[k],total[k]/count);
  }
});

test('display attribution rounds coalitions and honors clipping, not rounded raw effects',()=>{
  const tree=model(orig,[split('base',0,15),split('seq',0,10)],1000);
  const x=decompose(tree,orig,changed,seq);
  near(x.raw.parts.base,15);near(x.raw.parts.sequence,10);
  near(x.shown.parts.base,25);near(x.shown.parts.sequence,25);
  assert.equal(x.shown.reverted.sequence,1000);
  for(const initial of [-40,5000]){
    const edge=decompose({...tree,initial},orig,changed,seq);
    assert.equal(edge.shown.after,edge.shown.before);
  }
  assert.throws(()=>decompose(tree,orig,{...changed,board_fixed:4},seq));
  assert.throws(()=>decompose(tree,orig,{...changed,x:NaN},seq));
  assert.throws(()=>decompose(tree,orig,changed,['missing']));
});

test('E341 corrects the earliest maximum only, retaining the original evidence',()=>{
  const moves=Array.from({length:10},(_,i)=>({ply:2*i+1,loss:.10,top:false,quality:41,cpLoss:90,bestExpected:.8}));
  const pairs=moves.flatMap(()=>[[{},{}],null]);
  const losses=moves.map(()=>.09);
  assert.equal(intervention(moves,pairs,losses),null);
  losses[2]=losses[6]=.10;
  const fixed=intervention(moves,pairs,losses);
  assert.equal(fixed.i,2);
  assert.deepEqual(fixed.pairs[4],[pairs[4][0]]);
  assert.equal(fixed.moves[2].played,.8);
  assert.equal(fixed.moves[2].quality,100);
  assert.equal(fixed.moves[2].loss,0);
  assert.equal(fixed.moves[2].cpLoss,0);
  assert.equal(fixed.moves[6],moves[6]);
  assert.equal(fixed.pairs[12],pairs[12]);
  assert.equal(moves[2].loss,.10);
});

test('artificial sparse line round trips through E315 and isolates an inverted tree split',()=>{
  const line=Array(5).fill(['g1f3','g8f6','f3g1','f6g8']).flat();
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
  assert.equal(Object.keys(rich).length,118);
  models.single={tree:model(rich,[split('errorRate',-100,0,.08)]),offset:0};
  const control={y:1234,weight:3,q:[{n:10}],x:{single:[rich]},direct:[1400]};
  const r=rescore(Chess,models,g,'w',packed,control);
  near(r.explain.raw.parts.sequence,-100);
  near(r.explain.feature.errorRate,-100);
  assert.equal(r.after.shipped-r.before.shipped,50);
  assert.equal(r.explain.shown.after,1300);
  assert.throws(()=>rescore(Chess,models,g,'w',packed,{...control,direct:[1350]}));
});

function row(y,w,base,seqValue){
  const tree=model(orig,[split('base',0,base),split('seq',0,seqValue)]);
  const explain=decompose(tree,orig,changed,seq);
  const before={direct:explain.raw.before,base:0,shipped:0};
  const after={direct:explain.raw.after,base:1,shipped:1};
  return {y,w,band:band(y),n:16,before,after,explain,loss:.3,flat:false,clean:false,zero:false};
}

test('weighted rates, severe drops, ablations and hidden drops stay distinct',()=>{
  const a=row(750,1,0,-10),b=row(1200,3,-150,50),c=row(1450,4,50,-40);
  const data=report([a,b,c,row(2100,4,-125,0)]);
  const u=data.groups.under2000;
  assert.equal(u.players.n,3);
  assert.equal(u.methods.direct.raw.down.n,2);
  assert.equal(u.methods.direct.raw.down.rate,.5);
  assert.equal(u.methods.direct.shown.down.rate,3/8);
  assert.equal(u.methods.direct.shown.hiddenDrop.n,1);
  assert.equal(u.methods.direct.shown.down100.n,1);
  assert.equal(u.attribution.raw.down.ablation.base.removed.n,1);
  assert.equal(u.attribution.raw.down.ablation.base.introduced.n,1);
  near(u.attribution.raw.down.blocks.base.mean,-112.5);
  near(u.attribution.raw.down.blocks.base.negativeShare,450/460);
  assert.equal(u.attribution.raw.down.inputs.base.down.n,0);
  assert.equal(u.attribution.raw.down.inputs.shipped.up.n,2);
  assert.equal(data.groups.beginner.players.n,1);
  assert.equal(data.groups.middle.players.n,2);
  assert.equal(data.groups.general.methods.direct.raw.down.n,3);
  assert.equal(data.difference.raw.lower,null);
});

test('no qualifying intervention is separate from zero observed declines',()=>{
  const empty=report([{y:800,w:1,band:'lower',n:10}]);
  assert.equal(empty.found.raw,null);
  assert.equal(empty.groups.general.methods.direct.raw.down.rate,null);
  const stable=report([row(700,1,0,50),row(701,1,0,50)]);
  assert.equal(stable.found.raw,false);
  assert.equal(stable.difference.raw.point,0);
  assert.equal(stable.difference.raw.upper,null);
  assert.throws(()=>report([{...row(1000,2,0,0),band:'below'}]));
});
