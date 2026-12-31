// Hand-authored mechanics controls. No game files, engine, fitted coefficients,
// archived observations or model artifacts are loaded by this fixture.
import {Chess} from '../../../lib/chess.js';
import {calibratedReview} from '../../../lib/calibrated-review.js';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {COUNT} from './reference.mjs';
import {VIEW} from './runtime.mjs';

// The reply to Qh5+ is forced. The rest of the line has choices for both colors.
const line='e4 f5 Qh5+ g6 Qe2 fxe4 Qxe4 Nf6 Qe3 Bg7 Nf3 O-O Bc4+ d5 Bb3 Nc6 O-O Bg4 d4 Qd6 Nc3 a6 h3 Bxf3 Qxf3 Nxd4 Qd3 e5'.split(' ');
export function pool(n=32) {
  return {bandwidth:200,peers:Array.from({length:n},(_,i)=>({rating:1200,weight:1,quality:40+i%61}))};
}
export function rows(make=i=>({rating:300+(i*73)%2400,rms:((i*37)%401)/4})) {
  return Array.from({length:COUNT},(_,i)=>{
    const {rating,rms}=make(i);
    return {rating,rms,fresh:i%101,worst:100-i%101,blend:50};
  });
}
function parameters(shipped) {
  return {
    version:'synthetic-337',
    quality:{outcome:{slopePerPawn:.44},choice:{temperature:3.125}},
    context:{sf19:{candidateVersion:'synthetic-context',model:shipped}},
    movesOnly:{sf19:{candidateVersion:'synthetic-moves',
      model:{featureNames:['topRate'],center:[.5],scale:[1],coefficients:[1200,100]}}},
  };
}
const cp=(n,w,d=0)=>({cp:n,wdl:[w,d,1000-w-d]});
function evidence(style,i) {
  if (style==='zero') return [{mate:-3},{mate:-2}];
  if (style==='miss') return [cp(600,990,10),cp(-700,0)];
  if (style==='tail' && i>=20) return [cp(-500,0),cp(-950,0)];
  if (style==='tail' && i>=18) return [cp(300,800),cp(-550,0)];
  if (i%9===6) return [{mate:4},cp(-50,100)];
  const wins=[0,25,50,370,750,800,400,700][i%8];
  return [cp(80-9*i,wins,i%8===7?1:0),cp(-40-15*i,Math.floor(wins/4))];
}
const compact = (move,s)=>[move,s.cp??null,s.mate??null,...(s.wdl||[])];

export function review({plies=line.length,white=1200,black=1750,mode='context',style='mixed',shipped=pool()}={}) {
  const chess=new Chess(), positions=[{fen:chess.fen()}], bests=[], packed=[], moves=[];
  const roots={w:[],b:[]};
  const calibration=parameters(shipped), players={w:{rating:white},b:{rating:black}};
  for (const [i,san] of line.slice(0,plies).entries()) {
    const color=chess.turn(), legal=chess.moves({verbose:true});
    const turn=chess.move(san,{strict:true}), played=turn.lan;
    positions.push({color,from:turn.from,to:turn.to,fen:chess.fen()});
    const forced=legal.length===1;
    const top=forced || style==='perfect' || (style==='mixed' && i%5===1);
    const bestmove=top?played:legal.find(m=>m.lan!==played).lan;
    const [score,alternative]=evidence(style,i), playedScore=top?score:alternative;
    packed.push([compact(bestmove,score),...top?[]:[compact(played,playedScore)]]);
    moves.push(played);
    if (!forced) roots[color].push({ply:i,legal:legal.length});
    bests.push({bestmove,score,playedScore,
      calibration:{version:calibration.version,build:'sf19lite',nodes:20000,
        contextVersion:calibration.context.sf19.candidateVersion,qualityVersion:null},
      ratingEvidence:{candidateVersion:calibration.movesOnly.sf19.candidateVersion,bestmove,
        best:structuredClone(score),played:structuredClone(playedScore)}});
  }
  bests.push({bestmove:chess.moves({verbose:true})[0].lan,score:cp(0,0,1000)});
  const calibrated=calibratedReview(positions,bests,calibration,players,mode);
  const state={positions,bests,players,calibrated,total:plies,headers:{},meta:{},
    activeEngineBuild:'sf19lite',blank:false,analyzing:false,analysisError:null,
    settings:{devRatingView:VIEW,ratingMode:mode}};
  const oracle=color=>decisions(packed,roots[color],moves,calibration.quality);
  return {state,calibration,oracle};
}
