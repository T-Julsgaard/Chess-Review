import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {reviewButtonSummary} from '../../../lib/button-preview.js';
import {brilliantMoves} from '../../../lib/brilliant-moves.js';
import {assembled,read,hash,head,modules} from '../E366-browser-queue/source.mjs';
import {reusable} from './policy.mjs';

export const dir='research/experiments/E372-saved-verification';
export const baseline='8516dcda4d1a80cb2741f0ae787b0abc15a24319';
const old='research/experiments/E367-verification-identity';
const files=[...modules,'analysis.js','lib/button-preview.js','lib/button-insights.js',
  'lib/move-explanation.js','lib/brilliant-moves.js','research/experiments/E366-browser-queue/source.mjs',
  old+'/study.mjs',old+'/driver.js',old+'/pinned.js'];
const self=['plan.md','source.mjs','driver.js','policy.mjs','run.mjs','study.test.mjs'];
const frozen=(ref,file)=>execFileSync('git',['show',ref+':'+file],{maxBuffer:4*1024*1024});
export function checkRuntime() {
  const values={};
  for(const file of files) {
    values[file]=hash(read(file));
    assert.equal(hash(frozen(baseline,file)),values[file],file);
  }
  return values;
}
export function lock(ref) {
  assert.equal(availableParallelism(),1);
  assert.match(ref,/^[0-9a-f]{40}$/);
  assert.equal(head(),ref);
  const values=checkRuntime();
  for(const name of self) values[dir+'/'+name]=hash(read(dir+'/'+name));
  for(const [file,value] of Object.entries(values)) assert.equal(hash(frozen(ref,file)),value,file);
  return values;
}

function section(text,from,to) {
  const start=text.indexOf(from),end=text.indexOf(to,start+1);
  assert(start>=0&&end>start,from);
  return text.slice(start,end);
}
function change(text,from,to) {
  assert.equal(text.split(from).length,2,from);
  return text.replace(from,to);
}
const previous=read(old+'/study.mjs');
const proposal=runInNewContext(section(previous,'function change(','const plain=')+'\nproposal',{assert});
const {loop,scriptedWorker}=runInNewContext(section(previous,'function loop()','export async function trial(')+
  '\n({loop,scriptedWorker})',{assert,Chess,setImmediate});

const plain=text=>text.replace(/^import .+;$/gm,'').replace(/^export /gm,'');
export const arms=['stock','pinned','validated'];
export function program(arm) {
  assert(arms.includes(arm));
  const app=read('analysis.js');
  const get=(a,b)=>section(app,a,b);
  const runtime=[
    get('function renderEngineCurrent()','// Panel evidence is separate'),
    get('function validReviewDepth(depth)','function reviewDepth()'),
    get('function scoringSettingsSnapshot()','let _libraryWriteQueue ='),
    get('function saveToLibrary()','// The library import drives'),
    get('async function savedBrilliants(rec)','function fillLibraryBrilliants()')
  ].join('\n');
  const seed=section(read(old+'/driver.js'),'const pgn=','let original;');
  const restore=get('  S.reviewDepth = validReviewDepth(payload.depth)','  document.title =');
  const driver=change(read(dir+'/driver.js'),'  /* saved restore excerpt */',restore);
  let code=assembled(app,[runtime,seed,driver].join('\n'),arm!=='stock');
  if(arm!=='stock') code=read(old+'/pinned.js')+'\n'+proposal(code);
  if(arm==='validated') {
    // Limit this proposal strictly to the automatic, one-line main review.
    code=change(code,'    S.activeEngineBuild = saved.engineBuild || S.settings.enginePath;',
      `    S.activeEngineBuild = S.bests[0].calibration.build;
    S.engineFallbackBuild = S.activeEngineBuild===S.settings.enginePath ? null : S.activeEngineBuild;`);
    code=change(code,'  const root = state.bests[index], extra = root?.annotationSearch;',
      `  const root = state.bests[index], extra = root?.annotationSearch;
  if (state===S && brilliant && S.settings.classifyLines===1 &&
    !reusable(extra,panelContextKey(index),root?.calibration?.build,S.positions[index].fen,reviewDepth())) return root;`);
    code=change(code,'        if (extra?.key === key && extra.count >= count) {',
      `        if (extra?.key === key && extra.count >= count &&
          (!targeted || reusable(extra,key,S.bests[i].calibration?.build,positions[i].fen,reviewDepth()))) {`);
  }
  return plain(read('engine/uci.js'))+'\n'+plain(code);
}

export function instance(arm,scenario={}) {
  const clock=loop(),output=[],record={workers:[],searches:[],protocolErrors:[]};
  const Worker=scriptedWorker(scenario,clock,record,()=>api);
  const browserAPI={storage:{local:{}}};
  const warnings=[];
  const api=runInNewContext(program(arm),{Worker,browserAPI,document:{hidden:false},output,
    console:{warn:(...args)=>warnings.push(args.map(String))},Date:{now:()=>clock.now()+5000},
    setTimeout:clock.add,clearTimeout:clock.clear,structuredClone,Chess,
    expectedPoints,SF19_OUTCOME,calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,
    moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP,reviewButtonSummary,brilliantMoves,reusable});
  return {api,output,record,clock,warnings};
}
