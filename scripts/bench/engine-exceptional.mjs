// Synthetic exercises only. Reprove every composition before starting either engine.
// Rows encode start placement, two legal lead-in plies, solution, error and optional slower win.
// No tablebases, game records, fitted models or human peer observations.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Chess, SQUARES} from '../../lib/chess.js';
import {Engine, engineConfig} from '../../tools/calibration/engine.mjs';
import {engineExpectedPoints, ratingGameQuality, contextualRating} from '../../lib/public-scoring.js';

const fixtures = {
  fork: `
k7/8/1nK5/8/8/5Q2/8/8 b6c4 f3b3 c4a5 c4e3
3n4/1k6/3K4/8/8/Q7/8/8 b7c8 a3a5 d8b7 d8e6
k7/2KQ1n2/8/8/8/8/8/8 f7d6 d7g7 d6e8 d6f7
3n3Q/k1K5/8/8/8/8/8/8 a7a8 h8d4 d8e6 d8f7
2K5/k7/2n5/8/4Q3/8/8/8 a7a8 e4f5 c6e7 c6d8
1k6/8/2K5/8/8/4Q3/2n5/8 b8a8 e3b3 c2d4 c2a3
3k4/8/3Kn3/8/8/8/8/Q7 e6c7 a1a3 c7b5 c7a8
k4n2/8/2K5/8/8/8/4Q3/8 f8e6 e2b5 e6d4 e6c7
1k3n2/8/1K6/8/8/8/8/Q7 b8c8 a1e5 f8d7 f8h7
k1K5/8/8/8/3Q4/8/3n4/8 d2c4 d4d7 c4b6 c4e5
1k6/5Q2/8/1Kn5/8/8/8/8 c5e6 b5c6 e6d8 e6f8
1k6/8/1K2n3/8/7Q/8/8/8 e6c5 h4f6 c5d7 c5a6
4k3/8/3K4/8/8/4n2Q/8/8 e3g2 d6e6 g2f4 g2e3
k7/8/K7/4n3/8/8/1Q6/8 e5d7 b2b3 d7c5 d7f8
k7/4n3/K7/8/8/8/1Q6/8 e7d5 b2a2 d5b4 d5f4
5k2/8/1n3K2/3Q4/8/8/8/8 f8e8 d5c5 b6d7 b6a8`,
  minor: `
1k6/8/1K1n4/2Q5/8/8/8/8 c5g1 d6e8 g1g8 g1g7
3k4/3n4/2K5/8/8/7Q/8/8 h3h7 d7b6 h7f7 h7d7
3k4/8/2K5/1Q6/8/2n5/8/8 b5b3 c3a4 b3f7 b3b6
8/4k3/2K5/7n/2Q5/8/8/8 c4a4 e7d8 c6d6 a4f4
k7/2Q5/4n3/1K6/8/8/8/8 b5c6 e6c5 c7b6 c7d7
8/1k1KQ3/8/8/5n2/8/8/8 e7h7 b7b8 d7c6 h7h5
k7/8/1K4n1/8/8/8/8/1Q6 b1b3 g6e7 b6a6 b3d5
4k3/8/6K1/2n5/8/3Q4/8/8 d3d6 c5a6 g6f6 d6c7
2k2n1Q/8/3K4/8/8/8/8/8 h8h5 c8d8 h5f7 h5g6
2k5/2n5/1K6/8/8/8/8/Q7 a1g7 c7e6 g7e7 g7f8
1k6/8/K3n3/8/Q7/8/8/8 a4c4 e6f8 c4c6 c4e6
5k2/5n2/5K2/8/8/8/1Q6/8 b2c1 f8e8 c1c7 c1g5
2k5/4K3/7n/Q7/8/8/8/8 a5a7 h6g4 e7d6 a7e3
2k5/8/1K6/8/8/n5Q1/8/8 g3d6 a3b5 d6e7 d6c7
1kn5/8/4Q3/1K6/8/8/8/8 b5a6 c8a7 e6d7 e6c8
4k3/2K5/2n5/8/3Q4/8/8/8 d4g7 c6b8 c7d6 g7d7`,
  mate2: `
8/2K2k2/7Q/8/8/8/8/8 c7c6 f7e8 h6g7 h6f8 h6h7
2k5/4Q3/3K4/8/8/8/8/8 e7g7 c8b8 d6c6 g7b7 g7h7
1k6/8/K7/7Q/8/8/8/8 h5h7 b8c8 h7e7 h7d7 h7f7
k7/4Q3/3K4/8/8/8/8/8 e7f7 a8b8 d6c6 f7b7 f7g7
2k5/8/3K4/8/8/8/1Q6/8 b2a2 c8b8 d6c6 a2a7 a2b3
1k6/4QK2/8/8/8/8/8/8 f7e6 b8c8 e7a7 e7d8 e6d5
8/3k4/K7/8/8/2Q5/8/8 c3f6 d7c8 f6e7 f6d8 f6f7
8/1k2K3/8/Q7/8/8/8/8 e7d7 b7b8 d7c6 a5a7 a5b5
8/1k1KQ3/8/8/8/8/8/8 e7a3 b7b8 d7c6 a3a7 a3b4
3k4/5K1Q/8/8/8/8/8/8 f7e6 d8c8 h7a7 h7c7 e6d5
3k4/8/4K2Q/8/8/8/8/8 h6g7 d8c8 g7a7 g7c7 e6d5
7Q/1k6/3K4/8/8/8/8/8 h8a1 b7b8 d6c6 a1a7 a1b2
4k3/8/1K6/5Q2/8/8/8/8 f5h7 e8d8 h7f7 h7e7 h7g7
3k4/8/K7/8/8/4Q3/8/8 e3a7 d8c8 a7e7 a7b8 a7f7
3k4/1K4Q1/8/8/8/8/8/8 b7c6 d8e8 c6d6 g7f8 g7h7
3k4/8/K6Q/8/8/8/8/8 h6g7 d8c8 g7e7 g7d7 g7f7`,
  mate3: `
8/5k2/2K5/8/4Q3/8/8/8 e4h4 f7e8 h4h7 h4e7
4k3/8/K7/8/6Q1/8/8/8 a6b6 e8d8 g4g7 g4d7
2K2k2/8/6Q1/8/8/8/8/8 g6h7 f8e8 c8c7 h7f7
8/3k4/K7/8/2Q5/8/8/8 c4f4 d7c8 f4f7 f4c7
8/1K1k4/5Q2/8/8/8/8/8 f6g6 d7d8 g6g7 g6e8
8/4k1K1/8/8/8/8/8/6Q1 g1b6 e7e8 b6b7 b6d8
3k4/K7/8/8/Q7/8/8/8 a4f4 d8c8 f4f7 f4c7
3k4/8/K7/8/8/7Q/8/8 h3b3 d8c8 b3f7 b3b8
2k2K2/8/8/8/3Q4/8/8/8 d4a7 c8d8 f8f7 a7c7
5k2/2K5/8/6Q1/8/8/8/8 g5h4 f8e8 h4h7 h4e7
8/3k1K2/1Q6/8/8/8/8/8 b6a6 d7d8 a6a7 a6c8
4k3/6Q1/1K6/8/8/8/8/8 g7c3 e8d8 c3g7 c3c8
3k4/1K3Q2/8/8/8/8/8/8 b7a8 d8c8 a8a7 f7d7
3k2K1/8/8/8/1Q6/8/8/8 b4b7 d8e8 g8g7 b7d7
2k5/8/5K2/8/8/8/8/Q7 a1a4 c8d8 a4a7 a4d7
4k3/8/K7/8/6Q1/8/8/8 a6b7 e8d8 g4g7 g4d7`
};

