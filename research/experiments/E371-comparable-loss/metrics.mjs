import assert from 'node:assert/strict';
import {each,methods,scales,builds} from './loss.mjs';

const tails=['high','low'],sign=k=>k==='high'?1:-1,others=['all','same','exceptional','material','mate'];
const ratio=(a,b)=>b?a/b:null;
const count=(rows,predicate)=>rows.reduce((s,x)=>s+Number(predicate(x)),0);
const sum=(rows,fn)=>rows.reduce((s,x)=>s+fn(x),0);
const difference=(a,b)=>a===null||b===null?null:a-b;
const role=(g,build,method)=>g[build].flags[method];
function table(groups,method) {
  const games=groups.flat();
  const byBuild=each(builds,b=>{
    const values=games.map(g=>g[b]);
    const supported=count(values,x=>x.flags[method]!==null);
    const enough=values.filter(x=>x.flags.matched!==null);
    return {supported,coverage:ratio(supported,games.length),
      ...(method==='matched'?{thin:count(values,x=>x.thin),
        missingReference:count(values,x=>!x.thin&&x.flags.matched===null),
        minimum:each(scales,k=>enough.length?Math.min(...enough.map(x=>x.ranks[k].accounts)):null),
        severe:count(values,x=>x.severe),lostMate:count(values,x=>x.lostMate),
        highVeto:count(values,x=>x.vetoed)}:{})};
  });
  const flags=each(tails,k=>{
    const hit=(g,b)=>role(g,b,method)===sign(k);
    const both=games.filter(g=>builds.every(b=>hit(g,b)));
    const from=each(builds,b=>{
      const other=b==='nodes18'?'nodes19':'nodes18';
      const source=games.filter(g=>hit(g,b));
      return {flags:source.length,players:count(groups,x=>x.some(g=>hit(g,b))),
        rate:ratio(source.length,games.length),retained:ratio(both.length,source.length),
        missing:count(source,g=>role(g,other,method)===null),
        opposite:count(source,g=>role(g,other,method)===-sign(k))};
    });
    const overlap=each(scales,s=>{
      const common=sum(both,g=>g.overlap[s].both),union=sum(both,g=>g.overlap[s].union);
      return {common,union,jaccard:ratio(common,union),ten:count(both,g=>g.overlap[s].both>=10)};
    });
    return {from,shared:both.length,overlap,
      agreement:ratio(2*both.length,from.nodes18.flags+from.nodes19.flags)};
  });
  return {games:games.length,byBuild,flags,
    joint:count(games,g=>builds.every(b=>role(g,b,method)!==null)),
    flips:count(games,g=>role(g,'nodes18',method)*role(g,'nodes19',method)===-1)};
}
export const tables=groups=>each(methods,k=>table(groups,k));

function audit(players,b,m,key) {
  const pairs=players.filter(p=>p.selected[key]).map(p=>p.selected[key].map(i=>role(p.games[i],b,m)));
  const n=pairs.length;
  const cleanerHigh=count(pairs,([a])=>a===1),otherLow=count(pairs,([,z])=>z===-1);
  const cleanerLow=count(pairs,([a])=>a===-1),otherHigh=count(pairs,([,z])=>z===1);
  const wrong=count(pairs,([a,z])=>a===-1||z===1);
  return {n,missing:count(pairs,p=>p.includes(null)),cleanerHigh,otherLow,cleanerLow,otherHigh,wrong,
    wrongRate:ratio(wrong,n),cleanerLowRate:ratio(cleanerLow,n),otherHighRate:ratio(otherHigh,n),
    net:ratio(cleanerHigh+otherLow-cleanerLow-otherHigh,2*n)};
}

