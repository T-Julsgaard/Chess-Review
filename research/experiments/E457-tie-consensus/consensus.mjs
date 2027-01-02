import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';

const baselines=['rms','peers','candidate'];
const votes=['before','after','moves','direct'];
const rules={all:votes,percentiles:['before','after'],estimates:['moves','direct'],
  cross:['before','moves'],...each(votes,k=>[k])};
const count=(rows,f)=>rows.filter(f).length;
function direction([a,b],k){
  const x=a[k]?.shown,y=b[k]?.shown;
  assert(Number.isFinite(x)&&Number.isFinite(y));
  return Math.sign(x-y);
}
export function agree(pair,keys=votes){
  assert(keys.length);
  const x=keys.map(k=>direction(pair,k));
  return x.every(v=>v===x[0])?x[0]:0;
}
export function decision(pair,base){
  return direction(pair,base)||agree(pair);
}
export function validate(games,base){
  assert.equal(games.length,3);
  const matrix=games.map(a=>games.map(b=>decision([a,b],base)));
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const raw=direction([games[i],games[j]],base);
    if(raw)assert.equal(matrix[i][j],raw);
    assert.equal(matrix[i][j]+matrix[j][i],0);
    for(let k=0;k<3;k++)if(matrix[i][j]>0&&matrix[j][k]>0)assert(matrix[i][k]>0);
  }
  const flat=games.every(g=>g[base].shown===games[0][base].shown);
  return {flat,distinguished:flat&&matrix.some(row=>row.some(v=>v!==0))};
}
export function limits(values,seed){
  if(values.length<40||values.every(v=>v===values[0]))return null;
  const draws=new Float64Array(5000);
  for(let i=0;i<draws.length;i++){
    let total=0;
    for(let j=0;j<values.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      total+=values[Math.floor(seed/2**32*values.length)];
    }
    draws[i]=total/values.length;
  }
  draws.sort();
  return draws[124]<draws[4874]?[draws[124],draws[4874]]:null;
}
export function study(pairs,base,seed){
  const tied=pairs.filter(p=>direction(p,base)===0);
  const n=pairs.length,ties=tied.length;
  const audit=each(Object.keys(rules),k=>{
    const v=tied.map(p=>agree(p,rules[k]));
    const correct=count(v,x=>x===1),wrong=count(v,x=>x===-1),resolved=correct+wrong;
    return {correct,wrong,resolved,remaining:ties-resolved,
      coverage:ties?resolved/ties:null,accuracy:resolved?correct/resolved:null,
      gain:n?(correct-wrong)/(2*n):null};
  });
  const result=audit.all;
  const diff=pairs.map(p=>(decision(p,base)-direction(p,base))/2);
  assert.equal(diff.reduce((a,b)=>a+b,0),(result.correct-result.wrong)/2);
  const used=diff.filter(v=>v!==0).map(v=>Number(v>0));
  return {n,ties,ceiling:n?ties/(2*n):null,audit,change:limits(diff,seed),accuracy:limits(used,seed+1)};
}
export function evaluateTies(rows){
  let seed=457;
  const group=players=>each(baselines,b=>{
    const checks=players.map(p=>validate(p.games,b));
    const pairs=players.map(p=>p.pair).filter(Boolean);
    const test=pool=>{const r=study(pool,b,seed);seed+=2;return r;};
    return {players:players.length,flat:count(checks,v=>v.flat),distinguished:count(checks,v=>v.distinguished),
      all:test(pairs),exceptional:test(players.filter(p=>p.exceptional).map(p=>p.pair)),
      incomplete:test(pairs.filter(p=>p.some(g=>g.unsupported))),
      account:test(pairs.filter(p=>p.every(g=>g[b].shown===display(g.y))))};
  });
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(['cal','general'],k=>{
    const set=samples[k],v=set.lower.rms.all,a=v.audit.all;
    return {possible:v.ties>=40,support:a.resolved>=40,positive:!!v.accuracy&&v.accuracy[0]>.5,
      coverage:a.coverage!==null&&a.coverage>=.25,
      protection:['below','midLow','midHigh'].every(b=>['all','exceptional','incomplete'].every(z=>{
        const m=set[b].rms[z].audit.all;return m.correct>=m.wrong;
      }))};
  });
  return {samples,screen};
}
