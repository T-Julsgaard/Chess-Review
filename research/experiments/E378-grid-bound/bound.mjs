import assert from 'node:assert/strict';
import {bands,menu,predict,learn} from '../E376-grid-coverage/grid.mjs';

const sum=a=>a.reduce((s,v)=>s+v,0);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const fill=n=>Array(n).fill(0);
const rational=p=>p.map(x=>Math.max(0,Math.round(x*1e8)));
const share=a=>a.map(v=>v/sum(a));
const total=(matrix,policy)=>matrix.reduce((s,row,j)=>s.map((v,k)=>v+row[policy[j]][k]),fill(matrix[0][0].length));
const firstMin=(list,fn)=>{
  let best=Infinity,index=-1;
  for(let i=0;i<list.length;i++){
    const v=fn(list[i],i);
    if(v<best){best=v;index=i;}
  }
  assert(index>=0);
  return index;
};

// Solve a restricted finite game. For a distribution p on criteria,
// maximizing the minimum payoff over known policies is equivalent to
// maximizing sum(u) for u>=0 with (C-payoff)u<=1 for every policy,
// where u=p/(C-min payoff). Use slack columns to recover the dual mix.
// Numerical results only propose witnesses. Exact checks decide status.
export function game(payoffs){
  const n=payoffs[0].length,m=payoffs.length,d=n+m;
  const scale=Math.max(1,...payoffs.map(row=>Math.max(...row.map(Math.abs))));
  const A=payoffs.map((a,i)=>{
    assert(a.length===n&&a.every(Number.isFinite));
    const r=new Float64Array(d+1);
    for(let j=0;j<n;j++)r[j]=2-a[j]/scale;
    r[n+i]=1;
    r[d]=1;
    return r;
  });
  const basis=A.map((_,i)=>n+i);
  const c=new Float64Array(d+1);
  c.fill(-1,0,n);
  for(let step=0;step<5000;step++){
    const j=c.findIndex((v,i)=>i<d&&v< -1e-10);
    if(j===-1){
      const x=fill(n);
      for(const [i,b] of basis.entries())if(b<n)x[b]=Math.max(0,A[i][d]);
      const y=Array.from(c.slice(n,d),v=>Math.max(0,v));
      assert(sum(x)>0&&sum(y)>0);
      return {p:share(x),mix:share(y)};
    }
    let k=-1,min=Infinity;
    for(const [i,r] of A.entries())if(r[j]>1e-10){
      const ratio=r[d]/r[j];
      if(ratio<min-1e-12||Math.abs(ratio-min)<=1e-12&&basis[i]<basis[k]){
        min=ratio;k=i;
      }
    }
    assert(k>=0);
    const pivot=A[k],den=pivot[j];
    for(let t=0;t<=d;t++)pivot[t]/=den;
    for(const row of [...A,c])if(row!==pivot){
      const alpha=row[j];
      for(let t=0;t<=d;t++)row[t]-=alpha*pivot[t];
      row[j]=0;
    }
    basis[k]=j;
  }
  throw Error('Restricted solver iteration limit');
}

export function exact({columns,denominators},weights,strategy){
  assert(weights.length===denominators.length&&sum(weights)>0);
  assert(weights.every(v=>Number.isSafeInteger(v)&&v>=0));
  const common=denominators.reduce((a,v)=>a*BigInt(v),1n);
  const coeff=weights.map((w,k)=>BigInt(w)*(common/BigInt(denominators[k])));
  let minimum=0n;
  for(const cell of columns){
    let best=null;
    for(const option of cell){
      assert(option.length===coeff.length&&option.every(Number.isSafeInteger));
      const s=option.reduce((n,v,i)=>n+BigInt(v)*coeff[i],0n);
      if(best===null||s<best)best=s;
    }
    minimum+=best;
  }
  const whole=common*BigInt(sum(weights));
  const mixed=denominators.map(()=>0n);
  for(const {count,policy} of strategy){
    assert(Number.isSafeInteger(count)&&count>0&&policy.length===columns.length);
    for(const [j,i] of policy.entries()){
      assert(Number.isInteger(i)&&i>=0&&i<columns[j].length);
      columns[j][i].forEach((v,k)=>mixed[k]+=BigInt(count)*BigInt(v));
    }
  }
  const mass=sum(strategy.map(v=>v.count));
  assert(Number.isSafeInteger(mass)&&mass>0);
  const totals=mixed.map((n,i)=>n*(common/BigInt(denominators[i])));
  const worst=totals.reduce((a,b)=>a>b?a:b);
  const mixDen=common*BigInt(mass);
  assert(minimum*mixDen<=worst*whole);
  const frac=(v,w)=>({numerator:String(v),denominator:String(w),value:Number(v)/Number(w)});
  const middle=BigInt(weights[0]+weights[1]);
  return {lower:frac(minimum,whole),upper:frac(worst,mixDen),
    middleFloor:minimum>0n&&middle>0n?frac(minimum,common*middle):null,
    ruledOut:minimum>0n,mixtureFeasible:worst<=0n};
}

function witness(columns,initial){
  const policy=initial.slice();
  let current=total(columns,policy);
  const price=v=>sum(v.map(x=>Math.max(0,x)**2));
  for(let step=0;step<30&&price(current)>0;step++){
    let changes=0;
    for(const [j,cell] of columns.entries()){
      const old=cell[policy[j]];
      const adjust=a=>current.map((x,k)=>x-old[k]+a[k]);
      const i=firstMin(cell,a=>price(adjust(a)));
      if(price(adjust(cell[i]))<price(current)-1e-10){
        current=adjust(cell[i]);policy[j]=i;changes++;
      }
    }
    if(!changes)break;
  }
  return policy;
}

