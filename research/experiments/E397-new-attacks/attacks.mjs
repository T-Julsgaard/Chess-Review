import assert from 'node:assert/strict';

const value={p:1,b:3,n:3,r:5,q:9};
const offsets={p:{w:[-17,-15],b:[15,17]},n:[-33,-31,-18,-14,14,18,31,33],
  b:[-17,-15,15,17],r:[-16,-1,1,16]};
const square=s=>'abcdefgh'[s&7]+(8-(s>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
const targets=(piece,color,p)=>p&&p.color!==color&&value[p.type]-value[piece]>=2;
const earned=m=>(value[m.captured]||0)+(m.promotion?value[m.promotion]-1:0);

export function geometry(b,from,check=false){
  const {type,color}=b._board[from],result=[];
  const dirs=type==='p'?offsets.p[color]:offsets[type];
  if(!dirs)return result;
  for(const d of dirs){
    for(let i=from+d;!(i&0x88);i+=d){
      const p=b._board[i];
      if(targets(type,color,p))result.push(i);
      if(p||type==='n'||type==='p')break;
    }
  }
  result.sort((a,c)=>a-c);
  if(check){
    const ref=[];
    for(let i=0;i<120;i++)if(!(i&0x88)&&targets(type,color,b._board[i])&&
      b.attackers(square(i),color).includes(square(from)))ref.push(i);
    assert.deepEqual(result,ref);
  }
  return result;
}
function after(b,m,fn){
  b._makeMove(m);
  try{return fn();}finally{b._undoMove();}
}
export function advance(b,m,check=false){
  const valid=!m.promotion&&Object.hasOwn(offsets,m.piece);
  const old=valid?geometry(b,m.from,check):[];
  b._makeMove(m);
  return {from:m.to,targets:valid?geometry(b,m.to,check).filter(i=>!old.includes(i)):[]};
}
const mateInOne=b=>b._moves().some(m=>after(b,m,()=>b.isCheckmate()));
export function response(b,threat,legal,move){
  if(!threat?.targets.length||legal.length<2)return null;
  assert(legal.includes(move));
  const {from,targets}=threat;
  const captures=m=>b._moves().filter(x=>x.from===from&&x.captured&&
    targets.includes(x.to)&&m.from!==x.to&&m.to!==from);
  const actual=after(b,move,()=>captures(move).map(c=>{
    const net=value[c.captured]-value[c.piece]-earned(move);
    return {to:c.to,strict:net>=2&&!after(b,c,()=>mateInOne(b))};
  }));
  let opportunity=false,open=false,unresolved=false;
  for(const target of targets){
    const left=actual.filter(c=>c.to===target);
    // If the played response stops this capture, it is itself a witness.
    const avoidable=!left.length||legal.some(m=>m!==move&&(
      m.from===target||m.to===from||after(b,m,()=>!captures(m).some(c=>c.to===target))));
    if(!avoidable)continue;
    opportunity=true;
    open||=left.length>0;
    unresolved||=left.some(c=>c.strict);
  }
  return opportunity?{open,unresolved}:null;
}
const totals=()=>({decisions:0,opportunities:0,open:0,unresolved:0});
export function analyze(Chess,line,check=false){
  const b=new Chess(),out={w:totals(),b:totals()};
  let threat=null;
  for(const notation of line){
    const legal=b._moves(),move=legal.find(m=>uci(m)===notation);
    assert(move,'Illegal sequence');
    const t=out[b.turn()];
    if(legal.length>=2)t.decisions++;
    const event=response(b,threat,legal,move);
    if(event){
      t.opportunities++;
      t.open+=Number(event.open);
      t.unresolved+=Number(event.unresolved);
    }
    threat=advance(b,move,check);
  }
  return out;
}
