import assert from 'node:assert/strict';
import {trial} from '../E367-verification-identity/study.mjs';
import {trials} from './source.mjs';

export const builds=['nnue','sf19lite'];
export function verifyProbe(event,build) {
  assert.equal(event.type,'probe');
  assert.equal(event.build,build);
  assert.equal(event.accepted,true);
  assert.equal(event.ended,true);
  assert.match(event.identity,build==='sf19lite'?/^Stockfish 19\b/:/^Stockfish 18\b/);
  assert.deepEqual(event.commands,['uci','isready','quit']);
  assert.deepEqual(event.received,['id name '+event.identity,'uciok','readyok']);
  assert(Number.isFinite(event.elapsed)&&event.elapsed>=0);
}

const display={nnue:'Stockfish 18 NNUE',sf19lite:'Stockfish 19 Lite'};
const letters='acfh';
export function verifySignals(trace,signals,scenario) {
  assert.equal(signals.length,trace.workers.length);
  for(const [index,w] of trace.workers.entries()) {
    const errors=[],actions=[],lines=[];
    const early=index===0&&scenario.interrupt==='startup';
    if(early) actions.push('stop');
    if(w.boot==='error' && !(early&&trace.arm==='pinned')) errors.push('boot');
    for(const [n,s] of trace.searches.entries()) if(s.worker===index) {
      const file=letters[s.i/2];
      lines.push('info depth 16 multipv 1 score cp 650 nodes 8000 pv '+file+'1'+file+'5',
        'info depth 16 multipv 2 score cp 0 nodes 16000 pv '+file+'1'+file+'2');
      if(s.fault) { actions.push('crash');errors.push('search'); }
      else if(n===1&&scenario.interrupt==='search') actions.push('cancel');
      else lines.push('bestmove '+file+'1'+file+'5');
    }
    assert.deepEqual(signals[index],{errors,actions,lines},trace.name+' '+trace.arm+' worker '+index);
  }
  const [active,fallback]=trace.nav.builds;
  const preferred=scenario.preferred||scenario.primary||'sf19lite';
  return display[fallback||active]+(fallback&&fallback!==preferred?' (fallback)':'');
}

export async function verify(events,lifecycle) {
  assert.equal(events.length,trials.length+3);
  const names={};
  for(const [i,build] of builds.entries()) {
    verifyProbe(events[i],build);
    names[build]=events[i].identity;
  }
  const rows=[];
  let workers=0;
  for (const [j,{name,arm,scenario}] of trials.entries()) {
    const event=events[j+2];
    assert.equal(event.type,'trial');
    assert(Number.isFinite(event.elapsed)&&event.elapsed>0);
    const late=name==='cancel-before-failure';
    const expected=await trial(arm,late?'cancel-silent-boot':name);
    delete expected.virtualMs;
    if(late) {
      // The first worker is scripted to crash after acknowledgement of the
      // stop instead of waiting a minute for the earlier virtual deadline.
      expected.name=name;
      expected.workers[0].boot='error';
    }
    assert.deepEqual(event.trace,expected,name+' '+arm);
    const t=event.trace;
    assert.equal(event.label,verifySignals(t,event.signals,scenario));
    workers+=t.workers.length;
    const mismatch=t.accepted.filter(a=>a.pathBuild!==a.primary||a.pathBuild!==a.keyBuild).map(a=>a.i);
    if(arm==='pinned') {
      assert(!mismatch.length && t.workers.length<=3);
      assert.deepEqual(t.nav.builds,t.initial.builds);
      for(const row of t.accepted) {
        assert.equal(row.names.length,1);
        assert.equal(row.proof.build,row.primary);
        assert.equal(row.proof.name,row.names[0]);
        assert.match(row.proof.name,row.primary==='sf19lite'?/^Stockfish 19\b/:/^Stockfish 18\b/);
      }
    }
    rows.push({name,arm,workers:t.workers.length,label:event.label,
      order:t.searches.map(s=>s.i),awards:t.nav.brilliant,pending:t.nav.pending,
      mismatchedPathOrKey:mismatch});
  }
  assert.deepEqual(events.at(-1),{type:'done',workers});
  assert.equal(lifecycle.attached.length,workers+2);
  assert.equal(new Set(lifecycle.attached).size,workers+2);
  assert.deepEqual([...lifecycle.attached].sort(),[...lifecycle.detached].sort());
  assert.deepEqual(lifecycle.barriers,[1,2,workers+2]);
  assert.equal(lifecycle.remaining,0);
  return {names,rows,workers};
}
