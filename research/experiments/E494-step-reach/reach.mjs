import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,groups,each,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {metrics,band,sum,change} from '../E415-direction-costs/direction.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';
import {nested,report as previous} from '../E493-step-benefit/steps.mjs';

const bits=[1,2,4,8],masks=Array.from({length:16},(_,i)=>i);
const count=(rows,f)=>sum(rows,r=>Number(f(r)));

export function action({S,R,H,T}){
  assert([S,R,H,T].every(Number.isFinite));
  assert(S===R||S===H&&H<R);
  if(T===S)return 0;
  assert(H<=T&&T<=R&&H<R);
  assert(T===R||display(T)<display(R));
  assert(T===H||display(T)>display(H));
  if(S===H)return T===R?2:1;
  return T===H?8:4;
}

export function assign(row,mask){
  assert(masks.includes(mask));
  return (action(row)&mask)?row.T:row.S;
}

export function breakdown(rows,grid){
  const n=rows.length;
  const stats=each(bits,b=>{
    const set=rows.filter(t=>action(t)===b);
    const shifts=set.map(t=>change({B:t.S,y:t.y},t.T,grid));
    const prior=count(set,t=>change({...t,B:t.R},t.S,grid).further);
    const after=count(set,t=>change({...t,B:t.R},t.T,grid).further);
    const total=sum(shifts,t=>t.gain);
    return {n:set.length,total,gain:total/n,prior,after,
      helped:count(shifts,t=>t.gain>0),hurt:count(shifts,t=>t.gain<0)};
  });
  assert.equal(sum(bits,b=>stats[b].n),count(rows,t=>t.S!==t.T));
  return stats;
}

function scale(rows,grid,prior,ref){
  const sets=each(Object.keys(groups),g=>rows.filter(r=>groups[g].includes(band(r.y))));
  const actions=each([...bands,'general'],g=>breakdown(sets[g],grid));
  const evidence=each(masks,m=>{
    const table=each(Object.keys(groups),g=>{
      const set=sets[g].map(t=>({...t,value:assign(t,m)}));
      const {required,n}=prior.groups[g];
      assert.equal(n,set.length);
      const fromB=metrics(set,'value','full',grid);
      const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
      const fromS=metrics(set.map(t=>({...t,B:t.S})),'value','full',grid);
      if(actions[g]){
        const idx=bits.filter(b=>m&b);
        near(fromS.gain,sum(idx,b=>actions[g][b].gain));
        assert.equal(fromR.further,ref.switch.table[g].fromR.further+
          sum(idx,b=>actions[g][b].after-actions[g][b].prior));
      }
      if(m===0||m===15){
        const original=(m===0?ref.switch:ref.full).table[g];
        for(const [k,v] of Object.entries({fromB,fromR,fromS}))assert.deepEqual(v,original[k]);
      }
      return {required,n,fromB,fromR,fromS};
    });
    const check=checks(table);
    const gains=each(bands.slice(0,4),g=>table[g].fromB.gain);
    return {check,gains,losses:bands.slice(2,4).map(g=>-table[g].fromR.gain),
      further:table.general.fromR.further,table:m===3?table:null};
  });
  return {evidence,actions};
}

export function gates(scales,sparse){
  const all=m=>Object.values(scales).map(s=>s.evidence[m].check);
  const retained=masks.filter(m=>all(m).every(c=>c.retained));
  const averages=retained.filter(m=>all(m).every(c=>c.averages));
  const intermediate=averages.filter(m=>all(m).every(c=>!c.worseThanRank.length));
  const safe=intermediate.filter(m=>all(m).every(c=>!c.unsafe.length));
  return {retained,averages,intermediate,safe,pass:sparse.length?[]:safe};
}

export function report(archive,prior,base,original){
  const ref=previous(archive,prior,base);
  assert.equal(hash(json(ref)),original);
  const {out,proof}=nested(archive);
  assert.deepEqual(proof,ref.proof);
  assert.equal(digest(out),ref.forecasts);
  const analysis=each(['pace','plain'],key=>{
    const rows=out[key].map(t=>({...t,T:t.values.full}));
    const scales=each(['raw','grid'],s=>scale(rows,s==='grid',prior[s],
      each(['switch','full'],k=>ref.analysis[key][k].scales[s])));
    const C=rows.map(t=>display(t.S)),R=rows.map(t=>display(assign(t,3)));
    const result=paired({C,R,O:R,S:C},rows.map(t=>t.y));
    const intervals=each(Object.keys(groups),g=>{
      near(result[g].total.mean,scales.grid.evidence[3].table[g].fromS.gain);
      return result[g].total;
    });
    return {scales,intervals,gates:gates(scales,ref.sparse)};
  });
  return {analysis,sparse:ref.sparse,forecasts:ref.forecasts};
}