// Private chess.js moves skip SAN formatting inside the bounded proof.
// No castling rights, pawns or ambiguous promotions occur in these exercises.
const square = s => SQUARES[(s >> 4) * 8 + s % 8];
const lan = m => square(m.from) + square(m.to);
function after(b, m, test) {
  b._makeMove(m);
  try { return test(); }
  finally { b._undoMove(); }
}
function whiteMates(b, plies) {
  if (!plies) return b.turn() === 'b' && b.isCheckmate();
  const moves = b._moves();
  if (!moves.length) return b.turn() === 'b' && b.isCheck();
  const branch = m => after(b,m,()=>whiteMates(b,plies-1));
  return b.turn() === 'w' ? moves.some(branch) : moves.every(branch);
}

function prove(group, row) {
  const [placement, lead1, lead2, correct, error, slower] = row.split(' ');
  const defending = group === 'fork';
  const start = placement + (defending ? ' b' : ' w') + ' - - 0 1';
  const b = new Chess(start);
  assert(!b.isCheck());
  assert(!b.isAttacked(SQUARES.find(s=>b.get(s)?.type==='k' && b.get(s).color===(defending?'w':'b')), b.turn()));
  b.move(lead1);
  b.move(lead2);
  assert(!b.isGameOver() && !b.isCheck());
  const fen = b.fen();
  const legal = b.moves({verbose:true}).map(m=>m.lan);
  assert(legal.length>=4 && correct!==error);
  assert.deepEqual(legal.slice().sort(), b._moves().map(lan).sort());
  if (defending) {
    // All replies to the knight check allow capture of the queen into dead material.
    const save = b.move(correct);
    assert(save.piece==='n' && !save.captured && b.isCheck() && !b.isGameOver());
    for (const reply of b.moves({verbose:true})) {
      b.move(reply);
      const capture = b.moves({verbose:true}).find(m=>m.piece==='n' && m.captured==='q');
      assert(capture && !b.isCheckmate());
      b.move(capture);
      assert(b.isInsufficientMaterial());
      b.undo();
      b.undo();
    }
    b.undo();
    const blunder = b.move(error);
    assert(blunder.piece==='n' && !blunder.captured && !b.isCheck() && whiteMates(b,1));
    b.undo();
  } else {
    const plies = group === 'mate3' ? 5 : 3;
    assert(!whiteMates(b, plies-2));
    const solutions = b._moves().filter(m=>after(b,m,()=>whiteMates(b,plies-1))).map(lan);
    assert.deepEqual(solutions,[correct]);
    const move = b.move(correct);
    assert(!move.captured && !b.isCheck());
    b.undo();
    if (group === 'mate2') {
      assert(slower && slower!==correct);
      b.move(slower);
      assert(whiteMates(b,4) && !whiteMates(b,2));
      b.undo();
    } else assert(!slower);
    const blunder = b.move(error);
    assert(blunder.piece==='q' && !blunder.captured);
    const capture = b.moves({verbose:true}).find(m=>m.captured==='q' && m.piece===(group==='minor'?'n':'k'));
    assert(capture);
    b.move(capture);
    assert(b.isInsufficientMaterial());
    b.undo();
    b.undo();
  }
  assert.equal(b.fen(),fen);
  return {start, lead:[lead1,lead2], legal, correct, error, slower, fen};
}

