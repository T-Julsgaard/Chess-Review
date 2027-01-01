// Authored synthetic histories and setups only, using the same maintained
// legal move generator as the study. No game files or engine inputs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {pinned} from '../E284-high-ratings/source.mjs';
import {Chess as current} from '../../../lib/chess.js';
const {Chess}=process.env.E346_CURRENT==='1'?{Chess:current}:await import(pinned('lib/chess.js'));
import {choices,names} from './choices.mjs';

const square=s=>'abcdefgh'[s&7]+(8-(s>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
const costs={p:1,n:3,b:3,r:5,q:9,k:100};
const credit=m=>(costs[m.captured]||0)+(m.promotion?costs[m.promotion]-1:0);
const feature=(row,name,index=row.played)=>row.options[index][names.indexOf(name)];
const words=line=>line.split(' ');
const last=(line,color)=>choices(Chess,words(line),color).at(-1);
const setup=fen=>class extends Chess {constructor(){super(fen);}};

// Independent, deliberately slower two-step reference. Generate *every*
// legal reply and recapture, including all underpromotions and en passant.
function reference(b,m) {
  const us=b.turn(),them=us==='w'?'b':'w';
  const source=square(m.from),target=square(m.to);
  const hit=b.attackers(source,them);
  const risk=m.piece!=='k'&&hit.length>0&&(!b.attackers(source,us).length||
    hit.some(s=>costs[b.get(s).type]<costs[m.piece]));
  b._makeMove(m);
  const check=b.isCheck(),defended=b.isAttacked(target,us);
  const takes=b._moves().filter(x=>x.captured&&(x.to===m.to||
    (x.piece==='p'&&x.to===b._epSquare&&Math.abs(x.to-m.to)===16)));
  let loss=0,loose=false;
  for(const x of takes) {
    b._makeMove(x);
    const replies=b._moves().filter(y=>y.to===x.to&&y.captured);
    const refund=Math.max(0,...replies.map(credit));
    if(!replies.length) loose=true;
    loss=Math.max(loss,credit(x)-refund);
    b._undoMove();
  }
  const lower=takes.some(r=>costs[r.piece]<costs[m.promotion||m.piece]);
  b._undoMove();
  return {check:+check,sourceRisk:+risk,defended:+defended,attacked:+!!takes.length,
    lower:+lower,loose:+loose,exchange:Math.max(-1,Math.min(1,(credit(m)-loss)/9)),
    freeCapture:+!!(m.captured&&!takes.length)};
}

function verify(C,line,color) {
  const b=new C(),rows=choices(C,line,color);
  let n=0,alternatives=0;
  for(const [ply,actual] of line.entries()) {
    const legal=b._moves(),index=legal.findIndex(m=>uci(m)===actual);
    assert(index>=0);
    if(b.turn()===color&&legal.length>1) {
      const row=rows[n++];
      assert.deepEqual(Object.keys(row),['ply','played','options']);
      assert.equal(row.ply,ply);
      assert.equal(row.played,index);
      assert.equal(row.options.length,legal.length);
      for(const [j,m] of legal.entries()) {
        const values=row.options[j];
        assert(Array.isArray(values)&&values.length===names.length);
        assert(values.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
        for(const [name,value] of Object.entries(reference(b,m))) {
          assert.equal(feature(row,name,j),value,ply+' '+uci(m)+' '+name);
        }
        alternatives++;
      }
    }
    b._makeMove(legal[index]);
  }
  assert.equal(rows.length,n);
  return {rows,alternatives};
}

test('ordered and bounded for every choice, independent of played move and future',()=>{
  assert.equal(names.length,32);
  assert.equal(new Set(names).size,names.length);
  assert(Object.isFrozen(names));
  const a=choices(Chess,['g1f3'],'w')[0];
  const b=choices(Chess,words('e2e4 e7e5 f1c4'),'w')[0];
  assert.equal(a.options.length,20);
  assert.deepEqual(a.options,b.options);
  assert.notEqual(a.played,b.played);
  assert.equal(feature(a,'develop'),1);
  assert.equal(feature(a,'centerControl'),1);
  assert.equal(feature(b,'pawn'),1);
  assert.deepEqual(choices(Chess,[],'b'),[]);
  assert.throws(()=>choices(Chess,['e2e5'],'b'));
  assert.throws(()=>choices(Chess,['g1f3'],'x'));
});

test('forced reply is omitted but updates the next position, repetition uses past only',()=>{
  const {rows}=verify(Chess,words('e2e4 f7f6 d1h5 g7g6 h5d1 g6g5'),'b');
  assert.deepEqual(rows.map(r=>r.ply),[1,5]);
  const queen=last('e2e4 f7f6 d1h5 g7g6 h5d1','w');
  assert(feature(queen,'openingQueen')>0&&feature(queen,'openingRepeat')>0);
  assert.equal(feature(queen,'reverse'),1);
  assert.equal(feature(queen,'retreat'),1);
});

test('captures, previous capture square, castling and voluntary rights loss',()=>{
  const line=words('e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1');
  const {rows}=verify(Chess,line,'w');
  const castle=rows.at(-1);
  assert.equal(feature(castle,'castle'),1);
  assert.equal(feature(castle,'forfeitCastle'),0);
  const rook=last('h2h4 a7a6 h1h3','w');
  assert.equal(feature(rook,'forfeitCastle'),1);
  const retake=last('e2e4 d7d5 e4d5 d8d5','b');
  assert.equal(feature(retake,'recapture'),1);
  assert.equal(feature(retake,'captureValue'),1/9);
  assert.equal(feature(retake,'freeCapture'),1);
});

test('en passant is evaluated on the correct landing square for both colors',()=>{
  for(const text of ['e2e4 a7a6 e4e5 d7d5 e5d6 c7d6','a2a3 e7e5 a3a4 e5e4 d2d4 e4d3 c2d3']) {
    const line=words(text);
    for(const c of ['w','b']) verify(Chess,line,c);
    const pushing=line.length===6?'b':'w';
    const rows=choices(Chess,line,pushing);
    const double=rows.find(r=>r.ply===line.length-3);
    assert.equal(feature(double,'attacked'),1);
    assert.equal(feature(double,'exchange'),0);
    assert.equal(feature(rows.at(-1),'recapture'),1);
  }
});

test('pins eliminate pseudo-captures and x-ray defenders are re-evaluated',()=>{
  const line=words('e2e4 d7d5 f1b5 c7c6 b5a4 e7e5 b2b4 d8h4 e4d5');
  const {rows}=verify(Chess,line,'w');
  assert.equal(feature(rows.at(-1),'attacked'),0);
  const pinned=setup('4k3/4n3/8/8/8/8/8/3QR1K1 w - - 0 1');
  const pin=verify(pinned,['d1d5'],'w').rows[0];
  assert.equal(feature(pin,'lower'),0);
  assert.equal(feature(pin,'attacked'),0);
  const xray=setup('3r2k1/8/8/8/3p4/8/8/3Q2K1 w - - 0 1');
  const x=verify(xray,['d1d4'],'w').rows[0];
  assert.equal(feature(x,'exchange'),-8/9);
  assert.equal(feature(x,'lower'),1);
  assert.equal(feature(x,'loose'),1);
});

test('promotion captures and all possible underpromotions retain their distinct option indices',()=>{
  const line=words('a2a4 h7h5 a4a5 h5h4 a5a6 h4h3 a6b7 h3g2 b7a8q g2h1n');
  for(const c of ['w','b']) {
    const {rows}=verify(Chess,line,c);
    const row=rows.at(-1);
    assert.equal(feature(row,'promotion'),1);
    assert.equal(feature(row,'captureValue'),5/9);
    assert(row.options.filter(x=>x[names.indexOf('promotion')]).length>=4);
  }
  const blackPromotes=setup('7k/8/8/8/8/8/1p6/2R1K3 w - - 0 1');
  const row=verify(blackPromotes,['c1a1'],'w').rows[0];
  assert.equal(feature(row,'exchange'),-1);
});

test('discovered check, direct fork and loss of material stay separate',()=>{
  const discovered=setup('4k3/8/8/8/4B3/8/8/4R1K1 w - - 0 1');
  const d=verify(discovered,['e4f5'],'w').rows[0];
  assert.equal(feature(d,'check'),1);
  assert.equal(feature(d,'threat'),0);
  const fork=setup('2q3k1/8/8/6N1/8/8/8/6K1 w - - 0 1');
  const f=verify(fork,['g5e6'],'w').rows[0];
  assert.equal(feature(f,'fork'),0);
  const direct=setup('3q3k/8/8/6N1/8/8/8/6K1 w - - 0 1');
  const r=verify(direct,['g5f7'],'w').rows[0];
  assert.equal(feature(r,'threat'),1);
  assert.equal(feature(r,'fork'),1);
  assert.equal(feature(r,'check'),1);
});

test('direct pressure and control match the legal library geometry after every candidate',()=>{
  const line=words('d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7');
  for(const color of ['w','b']) {
    const b=new Chess(),rows=choices(Chess,line,color);
    for(const [ply,actual] of line.entries()) {
      if(b.turn()===color) {
        const row=rows.find(r=>r.ply===ply);
        for(const [j,m] of b._moves().entries()) {
          b._makeMove(m);
          const to=square(m.to),controls=s=>b.attackers(s,color).includes(to);
          const center=['d4','e4','d5','e5'].filter(controls).length;
          const targets=b.board().flat().filter(p=>p&&p.color!==color&&controls(p.square));
          assert.equal(feature(row,'centerControl',j),Math.min(1,center/2));
          assert.equal(feature(row,'threat',j),Math.max(0,...targets.filter(p=>p.type!=='k').map(p=>costs[p.type]))/9);
          assert.equal(feature(row,'fork',j),Number(targets.filter(p=>costs[p.type]>=3).length>=2));
          b._undoMove();
        }
      }
      b.move(actual);
    }
  }
});

test('all legal choices on deterministic walks match full legal reply and recapture enumeration',()=>{
  let seed=346,n=0;
  for(let trial=0;trial<4;trial++) {
    const b=new Chess(),line=[];
    for(let i=0;i<60;i++) {
      const legal=b._moves();
      if(!legal.length) break;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const m=legal[Math.floor(seed*legal.length/4294967296)];
      line.push(uci(m));
      b._makeMove(m);
    }
    for(const c of ['w','b']) n+=verify(Chess,line,c).alternatives;
  }
  assert(n>5000);
});
