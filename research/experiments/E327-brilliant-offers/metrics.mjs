import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {skip} from '../E314-fresh-800/sparse.mjs';
import {classifier} from '../E323-brilliant-evasions/runtime.mjs';

export const square=i=>'abcdefgh'[i%16]+(8-(i>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
const v=(s,threshold)=>s.mate!=null?s.mate>0:s.cp>=threshold;
export function quality(best,played,cut){
  assert(Number.isFinite(cut)&&cut>0&&cut<5);
  const wp=s=>100*expectedPoints(s,SF19_OUTCOME);
  const loss=Math.max(0,wp(best)-wp(played));
  const kept=!(best.mate>0)||played.mate>0&&played.mate<=best.mate;
  const decisive=v(best,CLEAR_WIN_CP);
  const strong=kept&&loss<cut&&v(played,-50);
  return {decisive,strong,near:loss<5&&v(played,-150),loss};
}
export function category(q,top,best,played,offer){
  if(!offer)return null;
  if(!q.strong)return q.near?'near':'outside';
  if(!q.decisive)return offer.mateOnly?'refund':'ordinary';
  if(!top)return 'otherWin';
  if(offer.mateOnly&&!(best.mate===2&&played.mate===2))return 'refund';
  return 'decisive';
}
const counts=['moves','exposed','check','admitted','changed','removed','gained','changedOffer',
  'exhausted','strongChanges','ordinaryChanges','decisiveChanges','ordinary','near','outside','refund','otherWin','decisive',
  'stationary','taken','declined','unknown','nonTop','ordinaryInCheck','decisiveStationary','decisiveTaken','decisiveDeclined','decisiveUnknown'];
const init=()=>Object.fromEntries(counts.map(k=>[k,0]));

export function scan(cut){
  const current=classifier(),candidate=classifier(true);
  return (g,packed,index,color)=>{
    const b=new Chess(),n=init(),rows=[];
    let prior;
    assert.equal(packed.length,g.moves.length);
    for(const [j,pair] of packed.entries()){
      const before=b.fen(),played=g.moves[j],selected=b.turn()===color&&b._moves().length>1;
      if(!selected){skip(b,pair,played);prior=before;continue}
      const decoded=pair.map(decode),check=b.isCheck();
      const move=b._moves().find(m=>uci(m)===played);
      assert(move);verifyLegal(b,decoded,played);
      const best=decoded[0].score,actual=decoded.at(-1).score,top=decoded[0].bestmove===played;
      n.moves++;
      const replies=b._moves();
      if(replies.some(m=>m.captured&&'nbrq'.includes(m.captured))){
        n.exposed++;n.check+=Number(check);
        const q=quality(best,actual,cut);
        if(check||q.strong||q.near){
          const input={before,after:b.fen(),from:square(move.from),color,captured:move.captured,promotion:move.promotion};
          const a=current.boardGate(input,prior),c=check?candidate.boardGate(input,prior):a;
          n.exhausted+=Number(a.exhausted||c.exhausted);
          if(a.gate||c.gate||a.exhausted||c.exhausted){
            const offer=a.offer,other=c.offer;
            const key=category(q,top,best,actual,offer),comparison=category(q,top,best,actual,other);
            const changed=a.gate!==c.gate;
            const detail=JSON.stringify(offer)!==JSON.stringify(other);
            n.changed+=Number(changed);n.removed+=Number(a.gate&&!c.gate);
            n.gained+=Number(c.gate&&!a.gate);
            n.changedOffer+=Number(detail&&!changed);
            n.strongChanges+=Number(changed&&q.strong);
            n.ordinaryChanges+=Number((key==='ordinary')!==(comparison==='ordinary'));
            n.decisiveChanges+=Number((key==='decisive')!==(comparison==='decisive'));
            if(a.gate){n.admitted++;n[key]++}
            let accepted=null,stationary=null;
            if(key==='ordinary'||key==='decisive'){
              const ordinary=key==='ordinary';
              n.ordinaryInCheck+=Number(ordinary&&check);
              stationary=offer.square!==square(move.to);
              n[ordinary?'stationary':'decisiveStationary']+=Number(stationary);n.nonTop+=Number(!top);
              const reply=g.moves[j+1];
              if(reply){
                const m=replies.find(m=>uci(m)===reply);assert(m);
                accepted=m.captured===offer.type&&square(m.to)===offer.square;
                n[ordinary?(accepted?'taken':'declined'):(accepted?'decisiveTaken':'decisiveDeclined')]++;
              }else n[ordinary?'unknown':'decisiveUnknown']++;
            }
            rows.push({index,ply:j+1,check,top,key,comparison,offer,other,accepted,stationary,
              exhausted:a.exhausted||c.exhausted});
          }
        }
      }
      prior=before;
    }
    assert.equal(n.ordinary,n.taken+n.declined+n.unknown);
    assert.equal(n.decisive,n.decisiveTaken+n.decisiveDeclined+n.decisiveUnknown);
    assert.equal(n.moves,g.decisionCounts[color]);
    return {n,rows};
  };
}

export function aggregate(all){
  const groups=['general','under2000','below','lower','midLow','midHigh','upper','high','supplement'];
  return Object.fromEntries(groups.map(k=>{
    const a=all.filter(r=>r.weight===0?k==='supplement':k==='general'||k==='under2000'&&r.y<2000||k===r.band);
    const n=init();
    let weightedMoves=0,weightedOrdinary=0,games=0,people=0,decisiveGames=0,decisivePeople=0;
    for(const r of a){
      let has=false,win=false;
      for(const row of r.games){
        for(const key of counts)n[key]+=row[key];
        if(row.ordinary){games++;has=true}
        if(row.decisive){decisiveGames++;win=true}
        weightedMoves+=(r.weight||1)*row.moves;
        weightedOrdinary+=(r.weight||1)*row.ordinary;
      }
      people+=Number(has);decisivePeople+=Number(win);
    }
    const rate=weightedMoves?weightedOrdinary/weightedMoves:null;
    return [k,{histories:a.length,...n,people,games,decisiveGames,decisivePeople,weightedMoves,weightedOrdinary,rate}];
  }));
}
