import assert from 'node:assert/strict';
import {contextualRating,ratingGameQuality,MIN_RATING_DECISIONS} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {weight,soften} from '../E313-narrow-peers/model.mjs';
import {score,qualities} from '../E330-peer-quality/quality.mjs';

export const methods=['shipped','fiveSoft','fresh','rms','tail'];
const controls=methods.slice(0,-1);
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
function smooth(x) {
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}

// No display grid, labels, result or flag thresholds enter the transform.
export function bonus(percentile,mass,effective) {
  assert(percentile>0&&percentile<1&&Number.isFinite(mass)&&mass>=0);
  assert(Number.isFinite(effective)&&effective>=20);
  return 50*smooth((percentile-.8)/.2)*smooth((mass-20)/20)*smooth((effective-20)/80);
}

export function build({models,reference,calibration}) {
  const pools={shipped:calibration.context.sf19.model,fiveSoft:models.five,
    ...each(['fresh','rms'],key=>({bandwidth:200,peers:reference.map(row=>({
      rating:row.rating,weight:1,quality:row[key]
    }))}))};
  for(const k of controls) assert(pools[k].peers.length);
  return function forecast(moves,rating,parity=false) {
    assert(Number.isInteger(rating)&&rating>0&&rating<=5000);
    const expected=score(moves,rating,models,calibration,reference,parity);
    const q=qualities(moves);
    if(!q||moves.length<MIN_RATING_DECISIONS) {
      assert.equal(expected,null);
      return null;
    }
    const quality={shipped:ratingGameQuality(moves),fiveSoft:q.fresh,fresh:q.fresh,rms:q.rms};
    const values=each(controls,k=>contextualRating(rating,quality[k],moves.length,pools[k]));
    if(controls.some(k=>!values[k]?.adjusted)) {
      assert.equal(expected,null);
      return null;
    }
    const minimum=Math.min(...controls.map(k=>values[k].effectiveSides));
    assert(expected&&minimum>=20);
    assert.equal(minimum,expected.minimum);
    assert.equal(display(rating),expected.account);
    const raw=each(controls,k=>k==='shipped'?values[k].rating:soften(rating,values[k].rating));
    const mass=moves.reduce((sum,m)=>sum+weight(m.bestExpected,.05),0);
    raw.tail=raw.rms+bonus(values.rms.percentile,mass,values.rms.effectiveSides);
    const shown=each(methods,k=>display(raw[k]));
    for(const k of controls) assert.equal(shown[k],expected[k],k);
    assert(raw.tail>=raw.rms&&raw.tail-raw.rms<=50+1e-10);
    if(raw.rms<=rating||mass<=20) assert.equal(raw.tail,raw.rms);
    return {account:expected.account,rating,minimum,raw,shown};
  };
}
