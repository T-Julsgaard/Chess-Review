import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import {condition,queueMonitor} from './idle.js';
import {Chess} from '../../../lib/chess.js';
import {read,dir,assembled,own} from './assemble.mjs';
import {decide,opened,advance,scores} from './policy.js';
import {verify,changed} from './oracle.mjs';
import {gameId,pgn,ids} from './fixture.js';

const state=()=>({owner:null,foreground:null,analyzing:false,retrying:null,activeWrites:0,pending:new Map(),saving:new WeakMap()});

test('panel owner survives an undefined fulfillment and the final save can outlive it',async()=>{
  const idle=queueMonitor(),ctx=state(),text=read('analysis.js');
  const timers=[];
  // Use the real owner/timer/finally lifecycle. A root without lines skips
  // search. Mark the job dirty so finally issues the synthetic pending save.
  const app=runInNewContext(text.slice(text.indexOf('function stopPanelPrecalculation()'),
      text.indexOf('async function requestPanelLines()'))+
    '\n({start:schedulePanelPrecalculation,stop:stopPanelPrecalculation,owner:()=>panelWarmJob})',{
    panelWarmJob:null,enginePanelLineCount:()=>1,panelContextKey:()=>1,
    S:{settings:{classifyLines:1},brilliantChecks:[0],bests:[null],positions:[{}]},
    waitForBackgroundAnalysis:async()=>true,
    setTimeout:fn=>timers.push(fn),clearTimeout:()=>{},
    saveToLibrary:()=>{ctx.activeWrites++;return new Promise(()=>{});}
  });
  app.start();
  ctx.owner=app.owner();
  assert.equal(await condition(()=>idle(ctx)),false);
  ctx.owner.dirty=true;
  timers.shift()();
  assert.equal(idle(ctx),false);
  assert.equal(await ctx.owner.promise,undefined);
  await assert.rejects(condition(()=>ctx.owner.promise),/boolean/);
  assert.equal(ctx.activeWrites,1);
  assert.equal(await condition(()=>idle(ctx)),false);
  ctx.activeWrites=0;
  assert.equal(await condition(()=>idle(ctx)),true);
  app.start();
  assert.equal(app.owner(),ctx.owner);
  app.stop();
  ctx.owner=app.owner();
  assert.equal(idle(ctx),true);
});

test('replacement, cancellation, rejection and retry are distinct idle states',async()=>{
  const ctx=state(),idle=queueMonitor();
  const a=Promise.withResolvers(),b=Promise.withResolvers();
  ctx.owner={promise:a.promise};
  assert.equal(idle(ctx),false);
  ctx.owner={promise:b.promise};
  a.resolve(true);
  await a.promise;
  assert.equal(idle(ctx),false);
  b.resolve(false);
  await b.promise;
  assert.equal(idle(ctx),true);
  for(const key of ['foreground','analyzing','retrying','activeWrites']){
    assert.equal(idle({...ctx,[key]:1}),false);
  }
  const snapshot={failed:false};
  ctx.pending.set('test',snapshot);
  assert.equal(idle(ctx),false);
  snapshot.failed=true;
  ctx.saving.set(snapshot,Promise.resolve());
  assert.equal(idle(ctx),false);
  ctx.saving.delete(snapshot);
  assert.equal(idle(ctx),true);
  ctx.owner={promise:Promise.reject(Error('synthetic rejection'))};
  assert.equal(idle(ctx),false);
  await Promise.resolve();
  assert.throws(()=>idle(ctx),/synthetic rejection/);
  ctx.owner=null;
  assert.equal(idle(ctx),true);
});

