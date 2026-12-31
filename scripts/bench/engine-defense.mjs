// Independent synthetic controls for defensive opportunities. No game inputs.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Chess} from '../../lib/chess.js';
import {engineExpectedPoints} from '../../lib/public-scoring.js';
import {Engine,engineConfig} from '../../tools/calibration/engine.mjs';
import {exercises} from './engine-defense-compose.mjs';

// This bounded description sees the current diagram only. Absence of proof
// never becomes a claim that the move was an error, forced or uniquely best.
function describe(fen) {
  const b = new Chess(fen);
  const choices = b.moves({verbose:true}).map(move=>{
    const child = new Chess(move.after);
    const draws = child.isInsufficientMaterial();
    const mate = !draws && child.moves().find(san=>san.endsWith('#'));
    return {move:move.lan,kind:draws?'draw':mate?'mate':'unknown',reply:mate||null};
  });
  const count = kind=>choices.filter(c=>c.kind===kind).length;
  const draws=count('draw'),unknown=count('unknown'),mates=count('mate');
  for (const choice of choices) {
    choice.feedback='abstain';
    if (!draws || !mates || choice.kind==='unknown') continue;
    if (choice.kind==='mate') choice.feedback='missed draw';
    else if (draws>1) choice.feedback='one of several draws';
    else if (unknown) choice.feedback='draw confirmed';
    else choice.feedback='only save';
  }
  return {choices,draws,unknown,mates};
}

// Separate legal replay check for the unavoidable-loss controls. Black has
// no remaining piece. White's next move must give Black at least one reply,
// and every such reply must leave a legal mate in one.
function forcedInTwo(board) {
  for (const move of board.moves({verbose:true})) {
    board.move(move);
    const replies=board.moves({verbose:true});
    const wins=replies.length && replies.every(reply=>{
      board.move(reply);
      const finish=board.moves({verbose:true}).find(m=>m.san.endsWith('#'));
      if (finish) {
        board.move(finish);
        assert(board.isCheckmate());
        board.undo();
      }
      board.undo();
      return !!finish;
    });
    board.undo();
    if (wins) return true;
  }
  return false;
}

function prove(row) {
  const b=new Chess(row.fen);
  const wk=b.board().flat().find(p=>p?.color==='w' && p.type==='k').square;
  assert(!b.isGameOver() && !b.isAttacked(wk,'b') && b.turn()==='b');
  const {choices,draws,unknown,mates}=describe(row.fen);
  assert(mates>=1 && choices.length>=2);
  if (row.group==='lost') assert(!draws && unknown>0);
  if (row.group==='equivalent') assert.equal(draws,2);
  if (row.group==='partial') assert(draws===1 && unknown>0);
  if (row.group==='unique') assert(draws===1 && !unknown && b.isCheck());
  const captures=[];
  for (const c of choices) {
    const move=b.move(c.move);
    if (c.kind==='draw') {
      captures.push(move.piece);
      assert.equal(move.captured,'r');
      assert(b.isInsufficientMaterial());
      assert.equal(c.feedback,{equivalent:'one of several draws',unique:'only save',partial:'draw confirmed'}[row.group]);
    } else if (c.kind==='mate') {
      b.move(c.reply);
      assert(b.isCheckmate());
      b.undo();
      assert.equal(c.feedback,row.group==='lost'?'abstain':'missed draw');
    } else {
      assert(!b.isGameOver() && !b.moves().some(san=>san.endsWith('#')));
      if (row.group==='lost') assert(forcedInTwo(b));
      assert.equal(c.feedback,'abstain');
    }
    b.undo();
  }
  if (row.group==='equivalent') assert.deepEqual(captures.sort(),['k',row.piece].sort());
  assert.equal(b.fen(),row.fen);
  return {...row,choices};
}

const groups=['equivalent','unique','partial','lost'];
const rows=exercises().map(prove);
assert.equal(new Set(rows.map(r=>r.fen)).size,rows.length);
assert.deepEqual(groups.map(g=>rows.filter(r=>r.group===g).length),[50,62,24,59]);
assert(describe(new Chess().fen()).choices.every(c=>c.feedback==='abstain'));
for (const group of groups) {
  const subset=rows.filter(r=>r.group===group);
  const all=subset.flatMap(r=>r.choices);
  const counts=Object.fromEntries(['draw','mate','unknown'].map(k=>[k,all.filter(c=>c.kind===k).length]));
  console.log(JSON.stringify({group,roots:subset.length,counts,example:subset[0]}));
}
if (process.argv.includes('--fixtures')) console.log(JSON.stringify(rows));

