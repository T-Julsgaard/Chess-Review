import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest,schedule,verifyPass,verifyStartup} from '../../../scripts/bench/engine-offer-delay-plan.mjs';

export const probeFile='docs/benchmarks/2026-12-30-engine-retirement/OFFER-DELAY-PROBE.json';
export const probeSha256='4840fbe00b0fc8728478f1c140035216d63955203a00681fec83ab4e336347e6';
const text=readFileSync(probeFile,'utf8').replaceAll('\r\n','\n');
assert.equal(digest(text),probeSha256);
export const probe=JSON.parse(text);
const blocks=schedule('measure',probe).filter(b=>b.repeat===0);
const trials=[];
for(const [i,{id}] of probe.selected.entries()) {
  const block=blocks.find(b=>b.id===id&&b.kind==='offer');
  const top=blocks.find(b=>b.id===id&&b.kind==='top');
  const next=blocks.find(b=>b.id===probe.selected[(i+1)%4].id&&b.kind==='offer');
  assert(block&&top&&next);
  trials.push({block:top,kind:'top',leg:null,grace:null,next:null},
    {block,kind:'offer',leg:null,grace:null,next:null});
  const order=[['grace',50],['drain',1000],['forced',0]];
  for(let j=0;j<3;j++) {
    const [kind,grace]=order[(i+j)%3];
    for(const leg of i%2?[1,0]:[0,1]) trials.push({block,next,kind,leg,grace});
  }
  trials.push({block,next,kind:'late',leg:null,grace:50});
}
export {trials};
export const scheduleSha256=digest(JSON.stringify(trials));

export function expected(block,budget) {
  const pass=probe.roots.find(r=>r.id===block.id).passes.find(p=>p.budget===budget);
  return {...pass,queries:pass.queries.slice(0,block.kind==='top'?1:2)};
}

function complete(block,pass,budget) {
  assert.equal(pass.budget,budget);
  assert.equal(pass.id,block.id);
  assert(!pass.cancelled);
  const proof=verifyPass(block,pass,'measure');
  assert.deepEqual(proof,expected(block,budget));
}

const nodes=line=>Number(line.match(/\bnodes (\d+)/)?.[1]);
const info=line=>line.startsWith('<info ')&&line.includes(' score ');
const visible=(block,n)=>[block.id,n,block.best].join('/');
const finite=t=>Number.isFinite(t)&&t>=0;

export function stopped(trial,pass,trigger,action) {
  const {block,leg}=trial;
  const {trace}=pass;
  assert.equal(pass.id,block.id);
  assert.equal(pass.budget,200000);
  assert.equal(pass.cancelled,true);
  assert(!Object.hasOwn(pass,'bestmove')&&!Object.hasOwn(pass,'score'));
  assert(pass.elapsedMs>0&&finite(pass.elapsedMs));
  assert(['stop','terminate'].includes(action));
  if(!trial.grace) assert.equal(action,'terminate');
  const options=['UCI_ShowWDL value true','UCI_LimitStrength value false','UCI_Chess960 value false',
    'Hash value 32','Skill Level value 20'].map(s=>'>setoption name '+s);
  const position='>position fen '+block.history.initialFen+' moves '+block.history.moves.join(' ');
  const cold=['>ucinewgame','>setoption name Clear Hash','>isready',position];
  const go='>go nodes 200000';
  assert.deepEqual(trace.filter(l=>l.startsWith('>')),[...options,...cold,go,
    ...(leg?[...cold,go+' searchmoves '+block.played]:[]),'>stop',...(action==='terminate'?['>quit']:[])]);
  assert(!trace.some(l=>/^<(?:Unknown command|No such option|.*[Ee]rror)/.test(l)));
  const start=trace.lastIndexOf('>ucinewgame');
  if(leg) {
    // Independently verify the earlier unrestricted result, including exact PV.
    const top={...block,kind:'top',played:block.best};
    const score=expected(top,200000).queries[0].score;
    complete(top,{id:block.id,budget:200000,score,playedScore:score,bestmove:block.best,
      exactRecovery:false,elapsedMs:pass.elapsedMs,trace:trace.slice(0,start)},200000);
  }
  const lines=trace.slice(start),at=lines.indexOf('>stop');
  assert(lines.indexOf('<readyok')>lines.indexOf('>isready')&&lines.indexOf('<readyok')<lines.indexOf(position));
  assert(lines.findIndex(l=>l.startsWith('>go '))<at);
  const first=lines.findIndex(l=>info(l)&&nodes(l)>=4096);
  assert.equal(first,at-1);
  assert.equal(nodes(lines[first]),trigger.nodes);
  assert(trigger.nodes>=4096&&trigger.nodes<200000);
  assert.equal(lines.slice(0,at).filter(l=>l.startsWith('<bestmove ')).length,0);
  const replies=lines.slice(at+1).filter(l=>l.startsWith('<bestmove '));
  assert.equal(replies.length,action==='stop'?1:0);
  const finalNodes=Math.max(...lines.filter(info).map(nodes).filter(Number.isFinite));
  assert(finalNodes>=trigger.nodes);
  return {triggerNodes:trigger.nodes,finalNodes,early:action==='stop'&&finalNodes<180000};
}

