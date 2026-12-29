import {features,evidence} from './features.mjs';
import {estimate} from './moves.mjs';
import {contextualRating,movesOnlyRating} from '../../../lib/public-scoring.js';
import {shift} from './peers.mjs';
// Authored mechanics fixtures. The engine lines and scores below are
// synthetic, not evidence that any particular game deserves a rating.
export function stress(Chess,calibration,engine,models,peer,contextModel){
  const line='e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3 c6b8 d2d4 b8d7 b1d2 c8b7 f3h2'.split(' ');
  const raw=line.map(bestmove=>[{bestmove,score:{cp:20,wdl:[100,850,50]}}]);
  const side=evidence(Chess,line,null,'180+2',raw,calibration.quality).w;
  const scenarios={};
  for(const n of [10,11,13,30,50]){
    for(const mode of ['top','tied','near','saturated','mistakes']){
      const rows=Array.from({length:n},(_,i)=>{
        const r={...side[i%side.length],ply:i*2+1};
        if(mode==='top')return r;
        if(mode==='saturated')return {...r,top:false,cpLoss:100,bestExpected:1,balanced:0,draw:0};
        const loss=mode==='tied'?0:mode==='near'?.005:.2;
        return {...r,top:false,loss,cpLoss:loss*1000,quality:100*Math.exp(-loss*calibration.quality.choice.temperature)};
      });
      const f=features(rows,'180+2');
      scenarios[n+'-'+mode]={shipped:movesOnlyRating(rows,calibration.movesOnly[engine].model),
        candidate:estimate(models.best,f),noClock:estimate(models.noClock,f)};
    }
  }
  const boundaries={};
  for(const rating of [400,467,468,1500,2717,2718,3021,3022,3200]){
    const f=features(side.slice(0,10),'180+2');
    const old=contextualRating(rating,100,10,contextModel);
    const rank=peer({...f,rating,quality:100},models.peer);
    boundaries[rating]={current:old.adjusted?old.rating:scenarios['10-top'].shipped,
      fallback:!old.adjusted,effective:rank.effective,adjustmentFormula:rating+models.scale*shift(rank,10)};
  }
  return {scenarios,boundaries};
}
