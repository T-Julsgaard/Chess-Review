import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {posix} from 'node:path';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {assembled,read,dir,modules,baseline,hash} from './source.mjs';
import {trials} from './protocol.mjs';
import {verify} from './oracle.mjs';

const plain=code=>code.replace(/^import .+;$/gm,'').replace(/^export /gm,'');
const app=read('analysis.js'),driver=read(dir+'/driver.js'),worker=read(dir+'/worker.js');
test('assembled modules parse as ES modules and all imports are local and pinned',()=>{
  const files=Object.fromEntries(modules.map(file=>[file,read(file)]));
  for (const file of [...modules,'analysis.js','scripts/load-unpacked.mjs']) {
    const frozen=execFileSync('git',['show',baseline+':'+file],{maxBuffer:4*1024*1024});
    assert.equal(hash(read(file)),hash(frozen),file);
  }
  for (const name of ['client.js','protocol.mjs','worker.js']) files[name]=read(dir+'/'+name);
  for (const repair of [true,false]) {
    const code=assembled(app,driver,repair);
    execFileSync(process.execPath,['--input-type=module','--check'],{input:code});
    files[repair?'bounded.js':'stock.js']=code;
  }
  for (const [file,code] of Object.entries(files)) {
    for (const [,spec] of code.matchAll(/^import .+ from ['"]([^'"]+)['"];/gm)) {
      assert.match(spec,/^\.\.?\//);
      assert(files[posix.join(posix.dirname(file),spec)],spec);
    }
  }
});
function build(repair) {
  // Synthetic messages only. This VM uses no native browser or actual worker.
  class MessagePeer {
    constructor(url) {
      assert.equal(url,'worker.js');
      this.events={};
      this.peer={postMessage:data=>setImmediate(()=>this.emit('message',{data}))};
      runInNewContext(worker,{self:this.peer});
    }
    emit(type,event) {
      if (this.closed) return;
      this.events[type](event);
      this['on'+type](event);
    }
    addEventListener(type,listener) { this.events[type]=listener; }
    postMessage(data) {
      setImmediate(()=>{
        if (this.closed) return;
        try { this.peer.onmessage({data}); }
        catch(error) { this.emit('error',{message:error.message,preventDefault(){}}); }
      });
    }
    terminate(){ this.closed=true; }
  }
  const output={};
  const source=plain(read('engine/uci.js'))+'\n'+plain(assembled(app,driver,repair))+'\nexercise';
  return runInNewContext(source,{Worker:MessagePeer,browserAPI:null,document:{hidden:false,querySelector:()=>output},
    setTimeout:(fn,delay)=>setTimeout(fn,delay>=60000?delay:0),clearTimeout,structuredClone,Chess,
    expectedPoints,SF19_OUTCOME,calibratedReview,moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP});
}

test('two actual classifier requests on an invented setup board',async()=>{
  for (const repair of [false,true]) {
    const trial=await build(repair)({name:'control',faults:{}});
    assert.deepEqual([...trial.initial.pending],[0,2]);
    assert.deepEqual([...trial.final.labels],[null,'brilliant','good','brilliant','best']);
    assert.equal(trial.final.unchanged,true);
  }
});

async function synthetic() {
  const exercises={stock:build(false),bounded:build(true)},events=[];
  let workers=0;
  for (const {arm,scenario} of trials) {
    const trace=await exercises[arm](scenario);
    workers+=trace.workers.length;
    events.push({type:'trial',arm,trace,elapsed:0});
  }
  events.push({type:'done',workers});
  const ids=Array.from({length:workers},(_,i)=>'id-'+i);
  return {events:structuredClone(events),lifecycle:{attached:[...ids],detached:[...ids],remaining:0}};
}

test('all scripted traces, worker failures and recovery boundaries',async()=>{
  const {events,lifecycle}=await synthetic();
  const {rows,workers}=verify(events,lifecycle);
  assert.equal(workers,32);
  assert.equal(rows.length,16);
  const tamper=change=>{
    const copy=structuredClone({events,lifecycle});
    change(copy.events,copy.lifecycle);
    assert.throws(()=>verify(copy.events,copy.lifecycle));
  };
  tamper(e=>e[0].trace.primary='{}');
  tamper(e=>e[0].trace.once.state.grades[1]--);
  tamper(e=>e[0].trace.workers[0].commands.pop());
  tamper(e=>e[0].trace.once.state.annotations[0].result.lines[1].depth--);
  tamper(e=>e[2].trace.searches[0].prior.unchanged=false);
  tamper(e=>e[3].trace.workers[0].errors--);
  tamper(e=>e[4].trace.nav.calls++);
  tamper(e=>e[5].trace.searches.reverse());
  tamper(e=>e.at(-2).trace.once.cancelled=false);
  tamper((e,l)=>l.detached.pop());
});
