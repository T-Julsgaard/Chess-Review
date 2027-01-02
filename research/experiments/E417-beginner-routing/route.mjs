import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near,paired} from '../E386-order-scale/order.mjs';
import {band,metrics,sum,bound} from '../E415-direction-costs/direction.mjs';
import {intervals} from '../E415-direction-costs/paired.mjs';
import {agree,sets} from '../E416-four-forecasts/limits.mjs';

const arms=['plain','pace'],rules=['restricted','hybrid'];
const beginners=bands.slice(0,2);
const count=(rows,f)=>sum(rows,r=>Number(f(r)));

export function qualify(r,key){
  return display(r.H)<1000&&agree(r,sets[key])<r.B;
}
export function route(r,key,policy){
  assert(arms.includes(key)&&rules.includes(policy));
  if(qualify(r,key))return r.H;
  return policy==='restricted'?r.B:r[key];
}

export function audit(rows,key,policy,grid){
  const D=grid?display:x=>x;
  const changed=rows.map(r=>({...r,value:route(r,key,policy)}));
  const result=metrics(changed,'value','full',grid);
  const old=policy==='restricted'?'B':key;
  const switches=changed.filter(r=>qualify(r,key));
  const delta=switches.length?metrics(switches.map(r=>({...r,B:r[old]})),'value','full',grid):
    {gain:0,cuts:0,changed:0,further:0,tie:grid?0:null};
  const baseline=metrics(rows,old,'full',grid);
  near(result.gain-baseline.gain,delta.gain*switches.length/rows.length);
  const low=(r,v)=>D(v)<D(r.B)&&D(r.B)<=r.y;
  const introduced=count(switches,r=>low(r,r.value)&&!low(r,r[old]));
  const resolved=count(switches,r=>!low(r,r.value)&&low(r,r[old]));
  assert.equal(result.further-baseline.further,introduced-resolved);
  return {...result,qualify:switches.length,down:delta.cuts,up:delta.changed-delta.cuts,
    versusFallback:result.gain-baseline.gain,additionalDecrease:delta.further,
    additionalTie:delta.tie,introduced,resolved};
}

export function ceilings(rows,grid,required){
  const out=each([...arms,'any'],key=>{
    const candidates=rows.map(r=>({...r,extra:(key==='any'?display(r.H)<1000:qualify(r,key))?r.H:r.B}));
    return bound(candidates,['plain','pace','extra'],grid,required);
  });
  assert(out.any.gain>=out.plain.gain&&out.plain.gain>=out.pace.gain);
  return out;
}

function uncertainty(rows,policy){
  const forecasts=rows.map(r=>({...r,...each(arms,k=>route(r,k,policy))}));
  const reference=each(Object.keys(groups),g=>{
    const list=forecasts.filter(r=>groups[g].includes(band(r.y)));
    return {n:list.length,changes:each(arms,k=>each(['full','step'],p=>metrics(list,k,p,true)))};
  });
  const result=intervals(forecasts,reference);
  const incremental=each(arms,key=>{
    const C=rows.map(r=>display(r[key])),R=forecasts.map(r=>display(r[key]));
    return paired({C,R,O:R,S:C},rows.map(r=>r.y));
  });
  return each(Object.keys(groups),g=>each(arms,k=>({...result[g][k].full,additional:incremental[k][g].total})));
}

export function report(rows,prior){
  const sparse=bands.filter(b=>prior.grid.groups[b].n<100);
  const ci=each(rules,k=>uncertainty(rows,k));
  const groupsOut=each(Object.keys(groups),g=>{
    const list=rows.filter(r=>groups[g].includes(band(r.y)));
    return each(['grid','raw'],s=>{
      const grid=s==='grid',ref=prior[s].groups[g];
      const limits=beginners.includes(g)?ceilings(list,grid,ref.required):null;
      assert.equal(list.length,ref.n);
      const scores=each(arms,k=>each(rules,p=>{
        const m=audit(list,k,p,grid);
        if(grid){
          const u=ci[p][g][k];
          near(m.gain,u.gain.mean);near(m.harm,u.harm.mean);
          near(m.gain-ref.changes[k].full.gain,u.additional.mean);
        }
        if(limits)assert(m.gain<=limits[k].gain+1e-8);
        return m;
      }));
      return {n:ref.n,required:ref.required,limits,scores};
    });
  });
  const checks=each(arms,k=>each(rules,p=>each(['grid','raw'],s=>{
    const item=b=>groupsOut[b][s].scores[k][p];
    const retained=beginners.every(b=>item(b).gain>0&&item(b).gain>=groupsOut[b][s].required);
    const losses=['midLow','midHigh','upper','under2000','general'].filter(b=>item(b).gain<0);
    const unsafe=!!(item('general').further||item('general').tie);
    return {retained,losses,unsafe,pass:retained&&!losses.length&&!unsafe&&!sparse.length};
  })));
  return {sparse,checks,groups:groupsOut,ci};
}