export function verifyTrial(index,event,initial,final) {
  const trial=trials[index],{kind,leg,grace,block,next}=trial;
  const {passes,renders,replacement,trigger}=event;
  assert.equal(event.index,index);
  assert.equal(passes.length,next?3:2);
  assert.equal(passes[0].worker,initial);
  assert.equal(passes[1].worker,initial);
  complete(block,passes[0],20000);
  assert.equal(event.visible,visible(block,20000));
  const summary={index,id:block.id,kind,leg,grace,initial,final,baseMs:passes[0].elapsedMs,
    followMs:passes[1].elapsedMs};
  if(leg===null) complete(block,passes[1],200000);
  if(!next) {
    assert.equal(event.verdict,'published');
    assert(!trigger&&!replacement);
    assert.equal(initial,final);
    assert.deepEqual(renders,[event.visible,visible(block,200000)]);
  } else {
    assert.equal(event.verdict,'cancelled');
    assert.equal(trigger.visible,event.visible);
    assert.deepEqual(renders,[event.visible,visible(next,20000)]);
    const {action,drainMs,publishMs}=replacement;
    assert(finite(drainMs)&&finite(publishMs)&&publishMs>=drainMs);
    assert.equal(final,initial+Number(action==='terminate'));
    assert.equal(passes[2].worker,final);
    complete(next,passes[2],20000);
    if(leg===null) {
      assert.equal(trigger.nodes,null);
      assert.equal(action,'stale');
    } else Object.assign(summary,stopped(trial,passes[1],trigger,action));
    Object.assign(summary,{action,drainMs,publishMs,
      overrun:drainMs>grace+100||publishMs>2000});
  }
  assert.equal(event.final,renders.at(-1));
  return summary;
}

export function verifyEvents(events,lifecycle) {
  let worker=null,previous=1,count=0;
  const rows=[],startup=[];
  assert.equal(events.at(-1).type,'done');
  for(const event of events.slice(0,-1)) {
    if(event.type==='ready') {
      assert.equal(worker,null);
      assert.equal(event.worker,++count);
      worker=count;
      verifyStartup(event,'measure');
      assert.equal(event.identity,probe.identity);
      assert(event.trace.includes('<option name Threads type spin default 1 min 1 max 1'));
      assert(event.trace.includes('<option name EvalFile type string default nn-61e7af4bb97d.nnue'));
      startup.push(event.handshakeMs);
    } else if(event.type==='closed') {
      assert(worker);
      assert.deepEqual(event,{type:'closed',worker,dead:true,queued:0,busy:false,cache:0,calls:1});
      worker=null;
    } else {
      assert.equal(event.type,'trial');
      assert(worker&&rows.length<trials.length);
      rows.push(verifyTrial(rows.length,event,previous,worker));
      previous=worker;
    }
  }
  assert.equal(rows.length,trials.length);
  assert.equal(worker,null);
  assert.equal(previous,count);
  assert.deepEqual(events.at(-1),{type:'done',workers:count,live:0});
  assert.equal(lifecycle.attached.length,count);
  assert.equal(new Set(lifecycle.attached).size,count);
  assert.deepEqual([...lifecycle.attached].sort(),[...lifecycle.detached].sort());
  assert.equal(lifecycle.remaining,0);
  return {startup,rows};
}
