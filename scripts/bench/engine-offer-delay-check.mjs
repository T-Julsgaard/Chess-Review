// No browser or engine is needed for either replay mode. With no arguments,
// check the compact timing table. With scratch paths, also replay raw UCI events.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {revision,candidates,digest,schedule,verifyStartup,verifyPass} from './engine-offer-delay-plan.mjs';

const docs = 'docs/benchmarks/2026-12-30-engine-retirement/OFFER-DELAY';
const text = path => readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const json = path => JSON.parse(text(path));
const probe = json(docs+'-PROBE.json');
const probeSha256 = digest(text(docs+'-PROBE.json'));
const blocks = schedule('measure',probe);
const scheduleSha256 = digest(JSON.stringify(blocks));
const columns = ['id','repeat','kind','firstBudget','ms20k','ms200k','workerMs20k','workerMs200k'];
for (const [file,hash] of Object.entries(probe.hashes)) {
  if (file.startsWith('scripts/')) assert.equal(digest(text(file)),hash,file);
}
const round = value => Math.round(value*1000)/1000;

function expected(block,budget) {
  const full = probe.roots.find(r=>r.id===block.id).passes.find(p=>p.budget===budget);
  return {...full,queries:full.queries.slice(0,block.kind==='top'?1:2)};
}

function workerTimes(pass) {
  const durations = [];
  for (const line of pass.trace) {
    if (line.startsWith('>go ')) durations.push(0);
    const match = line.match(/^<info .*?\btime (\d+)/);
    if (match) {
      assert.ok(durations.length);
      durations[durations.length-1] = Math.max(durations.at(-1),Number(match[1]));
    }
  }
  assert.ok(durations.every(value=>value>0));
  return durations.reduce((a,b)=>a+b,0);
}

function checkNegativeControls(block,event) {
  // A malformed trace must fail independently of a successful worker result.
  const tests = [
    ['>setoption name Hash value 32','>setoption name Hash value 16'],
    ['>setoption name Clear Hash','>isready'],
    ['<readyok','<ignored'],
    ['>position fen ','>position startpos '],
    [' searchmoves ',' wrongmoves '],
    ['>go nodes ','>go depth '],
  ];
  for (const [from,to] of tests) {
    const pass = structuredClone(event.passes[0]);
    const hit = pass.trace.findIndex(line=>line.includes(from));
    assert.ok(hit>=0,from);
    pass.trace[hit] = pass.trace[hit].replace(from,to);
    assert.throws(()=>verifyPass(block,pass,'measure'));
  }
  const bad = structuredClone(event.passes[0]);
  bad.playedScore.cp++;
  assert.throws(()=>verifyPass(block,bad,'measure'));
}

function replay(root) {
  assert.match(root,/^scratch\/engine-offer-delay-[a-zA-Z0-9_-]+$/);
  const plan = json(root+'/plan.json'), record = json(root+'/timings.json');
  const bytes = readFileSync(root+'/events.ndjson');
  const events = bytes.toString('utf8').trimEnd().split('\n').map(s=>JSON.parse(s));
  assert.equal(digest(bytes),record.rawSha256);
  assert.equal(plan.phase,'measure');
  assert.equal(record.revision,revision);
  for (const key of ['revision','started','inputs','hashes','node','cpu','logicalCPUs','probeSha256'])
    assert.deepEqual(plan[key],record[key]);
  assert.equal(plan.probeSha256,probeSha256);
  assert.equal(record.inputs,digest(JSON.stringify(candidates)));
  assert.deepEqual(record.hashes,probe.hashes);
  assert.equal(record.browser,probe.browser);
  assert.equal(record.identity,probe.identity);
  assert.equal(record.logicalCPUs,1);
  assert.deepEqual(plan.blocks,blocks);
  assert.equal(events.length,blocks.length+2);
  assert.equal(record.observations.length,blocks.length);
  assert.equal(events.at(-1).type,'done');
  verifyStartup(events[0],'measure');
  assert.equal(events[0].identity,record.identity);
  assert.equal(events[0].handshakeMs,record.handshakeMs);
  assert.ok(events[0].trace.includes('<option name Threads type spin default 1 min 1 max 1'));
  assert.ok(events[0].trace.includes('<option name EvalFile type string default nn-61e7af4bb97d.nnue'));
  const checkAt = blocks.findIndex(b=>b.kind==='offer');
  checkNegativeControls(blocks[checkAt],events[checkAt+1]);
  const rows = blocks.map((block,i)=>{
    const event=events[i+1], snapshot=record.observations[i];
    assert.equal(event.type,'block');
    assert.equal(event.index,i);
    assert.deepEqual(event.passes.map(p=>p.budget),block.order);
    const passes=event.passes.map(p=>{
      const observed=verifyPass(block,p,'measure');
      assert.deepEqual(observed,expected(block,p.budget));
      return observed;
    });
    const {id,repeat,kind,order}=block, elapsedMs=event.passes.map(p=>p.elapsedMs);
    assert.deepEqual(snapshot,{id,repeat,kind,order,passes,elapsedMs});
    const sorted = [...event.passes].sort((a,b)=>a.budget-b.budget);
    return [id,repeat,kind,order[0],...sorted.map(p=>round(p.elapsedMs)),...sorted.map(workerTimes)];
  });
  const {started,finished,node,cpu,logicalCPUs,handshakeMs,rawSha256}=record;
  return {started,finished,node,cpu,logicalCPUs,handshakeMs:round(handshakeMs),rawSha256,
    rowsSha256:digest(JSON.stringify(rows)),rows};
}

