import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {pairIndices,interval} from '../E324-peer-visibility/metrics.mjs';
import {methods} from './tail.mjs';

const modes=['actual','fixed'],cuts=[200,300,400],lengths=['all','short','medium','long'];
const arms=['cleanHigh','wrongHigh','otherLow','wrongLow'];
const band=y=>y<800?'below':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':y<2000?'upper':'high';
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const sum=(rows,fn)=>rows.reduce((s,r)=>s+fn(r),0);
const mass=rows=>sum(rows,r=>r.w);
const avg=(rows,fn)=>rows.length?sum(rows,r=>r.w*fn(r))/mass(rows):null;
const event=(rows,fn)=>({n:sum(rows,r=>Number(fn(r))),rate:avg(rows,fn)});
const size=rows=>({n:rows.length,weight:mass(rows),effective:rows.length?mass(rows)**2/sum(rows,r=>r.w**2):0});
const available=g=>modes.every(mode=>g[mode]!==null);
const diff=(s,k)=>s.shown[k]-s.account;

function check(g,y) {
  assert(Number.isInteger(g.n)&&g.n>=10&&g.tactics.n===g.n);
  assert(Number.isFinite(g.tactics.rate)&&g.tactics.rate>=0&&g.tactics.rate<=1);
  assert([0,.5,1].includes(g.result));
  for(const mode of modes) {
    const s=g[mode];
    if(s===null) continue;
    assert(Number.isFinite(s.minimum)&&s.minimum>=20&&s.rating>0&&s.account===display(s.rating));
    if(mode==='fixed') assert.equal(s.rating,y);
    for(const k of methods) {
      assert(Number.isFinite(s.raw[k]));
      assert.equal(s.shown[k],display(s.raw[k]));
    }
    const lift=s.raw.tail-s.raw.rms;
    assert(lift>=0&&lift<=50+1e-10);
    if(g.n<=20||s.raw.rms<=s.rating) assert.equal(lift,0);
    for(const cut of cuts) assert.equal(diff(s,'rms')<=-cut,diff(s,'tail')<=-cut);
  }
}

function games(players,bin) {
  const full=players.flatMap(p=>p.games.map(game=>({game,w:p.w}))).filter(({game:g})=>
    bin==='all'||bin===(g.n<20?'short':g.n<40?'medium':'long'));
  const rows=full.filter(r=>available(r.game));
  function describe(mode) {
    const value=r=>r.game[mode];
    return {
      unavailable:full.filter(r=>!value(r)).length,
      rawLift:avg(rows,r=>value(r).raw.tail-value(r).raw.rms),
      rawChanged:event(rows,r=>value(r).raw.tail>value(r).raw.rms),
      shownLift:avg(rows,r=>value(r).shown.tail-value(r).shown.rms),
      shownChanged:event(rows,r=>value(r).shown.tail>value(r).shown.rms),
      methods:each(methods,k=>({
        same:event(rows,r=>diff(value(r),k)===0),
        cuts:each(cuts,cut=>({high:event(rows,r=>diff(value(r),k)>=cut),
          low:event(rows,r=>diff(value(r),k)<=-cut)}))
      }))
    };
  }
  return {eligible:size(full),supported:size(rows),support:avg(full,r=>available(r.game)),...each(modes,describe)};
}

// a is the cleaner member selected using only the tactical evidence. The
// account is rounded separately for the display-based flags, never for gaps.
function measures(r,mode,k,cut=300) {
  const a=r.a[mode],b=r.b[mode];
  const order=Math.sign(a.shown[k]-b.shown[k]),gap=a.raw[k]-b.raw[k];
  const cleanHigh=Number(diff(a,k)>=cut),wrongHigh=Number(diff(b,k)>=cut);
  return {credit:.5+.5*order,tied:order===0,reversed:order<0,gap,centered:gap-a.rating+b.rating,
    cleanHigh,wrongHigh,otherLow:Number(diff(b,k)<=-cut),wrongLow:Number(diff(a,k)<=-cut),
    netHigh:cleanHigh-wrongHigh};
}

