import assert from 'node:assert/strict';
import {weight} from '../E313-narrow-peers/model.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {apply,compare} from '../E452-rating-contrasts/ratings.mjs';
import {knots,segments,quality} from '../E454-paired-loss/fit.mjs';
import {percentile} from '../E454-paired-loss/compare.mjs';

const sum=a=>a.reduce((s,x)=>s+x,0);
const count=(rows,f)=>rows.filter(f).length;
const width=knots.slice(1).map((v,i)=>v-knots[i]);
const norm=x=>x.map(v=>v/sum(x));
const shown=x=>({shown:x});
const rms=inputs=>qualities(inputs.map(([bestExpected,quality])=>({eligible:true,bestExpected,quality}))).rms;

export function contribution(inputs,b=width){
  const coefs=norm(b);
  let largest=-1,i=-1,peak=-1,total=0,tail=0,mass=0;
  const terms=[];
  for(const [j,[best,q]] of inputs.entries()){
    const w=weight(best,.05);
    const x=segments([[1,q]]);
    const term=w*sum(x.map((v,k)=>v*coefs[k]));
    terms.push(term);mass+=w;total+=term;tail+=w*x.at(-1)*coefs.at(-1);
    if(w>0&&q<100&&(i<0||q<inputs[i][1]))i=j;
    if(term>largest){largest=term;peak=j;}
  }
  assert(total>0&&i>=0);
  const check=100*(1-Math.sqrt(total/mass));
  assert(Math.abs(check-quality(segments(inputs),b))<1e-8);
  const edited=inputs.map((v,j)=>i===j?[v[0],100]:v);
  return {i,peak,share:largest/total,selected:terms[i]/total,tail:tail/total,
    other:terms[i]<largest,edited};
}
const methods=['rms','learned'];
const stages=['quality','percentile','fixedRank','fixedRaw','fixedDisplay','rank','raw','display',
  'editQuality','editPercentile','editDisplay'];
function attributes(g,b){
  const a=contribution(g.quality),c=contribution(g.quality,b);
  assert.equal(a.i,c.i);assert.deepEqual(a.edited,c.edited);
  const edited=[rms(a.edited),quality(segments(c.edited),b)];
  const out=[a,c].map((v,i)=>{
    const {share,selected,tail,other}=v;
    return {share,selected,tail,other,editQuality:shown(edited[i])};
  });
  return {rms:out[0],learned:out[1]};
}
function attach(pool,peers,k){
  const ordered=peers.map(v=>v.quality).sort((a,b)=>a-b);
  const jobs=[];
  for(const g of pool){
    const row=g.impact[k],base=k==='rms';
    row.quality=base?g.plain:g.learned;
    row.percentile=base?g.before:g.after;
    row.editPercentile=shown(percentile(ordered,row.editQuality.shown));
    assert(row.editQuality.shown>=row.quality.shown);
    assert(row.editPercentile.shown>=row.percentile.shown);
    if(!base)jobs.push({y:g.y,start:g.start,n:g.n,squares:row.quality.shown,g,edit:false});
    jobs.push({y:g.y,start:g.y,n:g.n,squares:row.editQuality.shown,g,edit:true});
  }
  apply(jobs,{bandwidth:200,peers},'rms');
  for(const {g,edit,rms,rmsFixed} of jobs){
    const row=g.impact[k];
    if(!edit){
      assert.deepEqual(rms,g.candidate);
      row.fixedDisplay=rmsFixed;
      continue;
    }
    const original=k==='rms'?g.rms:g.candidate;
    if(k==='rms')row.fixedDisplay=g.rmsFixed;
    else assert.deepEqual(rms,g.improved);
    assert(rms&&row.fixedDisplay&&rms.raw>=original.raw&&rms.shown>=original.shown);
    row.fixedRank=shown(row.fixedDisplay.percentile);
    row.fixedRaw=shown(row.fixedDisplay.raw);
    row.rank=shown(original.percentile);
    row.raw=shown(original.raw);
    row.display=original;row.editDisplay=rms;
  }
}
export function summarize(rows){
  const mean=f=>rows.length?sum(rows.map(f))/rows.length:null;
  return {n:rows.length,share:mean(v=>v.share),selected:mean(v=>v.selected),tail:mean(v=>v.tail),
    majority:count(rows,v=>v.share>.5),different:count(rows,v=>v.other),
    up300:count(rows,v=>v.editDisplay.shown-v.display.shown>=300),
    up25:count(rows,v=>v.editPercentile.shown-v.percentile.shown>=25)};
}
const order=(p,k)=>Math.sign(p[0][k].shown-p[1][k].shown);
export function transition(x,y){
  assert.equal(x.length,y.length);
  const t={gain:0,loss:0,toTie:0,toLoss:0,win:0,tie:0,reverse:0};
  for(let i=0;i<x.length;i++){
    const a=x[i],b=y[i];
    assert([1,0,-1].includes(a)&&[1,0,-1].includes(b));
    if(a!==1&&b===1)t.gain++;
    if(a===1&&b!==1){t.loss++;if(b===0)t.toTie++;else t.toLoss++;}
    if(b===1)t.win++;else if(b===0)t.tie++;else t.reverse++;
  }
  return {...t,delta:x.length?(sum(y)-sum(x))/(2*x.length):null};
}
const path=['percentile','quality','fixedRaw','raw','display'];
export function breakdown(effects){
  const result={};
  for(let i=1;i<path.length;i++){
    const a=effects[path[i-1]].delta,b=effects[path[i]].delta;
    result[path[i]]=a===null||b===null?null:b-a;
  }
  if(effects.display.delta!==null)
    assert(Math.abs(sum(Object.values(result))+effects.percentile.delta-effects.display.delta)<1e-10);
  return result;
}
const edges=[['quality','percentile'],['quality','fixedRank'],['fixedRank','fixedRaw'],
  ['fixedRaw','fixedDisplay'],['fixedRank','rank'],['rank','raw'],['fixedRaw','raw'],['raw','display']];
