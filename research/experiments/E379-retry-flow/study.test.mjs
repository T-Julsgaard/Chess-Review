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
import {code,baseline} from './source.mjs';
import {canonical,primary,merged} from '../E375-interrupted-save/policy.js';
import {exercise,trials} from './protocol.js';
import {verify,invariant} from './oracle.mjs';
import {sources as savedSources} from '../E375-interrupted-save/source.mjs';

// Only exercise wiring here. The decisive DOM checks require Chrome.
function fakeDocument() {
  function node(tag) {
    const children=[],attrs={},events={};
    let text='';
    return {tag,nodeType:1,hidden:false,
      get textContent(){return children.length?children.map(n=>n.textContent).join(''):text;},
      set textContent(value){children.length=0; text=value;},
      get firstChild(){return children[0]||null;},
      append(...items){children.push(...items);},
      querySelector(name){return children.find(n=>n.tag===name);},
      contains(){return false;},
      getClientRects(){return [1];},
      setAttribute(k,v){if(k==='hidden') this.hidden=true; attrs[k]=v;},
      getAttribute(k){return attrs[k];},
      replaceChildren(...items){children.splice(0,children.length,...items);},
      addEventListener(name,fn){events[name]=fn;},
      click(){events.click();}
    };
  }
  return {body:node('body'),createElement:node,createTextNode:text=>({nodeType:3,textContent:text})};
}

test('pinned extraction and syntax',()=>{
  savedSources(baseline);
  for(const arm of ['stock','guarded'])
    execFileSync(process.execPath,['--input-type=module','--check'],{input:code(arm)});
});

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
        document:fakeDocument(),setTimeout:fn=>setTimeout(fn,1),clearTimeout,chrome:{storage:{local:storage}},navigator:{locks},console:{warn(){}},structuredClone,crypto,TextEncoder,
        Chess,expectedPoints,SF19_OUTCOME,calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,
        moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP,reviewButtonSummary,brilliantMoves,trimLibrary,
        reusable,catalog,canonical,primary,merged});
      return {api,close:()=>dropped.resolve(false)};
    },
    barrier:()=>tail
  };
}

test('exercise all schedules and reject false indications of success',async()=>{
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
    e=>e[0].trace.afterFlush.history='a'.repeat(64),
    e=>e.find(x=>x.name==='late-both'&&x.arm==='guarded').trace.final.awards.push(0),
    e=>e.find(x=>x.name==='late-flush'&&x.arm==='guarded').trace.afterFlush.raw='changed',
    e=>e.find(x=>x.name==='recover').trace.click.during.busy=false,
    e=>e.find(x=>x.name==='stale-retry').trace.finish.state.clickable=false,
    e=>e.find(x=>x.name==='stale-final'&&x.arm==='guarded').trace.status.warn=true,
    e=>e.at(-1).keys.pop()
  ]) {
    const copy=structuredClone(sample);
    edit(copy);
    assert.throws(()=>verify(copy,lifecycle));
  }
  assert.throws(()=>verify(sample,{...lifecycle,remaining:1}));
  assert.deepEqual(invariant(sample),invariant(structuredClone(sample)));
});
