import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createContext,runInContext,runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';

export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
export const digest=s=>createHash('sha256').update(s).digest('hex');
function extract(file,from,to) {
  const text=read(file),a=text.indexOf(from),b=text.indexOf(to,a);
  assert(a>=0&&b>a);
  return text.slice(a,b);
}
const timerSource=extract('../E326-brilliant-verification/engine.mjs','async function timed(','async function worker(');
const scheduler=extract('../../../analysis.js','let panelWarmJob = null;','async function requestPanelLines(');
export const hashes={timer:digest(timerSource),scheduler:digest(scheduler)};

export function virtualClock() {
  let now=0,id=0;
  const tasks=new Map();
  return {
    now:()=>now,size:()=>tasks.size,
    setTimeout(fn,delay) {tasks.set(++id,{at:now+delay,fn});return id;},
    clearTimeout(handle) {tasks.delete(handle);},
    skip(ms) {now+=ms;},
    advance(ms) {
      const until=now+ms;
      for(let i=0;i<1000;i++) {
        const first=[...tasks].sort((a,b)=>a[1].at-b[1].at)[0];
        if(!first||first[1].at>until) {now=until;return;}
        now=Math.max(now,first[1].at);
        tasks.delete(first[0]);
        first[1].fn();
      }
      throw Error('Virtual clock did not quiesce');
    }
  };
}

const board=new Chess();
const positions=[{fen:board.fen()}];
for(const move of ['e4','e5']) {
  board.move(move);
  positions.push({fen:board.fen()});
}
export const requests=positions.slice(0,2).map(({fen},id)=>({id,fen}));
const lines=[['e2e4','d2d4'],['e7e5','c7c5']];
export const info=(d,rank,n,id=0)=>'info depth '+d+' multipv '+rank+' score cp '+(rank===1?650:0)+
  (n===null?'':' nodes '+n)+' pv '+lines[id][rank-1];
export function evidence(id=0) {
  const pair=lines[id].map((pv,i)=>({pv,depth:16,multipv:i+1,bound:'exact',score:{cp:i?0:650}}));
  return {bestmove:pair[0].pv,score:pair[0].score,lines:pair,pv:pair[0].pv};
}

export async function legacy(ms) {
  const clock=virtualClock(),pending=Promise.withResolvers();
  let terminated=0;
  const timed=runInNewContext(timerSource+'\ntimed',{setTimeout:clock.setTimeout,clearTimeout:clock.clearTimeout});
  const result=timed({terminate(){terminated++;pending.reject(Error('terminated'));}},()=>pending.promise);
  clock.advance(ms);
  pending.resolve(evidence());
  const state=await result.then(v=>{assert.deepEqual(v,evidence());return 'completed';},e=>e.message);
  assert.equal(clock.size(),0);
  return {state,terminated};
}

// Exercise production scheduling and annotation acceptance with two manually
// injected pending roots. Never load the full application or scoring model.
export function fixture() {
  const clock=virtualClock(),calls=[];
  let saving=0,failing=true;
  const S={idx:0,total:2,positions:structuredClone(positions),settings:{classifyLines:1,engineSkill:20},
    pgn:'synthetic',brilliantChecks:[0,1],classif:[null,'best','best'],batchGen:1,
    bests:requests.map(({id})=>{
      const {bestmove,score,lines}=evidence(id);
      return {bestmove,score,playedScore:{...score},lines:lines.slice(0,1)};
    })};
  const key=i=>'stable-'+i;
  const context=createContext({S,Chess,setTimeout:clock.setTimeout,clearTimeout:clock.clearTimeout,
    enginePanelLineCount:()=>1,panelContextKey:key,terminalScore:()=>false,cachedPanelLines:()=>null,
    reviewDepth:()=>16,searchHistory:(_,i)=>({initialFen:positions[0].fen,moves:i?['e2e4']:[]}),
    computeDerived(){},saveToLibrary(){saving++;},
    async createEngine(options) {
      assert.equal(options.Hash,16);
      assert.equal(options.Threads,1);
      return {terminate(){},async analyse(fen,depth,count,history) {
        const id=positions.findIndex(p=>p.fen===fen);
        calls.push(id);
        assert.equal(depth,16);
        assert.equal(count,2);
        assert.equal(history.moves.length,id);
        if(failing) throw Error('Synthetic verification failure');
        return evidence(id);
      }};
    }});
  runInContext(scheduler,context);
  context.waitForBackgroundAnalysis=async()=>true;
  context.backgroundAnalysisBusy=()=>false;
  const panel=()=>runInContext('panelWarmJob',context);
  const primary=()=>JSON.stringify(S.bests.map(row=>{
    const base={...row};
    delete base.annotationSearch;
    return base;
  }));
  const baseline=primary();
  return {
    S,unchanged:()=>primary()===baseline,
    deliver:({id},value)=>context.rememberAnnotationSearch(id,key(id),2,value),
    async attempt() {
      const old=panel();
      context.schedulePanelPrecalculation();
      const job=panel();
      clock.advance(0);
      assert(job?.promise);
      await job.promise;
      return {calls:[...calls],saving,reused:old===job,retained:job===panel(),
        stored:S.bests.map(b=>!!b.annotationSearch),unchanged:primary()===baseline};
    },
    recover(){failing=false;},reset(){context.stopPanelPrecalculation();}
  };
}