const sets = Object.entries(fixtures).map(([group,text])=>{
  const rows = text.trim().split('\n').map(line=>prove(group,line.trim()));
  assert.equal(rows.length,16);
  return {group,rows};
});
const all = sets.flatMap(s=>s.rows);
assert.equal(new Set(all.map(r=>r.fen)).size,all.length);
console.log('Verified '+all.length+' legal decisions including every lead-in and proof.');

async function search(engine, budget, row, move) {
  engine.send('ucinewgame');
  engine.send('setoption name Clear Hash');
  engine.send('isready');
  await engine.until(l=>l==='readyok',10000);
  engine.send('position fen '+row.start+' moves '+row.lead.join(' '));
  engine.send('go '+budget.kind+' '+budget.value+(move?' searchmoves '+move:''));
  const lines = await engine.until(l=>l.startsWith('bestmove '),10000);
  const choice = lines.at(-1).split(' ')[1];
  assert(row.legal.includes(choice));
  if (move) assert.equal(choice, move);
  const info = lines.filter(l=>/^info .* score /.test(l) && !/\b(lowerbound|upperbound)\b/.test(l) && l.includes(' pv ')).at(-1);
  assert(info, 'Missing exact score');
  if (info.split(' pv ')[1].split(' ')[0] !== choice) {
    assert(!move, 'Restricted PV differs');
    return {...await search(engine,budget,row,choice), recovery:true};
  }
  const [,type,value] = info.match(/ score (mate|cp) (-?\d+)/);
  const wdl = info.match(/ wdl (\d+) (\d+) (\d+)/)?.slice(1).map(Number);
  assert(wdl && wdl.reduce((s,n)=>s+n,0)===1000);
  const score = {[type]:Number(value),wdl};
  return {choice,score,units:Math.round(2000*engineExpectedPoints(score))};
}

