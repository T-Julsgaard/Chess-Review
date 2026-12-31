import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';

function replaceOnce(source,old,next) {
  assert.equal(source.split(old).length,2,'Unexpected classifier declaration');
  return source.replace(old,next);
}
const compile=source=>runInNewContext('"use strict";\n'+source+
  '\n({couldBeSaved,isSacrifice})',{Chess},{filename:'analysis-board.js'});

export function classifier(candidate=false) {
  const text=readFileSync(new URL('../../../analysis.js',import.meta.url),'utf8');
  const begin=text.indexOf('const SAC_VAL ='),end=text.indexOf('const BRILLIANT_POLICY =');
  assert(begin>=0 && end>begin);
  const original=text.slice(begin,end);
  const shortcut='if (!chess.attackers(square, _opp(color)).length && legal.some(m => m.from !== square))';
  const source=candidate?replaceOnce(original,shortcut,shortcut.replace('if (','if (!chess.isCheck() && ')):original;
  const methods=compile(source);
  // A second pass exposes budget counters. The uninstrumented result is
  // authoritative, and every observed gate must agree with that result.
  const budget='const budget = { nodes: 0, maxNodes: 128 };';
  const recovery='const recoveryBudget = { nodes: 0, maxNodes: 512 };';
  const traced=replaceOnce(replaceOnce(source,budget,budget+' trace.local=budget;'),
    recovery,recovery+' trace.recovery=recoveryBudget;');
  const trace={};
  const monitor=runInNewContext('"use strict";\n'+traced+'\nisSacrifice',{Chess,trace});

  function local(fen,source) {
    const chess=new Chess(fen),counter={nodes:0,maxNodes:128};
    const save=methods.couldBeSaved(chess,source,chess.turn(),counter);
    assert.equal(chess.fen(),fen);
    return {save,nodes:counter.nodes,exhausted:counter.nodes>counter.maxNodes};
  }
  function boardGate(move,prior) {
    const input={before:move.before,after:move.after,prior,color:move.color,
      captured:move.captured,from:move.from,promotion:move.promotion};
    const offer={},monitored={};
    const gate=methods.isSacrifice(input,offer);
    trace.local=null;
    trace.recovery=null;
    assert.equal(monitor(input,monitored),gate);
    assert.deepEqual(monitored,offer);
    const {local,recovery}=trace;
    assert(local&&recovery);
    return {gate,offer:gate?offer:null,localNodes:local.nodes,recoveryNodes:recovery.nodes,
      exhausted:local.nodes>local.maxNodes||recovery.nodes>recovery.maxNodes};
  }
  return {local,boardGate};
}
