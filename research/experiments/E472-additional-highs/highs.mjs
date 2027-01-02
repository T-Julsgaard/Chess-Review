import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {edit} from '../E467-mating-decision/mate.mjs';
import {direction,predict} from '../E471-prior-performance/history.mjs';

const sign=d=>d>=.05-1e-12?1:d<=-.05+1e-12?-1:0;
const decile=x=>x>=.9?1:x<=.1?-1:0;
export function choice({global,joint}){
  assert([global,joint].every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  const initial=decile(global),candidate=decile(joint);
  const added=!initial&&candidate===1;
  return {global,initial,candidate,added,final:added?1:initial};
}
export function labels(facts){
  const [a,b,c]=facts;
  const {primary,strong}=direction(facts);
  const prior=(a.adverse+b.adverse)/(a.n+b.n);
  assert.equal(sign(prior-c.rate),primary);
  return {prior,rate:c.rate,right:primary===1,wrong:primary===-1,
    bothRight:strong===1,bothWrong:strong===-1,
    clean:c.adverse===0&&c.n>=20,adverse:c.adverse>=2&&c.rate>=.1-1e-12,
    realized:c.realized>0,mateError:!!(c.offered||c.missed)};
}
export function weights(rows){
  const neutral=rows.filter(v=>v.initial===0);
  const n=neutral.filter(v=>v.added).length;
  if(!n)return rows.map(()=>0);
  const scores=neutral.map(v=>v.global).sort((a,b)=>b-a),cut=scores[n-1];
  const above=scores.filter(v=>v>cut).length,at=scores.filter(v=>v===cut).length;
  const w=rows.map(v=>v.initial?0:v.global>cut?1:v.global===cut?(n-above)/at:0);
  assert(Math.abs(w.reduce((s,v)=>s+v,0)-n)<1e-8);
  return w;
}
export function alternate(v,rows){
  assert(rows.length>1);
  let right=0,wrong=0,n=0;
  for(const other of rows){
    if(other===v)continue;
    const d=sign(other.prior-v.rate);
    if(d===1)right++;
    if(d===-1)wrong++;
    n++;
  }
  assert.equal(n,rows.length-1);
  return {expectedRight:right/n,expectedWrong:wrong/n};
}
const fields=['right','wrong','bothRight','bothWrong','clean','adverse','realized','mateError'];
const sum=(a,f)=>a.reduce((s,v)=>s+Number(f(v)),0);
export function report(rows){
  const tally=weight=>({n:sum(rows,weight),...each(fields,k=>sum(rows,v=>weight(v)*Number(v[k])))});
  const initial=tally(v=>v.initial===1),joint=tally(v=>v.candidate===1);
  const retained=tally(v=>v.initial===1&&v.candidate===1);
  const missed=tally(v=>v.initial===1&&v.candidate!==1);
  const conflict=tally(v=>v.initial===-1&&v.candidate===1);
  const added=tally(v=>v.added),after=tally(v=>v.final===1);
  const matched=tally(v=>v.weight);
  const overlap=sum(rows,v=>v.added?v.weight:0);
  const expected=each(['expectedRight','expectedWrong'],k=>sum(rows,v=>v.added?v[k]:0));
  // Agreement for a low flag means deterioration. Absolute third-game
  // outcomes such as realized losses keep their original definitions.
  const lows=key=>{
    const v=tally(row=>row[key]===-1);
    return {...v,right:v.wrong,wrong:v.right,bothRight:v.bothWrong,bothWrong:v.bothRight};
  };
  const low=lows('initial'),lowAfter=lows('final'),lowJoint=lows('candidate');
  assert(rows.every(v=>v.initial===0||v.final===v.initial));
  assert.deepEqual(low,lowAfter);
  for(const k of ['n',...fields]){
    assert.equal(initial[k],retained[k]+missed[k]);
    assert.equal(joint[k],retained[k]+added[k]+conflict[k]);
    assert.equal(after[k],initial[k]+added[k]);
  }
  assert(Math.abs(added.n-matched.n)<1e-8);
  const pass=!added.wrong&&!added.adverse&&added.clean>=matched.clean-1e-8;
  return {players:rows.length,initial,joint,retained,missed,conflict,added,after,matched,overlap,
    expected,low,lowJoint,pass};
}
export function evaluate(rows,edits,refs,baseline){
  const forecasts=rows.map(p=>choice(predict(p,refs)));
  const scored=rows.map((p,i)=>{
    const facts=p.games.map((g,t)=>edit(g,edits[3*i+t]).tactics);
    return {...forecasts[i],...labels(facts),sample:p.sample,band:p.band};
  });
  const samples=each(Object.keys(baseline.samples),s=>{
    const group=scored.filter(r=>r.sample===s),old=baseline.samples[s].byBand;
    const byBand=each(Object.keys(old),b=>{
      const cell=group.filter(r=>r.band===b),w=weights(cell);
      for(const [i,v] of cell.entries()){
        v.weight=w[i];
        if(v.added)Object.assign(v,alternate(v,cell));
      }
      const result=report(cell);
      assert.equal(result.players,old[b].n);
      for(const [key,method,side] of [['initial','global','high'],['joint','joint','high'],
        ['low','global','low'],['lowJoint','joint','low']]){
        for(const k of ['n','right','wrong'])assert.equal(result[key][k],old[b].main[method][side][k]);
      }
      return result;
    });
    const beginners=report(group.filter(v=>['below','lower'].includes(v.band)));
    return {beginners,byBand,pass:beginners.added.right>0&&Object.values(byBand).every(g=>g.pass)};
  });
  const combined=report(scored.filter(r=>r.sample!=='supplement'));
  return {combined,samples,pass:samples.cal.pass&&samples.general.pass};
}
