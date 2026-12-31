// The only chess inputs are the following invented legal prefixes. The
// non-top control in each is a move allowing an immediate recapture.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Chess} from '../../lib/chess.js';

export const revision = '9d3ada83f55ce381beedb3e45d9661e5c6cbf2cb';
export const repetitions = 12;
export const budgets = [20000,200000];
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const positions = [
  ["clay","e4 c6 d4 d5 e5 Bf5 Nf3 e6 a3 h6 Bd3 Bxd3","Bxh6"],
  ["slate","e4 e6 d4 d5 exd5 exd5 Bd3 Bd6 Nf3 Nf6 O-O O-O h3 c6 Bg5 h6 Bxf6","Bh2+"],
  ["linen","e4 e5 Nf3 Nc6 Bc4 Nf6 d3 h6 O-O Be7 Nc3 d6 h3 O-O Be3 Be6 a3 Bxc4","Bxh6"],
  ["copper","d4 d5 Nf3 Nf6 e3 e6 Bd3 c5 b3 Nc6 Bb2 cxd4 exd4 Bd6 O-O O-O Ne5 Bxe5 dxe5","Nxe5"],
  ["stone","Nf3 d5 d4 Nf6 c4 e6 e3 c5 Nc3 cxd4 exd4 Be7 Bd3 O-O O-O Nc6 h3 Nb4 Ne5 Nxd3","Nxf7"],
  ["plum","d4 e6 c4 d5 Nf3 Nf6 g3 Be7 Bg2 O-O O-O b6 cxd5 exd5 Nc3 c5 dxc5 bxc5 Ne5 Bb7 Nxd5","Ne4"],
  ["reed","e4 e5 Nf3 d6 Bc4 h6 d3 Nf6 Nc3 c6 h3 Be7 O-O O-O Re1 b5 Bb3 a5 a4 b4 Ne2 d5 exd5 cxd5 Nxe5 Bd6","Bxd5"],
  ["dune","d4 d5 c4 c6 Nf3 Nf6 e3 e6 a3 Nbd7 Nc3 Bd6 Bd3 O-O O-O Re8 h3 e5 cxd5 cxd5 dxe5 Nxe5 Nxe5","Bxh3"],
];
export const candidates = positions.map(([id,prefix,offer]) => {
  const chess = new Chess(), initialFen = chess.fen();
  const moves = prefix.split(' ').map(m => chess.move(m,{strict:true}).lan);
  const side = chess.turn(), fen = chess.fen();
  const target = chess.move(offer,{strict:true});
  assert.ok(chess.moves({verbose:true}).some(m=>m.captured && m.to === target.to));
  return {id,side,history:{initialFen,moves},fen,played:target.lan};
});

export function schedule(phase,probe) {
  if (phase === 'probe') return candidates.map(c=>({...c,kind:'offer',repeat:-1,order:budgets}));
  assert.equal(phase,'measure');
  assert.equal(probe.revision,revision);
  assert.equal(probe.inputs,digest(JSON.stringify(candidates)));
  const selected = select(probe.roots);
  assert.deepEqual(selected,probe.selected);
  const rows = [];
  for (let r=-1; r<repetitions; r++) {
    // One excluded warmup block of each type, then rotate roots and balance
    // both budget orders within each root and played-move choice.
    const count = r < 0 ? 1 : selected.length;
    for (let j=0; j<count; j++) {
      const i = r < 0 ? 0 : (r+j)%count, {id,best} = selected[i];
      const root = candidates.find(c=>c.id === id);
      for (const kind of (r+i)%2 ? ['offer','top'] : ['top','offer']) {
        const reverse = (Math.floor(r/2)+i+(kind==='offer'?1:0))%2;
        rows.push({...root,repeat:r,kind,best,played:kind === 'top' ? best : root.played,
          order:reverse ? [...budgets].reverse() : budgets});
      }
    }
  }
  return rows;
}

// Selection is fixed before measurements. Each side supplies the first two
// roots whose top move is stable, whose alternate is off-top, and whose
// searches all finished normally without a mate, retry or early node exit.
export function select(roots) {
  assert.deepEqual(roots.map(row=>row.id),candidates.map(c=>c.id));
  const result = [], counts = {w:0,b:0};
  for (const [i,{id,passes}] of roots.entries()) {
    const {side,played} = candidates[i], best = passes[0].bestmove;
    assert.deepEqual(passes.map(p=>p.budget),budgets);
    const stable = passes.every(p=>p.bestmove === best && best !== played &&
      p.queries.length === 2 && !p.exactRecovery &&
      p.queries.every(q=>q.score?.cp != null && q.nodes >= 0.9*p.budget));
    if (stable && counts[side]<2) {
      counts[side]++;
      result.push({id,best,played,side});
    }
  }
  assert.deepEqual(counts,{w:2,b:2},'Insufficient stable roots. Do not start timings.');
  return result;
}

