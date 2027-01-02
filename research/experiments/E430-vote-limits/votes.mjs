import assert from 'node:assert/strict';
import {each,bands,groups,near} from '../E386-order-scale/order.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,change} from '../E415-direction-costs/direction.mjs';
import {opportunity} from '../E418-switch-benefit/switch.mjs';
import {evaluate,checks} from '../E418-switch-benefit/score.mjs';
import {arms} from '../E428-beginner-augmentation/augment.mjs';

export function pattern(held,j,key){
  const pair=[key,...models.filter(k=>k!==key)];
  const votes=(k,o)=>arms.map(a=>{
    const row=held[a][j],v=row.decision[k][o];
    assert.equal(opportunity(row,row[k]),v!==null);
    assert(v===null||Number.isFinite(v));
    return v>0?'1':'0';
  }).join('');
  return ['protected','natural'].map(o=>pair.map(k=>votes(k,o)).join('')).join('');
}

export function bound(cells,base,n,required){
  assert(n>0&&Number.isFinite(base)&&Number.isFinite(required));
  const usable=cells.filter(c=>c.gain>0);
  assert(usable.every(c=>Number.isSafeInteger(c.cost)&&c.cost>=0));
  const free=usable.filter(c=>!c.cost).reduce((s,c)=>s+c.gain,base);
  const paid=usable.filter(c=>c.cost).sort((a,b)=>b.gain/b.cost-a.gain/a.cost);
  let cost=0,need=required*n-free;
  for(const c of paid){
    if(need<=1e-7)break;
    cost+=c.cost*Math.min(1,need/c.gain);
    need-=c.gain;
  }
  const minimum=need>1e-7?null:Math.ceil(Math.max(0,cost-1e-8));
  return {n,required,rank:base/n,safe:free/n,minimum,
    unconstrained:paid.reduce((s,c)=>s+c.gain,free)/n};
}

export function ceiling(rows,key,grid,prior){
  const cells=new Map(),beginners=bands.slice(0,2);
  const base=each(beginners,()=>0);
  for(const r of rows){
    const b=band(r.y),R=r[key];
    if(beginners.includes(b))base[b]+=change(r,R,grid).gain;
    if(!opportunity(r,R))continue;
    const c=cells.get(r.bits)??{cost:0,n:0,below:0,lower:0};
    const delta=change({B:R,y:r.y},r.H,grid);
    assert(delta.cut);
    c.n++;
    c.cost+=Number(delta.further);
    if(beginners.includes(b))c[b]+=delta.gain;
    cells.set(r.bits,c);
  }
  const all=[...cells.values()];
  return {patterns:cells.size,unsafe:all.filter(c=>c.cost>0).length,
    ...each(beginners,b=>{
      const {n,required,changes}=prior.groups[b];
      near(base[b]/n,changes[key].full.gain);
      return bound(all.map(c=>({gain:c[b],cost:c.cost})),base[b],n,required);
    })};
}

export function report(held,prior){
  const sparse=bands.filter(b=>prior.grid.groups[b].n<100);
  return each(models,key=>{
    const data=held.original.map((r,j)=>({...r,votes:pattern(held,j,key)}));
    const outputs={};
    for(const size of [4,8,16]){
      const rows=data.map(r=>{
        const bits=r.votes.slice(0,size);
        const value=bits.includes('0')?r[key]:r.H;
        return {...r,bits,value};
      });
      const sets=each(Object.keys(groups),b=>rows.filter(r=>groups[b].includes(band(r.y))));
      const scores=each(['grid','raw'],s=>{
        const table=each(Object.keys(sets),b=>evaluate(sets[b],key,s==='grid',prior[s].groups[b]));
        const limits=ceiling(rows,key,s==='grid',prior[s]);
        if(size>4){
          const earlier=outputs[size/2].scores[s];
          assert(table.general.fromR.cuts<=earlier.table.general.fromR.cuts);
          assert(limits.patterns>=earlier.limits.patterns);
          for(const b of bands.slice(0,2)){
            const x=limits[b],y=earlier.limits[b];
            assert(x.safe+1e-8>=y.safe&&x.unconstrained+1e-8>=y.unconstrained);
            assert((x.minimum??Infinity)<=(y.minimum??Infinity));
          }
        }
        return {table,checks:checks(table),limits};
      });
      const passed=!sparse.length&&Object.values(scores).every(({checks:c})=>
        c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
      outputs[size]={scores,sparse,passed};
    }
    return outputs;
  });
}
