import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {json,hash,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {study as prior} from '../E284-high-ratings/source.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {position} from '../E284-high-ratings/style.mjs';
import {choice} from '../E285-engine-performance/performance.mjs';
import {movesOnlyRating,contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {study} from './panel.mjs';

export const builds={sf19:'nodes19',sf18:'nodes18'};
const e3='research/experiments/E283-performance-review';
export const dependencies=[study+'/scores.mjs',study+'/panel.mjs',study+'/plan.md',
  prior+'/train.json',e3+'/train.json','data/calibration.json','lib/public-scoring.js',
  'research/experiments/E285-engine-performance/performance.mjs',
  ...['metrics','features','compact','evidence'].map(f=>'research/experiments/E282-rating-models/'+f+'.mjs')];

export async function locked(meta,ref){
  committed(meta,ref);
  assert.deepEqual(meta,await fingerprints(Object.keys(meta)));
}

export async function reviewer({data,verifyArtifact,Chess}){
  const artifacts={};
  async function artifact(file,entry){
    artifacts[file]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
  async function model(dir){
    const fit=await read(dir+'/train.json');
    await locked(fit.code,fit.revision);
    assert.equal(hash(json({...data.receipt,purpose:'train'})),fit.receipt);
    return artifact(dir+'/models.json.gz',fit.model);
  }
  const old=await model(e3),fit=await model(prior),calibration=await read('data/calibration.json');
  function score(g,entries,focal){
    const styles=position(Chess,g.moves,g.timeControl,g.clock);
    const players=g.players.filter(p=>focal?p.id===focal:p.rating<2500);
    const rows=players.map(p=>({rating:p.rating}));
    for(const [engine,n] of Object.entries(builds)){
      const [id,packed]=entries[n];
      assert.equal(id,digest(g));assert.equal(packed.length,g.moves.length);
      const pairs=packed.map(pair=>pair.map(decode)),board=new Chess();
      for(const [j,pair] of pairs.entries())verifyLegal(board,pair,g.moves[j]);
      const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
      for(const [i,{color,rating}] of players.entries()){
        const moves=sides[color],x=inputs(moves,pairs,g.timeControl,g.clock);
        assert.equal(x.n,g.decisionCounts[color]);
        const losses=moves.map(r=>{
          const {wdl,cp}=choice(pairs[r.ply-1],calibration.quality.outcome);
          assert.equal(wdl,r.loss);
          return (wdl+cp)/2;
        });
        const quality=-mean(losses),wdl=mean(moves.map(r=>r.loss));
        const shipped=movesOnlyRating(moves,calibration.movesOnly[engine].model);
        const strength=apply(fit,styles[color],predict(old[engine],x)).candidate;
        assert([shipped,strength,quality,wdl].every(Number.isFinite));
        const out=rows[i][engine]={shipped,strength,quality,wdl};
        if(focal&&engine==='sf19'){
          const c=contextualRating(rating,ratingGameQuality(moves),x.n,calibration.context.sf19.model);
          out.baseline=c.adjusted?c.percentile:null;
          out.contextRating=c.adjusted?c.rating:shipped;
        }
      }
    }
    return rows;
  }
  return {score,artifact,artifacts};
}