export function solve(problem,starts=[]){
  const {columns,denominators:den}=problem;
  assert(den.every(x=>Number.isSafeInteger(x)&&x>0));
  const x=columns.map(cell=>cell.map(v=>v.map((t,i)=>t/den[i])));
  const response=p=>x.map(c=>firstMin(c,v=>dot(v,p)));
  const policies=[response(den.map(()=>1/den.length))],payoffs=[total(x,policies[0])];
  for(let i=1;i<=180;i++){
    const {p,mix}=game(payoffs);
    const next=response(p),v=total(x,next);
    const gap=Math.min(...payoffs.map(a=>dot(a,p)))-dot(v,p);
    if(gap<=1e-6||i===180||policies.some(a=>a.every((t,j)=>t===next[j]))){
      const weights=rational(p),counts=rational(mix);
      const strategy=policies.map((policy,k)=>({policy,count:counts[k]})).filter(r=>r.count);
      const bounds=exact(problem,weights,strategy);
      let deterministic=null;
      if(!bounds.ruledOut)for(const start of [...starts,...strategy.map(v=>v.policy),next]){
        const test=witness(x,start),s=total(columns,test);
        if(s.every(t=>Number.isSafeInteger(t)&&t<=0)){
          deterministic={policy:test,totals:s,differences:s.map((n,k)=>n/den[k])};break;
        }
      }
      return {iterations:i,weights,strategy,bounds,deterministic};
    }
    policies.push(next);
    payoffs.push(v);
  }
  throw Error('No result');
}

// Hitting the target is inclusive. Costs use integer points so even
// summation over the full roster is exact prior to optimization.
function cost(y,l,h){
  return h-l+20*Math.max(0,l-y,y-h);
}
export function matrix(rows,model){
  assert.deepEqual(model.control.locations,model.candidate.locations);
  assert.deepEqual(model.control.displacements,model.candidate.displacements);
  assert.equal(menu.length,136);
  const choices=new Set(menu.map(m=>m.left+':'+m.right));
  for(let w=1;w<=16;w++)for(let l=0;l<w;l++)assert(choices.has(l+':'+(w-l)));
  const {locations,displacements}=model.control;
  const ids=a=>a.actions.map(m=>{
    const i=menu.findIndex(t=>t.left===m.left&&t.right===m.right);
    assert(i>=0);return i;
  });
  const control=ids(model.control),candidate=ids(model.candidate);
  const counts=fill(6),natural=fill(6);
  const cells=Array.from({length:50},()=>[]);
  for(const r of rows){
    const {B,H,y,sample}=r;
    assert(Number.isSafeInteger(y)&&y>0&&y<2500);
    const i=locations.filter(c=>c<B).length;
    const j=5*i+displacements[i].filter(c=>c<H-B).length;
    const b=[800,1000,1400,1800,2000].filter(c=>y>=c).length;
    const ordinary=sample==='general';
    assert(ordinary||b<2&&sample===bands[b]);
    counts[b]++;
    if(ordinary)natural[b]++;
    const ref=Math.floor(B/50)*50;
    function baseline(rule,idx){
      const {lo,hi}=predict({B,H},rule);
      assert.equal(lo,ref-50*menu[idx].left);
      assert.equal(hi,ref+50*menu[idx].right);
      return cost(y,lo,hi);
    }
    const a=baseline(model.control,control[j]),p=baseline(model.candidate,candidate[j]);
    cells[j].push({ordinary,ref,b,y,base:b<2?p:a});
  }
  assert(cells.every(c=>c.length));
  const denominators=[natural[2],natural[3],...counts,natural[0],natural[1]];
  // A miss contributes +850 and a hit -150. The sum divided by
  // band size is 1000 times (miss fraction minus 0.15).
  const columns=cells.map(cell=>menu.map(({left,right})=>{
    const v=fill(10);
    for(const {ordinary,ref,b,y,base} of cell){
      const l=ref-50*left,h=ref+50*right;
      v[2+b]+=y<l||y>h?850:-150;
      if(ordinary&&b<4)v[b<2?8+b:b-2]+=cost(y,l,h)-base;
    }
    return v;
  }));
  return {columns,denominators,natural,counts,control,candidate};
}

export function certificate(training,model){
  const trained=learn(training);
  assert.deepEqual(model,trained.model);
  const {columns,denominators,natural,counts,control,candidate}=matrix(training,model);
  assert.equal(sum(natural),10000);
  assert.equal(sum(counts),10445);
  const baseline=policy=>total(columns,policy).map((v,i)=>v/denominators[i]);
  const start={control:baseline(control),candidate:baseline(candidate)};
  assert(start.control.slice(0,2).every(t=>t===0));
  assert(start.candidate.slice(8).every(t=>t===0));
  for(const [j,l] of [[control,0],[candidate,trained.training.trace.length-1]]){
    const miss=trained.training.trace[l].misses;
    assert.deepEqual(total(columns,j).slice(2,8),miss.map((n,b)=>1000*n-150*counts[b]));
  }
  const primary=solve({columns:columns.map(c=>c.map(v=>v.slice(0,8))),
    denominators:denominators.slice(0,8)},[control,candidate]);
  const retention=solve({columns,denominators},[control,candidate]);
  assert(!primary.bounds.ruledOut||(!retention.deterministic&&!retention.bounds.mixtureFeasible));
  return {natural,counts,start,primary,retention};
}
