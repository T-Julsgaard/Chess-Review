// Independent cold probes for the development sample, plus a deeper sensitivity check.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {Engine as Host, engineConfig} from '../../tools/calibration/engine.mjs';
import {hash} from '../../tools/calibration/io.mjs';
import {a,setup,close,file,fromRoot,records,dir,read,save,fingerprint} from './open-great-inputs.mjs';

const {Engine} = await fromRoot('engine/uci.js');
const {CoherentProgress} = await fromRoot('engine/progress.js');
const {criticalReply} = await fromRoot('lib/game-statistics.js');
const {SF19_OUTCOME} = await fromRoot('lib/public-scoring.js');
const config = await engineConfig(file,{kind:'depth',value:16});
assert.equal(config.majorVersion,19);
const workers = 4;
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


const pool = [];
try {
  for (let j=0;j<workers;j++) pool.push(new Engine(file));
  await Promise.all(pool.map(e=>e.setOptions({Hash:16,'Skill Level':20,UCI_ShowWDL:false})));
  for(const e of pool) assert.match(e.identity,/^Stockfish 19\b/);
  for (let k=0;k<50;k++) {
    const input = dir+'/case-'+k+'.json', out = dir+'/repeat-'+k+'.json';
    if (!existsSync(input)) break;
    const digest = hash(readFileSync(input));
    if (existsSync(out)) {
      assert.equal(read(out).digest,digest);
      assert.equal(read(out).key,key);
      continue;
    }
    const {game} = read(input);
    const s = setup(k);
    const data = read(dir+'/'+k+'.json');
    assert.equal(data.id,records[k].id);
    const jobs = [];
    // Verify that a separate cold search reproduces the captured iterations.
    if (k<15) for (const row of game.rows) if (!row.protected) jobs.push({row,depth:10});
    // Take one deterministic example per game and capture stratum from
    // newly eligible large gaps. This is a stability check, not chess truth.
    for (const recapture of [false,true]) {
      const row = game.rows.filter(r=>r.wide && !r.old && r.gap>=15 && r.recapture===recapture)
        .sort((x,y)=>hash(k+'-'+x.i).localeCompare(hash(k+'-'+y.i)))[0];
      if (row) jobs.push({row,depth:18});
    }
    let next=0;
    const rows = new Array(jobs.length);
    await Promise.all(pool.map(async e=>{
      while (next<jobs.length) {
        const j=next++, {row,depth}=jobs[j], i=row.i;
        const fen=s.positions[i].fen, history=a.call('searchHistory',s.positions,i);
        const host=e.worker.host;
        host.lines.length=0;
        const start=performance.now();
        const result=await e.analyse(fen,depth,2,history,null,{cold:true});
        const ms=performance.now()-start;
        const progress=new CoherentProgress(fen,2);
        let nodes;
        for(const line of host.lines) {
          const snap=progress.observe(line);
          if(snap?.lines[0].depth===depth) nodes=Number(/\bnodes (\d+)/.exec(line)?.[1]);
        }
        assert(nodes>0);
        const orig=data.rows.find(r=>r.i===i);
        const prefix = orig.trace[depth];
        const facts = x => x.lines.map(l=>[l.pv.split(' ')[0],l.score.cp,l.score.mate,l.depth,l.bound]);
        const exact = prefix && JSON.stringify(prefix.result.lines)===JSON.stringify(result.lines);
        const agreement = prefix && JSON.stringify(facts(prefix.result))===JSON.stringify(facts(result));
        const reply=criticalReply(s.positions[i],s.positions[i+1].color,result,SF19_OUTCOME,15);
        const played=orig.trace[16].result.bestmove;
        rows[j]={i,depth,ms,nodes,exact,agreement,equalWork:prefix?.nodes===nodes,recapture:row.recapture,
          same:reply?.move===played,held:reply?.move===played && reply.critical && result.score.mate==null,
          result};
      }
    }));
    save(out,{key,digest,rows});
    console.log(k+1,'games checked',jobs.length,'searches');
  }
} finally {
  for (const e of pool) e.terminate();
  close();
}
