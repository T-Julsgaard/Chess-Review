import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {assembled,read,hash,modules} from '../E366-browser-queue/source.mjs';

export const dir='research/experiments/E367-verification-identity';
export const baseline='5f0e35954dc9ac5058fdaaaba0f8fabd358486e1';
const previous='research/experiments/E366-browser-queue/source.mjs';
export const arms=['stock','bounded','pinned'];
export const cases={
  healthy19:{}, healthy18:{primary:'nnue'},
  'single-boot-fault':{boot:'once'},
  'no-preferred19':{boot:'preferred'},
  'no-preferred18':{boot:'preferred',primary:'nnue'},
  'fallback-review':{primary:'nnue',preferred:'sf19lite'},
  'wrong-major':{identity:'wrong'},
  'no-name':{identity:'missing'},
  'renamed-during-search':{identity:'late'},
  'renamed-then-restored':{identity:'repeat'},
  'no-boot':{boot:'all'},
  'handshake-timeout':{boot:'timeout'},
  'one-search-fault':{crash:'once'},
  'two-search-faults':{crash:'twice'},
  'dead-at-every-root':{crash:'every'},
  'reboot-after-success':{crash:'second',boot:'later'},
  'cancel-during-boot':{interrupt:'startup'},
  'cancel-silent-boot':{interrupt:'startup',boot:'timeout'},
  'cancel-during-search':{interrupt:'search'},
  'changed-generation':{interrupt:'generation'},
  'mixed-roots':{invalidRoot:'nnue'}
};

export function hashes() {
  const values={};
  for (const file of [...modules,'analysis.js','lib/calibrated-search.js',previous]) {
    const frozen=execFileSync('git',['show',baseline+':'+file],{maxBuffer:4*1024*1024});
    values[file]=hash(read(file));
    assert.equal(hash(frozen),values[file],file);
  }
  for(const name of ['study.mjs','driver.js','pinned.js','study.test.mjs','plan.md','diagnostic.mjs']) {
    values[dir+'/'+name]=hash(read(dir+'/'+name));
  }
  return values;
}

function change(text,from,to) {
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,to);
}
function proposal(text) {
  const a="        if (!job.engine) job.engine = await createEngine({Threads: 1, Hash: 16, 'Skill Level': S.settings.engineSkill});";
  const b=`        if (targeted && verify) {
          if (!pinned || verificationBuild()!==pinned) return;
          if (!job.engine) job.engine=await verifiedWorker(job,pinned,
            {Threads: 1,Hash: 16,'Skill Level': S.settings.engineSkill});
          if (!job.engine || !job.engine.agrees(pinned)) return;
        } else {
          ${a.trim()}
        }`;
  text=change(text,'  panelWarmJob = job;',`  panelWarmJob = job;
  job.generation=S.batchGen;
  job.positions=S.positions;`);
  text=change(text,'      const retries = new Set();',`      const retries = new Set();
      const pinned = targeted ? verificationBuild() : null;
      job.starts=0;`);
  text=change(text,a,b);
  text=change(text,'        job.idx = i;',`        if (targeted && (!currentVerification(job,pinned)
            || !job.engine.agrees(pinned) || key!==panelContextKey(i))) return;
        job.idx = i;`);
  text=change(text,'        job.dirty = rememberAnnotationSearch',`        if (targeted) {
          if (!currentVerification(job,pinned) || !job.engine.agrees(pinned)
            || key!==panelContextKey(i)) return;
          result={...result,verificationBuild:{build:pinned,name:job.engine.identity}};
        }
        job.dirty = rememberAnnotationSearch`);
  text=change(text,'if (job.dirty && !job.cancelled && S.positions === positions) saveToLibrary();',
    'if (job.dirty && !job.cancelled && S.positions === positions && (!targeted || job.generation === S.batchGen)) saveToLibrary();');
  return text;
}

const plain=text=>text.replace(/^import .+;$/gm,'').replace(/^export /gm,'');
function program(arm) {
  assert(arms.includes(arm));
  const app=read('analysis.js');
  const render=app.slice(app.indexOf('function renderEngineCurrent()'),app.indexOf('// Panel evidence is separate'));
  assert(render.includes('requestPanelLines();'));
  const complete=app.slice(app.indexOf('function completeAnalysis('),app.indexOf('function canRestoreAnalysis('));
  assert(complete.startsWith('function completeAnalysis('));
  let source=assembled(app,render+'\n'+complete+'\n'+read(dir+'/driver.js'),arm!=='stock');
  if (arm==='pinned') source=read(dir+'/pinned.js')+'\n'+proposal(source);
  return plain(read('engine/uci.js'))+'\n'+plain(source);
}

// A virtual event loop delivers one scripted worker event at a time. Yield
// between tasks so async engine and scheduler continuations run first.
function loop() {
  let now=0,id=0;
  const tasks=new Map();
  return {
    now:()=>now,
    add(fn,delay=0) { tasks.set(++id,{at:now+delay,fn});return id; },
    clear(handle) {tasks.delete(handle);},
    async drain() {
      for(let n=0;n<500;n++) {
        await new Promise(resolve=>setImmediate(resolve));
        if(!tasks.size) return;
        const [handle,task]=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];
        tasks.delete(handle);
        now=task.at;
        task.fn();
      }
      throw Error('Unbounded synthetic queue');
    }
  };
}
const opposite=key=>key==='nnue'?'sf19lite':'nnue';
const names={nnue:'Stockfish 18 synthetic',sf19lite:'Stockfish 19 synthetic'};
const letters=['a','c','f','h'];
const move=(i,r)=>letters[i/2]+'1'+letters[i/2]+r;

