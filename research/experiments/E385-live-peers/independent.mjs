// Independent of the E337 code and the live view's derived move arrays.
import {Chess} from '../../../lib/chess.js';
import {publicMoveQuality,contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {pools} from './reference.mjs';

export function calculate({build,pgn,total,white,black},saved,cal){
  if(saved.pgn!==pgn||saved.engineBuild!==build||saved.bests.length!==total+1)throw Error('Wrong saved game');
  if(build!=='sf19lite')return {status:'unavailable'};
  const chess=new Chess();
  chess.loadPgn(pgn);
  const history=chess.history({verbose:true});
  if(history.length!==total)throw Error('Incomplete PGN');
  const decisions={w:[],b:[]};
  for(const [i,move] of history.entries()){
    const root=saved.bests[i],legal=new Chess(move.before).moves({verbose:true});
    if(root.calibration.build!=='sf19lite'||root.calibration.nodes!==20000||
        !legal.some(m=>m.lan===root.bestmove))throw Error('Incorrect primary evidence');
    if(legal.length===1)continue;
    const top=root.bestmove===move.lan;
    const {quality}=publicMoveQuality(root.score,top?root.score:root.playedScore,cal.quality,{top});
    const best=root.score,opportunity=best.mate!=null?Number(best.mate>0):(2*best.wdl[0]+best.wdl[1])/2000;
    const x=Math.min(opportunity/.05,1);
    decisions[move.color].push({weight:x*x*(3-2*x),loss:100-quality});
  }
  const {rows,prior}=pools(),pool={bandwidth:200,peers:rows.map(({rating,rms})=>({rating,quality:rms,weight:1}))};
  function rank(moves,rating){
    if(moves.length<10||!contextPeers(rating,cal.context.sf19.model)?.supported||
        !contextPeers(rating,prior)?.supported)return null;
    const mass=moves.reduce((sum,m)=>sum+m.weight,0);
    if(!mass)return null;
    const quality=Math.max(0,100-Math.sqrt(moves.reduce((sum,m)=>sum+m.weight*(m.loss*m.loss),0)/mass));
    const ranked=contextualRating(rating,quality,moves.length,pool);
    if(!ranked?.adjusted)return null;
    const raw=ranked.rating,d=raw-rating;
    const softened=Math.abs(d)<=50?raw:rating+Math.sign(d)*(50+(Math.abs(d)-50)/2);
    const estimate=50*Math.round(Math.max(0,Math.min(5000,softened))/50);
    return {rating,quality,raw,percentile:ranked.percentile,effectiveSides:ranked.effectiveSides,softened,estimate};
  }
  const w=rank(decisions.w,white),b=rank(decisions.b,black);
  return w||b?{status:'ready',w,b}:{status:'unavailable'};
}
