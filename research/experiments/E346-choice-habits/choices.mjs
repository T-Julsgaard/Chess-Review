// Standard chess. Chess is supplied by the parent study's approved loader.
// The only mutable objects here belong to this invocation.
import assert from 'node:assert/strict';

export const names=Object.freeze([
  'pawn','minor','queen','king','castle','forfeitCastle',
  'develop','openingQueen','openingFlank','openingRepeat','reverse','retreat',
  'centralize','centerControl','endKing','advancedPawn',
  'capture','captureValue','recapture','promotion','check','threat','fork',
  'sourceRisk','attacked','lower','defended','loose','trade','exchange','freeCapture','safeThreat'
]);

const value={p:1,n:3,b:3,r:5,q:9,k:100},weight={p:0,n:1,b:1,r:2,q:4,k:0};
const squares=[],central=new Int8Array(128);
for(let s=0;s<120;s++) if(!(s&0x88)) {
  const f=s&7,r=s>>4;
  squares[s]='abcdefgh'[f]+(8-r);
  central[s]=Math.min(f,7-f)+Math.min(r,7-r);
}
const uci=m=>squares[m.from]+squares[m.to]+(m.promotion||'');
const knight=[-33,-31,-18,-14,14,18,31,33];
const bishop=[-17,-15,15,17],rook=[-16,-1,1,16],rays=[...bishop,...rook];
const dirs={n:knight,b:bishop,r:rook,q:rays,k:rays},pawns={w:[-17,-15],b:[15,17]};
const EP=8,CAPTURE=2,PROMOTION=16,CASTLES=96;

// Find geometric attackers of either color with a single scan outward
// from an occupied square. At most eight knights and eight first blockers.
function attackers(board,to,out) {
  let n=0;
  for(let i=0;i<8;i++) {
    const from=to+knight[i];
    if(!(from&0x88)&&board[from]?.type==='n') out[n++]=from;
    const d=rays[i];
    for(let s=to+d;!(s&0x88);s+=d) {
      const p=board[s];
      if(!p) continue;
      if(p.type==='q'||p.type===(i<4?'b':'r')||
        (s===to+d&&(p.type==='k'||(p.type==='p'&&i<4&&((d>0)===(p.color==='w')))))) out[n++]=s;
      break;
    }
  }
  return n;
}

// Here the side to move is hypothetical. This is a geometric concern,
// never a claim that the opponent has a legal move on the current turn.
function risk(b,from,color,buf) {
  const board=b._board,n=attackers(board,from,buf),cost=value[board[from].type];
  let enemy=Infinity,defended=false;
  for(let j=0;j<n;j++) {
    const p=board[buf[j]];
    if(p.color===color) defended=true;
    else enemy=Math.min(enemy,value[p.type]);
  }
  return enemy<cost||(!defended&&enemy!==Infinity);
}

// Only captures of the tracked piece (or recaptures of its taker).
// Choosing a queen maximizes promotion credit. All four promotions have
// identical occupancy, legality and vulnerability to a direct recapture.
function take(b,from,to,ep=false) {
  const {color,type:piece}=b._board[from];
  const captured=ep?'p':b._board[to].type;
  const promote=piece==='p'&&(to<8||to>=112);
  const flags=ep?EP:promote?CAPTURE|PROMOTION:CAPTURE;
  b._makeMove({from,to,piece,color,captured,flags,promotion:promote?'q':undefined});
  if(b._isKingAttacked(color)) {b._undoMove();return -1;}
  return value[captured]+(promote?8:0);
}

function recoup(b,to,buf) {
  const board=b._board;
  if(board[to].type==='k') return 0;
  const n=attackers(board,to,buf);
  let best=0;
  for(let j=0;j<n;j++) {
    const from=buf[j];
    if(board[from].color!==b._turn) continue;
    const amount=take(b,from,to);
    if(amount<0) continue;
    b._undoMove();
    best=Math.max(best,amount);
    if(to>=8&&to<112) break;
  }
  return best;
}

