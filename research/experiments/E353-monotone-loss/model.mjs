import assert from 'node:assert/strict';

const fixed=['length','mobility','castle','central','earlyQueen','development','earlyRepeat','edge',
  'earlyPawns','earlyTakes','fileCenter','progress','range','captures','trade','exchange','profit',
  'miss','undefended','unsafe','support','withdraw','repeat','inCheck','givesCheck','loss','minorLoss',
  'pawnLoss','worst',...Array.from('pnbrqk',p=>'piece_'+p),'escapeRate','freeTaken'];
for(const name of ['kingWalk','repeat','backtrack','developed','pawnDouble','pawnPush',
  'pawnWing','activeMinor','queenQuiet','rookQuiet','exposed','connects','opportunity','overlook']){
  fixed.push('early_'+name,'later_'+name);
}
const contested=m=>m.bestExpected>.05&&m.bestExpected<.95;
const groups={all:()=>true,early:m=>m.ply<=20,later:m=>m.ply>20,live:contested,
  outside:m=>!contested(m)};
const avg=(a,fn)=>a.reduce((s,v,i)=>s+Number(fn(v,i)),0)/(a.length||1);
const lossKey=k=>k.startsWith('L_');
const meanLoss='L_all_mean';

// Only these numeric inputs are ever passed to the fitted trees. In
// particular never use a learned baseline or player metadata at inference.
export function features(board,moves,losses){
  assert(moves.length>=10&&moves.length===losses.length);
  assert(losses.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert(moves.every(m=>Number.isInteger(m.ply)&&m.ply>0&&m.bestExpected>=0&&m.bestExpected<=1));
  const x=Object.fromEntries(fixed.map(k=>['board_'+k,board[k]]));
  x.decisions=moves.length;
  x.draw=avg(moves,m=>m.draw);
  x.balanced=avg(moves,m=>m.balanced);
  x.pieces=avg(moves,m=>m.material);
  x.best=avg(moves,m=>m.bestExpected);
  x.winning=avg(moves,m=>m.bestExpected>=.95);
  x.losing=avg(moves,m=>m.bestExpected<=.05);
  for(const [k,accept] of Object.entries(groups)){
    const a=losses.filter((_,i)=>accept(moves[i])),p='L_'+k+'_';
    x['n_'+k]=a.length;
    x[p+'mean']=avg(a,v=>v);
    x[p+'square']=avg(a,v=>v*v);
    x[p+'root']=avg(a,Math.sqrt);
    for(const t of [.01,.05,.10,.25])x[p+'rate'+t]=avg(a,v=>v>=t);
  }
  const sorted=losses.slice().sort((a,b)=>b-a);
  for(let i=0;i<4;i++)x['L_worst'+(i+1)]=sorted[i];
  x.L_adjacent=avg(losses.slice(1),(v,i)=>Math.min(v,losses[i]));
  assert(Object.values(x).every(Number.isFinite));
  return x;
}

const slope=300,rate=.04,rounds=240,min=40,bins=32;
const cap=r=>Math.min(250,Math.max(-250,r));
export function gradient(y,direct,prediction){
  const r=y-prediction;
  const excess=Math.max(0,Math.abs(r)-Math.abs(y-direct));
  const penalty=1+Number(y>=1000&&y<1800)+Number(direct<=y&&prediction<y);
  return cap(r)+penalty*Math.sign(r)*cap(excess);
}

function column(rows,name){
  const sorted=Float64Array.from(rows,r=>r.x[name]).sort();
  const cuts=Array.from(new Set(Array.from({length:bins-1},(_,i)=>
    sorted[Math.ceil(sorted.length*(i+1)/bins)-1]))).filter(t=>t<sorted.at(-1));
  const values=Uint8Array.from(rows,({x})=>{
    let j=0;
    while(j<cuts.length&&x[name]>cuts[j])j++;
    return j;
  });
  return {name,cuts,values,loss:lossKey(name)};
}

// For each fixed board the tree is a constant or one nonincreasing step.
// No loss split has descendants other than its two constrained constants.
function grow(cols,indices,weights,grad,depth){
  let total=0,mass=0;
  for(const i of indices){total+=grad[i];mass+=weights[i];}
  const leaf=()=>({value:rate*total/mass});
  if(indices.length<2*min)return leaf();
  let best=0,split;
  const count=new Uint32Array(bins),w=new Float64Array(bins),g=new Float64Array(bins);
  for(const col of cols){
    if(!col.cuts.length||(!col.loss&&depth>=2))continue;
    count.fill(0);w.fill(0);g.fill(0);
    for(let i=0;i<indices.length;i++){
      const n=indices[i],j=col.values[n];
      count[j]++;w[j]+=weights[n];g[j]+=grad[n];
    }
    let left=0,wl=0,gl=0;
    for(let j=0;j<col.cuts.length;j++){
      left+=count[j];wl+=w[j];gl+=g[j];
      if(left<min||indices.length-left<min)continue;
      const wr=mass-wl,l=gl/wl,r=(total-gl)/wr;
      if(col.loss&&l<=r)continue;
      const gain=wl*wr*(l-r)**2/mass;
      if(gain>best){
        best=gain;
        split={col,j,l,r};
      }
    }
  }
  if(!split)return leaf();
  const {col,j,l,r}=split;
  const node={name:col.name,cut:col.cuts[j]};
  if(col.loss)return {...node,left:{value:rate*l},right:{value:rate*r}};
  const a=[],b=[];
  for(const i of indices)(col.values[i]<=j?a:b).push(i);
  return {...node,left:grow(cols,a,weights,grad,depth+1),right:grow(cols,b,weights,grad,depth+1)};
}

const value=(tree,x)=>{
  while(tree.name)tree=x[tree.name]<=tree.cut?tree.left:tree.right;
  return tree.value;
};
export function verify(model){
  const {initial,trees,names}=model;
  assert.equal(model.slope,slope);
  assert(Number.isFinite(initial)&&trees.length===rounds);
  assert.deepEqual(names,schema);
  const check=(node,depth,terminal)=>{
    if(!node.name){assert(Number.isFinite(node.value));return;}
    assert(!terminal&&Number.isFinite(node.cut)&&names.includes(node.name));
    const loss=lossKey(node.name);
    assert(depth<2||loss);
    check(node.left,depth+1,loss);
    check(node.right,depth+1,loss);
    if(loss)assert(node.left.value>=node.right.value);
  };
  for(const tree of trees)check(tree,0,false);
}
const schema=Object.keys(features(Object.fromEntries(fixed.map(k=>[k,0])),
  Array(10).fill({ply:1,bestExpected:.5,balanced:0,material:32,draw:0}),Array(10).fill(0)));
function validate(x){
  const keys=Object.keys(x);
  assert(keys.length===schema.length&&schema.every((k,j)=>k===keys[j]&&Number.isFinite(x[k])));
}
export function predict(model,x){
  validate(x);
  let p=model.initial-model.slope*x[meanLoss];
  for(const tree of model.trees)p+=value(tree,x);
  assert(Number.isFinite(p));
  return p;
}

export function fit(rows){
  assert(rows.length>=2*min);
  let mass=0,total=0;
  for(const {role,y,direct,x,w} of rows){
    assert(role==='fit'&&Number.isFinite(direct)&&Number.isFinite(y)&&y>0&&y<2500);
    assert(w===1||w===.25);
    validate(x);
    total+=w*(y+slope*x[meanLoss]);mass+=w;
  }
  const model={names:schema.slice(),initial:total/mass,slope,trees:[]};
  const cols=schema.map(k=>column(rows,k)),indices=rows.map((_,i)=>i);
  const p=Float64Array.from(rows,r=>model.initial-slope*r.x[meanLoss]);
  const weights=Float64Array.from(rows,r=>r.w),grad=new Float64Array(rows.length);
  for(let j=0;j<rounds;j++){
    for(let i=0;i<rows.length;i++){
      const {y,direct}=rows[i];
      grad[i]=weights[i]*gradient(y,direct,p[i]);
    }
    const tree=grow(cols,indices,weights,grad,0);
    model.trees.push(tree);
    for(let i=0;i<rows.length;i++)p[i]+=value(tree,rows[i].x);
  }
  verify(model);
  return model;
}
