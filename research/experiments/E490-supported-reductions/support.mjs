import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,groups,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,metrics,change,sum} from '../E415-direction-costs/direction.mjs';
import {policy,checks} from '../E418-switch-benefit/score.mjs';
import {compare,spread} from '../E489-training-stability/stability.mjs';

const stages=['rank','switch'],rules=['original','veto','direction','closest'];
const n=(a,f)=>a.filter(f).length;
export function proposals(B,original,refits){
  assert(refits.length===4&&[B,original,...refits].every(Number.isFinite));
  const top=Math.max(original,...refits);
  const veto=Math.max(B,original);
  const direction=top<B?original:veto;
  const closest=original>=B?original:Math.min(B,top);
  assert(original<=direction&&direction<=closest&&closest<=veto);
  return {original,direction,closest,veto};
}

export function prepare(archive,key,stage){
  const {held,clock,deletions}=archive;
  return held.map((r,i)=>{
    const original=stage==='rank'?r[key]:policy(r,key,'protected');
    const predictions=deletions[i].map(entry=>{
      const {rank,fraction,gain}=entry[key];
      const gap=display(rank)-display(r.H);
      assert.equal(fraction!==null,display(r.H)<Math.min(display(rank),display(r.B)));
      assert.equal(gain,fraction===null?0:fraction*gap);
      return stage==='switch'&&fraction>0?r.H:rank;
    });
    const forecasts=proposals(r.B,original,predictions);
    const raw=r.B-original,drop=display(r.B)-display(original);
    const fraction=raw>0?(r.B-forecasts.closest)/raw:0;
    assert(fraction>=0&&fraction<=1);
    const shift=change(r,original,true);
    return {i,clock:clock[i],fold:r.fold,B:r.B,R:r[key],y:r.y,drop,forecasts,
      margin:raw,sd:1-fraction,rankSD:spread(predictions),unsafe:shift.further,worse:shift.gain<0};
  });
}

export function matched(rows){
  const bins=new Map(),pairs=[];
  for(const t of rows.filter(r=>r.drop>0)){
    const id=[t.fold,t.clock,display(t.B),t.drop].join('/');
    if(!bins.has(id))bins.set(id,[]);
    bins.get(id).push(t);
  }
  for(const bin of bins.values()){
    bin.sort((a,b)=>a.margin-b.margin||a.i-b.i);
    for(let i=1;i<bin.length;i+=2)pairs.push([bin[i-1],bin[i]]);
  }
  return pairs;
}

export function retention(rows,grid){
  const a=rows.map(t=>({prior:change(t,t.forecasts.original,grid),after:change(t,t.value,grid)}));
  for(const {prior:x,after:y} of a){
    assert(!y.further||x.further);
    assert(y.end>=x.end&&y.end<=Math.max(x.start,x.end));
  }
  const unsafe=a.filter(t=>t.prior.further),benefit=a.filter(t=>t.prior.cut&&t.prior.gain>0);
  return {unsafe:unsafe.length,removed:n(unsafe,t=>!t.after.further),
    shortened:n(unsafe,t=>t.after.further&&t.after.end>t.prior.end),
    unchanged:n(unsafe,t=>t.after.end===t.prior.end),
    harmBefore:sum(unsafe,t=>-t.prior.gain),harmAfter:sum(unsafe,t=>-t.after.gain),
    helpful:benefit.length,helpRemoved:n(benefit,t=>!t.after.cut),
    helpShortened:n(benefit,t=>t.after.cut&&t.after.end>t.prior.end),
    before:sum(benefit,t=>t.prior.gain),after:sum(benefit,t=>t.after.gain)};
}

function evaluate(rows,key,stage,prior,baseline){
  const pairs=matched(rows);
  const evidence={cuts:n(rows,t=>t.drop>0),pairs:pairs.length,
    digest:digest(pairs.map(p=>p.map(t=>t.i))),unsafe:compare(pairs,'unsafe'),worse:compare(pairs,'worse')};
  const candidates=each(rules,rule=>{
    const values=rows.map(t=>({...t,value:t.forecasts[rule]}));
    const scales=each(['grid','raw'],s=>{
      const grid=s==='grid';
      const table=each(Object.keys(groups),g=>{
        const set=values.filter(t=>groups[g].includes(band(t.y)));
        assert.equal(set.length,prior[s].groups[g].n);
        const required=prior[s].groups[g].required;
        const fromB=metrics(set,'value','full',grid);
        const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
        const fromOriginal=metrics(set.map(t=>({...t,B:t.forecasts.original})),'value','full',grid);
        const history=retention(set,grid);
        assert.equal(history.unsafe-history.removed,fromB.further);
        assert.equal(history.shortened+history.unchanged,fromB.further);
        if(rule==='original'){
          const ref=stage==='rank'?prior[s].groups[g].changes[key].full:
            baseline.analysis[key].candidates.original.scales[s].table[g].fromB;
          assert.deepEqual(fromB,ref);
        }
        return {n:set.length,required,fromB,fromR,fromOriginal,history};
      });
      return {table,checks:checks(table)};
    });
    let intervals=null;
    if(rule==='closest'){
      const C=values.map(t=>display(t.forecasts.original)),R=values.map(t=>display(t.value));
      const limits=paired({C,R,O:R,S:C},values.map(t=>t.y));
      intervals=each(Object.keys(groups),g=>{
        near(limits[g].total.mean,scales.grid.table[g].fromOriginal.gain);
        return limits[g].total;
      });
    }
    const pass=Object.values(scales).every(({checks:c})=>c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
    return {scales,pass,intervals};
  });
  return {evidence,candidates,pass:evidence.unsafe.pass&&candidates.closest.pass&&!baseline.sparse.length};
}

export function report(archive,prior,baseline){
  const analysis=each(models,key=>each(stages,stage=>evaluate(prepare(archive,key,stage),key,stage,prior,baseline)));
  return {analysis,sparse:baseline.sparse};
}