function safety(b,m,x) {
  const board=b._board,to=m.to,buf=x.attackers;
  const n=attackers(board,to,buf),piece=board[to].type;
  x.defended=x.attacked=x.lower=x.loose=x.loss=0;
  // An en passant reply lands behind the just-advanced pawn, and its
  // own recapture must be assessed on that different square.
  const ep=b._epSquare!==-1;
  for(let j=0;j<n+(ep?2:0);j++) {
    const special=j>=n,from=special?to+(j===n?-1:1):buf[j];
    if(special&&((from&0x88)||board[from]?.type!=='p'||board[from].color!==b._turn)) continue;
    const attacker=board[from];
    if(attacker.color!==b._turn) {x.defended=1;continue;}
    if(piece==='k') continue;
    const square=special?b._epSquare:to;
    const gross=take(b,from,square,special);
    if(gross<0) continue;
    const refund=recoup(b,square,x.recaps);
    b._undoMove();
    x.attacked=1;
    if(value[attacker.type]<value[piece]) x.lower=1;
    if(!refund) x.loose=1;
    x.loss=Math.max(x.loss,gross-refund);
  }
}

// Direct geometric attacks by the moved piece. Check is computed on the
// entire legal board afterwards, including discovered and castling checks.
function outgoing(board,to,color,x) {
  const type=board[to].type,slide=type==='r'||type==='b'||type==='q';
  const offsets=type==='p'?pawns[color]:dirs[type];
  let center=0,large=0,threat=0;
  for(let j=0;j<offsets.length;j++) {
    const d=offsets[j];
    for(let s=to+d;!(s&0x88);s+=d) {
      if(central[s]===6) center++;
      const p=board[s];
      if(p&&p.color!==color) {
        const cost=value[p.type];
        if(cost>=3) large++;
        if(p.type!=='k') threat=Math.max(threat,cost);
      }
      if(p||!slide) break;
    }
  }
  x.center=Math.min(center,2)/2;
  x.fork=Number(large>=2);
  x.threat=threat/9;
}

function option(b,m,x) {
  const {from,to,piece,color}=m;
  const pawn=piece==='p',minor=piece==='n'||piece==='b',queen=piece==='q',king=piece==='k';
  const castle=!!(m.flags&CASTLES),file=from&7;
  const fromRank=color==='w'?7-(from>>4):from>>4,toRank=color==='w'?7-(to>>4):to>>4;
  const gain=(value[m.captured]||0)+(m.promotion?value[m.promotion]-1:0);
  const delta=(central[to]-central[from])/6,repeat=x.own?.to===from;
  const rights=b._castling[color];
  if(x.source[from]<0) x.source[from]=Number(!king&&risk(b,from,color,x.attackers));
  b._makeMove(m);
  safety(b,m,x);
  outgoing(b._board,to,color,x);
  const check=b.isCheck(),forfeit=!castle&&rights!==b._castling[color];
  b._undoMove();
  return [
    +pawn,+minor,+queen,+(king&&!castle),+castle,+forfeit,
    +(minor&&fromRank===0&&toRank>0),queen?x.open:0,
    pawn&&(file<2||file>5)?x.open:0,repeat?x.open:0,+(repeat&&x.own.from===to),
    +(toRank<fromRank),delta,x.center,king?x.late*delta:0,+(pawn&&toRank>=5),
    +!!m.captured,(value[m.captured]||0)/9,+!!(m.captured&&x.prev?.captured&&to===x.prev.to),
    +!!m.promotion,+check,x.threat,x.fork,x.source[from],x.attacked,x.lower,x.defended,x.loose,
    +!!(m.captured&&x.attacked&&value[m.captured]===value[m.promotion||piece]),
    Math.max(-1,Math.min(1,(gain-x.loss)/9)),+!!(m.captured&&!x.attacked),x.loss===0?x.threat:0
  ];
}

export function choices(Chess,line,color) {
  assert(Array.isArray(line)&&(color==='w'||color==='b'));
  const b=new Chess(),rows=[];
  assert(b._board?.length===128&&b._epSquare===-1&&b.turn()==='w');
  const x={attackers:new Uint8Array(16),recaps:new Uint8Array(16),source:new Int8Array(128)};
  let phase=24;
  for(let ply=0;ply<line.length;ply++) {
    const legal=b._moves(),played=legal.findIndex(m=>uci(m)===line[ply]);
    assert(played>=0,'Illegal standard UCI history');
    const move=legal[played];
    if(b.turn()===color) {
      if(legal.length>1) {
        x.open=Math.max(0,1-(ply>>1)/10);
        x.late=Math.max(0,1-phase/24);
        x.source.fill(-1);
        const options=new Array(legal.length);
        for(let i=0;i<legal.length;i++) options[i]=option(b,legal[i],x);
        rows.push({ply,played,options});
      }
      x.own=move;
    }
    if(move.captured) phase-=weight[move.captured];
    if(move.promotion) phase+=weight[move.promotion];
    b._makeMove(move);
    x.prev=move;
  }
  return rows;
}
