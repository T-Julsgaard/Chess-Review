import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

export const methods=['peers','moves','direct','rms'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const values=['raw','unit','grid'];
const comparisons=['literal','band'];
const count=(rows,predicate)=>rows.filter(predicate).length;
const same=a=>a.every(x=>x===a[0]);
const onGrid=x=>x%50===0;
const rate=(a,n)=>n?a/n:null;
const clamp=x=>Math.max(0,Math.min(5000,x));
const project={raw:x=>x,unit:x=>Math.round(clamp(x)),grid:display};
const one=(g,k,p,c)=>project[p](g[k])===(c==='literal'?g.y:project[p](g.y));
const total=(t,k,p,c)=>count(t,g=>one(g,k,p,c));
const flat=(t,k,p)=>same(t.map(g=>project[p](g[k])));
const valid=(t,k)=>t.every(g=>g[k]!==null);
const headers=t=>same(t.map(g=>g.y))?'constant':same(t.map(g=>display(g.y)))?'withinBand':'changedBand';
const groups=['constant','withinBand','changedBand'];

export function wilson(x,n){
  if(!n)return null;
  const z=1.959963984540054,p=x/n,d=1+z*z/n;
  const center=(p+z*z/(2*n))/d,half=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;
  return {rate:p,lower:x?Math.max(0,center-half):0,upper:x<n?Math.min(1,center+half):1};
}
function distribution(rows,f){
  const bins=[0,0,0,0];
  for(const row of rows)bins[f(row)]++;
  return bins;
}
function projection(triples,games,k,p){
  const n=triples.length,constant=triples.filter(t=>flat(t,k,p));
  const strata=each(comparisons,c=>{
    const hist=distribution(triples,t=>total(t,k,p,c));
    const both=count(constant,t=>total(t,k,p,c)===3);
    const all=hist[3],stable=constant.length;
    const matches=games.filter(g=>one(g,k,p,c));
    const result={games:matches.length,perGame:rate(matches.length,games.length),
      onGrid:count(matches,g=>onGrid(g.y)),offGrid:count(matches,g=>!onGrid(g.y)),
      hist,all,interval:wilson(all,n),
      cells:{both,matchedOnly:all-both,constantOnly:stable-both,neither:n-all-stable+both}};
    if(p==='grid'){
      const hit=triples.filter(t=>total(t,k,p,c)===3);
      result.varyingRaw=count(hit,t=>!flat(t,k,'raw'));
      result.alsoUnit=count(hit,t=>total(t,k,'unit',c)===3);
      result.alsoRaw=count(hit,t=>total(t,k,'raw',c)===3);
      if(c==='literal')assert.equal(result.offGrid,0);
    }
    return result;
  });
  assert(strata.band.games>=strata.literal.games&&strata.band.all>=strata.literal.all);
  return {constant:constant.length,interval:wilson(constant.length,n),
    ...(p==='grid'?{varyingRaw:count(constant,t=>!flat(t,k,'raw')),alsoUnit:count(constant,t=>flat(t,k,'unit'))}:{}),
    ...strata};
}
function method(rows,k,primary){
  const complete=rows.filter(t=>valid(t,k)),games=rows.flat().filter(g=>g[k]!==null);
  const a=each(values,p=>projection(complete,games,k,p));
  const out={supported:games.length,complete:complete.length,
    gridHeaders:count(games,g=>onGrid(g.y)),offGridHeaders:count(games,g=>!onGrid(g.y)),
    clipped:count(games,g=>g[k]!==clamp(g[k])),...a};
  if(primary){
    out.headers=each(groups,name=>{
      const triples=complete.filter(t=>headers(t)===name);
      const grid=projection(triples,triples.flat(),k,'grid');
      if(name==='changedBand')assert.equal(grid.band.cells.both,0);
      else assert.equal(grid.band.cells.matchedOnly,0);
      return {n:triples.length,grid,gridHeaders:distribution(triples,t=>count(t,g=>onGrid(g.y)))};
    });
    out.gridHeaderCount=distribution(complete,t=>count(t,g=>onGrid(g.y)));
  }
  return out;
}

function paired(rows,baseline,candidate){
  const common=rows.filter(t=>valid(t,baseline)&&valid(t,candidate));
  return {complete:common.length,...each([...comparisons,'constant'],c=>{
    const check=(t,k)=>c==='constant'?flat(t,k,'grid'):total(t,k,'grid',c)===3;
    let both=0,added=0,removed=0;
    for(const t of common){
      const a=check(t,baseline),b=check(t,candidate);
      if(a&&b)both++;
      else if(a)removed++;
      else if(b)added++;
    }
    return {added,removed,both,neither:common.length-added-removed-both};
  })};
}

// E335's support requires all candidate pools under both header scenarios.
// This reference comparison must not alter any method's own denominator.
export function replicate(triples,bin) {
  const games=triples.flat().filter(g=>g.common),complete=triples.filter(t=>t.every(g=>g.common));
  assert.equal(bin.n,3*triples.length);
  assert.equal(bin.supported,games.length);
  assert.equal(bin.complete,3*complete.length);
  const methods={};
  for(const [k,name] of [['peers','shipped'],['rms','rms']]){
    const target=bin.actual.methods[name];
    const match=count(games,g=>one(g,k,'grid','band'));
    const identical=count(complete,t=>flat(t,k,'grid'));
    assert.equal(rate(match,games.length),target.match);
    assert.equal(rate(identical,complete.length),target.identical);
    methods[k]={match,identical};
  }
  return {supported:games.length,complete:complete.length,...methods};
}

export function report(players){
  assert(players.length);
  for(const {general,games} of players){
    assert(typeof general==='boolean'&&games.length===3);
    assert(general||games[0].y<800);
    for(const g of games){
      assert(Number.isInteger(g.y)&&g.y>0&&g.y<2500);
      assert(typeof g.common==='boolean');
      for(const k of methods)assert(g[k]===null||Number.isFinite(g[k]));
      if(g.common)assert(g.peers!==null&&g.rms!==null);
    }
  }
  const general=players.filter(p=>p.general).map(p=>p.games);
  const primary=general.filter(t=>t[0].y<2000);
  const frames={under2000:primary,general,expanded:players.map(p=>p.games).filter(t=>t[0].y<800)};
  for(const [key,lo,hi] of [['below',0,800],['lower',800,1000],['midLow',1000,1400],['midHigh',1400,1800],
    ['upper',1800,2000],['high',2000,2500]])frames[key]=general.filter(t=>t[0].y>=lo&&t[0].y<hi);
  const groups=each(Object.keys(frames),key=>{
    const rows=frames[key];
    return {players:rows.length,games:rows.length*3,...each(methods,k=>method(rows,k,key==='under2000'))};
  });
  return {groups,paired:{rmsVsPeers:paired(primary,'peers','rms'),directVsMoves:paired(primary,'moves','direct')}};
}
