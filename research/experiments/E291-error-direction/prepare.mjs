import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {queue,configs,digest} from '../E282-rating-models/evidence.mjs';
import {ledger as D4,cohort} from '../E282-rating-models/panel.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {mean} from '../E282-rating-models/metrics.mjs';
import {inputs} from '../E283-performance-review/candidate.mjs';
import {enrich} from '../E284-high-ratings/style.mjs';
import {choice} from '../E285-engine-performance/performance.mjs';
import {risk} from '../E289-beginner-validation/candidate.mjs';
import {builds,locked} from '../E289-beginner-validation/scores.mjs';
import {partition,ledger as D11,study as prior} from '../E290-beginner-peers/panel.mjs';
import {dependencies} from '../E290-beginner-peers/source.mjs';
import {board,predict} from '../E290-beginner-peers/board.mjs';
import {begin,pack,study,engines} from './base.mjs';
import {crossfit} from './folds.mjs';

const D10='research/datasets/D010-beginner-training';
const {save,finish}=await begin('prepare',[...dependencies,study+'/folds.mjs',D10+'/manifest.json',
  prior+'/source.mjs',prior+'/develop.json','research/experiments/E284-high-ratings/style.mjs',
  'research/experiments/E283-performance-review/candidate.mjs','research/experiments/E282-rating-models/moves.mjs']);
const {data,Chess,verifyArtifact,games,d004}=await cohort('train');
const receipt=data.receipt,admission=hash(json({...receipt,purpose:'collect'})),artifacts={};
const load=async(file,meta)=>{
  artifacts[file]=meta.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),meta,file));
};
async function trained(folder,name){
  const dir='research/experiments/'+folder;
  const t=await read(dir+'/train.json');
  await locked(t.code,t.revision);
  assert.equal(hash(json(receipt)),t.receipt);
  return load(dir+'/'+name+'.json.gz',t.model);
}
const e3=await trained('E283-performance-review','models'),e4=await trained('E284-high-ratings','models');
const riskModel=await trained('E289-beginner-validation','model'),second=await trained('E290-beginner-peers','model');
const calibration=await read('data/calibration.json'),dev=await read(prior+'/develop.json');
const database=await load(prior+'/expanded.json.gz',dev.expanded);
const parent=await read(D10+'/manifest.json'),manifest=await read(D11+'/manifest.json');
assert.equal(parent.admission,admission);assert.equal(manifest.admission,admission);
await locked(parent.code,parent.revision);await locked(manifest.code,manifest.revision);
const path=D10+'/train.json.gz';
const {reference,fit}=partition(await load(path,parent.files[path]));
assert.equal(hash(json(reference)),manifest.reference.sha256);
const inv=await read(D11+'/reference-scores.json'),book=await read(D4+'/observations.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.id,digest(inv.binding));assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.receipt,admission);assert.equal(inv.stage,'reference');
assert.equal(book.dataset,hash(json(d004)));assert.equal(book.admission,admission);
assert.deepEqual(inv.binding.protocols,await configs());assert.deepEqual(book.protocols,inv.binding.protocols);
const people=new Set(fit.flatMap(g=>g.players.map(p=>p.id)));
const rows=[],times=[];
let game=0;
function observe(g,role,scores,i){
  const t=performance.now(),styles=board(Chess,g.moves,g.timeControl,g.clock);
  times.push(performance.now()-t);
  const players=g.players.map(({color,rating,id},j)=>{
    assert(!people.has(id));people.add(id);
    const s=styles[color],x=enrich(e4.index,s);
    const style=({model,offset,center})=>({value:estimate(model,x)-offset,center});
    const alt=predict(second,s);
    return {game,role,fold:i%5,y:rating,gap:g.players[1-j].rating-rating,
      risk:risk(riskModel,s),style:style(e4.plain),timedStyle:s.complete?style(e4.timed):null,
      board:alt.plain,habits:Object.fromEntries(['development','earlyQueen','earlyRepeat','castle',
        'miss','loss','unsafe','trade','undefended','repeat','early_kingWalk','later_exposed',
        'early_activeMinor','later_overlook','freeTaken'].map(k=>[k,s.rich[k]]))};
  });
  for(const [e,n] of Object.entries(builds)){
    const [id,packed]=scores[n][i];
    assert.equal(id,digest(g));assert.equal(packed.length,g.moves.length);
    const pairs=packed.map(pair=>pair.map(decode)),b=new Chess();
    for(const [j,pair] of pairs.entries())verifyLegal(b,pair,g.moves[j]);
    const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
    for(const [j,{color}] of g.players.entries()){
      const moves=sides[color],x=inputs(moves,pairs,g.timeControl,g.clock);
      assert.equal(x.n,g.decisionCounts[color]);
      const quality=-mean(moves.map(r=>{
        const {wdl,cp}=choice(pairs[r.ply-1],calibration.quality.outcome);
        assert.equal(wdl,r.loss);
        return (wdl+cp)/2;
      }));
      players[j][e]={inputs:x,quality};
    }
  }
  rows.push(...players);game++;
}
for(const role of ['train','validation','reference']){
  const ref=role==='reference',a=ref?reference:queue(games.filter(g=>g.split===role),'nodes19');
  assert.equal(a.length,{train:2850,validation:900,reference:300}[role]);
  const scores={};
  for(const n of Object.values(builds)){
    const f=ref?D11+'/reference-'+n+'.json.gz':D4+'/'+n+'-'+role+'.json.gz';
    scores[n]=await load(f,(ref?inv:book).files[f]);
    assert.equal(scores[n].length,a.length);
  }
  for(const [i,g] of a.entries()){
    observe(g,role,scores,i);
    if(game===12){
      assert(rows.every(r=>Object.values(r.habits).every(Number.isFinite)&&Number.isFinite(r.style.value)));
      console.log('Pilot passed',game);
    }
    if(game%500===0)console.log('Prepared',game);
  }
}
const peers=rows.filter(r=>r.role==='train'?r.y<2500:r.role==='reference'&&r.y<1000);
// JSON serializes a loss of -0 as 0. Compare identical serializations
// and emit only digests on failure.
const actual=peers.map(r=>({rating:r.y,sf19:r.sf19.quality,sf18:r.sf18.quality}));
assert.equal(hash(json(actual)),hash(json(database.rows)));
for(const e of engines){
  crossfit(rows,e,e3[e]);
  console.log('Cross-fitted',e);
  const pool=rows.filter(r=>r.role!=='train'&&r.y<2500);
  const alternatives=await load(prior+'/alternatives.json.gz',dev.alternatives);
  for(const [k,a] of [['beginner',pool.filter(r=>r.y<800)],['ordinary',pool.filter(r=>r.role==='validation')]]){
    const err=mean(a.map(r=>Math.abs(r[e].base-r.y)));
    assert(Math.abs(err-alternatives[e].base[k].abs)<1e-8,'E284 parity');
  }
  for(const r of rows){
    r[e].stats=r[e].inputs.rich;
    delete r[e].inputs;
  }
}
const [gz,stats]=pack(rows);
await save('rows.json.gz',gz);
await save('timing.json',json(times));
await finish(receipt,{artifacts,rows:stats,games:game,accounts:rows.length,result:stats.sha256,
  timing:hash(json(times)),d004:book.dataset,reference:inv.id});
