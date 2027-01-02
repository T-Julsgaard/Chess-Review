// Opt-in single-game E315 direct forecast. No search, player metadata, clocks,
// recorded strength or game result enters this estimate. Keep the unrounded
// output separate from the published score and the E315 upper-bound variant.
import {Chess} from './chess.js';
import {engineExpectedPoints, movesOnlyRating, MIN_RATING_DECISIONS} from './public-scoring.js';
import {loadStrengthModels, position, features, estimate, predict, apply, equivalent} from './developer-strength.js';

let loading;
async function loadTree(){
  const response=await fetch(new URL('../data/developer/e315.json.gz',import.meta.url));
  if(!response.ok)throw Error('Missing local E315 model');
  const tree=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  if(tree?.trees?.length!==240||tree.source!=='rich'||tree.settings?.clock!==false)
    throw Error('Invalid local E315 model');
  return tree;
}
export async function loadDirectModel(){
  if(!loading)loading=Promise.all([loadStrengthModels(),loadTree()])
    .then(([prior,tree])=>({...prior,tree}))
    .catch(error=>{loading=null;throw error;});
  return loading;
}

const value={k:100,q:9,r:5,b:3,n:3,p:1};
const square=x=>'abcdefgh'[x%16]+(8-(x>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
const avg=(a,f)=>a.reduce((s,x)=>s+Number(f(x)),0)/(a.length||1);
const center=x=>Math.abs(x%16-3.5)+Math.abs((x>>4)-3.5);
const cp=s=>s.mate!=null?Math.sign(s.mate)*1500:Math.min(1500,Math.max(-1500,s.cp));

// E290 board features. All moves affect history, including forced replies,
// but only nonforced choices contribute to the two feature windows.
function board(positions,line,bests,control){
  const b=new Chess(),seen={w:new Set(),b:new Set()},rows={w:[],b:[]};
  const previous={},valid={w:true,b:true};
  for(const [i,u] of line.entries()){
    const color=b.turn(),other=color==='w'?'b':'w';
    const legal=b._moves(),m=legal.find(t=>uci(t)===u);
    if(!m||positions[i+1].color!==color)return null;
    valid[color]&&=legal.some(t=>uci(t)===bests[i]?.bestmove);
    const {piece:p,from,to}=m,minor='bn'.includes(p);
    const capture=value[m.captured]||0,prev=previous[color];
    const developed=minor&&(from>>4)===(color==='w'?7:0)&&!seen[color].has(from);
    const repeat=seen[color].has(from);
    const swing=legal.filter(x=>x.captured).map(x=>value[x.captured]-
      (b._attacked(other,x.to)?value[x.piece]:0));
    const best=Math.max(0,...swing);
    const escape=b._attacked(other,from)&&!b._attacked(color,from);
    const king=p==='k',castle=king&&Math.abs(from-to)===2;
    const pawn=p==='p',step=Math.abs((to>>4)-(from>>4)),file=to%16;
    seen[color].delete(from);seen[color].add(to);seen[other].delete(to);
    if(castle){
      const right=to>from;
      seen[color].delete(from+(right?3:-4));seen[color].add(from+(right?1:-1));
    }
    b._makeMove(m);
    if(b.fen()!==positions[i+1].fen)return null;
    previous[color]=m;
    if(legal.length===1)continue;
    const threatened=b._attacked(other,to),defended=b._attacked(color,to),check=b.isCheck();
    rows[color].push({kingWalk:king&&!castle,repeat:repeat&&!pawn,escape,
      backtrack:prev?.from===to&&prev.to===from,
      developed,pawnDouble:pawn&&step===2,pawnPush:pawn&&step===1&&!capture,
      pawnWing:pawn&&(file<=1||file>=6),activeMinor:minor&&center(to)<center(from),
      queenQuiet:p==='q'&&!capture&&!check,rookQuiet:p==='r'&&!capture&&!check,
      exposed:!king&&!check&&threatened&&!defended&&capture<value[p],
      connects:!king&&defended,opportunity:best>=3,overlook:best>=3&&capture<best&&!check});
  }
  const styles=position(line,control,null);
  for(const color of ['w','b']){
    if(!valid[color]){styles[color]=null;continue;}
    const a=rows[color],rich=styles[color].rich;
    const early=a.slice(0,10),later=a.slice(10);
    for(const key of ['kingWalk','repeat','backtrack','developed','pawnDouble','pawnPush',
      'pawnWing','activeMinor','queenQuiet','rookQuiet','exposed','connects','opportunity','overlook']){
      rich['early_'+key]=avg(early,x=>x[key]);
      rich['later_'+key]=avg(later,x=>x[key]);
    }
    rich.escapeRate=avg(a.filter(x=>x.escape),x=>!x.exposed);
    rich.freeTaken=avg(a.filter(x=>x.opportunity),x=>!x.overlook);
  }
  return styles;
}

// Frozen E315 sequence statistics. The contested window is inclusive here.
function sequence(moves){
  const losses=moves.map(m=>m.loss).sort((a,b)=>b-a);
  let streak=0,previous=-10,count=0,repeat=0,recovered=0,after=0;
  let longest=0,steady=0,eligible=0;
  for(const [i,m] of moves.entries()){
    if(i>0&&moves[i-1].loss>=.15){
      recovered+=Number(m.bestExpected>=.25);
      after+=m.loss;
    }
    if(m.bestExpected<.1||m.bestExpected>.9){streak=0;continue;}
    eligible++;
    if(m.loss>=.15){repeat+=Number(i-previous<=3);previous=i;count++;}
    streak=m.cpLoss<=30?streak+1:0;
    longest=Math.max(longest,streak);
    steady+=Number(streak>=3);
  }
  return {second:losses[1],third:losses[2],eligibleCount:Math.log1p(eligible),steady:steady/(eligible+5),
    repeatErrors:repeat/(eligible+5),errorRate:(count+1)/(eligible+8),
    longest:Math.log1p(longest),recoveries:recovered/moves.length,after:after/moves.length};
}

function observations(side,style,line,bests,cal,color){
  if(!side?.complete||!style||style.decisions.length<MIN_RATING_DECISIONS||
     side.decisions!==style.decisions.length||!Array.isArray(side.ratingMoves))return null;
  const moves=[],start=color==='w'?0:1;
  if(side.ratingMoves.length!==Math.ceil((line.length-start)/2))return null;
  for(const [i,r] of side.ratingMoves.entries()){
    const j=2*i+start,root=bests[j],tag=root?.calibration,e=root?.ratingEvidence;
    if(!r||r.engine!=='sf19'||r.ply!==j+1||tag?.build!=='sf19lite'||tag.nodes!==20000||
      !cal.version||tag.version!==cal.version||!e?.candidateVersion||
      e.candidateVersion!==cal.movesOnly.sf19.candidateVersion||e.bestmove!==root.bestmove)return null;
    const top=e.bestmove===line[j],actual=top?root.score:root.playedScore;
    const {best,played}=e;
    if(!best||!played||!root.score||!actual||!equivalent(best,root.score)||!equivalent(played,actual))return null;
    const d=style.decisions[moves.length],eligible=d?.ply===r.ply;
    if(r.top!==top||r.eligible!==eligible||r.legalChoices!==(eligible?d.moves:1))return null;
    const bestExpected=engineExpectedPoints(best),playedExpected=engineExpectedPoints(played);
    const loss=top||!eligible?0:Math.max(0,bestExpected-playedExpected);
    if(r.bestExpected!==bestExpected||r.loss!==loss)return null;
    if(eligible)moves.push({...r,cpLoss:Math.max(0,cp(best)-cp(played)),
      inCheck:Number(d.inCheck),material:d.material,balanced:Number(Math.abs(cp(best))<=100),
      draw:best.mate!=null?0:best.wdl[1]/1000,equal:equivalent(best,played)});
  }
  return moves.length===side.decisions?moves:null;
}

export function estimateDirect({positions,bests,calibrated,headers},model,calibration){
  const result={};
  if(positions?.[0]?.fen!==new Chess().fen()||!bests||!model||!calibration?.movesOnly?.sf19)return result;
  const tc=/^(\d+)(?:\+(\d+))?$/.exec(String(headers?.TimeControl||''));
  const known=tc&&(+tc[1]>0||+tc[2]>0)&&Number.isSafeInteger(+tc[1])&&Number.isSafeInteger(+(tc[2]||0));
  const control=known?tc[1]+'+'+(tc[2]||0):'180+0';
  const line=positions.slice(1).map(p=>p.from+p.to+(p.promotion||''));
  const styles=board(positions,line,bests,control);
  if(!styles)return result;
  for(const color of ['w','b']){
    const style=styles[color];
    let rows;
    try{rows=observations(calibrated?.[color],style,line,bests,calibration,color);}
    catch{continue;} // An invalid WDL or mate score invalidates only this side.
    if(!rows)continue;
    // E283 credits exact score ties. The shipped feature uses UCI identity only.
    const input=features(rows.map(r=>({...r,top:r.top||r.equal})),control);
    const base=apply(model.style,style,predict(model.scores.sf19,input)).candidate;
    const shipped=movesOnlyRating(rows,calibration.movesOnly.sf19.model);
    const rich={base,shipped,...sequence(rows),...Object.fromEntries(
      Object.entries(style.rich).map(([k,v])=>['board_'+k,v])),...input.rich};
    const value=estimate(model.tree,{rich});
    if(Number.isFinite(value))result[color]={value,used:false,assumed:!known};
  }
  return result;
}
