// Pure feature construction. Deliberately accept no account, rating, result,
// opponent or selection fields. The caller supplies side-to-move observations.
import assert from 'node:assert/strict';
import {engineExpectedPoints,publicMoveQuality,publicGameAccuracy,ratingFeatures,
  ratingGameQuality} from '../../../lib/public-scoring.js';

const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const cp=s=>s.mate!=null?Math.sign(s.mate)*1500:Math.min(1500,Math.max(-1500,s.cp));
const quantile=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*q)];
const fraction=(rows,fn)=>avg(rows.map(r=>Number(fn(r))));
export function evidence(Chess,moves,clock,timeControl,rows,qualityModel){
  assert.equal(moves.length,rows.length);
  const chess=new Chess(),sides={w:[],b:[]};
  const [base,increment]=timeControl.split('+').map(Number);
  assert(base>=0&&increment>=0&&base+increment>0);
  for(let i=0;i<rows.length;i++){
    const played=moves[i],color=chess.turn(),legal=chess._moves().length;
    const best=rows[i][0],actual=rows[i].at(-1),top=best.bestmove===played;
    assert.equal(actual.bestmove,played);
    assert.equal(rows[i].length,top?1:2);
    if(legal>1){
      const bestExpected=engineExpectedPoints(best.score),playedExpected=engineExpectedPoints(actual.score);
      // The first move can be made before the clock begins. Exclude it and
      // any transition that implies a clock gain larger than the increment.
      const prev=clock?.[i-2],after=clock?.[i];
      const elapsed=Number.isFinite(prev)&&Number.isFinite(after)?prev+increment-after:null;
      const timed=elapsed!=null&&elapsed>=0&&prev>=0&&after>=0;
      const position=chess.board().flat().filter(Boolean);
      sides[color].push({eligible:true,ply:i+1,legalChoices:legal,top,bestExpected,
        loss:top?0:Math.max(0,bestExpected-playedExpected),
        cpLoss:Math.max(0,cp(best.score)-cp(actual.score)),
        quality:publicMoveQuality(best.score,actual.score,qualityModel,{top}).quality,
        inCheck:Number(chess.isCheck()),material:position.length,
        balanced:Number(Math.abs(cp(best.score))<=100),
        draw:best.score.mate!=null?0:best.score.wdl[1]/1000,
        seconds:timed?elapsed:null,remaining:timed?prev/(base||increment):null});
    }
    chess.move({from:played.slice(0,2),to:played.slice(2,4),promotion:played[4]});
  }
  return sides;
}
export function features(rows,timeControl){
  assert(rows.length>0&&rows.every(r=>r.eligible));
  const [base,increment]=timeControl.split('+').map(Number);
  const n=rows.length,loss=rows.map(r=>r.loss),cpLoss=rows.map(r=>Math.log1p(r.cpLoss));
  // These covariates use only the mix of roots, length and clock rules.
  // Never condition the peer distribution on a played move's score.
  const context={length:Math.log1p(n),initial:Math.log1p(base),increment:Math.log1p(increment),
    legal:avg(rows.map(r=>Math.log(r.legalChoices))),check:avg(rows.map(r=>r.inCheck)),
    pieces:avg(rows.map(r=>r.material)),balanced:avg(rows.map(r=>r.balanced)),
    draw:avg(rows.map(r=>r.draw)),winning:fraction(rows,r=>r.bestExpected>.95),
    losing:fraction(rows,r=>r.bestExpected<.05)};
  const rich={...context,top:fraction(rows,r=>r.top),near10:fraction(rows,r=>r.cpLoss<=10),
    near30:fraction(rows,r=>r.cpLoss<=30),cpMean:avg(cpLoss),cp90:quantile(cpLoss,.9),
    cpLarge:fraction(rows,r=>r.cpLoss>=100),wdlMean:avg(loss),wdl90:quantile(loss,.9),
    wdlLarge:fraction(rows,r=>r.loss>=.1),wdlWorst:Math.max(...loss)};
  for(const [name,subset] of Object.entries({
    opening:rows.filter(r=>r.ply<=20),middle:rows.filter(r=>r.ply>20&&r.ply<=80),
    late:rows.filter(r=>r.ply>80),balanced:rows.filter(r=>r.balanced),
    complex:rows.filter(r=>r.legalChoices>=30)
  })){
    // Shrink tiny samples toward the side's own game average. An absent
    // phase inherits the overall rate and gets a separate support count.
    rich[name+'Support']=Math.log1p(subset.length);
    for(const [metric,prior,fn] of [['Top',rich.top,r=>Number(r.top)],['Cp',rich.cpMean,r=>Math.log1p(r.cpLoss)],
      ['Loss',rich.wdlMean,r=>r.loss]]){
      rich[name+metric]=(subset.reduce((s,r)=>s+fn(r),0)+5*prior)/(subset.length+5);
    }
  }
  const timed=rows.filter(r=>Number.isFinite(r.seconds));
  const logs=timed.map(r=>Math.log1p(r.seconds));
  const clock={clockCoverage:timed.length/n,clockMean:null,clock90:null,clockSpread:null,
    fast:null,pressure:null,remaining:null};
  if(timed.length){
    clock.clockMean=avg(logs);
    clock.clock90=quantile(logs,.9);
    clock.clockSpread=Math.sqrt(avg(logs.map(v=>(v-clock.clockMean)**2)));
    clock.fast=fraction(timed,r=>r.seconds<=1);
    clock.pressure=fraction(timed,r=>r.remaining<.1);
    clock.remaining=avg(timed.map(r=>r.remaining));
  }
  return {legacy:ratingFeatures(rows),rich,clock,context,n,
    sf18Quality:publicGameAccuracy(rows),sf19Quality:ratingGameQuality(rows)};
}
