import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {contextualRating,ratingGameQuality,movesOnlyRating,MIN_RATING_DECISIONS} from '../../../lib/public-scoring.js';
const calibration=JSON.parse(readFileSync('data/calibration.json','utf8'));
const label=v=>v==null?'—':'≈ '+50*Math.round(Math.max(0,Math.min(5000,v))/50);
export function episode(rows){
  if(!rows.length)return null;
  const at=rows.findIndex(x=>x.bestExpected>=.35&&x.bestExpected-x.loss<=.10+1e-10);
  if(at<0)return null;
  const later=rows.slice(at+1);
  return {at:at+1,ply:rows[at].ply,later:later.length,
    low:later.filter(x=>x.bestExpected<=.10).length,
    highest:later.length?Math.max(...later.map(x=>x.bestExpected)):null};
}
export function analyze(t){
  const sf19=t.engine==='sf19lite';
  assert(sf19||t.engine==='nnue');
  const model=sf19?calibration.context.sf19.model:calibration.context.model;
  const movesModel=calibration.movesOnly[sf19?'sf19':'sf18'].model;
  const fixed=t.moves.map(x=>x.fixed).filter(Boolean);
  assert(fixed.length===t.count||(!sf19&&fixed.length===0));
  const prefix=[];
  for(let n=1;n<=t.count;n++){
    const a=t.moves.slice(0,n),b=fixed.slice(0,n);
    if(b.length){
      assert.equal(a[n-1].ply,b[n-1].ply);
      assert(b[n-1].eligible);
    }
    const accuracy=a.reduce((s,r)=>s+r.quality,0)/n;
    const quality=sf19?ratingGameQuality(b):accuracy;
    const c=contextualRating(t.rated,quality,n,model);
    assert(c?.adjusted);
    const moves=b.length?movesOnlyRating(b,movesModel):null;
    const display={context:label(c.rating),moves:label(moves)};
    if(n<MIN_RATING_DECISIONS)assert.equal(moves,null);
    prefix.push({n,accuracy,quality,percentile:c.percentile,support:c.effectiveSides,
      short:c.shortExcerpt,context:c.rating,moves,display});
  }
  const last=prefix.at(-1);
  assert(Math.abs(t.accuracy-last.accuracy)<1e-7);
  assert(Number.isFinite(t.raw)&&Math.abs(t.raw-last[t.method])<1e-7);
  assert.equal(t.text,last.display[t.method]);
  return {...last,prefix,episode:episode(fixed),primaryMatches:t.moves.filter(m=>m.top).length,
    fixedMatches:fixed.length?fixed.filter(r=>r.top).length:null};
}
