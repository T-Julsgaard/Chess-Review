import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {queue,configs,digest} from '../E282-rating-models/evidence.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {ledger as D4,cohort} from '../E282-rating-models/panel.mjs';
import {contextualRating,ratingGameQuality,publicGameAccuracy} from '../../../lib/public-scoring.js';
import {study,won} from './panel.mjs';
import {dependencies,locked,reviewer,builds} from './scores.mjs';
import {lookup,summary,consistency,engines} from './measure.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/depth.mjs',study+'/measure.mjs',
  study+'/depth-plan.md',study+'/train.json']);
committed(code,revision);
const train=await read(study+'/train.json');
await locked(train.code,train.revision);
const base=await cohort('test'),book=await read(D4+'/observations.json');
assert.deepEqual(book.protocols,await configs());
assert.equal(book.dataset,hash(json(base.d004)));
assert.equal(book.admission,hash(json({...base.receipt,purpose:'collect'})));
assert.equal(train.receipt,hash(json({...base.receipt,purpose:'train'})));
const {score,artifact,artifacts}=await reviewer(base);
const ranks=lookup(await artifact(study+'/reference.json.gz',train.reference));
const cal=await read('data/calibration.json'),pairs=[];
const counts={withDepth:0,decisive:0,closeBelow2500:0,eligible:0};
for(const role of ['validation','test']){
  const rows={};
  for(const name of [...Object.values(builds),'depth18']){
    const games=queue(base.games,name).filter(g=>g.split===role);
    const file=D4+'/'+name+'-'+role+'.json.gz';
    const raw=await artifact(file,book.files[file]);
    assert.equal(raw.length,games.length);
    rows[name]=new Map();
    for(const [i,g] of games.entries()){
      assert.equal(raw[i][0],digest(g));
      if(g.depth)rows[name].set(g.id,raw[i]);
    }
  }
  for(const g of queue(base.games,'depth18').filter(g=>g.split===role)){
    counts.withDepth++;
    if(g.result==='1/2-1/2')continue;
    assert(['1-0','0-1'].includes(g.result));counts.decisive++;
    const [a,b]=g.players.map(p=>p.rating);
    if(Math.max(a,b)>=2500||Math.abs(a-b)>200)continue;
    counts.closeBelow2500++;
    const entries=Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v.get(g.id)]));
    const game=score(g,entries).map(ranks);
    const pair={};
    for(const e of engines){
      const name=e==='sf18'?'depth18':'nodes19';
      const packed=entries[name][1].map(p=>p.map(decode)),board=new base.Chess();
      for(const [j,p] of packed.entries())verifyLegal(board,p,g.moves[j]);
      const sides=evidence(base.Chess,g.moves,g.clock,g.timeControl,packed,cal.quality);
      for(const [i,p] of g.players.entries()){
        const moves=sides[p.color],sf18=e==='sf18';
        assert.equal(moves.length,g.decisionCounts[p.color]);
        const peer=contextualRating(p.rating,sf18?publicGameAccuracy(moves):ratingGameQuality(moves),
          moves.length,sf18?cal.context.model:cal.context.sf19.model);
        game[i][e].baseline=peer.adjusted?peer.percentile:null;
        pair[won(g,p)?'win':'loss']=game[i];
      }
    }
    assert(pair.win&&pair.loss);
    if(game.every(x=>engines.every(e=>[x[e].baseline,x[e].context].every(Number.isFinite))))pairs.push(pair);
  }
}
counts.eligible=pairs.length;
assert(counts.eligible>0);
const all=pairs.flatMap(p=>[p.win,p.loss]),keys=['baseline','context','current','moves'];
const results={counts,stability:Object.fromEntries(keys.map(k=>[k,consistency(all,k)]))};
for(const e of engines){
  const a=pairs.map(p=>({win:p.win[e],loss:p.loss[e]}));
  results[e]=Object.fromEntries(keys.map(k=>[k,summary(a,k)]));
}
const out='research/runs/E288/depth-'+stage+'-'+start;
await mkdir(out,{recursive:true});
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,command:'node '+study+'/depth.mjs '+stage,dataset:book.dataset,
  receipt:hash(json(base.receipt)),cpu:os.cpus()[0].model,platform:process.platform,node:process.version,
  result:hash(json(results)),durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
for(const [name,value] of Object.entries({run:meta,results,receipt:base.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