async function measure(file, budget, hash) {
  const cfg = await engineConfig(file,budget);
  cfg.options.Hash = hash;
  const engine = new Engine(file);
  const exit = once(engine.child,'exit');
  const results = [];
  try {
    await engine.init(cfg);
    for (const {group,rows} of sets) {
      const decisions = [];
      for (const row of rows) {
        const best = await search(engine,budget,row);
        const decision = {best};
        for (const key of ['correct','error','slower']) {
          if (!row[key]) continue;
          const played = best.choice===row[key] ? best : await search(engine,budget,row,row[key]);
          decision[key] = {...played,loss:Math.max(0,best.units-played.units)};
        }
        decisions.push(decision);
      }
      results.push({group,decisions});
    }
  } finally {
    engine.close();
    await exit;
  }
  return {engine:cfg.majorVersion, budget, hash, results};
}

// Display sensitivity only. Compression follows E313's published description.
// All p values here describe equal-weight synthetic masks or an explicit grid.
const round50 = x => 50*Math.round(Math.max(0,Math.min(5000,x))/50);
function displays(p, account=1500) {
  const d = 400*Math.log10(p/(1-p));
  const smaller = Math.sign(d)*Math.min(Math.abs(d),25+Math.abs(d)/2);
  return [round50(account+d),round50(account+smaller)];
}
function grid() {
  const peers = Array.from({length:64},(_,i)=>({rating:1500,weight:1,quality:i}));
  for (const quality of [0,1,31.5,62,63]) {
    const value = contextualRating(1500,quality,16,{bandwidth:200,peers});
    assert.equal(value.percentile,(quality+1)/65);
    assert.equal(round50(value.rating), displays(value.percentile)[0]);
  }
  return [900,1500,2250].map(account=>{
    const pairs = Array.from({length:99},(_,i)=>displays((i+1)/100,account));
    const selected = [1,5,10,50,90,92,94,95,99].map(p=>[p,...pairs[p-1]]);
    return {account,unique:[0,1].map(i=>new Set(pairs.map(r=>r[i])).size),selected};
  });
}
function masks(decisions, scenario='uniform') {
  // Compare integer sums to avoid artificial midrank differences from floating point.
  const n = decisions.length, count = 2**n;
  assert.equal(n,16);
  const totals = new Int32Array(count);
  const hits = new Uint8Array(count);
  const sizes = new Int32Array(n+1);
  const histogram = new Map();
  for (let mask=0;mask<count;mask++) {
    for (let i=0;i<n;i++) totals[mask]+=decisions[i][(mask>>i)&1?'correct':'error'].loss;
    hits[mask] = hits[mask>>1]+(mask&1);
    sizes[hits[mask]]++;
  }
  // Equal mass per answer pattern, equal mass per count, or independent 7/8 success.
  const weights = Array.from(sizes,(size,k)=>scenario==='uniform'?1:scenario==='counts'?1/size:7**k);
  const mass = weights.reduce((s,w,k)=>s+w*sizes[k],0);
  const support = mass**2/weights.reduce((s,w,k)=>s+w**2*sizes[k],0);
  assert(support>=20);
  for (let mask=0;mask<count;mask++) {
    histogram.set(totals[mask],(histogram.get(totals[mask])||0)+weights[hits[mask]]);
  }
  let worse = 0;
  const ranks = new Map();
  for (const loss of [...histogram.keys()].sort((a,b)=>b-a)) {
    const ties = histogram.get(loss);
    const p = ((worse+.5*ties)*support/mass+.5)/(support+1);
    ranks.set(loss,{p,pair:displays(p)});
    worse += ties;
  }
  assert(Math.abs(worse/mass-1)<1e-10);
  const comparisons = {total:0,lossTies:0,reversed:0,displayTies:[0,0],displayReversed:[0,0],
    high:0,highTies:[0,0]};
  for (let mask=0;mask<count;mask++) {
    const before = totals[mask], a = ranks.get(before);
    for (let i=0;i<n;i++) {
      if ((mask>>i)&1) continue;
      const after = totals[mask|(1<<i)], b = ranks.get(after);
      comparisons.total++;
      comparisons.lossTies+=Number(after===before);
      comparisons.reversed+=Number(after>before);
      comparisons.high+=Number(b.p>=.9);
      for (const k of [0,1]) {
        comparisons.displayTies[k]+=Number(a.pair[k]===b.pair[k]);
        comparisons.highTies[k]+=Number(b.p>=.9 && a.pair[k]===b.pair[k]);
        comparisons.displayReversed[k]+=Number(a.pair[k]>b.pair[k]);
      }
    }
  }
  assert.equal(comparisons.total,n*count/2);
  const profiles = [0,1,2,4,8,12,14,15,16].map(k=>{
    const loss = totals[(1<<k)-1];
    const quality = ratingGameQuality(decisions.map((d,i)=>({eligible:true,loss:d[i<k?'correct':'error'].loss/2000})));
    assert(Math.abs(100*(1-loss/(2000*n))-quality)<1e-8);
    const {p,pair} = ranks.get(loss);
    return [k,+quality.toFixed(5),+p.toFixed(7),...pair];
  });
  // Check the weighted example against the public implementation, with all
  // masks represented explicitly and no observed game or player information.
  if (scenario==='counts') {
    const quality = loss=>100*(1-loss/(2000*n));
    const peers = Array.from(totals,(loss,i)=>({rating:1500,weight:weights[hits[i]],quality:quality(loss)}));
    for (const k of [14,15]) {
      const loss = totals[(1<<k)-1];
      const result = contextualRating(1500,quality(loss),n,{bandwidth:200,peers});
      assert(Math.abs(result.percentile-ranks.get(loss).p)<1e-9);
      assert(Math.abs(result.effectiveSides-support)<1e-6);
      assert.equal(round50(result.rating),ranks.get(loss).pair[0]);
    }
  }
  return {scenario,support,distinct:histogram.size,comparisons,profiles};
}