// Sparse player contributions to paired ratios. A null flag never changes
// denominator membership and never contributes a positive or negative event.
const core=['matched','unmatched'];
export function intervals(players) {
  const rows=players.map(()=>[]),specs=[],slots=[];
  function column(fn) {
    const j=slots.length;
    slots.push(0);
    for(const [i,p] of players.entries()){
      const x=fn(p);
      if(x) {rows[i].push(j,x);slots[j]++;}
    }
    return j;
  }
  const register=(name,n,d,u=null,v=null)=>{
    const contributors=Math.min(slots[d],v===null?Infinity:slots[v]);
    specs.push({name,n,d,u,v,contributors,draws:[]});
  };
  const games=column(p=>p.games.length);
  const totals=each(core,m=>each(builds,b=>{
    const tally=f=>column(p=>count(p.games,g=>f(role(g,b,m))));
    const coverage=tally(x=>x!==null);
    register(b+'.'+m+'.coverage',coverage,games);
    return {coverage,...each(tails,k=>{
      const c=tally(x=>x===sign(k));
      register(b+'.'+m+'.'+k,c,games);
      return c;
    })};
  }));
  for(const b of builds) {
    register(b+'.coverageGain',totals.matched[b].coverage,games,totals.unmatched[b].coverage,games);
    for(const c of others) {
      const pairs=column(p=>Number(!!p.selected[c]));
      const versions=each(core,m=>{
        const tally=fn=>column(p=>p.selected[c]?fn(...p.selected[c].map(i=>role(p.games[i],b,m))):0);
        const net=tally((a,z)=>((a??0)-(z??0))/2);
        register(b+'.'+c+'.'+m+'.net',net,pairs);
        return {net,...(c==='all'?{wrong:tally((a,z)=>Number(a===-1||z===1)),
          cleanerLow:tally(a=>Number(a===-1)),otherHigh:tally((a,z)=>Number(z===1))}:{})};
      });
      for(const field of Object.keys(versions.matched))
        register(b+'.'+c+'.'+field+'Gain',versions.matched[field],pairs,versions.unmatched[field],pairs);
    }
  }
  for(const k of tails) {
    const stats=each(core,m=>{
      const shared=column(p=>count(p.games,g=>builds.every(b=>role(g,b,m)===sign(k))));
      for(const b of builds)register(b+'.'+m+'.'+k+'Retention',shared,totals[m][b][k]);
      const mass=column(p=>sum(p.games,g=>count(builds,b=>role(g,b,m)===sign(k)))/2);
      register(k+'.'+m+'.agreement',shared,mass);
      return {shared,mass};
    });
    register(k+'.agreementGain',stats.matched.shared,stats.matched.mass,stats.unmatched.shared,stats.unmatched.mass);
  }
  let state=371;
  const pick=()=>Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32)*rows.length);
  const totalsByDraw=new Float64Array(slots.length);
  for(let i=0;i<5000;i++) {
    totalsByDraw.fill(0);
    for(let j=0;j<rows.length;j++){
      const row=rows[pick()];
      for(let k=0;k<row.length;k+=2)totalsByDraw[row[k]]+=row[k+1];
    }
    for(const s of specs) {
      const y=totalsByDraw;
      if(y[s.d]&&(s.v===null||y[s.v]))
        s.draws.push(y[s.n]/y[s.d]-(s.v===null?0:y[s.u]/y[s.v]));
    }
  }
  return Object.fromEntries(specs.map(({name,contributors,draws})=>{
    draws.sort((a,b)=>a-b);
    const lo=draws[124],hi=draws[4874];
    return [name,{contributors,defined:draws.length,
      ci:contributors>=40&&draws.length===5000&&lo<hi?[lo,hi]:null}];
  }));
}

export function group(players,resample=true) {
  const all=tables(players.map(p=>p.games));
  const contrasts=each(builds,b=>each(others,key=>{
    const counts=each(methods,m=>audit(players,b,m,key));
    const delta=each(['net','wrongRate','cleanerLowRate','otherHighRate'],
      f=>difference(counts.matched[f],counts.unmatched[f]));
    return {...counts,delta};
  }));
  const coverageGain=each(builds,b=>difference(all.matched.byBuild[b].coverage,all.unmatched.byBuild[b].coverage));
  const agreementGain=each(tails,k=>difference(all.matched.flags[k].agreement,all.unmatched.flags[k].agreement));
  return {players:players.length, ...all,coverageGain,agreementGain,contrasts,
    ...(resample?{intervals:intervals(players)}:{})};
}
export function gates(p,bands) {
  const checks={},eps=1e-12;
  const floor=(x,t)=>Number.isFinite(x)&&x>=t-eps;
  const lower=(k,min)=>p.intervals[k].ci?p.intervals[k].ci[0]>min:null;
  const value=(x,t)=>Number.isFinite(x)?x<=t+eps:null;
  checks.noFlips=p.matched.flips===0;
  for(const b of builds){
    checks[b+'Coverage']=floor(p.matched.byBuild[b].coverage,.70);
    checks[b+'SupportLoss']=floor(p.coverageGain[b],-.10);
    checks[b+'Net']=p.contrasts[b].all.matched.net>0;
    checks[b+'NetLower']=lower(b+'.all.matched.net',0);
    for(const k of tails) {
      const f=p.matched.flags[k].from[b];
      checks[b+k+'Rate']=floor(f.rate,.03)&&value(f.rate,.15);
      checks[b+k+'Players']=f.players>=40?true:null;
    }
    for(const [key,g] of Object.entries(bands)) if(key!=='high') {
      const x=g.contrasts[b].all;
      for(const f of ['wrongRate','cleanerLowRate','otherHighRate'])
        checks[b+'.'+key+'.'+f]=x.matched.n<40?null:value(x.delta[f],.03);
    }
  }
  for(const k of tails){
    const a=p.matched.flags[k].agreement;
    checks[k+'Agreement']=a===null?null:floor(a,.70);
    checks[k+'Lower']=lower(k+'.matched.agreement',.6);
  }
  const deltaNet=builds.every(b=>floor(p.contrasts[b].all.delta.net,.03));
  const deltaAgreement=tails.every(k=>floor(p.agreementGain[k],.03));
  checks.matchingValue=deltaNet||deltaAgreement;
  return {checks,unresolved:Object.keys(checks).filter(k=>checks[k]===null),
    failures:Object.keys(checks).filter(k=>checks[k]===false),pass:Object.values(checks).every(v=>v===true)};
}
export function human(players) {
  const primary=group(players.filter(p=>p.general&&p.y<2000));
  const general=group(players.filter(p=>p.general));
  const bands={},limits=[0,800,1000,1400,1800,2000,2500];
  for(const [i,k] of ['below','lower','midLow','midHigh','upper','high'].entries())
    bands[k]=group(players.filter(p=>p.y>=limits[i]&&p.y<limits[i+1]));
  assert.equal(sum(Object.values(bands),x=>x.players),players.length);
  return {primary,general,enrolled:group(players),bands,humanScreen:gates(primary,bands)};
}
