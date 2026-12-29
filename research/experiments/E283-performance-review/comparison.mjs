import {fitPeers} from '../E282-rating-models/peers.mjs';
import './performance.js';

// Use the E282 peer distribution for the correct engine. No percentile
// or recorded rating can be interpreted as a replacement strength estimate.
export function comparison(engine,reference,settings){
  if(!['sf18','sf19'].includes(engine))throw Error('Unsupported engine');
  const distribution=fitPeers(reference);
  const target=engine==='sf18'?'sf18Quality':'sf19Quality';
  return function compare({game,scope,rating,matches}){
    const summary={mode:'context',scope,rating,decisions:game.n,first:matches.first,equal:matches.equal,
      contested:Math.round(game.legacy.contestedFraction*game.n)};
    const initial=globalThis.E283.review(summary);
    if(initial.reason!=='support')return initial;
    const quality=game[target];
    if(!Number.isFinite(quality)||quality<0||quality>100)throw Error('Missing game quality');
    const {rank,effective}=distribution({quality,rating,context:game.context},settings);
    return globalThis.E283.review({...summary,rank,effective});
  };
}