const dirs = process.argv.slice(2);
let data;
if (dirs.length) {
  data={revision,probeSha256,scheduleSha256,columns,sessions:dirs.map(replay)};
  console.log('Replayed raw traces and seven negative controls per session');
} else data=json(docs+'-TIMINGS.json');
assert.equal(data.revision,revision);
assert.equal(data.probeSha256,probeSha256);
assert.equal(data.scheduleSha256,scheduleSha256);
assert.deepEqual(data.columns,columns);
assert.ok(data.sessions.length>0);
for (const key of ['started','rawSha256'])
  assert.equal(new Set(data.sessions.map(s=>s[key])).size,data.sessions.length);
const all = [];
for (const [session,run] of data.sessions.entries()) {
  assert.match(run.rawSha256,/^[a-f0-9]{64}$/);
  assert.equal(digest(JSON.stringify(run.rows)),run.rowsSha256);
  assert.equal(run.logicalCPUs,1);
  assert.equal(run.rows.length,blocks.length);
  let total = 0;
  for (const [i,row] of run.rows.entries()) {
    const {id,repeat,kind,order} = blocks[i];
    assert.equal(row.length,columns.length);
    assert.deepEqual(row.slice(0,4),[id,repeat,kind,order[0]]);
    assert.ok(row.slice(4).every(n=>Number.isFinite(n) && n>0));
    const [a,b,x,y]=row.slice(4);
    total+=a+b;
    if (repeat>=0) all.push({session,id,repeat,kind,order:order[0],base:a,added:b,
      delta:round(b-a),sum:round(a+b),worker20:x,worker200:y});
  }
  assert.ok(run.handshakeMs>0 && total+run.handshakeMs <= Date.parse(run.finished)-Date.parse(run.started));
}

function stats(rows,field) {
  const x = rows.map(r=>r[field]).sort((a,b)=>a-b), n=x.length;
  assert.ok(n>0);
  const median=round((x[Math.floor((n-1)/2)]+x[Math.floor(n/2)])/2);
  return {n,min:x[0],median,p95:x[Math.ceil(0.95*n)-1],max:x.at(-1),mean:round(x.reduce((a,b)=>a+b,0)/n)};
}
const split=rows=>({base:stats(rows,'base'),added:stats(rows,'added'),
  replaceDelta:stats(rows,'delta'),sum:stats(rows,'sum')});
console.log(probe.browser,data.sessions.map(s=>({started:s.started,handshakeMs:s.handshakeMs,cpu:s.cpu})));
for (const kind of ['top','offer']) {
  const rows = all.filter(r=>r.kind===kind);
  console.log(kind,'pooled'); console.table(split(rows));
  console.log('Worker-reported search ms'); console.table({
    base:stats(rows,'worker20'),added:stats(rows,'worker200')});
  for (const order of [20000,200000]) {
    const subset=rows.filter(r=>r.order===order);
    assert.equal(subset.length,rows.length/2);
    console.log('First budget',order); console.table(split(subset));
  }
  console.log('Added time by session');
  console.table(data.sessions.map((_,i)=>stats(rows.filter(r=>r.session===i),'added')));
  console.log('Added time by root');
  console.table(probe.selected.map(({id})=>({id,...stats(rows.filter(r=>r.id===id),'added')})));
  console.log('Maximum observed added delay',rows.reduce((a,b)=>a.added>b.added?a:b));
}
if (dirs.length) {
  const path=mkdtempSync('scratch/engine-offer-delay-summary-')+'/timings.json';
  const compact = JSON.stringify(data,null,2).replace(/\[\n\s+"[a-z]+",\n\s+-?\d+,\n\s+"(?:top|offer)",[^[]*?\]/g,
    row=>JSON.stringify(JSON.parse(row)));
  assert.deepEqual(JSON.parse(compact),data);
  writeFileSync(path,compact+'\n',{flag:'wx'});
  console.log('Verified compact table',path);
}
