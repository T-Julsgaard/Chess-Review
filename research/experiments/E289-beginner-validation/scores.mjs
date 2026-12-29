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
import {risk,adjust,localRank} from './candidate.mjs';
import {lookup} from '../E288-performance-tails/measure.mjs';
import {study as priorStudy} from '../E288-performance-tails/panel.mjs';

export const builds={sf19:'nodes19',sf18:'nodes18'};
const e3='research/experiments/E283-performance-review';
export const dependencies=[study+'/scores.mjs',study+'/panel.mjs',study+'/plan.md',
  priorStudy+'/train.json',priorStudy+'/measure.mjs',study+'/supplement.md',
  study+'/candidate.mjs',study+'/train.json',study+'/augmented.json',prior+'/train.json',e3+'/train.json','data/calibration.json','lib/public-scoring.js',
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
  async function beginner(label){
    const t=await read(study+'/'+label+'.json');
    await locked(t.code,t.revision);assert.equal(hash(json({...data.receipt,purpose:'train'})),t.receipt);
    return artifact(study+'/'+(label==='train'?'model':'augmented')+'.json.gz',t.model);
  }
  const firstModel=await beginner('train'),extraModel=await beginner('augmented');
  const train=await read(priorStudy+'/train.json');
  await locked(train.code,train.revision);
  assert.equal(hash(json({...data.receipt,purpose:'train'})),train.receipt);
  const reference=await artifact(priorStudy+'/reference.json.gz',train.reference);
  const ranks=lookup(reference),qualityRef={};
  for(const e of Object.keys(builds))qualityRef[e]=reference.map(r=>({rating:r.rating,quality:r[e].quality}));
  function score(g,entries,focal){
    const styles=position(Chess,g.moves,g.timeControl,g.clock);
    const players=g.players.filter(p=>focal?p.id===focal:p.rating<2500);
    const rows=players.map(p=>({rating:p.rating,risk:risk(firstModel,styles[p.color]),
      extraRisk:risk(extraModel,styles[p.color])}));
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
        const plain=apply(fit,{...styles[color],complete:false,clock:null},
          predict(old[engine],{...x,complete:false,clock:null})).candidate;
        const first=adjust(plain,strength,rows[i].risk),extra=adjust(plain,strength,rows[i].extraRisk);
        const local=localRank(qualityRef[engine],rating,quality);
        Object.assign(out,{plain,firstPlain:first.plain,extraPlain:extra.plain,first:first.timed,extra:extra.timed,
          local:local.rank,radius:local.radius,peers:local.n});
        if(engine==='sf19'){
          const c=contextualRating(rating,ratingGameQuality(moves),x.n,calibration.context.sf19.model);
          out.baseline=c.adjusted?c.percentile:null;
          out.contextRating=c.adjusted?c.rating:shipped;
        }
      }
    }
    return rows.map(ranks);
  }
  return {score,artifact,artifacts};
}
