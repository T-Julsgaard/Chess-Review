import assert from 'node:assert/strict';
import {interval} from '../E324-peer-visibility/metrics.mjs';
import {methods} from '../E350-peer-tails/tail.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

const modes=['actual','fixed'],cuts=[200,300,400];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const count=(rows,fn)=>rows.filter(fn).length;
const avg=(rows,fn)=>rows.length?rows.reduce((s,r)=>s+fn(r),0)/rows.length:null;
const available=g=>modes.every(mode=>g[mode]!==null);
const band=y=>y<800?'below':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':y<2000?'upper':'high';

function read({a,b},mode,k,cut=300) {
  const x=a[mode],y=b[mode],d=x.shown[k]-y.shown[k],gap=x.raw[k]-y.raw[k];
  const high=x.shown[k]-x.account,low=y.shown[k]-y.account;
  const cleanHigh=Number(high>=cut),wrongHigh=Number(low>=cut);
  return {wins:d>0,ties:d===0,reversals:d<0,credit:.5+.5*Math.sign(d),
    gap,centered:gap-(x.rating-y.rating),cleanHigh,wrongHigh,otherLow:Number(low<=-cut),
    wrongLow:Number(high<=-cut),netHigh:cleanHigh-wrongHigh};
}

function ranks(rows,mode,key) {
  const base=rows.map(r=>read(r,mode,key));
  const result={...each(['wins','ties','reversals'],k=>count(base,r=>r[k])),
    ...each(['credit','gap','centered'],k=>avg(base,r=>r[k]))};
  result.reversalRate=avg(base,r=>Number(r.reversals));
  result.cuts=each(cuts,cut=>{
    const values=cut===300?base:rows.map(r=>read(r,mode,key,cut));
    return each(['cleanHigh','wrongHigh','otherLow','wrongLow'],k=>
      ({n:count(values,r=>r[k]),rate:avg(values,r=>r[k])}));
  });
  return result;
}

function difference(rows,k,ref) {
  const values=rows.map(r=>({w:1,band:'general',a:read(r,'actual',k),b:read(r,'actual',ref)}));
  return each(['credit','gap','cleanHigh','wrongHigh','netHigh','otherLow','wrongLow'],
    key=>interval(values,r=>r.a[key]-r.b[key]));
}

function contrast(players,key,paired) {
  const eligible=players.filter(p=>p.chosen[key]).map(p=>{
    const [i,j]=p.chosen[key];
    return {a:p.games[i],b:p.games[j]};
  });
  const rows=eligible.filter(r=>available(r.a)&&available(r.b));
  const out={eligible:eligible.length,n:rows.length,support:eligible.length?rows.length/eligible.length:null,
    missing:each(modes,mode=>count(eligible,r=>!r.a[mode]||!r.b[mode])),
    decisions:each(['a','b'],k=>avg(rows,r=>r[k].n)),
    opportunities:each(['a','b'],k=>avg(rows,r=>r[k].wdl.opportunities)),
    ...each(modes,mode=>each(methods,k=>ranks(rows,mode,k)))};
  if(paired) out.delta={
    rmsVsPrior:difference(rows,'rms','fiveSoft'),rmsVsShipped:difference(rows,'rms','shipped'),
    rmsVsFresh:difference(rows,'rms','fresh'),tailVsRms:difference(rows,'tail','rms')
  };
  return out;
}

function group(players,keys,bootstrap=false) {
  const games=players.flatMap(p=>p.games);
  const both=players.filter(({chosen:c})=>c.main&&c.legal);
  const auditOverlap={both:both.length,
    same:count(both,({chosen:c})=>c.main.every((v,i)=>c.legal[i]===v)),
    opposite:count(both,({chosen:c})=>c.main.every((v,i)=>c.legal[1-i]===v))};
  const counts={players:players.length,general:count(players,p=>p.sample==='general'),
    games:games.length,available:count(games,available),
    thinWdl:count(games,g=>g.wdl.opportunities<10),thinCurve:count(games,g=>g.curve.opportunities<10)};
  return {counts,auditOverlap,...each(keys,k=>contrast(players,k,bootstrap&&['main','tail'].includes(k)))};
}

export function screens(groups) {
  const u=groups.under2000;
  const checks=[u.main,u.same,u.quiet,u.curve,groups.midLow.main,groups.midHigh.main];
  const support=checks.every((x,i)=>x.n>=[200,60,40,100,60,60][i]&&x.support>=.95);
  const lower=u.main.delta.rmsVsPrior.credit.lower;
  const rms={support,lower,decision:'unresolved'};
  if(support&&Number.isFinite(lower)) {
    rms.checks=each(modes,mode=>{
      const {rms,fiveSoft,shipped}=u.main[mode];
      return {prior:rms.credit>=fiveSoft.credit,shipped:rms.credit>=shipped.credit,
        reversals:rms.reversalRate-fiveSoft.reversalRate<=.02+1e-12,
        ...each(['same','quiet','curve','midLow','midHigh'],k=>{
          const t=(u[k]??groups[k].main)[mode];
          return t.rms.credit-t.fiveSoft.credit>=-.02-1e-12;
        })};
    });
    rms.decision=lower>0&&modes.every(mode=>Object.values(rms.checks[mode]).every(Boolean))?
      'transfer signal':'failed screen';
  }
  const tail={support:support&&u.tail.n>=30&&u.tail.support>=.95,
    lower:u.tail.delta.tailVsRms.netHigh.lower,decision:'unresolved'};
  if(tail.support&&Number.isFinite(tail.lower)) {
    tail.checks=each(modes,mode=>{
      const x=u.tail[mode];
      return {recover:x.tail.cuts[300].cleanHigh.rate>x.rms.cuts[300].cleanHigh.rate,
        wrongHigh:[u.main,u.tail].every(g=>g[mode].tail.cuts[300].wrongHigh.rate-
          g[mode].rms.cuts[300].wrongHigh.rate<=.005+1e-12),
        ordering:u.main[mode].tail.credit>=u.main[mode].rms.credit};
    });
    tail.decision=tail.lower>0&&modes.every(mode=>Object.values(tail.checks[mode]).every(Boolean))?
      'secondary signal':'failed screen';
  }
  return {rms,tail};
}

export function report(players) {
  assert(players.length);
  for(const p of players) {
    assert(p.y>0&&p.y<2500&&p.games.length===3);
    for(const g of p.games) for(const mode of modes) {
      const s=g[mode];
      if(s===null) continue;
      assert(s.minimum>=20&&s.rating>0&&s.account===display(s.rating));
      assert.equal(s.rating,mode==='fixed'?p.y:g.rating);
      for(const k of methods) assert(Number.isFinite(s.raw[k])&&s.shown[k]===display(s.raw[k]));
      for(const cut of cuts) assert.equal(s.shown.rms-s.account<=-cut,s.shown.tail-s.account<=-cut);
    }
  }
  const general=players.filter(p=>p.sample==='general');
  const keys=['main','same','quiet','severe','tail','unbalanced','curve','legal','agrees','opposes','unclear'];
  const groups={under2000:group(general.filter(p=>p.y<2000),keys,true),
    general:group(general,keys),all:group(players,keys)};
  for(const k of ['below','lower','midLow','midHigh','upper','high']) {
    const rows=players.filter(p=>band(p.y)===k);
    groups[k]=group(rows,['main','same','quiet','tail']);
    groups[k+'General']=group(rows.filter(p=>p.sample==='general'),['main','same','quiet','tail']);
  }
  return {screens:screens(groups),groups};
}
