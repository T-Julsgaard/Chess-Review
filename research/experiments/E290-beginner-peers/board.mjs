import assert from 'node:assert/strict';
import {book,enrich,position} from '../E284-high-ratings/style.mjs';
import {estimate,fitMoves} from '../E282-rating-models/moves.mjs';

const value={k:100,q:9,r:5,b:3,n:3,p:1};
const square=x=>'abcdefgh'[x%16]+(8-(x>>4));
const avg=(a,f)=>a.reduce((s,x)=>s+Number(f(x)),0)/(a.length||1);
const home=(c,i)=>(i>>4)===(c==='w'?7:0);
const center=x=>Math.abs(x%16-3.5)+Math.abs((x>>4)-3.5);

// Extend E284 features without passing through a PGN header or opponent ID.
// These are indicators of habits, not categorical judgments about individual moves.
export function board(Chess,moves,timeControl,clock){
  const base=position(Chess,moves,timeControl,clock);
  const b=new Chess(),seen={w:new Set(),b:new Set()},rows={w:[],b:[]};
  const moveStats={w:[],b:[]};
  const [seconds,inc]=timeControl.split('+').map(Number);
  for(const [i,u] of moves.entries()){
    const color=b.turn(),other=color==='w'?'b':'w';
    const legal=b._moves(),m=legal.find(x=>square(x.from)+square(x.to)+(x.promotion||'')===u);
    assert(m,'Invalid board input');
    const {piece:p,from,to}=m,minor='bn'.includes(p);
    const capture=value[m.captured]||0,previous=rows[color].at(-1);
    const developed=minor&&home(color,from)&&!seen[color].has(from);
    const repeat=seen[color].has(from);
    const swing=legal.filter(x=>x.captured).map(x=>value[x.captured]-
      (b._attacked(other,x.to)?value[x.piece]:0));
    const best=Math.max(0,...swing);
    const escape=b._attacked(other,from)&&!b._attacked(color,from);
    const king=m.piece==='k',castle=king&&Math.abs(from-to)===2;
    const pawn=p==='p',step=Math.abs((to>>4)-(from>>4)),file=to%16;
    const recapture=!!capture&&i>0&&moves[i-1].slice(2,4)===u.slice(2,4);
    seen[color].delete(from);seen[color].add(to);seen[other].delete(to);
    if(castle){
      const right=to>from;
      seen[color].delete(from+(right?3:-4));seen[color].add(from+(right?1:-1));
    }
    b._makeMove(m);
    const threatened=b._attacked(other,to),defended=b._attacked(color,to),check=b.isCheck();
    const elapsed=i>1&&clock?clock[i-2]+inc-clock[i]:null;
    const x={from,to,kingWalk:king&&!castle,repeat:repeat&&!pawn,escape,
      backtrack:previous?.from===to&&previous.to===from,
      developed,pawnDouble:pawn&&step===2,pawnPush:pawn&&step===1&&!capture,
      pawnWing:pawn&&(file<=1||file>=6),activeMinor:minor&&center(to)<center(from),
      queenQuiet:p==='q'&&!capture&&!check,rookQuiet:p==='r'&&!capture&&!check,
      exposed:!king&&!check&&threatened&&!defended&&capture<value[p],
      connects:!king&&defended,opportunity:best>=3,overlook:best>=3&&capture<best&&!check,
      check,quiet:!check&&!capture,recapture,choices:legal.length,elapsed};
    rows[color].push(x);
    if(legal.length>1)moveStats[color].push(x);
  }
  for(const c of ['w','b']){
    const r=base[c],a=moveStats[c],opening=a.slice(0,10),rest=a.slice(10);
    for(const key of ['kingWalk','repeat','backtrack','developed','pawnDouble','pawnPush',
      'pawnWing','activeMinor','queenQuiet','rookQuiet','exposed','connects','opportunity','overlook']){
      r.rich['early_'+key]=avg(opening,x=>x[key]);
      r.rich['later_'+key]=avg(rest,x=>x[key]);
    }
    r.rich.escapeRate=avg(a.filter(x=>x.escape),x=>!x.exposed);
    r.rich.freeTaken=avg(a.filter(x=>x.opportunity),x=>!x.overlook);
    const timed=a.filter(x=>x.elapsed!==null&&x.elapsed>=0);
    for(const [key,f] of [['replyCapture',x=>x.recapture],['complex',x=>x.choices>=30],
      ['simple',x=>x.choices<=16],['quiet',x=>x.quiet]]){
      const v=timed.filter(f);
      r.clock[key+'Share']=avg(v,x=>x.elapsed/(seconds+40*inc));
      r.clock[key+'Quick']=avg(v,x=>x.elapsed<=1);
    }
    r.clock.slowStart=avg(timed.slice(0,5),x=>x.elapsed>=5);
  }
  return base;
}

export function fit(rows){
  assert(rows.length&&rows.every(r=>r.split==='train'));
  const index=book(rows);
  const a=rows.map(r=>enrich(index,r,true));
  const route=clock=>fitMoves(clock?a.filter(r=>r.complete):a,{kind:'boost',rounds:240,depth:4,clock});
  return {index,plain:route(false),timed:route(true)};
}
export function predict(model,row){
  const x=enrich(model.index,row);
  const plain=estimate(model.plain,x);
  return {plain,timed:row.complete?estimate(model.timed,x):plain};
}
