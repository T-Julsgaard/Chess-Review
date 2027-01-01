import assert from 'node:assert/strict';
import {names} from './games.mjs';

// Retain the original union exactly. Keep only the route class, never the
// extension URL, title, BroadcastChannel token or browser context details.
export function describe(info,extensionId){
  const origin='chrome-extension://'+extensionId+'/';
  const review=info.url.startsWith(origin+'analysis.html');
  const route=review?'review':info.url.startsWith(origin+'audit.html')?'controller':
    info.url.startsWith(origin+'engine/stockfish-')?'stockfish':info.url.startsWith(origin)?'extension':
    info.url==='about:blank'?'blank':info.url?'other':'empty';
  return {id:info.targetId,type:info.type,subtype:info.subtype??null,
    attached:!!info.attached,route,worker:info.type.includes('worker'),review};
}
export function counts(targets){
  const out={worker:0,review:0,both:0,remaining:0};
  for(const t of targets){
    assert.equal(t.worker,t.type.includes('worker'));
    assert.equal(t.review,t.route==='review');
    if(t.worker)out.worker++;
    if(t.review)out.review++;
    if(t.worker&&t.review)out.both++;
    if(t.worker||t.review)out.remaining++;
  }
  return out;
}
export function verifyLifecycle(log,events){
  const initial=log.filter(e=>e.phase==='initial');
  const snapshots=log.filter(e=>e.phase==='final');
  assert.equal(initial.length,1);
  assert(snapshots.length);
  for(const entry of [...initial,...snapshots]){
    assert.deepEqual(entry.counts,counts(entry.targets));
    assert.equal(entry.targets.length,new Set(entry.targets.map(t=>t.id)).size);
  }
  const last=snapshots.at(-1);
  assert.equal(last.counts.remaining,0,'Review or worker targets still present before browser close');
  const tabs=log.filter(e=>e.phase==='tabs');
  assert.equal(tabs.length,1);
  const closed=tabs[0].closed;
  assert.deepEqual(closed.map(t=>t.name),names);
  assert.equal(new Set(closed.map(t=>t.id)).size,names.length);
  for(const tab of closed) {
    assert(Number.isInteger(tab.id)&&tab.id>0);
    assert.equal(tab.absent,true);
    assert.equal(tab.removed,true);
  }
  let terminations=0;
  for(const name of names){
    const t=events.find(e=>e.type==='trial'&&e.name===name).trace;
    const final=name==='first'?t.mode.identity:t.live.identity;
    assert.equal(final.terminated,final.workers);
    terminations+=final.terminated;
  }
  return {removedTabs:closed.length,terminationCalls:terminations,initial:initial[0].counts,
    final:last.counts,terminalPolls:snapshots.length};
}
