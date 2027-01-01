import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {read,modules} from '../E366-browser-queue/source.mjs';
import {dir,baseline,hash,trials,assembledArm,assembledProbe} from './source.mjs';
import {verify,verifyProbe,builds} from './oracle.mjs';

const plain=code=>code.replace(/^import .+;$/gm,'').replace(/^export /gm,'');
const uci=plain(read('engine/uci.js')),session=plain(read(dir+'/session.js')),peer=read(dir+'/peer.js');
const globals={setTimeout:(fn,delay)=>setTimeout(fn,delay>=60000?delay:0),clearTimeout,browserAPI:null,Chess};

test('module syntax, pinned source bytes and bundled checksums without loading engine code',()=>{
  const frozen=file=>execFileSync('git',['show',baseline+':'+file],{maxBuffer:12*1024*1024});
  for(const file of [...modules,'analysis.js','lib/calibrated-search.js','scripts/load-unpacked.mjs',
    'research/experiments/E366-browser-queue/source.mjs',
    ...['driver.js','pinned.js','study.mjs'].map(f=>'research/experiments/E367-verification-identity/'+f)]) {
    assert.equal(hash(read(file)),hash(frozen(file)),file);
  }
  for(const {file,sha256} of JSON.parse(frozen('engine/checksums.json')))
    assert.equal(hash(frozen('engine/'+file)),sha256,file);
  for(const code of [assembledProbe(),...['stock','bounded','pinned'].map(assembledArm)])
    execFileSync(process.execPath,['--input-type=module','--check'],{input:code});
});

// Neither test below launches native workers or any installed binary.
async function handshake(build) {
  const identity=build==='nnue'?'Stockfish 18 synthetic':'Stockfish 19 synthetic';
  let event;
  class Mock {
    postMessage(command) {
      assert(['uci','isready','quit'].includes(command));
      const messages=command==='uci'?['id name '+identity,'uciok']:command==='isready'?['readyok']:[];
      for(const data of messages) setImmediate(()=>this.onmessage({data}));
    }
    terminate(){}
  }
  const code=uci+'\n(async()=>{\n'+plain(assembledProbe())+'\n})();';
  await runInNewContext(code,{...globals,Worker:Mock,location:{search:'?'+build},performance:{now:()=>1},
    console:{info:line=>{event=JSON.parse(line.slice('identity-check:'.length));}}});
  return event;
}

test('probe accepts one expected major and rejects changed identity or extra commands',async()=>{
  for(const build of builds) {
    const event=await handshake(build);
    verifyProbe(event,build);
    assert.throws(()=>verifyProbe({...event,commands:['uci','isready','go depth 16','quit']},build));
    assert.throws(()=>verifyProbe({...event,identity:'Stockfish 190'},build));
    assert.throws(()=>verifyProbe({...event,received:[...event.received,'readyok']},build));
    assert.throws(()=>verifyProbe({...event,ended:false},build));
  }
});

class MessagePeer {
  constructor(url) {
    assert.equal(url,'peer.js');
    this.events={};
    this.peer={postMessage:data=>setImmediate(()=>this.emit('message',{data}))};
    runInNewContext(peer,{self:this.peer});
  }
  emit(type,event) {
    if(this.closed) return;
    let stopped=false;
    event.stopImmediatePropagation=()=>{stopped=true;};
    this.events[type](event);
    if(!stopped) this['on'+type](event);
  }
  addEventListener(type,listener) { this.events[type]=listener; }
  postMessage(data) {
    setImmediate(()=>{
      if(this.closed) return;
      try { this.peer.onmessage({data}); }
      catch(error) { this.emit('error',{message:error.message,preventDefault(){}}); }
    });
  }
  terminate(){ this.closed=true; }
}

async function synthetic() {
  const events=[];
  for(const build of builds) events.push(await handshake(build));
  let workers=0;
  for (const spec of trials) {
    const output={};
    const code=[uci,session,plain(assembledArm(spec.arm)),'exercise'].join('\n');
    const exercise=runInNewContext(code,{...globals,Worker:MessagePeer,
      document:{hidden:false,querySelector:()=>output},console:{warn(){}},structuredClone,
      expectedPoints,SF19_OUTCOME,calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,
      moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP});
    const result=await exercise(spec);
    workers+=result.trace.workers.length;
    events.push({type:'trial',...result,elapsed:1});
  }
  events.push({type:'done',workers});
  const attached=Array.from({length:workers+2},(_,i)=>'id-'+i);
  return {events:JSON.parse(JSON.stringify(events)),lifecycle:{attached,detached:[...attached],
    remaining:0,barriers:[1,2,workers+2]}};
}

test('scripted worker, E367 VM replay, fallback label and lifecycle agree',async()=>{
  const {events,lifecycle}=await synthetic();
  const summary=await verify(events,lifecycle);
  assert.equal(summary.rows.length,37);
  assert.equal(summary.workers,69);
  const tamper=async change=>{
    const copy=structuredClone({events,lifecycle});
    change(copy.events,copy.lifecycle);
    await assert.rejects(verify(copy.events,copy.lifecycle));
  };
  await tamper(e=>e[2].trace.accepted[0].primary='nnue');
  await tamper(e=>e[2].signals[0].lines.pop());
  await tamper(e=>e[2].trace.workers[0].commands.pop());
  await tamper(e=>e[2].label='wrong');
  await tamper((e,l)=>l.barriers[1]++);
});
