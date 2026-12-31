// Research-only E330. Inputs are the frozen, nonforced E311 decisions and
// immutable reference pools. Never substitute account rating for missing support.
import assert from 'node:assert/strict';
import {contextPeers,contextualRating,ratingGameQuality,MIN_RATING_DECISIONS} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {weight,series,soften} from '../E313-narrow-peers/model.mjs';

const fields=['fresh','rms','worst','blend'];
const validQuality=x=>Number.isFinite(x)&&x>=0&&x<=100;
const validRating=x=>Number.isFinite(x)&&x>0&&x<=5000;

// Keep E313's arithmetic order exactly. RMS weights the squared deficit once.
// The three largest individual weighted deficits have a fixed divisor, even
// when fewer than three moves contribute. Perfect moves cannot displace them.
export function qualities(moves) {
  let total=0,sum=0,squares=0,first=0,second=0,third=0;
  for(const m of moves) {
    assert(m.eligible&&validQuality(m.quality)&&Number.isFinite(m.bestExpected));
    const w=weight(m.bestExpected,.05),d=100-m.quality,loss=w*d;
    total+=w;
    sum+=loss;
    squares+=w*(d*d);
    if(loss>first) {third=second;second=first;first=loss;}
    else if(loss>second) {third=second;second=loss;}
    else if(loss>third) third=loss;
  }
  if(!total) return null;
  const fresh=Math.max(0,100-sum/total);
  const rms=Math.max(0,100-Math.sqrt(squares/total));
  const worst=100-(first+second+third)/3;
  return {fresh,rms,worst,blend:(fresh+worst)/2};
}

// Reuse the public Gaussian weights per input pool and query rating. Repeated
// (rating, weight) peers share one stored normalizer, but every individual side
// still contributes in source order. The four June metrics share the same pool.
// The weak keys are model or reference identities, not rating alone.
const pools=new WeakMap();
function pool(input,fresh=false) {
  const rows=fresh?input:input.peers,bandwidth=fresh?200:input.bandwidth;
  const old=pools.get(input);
  if(old&&old.rows===rows&&old.bandwidth===bandwidth&&old.slot.length===rows.length) return old;
  const keys=fresh?fields:['quality'];
  const values=Object.fromEntries(keys.map(k=>[k,new Float64Array(rows.length)]));
  const first=[],slots=new Map(),slot=new Uint32Array(rows.length);
  for(let i=0;i<rows.length;i++) {
    const row=rows[i],mass=fresh?1:row.weight;
    assert(validRating(row.rating)&&Number.isFinite(mass)&&mass>=0,'Invalid peer');
    const id=row.rating+'/'+mass;
    if(!slots.has(id)) {slots.set(id,first.length);first.push(i);}
    slot[i]=slots.get(id);
    for(const k of keys) {
      assert(validQuality(row[k]),'Invalid peer quality');
      values[k][i]=row[k];
    }
  }
  const model=fresh?{bandwidth,peers:rows.map(r=>({rating:r.rating,weight:1}))}:input;
  // Bound cached Float64 payloads to 40 MiB per live pool.
  const limit=Math.max(1,Math.min(3000,Math.floor(40*1024*1024/(8*first.length))));
  const cache=new Map();
  function lookup(rating) {
    if(cache.has(rating)) return cache.get(rating);
    const {normalized,effectiveSides,supported}=contextPeers(rating,model);
    const result=supported?{effectiveSides,w:Float64Array.from(first,i=>normalized[i])}:null;
    if(cache.size>=limit) cache.delete(cache.keys().next().value);
    cache.set(rating,result);
    return result;
  }
  const out={rows,bandwidth,slot,values,lookup};
  pools.set(input,out);
  return out;
}

// Same exact midpoint ties, regularization and rating transform as
// contextualRating. Sorting or regrouping peers could change a rounded tie.
function rank(p,weights,key,rating,quality) {
  const {w,effectiveSides:n}=weights,values=p.values[key];
  let percentile=0;
  for(let i=0;i<values.length;i++) {
    const value=values[i];
    if(value<=quality) percentile+=w[p.slot[i]]*(value===quality?.5:1);
  }
  percentile=(percentile*n+.5)/(n+1);
  const deviation=400/Math.log(10)*(Math.log(percentile)-Math.log1p(-percentile));
  return {rating:rating+deviation,percentile,effectiveSides:n};
}

export function score(moves,rating,models,calibration,reference,parity=false) {
  const shipped=calibration?.context?.sf19?.model,five=models?.five;
  if(!validRating(rating)||moves.length<MIN_RATING_DECISIONS
    ||!shipped?.peers?.length||!five?.peers?.length||!reference?.length) return null;
  const q=qualities(moves);
  if(!q) return null;
  if(parity) assert.equal(q.fresh,series(moves).at(-1).five);
  const current=pool(shipped),prior=pool(five),june=pool(reference,true);
  const out={account:display(rating)};
  let minimum=Infinity,missing=false;
  function estimate(name,p,key,value,model) {
    const weights=p.lookup(rating);
    const result=weights?rank(p,weights,key,rating,value):null;
    if(parity) {
      const expected=contextualRating(rating,value,moves.length,model??{
        bandwidth:200,peers:reference.map(r=>({rating:r.rating,quality:r[key],weight:1}))
      });
      assert.equal(!!result,!!expected?.adjusted,name+' support');
      if(result) for(const field of ['effectiveSides','percentile','rating']) {
        assert.equal(result[field],expected[field],name+' '+field);
      }
    }
    if(!result) {missing=true;return;}
    assert(result.effectiveSides>=20&&result.percentile>0&&result.percentile<1);
    minimum=Math.min(minimum,result.effectiveSides);
    out[name]=display(name==='shipped'?result.rating:soften(rating,result.rating));
  }
  estimate('shipped',current,'quality',ratingGameQuality(moves),shipped);
  estimate('fiveSoft',prior,'quality',q.fresh,five);
  for(const k of fields) estimate(k,june,k,q[k]);
  return missing?null:{...out,minimum};
}
