// Capture the actual completed iterations of a single cold two-line search.
// Lower depths are only for routing. Never score a move from a partial iteration.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {Engine as Host, engineConfig} from '../../tools/calibration/engine.mjs';
import {hash} from '../../tools/calibration/io.mjs';
import {a,setup,classify,broad,normal,close,file,fromRoot,records,dir,read,save,fingerprint} from './open-great-inputs.mjs';

const {Engine} = await fromRoot('engine/uci.js');
const {CoherentProgress} = await fromRoot('engine/progress.js');
const {verifySf19Offer} = await fromRoot('lib/calibrated-search.js');
const config = await engineConfig(file,{kind:'depth',value:16});
assert.equal(config.majorVersion,19);
const workers = 8;
const key = hash(JSON.stringify([fingerprint,hash(readFileSync(import.meta.filename)),workers]));
globalThis.Worker = class {
  constructor() {
    const host = this.host = new Host(file);
    createInterface({input:host.child.stdout}).on('line', data => this.onmessage?.({data}));
    host.child.once('exit',()=>{ if(!this.closed) this.onerror?.({message:'unexpected exit'}); });
  }
  postMessage(line) { this.host.send(line); }
  terminate() { this.closed = true; this.host.close(); }
};

async function collect(engine, s, i, offer) {
  const fen = s.positions[i].fen, history = a.call('searchHistory',s.positions,i);
  let proof;
  if (offer) {
    await engine.setOptions({Hash:32,'Skill Level':20,UCI_ShowWDL:true,UCI_LimitStrength:false});
    const p = s.positions[i+1];
    proof = await verifySf19Offer(engine,{fen, history, played:p.from+p.to+(p.promotion||''),interrupted:()=>false});
    assert(proof);
  }
  await engine.setOptions({Hash:16,'Skill Level':20,UCI_ShowWDL:false});
  const host = engine.worker.host;
  host.lines.length = 0;
  const start = performance.now();
  const result = await engine.analyse(fen,16,2,history,null,{cold:true});
  const ms = performance.now()-start;
  assert(a.call('validCandidateLines',i,2,result));
  const progress = new CoherentProgress(fen,2), trace = {};
  for (const line of host.lines) {
    const snapshot = progress.observe(line);
    if (!snapshot) continue;
    const d = snapshot.lines[0].depth;
    if (![8,10,12,14,16].includes(d)) continue;
    const nodes = Number(/\bnodes (\d+)/.exec(line)?.[1]);
    assert(nodes > 0);
    trace[d] = {nodes, result:snapshot};
  }
  assert.equal(trace[16]?.result.bestmove,result.bestmove);
  assert.deepEqual(trace[16].result.lines,result.lines);
  return {i,ms,proof,trace};
}
const pool = [];
const start = Date.now();
try {
  const limit = process.argv.includes('--pilot') ? 1 : 100;
  for (let k=0;k<limit;k++) {
    const path = dir+'/'+k+'.json';
    if (existsSync(path)) {
      const row = read(path);
      assert.equal(row.key,key);
      assert.equal(row.id,records[k].id);
      continue;
    }
    const s = setup(k);
    const old = classify(normal), wide = classify(broad);
    assert.deepEqual(old.offers,wide.offers);
    for(const i of old.gates) assert(wide.gates.includes(i));
    const indices = [...new Set([...wide.gates,...wide.offers,...s.brilliantChecks])];
    if (!pool.length) {
      for(let j=0;j<workers;j++) {
        const engine = new Engine(file);
        engine.buildKey = 'sf19lite';
        pool.push(engine);
      }
      await Promise.all(pool.map(e=>e.setOptions({Hash:16,'Skill Level':20,UCI_ShowWDL:false})));
      for(const e of pool) assert.match(e.identity,/^Stockfish 19\b/);
    }
    let next = 0;
    const rows = new Array(indices.length);
    await Promise.all(pool.map(async e=>{
      while (next < indices.length) {
        const j = next++, i = indices[j];
        const row = await collect(e,s,i,wide.offers.includes(i));
        const retained = records[k].rows.find(r=>r.i===i);
        if (retained) assert.deepEqual(row.trace[16].result.lines,retained.results[16].result.lines);
        rows[j] = row;
      }
    }));
    save(path,{id:records[k].id,key,fingerprint,old:old.gates,wide:wide.gates,offers:wide.offers,rows});
    console.log(k+1,'games',indices.length,'roots in game',Math.round((Date.now()-start)/1000),'seconds elapsed');
  }
} finally {
  for (const engine of pool) engine.terminate();
  close();
}
