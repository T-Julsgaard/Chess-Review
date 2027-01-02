import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {inputs,read,save,dir,revision} from './review-priority-inputs.mjs';
import {median,sum} from './two-line-metrics.mjs';

const {records}=await inputs();
const partial=process.argv.includes('--partial');
const results=[], sources=new Set(), browsers=new Set();
const moves = r=>r.nav.map(n=>n.lines);
const exact=(x,y)=>assert.deepEqual(x,y);
const summarize=run=>{
  const {first,later,searches,nav,spec}=run;
  assert.equal(first.engine,'sf19lite');
  assert.equal(run.pool,spec.workers);
  assert(run.startVisible && run.visible);
  const primary=searches.filter(q=>q.busy && q.lines===1);
  const multi=searches.filter(q=>q.busy && q.lines===2);
  const demand=nav.filter(n=>!n.cached);
  const hit=nav.filter(n=>n.cached);
  const times=items=>items.length ? median(items.map(n=>n.panel)) : null;
  assert.equal(nav.at(-1).cached,true);
  assert.deepEqual(nav.at(-1).lines,nav.find(n=>n.i===nav.at(-1).i).lines);
  if(spec.mode==='priority') {
    assert(first.lines>=2);
    assert.deepEqual(first.great,later.great);
    assert.equal(first.cached,multi.length);
    for (const field of ['acc','scores','classes','grades']) exact(first[field],later[field]);
  }
  return {...spec,plies:run.starts-1,primaryMs:run.primary,readyMs:run.ready,
    great:first.great.length,laterGreat:later.great.length,advancedSides:first.critical.filter(Boolean).length,
    cached:first.cached,offers:first.offers.length,primarySearches:primary.length,
    rawWorkerMs:sum(searches.filter(q=>q.busy).map(q=>q.raw)),
    pacedWorkerMs:sum(searches.filter(q=>q.busy).map(q=>q.ms)),
    initialAlternatives:multi.length,laterAlternatives:searches.filter(q=>!q.busy&&q.lines===2).length,
    medianDrawMs:median(nav.map(n=>n.drawn)),maxDrawMs:Math.max(...nav.map(n=>n.drawn)),
    hits:hit.length,misses:demand.length,medianHitMs:times(hit),repeatMs:nav.at(-1).panel,
    medianMissMs:times(demand),maxWaitMs:Math.max(...nav.map(n=>n.panel))};
};
const get=(name,label,mode)=>{
  const path=dir+'/'+[name,label,mode].join('-')+'.json';
  if(partial && !existsSync(path))return null;
  const r=read(path);
  sources.add(r.sourceHash);
  browsers.add(r.browser);
  assert.equal([r.spec.name,r.spec.label,r.spec.mode].join(),[name,label,mode].join());
  return r;
};
for(const label of ['tactic','public','long']) {
  const full=get('desktop',label,label==='long'?'priority':'full');
  if (!full) continue;
  const record=label==='public'?records[0]:label==='long'?records[30]:null;
  if (record) {
    exact(full.first.scores,record.scored.map(({result:b})=>[b.bestmove,b.score,b.playedScore??null]));
    if (label==='public')for(const n of full.nav)exact(n.lines,record.rows.find(r=>r.i===n.i).results[16].result.lines);
  }
  for(const name of label==='long'?['desktop','low']:['desktop','mid','low']) {
    for(const mode of label==='long'?['priority']:['deferred','full','priority']) {
      const row=get(name,label,mode);
      if(!row)continue;
      exact(row.first.scores,full.first.scores);
      exact(row.first.acc,full.first.acc);
      if (mode!=='deferred') {
        exact(row.first.great,full.first.great);
        exact(row.first.classes,full.first.classes);
        exact(row.first.grades,full.first.grades);
        exact(moves(row),moves(full));
      }
      if(record && mode==='priority')exact(row.gates,record.gates);
      results.push(summarize(row));
    }
  }
}
assert.equal(sources.size,1);
assert.equal(browsers.size,1);
if(!partial) {
  assert.equal(results.length,20);
  const {summary}=read(dir+'/replay.json');
  assert.equal(summary.criticalFilled,summary.fullGames*2);
  assert.equal(summary.lateChanges,summary.awards);
  const baseline=get('desktop','public','full');
  const cpu=[];
  for(const name of ['desktop','low'])for(const mode of ['deferred','full','priority']){
    const row=read(dir+'/cpu-'+name+'-public-'+mode+'.json');
    assert.deepEqual(row.spec,get(name,'public',mode).spec);
    assert.equal(row.sourceHash,baseline.sourceHash);
    assert.equal(row.browser,baseline.browser);
    exact(row.first.scores,baseline.first.scores);
    exact(row.first.acc,baseline.first.acc);
    if(mode!=='deferred'){
      exact(row.first.classes,baseline.first.classes);
      exact(row.first.grades,baseline.first.grades);
      exact(row.later.classes,row.first.classes);
      exact(row.nav[0].lines,baseline.nav.find(n=>n.i===11).lines);
    }
    assert.equal(row.nav[0].i,11);
    exact(row.nav[0].lines,row.nav[1].lines);
    assert(row.nav[1].cached);
    assert(row.cpuSeconds.ready>0 && row.cpuSeconds.after>=row.cpuSeconds.ready);
    cpu.push({name,mode,...row.cpuSeconds,readyMs:row.ready,burstMs:row.burst.ms,
      maxSynchronousMs:Math.max(...row.burst.steps),repeatMs:row.nav[1].panel});
  }
  const output={revision,sourceHash:[...sources][0],browser:[...browsers][0],summary,results,cpu};
  save(dir+'/report.json',JSON.parse(JSON.stringify(output,(_,n)=>typeof n==='number'?+n.toFixed(5):n)));
}
for(const r of results) console.log([r.name,r.label,r.mode,r.readyMs,r.great,r.medianDrawMs,r.medianMissMs,r.repeatMs]
  .map(v=>typeof v==='number'?Math.round(v):v).join(' '));