function pairs(players,key,bootstrap) {
  const full=players.filter(p=>p.chosen[key]).map(p=>{
    const [i,j]=p.chosen[key];
    return {w:p.w,band:p.band,a:p.games[i],b:p.games[j]};
  });
  const supported=r=>available(r.a)&&available(r.b);
  const rows=full.filter(supported);
  const describe=mode=>each(methods,k=>{
    const base=rows.map(r=>({w:r.w,...measures(r,mode,k)}));
    return {
      ...each(['credit','gap','centered','tied','reversed'],metric=>avg(base,r=>r[metric])),
      cuts:each(cuts,cut=>{
        const values=cut===300?base:rows.map(r=>({w:r.w,...measures(r,mode,k,cut)}));
        return each(arms,metric=>event(values,r=>r[metric]));
      })
    };
  });
  const out={eligible:size(full),supported:size(rows),support:avg(full,supported),
    unavailable:each(modes,mode=>full.filter(r=>!r.a[mode]||!r.b[mode]).length),
    ...each(modes,describe)};
  if(bootstrap) out.delta=each(['rms','fiveSoft'],k=>{
    const values=rows.map(r=>({w:r.w,band:r.band,a:measures(r,'actual','tail'),b:measures(r,'actual',k)}));
    return each(['credit','gap','centered',...arms,'netHigh'],name=>({
      ...interval(values,r=>r.a[name]-r.b[name]),
      more:values.filter(r=>r.a[name]>r.b[name]).length,
      less:values.filter(r=>r.a[name]<r.b[name]).length
    }));
  });
  return out;
}

export function screen(groups) {
  const u=groups.under2000,middle=[groups.midLow,groups.midHigh];
  const comparisons=[groups.general.all,u.all,u.same,u.exceptional,...middle.map(g=>g.all)];
  const bins=[...lengths.map(k=>u.games[k]),...middle.map(g=>g.games.all)];
  const evidence={
    size:u.all.supported.n>=500&&u.all.supported.effective>=300&&u.same.supported.n>=150&&
      u.exceptional.supported.n>=75&&middle.every(g=>g.all.supported.n>=100),
    support:comparisons.every(g=>g.support>=.95),
    games:bins.every(b=>b.supported.n>=100),
    intervals:[u.all,u.exceptional].every(g=>Object.values(g.delta).every(d=>
      Object.values(d).every(x=>Number.isFinite(x.lower)&&Number.isFinite(x.upper))))
  };
  if(!Object.values(evidence).every(Boolean)) return {decision:'unresolved',evidence};
  const checks=each(modes,mode=>{
    const primary=u.exceptional[mode];
    const hit=k=>primary[k].cuts[300].cleanHigh.rate;
    return {
      recover:hit('tail')>hit('rms')&&hit('tail')>=hit('fiveSoft'),
      wrongHigh:[u.all,u.exceptional].every(g=>
        g[mode].tail.cuts[300].wrongHigh.rate-g[mode].rms.cuts[300].wrongHigh.rate<=.005+1e-12),
      ordering:comparisons.every(g=>g[mode].tail.credit>=g[mode].rms.credit),
      gap:comparisons.every(g=>g[mode].tail.gap>=g[mode].rms.gap),
      account:bins.every(g=>g[mode].methods.tail.same.rate<=g[mode].methods.rms.same.rate),
      spread:bins.every(g=>g[mode].methods.tail.cuts[300].high.rate-
        g[mode].methods.rms.cuts[300].high.rate<=.02+1e-12)
    };
  });
  const netGain=u.exceptional.delta.rms.netHigh.lower>0;
  const pass=netGain&&modes.every(mode=>Object.values(checks[mode]).every(Boolean));
  return {decision:pass?'independent follow-up':'failed screen',evidence,netGain,checks};
}

export function report(histories) {
  assert(histories.length);
  const players=histories.map(({weight:w,games,y})=>{
    assert(y>0&&y<2500&&Number.isFinite(w)&&w>=1);
    const chosen=pairIndices(games);
    for(const g of games) check(g,y);
    return {w,games,band:band(y),chosen};
  });
  const bands=['below','lower','midLow','midHigh','upper','high'];
  const slices={general:players,under2000:players.filter(p=>p.band!=='high'),
    ...each(bands,key=>players.filter(p=>p.band===key))};
  const groups=each(Object.keys(slices),name=>{
    const rows=slices[name];
    const complete=rows.filter(r=>r.games.every(available));
    const flat=each(modes,mode=>each(methods,k=>event(complete,r=>
      new Set(r.games.map(g=>g[mode].shown[k])).size===1)));
    return {players:size(rows),complete:size(complete),flat,games:each(lengths,k=>games(rows,k)),
      ...each(['all','same','exceptional'],k=>pairs(rows,k,name==='under2000'&&k!=='same'))};
  });
  return {primary:screen(groups),groups};
}
