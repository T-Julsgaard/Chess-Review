import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {compare} from '../E381-peer-tails/effects.mjs';
import {align,audit} from '../E439-peer-transition/transition.mjs';
import {kept} from '../E440-peer-widths/widths.mjs';
import {route} from '../E441-severe-recovery/severe.mjs';
import {observations,ceiling,match} from '../E442-loss-patterns/patterns.mjs';

const bands=['below','lower','midLow','midHigh','upper','high'];
const eps=1e-12;
export function outside(groups,rows,k){
  assert(Number.isInteger(k)&&k>=0&&k<5);
  const out=[];
  let i=0;
  for(const g of groups){
    assert(Number.isInteger(g.fold)&&g.fold>=0&&g.fold<5);
    if(g.sample!=='general'){
      assert(['below','lower'].includes(g.sample)&&g.start===null);
      continue;
    }
    assert.equal(g.start,i);
    if(g.fold!==k)out.push(...rows.slice(i,i+3));
    i+=3;
  }
  assert.equal(i,rows.length);
  return out;
}

export function assign(g,extra){
  const v=g.legacy;
  if(v.raw===-1){
    assert([...extra.base,...extra.beginner].every(Number.isFinite));
    assert(extra.base.every(x=>x<=.10+eps));
  }
  const raw=v.raw===-1&&!kept(extra,extra.y,1000,1100)?0:v.raw;
  if(extra.y>=1100)assert.equal(raw,v.raw);
  return {...g,transition:{raw,rounded:raw,vetoed:v.vetoed},extra};
}

export function guard(outcomes){
  const r=outcomes.under2000.metrics['kept.all.otherLow'];
  const checks={retained:r.players>=40&&r.rate>=.90-eps};
  for(const b of bands.slice(0,4)){
    const {cases,metrics}=outcomes[b];
    const c=cases.all.clean.counts,o=cases.all.other.counts;
    if(['below','lower'].includes(b)){
      checks[b+'Protection']=c.transition<=c.peer&&c.transition<c.legacy;
      checks[b+'Matched']=c.transition<=c.matched+eps&&o.transition>=o.matched-eps;
    }
    checks[b+'Net']=metrics['vs.legacy.all.net'].rate!==null&&metrics['vs.legacy.all.net'].rate>=-eps;
    checks[b+'Repeated']=metrics['vs.legacy.lowTwice'].rate<=eps;
  }
  return {checks,pass:Object.values(checks).every(Boolean)};
}

export function diagnostic(rows){
  const pairs=match(rows);
  const win=pairs.filter(([c,o])=>c.x.product<o.x.product).length;
  const loss=pairs.filter(([c,o])=>c.x.product>o.x.product).length;
  const clean=rows.filter(r=>r.clean).length,other=rows.length-clean;
  return {clean,other,players:new Set(rows.map(r=>r.id)).size,needed:Math.max(0,other-clean),
    bounds:ceiling(rows,['peak','rate']),restored:each(['clean','other'],key=>
      rows.filter(r=>r.clean===(key==='clean')&&r.restore).length),
    pairs:pairs.length,win,loss,tie:pairs.length-win-loss};
}

function summary(rows,withdrawn,main){
  const labels=main?bands:bands.slice(0,2);
  const volumes=each(labels,b=>align(rows.filter(p=>band(p.y)===b).flatMap(p=>p.games)));
  const selected=rows.map(p=>({...p,games:p.games.map(g=>({...g,peer:g.transition}))}));
  const paired=compare(selected,'june');
  const outcomes=each(main?[...labels,'under2000','general']:labels,b=>{
    const a=rows.filter(p=>b==='general'||b===band(p.y)||(b==='under2000'&&p.y<2000));
    const metrics=paired[b].metrics;
    assert.equal(paired[b].players,a.length);
    const cases=each(['all','exceptional'],k=>{
      const s=audit(a,k);
      return each(['clean','other'],side=>{
        const {counts,pairs}=s[side],key=k+'.'+(side==='clean'?'cleanerLow':'otherLow');
        for(const m of ['legacy','transition']){
          const control=metrics[(m==='legacy'?'legacy':'peer')+'.'+key];
          assert.equal(counts[m].n,control.n);assert.equal(pairs,control.d);
        }
        return {pairs,counts:each(Object.keys(counts),name=>counts[name].n)};
      });
    });
    const c=cases.all.clean.counts,o=cases.all.other.counts;
    assert.equal(metrics['vs.legacy.supported'].n,0);
    assert.equal(metrics['vs.legacy.all.netHigh'].n,0);
    assert.equal(metrics['vs.legacy.all.net'].n*2,c.legacy-c.transition-o.legacy+o.transition);
    const keys=['vs.legacy.all.net','vs.legacy.exceptional.net','vs.legacy.lowTwice','kept.all.otherLow',
      'kept.all.cleanerHigh','peer.supported','peer.low','peer.all.net','peer.exceptional.net'];
    return {players:a.length,cases,metrics:each(keys,k=>metrics[k])};
  });
  const loss=each(labels,b=>{
    const s=diagnostic(withdrawn.filter(r=>r.band===b));
    for(const k of ['clean','other']){
      const c=outcomes[b].cases.all[k].counts;
      assert.equal(s[k],c.legacy-c.transition);
    }
    return s;
  });
  return {volumes,outcomes,loss,...(main?guard(outcomes):{})};
}

export function evaluate(players,details,profiles){
  assert.equal(players.length*3,details.length);
  assert.equal(profiles.length,details.length);
  const scored=players.map((p,i)=>{
    assert.equal(p.weight,1);assert.equal(p.games.length,3);
    return {...p,games:p.games.map((g,j)=>assign(g,details[3*i+j]))};
  });
  const withdrawals=observations(players,details,profiles);
  for(const r of withdrawals){
    const p=players[r.id];
    const ids=pairIndices(p.games.map(g=>g.legacy)).all;
    r.restore=route(profiles[3*r.id+ids[Number(!r.clean)]]).primary;
  }
  const part=main=>summary(scored.filter(p=>(p.sample==='general')===main),
    withdrawals.filter(r=>(players[r.id].sample==='general')===main),main);
  return {general:part(true),supplement:part(false)};
}
