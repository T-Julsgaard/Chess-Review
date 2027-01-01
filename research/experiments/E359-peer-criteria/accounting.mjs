import assert from 'node:assert/strict';
import {each,methods} from './pairs.mjs';

// Each unit contributes the average of its own eligible pair observations.
// Preserve the id for all paired covariance terms, including different panels.
export function cell(rows,f){
  const values=new Map(),counts=new Map();
  for(const r of rows){
    const value=f(r);
    assert(Number.isFinite(value)&&Number.isSafeInteger(r.id));
    values.set(r.id,(values.get(r.id)??0)+value);
    counts.set(r.id,(counts.get(r.id)??0)+1);
  }
  let sum=0;
  for(const [id,s] of values){
    const value=s/counts.get(id);
    values.set(id,value);sum+=value;
  }
  return {values,n:values.size,point:values.size?sum/values.size:null};
}

export function contrast(...terms){
  const influence=new Map();
  const minimum=Math.min(...terms.map(([,x])=>x.n));
  if(!minimum)return {point:null,lower:null,upper:null};
  let point=0;
  for(const [sign,{values,n,point:mean}] of terms){
    point+=sign*mean;
    for(const [id,v] of values){
      const amount=sign*(v-mean)/n;
      influence.set(id,(influence.get(id)??0)+amount);
    }
  }
  const n=influence.size;
  if(minimum<40)return {point,lower:null,upper:null};
  let variance=0;
  for(const v of influence.values())variance+=v*v;
  if(variance<1e-26)return {point,lower:null,upper:null};
  const d=1.96*Math.sqrt(variance*n/(n-1));
  return {point,lower:point-d,upper:point+d};
}
export const estimate=(rows,f)=>contrast([1,cell(rows,f)]);
export const size=rows=>({pairs:rows.length,players:new Set(rows.map(r=>r.id)).size});
export function credit(r,dir,key){
  const d=r.pred[key];
  assert((dir===1||dir===-1)&&(d===0||Math.abs(d)===1));
  return .5+.5*dir*d;
}
export function measures(modes){
  const out={};
  for(const mode of modes){
    const name=k=>mode+'_'+k;
    for(const k of methods)out[name(k)]=(r,d)=>credit(r,d,name(k));
    for(const k of ['shipped','fiveSoft','fresh']){
      out[name('rmsMinus_'+k)]=(r,d)=>credit(r,d,name('rms'))-credit(r,d,name(k));
    }
  }
  return out;
}

// Difference in ordering credit, never a difference in raw rating units.
// Both endpoints of every margin refer to exactly the same two games.
export function bridge(r,dir){
  const c=k=>credit(r,dir,k);
  const margin=(mode,k)=>c(mode+'_rms')-c(mode+'_'+k);
  const actual=k=>margin('actual',k),raw=k=>margin('raw',k),fixed=k=>margin('fixedRaw',k);
  const tail=k=>({account:raw(k)-fixed(k),rounding:actual(k)-raw(k)});
  const parts={
    shipped:{
      scale:.5*(c('curveMean')-c('wdlMean')+c('curveRms')-c('wdlRms')),
      aggregation:.5*(c('curveRms')-c('curveMean')+c('wdlRms')-c('wdlMean')),
      quality:c('qualityRms')-c('curveRms'),
      mapping:fixed('shipped')-(c('qualityRms')-c('wdlMean')),
      ...tail('shipped')
    },
    fiveSoft:{
      aggregation:c('qualityRms')-c('qualityMean'),
      mapping:fixed('fresh')-(c('qualityRms')-c('qualityMean')),
      reference:fixed('fiveSoft')-fixed('fresh'),
      ...tail('fiveSoft')
    }
  };
  for(const [k,v] of Object.entries(parts)){
    assert.equal(Object.values(v).reduce((s,x)=>s+x,0),actual(k));
    v.total=actual(k);
  }
  return parts;
}

export function components(rows,dir){
  const a=rows.filter(r=>r.supported&&dir(r)).map(r=>({id:r.id,...bridge(r,dir(r))}));
  const out={used:size(a)};
  for(const k of ['shipped','fiveSoft']){
    out[k]=a.length?each(Object.keys(a[0][k]),part=>estimate(a,r=>r[k][part])):null;
  }
  return out;
}

const near=(x,y)=>assert(Math.abs(x-y)<1e-9);
export function decompose(players,a,b,functions){
  const has=(p,k)=>p.native[k]?.supported;
  const left=players.filter(p=>has(p,a)),right=players.filter(p=>has(p,b));
  const common=left.filter(p=>has(p,b));
  const matched=common.filter(p=>p.native[a].label[b].dir&&p.native[b].label[a].dir);
  const same=p=>p.native[a]===p.native[b];
  const opposite=p=>same(p)&&p.native[a].label[a].dir!==p.native[b].label[b].dir;
  const count=(arr,f)=>arr.filter(f).length;
  function breakdown(arr){
    const identical=count(arr,same),reverse=count(arr,opposite);
    return {players:arr.length,sameDirection:identical-reverse,opposite:reverse,
      differentGames:arr.length-identical};
  }
  const bothChosen=players.filter(p=>p.native[a]&&p.native[b]);
  const overlap={left:left.length,right:right.length,bothChosen:breakdown(bothChosen),
    supported:breakdown(common),strict:breakdown(matched)};
  const values=each(Object.keys(functions),k=>{
    const f=functions[k];
    const value=(p,s,t)=>f(p.native[s],p.native[s].label[t].dir);
    const get=(arr,s,t)=>cell(arr,p=>value(p,s,t));
    const l=get(left,a,a),r=get(right,b,b),cl=get(common,a,a),cr=get(common,b,b);
    const aa=get(matched,a,a),ab=get(matched,a,b),ba=get(matched,b,a),bb=get(matched,b,b);
    const single=x=>contrast([1,x]),diff=(x,y)=>contrast([1,x],[-1,y]);
    const part=fn=>estimate(common,p=>fn(p)?value(p,b,b)-value(p,a,a):0);
    const out={
      left:single(l),right:single(r),native:diff(r,l),common:diff(cr,cl),
      opposite:part(opposite),differentGames:part(p=>!same(p)),
      playerMix:contrast([1,r],[-1,l],[-1,cr],[1,cl]),
      restriction:contrast([1,cr],[-1,cl],[-1,bb],[1,aa]),
      cells:{aa:single(aa),ab:single(ab),ba:single(ba),bb:single(bb)},
      selection:contrast([.5,ba],[-.5,aa],[.5,bb],[-.5,ab]),
      criterion:contrast([.5,ab],[-.5,aa],[.5,bb],[-.5,ba])
    };
    if(common.length)near(out.common.point,out.opposite.point+out.differentGames.point);
    if(matched.length)near(out.native.point,
      out.playerMix.point+out.restriction.point+out.selection.point+out.criterion.point);
    return out;
  });
  return {overlap,values};
}
