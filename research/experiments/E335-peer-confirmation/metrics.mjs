import assert from 'node:assert/strict';
import {report as e330} from '../E330-peer-quality/metrics.mjs';
import {interval,pairIndices} from '../E324-peer-visibility/metrics.mjs';

const modes=['actual','fixed'];
const cohorts=['all','same','exceptional'];
const controls=['fiveSoft','shipped','fresh'];

// E330 uses a fixed slot for its primary candidate, both for its paired
// bootstrap and for its decision gates. Exchange slots on a copy, then
// reverse that exchange on *all* method-labelled output maps.
const exchange = x => x===null ? null : {...x,rms:x.blend,blend:x.rms};
function prepare(p) {
  assert(p.weight===1 || (p.weight===0 && p.y<800),'Expected a census or below-800 supplement');
  return {...p,games:p.games.map(g=>({...g,actual:exchange(g.actual),fixed:exchange(g.fixed)}))};
}
function restore(groups) {
  for (const g of Object.values(groups)) {
    for (const mode of modes) {
      for (const bin of Object.values(g.bins)) {
        bin[mode].methods=exchange(bin[mode].methods);
      }
      for (const k of [...cohorts,'mate','material']) {
        const view=g[k][mode];
        view.ranks=exchange(view.ranks);
        assert.equal(view.gain.point,view.ranks.rms.vsFiveSoft);
      }
    }
  }
}

const band=y=>y<800?'below':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':'upper';
const available=g=>modes.every(mode=>g[mode]!==null && g[mode].minimum>=20);
const order=(r,mode,k)=>Math.sign(r.a[mode][k]-r.b[mode][k]);

function compare(rows,mode,key) {
  let better=0,worse=0,repaired=0,reversed=0;
  // E324 evaluates a callback both for the point estimate and for the
  // resampling values. Keep the counts outside that callback.
  for (const r of rows) {
    const next=order(r,mode,'rms'), before=order(r,mode,key);
    if (next>before) better++;
    if (next<before) worse++;
    if (next===1 && before===-1) repaired++;
    if (next===-1 && before===1) reversed++;
  }
  const gain=interval(rows,r=>(order(r,mode,'rms')-order(r,mode,key))/2);
  return {...gain,n:rows.length,better,tied:rows.length-better-worse,worse,repaired,reversed};
}

// Use the original method names and compare exactly the same supported
// player pairs as E330, with first-game rating strata and no supplements.
function paired(histories,g) {
  const rows={all:[],same:[],exceptional:[]}, eligible={all:0,same:0,exceptional:0};
  for (const {y,weight,games} of histories) {
    if (weight===0 || y>=2000) continue;
    const chosen=pairIndices(games);
    for (const k of cohorts) {
      if (!chosen[k]) continue;
      eligible[k]++;
      const [i,j]=chosen[k],a=games[i],b=games[j];
      if (available(a) && available(b)) rows[k].push({a,b,w:weight,band:band(y)});
    }
  }
  for (const k of cohorts) {
    assert.equal(eligible[k],g[k].eligible.n);
    assert.equal(rows[k].length,g[k].supported.n);
    for (const mode of modes) {
      const view=g[k][mode];
      view.paired=Object.fromEntries(controls.map(key=>{
        const result=compare(rows[k],mode,key);
        const {point,lower,upper}=result;
        if (key==='fiveSoft') assert.deepEqual({point,lower,upper},view.gain);
        if (key==='shipped') assert.equal(point,view.ranks.rms.vsShipped);
        if (point!==null) {
          const delta=view.ranks.rms.agreement-view.ranks[key].agreement;
          assert(Math.abs(point-delta)<1e-12);
        }
        return [key,result];
      }));
    }
  }
}

export function report(histories) {
  assert(Array.isArray(histories) && histories.length);
  const {primary,groups}=e330(histories.map(prepare));
  restore(groups);
  paired(histories,groups.under2000);
  return {primary:{method:'rms',reference:'fiveSoft',...primary},groups};
}
