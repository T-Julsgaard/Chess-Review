import test from 'node:test';
import assert from 'node:assert/strict';
import {Controller,host} from './controller.mjs';
import {runSession} from './client.js';
import {analyseCalibratedPosition} from '../../../lib/calibrated-search.js';
import {trials,expected,probe,verifyEvents} from './protocol.mjs';

const calibration={version:'synthetic',context:{sf19:{}},movesOnly:{sf19:{candidateVersion:'mock'}}};
const mockEngine=()=>({dead:false,queue:[],current:null,terminate(){this.dead=true;}});
const pass={budget:{kind:'nodes',value:20000},cold:true,requireExact:true};

test('a stale bounded root cannot schedule exact recovery',async()=>{
  let current=true,calls=0;
  const engine={identity:probe.identity,buildKey:'sf19lite',setOptions(){},
    analyse(fen,depth,count,history,progress,options){
      calls++;
      assert.equal(options.budget.value,200000);
      current=false;
      throw Object.assign(Error('Missing exact completed scoring evidence'),{scoringMove:'e2e4'});
    }};
  const wrapper=host(engine,200000,()=>current);
  await assert.rejects(analyseCalibratedPosition(wrapper,{...trials[0].block,
    settings:{enginePath:'sf19lite',engineDepth:16},calibration}),/superseded/);
  assert.equal(calls,1);
  assert.throws(()=>host(engine,1000,()=>true),/budget/);
  await assert.rejects(host(engine,200000,()=>true).analyse(null,16,1,null,null,{...pass,cold:false}),/protocol/);
});

test('grace expiry settles the old job before creating the next worker',async()=>{
  const ready=Promise.withResolvers(),pending=Promise.withResolvers(),events=[];
  const ctl=new Controller({
    open:async()=>{events.push('open');return {...mockEngine(),stop(){events.push('stop')},
      terminate(){this.dead=true;events.push('close');pending.reject(Error('terminated'))}}},
    run:async(engine,block,budget)=>{
      if(budget===20000) return block;
      ready.resolve();
      return pending.promise;
    },
    render:block=>events.push(block),
    within:async(done,ms)=>{if(ms===50)return false;await done;return true}
  });
  await ctl.review('first');
  const job=ctl.verify();
  await ready.promise;
  assert.equal((await ctl.review('second')).action,'terminate');
  assert.equal(await job,'cancelled');
  assert.deepEqual(events,['open','first','stop','close','open','second']);
  ctl.close();
});

test('closing during a cold start cannot leak the newly created worker',async()=>{
  const cold=Promise.withResolvers(),engine=mockEngine();
  const ctl=new Controller({open:()=>cold.promise});
  const job=ctl.review('first');
  ctl.close();
  cold.resolve(engine);
  await assert.rejects(job,/closed/);
  assert.equal(engine.dead,true);
  await assert.rejects(ctl.review('again'),/closed/);
});

test('an active check error is surfaced and a later review can run',async()=>{
  const renderer=[];
  const ctl=new Controller({open:mockEngine,render:id=>renderer.push(id),
    run:async(e,id,budget)=>{if(budget===200000)throw Error('real failure');return id}});
  await ctl.review('a');
  await assert.rejects(ctl.verify(),/real failure/);
  await ctl.review('b');
  assert.deepEqual(renderer,['a','b']);
  ctl.close();
});

// A deterministic protocol double only. No WASM, Chrome, network or game files.
// Deliver stop replies on the next task, after the forced-expiry microtask.
function double(lifecycle) {
  return class MockWorker {
    constructor(url) {
      assert.match(url,/stockfish-19-lite-single\.js#/);
      this.id=String(lifecycle.attached.length+1);
      lifecycle.attached.push(this.id);
      lifecycle.remaining++;
    }
    emit(data) { if(!this.closed) this.onmessage({data}); }
    terminate() {
      assert(!this.closed);
      this.closed=true;
      lifecycle.detached.push(this.id);
      lifecycle.remaining--;
    }
    postMessage(cmd) {
      if(cmd==='uci') {
        setImmediate(()=>{
          this.emit('id name '+probe.identity);
          for(const name of ['Hash','Skill Level','MultiPV','UCI_LimitStrength','UCI_ShowWDL','UCI_Chess960','Clear Hash'])
            this.emit('option name '+name+' type check');
          this.emit('option name Threads type spin default 1 min 1 max 1');
          this.emit('option name EvalFile type string default nn-61e7af4bb97d.nnue');
          this.emit('uciok');
        });
      }
      if(cmd==='isready') setImmediate(()=>this.emit('readyok'));
      if(cmd.startsWith('position ')) this.block=trials.find(({block:b})=>
        b.kind==='offer'&&cmd.endsWith(' moves '+b.history.moves.join(' '))).block;
      if(cmd==='stop') this.stop=true;
      if(!cmd.startsWith('go ')) return;
      this.stop=false;
      const budget=Number(cmd.split(' ')[2]);
      const q=expected(this.block,budget).queries[Number(cmd.includes(' searchmoves '))];
      const info=n=>'info depth '+q.depth+' score cp '+q.score.cp+' wdl '+q.score.wdl.join(' ')+
        ' nodes '+n+' pv '+q.pv;
      setImmediate(()=>{
        this.emit(info(5012));
        setImmediate(()=>{
          if(!this.stop) this.emit(info(q.nodes));
          this.emit('bestmove '+q.bestmove);
        });
      });
    }
  };
}

test('entire isolated client schedule, UCI coordinator and corruption detection with mock worker',async()=>{
  const lifecycle={attached:[],detached:[],remaining:0};
  const events=[],view={getBoundingClientRect:()=>({width:200})};
  const original=console.info;
  const previous=new Map();
  let tick=1;
  function replace(key,value) {
    previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
    Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  try {
    replace('Worker',double(lifecycle));
    replace('document',{visibilityState:'visible',querySelector:()=>view});
    replace('requestAnimationFrame',fn=>setImmediate(fn));
    replace('performance',{now:()=>++tick});
    console.info=line=>events.push(JSON.parse(line.slice('cancel-check:'.length)));
    await runSession(trials,calibration);
  } finally {
    console.info=original;
    for(const [key,d] of previous) {
      if(d) Object.defineProperty(globalThis,key,d);
      else delete globalThis[key];
    }
  }
  const {rows,startup}=verifyEvents(events,lifecycle);
  assert.equal(rows.length,36);
  assert.equal(startup.length,9);
  assert.equal(rows.filter(r=>r.action==='terminate').length,8);
  assert.equal(rows.filter(r=>r.action==='stop'&&r.early).length,16);
  assert.equal(rows.filter(r=>r.action==='stale').length,4);
  const tamper=change=>{
    const log=structuredClone(events),life=structuredClone(lifecycle);
    const trial=log.find(e=>e.type==='trial'&&trials[e.index].leg===1);
    change(trial,life);
    assert.throws(()=>verifyEvents(log,life));
  };
  tamper(t=>t.renders.push(t.visible));
  tamper(t=>t.passes[1].trace.push('>go nodes 200000'));
  tamper(t=>t.passes[1].trace.splice(t.passes[1].trace.indexOf('>stop'),1));
  tamper(t=>t.passes[2].playedScore.cp++);
  tamper(t=>t.trigger.nodes=200000);
  tamper(t=>t.passes[1].worker++);
  tamper(t=>t.passes[1].trace.splice(t.passes[1].trace.indexOf('<readyok'),1));
  tamper((_,life)=>life.detached.pop());
  tamper((_,life)=>life.remaining=1);
});
