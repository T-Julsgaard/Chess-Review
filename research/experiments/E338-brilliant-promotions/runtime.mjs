import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {arms} from './panel.mjs';

function once(source,old,next) {
  assert.equal(source.split(old).length,2,'Unexpected maintained helper');
  return source.replace(old,next);
}

export function runtime(arm) {
  assert(arms.includes(arm));
  const text=readFileSync(new URL('../../../analysis.js',import.meta.url),'utf8');
  const start=text.indexOf('const SAC_VAL ='),end=text.indexOf('const BRILLIANT_POLICY =');
  assert(start>=0&&end>start);
  let source=text.slice(start,end);
  const shortcut='if (!chess.attackers(square, _opp(color)).length && legal.some(m => m.from !== square))';
  if(arm!=='current') source=once(source,shortcut,shortcut.replace('if (','if (!chess.isCheck() && '));
  if(arm==='credit') source=once(source,'if (gain <= (SAC_VAL[m.captured] || 0)) return true;',
    'if (gain <= captureMaterial(m)) return true;');
  const compile=(body,bindings={})=>runInNewContext('"use strict";\n'+body+
    '\n({couldBeSaved,isSacrifice})',{Chess,...bindings},{filename:'synthetic-board.js'});
  const main=compile(source);

  // Restrict only the initial evasion list. In particular never remove
  // replies, outside moves, or promotion choices in any recursive exchange.
  const from=source.indexOf('function couldBeSaved('),to=source.indexOf('function captureMaterial(');
  assert(from>0&&to>from);
  const helper=source.slice(from,to);
  const legal='const legal = chess.moves({ verbose: true });';
  const single=once(helper,legal,legal.replace(');',').filter(m=>m.lan===choice.uci);')+
    ' if(legal.length!==1) throw Error("Illegal or ambiguous evasion");');
  const choice={};
  const restricted=compile(once(source,helper,single),{choice});

  const trace={};
  const localBudget='const budget = { nodes: 0, maxNodes: 128 };';
  const recoveryBudget='const recoveryBudget = { nodes: 0, maxNodes: 512 };';
  const traced=compile(once(once(source,localBudget,localBudget+' trace.local=budget;'),
    recoveryBudget,recoveryBudget+' trace.recovery=recoveryBudget;'),{trace});

  function local(fen,square,uci=null) {
    const b=new Chess(fen),budget={nodes:0,maxNodes:128};
    assert(b.isCheck()&&b.get(square)?.color===b.turn());
    choice.uci=uci;
    const save=(uci===null?main:restricted).couldBeSaved(b,square,b.turn(),budget);
    assert.equal(b.fen(),fen);
    assert.equal(typeof save,'boolean');
    return {save,nodes:budget.nodes,exhausted:budget.nodes>budget.maxNodes};
  }

  function board(move,prior) {
    const input={before:move.before,after:move.after,prior,color:move.color,
      from:move.from,captured:move.captured,promotion:move.promotion};
    const offer={},copy={};
    const gate=main.isSacrifice(input,offer);
    trace.local=null;
    trace.recovery=null;
    assert.equal(traced.isSacrifice(input,copy),gate);
    assert.deepEqual(copy,offer);
    const {local,recovery}=trace;
    assert(local&&recovery);
    return {gate,offer:gate?offer:null,localNodes:local.nodes,recoveryNodes:recovery.nodes,
      exhausted:local.nodes>local.maxNodes||recovery.nodes>recovery.maxNodes};
  }
  return {local,board};
}
