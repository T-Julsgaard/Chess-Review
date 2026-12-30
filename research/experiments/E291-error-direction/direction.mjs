import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';
import {folds} from './folds.mjs';

const clip=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
const keys=['top','openingCp','middleCp','near10','cpMean','wdlLarge','balanced',
  'length','legal','winning','losing','cpLarge','balancedTop','complexTop'];
export function features(r,e){
  const {plain,prior,stats}=r[e];
  const x={plain,prior,second:r.board,style:r.style.value,risk:r.risk,
    difference:r.board-plain,disagreement:prior-r.style.value,...r.habits};
  for(const k of keys)x[k]=stats[k];
  assert(Object.values(x).every(Number.isFinite));
  return x;
}

// Positive residual means the baseline overshoots. Fixed-action gains
// are bounded, so least squares on these targets estimates expected gain.
export function targets(error){
  return [error>0?100:error<0?-100:0,Math.abs(error)-Math.abs(error-150),
    Math.abs(error)-Math.abs(error+150)];
}
export function fit(rows,e,kind){
  assert(rows.length&&rows.every(r=>['train','reference'].includes(r.role)));
  const a=rows.map(r=>({rich:features(r,e),values:targets(r[e].plain-r.y)}));
  if(kind==='smooth'){
    return {kind,centers:a.map(({rich:x,values})=>[x.plain,x.second,x.prior,x.risk,values])};
  }
  assert.equal(kind,'tree');
  const models=[0,1,2].map(j=>fitMoves(a.map(r=>({split:'train',rich:r.rich,ratingTarget:r.values[j]})),
    {kind:'boost',depth:3,rounds:80,clock:false}));
  return {kind,models};
}
export function infer(model,x){
  if(model.kind==='tree')return model.models.map(m=>estimate(m,{rich:x}));
  const sums=[0,0,0];
  let total=8;
  for(const [a,b,c,d,values] of model.centers){
    const dist=((a-x.plain)/150)**2+((b-x.second)/175)**2+
      ((c-x.prior)/300)**2+((d-x.risk)/.2)**2;
    if(dist>25)continue;
    const w=Math.exp(-.5*dist);
    for(let i=0;i<3;i++)sums[i]+=w*values[i];
    total+=w;
  }
  return sums.map(n=>n/total);
}
export function correct({plain,base},[sign,down,up],{threshold,scale,raise,limit}){
  assert([plain,base,sign,down,up].every(Number.isFinite)&&Math.abs(plain-base)<=100.000001);
  const lower=sign>0?Math.max(0,down-threshold):0;
  const higher=sign<0?Math.max(0,up-threshold):0;
  const shift=clip((raise*higher-lower)*scale,-225,125)*clip((limit-plain)/200);
  return {hidden:Math.max(400,plain+shift),value:Math.max(400,base+shift)};
}
export function settings(){
  const out=[];
  for(const threshold of [0,10,25,40])
    for(const scale of [1,2,4])
      for(const raise of [0,.5,1])
        for(const limit of [1300,1550,1900])out.push({threshold,scale,raise,limit});
  return out;
}
const groups={
  beginner:r=>r.y<800,lower:r=>r.y>=800&&r.y<1000,
  typicalBelow:r=>r.role==='validation'&&r.y<800,
  typicalLower:r=>r.role==='validation'&&r.y>=800&&r.y<1000,
  ordinary:r=>r.role==='validation',midLow:r=>r.role==='validation'&&r.y>=1000&&r.y<1400,
  midHigh:r=>r.role==='validation'&&r.y>=1400&&r.y<1800,
  middle:r=>r.role==='validation'&&r.y>=1000&&r.y<1800,
  upper:r=>r.role==='validation'&&r.y>=1800
};
function summary(a){
  const out={};
  for(const [k,f] of Object.entries(groups)){
    const x=a.filter(f);
    out[k]={n:x.length,mae:mean(x.map(r=>Math.abs(r.value-r.y))),
      bias:mean(x.map(r=>r.value-r.y)),hidden:mean(x.map(r=>Math.abs(r.hidden-r.y))),
      low:mean(x.map(r=>Number(r.value<800))),changed:mean(x.map(r=>Number(r.value!==r.base)))};
  }
  return out;
}
export function screen(base,v){
  const gain=Object.fromEntries(Object.keys(groups).map(k=>[k,base[k].mae-v[k].mae]));
  const guard=['lower','midLow','midHigh','ordinary'].every(k=>gain[k]>=0)&&gain.upper>=-5&&
    v.middle.low-base.middle.low<=.01;
  return {gain,guard,pass:guard&&gain.beginner>=30&&v.beginner.hidden<base.beginner.hidden&&
    Math.abs(v.beginner.bias)<Math.abs(base.beginner.bias)};
}
function diagnostic(rows){
  const y=rows.map(r=>targets(r.plain-r.y));
  const stats=(list,j)=>mean(list.map(i=>(rows[i].scores[j]-y[i][j])**2));
  const idx=rows.map((_,i)=>i);
  const each=j=>{
    const recommended=idx.filter(i=>rows[i].scores[j]>0);
    return {n:recommended.length,rmse:Math.sqrt(stats(idx,j)),
      noChangeRmse:Math.sqrt(mean(y.map(r=>r[j]**2))),
      predicted:recommended.length?mean(recommended.map(i=>rows[i].scores[j])):null,
      actual:recommended.length?mean(recommended.map(i=>y[i][j])):null};
  };
  return {n:y.length,signBrier:mean(idx.map(i=>(clip(.5+rows[i].scores[0]/200)-(.5+y[i][0]/200))**2)),
    signAccuracy:mean(idx.map(i=>Number(Math.sign(rows[i].scores[0])===Math.sign(y[i][0])))),
    lower:each(1),raise:each(2)};
}
export function evaluate(rows,e){
  const train=rows.filter(r=>r.role==='train'),extra=rows.filter(r=>r.role==='reference');
  const dev=rows.filter(r=>r.role!=='train'&&r.y<2500);
  const control=dev.map(r=>({role:r.role,y:r.y,base:r[e].base,value:r[e].base,hidden:r[e].plain}));
  const base=summary(control),alternatives=[],diagnostics={},models={};
  for(const kind of ['tree','smooth'])for(const added of [false,true]){
    const name=kind+(added?'Plus':'');
    const full=models[name]=fit(added?train.concat(extra):train,e,kind);
    const held=added?folds.map(f=>fit(train.concat(extra.filter(r=>r.fold!==f)),e,kind)):null;
    const a=dev.map(r=>{
      const m=added&&r.role==='reference'?held[r.fold]:full;
      return {role:r.role,y:r.y,base:r[e].base,plain:r[e].plain,scores:infer(m,features(r,e))};
    });
    diagnostics[name]={ordinary:diagnostic(a.filter(r=>r.role==='validation')),
      beginner:diagnostic(a.filter(r=>r.y<800)),lower:diagnostic(a.filter(r=>r.y>=800&&r.y<1000))};
    for(const setting of settings()){
      const stats=summary(a.map(r=>({...r,...correct(r,r.scores,setting)})));
      alternatives.push({name,setting,stats,...screen(base,stats)});
    }
  }
  alternatives.sort((a,b)=>b.gain.beginner-a.gain.beginner);
  const summarize=x=>x&&{name:x.name,setting:x.setting,gain:x.gain,pass:x.pass};
  const families=Object.fromEntries(Object.keys(models).map(name=>{
    const a=alternatives.filter(x=>x.name===name);
    return [name,{best:summarize(a[0]),protected:summarize(a.find(x=>x.guard&&x.gain.beginner>0))??null,
      improve:a.filter(x=>x.gain.beginner>0).length,
      margin:a.filter(x=>x.gain.beginner>=30).length}];
  }));
  const overview={count:alternatives.length,passed:alternatives.filter(x=>x.pass).length,families,
    best:summarize(alternatives[0]),protected:summarize(alternatives.find(x=>x.guard&&x.gain.beginner>0))??null,
    middle:summarize(alternatives.find(x=>x.gain.midLow>=0&&x.gain.midHigh>=0&&x.gain.beginner>0))??null};
  return {base,alternatives,diagnostics,overview,models};
}
