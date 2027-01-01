import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {inputs,matched,study as prior} from '../E336-direction-risk/inputs.mjs';
import {external} from '../E376-grid-coverage/admission.mjs';
import {observation,assign,digest,eligible,loss} from '../E404-pace-risk/risk.mjs';
import {changes,paired} from '../E404-pace-risk/compare.mjs';
import {lockedJune,self} from './lock.mjs';
import {predict,bins} from './frozen.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
function evaluate(people,predictions){
  const risk=new Map(predictions.map(r=>[r.i,r]));
  assert.equal(risk.size,predictions.length);
  const comparison=paired(predictions);
  const transfer=['brier','worse'].every(k=>comparison[k].support&&comparison[k].lower>0);
  const models=each(['control','pace'],key=>{
    const action=each(['grid','raw'],scale=>{
      const score=rows=>changes(rows,risk,key,scale==='grid');
      const groups={all:score(people),under2000:score(people.filter(r=>r.y<2000)),
        ...each(names,b=>score(people.filter(r=>band(r.y)===b)))};
      const retained=names.slice(0,2).every(b=>groups[b].gain>0&&groups[b].gain>=groups[b].required);
      const losses=['midLow','midHigh','upper','under2000','all'].filter(b=>groups[b].gain<0);
      const unsafe=!!(groups.all.further||groups.all.tie);
      const sparse=names.slice(0,5).filter(b=>groups[b].n<75);
      return {groups,retained,losses,unsafe,sparse,pass:retained&&!losses.length&&!unsafe&&!sparse.length};
    });
    return {action,bins:bins(predictions,key)};
  });
  return {comparison,transfer,models};
}
let phase='June lock';
async function run(){
  const start=Date.now(),[stage,revision,...extra]=process.argv.slice(2);
  assert.equal(availableParallelism(),1);
  assert(['main','replay'].includes(stage)&&!extra.length);
  assert.equal(revision,head());
  const {fit,model,path}=await lockedJune();
  phase='July admission';
  const {data,verifyArtifact,rows,record}=await inputs('test');
  assert.equal(data.receipt.purpose,'test');
  const ledger='research/datasets/D026-fresh-confirmation';
  const {validate,rating,side}=await import('../E335-peer-confirmation/panel.mjs');
  const receipt=hash(json(data.receipt)),artifacts={[path]:fit.model.sha256,
    [prior+'/holdout.json.gz']:record.features.sha256,...record.artifacts};
  for(const k of ['dataset','membership','collection'])assert.notEqual(record[k],fit[k]);
  const manifest=await read(ledger+'/manifest.json'),repeat=await read(ledger+'/registration-replay.json');
  for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded'])
    assert.deepEqual(manifest[k],repeat[k]);
  assert.equal(hash(json(manifest)),record.dataset);
  const sources=[self+'/train',prior+'/holdout',prior+'/train'];
  const records=await fingerprints([...sources.flatMap(p=>['','-replay','-results'].map(s=>p+s+'.json')),
    ledger+'/2026-07-acquisition.json','research/datasets/D024-history-calibration/acquisition.json']);
  const code={...fit.code,...record.code};
  await locked(code,revision);await locked(records,revision);
  async function artifact(file,e){
    artifacts[file]=e.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),e,file));
  }
  async function trained(folder){
    const src='research/experiments/'+folder;
    const r=await matched(src,'train','train',{...data.receipt,purpose:'train'});
    const file=src+'/models.json.gz';
    assert.equal(r.model.sha256,fit.artifacts[file]);
    return artifact(file,r.model);
  }
  const {tree}=await trained('E315-moves-recognition');
  const {trees}=await trained('E321-sf19-histories');
  const games=await artifact(ledger+'/test.json.gz',manifest.files.test);
  const roster=await artifact(ledger+'/roster.json.gz',manifest.excluded);
  const earlier='research/datasets/D025-population-histories';
  const past=await read(earlier+'/manifest.json');
  assert.equal(hash(json(past)),fit.dataset);
  const old=await artifact(earlier+'/roster.json.gz',past.excluded);
  assert.equal(hash(json(games.map(g=>hash(json(g))))),record.membership);
  assert.equal(games.length,24045);assert.equal(rows.length,8015);
  phase='rosters and forecasts';
  const blocked=new Set(old.people),blockedGames=new Set(old.games);
  const seen=new Set(),ids=new Set(),people=[];
  for(const [i,r] of rows.entries()){
    const triple=games.slice(i*3,i*3+3),accounts=new Set();
    validate(triple);
    for(const [j,g] of triple.entries()){
      assert.equal(g.sourceMonth,'2026-07');assert.equal(g.role,'test');
      assert.equal(g.sample,r.sample);assert.equal(rating(g),r.gameY[j]);
      assert.equal(g.decisionCounts[side(g)],r.q[j].n);
      assert(!blockedGames.has(hash('D025:'+g.id))&&!ids.has(g.id));ids.add(g.id);
      for(const p of g.players)accounts.add(p.id);
    }
    assert.equal(accounts.size,4);
    for(const id of accounts){
      assert(!blocked.has(hash('D025:'+id))&&!seen.has(id));seen.add(id);
    }
    if(r.sample!=='general')continue;
    const {B,H,observations}=external(r.x,tree,trees.plain),y=r.gameY[2];
    assert.deepEqual(observations,r.direct);assert.deepEqual(Object.keys(r.x.rich),model.features);
    people.push({i,y,B,H,delta:loss(H,y)-loss(B,y),
      ...observation(B,H,triple[0].timeControl,r.x.rich,r.direct)});
  }
  const sorted=set=>[...set].map(v=>hash('D026:'+v)).sort();
  assert.deepEqual(sorted(ids),roster.games);assert.deepEqual(sorted(seen),roster.people);
  assert.equal(people.length,8000);
  phase='clock alignment and decisions';
  const {extract}=await import('./extract.mjs');
  const pace=await extract(people.filter(eligible),{data,verifyArtifact,feats:record,
    manifest,revision,fit:games,rows,start,artifacts});
  const {supported,invalid}=assign(people,pace);
  phase='frozen predictions';
  const predictions=supported.map(({x,...r})=>({...r,control:predict(model.control,x),pace:predict(model.pace,x)}));
  const results={...evaluate(people,predictions),invalid,n:supported.length,
    harm:predictions.filter(r=>r.delta>0).length,equal:predictions.filter(r=>r.delta===0).length};
  await locked(code,revision);await locked(records,revision);
  const result=hash(json(results)),durationMs=Date.now()-start;
  assert(durationMs<2700000);
  const meta={task:'test',stage,revision,role:'July confirmation of June risk',seed:404,
    command:'node --max-old-space-size=6144 '+self+'/confirm.mjs '+stage+' '+revision,
    train:fit.result,code,records,artifacts,receipt,dataset:record.dataset,collection:record.collection,
    membership:record.membership,estimates:digest(people),pace:digest(pace),predictions:digest(predictions),
    workers:1,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    engine:'no new searches, E315 SF19 20000 nodes',result,durationMs};
  const out='research/runs/E405/'+stage;
  await mkdir(out,{recursive:true});
  let bytes=0;
  for(const [k,v] of Object.entries({run:meta,results,receipt:data.receipt})){
    const text=json(v);bytes+=Buffer.byteLength(text);assert(bytes<8*2**20);
    await writeFile(out+'/'+k+'.json',text,{flag:'wx'});
  }
  console.log(out,result,durationMs,bytes);
}
run().catch(error=>{
  console.error('E405 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
