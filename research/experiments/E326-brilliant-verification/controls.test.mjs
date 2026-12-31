import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {makePgn} from './cases.mjs';
import {positionCommand} from '../../../engine/uci.js';
import {checkCommands} from './engine.mjs';
import {summarize} from './summary.mjs';

test('Black setup history and clocks reach the played root',()=>{
  const initial='4k3/8/8/8/8/8/8/4K2R b - - 0 1',moves=['e8d8','h1h2'];
  const chess=new Chess();
  chess.loadPgn(makePgn({initial,moves}));
  assert.deepEqual(chess.history({verbose:true}).map(m=>m.lan),moves);
  assert.equal(positionCommand(chess.fen(),{initialFen:initial,moves}),'position fen '+initial+' moves '+moves.join(' '));
  assert.throws(()=>positionCommand(chess.fen(),{initialFen:initial,moves:moves.slice(1)}));
});

test('reject a stale root or omitted restricted search',()=>{
  const position='position fen example',go=['go nodes 20000','go nodes 20000 searchmoves h1h2'];
  const cmds=go.flatMap(g=>['ucinewgame','setoption name Clear Hash','isready',position,g]);
  checkCommands(cmds,position,go);
  assert.throws(()=>checkCommands(cmds.slice(0,5),position,go));
  assert.throws(()=>checkCommands(cmds,'other',go));
});

test('two colors count as one configuration, and normal-label loss fails the guardrail',()=>{
  const decisions=['white','black'].flatMap(orientation=>Array.from({length:64},(_,id)=>{
    const arm={first:'best',final:'best',verification:[],boardGate:false,boardConsulted:false};
    return {item:{orientation,id,unavoidable:id<15,moves:['a','b']},base:{...arm},candidate:{...arm},
      primary:[{played:'a',root:{bestmove:'a'}},{played:'b',root:{bestmove:'b',playedScore:{cp:0}}}],
      checks:[],indicators:{standard:'excellent',top:true}};
  }));
  for(const id of [1,65,66]) decisions[id].base.final='brilliant';
  const report=summarize(decisions);
  assert.equal(report.primaryConfigurations,2);
  assert.deepEqual(report.pairs.unavoidable.bothBrilliant,[1]);
  assert.deepEqual(report.pairs.unavoidable.differentBrilliant,[2]);
  assert.equal(report.unavoidable.removedBrilliant,3);
  assert(report.guardrails&&report.followUp);
  decisions[35].base.final='brilliant';
  assert(!summarize(decisions).guardrails);
});
