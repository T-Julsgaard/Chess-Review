// Exercise the proposed scheduling rule through the product's classifier in
// memory. Do not patch the extension or publish preliminary scores.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {hash} from '../../tools/calibration/io.mjs';
import {a,setup,classify,broad,normal,close,fromRoot,records,dir,read,save,fingerprint} from './open-great-inputs.mjs';
import {policies, route, qualifies} from './open-great-metrics.mjs';

const {criticalReply} = await fromRoot('lib/game-statistics.js');
const {SF19_OUTCOME} = await fromRoot('lib/public-scoring.js');
const ordinary = a.run('onlyGoodReply');
const sig = hash(JSON.stringify([fingerprint,hash(readFileSync(import.meta.filename)),
  hash(readFileSync(new URL('open-great-metrics.mjs',import.meta.url)))]));
function replay(k, game, data) {
  const s = setup(k);
  a.replace('onlyGoodReply',ordinary);
  const gates = new Set(classify(normal).gates);
  assert.deepEqual([...gates],data.old);
  const expected = new Set(game.rows.filter(r=>qualifies(r,15)).map(r=>r.i));
  const indices = new Set(game.rows.filter(r=>route(r,policies.either10).check).map(r=>r.i));
  // These observations include only the scheduled depth-16 results. Skipped
  // ordinary positions remain absent throughout classification.
  for (const {i,proof,trace} of data.rows) {
    if (!indices.has(i)) continue;
    assert(a.call('rememberAnnotationSearch',i,a.call('panelContextKey',i),2,trace[16].result,false));
    if (proof) s.bests[i].offerSearch = {...proof,key:a.call('offerSearchKey',s,i+1)};
  }
  a.replace('classifyMove',normal);
  a.call('computeDerived');
  const before = structuredClone({scores:s.acc,calibrated:s.calibrated,labels:s.classif});
  a.replace('onlyGoodReply',(ply,state)=>{
    if (gates.has(ply-1)) return ordinary(ply,state);
    if (!indices.has(ply-1)) return false;
    const root = a.call('annotationRoot',ply-1,state);
    if (root?.lines?.[0]?.score?.mate != null) return false;
    const p = state.positions[ply];
    const reply = criticalReply(state.positions[ply-1],p.color,root,SF19_OUTCOME,15);
    return !!reply?.critical && reply.move === p.from+p.to+(p.promotion||'');
  });
  a.replace('classifyMove',broad);
  a.call('computeDerived');
  assert.deepEqual(structuredClone(s.acc),before.scores);
  assert.deepEqual(structuredClone(s.calibrated),before.calibrated);
  assert.equal(s.offerChecks.length+s.brilliantChecks.length,0);
  let additions=0,misses=0;
  for(let i=0;i<game.plies;i++) {
    const old = before.labels[i+1], next = s.classif[i+1];
    if (old!==next) {
      assert(['best','excellent'].includes(old));
      assert.equal(next,'great');
      additions++;
    }
    if(next==='great') assert(expected.has(i));
    if(expected.has(i) && next!=='great') misses++;
  }
  const labels = Array.from(s.classif);
  // A visit to a previously screened-out position must not silently change
  // the game's awards. Test with every remaining candidate now cached.
  for(const {i,trace} of data.rows) if(!indices.has(i)) {
    assert(a.call('rememberAnnotationSearch',i,a.call('panelContextKey',i),2,trace[16].result,false));
  }
  a.call('computeDerived');
  assert.deepEqual(Array.from(s.classif),labels);
  // Hold the schedule fixed but make the final label completely independent
  // of the opponent's last move. Earlier eligibility may only affect order.
  const uniform = new Set(game.rows.filter(r=>r.wide && r.gap>=15).map(r=>r.i));
  gates.clear();
  a.call('computeDerived');
  assert.deepEqual(structuredClone(s.acc),before.scores);
  assert.deepEqual(structuredClone(s.calibrated),before.calibrated);
  for (let i=0;i<game.plies;i++) {
    assert.equal(s.classif[i+1]==='great',uniform.has(i) && indices.has(i));
    assert.equal(s.classif[i+1]==='brilliant',before.labels[i+1]==='brilliant');
  }
  return {additions,misses,uniform:uniform.size};
}
try {
  let n=0;
  for (const [k] of records.entries()) {
    const file=dir+'/case-'+k+'.json', out=dir+'/scheduled-'+k+'.json';
    if (!existsSync(file)) break;
    const digest=hash(readFileSync(file));
    if (existsSync(out)) {
      const row=read(out);
      if (row.digest===digest && row.sig===sig) { n++; continue; }
    }
    const {game}=read(file);
    save(out,{sig,digest,...replay(k,game,read(dir+'/'+k+'.json'))});
    n++;
  }
  console.log(n,'schedules checked');
} finally { close(); }