export function table(pairs,next){
  const signs=each(methods,m=>each(stages,k=>pairs.map(p=>order(p.map(g=>g.impact[m]),k))));
  const effects=each(stages,k=>{
    const t=transition(signs.rms[k],signs.learned[k]);
    if(['fixedRank','fixedRaw','fixedDisplay','rank','raw'].includes(k))return t;
    const c=compare(pairs.map(p=>p.map(g=>({a:g.impact.rms[k],b:g.impact.learned[k]}))),'a','b',next());
    assert.equal(c.delta,t.delta);assert.equal(c.missing,0);
    return {...t,ci:c.ci};
  });
  const steps=each(methods,m=>Object.fromEntries(edges.map(([x,y])=>[x+'_'+y,transition(signs[m][x],signs[m][y])])));
  const edits=each(['quality','percentile','display'],k=>{
    const after='edit'+k[0].toUpperCase()+k.slice(1);
    const diff=i=>Number(signs.learned[k][i]===1)-Number(signs.rms[k][i]===1);
    const later=i=>Number(signs.learned[after][i]===1)-Number(signs.rms[after][i]===1);
    let lossGone=0,gainGone=0;
    for(let i=0;i<pairs.length;i++){
      if(diff(i)===-1&&later(i)!==-1)lossGone++;
      if(diff(i)===1&&later(i)!==1)gainGone++;
    }
    return {lossGone,gainGone};
  });
  return {n:pairs.length,effects,steps,edits,path:breakdown(effects)};
}
export function diagnose(rows,reference,folds,models){
  for(const [f,{b}] of models.entries()){
    const ref=reference.filter((_,i)=>folds[i]!==f);
    const pool=rows.filter(p=>p.pool===f).flatMap(p=>p.games);
    for(const g of pool)g.impact=attributes(g,b);
    for(const k of methods)attach(pool,ref.map(r=>({rating:r.rating,weight:1,
      quality:k==='rms'?r.rms:quality(r.segments,b)})),k);
    console.log('verified influence',f,pool.length);
  }
  let seed=455;
  const group=players=>{
    const pairs=players.map(p=>p.pair).filter(Boolean);
    const test=rows=>table(rows,()=>seed++);
    const games=players.flatMap(p=>p.games);
    return {impact:each(methods,k=>summarize(games.map(g=>g.impact[k]))),all:test(pairs),
      incomplete:test(pairs.filter(p=>p.some(g=>g.unsupported))),
      exceptional:test(players.filter(p=>p.exceptional).map(p=>p.pair)),
      cleanOnly:test(pairs.filter(([a,b])=>a.early&&!b.early)),
      worseOnly:test(pairs.filter(([a,b])=>!a.early&&b.early)),
      neither:test(pairs.filter(p=>p.every(g=>!g.early)))};
  };
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(['cal','general'],k=>{
    const {impact,all:{effects:e}}=samples[k].below;
    return {rawWorse:e.quality.delta<0,concentrated:impact.learned.majority>impact.rms.majority,
      improved:e.editQuality.delta>e.quality.delta};
  });
  return {samples,screen};
}
