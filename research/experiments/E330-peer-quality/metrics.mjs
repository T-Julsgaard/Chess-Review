import assert from 'node:assert/strict';
import {pairIndices,interval} from '../E324-peer-visibility/metrics.mjs';

const methods = ['account','shipped','fiveSoft','fresh','rms','worst','blend'];
const modes = ['actual','fixed'];
const cohorts = ['all','same','exceptional','mate','material'];
const lengths = ['overall','short','medium','long'];
const each = (keys,fn) => Object.fromEntries(keys.map(k => [k,fn(k)]));
const band = y => y < 800 ? 'below' : y < 1000 ? 'lower' : y < 1400 ? 'midLow' :
  y < 1800 ? 'midHigh' : y < 2000 ? 'upper' : 'high';
const length = n => n < 20 ? 'short' : n < 40 ? 'medium' : 'long';
const rate = (x,total) => total ? x/total : null;
const delta = (a,b) => a === null || b === null ? null : a-b;
const effective = a => {
  let total=0,squares=0;
  for (const {w} of a) {total+=w;squares+=w*w}
  return {n:a.length,weighted:total,effective:squares ? total**2/squares : 0};
};

function supported(scores) {
  if (scores === null) return false;
  assert(Number.isFinite(scores.minimum) && scores.minimum >= 0);
  for (const key of methods) {
    const x=scores[key];
    assert(Number.isFinite(x) && x>=0 && x<=5000 && x%50===0,'Expected displayed 50-point ratings');
  }
  return scores.minimum >= 20;
}

function prepare({y,weight,games}) {
  assert(Number.isFinite(y) && y>0 && y<2500 && Number.isFinite(weight));
  assert(weight===0 ? y<800 : weight>=1 && (y>=1000 || weight===1));
  assert(Array.isArray(games) && games.length===3);
  // Only legal events and result can affect pair membership. In particular,
  // never replace an unsupported game with another, less extreme contrast.
  const chosen=pairIndices(games);
  const checks=games.map(({actual,fixed,n,tactics,result})=>{
    assert(Number.isInteger(n) && n>=10 && tactics.n===n);
    assert(Number.isFinite(tactics.rate) && tactics.rate>=0 && tactics.rate<=1);
    assert(result!==null && result!==undefined);
    const a=supported(actual), f=supported(fixed);
    return {actual:a,fixed:f,both:a&&f};
  });
  const complete=checks.every(r=>r.both);
  const ties=complete ? each(modes,mode=>each(methods,key=>
    games[0][mode][key]===games[1][mode][key] && games[0][mode][key]===games[2][mode][key])) : null;
  return {games,checks,chosen,complete,ties,band:weight===0 ? 'supplement' : band(y),w:weight || 1};
}

const order=(r,mode,key)=>Math.sign(r.a[mode][key]-r.b[mode][key]);
function rank(rows,mode,key,total) {
  let wins=0,ties=0,winMass=0,tieMass=0,cleanHigh=0,worseLow=0,opposite=0;
  let vsFiveSoft=0,vsShipped=0;
  for (const r of rows) {
    const {w}=r, a=r.a[mode], b=r.b[mode], sign=order(r,mode,key);
    if (sign>0) {wins++;winMass+=w}
    if (!sign) {ties++;tieMass+=w}
    vsFiveSoft+=w*(sign-order(r,mode,'fiveSoft'))/2;
    vsShipped+=w*(sign-order(r,mode,'shipped'))/2;
    const good=a[key]-a.account, bad=b[key]-b.account;
    if (good>=300) cleanHigh+=w;
    if (bad<=-300) worseLow+=w;
    if (good<=-300 || bad>=300) opposite+=w;
  }
  return {wins,ties,losses:rows.length-wins-ties,
    agreement:rate(winMass+tieMass/2,total),tied:rate(tieMass,total),
    vsFiveSoft:rate(vsFiveSoft,total),vsShipped:rate(vsShipped,total),
    cleanHigh:rate(cleanHigh,total),worseLow:rate(worseLow,total),
    combined:rate((cleanHigh+worseLow)/2,total),opposite:rate(opposite,total)};
}

function pairs(players,key) {
  const eligible=[],rows=[];
  let missingActual=0,missingFixed=0;
  for (const p of players) {
    const indices=p.chosen[key];
    if (!indices) continue;
    eligible.push(p);
    const [i,j]=indices, a=p.checks[i], b=p.checks[j];
    if (!a.actual || !b.actual) missingActual++;
    if (!a.fixed || !b.fixed) missingFixed++;
    if (a.both && b.both) rows.push({w:p.w,band:p.band,a:p.games[i],b:p.games[j]});
  }
  const whole=effective(eligible), used=effective(rows);
  return {eligible:whole,supported:used,support:rate(used.weighted,whole.weighted),
    missingActual,missingFixed,...each(modes,mode=>{
      const ranks=each(methods,k=>rank(rows,mode,k,used.weighted));
      // One paired value per player, fixed design weight within stratum.
      // Reuse E324's 5,000 draws and suppress bounds for singleton strata.
      const gain=interval(rows,r=>(order(r,mode,'blend')-order(r,mode,'fiveSoft'))/2);
      assert.equal(gain.point,ranks.blend.vsFiveSoft);
      return {ranks,gain};
    })};
}