function report({engine,budget,hash,results}) {
  console.log(JSON.stringify({engine,budget,hash}));
  const totals = new Map();
  function collect(result) {
    console.log(JSON.stringify(result));
    const {scenario,comparisons} = result;
    if (!totals.has(scenario)) totals.set(scenario,{});
    const aggregate = totals.get(scenario);
    for (const [key,value] of Object.entries(comparisons)) {
      aggregate[key] = Array.isArray(value)
        ? value.map((v,i)=>v+(aggregate[key]?.[i]??0))
        : value+(aggregate[key]??0);
    }
  }
  for (const {group,decisions} of results) {
    const count = test=>decisions.filter(test).length;
    const summary = {
      group,
      preferred:count(d=>d.best.choice===d.correct.choice),
      recovery:count(d=>d.best.recovery),
      lowBest:count(d=>d.best.units<100),
      correctPenalties:count(d=>d.correct.loss>0),
      errorZeroes:count(d=>d.error.loss===0),
      slowerPenalties:count(d=>d.slower?.loss>0),
      errorsLessThanQuarter:count(d=>d.error.loss<500),
      distinctLosses:[...new Set(decisions.map(d=>d.error.loss/2000))],
      ...masks(decisions)
    };
    collect(summary);
    for (const scenario of ['counts','high']) collect(masks(decisions,scenario));
    if (process.argv.includes('--detail')) console.log(JSON.stringify(decisions));
  }
  console.log(JSON.stringify({engine,totals:Object.fromEntries(totals)}));
}

console.log(JSON.stringify(grid()));
if (!process.argv.includes('--prove-only')) {
  const builds = await Promise.all([
    measure('engine/stockfish-19-lite-single.js',{kind:'nodes',value:20000},32),
    measure('engine/stockfish-nnue.js',{kind:'depth',value:16},16)
  ]);
  for (const build of builds) report(build);
}
