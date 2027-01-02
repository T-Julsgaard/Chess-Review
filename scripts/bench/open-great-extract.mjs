// Replay the pinned classifier with final sacrifice checks in both arms.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {hash} from '../../tools/calibration/io.mjs';
import {a,setup,classify,broad,normal,close,fromRoot,records,dir,read,save,fingerprint} from './open-great-inputs.mjs';

const {criticalReply} = await fromRoot('lib/game-statistics.js');
const {SF19_OUTCOME} = await fromRoot('lib/public-scoring.js');
const key = hash(JSON.stringify([fingerprint,hash(readFileSync(new URL('open-great-collect.mjs',import.meta.url))),8]));
const cacheKey = hash(JSON.stringify([key,hash(readFileSync(import.meta.filename))]));
function sample(s,i,entry) {
  const pos = s.positions[i+1];
  const played = pos.from + pos.to + (pos.promotion || '');
  const reply = criticalReply(s.positions[i],pos.color,entry.result,SF19_OUTCOME);
  return {nodes:entry.nodes,valid:!!reply,match:reply?.move===played,gap:reply?.gap ?? 0};
}
function extract(k, data) {
  const s = setup(k);
  assert.deepEqual(classify(normal).gates,data.old);
  assert.deepEqual(classify(broad).gates,data.wide);
  const primary = s.bests;
  const start = classify(normal);
  const protectedRoots = new Set([...start.gates,...s.brilliantChecks,...start.offers]);
  const attach = (i,result) => {
    assert(a.call('rememberAnnotationSearch',i,a.call('panelContextKey',i),2,result,false));
  };
  for (const {i,proof,trace} of data.rows) {
    attach(i,trace[16].result);
    if (proof) {
      primary[i].offerSearch = {...proof,key:a.call('offerSearchKey',s,i+1)};
      assert(a.call('validOfferSearch',primary[i].offerSearch,s,i+1));
    }
  }
  const old = classify(normal);
  const wide = classify(broad);
  assert.equal(wide.offers.length+s.brilliantChecks.length+s.greatChecks.length,0);
  for (const [i,label] of wide.labels.entries()) {
    if (label!==old.labels[i]) {
      assert.equal(label,'great');
      assert(['best','excellent'].includes(old.labels[i]));
    }
  }
  if (records[k].full) {
    // All searchable alternatives, including every excluded root.
    for(const r of records[k].rows) attach(r.i,r.results[16].result);
    assert.deepEqual(classify(normal).labels,old.labels);
    assert.deepEqual(classify(broad).labels,wide.labels);
  }
  const rows = data.rows.map(({i,trace,ms})=>{
    const pos = s.positions[i+1], last = s.positions[i];
    const played = pos.from+pos.to+(pos.promotion||'');
    const samples = Object.fromEntries(Object.entries(trace).map(([d,e])=>[d,sample(s,i,e)]));
    const {gap,nodes,valid,match} = samples[16];
    const [best,other] = trace[16].result.lines;
    const cp = l => l.score.cp ?? 100000 * Math.sign(l.score.mate);
    const isWide = wide.labels[i]==='great';
    if (isWide) assert(valid && match && gap>=5 && best.score.mate==null);
    return {i,ms,protected:protectedRoots.has(i),eligible:data.wide.includes(i),
      top:primary[i].bestmove===played,old:old.labels[i]==='great',wide:isWide,gap,nodes,samples,
      best:cp(best),second:cp(other),capture:!!pos.captured,check:pos.san.includes('+'),
      recapture:!!pos.captured && !!last.captured && pos.to===last.to,
      save:Math.abs(cp(best))<=50 && cp(other)<=-200,
      quiet:!pos.captured && !pos.san.includes('+') && !pos.promotion};
  });
  assert.equal(rows.filter(r=>r.wide).length,wide.labels.filter(c=>c==='great').length);
  assert.equal(rows.filter(r=>r.old).length,old.labels.filter(c=>c==='great').length);
  return {index:k,plies:s.total,full:records[k].full,rows,old:old.labels.filter(c=>c==='great').length,
    brilliant:old.labels.filter(c=>c==='brilliant').length,
    oldCandidates:data.old.length,wideCandidates:data.wide.length,offers:data.offers.length};
}

try {
  let n=0;
  for (const [k,r] of records.entries()) {
    const file = dir+'/'+k+'.json', out = dir+'/case-'+k+'.json';
    if (!existsSync(file)) break;
    const digest = hash(readFileSync(file));
    if (existsSync(out)) {
      const row = read(out);
      if (row.digest===digest && row.cacheKey===cacheKey) { n++; continue; }
    }
    const data = read(file);
    assert.equal(data.key,key);
    assert.equal(data.id,r.id);
    save(out,{cacheKey,digest,game:extract(k,data)});
    n++;
  }
  console.log(n,'games checked');
} finally { close(); }
