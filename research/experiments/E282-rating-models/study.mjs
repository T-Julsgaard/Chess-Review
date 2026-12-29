import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {hash,json,read,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {study,ordered} from './panel.mjs';
import {committed} from './compact.mjs';
import {begin,engines} from './sample.mjs';
import {fitMoves,movesGrid,estimate,refit} from './moves.mjs';
import {published,fitPeers,fitAdjustment,peerGrid,shift,score} from './peers.mjs';
import {mean,compare,ratingStats} from './metrics.mjs';
import {contextualRating} from '../../../lib/public-scoring.js';
import {stress} from './stress.mjs';

const stage=process.argv[2],run=await begin(stage);
const {calibration,base,meta}=run;
const winner=grid=>grid.reduce((a,b)=>a.loss<=b.loss?a:b);
const mae=(rows,model)=>mean(rows.map(r=>Math.abs(estimate(model,r)-r.rating)));
const games=rows=>Array.from(new Map(rows.map(r=>[r.id,r])).values());
function prefix(rows,fraction){
  const pool=ordered(games(rows),'curve'),ids=new Set(pool.slice(0,Math.floor(pool.length*fraction)).map(g=>g.id));
  return rows.filter(r=>ids.has(r.id));
}
function scale(train,settings){
  const fold=new Map(ordered(games(train),'fold').map(({id},i)=>[id,i%5]));
  const pairs=[];
  for(let k=0;k<5;k++){
    const fit=train.filter(r=>fold.get(r.id)!==k);
    const peer=fitPeers(fit);
    const excluded=new Set(fit.map(r=>r.id));
    for(const r of train.filter(r=>r.outcome!=null&&fold.get(r.id)===k)){
      assert(!excluded.has(r.id));
      pairs.push({...r,outOfFold:true,shift:shift(peer(r,settings),r.n)});
    }
  }
  assert.equal(pairs.length,300);
  return fitAdjustment(pairs);
}
function select(engine,train,dev){
  assert(dev.moves.every(r=>r.split==='validation'));
  const all=movesGrid.map(settings=>{
    const model=fitMoves(train.moves,settings);
    return {settings,loss:mae(dev.moves,model),model};
  });
  const primary=winner(all),peer=fitPeers(train.context);
  const candidates=peerGrid.map(settings=>({settings,loss:mean(dev.context.map(r=>peer(r,settings).crps))}));
  const chosen=winner(candidates);
  const models={best:primary.model,noClock:winner(all.filter(r=>!r.settings.clock)).model,
    clock:winner(all.filter(r=>r.settings.clock)).model,refit:fitMoves(train.moves,refit(engine)),
    median:fitMoves(train.moves,{kind:'median'}),peer:chosen.settings,scale:scale(train.context,chosen.settings)};
  const curves=[.25,.5,1].map(fraction=>{
    const m=prefix(train.moves,fraction),c=prefix(train.context,fraction);
    const small=fitPeers(c);
    return {fraction,movesGames:m.length/2,contextGames:c.length/2,
      mae:mae(dev.moves,fitMoves(m,primary.settings)),crps:mean(dev.context.map(r=>small(r,chosen.settings).crps))};
  });
  return {models,grid:{moves:all.map(({settings,loss})=>({settings,loss})),peers:candidates,curves}};
}
function assess(engine,train,hold,models,dev){
  const contextModel=engine==='sf18'?calibration.context.model:calibration.context.sf19.model;
  const peer=fitPeers(train.context),current=published(contextModel);
  const moves=hold.moves.map(r=>({...r,candidate:Math.abs(estimate(models.best,r)-r.rating),
    published:Math.abs(r.shipped-r.rating),refitted:Math.abs(estimate(models.refit,r)-r.rating)}));
  const stats={shipped:ratingStats(moves,r=>r.shipped)};
  for(const k of ['best','noClock','clock','refit','median'])stats[k]=ratingStats(moves,r=>estimate(models[k],r));
  const m=compare(moves,'moves',['published','refitted'],dev?.moves);
  m.stats=stats;
  m.clockCoverage=mean(moves.map(r=>r.clock.clockCoverage));
  m.withoutClocks=moves.filter(r=>!r.clock.clockCoverage).length;
  m.clockMasked=ratingStats(moves,r=>estimate(models.best,{...r,clock:{clockCoverage:0}}));
  m.bands={};
  for(const key of Object.keys(m.groups).filter(k=>k.startsWith('rating/'))){
    const band=key.split('/')[1],bounds=({'below1000':[0,1000],'1000-1399':[1000,1400],
      '1400-1799':[1400,1800],'1800-2199':[1800,2200],'2200-2499':[2200,2500],'2500+':[2500,Infinity]})[band];
    const rows=moves.filter(r=>r.rating>=bounds[0]&&r.rating<bounds[1]);
    m.bands[band]={bias:mean(rows.map(r=>estimate(models.best,r)-r.rating)),
      oldBias:mean(rows.map(r=>r.shipped-r.rating)),noClock:mae(rows,models.noClock)};
  }
  m.minRating=Math.min(...moves.map(r=>r.rating));m.maxRating=Math.max(...moves.map(r=>r.rating));
  if(dev)m.pass&&=stats.best.mae<stats.median.mae&&dev.moves.stats.best.mae<dev.moves.stats.median.mae;
  const pairs=[],ctx=hold.context.map(r=>{
    const d=peer(r,models.peer),old=current(r),marginal=peer(r,null);
    const oldRating=contextualRating(r.rating,r.quality,r.n,contextModel);
    assert.equal(old.supported,oldRating.adjusted);
    const prev=oldRating.adjusted?oldRating.rating:r.shipped;
    const adjustment=shift(d,r.n)*models.scale;
    if(r.outcome!=null){
      const recorded=score(r.rating,r.opponent,r.outcome),candidate=score(r.rating+adjustment,r.opponent,r.outcome);
      const shipped=score(prev,r.opponent,r.outcome);
      pairs.push({...r,candidate:candidate.logLoss,published:shipped.logLoss,recorded:recorded.logLoss,
        brier:{recorded:recorded.brier,published:shipped.brier,candidate:candidate.brier}});
    }
    return {...r,candidate:d.crps,published:old.crps,marginal:marginal.crps,
      unsupported:!old.supported,adjustment,oldDelta:prev-r.rating,weakSupport:d.effective<20};
  });
  const c=compare(ctx,'context',['published'],dev?.context);
  c.marginal=mean(ctx.map(r=>r.marginal));
  const unsupported=ctx.filter(r=>r.unsupported);
  c.unsupported={sides:unsupported.length,old:unsupported.length?mean(unsupported.map(r=>r.published)):null,
    candidate:unsupported.length?mean(unsupported.map(r=>r.candidate)):null};
  c.weakSupport=ctx.filter(r=>r.weakSupport).length;
  c.shifts={};
  for(const key of ['oldDelta','adjustment']){
    const abs=ctx.map(r=>Math.abs(r[key]));
    c.shifts[key]={meanAbsolute:mean(abs),sameRounded:mean(abs.map(v=>Number(v<.5))),within10:mean(abs.map(v=>Number(v<=10)))};
  }
  if(dev)c.pass&&=c.summary.candidate<c.marginal&&dev.context.summary.candidate<dev.context.marginal;
  const later=compare(pairs,'later',['recorded','published'],dev?.later);
  later.brier=Object.fromEntries(['recorded','published','candidate'].map(k=>[k,mean(pairs.map(r=>r.brier[k]))]));
  if(dev)later.pass&&=later.brier.candidate<=Math.min(later.brier.recorded,later.brier.published);
  return {moves:m,context:c,later,stress:stress(base.Chess,calibration,engine,models,peer,contextModel)};
}
const result={},models={};
let locked,validation;
if(stage!=='train'){
  const files=['train.json','development.json','models.json.gz'].map(n=>study+'/'+n);
  committed(await fingerprints(files.slice(0,2)),head());
  const freeze=await read(files[0]);
  assert.deepEqual(freeze.code,meta.code);
  assert.equal(freeze.observations,meta.observations);
  assert.equal(freeze.receipt,hash(json({...base.receipt,purpose:'train'})));
  validation=await read(files[1]);
  assert.equal(hash(json(validation)),freeze.result);
  locked=JSON.parse(base.verifyArtifact(await readFile(files[2]),freeze.model,files[2]));
  meta.freeze=hash(json(freeze));
}
for(const engine of engines){
  const train=await run.sample(engine,'train');
  if(stage!=='test'){
    const dev=await run.sample(engine,'validation');
    const chosen=select(engine,train,dev);
    const assessed={grid:chosen.grid,...assess(engine,train,dev,chosen.models)};
    if(stage==='replay'){
      assert.equal(hash(json(chosen.models)),hash(json(locked[engine])));
      assert.equal(hash(json(assessed)),hash(json(validation[engine])));
    }else{models[engine]=chosen.models;result[engine]=assessed}
  }
  if(stage!=='train'){
    const test=await run.sample(engine,'test');
    models[engine]=locked[engine];
    result[engine]=assess(engine,train,test,locked[engine],validation[engine]);
  }
  console.log(engine,'complete');
}
await run.finish(result,models);