test('full application assembly is pinned to each save site and modules parse without launching a browser',()=>{
  const text=read('analysis.js');
  const chess=new Chess();
  chess.loadPgn(pgn);
  assert.equal(chess.history().length,20);
  assert(read('scripts/bench/engine-preservation-client.js').includes(read(dir+'/fixture.js').split('\n')[0].slice(7)));
  const check=input=>execFileSync(process.execPath,['--input-type=module','--check'],{input});
  for(const name of own.filter(n=>n.endsWith('js')))check(read(dir+'/'+name));
  for(const arm of ['stock','guarded']){
    const app=assembled(text,arm);
    check(app);
    for(const kind of ['lines','mode','primary','flush','annotation','import'])
      assert.equal(app.split("saveToLibrary('"+kind+"'").length,2);
    assert(app.includes('(async function main()'));
    assert.equal(app.includes('decide(snapshot.origin'),arm==='guarded');
    assert.equal(app.includes("if(!_pendingReviewSaves.size && rememberReviewJob())location.reload()"),arm==='guarded');
  }
  assert.throws(()=>assembled(text.replace('const saved = saveToLibrary();','const saved = ignored();'),'stock'));
  assert.doesNotMatch(read(dir+'/actions.js'),/\b(saveToLibrary|applyGame|retryReviewSaves|startAnalysis)\(/);
});

test('compare all submitted saves with their own base and preserve previously verified replies',()=>{
  const record={pgn,bests:[{score:3},{}],evals:[3,0],engineBuild:'nnue',settingsKey:'A'};
  const row={pgn};
  const base=opened('one',record);
  const allow=(proposed,kind,current=record)=>decide(base,current,row,'one',proposed,kind)==='allow';
  const next={...record,engineBuild:'sf19lite'};
  assert(!allow(next,'primary'));
  assert.equal(decide(base,record,row,'one',next,'primary',true),'allow');
  assert.equal(decide(base,next,row,'one',record,'primary',true),'changed');
  assert(!allow(next,'unknown'));
  assert(!allow({...record,pgn:'other'},'primary'));
  for(const kind of ['flush','lines','mode','import','annotation']){
    assert(!allow(next,kind));
    assert(!allow({...record,evals:[4,0]},kind));
    assert(allow({...record,settingsKey:'B'},kind));
    assert(!allow(record,kind,next));
    assert(!allow(record,kind,{...record,settingsKey:'B'}));
  }
  assert(!allow(record,'primary',next));
  const extra={...record,bests:[{score:3,annotationSearch:{move:'a'}},{}]};
  assert.equal(scores(extra),scores(record));
  assert(allow(extra,'flush'));
  assert(!allow(record,'flush',extra));
  advance(base,extra);
  assert(!allow(record,'mode',extra));
  assert(allow(extra,'mode',extra));
  assert.equal(decide(opened('one',record,true),record,row,'one',record,'primary'),'changed');
  assert.equal(decide(opened('one',record),record,row,'two',record,'mode'),'changed');
  assert.equal(decide(opened('one',null),null,null,'one',record,'primary'),'allow');
  assert.equal(decide(opened('one',null),null,null,'one',record,'mode'),'changed');
});

const life={attached:[],detached:[],remaining:0,reviews:0};
function fixture(arm) {
  const events=[],guarded=arm==='guarded';
  for(const name of ids) {
    const id=gameId(name);
    const old={id,raw:'c'.repeat(64),evidence:'a'.repeat(64),row:'e'.repeat(64),build:'nnue',
      favorite:name!=='seed',annotations:0,preferred:'sf19lite',key:['moves']};
    const fresh={...old,evidence:'b'.repeat(64),raw:'d'.repeat(64),build:'sf19lite'};
    function view(row,primary=0,kind=null,result='saved'){
      const results=primary?[{kind:'primary',result:'saved',build:row.build,confirmed:false}]:[];
      if(kind)results.push({kind,result,build:row.build,confirmed:false});
      return {id:row.id,primary,restored:!primary,mounts:1,evidence:row.evidence,mode:'moves',
        label:row.build==='nnue'?'Stockfish 18 NNUE':'Stockfish 19 Lite',build:row.build,results,engine:'sf19lite',
        workers:primary,go:primary,pending:0,failed:Number(result==='failed'),attempts:results.length-Number(result==='changed'),
        notice:null,errors:[],external:0,archive:false,registered:name!=='removed',reads:1};
    }
    const t={before:old,a:view(old),final:old};
    if(name==='seed') t.a=view(old,1);
    else if(name==='import'){
      t.a.id=gameId('seed');
      t.after={...view(old,0,'import'),mounts:2};
    }else if(['historical','removed'].includes(name)){
      t.a=guarded?{...view(old),archive:true,notice:{text:'Saved Stockfish 18 review · read-only',button:null}}:view(fresh,1);
      t.reload=guarded?t.a:view(fresh);
      t.firstSave=t.final=guarded?old:fresh;
    }else{
      const lines=name==='lines',collision=name!=='recover';
      if(['recover','retry'].includes(name)){
        t.denied={...view(old,0,'mode','failed'),pending:1,notice:{text:'1 review has not been saved.',button:'Retry saving'}};
        t.afterFailure=old;
      }
      t.after={...view(old,0,lines?'lines':'mode',guarded&&collision?'changed':'saved'),
        go:+lines,lines:lines?2:1,mode:lines?'moves':'context',notice:guarded&&collision?changed:null};
      if(collision) {
        t.b=view(old);t.reanalysis=view(fresh,1);t.replacement=fresh;
        t.reanalysis.results[0].confirmed=true;
        if(lines)t.single={...t.after,lines:1};
        t.row=t.single||t.after;
        t.afterWrite=t.afterRow=guarded?fresh:old;
        if(guarded){t.refresh=view(fresh); t.afterRefresh=fresh;}
        t.reload=view(fresh,guarded?0:1);t.final=fresh;
      } else {
        t.afterWrite={...old,key:['context']};
        t.compatible={...view(old,0,'lines'),lines:2,go:1};
        t.single={...t.compatible,lines:1};
        t.afterLines=old;t.reload=view(old);
      }
    }
    events.push({type:'start',arm,name},{type:'trial',arm,name,trace:structuredClone(t)});
  }
  const records=ids.map(gameId).sort();
  events.push({type:'done',arm,records,keys:records.map(id=>'analysis:'+id)});
  return JSON.parse(JSON.stringify(events));
}

test('offline oracle rejects stale overwrites, stale UI, fabricated reanalysis, contact and worker leakage',()=>{
  for(const arm of ['guarded','stock']){
    const events=fixture(arm);
    const {rows,unobserved}=verify(events,life,arm);
    assert.equal(rows.length,8);
    assert.deepEqual(unobserved,['annotation','flush']);
    for(const change of [
      t=>t.row.reads++,
      t=>t.afterWrite.raw='b'.repeat(64),
      t=>t.reanalysis.primary=0,
      t=>t.after.external++,
      t=>t.after.notice={text:'Unexpected',button:null}
    ]){
      const changed=structuredClone(events);
      const t=changed.find(e=>e.trace&&e.name==='mode').trace;
      change(t);
      if(arm==='stock'&&t.afterWrite.raw==='b'.repeat(64))t.afterWrite.evidence='b'.repeat(64);
      assert.throws(()=>verify(changed,life,arm));
    }
    assert.throws(()=>verify(events,{...life,remaining:1},arm));
  }
});
