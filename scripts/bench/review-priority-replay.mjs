// Compare the classifiers and estimate the cost of the different schedules
// without rerunning the 100-game engine workload.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {Engine as Host,engineConfig} from '../../tools/calibration/engine.mjs';
import {mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inputs,archive,dir,read,save,pgn} from './review-priority-inputs.mjs';
import {median,sum,elapsed,greatCounts} from './two-line-metrics.mjs';

const {games,records}=await inputs();
const root=mkdtempSync(dir+'/replay-')+'/app';
archive(root,[':(top,glob)*.js','lib','engine','package.json','tests/helpers/app.mjs','data/book.json','data/calibration.json']);
const {app,loadGame}=await import(pathToFileURL(resolve(root,'tests/helpers/app.mjs')));
const fromRoot=path=>import(pathToFileURL(resolve(root,path)));
const {Engine}=await fromRoot('engine/uci.js');
const {verifySf19Offer}=await fromRoot('lib/calibrated-search.js');
const cleanup=[],a=app({after:f=>cleanup.push(f)});
a.context.__book=read(root+'/data/book.json').epd;
a.run('BOOK=__book; CALIB=__publicCalibration');
const observed=new Set(), only=a.run('onlyGoodReply');
a.replace('onlyGoodReply',(i,s)=>{observed.add(i-1);return only(i,s);});

// Run the separate sacrifice checks once, then replay identical evidence
// against the full and priority caches. No timed browser job depends on them.
let engine;
async function verify(s,k,indices,record) {
  const file=dir+'/offer-'+k+'.json';
  if (!existsSync(file)) {
    if(!engine) {
      const path=resolve(root,'engine/stockfish-19-lite-single.js');
      await engineConfig(path,{kind:'nodes',value:200000});
      globalThis.Worker=class {
        constructor() {
          const host=this.host=new Host(path);
          createInterface({input:host.child.stdout}).on('line',data=>this.onmessage?.({data}));
          host.child.once('exit',()=>{if(!this.closed)this.onerror?.({message:'unexpected exit'});});
        }
        postMessage(line){this.host.send(line);}
        terminate(){this.closed=true;this.host.close();}
      };
      engine=new Engine(path);
      engine.buildKey='sf19lite';
    }
    const items=[];
    for(const i of indices) {
      const fen=s.positions[i].fen,history=a.call('searchHistory',s.positions,i);
      await engine.setOptions({Hash:32,'Skill Level':20,UCI_ShowWDL:true,UCI_LimitStrength:false});
      const proof=await verifySf19Offer(engine,{fen,history,played:games[k].moves[i],interrupted:()=>false});
      assert(proof);
      let extra=record.rows.find(r=>r.i===i)?.results[16].result;
      if(!extra) {
        await engine.setOptions({Hash:16,'Skill Level':20,UCI_ShowWDL:false});
        extra=await engine.analyse(fen,16,2,history,null,{cold:true});
      }
      items.push({i,proof,extra});
    }
    save(file,{id:record.id,fingerprint:record.fingerprint,items});
  }
  const cached=read(file);
  assert.equal(cached.id,record.id);
  assert.equal(cached.fingerprint,record.fingerprint);
  assert.deepEqual(cached.items.map(p=>p.i),indices);
  return cached.items;
}

