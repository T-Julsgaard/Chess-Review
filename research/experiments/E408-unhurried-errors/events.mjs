// Synthetic-tested mechanics only. The caller supplies the approved game line
// and that side's existing SF19 observations. No additional engine work.
import assert from 'node:assert/strict';

const value={p:1,n:3,b:3,r:5,q:9};
const gain=m=>(value[m.captured]||0)+(m.promotion?value[m.promotion]-1:0);
const square=x=>'abcdefgh'[x%16]+(8-(x>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
function after(b,m,test) {
  b._makeMove(m);
  try {return test();}
  finally {b._undoMove();}
}

// E294-style legal recapture check. Count only captures of non-pawns,
// crediting any immediate material already collected on the other side.
// Apply the same mating-reply safeguard to both colors and all alternatives.
function clean(b,m,credit) {
  if (!(value[m.captured]>=3)) return 0;
  const gross=gain(m)-credit;
  if (gross<3) return 0;
  return after(b,m,()=>{
    const replies=b._moves();
    let net=gross;
    for (const reply of replies) {
      if (reply.captured && reply.to===m.to) net=Math.min(net,gross-gain(reply));
    }
    return net>=3 && !mates(b,replies)?net:0;
  });
}
const mates=(b,choices)=>choices.some(m=>after(b,m,()=>b.isCheckmate()));
const exposed=(b,replies,credit)=>replies.some(r=>clean(b,r,credit)>0);

function inspect(b,legal,move) {
  const missedMate=mates(b,legal.filter(m=>m!==move));
  const {allows,loose,other}=after(b,move,()=>{
    const replies=b._moves(),allows=mates(b,replies);
    let loose=0,other=false;
    for (const r of replies) {
      const net=clean(b,r,gain(move));
      if (!net) continue;
      loose=Math.max(loose,net);
      other ||= r.to!==move.to;
    }
    return {allows,loose,other};
  });
  let avoidMate=false,avoidLoose=false;
  // A move avoiding material loss by walking into mate is not a defense.
  if (allows || loose) for (const m of legal) {
    if (m===move) continue;
    after(b,m,()=>{
      const replies=b._moves();
      if (loose && !allows && exposed(b,replies,gain(m))) return;
      if (mates(b,replies)) return;
      avoidMate=true;
      if (loose && (!allows || !exposed(b,replies,gain(m)))) avoidLoose=true;
    });
    if ((!allows || avoidMate) && (!loose || avoidLoose)) break;
  }
  return {missedMate,offeredMate:allows && avoidMate,
    loose:avoidLoose?loose:0,other:avoidLoose && other};
}

export function mistakes(Chess,line,color,moves,events) {
  assert((color==='w'||color==='b') && Array.isArray(line) && Array.isArray(moves));
  const b=new Chess();
  let previous=null,n=0,offers=0,taken=0,missed=0,recaps=0,retaken=0,skips=0;
  let loose=0,other=0,major=0,repeat=0,last=-10,missedMate=0,offeredMate=0;
  let adverse=0,loss=0,tactical=0,tacticLoss=0,quietLoss=0,checked=0,checkLoss=0;
  for (let i=0;i<line.length;i++) {
    const legal=b._moves(),move=legal.find(m=>uci(m)===line[i]);
    assert(move,'Invalid tactical line');
    if (b.turn()===color && legal.length>1) {
      const x=moves[n++];
      const event={ply:x.ply,adverse:false,loose:false}; // E408
      events.push(event); // E408
      assert(x?.eligible===true && x.ply===i+1 && x.legalChoices===legal.length,
        'Tactical observation misaligned');
      assert(typeof x.top==='boolean' && Number.isFinite(x.loss) && Number.isFinite(x.bestExpected) && x.loss>=0 &&
        x.loss<=x.bestExpected && x.bestExpected<=1 && (!x.top || x.loss===0),
        'Invalid tactical evidence');
      const costly=!x.top && x.loss>=.10-1e-12;
      const inCheck=b.isCheck();
      const recap=m=>!!(previous?.captured && m.captured && previous.to===m.to);
      const opportunity=m=>clean(b,m,recap(m)?gain(previous):0)>0;
      const took=opportunity(move),available=took || legal.some(m=>m!==move && opportunity(m));
      const retake=recap(move),canRetake=retake || (!!previous?.captured && legal.some(recap));
      offers+=Number(available);
      taken+=Number(took);
      recaps+=Number(canRetake);
      retaken+=Number(retake);
      if (inCheck) {checked++;checkLoss+=x.loss;}
      if (inCheck || available || canRetake) {tactical++;tacticLoss+=x.loss;}
      else quietLoss+=x.loss;

      if (costly) {
        const flags=inspect(b,legal,move);
        const miss=available && !took;
        const skip=canRetake && !retake;
        missed+=Number(miss);
        skips+=Number(skip);
        missedMate+=Number(flags.missedMate);
        offeredMate+=Number(flags.offeredMate);
        if (flags.loose) {
          event.loose=true; // E408
          loose++;
          other+=Number(flags.other);
          major+=Number(flags.loose>=5);
          repeat+=Number(n-last<=4);
          last=n;
        }
        // Do not infer a better alternative from a skipped recapture alone.
        if (miss || flags.loose || flags.missedMate || flags.offeredMate) {
          event.adverse=true; // E408
          adverse++;
          loss+=x.loss;
        }
      }
    }
    b._makeMove(move);
    previous=move;
  }
  assert(n===moves.length,'Unused tactical observations');
  const den=n+5;
  return {
    tactic_offer:offers/den,tactic_taken:taken/(offers+3),tactic_missed:missed/(offers+3),
    tactic_recap:recaps/den,tactic_retaken:retaken/(recaps+3),tactic_skipped:skips/(recaps+3),
    tactic_loose:loose/den,tactic_major:major/den,tactic_other:other/den,tactic_repeat:repeat/den,
    tactic_mateMiss:missedMate/den,tactic_mateAllow:offeredMate/den,
    tactic_adverse:adverse/den,tactic_loss:loss/den,tactic_checkLoss:checkLoss/(checked+3),
    tactic_pressureLoss:tacticLoss/(tactical+3),tactic_quietLoss:quietLoss/(n-tactical+3)
  };
}