async function measure(file,budget,hash) {
  const config=await engineConfig(file,budget);
  config.options.Hash=hash;
  const engine=new Engine(file);
  const exit=once(engine.child,'exit');
  let searches=0,recoveries=0;
  async function search(row,move) {
    searches++;
    engine.send('ucinewgame');
    engine.send('setoption name Clear Hash');
    engine.send('isready');
    await engine.until(l=>l==='readyok',10000);
    engine.send('position fen '+row.fen);
    engine.send('go '+budget.kind+' '+budget.value+(move?' searchmoves '+move:''));
    const lines=await engine.until(l=>l.startsWith('bestmove '),10000);
    const choice=lines.at(-1).split(' ')[1];
    assert(row.choices.some(c=>c.move===choice));
    if (move) assert.equal(choice,move);
    const info=lines.filter(l=>/^info .* score /.test(l) && !/\b(lowerbound|upperbound)\b/.test(l) && l.includes(' pv ')).at(-1);
    assert(info,'Missing exact score');
    if (info.split(' pv ')[1].split(' ')[0]!==choice) {
      assert(!move,'Restricted PV differs');
      recoveries++;
      return search(row,choice);
    }
    const [,type,value]=info.match(/ score (mate|cp) (-?\d+)/);
    const wdl=info.match(/ wdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
    assert(wdl && wdl.reduce((s,n)=>s+n,0)===1000);
    const score={[type]:Number(value),wdl};
    return {choice,score,ep:engineExpectedPoints(score)};
  }
  const details=[];
  let review,primary;
  try {
    await engine.init(config);
    for (const row of rows) {
      const best=await search(row);
      const measured=[];
      for (const c of row.choices) {
        // Skip moves without independent outcome evidence. All moves on
        // lost boards were resolved by the separate deeper proof.
        if (row.group!=='lost' && c.kind==='unknown') continue;
        const played=best.choice===c.move?best:await search(row,c.move);
        const kind=c.kind==='unknown'?'mate2':c.kind;
        measured.push({...played,kind,loss:Math.max(0,best.ep-played.ep)});
      }
      details.push({fen:row.fen,group:row.group,best,measured});
    }
    primary={searches,recoveries};
    if (config.majorVersion===19 && process.argv.includes('--review')) {
      const {verifyReview}=await import('./engine-defense-review.mjs');
      review=await verifyReview(engine.identity,config,search,rows,details);
      review.searches=searches-primary.searches;
      review.recoveries=recoveries-primary.recoveries;
    }
  } finally {engine.close();await exit;}

  const subset=group=>details.filter(d=>d.group===group);
  const options=(row,kind)=>row.measured.filter(m=>m.kind===kind);
  const range=a=>[Math.min(...a),Math.max(...a)];
  const saved=details.filter(d=>d.group!=='lost');
  const draws=saved.flatMap(d=>options(d,'draw'));
  const missed=saved.flatMap(d=>options(d,'mate'));
  const pairs=subset('equivalent').map(d=>options(d,'draw'));
  const lost=subset('lost');
  const topKinds=groups.map(group=>{
    const data=subset(group);
    const picked=kind=>data.filter(r=>options(r,kind).some(m=>m.choice===r.best.choice)).length;
    return {group,draw:picked('draw'),mate:picked('mate'),mate2:picked('mate2'),
      unresolved:data.filter(r=>!r.measured.some(m=>m.choice===r.best.choice)).length};
  });
  const result={
    version:config.majorVersion,budget,hash,...primary,review,topKinds,
    draws:draws.length,
    drawExpectedRange:range(draws.map(d=>d.ep)),
    exactDraws:draws.filter(d=>d.ep===.5).length,
    drawsPenalized:draws.filter(d=>d.loss>0).length,
    drawLossRange:range(draws.map(d=>d.loss)),
    equalPairs:pairs.filter(([a,b])=>a.ep===b.ep).length,
    bothFullCredit:pairs.filter(([a,b])=>!a.loss && !b.loss).length,
    bothBetterThanMate:saved.filter(r=>options(r,'draw').every(d=>
      options(r,'mate').every(m=>d.loss<m.loss))).length,
    missed:missed.length,
    missedLossRange:range(missed.map(m=>m.loss)),
    missedExactMate:missed.filter(m=>m.score.mate===-1).length,
    lostTied:lost.filter(d=>d.measured.every(m=>m.ep===d.measured[0].ep)).length,
    lostAllZero:lost.filter(d=>d.measured.every(m=>m.ep===0)).length,
    lostAllDistances:lost.filter(d=>d.measured.every(m=>m.score.mate===(m.kind==='mate'?-1:-2))).length,
  };
  console.log(JSON.stringify(result));
  if (process.argv.includes('--detail')) console.log(JSON.stringify(details));
}

if (!process.argv.includes('--prove-only')) {
  await measure('engine/stockfish-19-lite-single.js',{kind:'nodes',value:20000},32);
  if (process.argv.includes('--both')) await measure('engine/stockfish-nnue.js',{kind:'depth',value:16},16);
}
