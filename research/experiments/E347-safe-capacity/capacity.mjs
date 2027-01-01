import assert from 'node:assert/strict';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {grid} from '../E336-direction-risk/model.mjs';

export const bands=['below','lower','midLow','midHigh','upper','high','under2000','general'];
export const levels=['rawB','bothB','bothBShipped'];
export const group=y=>[800,1000,1400,1800,2000].filter(c=>y>=c).length;
export const slot=(b,p)=>Number(p<b)*4+Number(p>=1100)+Number(p>=1400)+Number(p>=1700);
export const change=(b,p,a)=>a===0?b:a===1?p:b+a*(p-b);
const slots=Array.from({length:8},(_,i)=>i);
const each=(list,fn)=>Object.fromEntries(list.map((k,i)=>[k,fn(k,i)]));
const view=new DataView(new ArrayBuffer(8));
function bits(x){view.setFloat64(0,x);return view.getBigUint64(0);}
function number(b){view.setBigUint64(0,b);return view.getFloat64(0);}
export const next=x=>number(bits(x)+1n);
const last=number(bits(1)-1n);
const abs=n=>n<0n?-n:n;
const max=(a,b)=>a>b?a:b;

// Every finite binary64 value is an exact integer multiple of 2^-1074.
// Multiplying two such integers puts every weighted error on a common scale.
export const unit=1n<<1074n;
export function atoms(x){
  assert(Number.isFinite(x));
  const b=bits(Math.abs(x)),e=b>>52n,f=b&((1n<<52n)-1n);
  const a=e===0n?f:((1n<<52n)+f)<<(e-1n);
  return x<0?-a:a;
}
function ratio(n,d){
  assert(d>0n);
  if(!n)return 0;
  const shift=v=>Math.max(0,v.toString(2).length-53);
  const x=abs(n),a=shift(x),b=shift(d);
  return (n<0?-1:1)*Number(x>>BigInt(a))/Number(d>>BigInt(b))*2**(a-b);
}
function range(x,y){return [Math.min(x,y),Math.max(x,y)];}
function safe(rows,a){
  return rows.every(({b,p,y})=>!unsafe(b,change(b,p,a),y));
}

export function cap(rows){
  for(const {b,p,y} of rows){
    assert([b,p,y,p-b].every(Number.isFinite));
    const near=change(b,p,last);
    assert(near>=Math.min(b,p)&&near<=Math.max(b,p),'Non-monotone endpoint');
  }
  if(safe(rows,1))return 1;
  let lo=0n,hi=bits(1);
  while(hi-lo>1n){
    const mid=(lo+hi)>>1n;
    if(safe(rows,number(mid)))lo=mid;
    else hi=mid;
  }
  assert(safe(rows,number(lo))&&!safe(rows,number(hi)));
  return number(lo);
}

export function cells(rows,source){
  assert(['R','P'].includes(source));
  const groups=slots.map(()=>[]);
  for(const {B:b,[source]:p,y,role,weight} of rows){
    assert(role==='cal'&&Number.isInteger(y)&&y>=1&&y<2500);
    assert([b,p,weight].every(Number.isFinite)&&weight>=1);
    groups[slot(b,p)].push({b,p,y,weight});
  }
  return groups;
}
export function limits(rows,source){return cells(rows,source).map(cap);}
export function predict(row,source,alpha){
  const b=row.B,p=row[source],a=alpha[slot(b,p)];
  assert(Number.isFinite(a)&&a>=0&&a<=1);
  return change(b,p,a);
}

