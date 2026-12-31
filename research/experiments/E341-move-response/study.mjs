import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints,head} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {display,card} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {game,observations,forecast,sequence} from '../E315-moves-recognition/model.mjs';
import {inputs,predict} from '../E283-performance-review/candidate.mjs';
import {apply} from '../E284-high-ratings/candidate.mjs';
import {board} from '../E290-beginner-peers/board.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {contextualRating,ratingGameQuality,movesOnlyRating} from '../../../lib/public-scoring.js';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {panel,study as prior,ledger,rating,side} from '../E335-peer-confirmation/panel.mjs';
import {score,qualities} from '../E330-peer-quality/quality.mjs';
import {report,intervention} from './metrics.mjs';

const [task,stage]=process.argv.slice(2),revision=head(),start=Date.now();
assert.equal(task,'test');
assert(['main','replay'].includes(stage));
assert.match(revision,/^[0-9a-f]{40}$/);
const study = 'research/experiments/E341-move-response';
const june='research/experiments/E330-peer-quality';
const peers = 'research/experiments/E313-narrow-peers';
const earlier=['E283-performance-review','E284-high-ratings','E315-moves-recognition','E336-direction-risk'];
const code = await fingerprints([
  ...earlier.map(k=>'research/experiments/'+k+'/train.json'),
  ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(name => study + '/' + name),
  ...['manifest.json','registration-replay.json','scores.json'].map(name => ledger + '/' + name),
  ...['panel.mjs','source.mjs','prior.mjs','collect.mjs'].map(name=>prior+'/'+name),
  ...['train.json','train-replay.json','train-results.json','metrics.mjs','quality.mjs'].map(k=>june+'/'+k),
  'research/experiments/E324-peer-visibility/metrics.mjs','research/experiments/E322-weighted-histories/inputs.mjs',
  'research/experiments/E291-error-direction/base.mjs',
  peers + '/train.json',peers + '/replay.json','data/calibration.json','lib/public-scoring.js',
  ...['E315-moves-recognition/model','E290-beginner-peers/board','E283-performance-review/candidate',
    'E284-high-ratings/candidate','E282-rating-models/features','E282-rating-models/moves','E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
    'E284-high-ratings/source','E285-engine-performance/performance','E289-beginner-validation/scores',
    'E289-beginner-validation/tactics','E293-strength-performance/performance',
    'E294-decisive-mistakes/legal','E294-decisive-mistakes/audit','E294-decisive-mistakes/blind',
    'E302-zero-opportunity/metrics','E311-sf19-peers/model','E313-narrow-peers/model',
    'E314-fresh-800/sparse','E314-fresh-800/metrics','E315-moves-recognition/metrics']
    .map(name => 'research/experiments/' + name + '.mjs')
]);
await locked(code,revision);
const {data,verifyArtifact,games,manifest,Chess,membership} = await panel(task);
const receipt = hash(json(data.receipt));
const out = 'research/runs/E341/' + task + '-' + stage + '-' + start;
await mkdir(out,{recursive:true});
const save = (name, value) => writeFile(out + '/' + name + '.json',json(value),{flag:'wx'});
await save('receipt',data.receipt);

const inventory = await read(ledger + '/scores.json');
await locked(inventory.binding.code,inventory.session.revision);
assert.equal(inventory.stage,'collection');
assert.equal(inventory.id,digest(inventory.binding));
assert.equal(inventory.binding.dataset,hash(json(manifest)));
assert.equal(inventory.binding.receipt,manifest.receipt);
assert.deepEqual(inventory.binding.protocols,await configs());
const role='test';
const file=ledger+'/'+role+'-nodes19.json.gz',modelPath=peers+'/models.json.gz';
const fit = await read(peers + '/train.json'), check = await read(peers + '/replay.json');
await locked(fit.code,fit.revision);
for (const k of ['code','inputs','model','receipt','result']) assert.deepEqual(fit[k],check[k],k);
assert.equal(fit.receipt,hash(json({...data.receipt,purpose:'train'})));
const artifact = async (path, entry) => JSON.parse(verifyArtifact(await readFile(path),entry,path));
const models = await artifact(modelPath,fit.model), entries = await artifact(file,inventory.files[file]);
const calibration = await read('data/calibration.json');
const source=games.filter(g=>g.role===role);
assert.equal(entries.length,source.length);
assert.equal(entries.length,manifest.files[role].games);
const artifacts={[file]:inventory.files[file].sha256,[modelPath]:fit.model.sha256};
const seen = new Map(), coverage = {decisions:0,skipped:0,queries:0,repeated:0,parity:0};
function checkedMoves(g, i) {
  const [signature,packed] = entries[i];
  assert.equal(signature,digest(g));
  assert.equal(packed.length,g.moves.length);
  const roots = indices(Chess,g)[side(g)], selected = new Set(roots.map(r => r.ply));
  const b = new Chess(), history = [];
  for (const [j,pair] of packed.entries()) {
    const played = g.moves[j];
    if (selected.has(j)) {
      const decoded = pair.map(decode);
      verifyLegal(b,decoded,played);
      coverage.decisions++;
      for (const [k,r] of decoded.entries()) {
        const token = key(history,k ? played : null);
        coverage.queries++;
        if (seen.has(token)) {
          assert.deepEqual(seen.get(token),r);
          coverage.repeated++;
        } else seen.set(token,r);
      }
    } else {
      skip(b,pair,played);
      coverage.skipped++;
    }
    history.push(played);
  }
  return decisions(packed,roots,g.moves,calibration.quality);
}