function scriptedWorker(scenario,clock,record,api) {
  const {boot,identity,crash,interrupt,preferred=scenario.primary||'sf19lite'}=scenario;
  return class Peer {
    constructor(url) {
      assert(!record.workers.some(w=>!w.closed),'multiple live workers');
      this.index=record.workers.length;
      const script=url.split('#')[0];
      const build={'engine/stockfish-19-lite-single.js':'sf19lite','engine/stockfish-nnue.js':'nnue'}[script];
      assert(build);
      const fail=boot==='all' || boot==='once' && this.index===0 ||
        boot==='preferred' && build===preferred || boot==='later' && this.index>0 && build===preferred;
      this.row={build,boot:fail?'error':boot==='timeout'&&this.index===0?'timeout':'ready',
        closed:false,commands:[],names:[]};
      record.workers.push(this.row);
    }
    send(data) {
      clock.add(()=>{
        if(this.row.closed) return;
        if(data===null) {this.onerror({message:'scripted failure'});return;}
        if(data.startsWith('id name ')) this.row.names.push(data.slice(8));
        this.onmessage({data});
      });
    }
    postMessage(command) {
      try { this.deliver(command); }
      catch(error) { record.protocolErrors.push(String(error)); throw error; }
    }
    deliver(command) {
      const row=this.row,build=row.build;
      row.commands.push(command);
      if(command==='uci') {
        if(interrupt==='startup' && !this.index) clock.add(()=>api().stop());
        if(row.boot==='error') {this.send(null);return;}
        if(row.boot==='timeout') return;
        if(identity!=='missing') this.send('id name '+names[identity==='wrong'?opposite(build):build]);
        this.send('uciok');
      } else if(command==='isready') this.send('readyok');
      else if(command.startsWith('go ')) {
        const i=api().root(),n=record.searches.length;
        assert([0,2,4,6].includes(i));
        const args=api().args();
        assert.equal(command,'go depth 16');
        const prefix=args.history;
        assert.equal(prefix.moves.length,i);
        assert.equal(row.commands.at(-2),'position fen '+prefix.initialFen+(i?' moves '+prefix.moves.join(' '):''));
        assert.equal(row.commands.at(-3),'ucinewgame');
        assert.equal(row.commands.at(-4),row.commands.filter(c=>c==='go depth 16').length===1?
          'setoption name MultiPV value 2':'go depth 16');
        const legal=new Set(new Chess(args.fen).moves({verbose:true}).map(m=>m.lan));
        assert(legal.has(move(i,5))&&legal.has(move(i,2)));
        const fault=crash==='every' || crash==='once' && !n || crash==='twice' && [0,2].includes(n) ||
          crash==='second' && n===1;
        record.searches.push({i,worker:this.index,fault:!!fault});
        this.send('info depth 16 multipv 1 score cp 650 nodes 8000 pv '+move(i,5));
        if(n===1 && ['late','repeat'].includes(identity)) {
          this.send('id name '+names[opposite(build)]);
          if(identity==='repeat') this.send('id name '+names[build]);
        }
        this.send('info depth 16 multipv 2 score cp 0 nodes 16000 pv '+move(i,2));
        if(n===1 && interrupt==='search') clock.add(()=>api().stop());
        if(n===1 && interrupt==='generation') clock.add(()=>api().advance());
        this.send(fault?null:'bestmove '+move(i,5));
      }
    }
    terminate(){ this.row.closed=true; }
  };
}

export async function trial(arm,name) {
  const scenario=cases[name],clock=loop();
  const record={arm,name,workers:[],searches:[],saves:[],accepted:[],protocolErrors:[]};
  const Worker=scriptedWorker(scenario,clock,record,()=>api);
  const api=runInNewContext(program(arm),{Worker,browserAPI:null,document:{hidden:false},record,scenario,
    console:{warn(){}},Date:{now:()=>clock.now()+5000},
    setTimeout:clock.add,clearTimeout:clock.clear,structuredClone,Chess,
    expectedPoints,SF19_OUTCOME,calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,
    moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP});
  await api.begin();
  const original=api.inspect().owner;
  await clock.drain();
  const {state,owner}=api.inspect();
  for (const job of new Set([original,owner].filter(Boolean))) {
    assert(job.promise && !job.pending && !job.engine);
    await job.promise;
  }
  record.cancelled=original.cancelled;
  record.once=state;
  const starts=record.workers.length;
  if(!scenario.interrupt) api.navigate();
  await clock.drain();
  record.nav=api.inspect().state;
  record.sameOwner=api.inspect().owner===owner;
  record.navigationStarts=record.workers.length-starts;
  api.stop();
  await clock.drain();
  record.virtualMs=clock.now();
  assert(record.workers.every(w=>w.closed));
  assert.deepEqual(record.protocolErrors,[]);
  return structuredClone(record);
}

export async function diagnostic() {
  const traces=[];
  for(const name of Object.keys(cases)) for(const arm of arms) traces.push(await trial(arm,name));
  return {baseline,hashes:hashes(),traces};
}