// Two exact sums per band (raw, shown). Compute overlapping groups only
// after adding all contributions in a given cell interval.
const empty=()=>Array(16).fill(0n);
function expand(v){
  for(const k of [0,1]){
    for(let i=0;i<6;i++)v[14+k]+=v[2*i+k];
    v[12+k]=v[14+k]-v[10+k];
  }
  return v;
}
const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const maximum=(a,b)=>a.map((v,i)=>max(v,b[i]));
function prepare({b,p,y,weight}){
  const t=atoms(y);
  return {b,p,y,t,w:atoms(weight),i:2*group(y),
    raw:abs(atoms(b)-t),shown:abs(atoms(grid(b))-t)};
}
function add(sum,r,x,z=x){
  const [lo,hi]=range(x,z);
  const raw=Math.min(hi,Math.max(lo,r.y));
  // D(y) is a nearest grid point for the integer target. Restrict its
  // location to the displayed endpoints. Ignoring unattained interior
  // points can only relax the error minimization.
  const shown=Math.min(grid(hi),Math.max(grid(lo),grid(r.y)));
  sum[r.i]+=r.w*(r.raw-abs(atoms(raw)-r.t));
  sum[r.i+1]+=r.w*(r.shown-abs(atoms(shown)-r.t));
}
function relax(rows,lo,hi){
  const v=empty();
  for(const r of rows)add(v,r,change(r.b,r.p,lo),change(r.b,r.p,hi));
  return expand(v);
}
function envelope(rows,limit){
  const prepared=rows.map(prepare);
  const coarse=relax(prepared,0,limit),intervals=[];
  let fine=empty(),lo=0,best=0n,witness=0;
  for(let j=1;j<=128;j++){
    const hi=j===128?limit:limit*(j/128);
    assert(hi>=lo&&hi<=limit);
    const v=relax(prepared,lo,hi);
    intervals.push(v);
    fine=maximum(fine,v);
    const total=v[0]+v[1]+v[2]+v[3];
    if(total>best){best=total;witness=(lo+hi)/2;}
    lo=hi;
  }
  assert(fine.every((v,i)=>v<=coarse[i]));
  return {coarse,fine,witness,intervals};
}
const constraints=[0,1,2,3,4,6,7];
function check(g,h,shipped,level){
  const failed=[];
  for(const i of constraints)for(const mode of level==='rawB'?[0]:[0,1]){
    const j=i*2+mode,k=bands[i]+(mode?'.shown':'.raw');
    if(i<2){
      if(g[j]<=0n || 2n*g[j]<h[j])failed.push(k+'.retention');
    }else if(g[j]<0n)failed.push(k+'.protected');
    if(level==='bothBShipped'&&g[j]<shipped[j])failed.push(k+'.shipped');
  }
  return failed;
}
// Remove a coefficient interval only if, even with every other cell
// contributing its independent remaining maximum to each objective, one
// necessary inequality fails. A truly feasible combination survives each
// round by induction. A nonempty fixed point is not a feasible witness.
function eliminate(bounds,h,shipped,level){
  let live=bounds.map(v=>v.intervals);
  const rounds=[],reasons={};
  for(;;){
    const best=live.map(list=>list.reduce(maximum));
    const total=best.reduce(plus,empty());
    const obstructed=check(total,h,shipped,level);
    if(obstructed.length)return {blocked:true,rounds,reasons,obstructed};
    const remaining=live.map((list,i)=>{
      const other=total.map((v,k)=>v-best[i][k]);
      return list.filter(v=>{
        const [reason]=check(plus(v,other),h,shipped,level);
        if(!reason)return true;
        reasons[reason]=(reasons[reason]??0)+1;
        return false;
      });
    });
    if(remaining.every((a,i)=>a.length===live[i].length))return {blocked:false,rounds,reasons};
    const counts=remaining.map(a=>a.length);
    rounds.push(counts);
    if(counts.includes(0))return {blocked:true,rounds,reasons,emptyCell:counts.indexOf(0)};
    live=remaining;
  }
}
export function certificate(rows,source,rules){
  const parts=cells(rows,source),caps=parts.map(cap),bounds=parts.map((p,i)=>envelope(p,caps[i]));
  const upper=bounds.reduce((s,v)=>plus(s,v.fine),empty());
  const coarse=bounds.reduce((s,v)=>plus(s,v.coarse),empty());
  const meta=rows.map(r=>prepare({...r,b:r.B,p:r[source]}));
  const counts=Array(6).fill(0),mass=empty();
  for(const r of meta){counts[r.i/2]++;mass[r.i]+=r.w;mass[r.i+1]+=r.w;}
  expand(mass);
  assert(counts.slice(0,5).every(n=>n>=25),'Insufficient calibration band');
  const gain=fn=>{
    const v=empty();
    for(const [i,r] of rows.entries())add(v,meta[i],fn(r));
    return expand(v);
  };
  const brief=v=>each(bands,(_,i)=>mass[2*i]?{
    raw:ratio(v[2*i],mass[2*i]*unit),shown:ratio(v[2*i+1],mass[2*i+1]*unit)
  }:null);
  const h=gain(r=>r.H),shipped=gain(r=>r.shipped);
  const candidates={B:slots.map(()=>0),caps,down:caps.map((a,i)=>i>=4?a:0),
    up:caps.map((a,i)=>i<4?a:0),midpoint:bounds.map(b=>b.witness)};
  for(const i of slots)candidates['only'+i]=caps.map((a,j)=>i===j?a:0);
  for(const [name,rule] of Object.entries(rules)){
    if(rule.source!==source)continue;
    const value=caps.map((a,i)=>Math.min(a,rule.alpha[i]));
    candidates[name]=value;
    candidates[name+'_down']=value.map((a,i)=>i>=4?a:0);
  }
  const scores=Object.entries(candidates).map(([name,alpha])=>{
    const value=gain(r=>predict(r,source,alpha));
    assert(value.every((v,i)=>v<=upper[i]),'Witness exceeded upper bound');
    assert(parts.every((p,i)=>safe(p,alpha[i])));
    return {name,alpha,value};
  });
  const gates=each(levels,level=>{
    const obstructions=check(upper,h,shipped,level);
    const joint=eliminate(bounds,h,shipped,level);
    assert(!obstructions.length||joint.blocked);
    const lower=scores.filter(row=>!check(row.value,h,shipped,level).some(k=>!k.endsWith('.retention')));
    const witness=lower.find(row=>!check(row.value,h,shipped,level).length);
    assert(!witness||!joint.blocked);
    const index=level==='rawB'?[0,2]:[0,1,2,3];
    const worst=v=>index.reduce((a,i)=>v[i]*mass[a]<v[a]*mass[i]?i:a,index[0]);
    const better=(a,b)=>{
      const i=worst(a.value),j=worst(b.value);
      return a.value[i]*mass[j]>b.value[j]*mass[i]?a:b;
    };
    const compact=r=>r?{name:r.name,alpha:r.alpha,gain:brief(r.value)}:null;
    const best=lower.length?lower.reduce(better):null,j=worst(upper);
    return {status:witness?'feasible':joint.blocked?'infeasible':'unresolved',
      obstructions,joint,witness:compact(witness),best:compact(best),
      minGainLower:best?ratio(best.value[worst(best.value)],mass[worst(best.value)]*unit):null,
      minGainUpper:ratio(upper[j],mass[j]*unit)};
  });
  return {source,counts,considered:scores.length,H:brief(h),shipped:brief(shipped),
    coarse:brief(coarse),upper:brief(upper),gates,
    cells:parts.map((part,i)=>({n:part.length,cap:caps[i],
      low:part.filter(r=>r.p<r.b&&r.b<=r.y).length,
      displayTieOnly:part.filter(r=>r.p<r.b&&r.b>r.y&&grid(r.b)===grid(r.y)).length,
      changes:part.filter(r=>change(r.b,r.p,caps[i])!==r.b).length,
      visible:part.filter(r=>grid(change(r.b,r.p,caps[i]))!==grid(r.b)).length,
      upper:brief(bounds[i].fine)}))};
}
