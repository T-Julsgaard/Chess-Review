// Rule-only diagnostics. No engine score, outcome, fitted parameters or account fields.
import assert from 'node:assert/strict';

const value={p:1,n:3,b:3,r:5,q:9};
const square=i=>'abcdefgh'[i%16]+(8-(i>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
export const gain=m=>(m.captured?value[m.captured]:0)+(m.promotion?value[m.promotion]-1:0);
function after(b,m,f){
  b._makeMove(m);
  try{return f()}finally{b._undoMove()}
}
export function clean(b,m,credit=0){
  if(!m.captured||gain(m)-credit<3)return false;
  return after(b,m,()=>!b._moves().some(r=>r.to===m.to&&r.captured&&gain(m)-credit-gain(r)<3));
}
function exposure(b,m){
  return after(b,m,()=>b._moves().some(reply=>clean(b,reply,gain(m))));
}
const mates=(b,m)=>after(b,m,()=>b.isCheckmate());
const allows=(b,m)=>after(b,m,()=>b._moves().some(reply=>mates(b,reply)));
export function inspect(b,legal,m){
  assert(legal.includes(m)&&legal.length>1);
  const taken=clean(b,m),available=taken||legal.some(r=>clean(b,r));
  const drop=exposure(b,m)&&legal.some(r=>r!==m&&!exposure(b,r));
  const missed=available&&!taken;
  const mate=mates(b,m),missedMate=!mate&&legal.some(r=>mates(b,r));
  const offeredMate=allows(b,m)&&legal.some(r=>r!==m&&!allows(b,r));
  return {taken,available,missed,drop,adverse:drop||missed,mate,missedMate,offeredMate};
}
export function audit(Chess,moves,color){
  const b=new Chess(),stats={n:0,taken:0,available:0,missed:0,drop:0,adverse:0,mate:0,missedMate:0,offeredMate:0};
  for(const u of moves){
    const legal=b._moves(),m=legal.find(r=>uci(r)===u);
    assert(m,'Invalid tactical input');
    if(b.turn()===color&&legal.length>1){
      stats.n++;
      for(const [k,v] of Object.entries(inspect(b,legal,m)))stats[k]+=Number(v);
    }
    b._makeMove(m);
  }
  assert(stats.n>0&&stats.adverse<=stats.n&&stats.available===stats.taken+stats.missed);
  return {...stats,rate:stats.adverse/stats.n};
}
