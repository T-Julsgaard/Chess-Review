import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {expectedPoints,publicGameAccuracy,publicMoveQuality} from '../../../lib/public-scoring.js';
import {study,hash,json,read} from './panel.mjs';
import {baseline} from './model.mjs';

const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const absDiff=(rows,a,b)=>mean(rows.map(r=>Math.abs(r[a]-r[b])));
const key=(history,move)=>JSON.stringify([history,move]);
const play=(board,m)=>board.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});
const asModel=({alpha,beta})=>({outcome:{slopePerPawn:alpha},choice:{temperature:beta}});
function cacheOf(d) {
  const cache=new Map();
  for(const record of d.searches){
    const restricted=record.played??record.restricted??null;
    validateSearch({...record,restricted});
    const k=key(record.history,restricted);
    assert(!cache.has(k));
    cache.set(k,record);
  }
  return (history,move=null)=>{
    const query=cache.get(key(history,move));
    assert(query&&(!move||query.bestmove===move));
    return query;
  };
}
function fullChoice(d,lookup,Chess,refit) {
  const byGame=new Map();
  for(const p of d.positions) {
    const game=d.games.find(g=>g.id===p.gameId), board=new Chess();
    assert.deepEqual(p.history,game.moves.slice(0,p.ply-1));
    assert.equal(p.played,game.moves[p.ply-1]);
    for(const move of p.history)play(board,move);
    const legal=board.moves({verbose:true}).map(m=>m.lan).sort();
    assert.deepEqual(legal,p.legalMoves);
    const scores=legal.map(move=>lookup(p.history,move).score);
    const loss=params=>{
      const logits=scores.map(s=>params.beta*expectedPoints(s,asModel(params).outcome));
      return Math.log(logits.reduce((a,x)=>a+Math.exp(x),0))-logits[legal.indexOf(p.played)];
    };
    if(!byGame.has(game.id))byGame.set(game.id,[]);
    byGame.get(game.id).push({split:game.split,base:loss(baseline),candidate:loss(refit)});
  }
  const groups=[...byGame.values()];
  const describe=gs=>{
    const avg=field=>mean(gs.map(g=>mean(g.map(r=>r[field]))));
    return {games:gs.length,decisions:gs.flat().length,baseline:avg('base'),candidate:avg('candidate'),
      gain:avg('base')-avg('candidate')};
  };
  return {all:describe(groups),validation:describe(groups.filter(g=>g[0].split==='validation'))};
}

export async function stress(result,data,Chess,inventory,verifyArtifact) {
  const evidence=await read(study+'/whole.json'),file=study+'/whole19.json.gz';
  assert.equal(evidence.registered,hash(json(inventory)));
  assert.deepEqual(evidence.admission,inventory.admission);
  const a=await data.readJson('tools/calibration/public/sf18-evidence.json.gz');
  const expected=await data.readJson('tools/calibration/public/expected-scores.json');
  const b=await data.readJson('research/experiments/E008-human-quality-curves/evidence/sf19-observations.json.gz');
  const mirror=JSON.parse(verifyArtifact(await readFile(file),evidence.files[file],file));
  const sf18=await engineConfig('engine/stockfish-nnue.js',{kind:'depth',value:16});
  sf18.options.Hash=16;
  const sf19=await engineConfig('engine/stockfish-19-lite-single.js',{kind:'nodes',value:20000});
  assert.deepEqual(a.engineConfig,sf18);
  assert.deepEqual(b.engineConfig,sf19);
  assert.deepEqual(mirror.config,sf19);
  assert.equal(a.positions.length,400);
  assert.equal(b.positions.length,600);
  assert.equal(expected.length,250);
  const original=cacheOf(a), mirrored=cacheOf(mirror), p=result.protocols;
  const legal={depth18:fullChoice(a,original,Chess,p.depth18.params),
    nodes19:fullChoice(b,cacheOf(b),Chess,p.nodes19.params)};
  const scores=[],wins=[];
  for(const game of a.games) {
    const board=new Chess(),history=[],side={w:[],b:[]};
    for(const played of game.moves) {
      const legalMoves=board.moves({verbose:true}).map(m=>m.lan);
      const forced=legalMoves.length===1;
      const decision={forced};
      for(const [id,get] of [['depth18',original],['nodes19',mirrored]]) {
        const root=get(history),top=root.bestmove===played, actual=top?root:get(history,played);
        assert(legalMoves.includes(root.bestmove)&&actual.bestmove===played);
        const params=p[id].params;
        decision[id+'Top']=Number(top);
        for(const [model,m] of Object.entries({fixed:baseline,refit:params,alpha:{...baseline,alpha:params.alpha},beta:{...baseline,beta:params.beta}})) {
          decision[id+model]=publicMoveQuality(root.score,actual.score,asModel(m),{forced,top});
        }
      }
      side[board.turn()].push(decision);
      play(board,played);history.push(played);
    }
    const pair={};
    for(const color of ['w','b']){
      const row={split:game.split};
      for(const id of ['depth18','nodes19']){
        row[id+'Top']=mean(side[color].filter(d=>!d.forced).map(d=>d[id+'Top']));
        for(const model of ['fixed','refit','alpha','beta']){
          const k=id+model;
          row[k]=publicGameAccuracy(side[color].map(d=>d[k]));
          assert(Number.isFinite(row[k]));
        }
      }
      const frozen=expected.find(r=>r.gameId===game.id&&r.color===color);
      assert.equal(row.depth18fixed,frozen.accuracy,'Published score replay differs');
      assert.equal(side[color].filter(d=>!d.forced).length,frozen.decisions);
      scores.push(row);pair[color]=row;
    }
    if(game.result!=='1/2-1/2')wins.push(game.result==='1-0'?[pair.w,pair.b]:[pair.b,pair.w]);
  }
  const summary={sides:scores.length,decisive:wins.length,publishedScoresMatched:expected.length};
  for(const id of ['depth18','nodes19']){
    const values={meanTopRate:mean(scores.map(s=>s[id+'Top']))};
    for(const model of ['fixed','refit','alpha','beta']){
      const k=id+model;
      values[model]={mean:mean(scores.map(s=>s[k])),meanAbsoluteShift:absDiff(scores,k,id+'fixed'),
        winnerHigher:wins.filter(([w,l])=>w[k]>l[k]).length};
    }
    summary[id]=values;
  }
  summary.disagreement=['fixed','refit'].map(m=>absDiff(scores,'depth18'+m,'nodes19'+m));
  return {legal,whole:summary};
}