const meta={stage,task,revision,command:'node --max-old-space-size=6144 '+study+'/study.mjs '+task+' '+stage,
  role:'July first-game response to a fixed-root correction',seed:324,bootstrap:5000,workers:1,code,
  engine:'frozen nodes19, no new searches',protocols:hash(json(inventory.binding.protocols)),
  receipt,dataset:hash(json(manifest)),collection:inventory.id,membership,artifacts,
  node:process.version,cpu:os.cpus()[0].model,platform:process.platform};
const run=await matched(june,'train','train',{...data.receipt,purpose:'train'});
assert.notEqual(run.dataset,meta.dataset);
assert.notEqual(run.membership,membership);
assert.equal(inventory.binding.membership,membership);
const path=june+'/models.json.gz';
artifacts[path]=run.model.sha256;
const reference=await artifact(path,run.model),histories=[];
assert.equal(reference.length,30000);
const trainingReceipt={...data.receipt,purpose:'train'};
async function fitted(name){
  const folder='research/experiments/'+name;
  const previous=name.startsWith('E31')||name.startsWith('E336')?
    await matched(folder,'train','train',trainingReceipt):await read(folder+'/train.json');
  assert.equal(previous.receipt,hash(json(trainingReceipt)));
  await locked(previous.code,previous.revision);
  const f=folder+'/models.json.gz';
  artifacts[f]=previous.model.sha256;
  return artifact(f,previous.model);
}
const e3=await fitted(earlier[0]),e4=await fitted(earlier[1]),single=await fitted(earlier[2]);
assert((await fitted(earlier[3])).rules);
const junePool=key=>({bandwidth:200,peers:reference.map(r=>({rating:r.rating,quality:r[key],weight:1}))});
const pools={fresh:junePool('fresh'),rms:junePool('rms'),fiveSoft:models.five,current:calibration.context.sf19.model};
function predictAll(moves,pairs,time,style,y,control){
  const input=inputs(moves,pairs,time,null);
  const base=apply(e4,style,predict(e3.sf19,input)).candidate;
  const shipped=movesOnlyRating(moves,calibration.movesOnly.sf19.model);
  const rich={base,shipped,...sequence(moves),...Object.fromEntries(
    Object.entries(style.rich).map(([k,v])=>['board_'+k,v])),...input.rich};
  if(control)assert.deepEqual(rich,control);
  const {direct}=forecast(single,rich);
  const expected=score(moves,y,models,calibration,reference);
  const out={base,shipped,direct};
  const q=qualities(moves);
  if(!expected)return {...out,current:null,fiveSoft:null,fresh:null,rms:null};
  const quality={current:ratingGameQuality(moves),fiveSoft:q.fresh,fresh:q.fresh,rms:q.rms};
  for(const [k,pool] of Object.entries(pools)){
    const c=contextualRating(y,quality[k],moves.length,pool);
    assert(c.adjusted);
    out[k]=k==='current'?c.rating:soften(y,c.rating);
    assert.equal(display(out[k]),expected[k==='current'?'shipped':k]);
    if(k==='rms'){out.quality=q.rms;out.percentile=c.percentile;}
  }
  return out;
}
const before=Date.now();
for(let i=0;i<source.length;i++){
  const g=source[i];
  assert.equal(entries[i][0],digest(g));
  if(i%3)continue;
  const line=g.moves,color=side(g),time=g.timeControl,y=rating(g),packed=entries[i][1];
  const checked=checkedMoves(g,i);
  const {moves,pairs}=observations(Chess,line,packed,color,calibration.quality);
  assert.equal(moves.length,g.decisionCounts[color]);
  assert.equal(checked.length,moves.length);
  for(const [j,row] of checked.entries())for(const k of Object.keys(row))assert.equal(moves[j][k],row[k]);
  const x={y,n:moves.length,extra:g.weight===0};
  histories.push(x);
  const decisions=card(moves,pairs,calibration.quality.outcome).decisions;
  const trial=intervention(moves,pairs,decisions.map(d=>d.loss));
  const parity=i<108||i%750===0;
  if(trial||parity){
    const style=board(Chess,line,time,null)[color];
    let control;
    if(parity){
      control=game(Chess,line,time,packed,{e3,e4,cal:calibration},[color])[0].rich;
      coverage.parity++;
    }
    const a=predictAll(moves,pairs,time,style,y,control);
    if(trial){
      const b=predictAll(trial.moves,trial.pairs,time,style,y);
      const m=moves[trial.i];
      Object.assign(x,{before:a,after:b,loss:trial.loss,flat:m.loss===0,clean:m.quality===100,zero:m.bestExpected===0});
    }
  }
  if(histories.length===36){
    const seconds=(Date.now()-before)*source.length/108000;
    console.log('Projected seconds',Math.round(seconds));assert(seconds<7200);
  }
  if(histories.length%500===0)console.log('Scored',histories.length);
}
assert.equal(histories.length*3,source.length);
assert.equal(histories.filter(x=>!x.extra).length,manifest.quotas['2026-07'].general);
assert.equal(coverage.decisions,histories.reduce((s,r)=>s+r.n,0));
const results={coverage,...report(histories)};
assert.equal(revision,head());
await locked(code,revision);
assert(Buffer.byteLength(json(results))<64*2**20);
meta.result=hash(json(results));meta.durationMs=Date.now()-start;
await save('results',results);
await save('run',meta);
console.log(out,meta.result,meta.durationMs);