export function verifyStartup(event,phase) {
  assert.equal(event.type,'ready');
  assert.match(event.identity,/^Stockfish 19\b/);
  const lines=event.trace;
  assert.ok(lines.includes('<id name ' + event.identity));
  for (const name of ['Hash','Skill Level','MultiPV','UCI_LimitStrength','UCI_ShowWDL','UCI_Chess960','Clear Hash']) {
    assert.ok(lines.some(line => line.startsWith('<option name '+name+' type ')),name);
  }
  assert.deepEqual(lines.filter(line=>line.startsWith('>')),
    ['>uci','>isready','>setoption name Hash value 32','>setoption name Skill Level value 20','>setoption name MultiPV value 1']);
  assert.ok(lines.includes('<readyok'));
  if (phase === 'probe') assert.equal(event.handshakeMs,null);
  else assert.ok(Number.isFinite(event.handshakeMs) && event.handshakeMs>0);
}

function parseAttempt(lines) {
  assert.ok(lines.some(l=>l === '<readyok'));
  const info = lines.filter(l=>l.startsWith('<info ') && l.includes(' score '));
  const exact = info.filter(l=>!/\b(?:lowerbound|upperbound)\b/.test(l) && l.includes(' pv ')).at(-1);
  assert.ok(exact,'Missing completed PV');
  const [,kind,value] = exact.match(/\bscore (cp|mate) (-?\d+)/);
  const wdl = exact.match(/\bwdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
  assert.ok(kind === 'mate' || wdl?.reduce((a,b)=>a+b,0) === 1000);
  const score = {[kind]:Number(value),...(wdl?{wdl}:{})};
  const nodes = Math.max(...info.map(l=>Number(l.match(/\bnodes (\d+)/)?.[1] || 0)));
  const depth = Number(exact.match(/\bdepth (\d+)/)[1]);
  const pv = exact.split(' pv ')[1].trim();
  assert.ok(nodes > 0 && depth > 0);
  const best = lines.filter(l=>l.startsWith('<bestmove '));
  assert.equal(best.length,1);
  const bestmove = best[0].split(/\s+/)[1];
  return {bestmove,score,nodes,depth,pv};
}

export function verifyPass(block,pass,phase) {
  const {budget,bestmove,score,playedScore,exactRecovery,elapsedMs,trace}=pass;
  const {history,fen,played} = block;
  if (phase === 'probe') assert.equal(elapsedMs,null);
  else assert.ok(Number.isFinite(elapsedMs) && elapsedMs>0);
  assert.ok(budgets.includes(budget));
  if (block.best) assert.equal(bestmove,block.best,'Top move changed after probe');
  const legal = new Chess(fen).moves({verbose:true}).map(m=>m.lan);
  assert.ok(legal.includes(played) && legal.includes(bestmove));
  const restrictions = [null,...(exactRecovery?[bestmove]:[]),...(bestmove===played?[]:[played])];
  const options = ['UCI_ShowWDL value true','UCI_LimitStrength value false','UCI_Chess960 value false',
    'Hash value 32','Skill Level value 20'].map(s=>'>setoption name '+s);
  const historyLine = '>position fen '+history.initialFen+' moves '+history.moves.join(' ');
  const expected = restrictions.flatMap(move=>['>ucinewgame','>setoption name Clear Hash','>isready',
    historyLine,'>go nodes '+budget+(move?' searchmoves '+move:'')]);
  assert.deepEqual(trace.filter(l=>l.startsWith('>')),[...options,...expected]);
  assert.ok(!trace.some(l=>/^<(?:Unknown command|No such option|.*[Ee]rror)/.test(l)));
  const starts = trace.flatMap((l,i)=>l === '>ucinewgame' ? [i] : []);
  const queries = restrictions.map((restriction,i) => {
    const lines = trace.slice(starts[i],starts[i+1]);
    assert.ok(lines.indexOf('<readyok') > lines.indexOf('>isready') && lines.indexOf('<readyok') < lines.indexOf(historyLine));
    const query = parseAttempt(lines);
    assert.equal(query.bestmove,restriction || bestmove);
    const matches = query.pv.split(' ')[0] === query.bestmove;
    assert.equal(matches,!(i===0 && exactRecovery));
    if (matches) assert.deepEqual(query.score,restriction === played && played !== bestmove ? playedScore : score);
    return {restriction,...query};
  });
  if (bestmove===played) assert.deepEqual(score,playedScore);
  return {budget,bestmove,exactRecovery,queries};
}
