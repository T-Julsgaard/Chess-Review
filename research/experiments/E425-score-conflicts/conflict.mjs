import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';

const loss=(v,y)=>Math.abs(v-y);
const rate=(a,n)=>n?a/n:null;
export function partition(rows,keys){
  const cells=new Map();
  for(const r of rows){
    const id=keys.map(k=>r[k]).join(':');
    if(!cells.has(id))cells.set(id,[]);
    cells.get(id).push(r);
  }
  return [...cells.values()];
}

export function match(rows,keys){
  const cells=partition(rows.filter(r=>r.H<Math.min(r.B,r.R)),keys);
  let groups=0,left=0,right=0,pairs=0,wins=0,delta=0,risk=0;
  let balanced=0,balancedGap=0,balancedRisk=0;
  for(const cell of cells){
    const a=cell.filter(r=>r.switched),b=cell.filter(r=>!r.switched);
    if(!a.length||!b.length)continue;
    groups++;left+=a.length;right+=b.length;
    for(const x of a){
      let w=0,gap=0,d=0;
      for(const z of b){
        assert.equal(x.R,z.R);
        w+=x.y===z.y ? .5 : Number(x.y<z.y);
        gap+=z.y-x.y;
        d+=Number(z.R<=z.y)-Number(x.R<=x.y);
      }
      pairs+=b.length;wins+=w;delta+=gap;risk+=d;
      balanced+=w/b.length;balancedGap+=gap/b.length;balancedRisk+=d/b.length;
    }
  }
  return {groups,left,right,pairs,byPair:{lower:rate(wins,pairs),difference:rate(delta,pairs),
    risk:rate(risk,pairs)},byPerson:{lower:rate(balanced,left),difference:rate(balancedGap,left),
    risk:rate(balancedRisk,left)}};
}

export function interval(cell,protect,minimum=1,multi=false){
  const folds=new Set(cell.map(r=>r.fold)).size;
  const top=Math.max(cell[0].B,cell[0].R);
  let floor=0;
  for(const r of cell){
    assert.equal(r.B,cell[0].B);
    assert.equal(r.R,cell[0].R);
    floor=Math.max(floor,r.S);
    if(protect)for(const k of ['B','R']){
      if(r[k]<=r.y||r[k]===display(r.y))floor=Math.max(floor,r[k]);
    }
  }
  assert(floor<=top&&display(top)===top&&display(floor)===floor);
  return {floor:cell.length<minimum||(multi&&folds<2)?top:floor,top};
}

export function optimal(part,{floor,top}){
  assert(part.length);
  const values=part.map(r=>r.y).sort((a,b)=>a-b);
  const m=values[Math.floor(values.length/2)];
  const clip=x=>Math.min(top,Math.max(floor,x));
  const lo=clip(50*Math.floor(m/50)),hi=clip(50*Math.ceil(m/50));
  const error=x=>sum(values,y=>loss(x,y));
  return error(lo)<=error(hi)?lo:hi;
}

const reference=b=>b==='below'||b==='lower'?'B':'R';
const value=(r,v)=>loss(r[reference(r.b)],r.y)-loss(v,r.y);
function limits(cells,prior,protect,n=1,multi=false){
  const parts=cells.map(cell=>({cell,range:interval(cell,protect,n,multi)}));
  const open=parts.filter(p=>p.range.floor<p.range.top);
  const output=each(bands.slice(0,4),b=>{
    let total=0,people=0,flexible=0;
    for(const {cell,range} of parts){
      const part=cell.filter(r=>r.b===b);
      if(!part.length)continue;
      people+=part.length;
      flexible+=Number(range.floor<range.top)*part.length;
      const v=optimal(part,range);
      total+=sum(part,r=>value(r,v));
    }
    assert.equal(people,prior[b].n);
    const required=reference(b)==='R'?0:prior[b].required;
    return {gain:total/people,required,flexible,meets:total/people>=required-1e-8};
  });
  return {open:open.length,people:sum(open,c=>c.cell.length),output};
}

export function joint(cells,prior){
  const curves=cells.map(cell=>{
    const {floor,top}=interval(cell,true);
    const points=[];
    for(let v=floor;v<=top;v+=50){
      const gain=b=>sum(cell,r=>r.b===b?value(r,v):0)/prior[b].n;
      points.push({mid:gain('midLow'),low:gain('lower')});
    }
    return points;
  });
  const multipliers=[0,...Array.from({length:10},(_,i)=>2**(i-6))];
  const proof=multipliers.map(m=>{
    const upper=sum(curves,c=>Math.max(...c.map(p=>p.mid+m*p.low)))-m*prior.lower.required;
    return {m,upper};
  });
  const best=proof.reduce((a,b)=>a.upper<=b.upper?a:b);
  return {best,excluded:best.upper< -1e-7,proof};
}

function review(rows,keys,prior){
  const cells=partition(rows,keys);
  const both=joint(cells,prior);
  const support=each(['1','2','5','20','fold'],k=>limits(cells,prior,true,k==='fold'?1:Number(k),k==='fold'));
  const free=limits(cells,prior,false);
  near(both.proof[0].upper,support['1'].output.midLow.gain);
  for(const b of bands.slice(0,4)){
    const score=k=>support[k].output[b].gain;
    assert(free.output[b].gain+1e-8>=score('1'));
    for(const [x,y] of [['1','2'],['2','5'],['5','20'],['2','fold']])assert(score(x)+1e-8>=score(y));
  }
  const multiple=c=>new Set(c.map(r=>r.fold)).size>1;
  return {groups:cells.length,singletons:cells.filter(c=>c.length===1).length,
    multi:cells.filter(multiple).length,multiPlayers:sum(cells,c=>multiple(c)?c.length:0),both,support,free};
}

export function report(held,baseline){
  return each(['plain','pace'],key=>{
    const rows=held.map(r=>{
      const R=display(r[key]),S=display(policy(r,key,'protected'));
      return {y:r.y,fold:r.fold,b:band(r.y),B:display(r.B),M:display(r.median),
        R,S,H:display(r.H),switched:S<R};
    });
    const keys=['R','B','H'],prior=baseline.results[key].protected.scales.grid.table;
    const matches=keys.map((_,j)=>match(rows,keys.slice(0,j+1)));
    const bounds=[keys,[...keys,'switched'],[...keys,'switched','M']].map(k=>review(rows,k,prior));
    for(let i=1;i<bounds.length;i++)for(const b of bands.slice(0,4)){
      assert(bounds[i].support['1'].output[b].gain+1e-8>=bounds[i-1].support['1'].output[b].gain);
    }
    return {matches,bounds};
  });
}