function gameBin() {
  const mode=()=>({unsupported:0,minimum:null,
    methods:each(methods,()=>({match:0,swing:0,high:0,low:0,identical:0}))});
  return {n:0,weighted:0,supported:0,supportedWeight:0,complete:0,completeWeight:0,
    actual:mode(),fixed:mode()};
}
function addGame(bin,p,i) {
  const {w,checks,games,complete,ties}=p;
  const valid=checks[i];
  bin.n++;
  bin.weighted+=w;
  if (!valid.actual) bin.actual.unsupported++;
  if (!valid.fixed) bin.fixed.unsupported++;
  if (!valid.both) return;
  bin.supported++;
  bin.supportedWeight+=w;
  if (complete) {bin.complete++;bin.completeWeight+=w}
  for (const mode of modes) {
    const scores=games[i][mode], target=bin[mode];
    target.minimum=Math.min(target.minimum??Infinity,scores.minimum);
    for (const key of methods) {
      const row=target.methods[key], d=scores[key]-scores.account;
      if (d===0) row.match+=w;
      if (d>=300) row.high+=w;
      if (d<=-300) row.low+=w;
      if (Math.abs(d)>=300) row.swing+=w;
      if (complete && ties[mode][key]) row.identical+=w;
    }
  }
}
function summarize(players) {
  const bins=each(lengths,gameBin);
  for (const p of players) for (let i=0;i<3;i++) {
    addGame(bins.overall,p,i);
    addGame(bins[length(p.games[i].n)],p,i);
  }
  for (const b of Object.values(bins)) {
    b.support=rate(b.supportedWeight,b.weighted);
    // A length-bin tie is the share of games in this bin belonging to
    // an identical complete triple. Overall this is the player tie rate.
    for (const mode of modes) for (const stats of Object.values(b[mode].methods)) {
      for (const k of Object.keys(stats)) {
        stats[k]=rate(stats[k],k==='identical'?b.completeWeight:b.supportedWeight);
      }
    }
  }
  return {players:effective(players),complete:effective(players.filter(p=>p.complete)),bins,
    ...each(cohorts,k=>pairs(players,k))};
}

const epsilon=1e-12;
// Keep the full general frame visible alongside the below-2000 screen.
// The same rates and paired denominators are available for both.
function safeguards(group,check) {
  const tails=r=>delta(r.blend.opposite,r.fiveSoft.opposite);
  check('opposite',tails(group.all.actual.ranks),'<=',.01);
  check('exceptionalOpposite',tails(group.exceptional.actual.ranks),'<=',.01);
  const ex=group.exceptional.actual.ranks;
  check('exceptionalFlags',delta(ex.blend.combined,ex.fiveSoft.combined),'>',0);
  for (const key of lengths) {
    const b=group.bins[key], methods=b.actual.methods;
    if (key!=='overall') check(key+'Games',b.supported,'>=',100);
    check(key+'Swing',delta(methods.blend.swing,methods.fiveSoft.swing),'<=',.02);
  }
}
function screen(groups) {
  const u=groups.under2000, checks={},generalChecks={};
  const record=table=>(name,value,relation,threshold)=>{
    const known=Number.isFinite(value);
    const pass=relation==='>' ? value>threshold+epsilon :
      relation==='>=' ? value>=threshold-epsilon : value<=threshold+epsilon;
    table[name]={value,relation,threshold,pass:known?pass:null};
  };
  const check=record(checks);
  for (const [k,min] of [['all',500],['same',150],['exceptional',75]]) {
    check(k+'Pairs',u[k].supported.n,'>=',min);
    check(k+'Support',u[k].support,'>=',.95);
  }
  check('effectivePairs',u.all.supported.effective,'>=',300);
  check('lowerLimit',u.all.actual.gain.lower,'>',0);
  check('fixedGain',u.all.fixed.gain.point,'>',0);
  check('sameGain',u.same.actual.gain.point,'>=',0);
  check('exceptionalGain',u.exceptional.actual.gain.point,'>=',0);
  check('currentGain',u.all.actual.ranks.blend.vsShipped,'>',0);
  for (const k of ['midLow','midHigh']) check(k+'Gain',groups[k].all.actual.gain.point,'>=',-.02);
  safeguards(u,check);
  safeguards(groups.general,record(generalChecks));
  const missing=[],failed=[];
  for (const [key,c] of Object.entries(checks)) {
    if (c.pass===null) missing.push(key);
    else if (!c.pass) failed.push(key);
  }
  const shortfall=failed.some(k=>/Pairs$|Support$|Games$/.test(k));
  return {decision:missing.length || shortfall ? 'unresolved' : failed.length ? 'failed screen' : 'follow up',
    checks,missing,failed,generalChecks};
}

export function report(histories) {
  assert(Array.isArray(histories) && histories.length);
  const players=histories.map(prepare);
  const general=players.filter(p=>p.band!=='supplement');
  assert(general.length);
  // E325 draws 1800–2499 together and splits that band only for reporting.
  const weights=new Map();
  for (const p of general) {
    const k=p.band==='high'?'upper':p.band;
    if (weights.has(k)) assert.equal(p.w,weights.get(k));
    weights.set(k,p.w);
  }
  const groups={
    general:summarize(general),under2000:summarize(general.filter(p=>p.band!=='high')),
    below:summarize(players.filter(p=>p.band==='below'||p.band==='supplement')),
    generalBelow:summarize(general.filter(p=>p.band==='below')),
    ...each(['lower','midLow','midHigh','upper','high'],k=>summarize(general.filter(p=>p.band===k)))
  };
  return {primary:screen(groups),groups};
}
