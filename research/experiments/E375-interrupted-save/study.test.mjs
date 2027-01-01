import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {reviewButtonSummary} from '../../../lib/button-preview.js';
import {brilliantMoves} from '../../../lib/brilliant-moves.js';
import {trimLibrary} from '../../../lib/library-capacity.js';
import {reusable,catalog} from '../E372-saved-verification/policy.mjs';
import {code,checkRuntime} from './source.mjs';
import {canonical,primary,merged} from './policy.js';
import {exercise,trials} from './protocol.js';
import {verify,invariant} from './oracle.mjs';

test('runtime sources pinned and generated ES modules parse',()=>{
  checkRuntime();
  for(const arm of ['stock','guarded'])
    execFileSync(process.execPath,['--input-type=module','--check'],{input:code(arm)});
});

test('same score does not authorize applying a proof to another history or settings key',()=>{
  const current={pgn:'synthetic',settingsKey:'A',bests:[{score:0},{}]};
  const proposed=structuredClone(current);
  proposed.bests[0].annotationSearch={ok:true};
  const delta={index:0,base:primary(current)};
  const apply=(c,p)=>merged(c,p,delta,(_i,extra)=>extra.ok);
  assert.deepEqual(apply(current,proposed),proposed);
  assert.deepEqual(apply(proposed,proposed),proposed);
  assert.throws(()=>apply({...current,pgn:'changed'},proposed));
  assert.throws(()=>apply({...current,settingsKey:'B'},proposed));
  assert.throws(()=>apply(current,{...proposed,pgn:'changed'}));
  assert.throws(()=>apply(undefined,proposed));
  assert.throws(()=>apply(current,current));
  assert.equal(current.bests[0].annotationSearch,undefined);
});

// This is a wiring precheck only. Real storage and Web Lock behavior require
// the two sequential fresh extension runs after freezing the sources.
function precheck() {
  const values={};
  let tail=Promise.resolve();
  const storage={
    async get(keys) {
      const row={};
      for (const key of [keys].flat()) if (Object.hasOwn(values,key)) row[key]=structuredClone(values[key]);
      return row;
    },
    async set(rows) { Object.assign(values,JSON.parse(JSON.stringify(rows))); },
    async remove(){throw Error('unexpected cleanup');}
  };
  return {
    result:()=>values,
    async open(arm) {
      const dropped=Promise.withResolvers();
      const locks={request(key,commit) {
        assert.equal(key,'chess-review-library');
        const result=tail.then(()=>Promise.race([dropped.promise,commit()]));
        tail=result.catch(()=>{});
        return result;
      }};
      const text=code(arm).replace(/^import .+;$/gm,'')+'\nglobalThis.audit';
      const api=runInNewContext(text,{window:{addEventListener(){},removeEventListener(){}},
        chrome:{storage:{local:storage}},navigator:{locks},console:{warn(){}},structuredClone,crypto,TextEncoder,
        Chess,expectedPoints,SF19_OUTCOME,calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,
        moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP,reviewButtonSummary,brilliantMoves,trimLibrary,
        reusable,catalog,canonical,primary,merged});
      return {api,close:()=>dropped.resolve(false)};
    },
    async waitUntilBlocked(doc) {
      for(let i=0;i<100&&!doc.api.blocked();i++) await new Promise(resolve=>setImmediate(resolve));
      assert(doc.api.blocked());
    },
    barrier:()=>tail
  };
}

test('exercise storage-boundary scripts, reject tampering and preserve independent results',async()=>{
  const host=precheck(),events=[];
  for(const spec of trials) {
    const trace=await exercise(spec,host);
    events.push({type:'trial',...spec,elapsed:1,trace});
  }
  const store=host.result();
  events.push({type:'done',workers:0,keys:Object.keys(store).sort(),records:store.library.map(r=>r.id).sort()});
  const sample=JSON.parse(JSON.stringify(events));
  const lifecycle={attached:[],detached:[],remaining:0};
  const {rows}=verify(sample,lifecycle);
  assert.equal(rows.length,12);
  for (const edit of [
    e=>e[0].trace.final.score++,
    e=>e.find(x=>x.name==='same-index'&&x.arm==='guarded').trace.final.awards.push(0),
    e=>e.find(x=>x.name==='interrupt').trace.interrupted.primary='stale',
    e=>e.find(x=>x.name==='simultaneous'&&x.arm==='guarded').trace.final.stored.pop(),
    e=>e.at(-1).keys.pop()
  ]) {
    const copy=structuredClone(sample);
    edit(copy);
    assert.throws(()=>verify(copy,lifecycle));
  }
  assert.throws(()=>verify(sample,{...lifecycle,remaining:1}));
  assert.deepEqual(invariant(sample),invariant(structuredClone(sample)));
});
