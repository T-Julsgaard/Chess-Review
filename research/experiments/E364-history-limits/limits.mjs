import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-8);
const average=a=>a.reduce((s,v)=>s+v,0)/a.length;
const error=(v,y)=>Math.abs(v-y);
const project=(y,x,z)=>Math.max(Math.min(x,z),Math.min(y,Math.max(x,z)));
const low=(a,v,y)=>a<=y&&v<a;
const high=(a,v,y)=>a>=y&&v>a;

export function oracle(a,l,y){
  assert([a,l,y].every(Number.isFinite));
  const p=project(y,a,l),g=display(a),h=display(l),t=display(y);
  near(error(p,y),Math.max(0,Math.min(a,l)-y,y-Math.max(a,l)));
  assert.equal(display(p),project(t,g,h));
  assert(!low(a,p,y)&&!high(a,p,y));
  assert(!low(g,display(p),t)&&!high(g,display(p),t));
  const veto=(p<a&&g<=t)||(p>a&&g>=t);
  const guarded=veto?a:p;
  assert.equal(guarded,g===t?a:p);
  const visible=display(guarded)===g?a:guarded;
  assert.equal(display(visible),display(p));
  return {p,guarded,visible};
}

// Binary64 values put in common units of 2^-1074. Only use these for
// comparing ratios. No decimal truncation when identifying a tied bound.
const bytes=new DataView(new ArrayBuffer(8));
function units(x){
  assert(Number.isFinite(x));
  bytes.setFloat64(0,Math.abs(x));
  const bits=bytes.getBigUint64(0),exp=bits>>52n;
  const mantissa=bits&((1n<<52n)-1n);
  const n=exp?((1n<<52n)+mantissa)<<(exp-1n):mantissa;
  return x<0?-n:n;
}
const unit=()=>({n:1n,d:1n,inclusive:true});
function limit(a,l,boundary,inclusive){
  const n=units(boundary)-units(a),d=units(l)-units(a);
  assert(d!==0n);
  const bound=d<0n?{n:-n,d:-d,inclusive}:{n,d,inclusive};
  assert(bound.n>=0n&&bound.n<=bound.d);
  return bound;
}
const min=(a,b)=>{
  const d=a.n*b.d-b.n*a.d;
  return d<0n?a:d>0n?b:{...a,inclusive:a.inclusive&&b.inclusive};
};
function result(x){
  // The number is for reading only. All intersections use the exact ratio.
  const bits=60n,approx=Number(((x.n<<bits)+(x.d/2n))/x.d)/2**60;
  return {upper:approx,inclusive:x.inclusive,positive:x.n>0n,
    halfAllowed:2n*x.n>x.d||2n*x.n===x.d&&x.inclusive,
    fullAllowed:x.n===x.d&&x.inclusive};
}
export function shared(rows){
  if(!rows.length)return null;
  let down=unit(),up=unit();
  let rawDown=0,rawUp=0,gridDown=0,gridUp=0;
  for(const {a,l,y} of rows){
    assert([a,l,y].every(Number.isFinite));
    rawDown+=Number(low(a,l,y));rawUp+=Number(high(a,l,y));
    const g=display(a),h=display(l),target=display(y);
    if(low(g,h,target)){
      assert(g>0&&l<a);
      down=min(down,limit(a,l,g-25,true));gridDown++;
    }
    if(high(g,h,target)){
      assert(g<5000&&l>a);
      up=min(up,limit(a,l,g+25,false));gridUp++;
    }
  }
  return {rawDown,rawUp,gridDown,gridUp,rawPositive:!rawDown&&!rawUp,
    displayed:{down:result(down),up:result(up),both:result(min(down,up))}};
}

export function effect(a,l,s,y,shown){
  assert([a,l,s,y].every(Number.isFinite));
  const f=shown?display:v=>v,first=f(a),last=f(l),actual=f(s);
  const target=f(y),mid=f((a+l)/2);
  const {p,guarded,visible}=oracle(a,l,y);
  const da=error(first,y),dl=error(last,y),dm=error(mid,y),ds=error(actual,y),dp=error(f(p),y);
  const opposed=(first<y&&last>y)||(first>y&&last<y);
  const firstTerm=(da-dl)/2,cancellation=opposed?Math.min(da,dl):0;
  const rounding=error((first+last)/2,y)-dm,residual=dm-ds;
  near(da-ds,firstTerm+cancellation+rounding+residual);
  assert(dp<=da+1e-8&&dp<=dl+1e-8&&dp<=dm+1e-8);
  const escaped=actual<Math.min(first,last)||actual>Math.max(first,last);
  assert(escaped||dp<=ds+1e-8);
  const guardGain=da-error(f(guarded),y),visibleGain=da-error(f(visible),y);
  assert(guardGain>=-1e-8&&visibleGain>=-1e-8&&guardGain<=da-dp+1e-8&&visibleGain<=guardGain+1e-8);
  return {first:da,late:dl,actual:ds,minimum:dp,quantization:error(target,y),
    excess:dp-error(target,y),gain:da-ds,ceiling:da-dp,guardGain,visibleGain,
    remaining:ds-dp,firstTerm,cancellation,rounding,residual,
    highBoth:first>y&&last>y,lowBoth:first<y&&last<y,opposed,touch:first===y||last===y,
    cut:actual<first,raise:actual>first,tie:actual===first,
    further:low(first,actual,target),wrongRaise:high(first,actual,target),
    hurt:ds>da,hurt100:ds-da>=100,escaped,boundary:shown&&mid!==actual};
}

export function blocks(values,y,fourth){
  assert(values.length===6&&values.every(Number.isFinite));
  const a=average(values.slice(0,3)),l=average(values.slice(3)),s=average(values);
  near(s,(a+l)/2);
  const evaluate=shown=>{
    const original=effect(a,l,s,y,shown),later=effect(a,l,s,fourth,shown);
    return {original,later,deltaGain:later.gain-original.gain,deltaCeiling:later.ceiling-original.ceiling};
  };
  return {a,l,s,y,fourth,drift:fourth-y,raw:evaluate(false),shown:evaluate(true)};
}