function classify(s,record,selected,verified=[]) {
  s.bests=structuredClone(record.scored.map(r=>r.result));
  s.evals=s.bests.map((r,i)=>a.call('whiteRel',r.score,s.positions[i].fen));
  s._sacCache=[]; s._forcedCache=[];
  for(const row of record.rows) {
    if(selected && !selected.has(row.i))continue;
    assert(a.call('rememberAnnotationSearch',row.i,a.call('panelContextKey',row.i),2,row.results[16].result,false));
  }
  for(const {i,proof,extra} of verified) {
    assert(a.call('rememberAnnotationSearch',i,a.call('panelContextKey',i),2,extra,false));
    s.bests[i].offerSearch={...proof,key:a.call('offerSearchKey',s,i+1)};
    assert(a.call('validOfferSearch',s.bests[i].offerSearch,s,i+1));
  }
  observed.clear();
  a.call('computeDerived');
  if(!verified.length)assert.deepEqual([...observed],record.gates);
  return structuredClone({
    labels:s.classif.slice(1),grades:s.moveGrades.slice(1),offers:s.offerChecks,brilliant:s.brilliantChecks,
    accuracy:s.acc,calibrated:s.calibrated,critical:['w','b'].map(c=>s.gameStats[c].critical)
  });
}
function timings(record,required,eligible) {
  const ms=row=>row.results[16].ms;
  const primary=record.scored.map(r=>r.ms);
  const all=record.rows.map(ms);
  const priority=record.rows.filter(r=>required.has(r.i)).map(ms);
  const later=record.rows.filter(r=>!required.has(r.i) && eligible.has(r.i)).map(ms);
  const times=[1,2,4].map(workers=>{
    const first=elapsed(primary,workers), rest=elapsed(priority,workers);
    return {workers,full:first+elapsed(all,workers),priority:first+rest,first,advanced:elapsed(later,workers)};
  });
  return {roots:all.length,ready:priority.length,advanced:later.length,times,
    workSaved:1-(sum(primary)+sum(priority))/(sum(primary)+sum(all)),
    secondWorkSaved:1-sum(priority)/sum(all)};
}
const rows=[];
try {
  for(const [k,record] of records.entries()) {
    const game=games[k],s=loadGame(a,pgn(game));
    s.activeEngineBuild='sf19lite';
    s.players=Object.fromEntries(game.players.map(p=>[p.color,p]));
    s.searchPreviews=[]; s.clocks=[];
    Object.assign(s.settings,{enginePath:'sf19lite',engineDepth:16,engineSkill:20,classifyLines:2,engineLines:2});
    const deferred=classify(s,record,new Set());
    const required=new Set([0,...record.gates,...deferred.offers,...deferred.brilliant]);
    const priority=classify(s,record,required);
    // Outside the first 15 games, the reference contains every Great gate
    // but no other second-pass rows. Only the complete panel tests omission.
    const reference=classify(s,record);
    const comparison=greatCounts(reference.labels,priority.labels);
    assert.deepEqual(priority.labels,reference.labels);
    assert.deepEqual(priority.grades,reference.grades);
    for(const mode of [deferred,priority]) {
      assert.deepEqual(mode.accuracy,reference.accuracy);
      assert.deepEqual(mode.calibrated,reference.calibrated);
      assert.deepEqual(mode.offers,reference.offers);
    }
    const row={plies:s.total,gates:record.gates.length,offers:reference.offers.length,comparison,
      deferred:greatCounts(reference.labels,deferred.labels)};
    if(record.full) {
      const eligible=new Set(['w','b'].flatMap(c=>priority.calibrated[c].moves.filter(m=>m.eligible).map(m=>m.ply-1)));
      const advanced=classify(s,record,new Set([...required,...eligible]));
      assert.deepEqual(advanced.critical,reference.critical);
      assert.deepEqual(advanced.grades,reference.grades);
      row.times=timings(record,required,eligible);
      row.early=priority.critical.filter(Boolean).length;
      row.filled=advanced.critical.filter(Boolean).length;
    }
    if(reference.offers.length) {
      const checks=await verify(s,k,reference.offers,record);
      const late=classify(s,record,null,checks), fast=classify(s,record,required,checks);
      assert.deepEqual(fast.labels,late.labels);
      assert.deepEqual(fast.grades,late.grades);
      assert.deepEqual(fast.calibrated,reference.calibrated);
      assert.equal(fast.offers.length+fast.brilliant.length,0);
      row.late=greatCounts(reference.labels,late.labels);
      for(const [i,label] of late.labels.entries()) {
        if (reference.labels[i]!==label) assert.equal(label,'brilliant');
      }
      row.awards=late.labels.filter(c=>c==='brilliant').length;
    }
    rows.push(row);
  }
} finally { engine?.terminate(); for(const f of cleanup)f(); }
const full=rows.filter(row=>row.times);
const total=(f,which=rows)=>sum(which.map(f));
const summary={games:rows.length,plies:total(r=>r.plies),gates:total(r=>r.gates),offers:total(r=>r.offers),
  lateChanges:total(r=>r.late?.changed||0),awards:total(r=>r.awards||0),
  lateLost:total(r=>r.late?.lost||0),lateAdded:total(r=>r.late?.added||0),
  great:total(r=>r.comparison.kept),deferredLost:total(r=>r.deferred.lost),
  fullGames:full.length,fullPlies:total(r=>r.plies,full),fullGreat:total(r=>r.comparison.kept,full),
  fullRoots:total(r=>r.times.roots,full),priorityRoots:total(r=>r.times.ready,full),
  advancedAdditional:total(r=>r.times.advanced,full),criticalReady:total(r=>r.early,full),criticalFilled:total(r=>r.filled,full),
  medianWorkSaved:median(full.map(r=>r.times.workSaved)),
  medianSecondWorkSaved:median(full.map(r=>r.times.secondWorkSaved)),
  schedule:[1,2,4].map(workers=>{
    const values=full.map(r=>r.times.times.find(t=>t.workers===workers));
    return {workers,medianSaving:median(values.map(v=>1-v.priority/v.full)),
      minSaving:Math.min(...values.map(v=>1-v.priority/v.full)),
      medianWithAdvanced:median(values.map(v=>1-(v.priority+v.advanced)/v.full))};
  })};
assert.equal(summary.great,115);
assert.equal(summary.criticalFilled,summary.fullGames*2);
assert.equal(summary.lateChanges,summary.awards);
save(dir+'/replay.json',{summary,rows});
console.log(JSON.stringify(summary));
