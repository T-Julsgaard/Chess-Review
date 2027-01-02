import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {indices,uci} from '../E294-decisive-mistakes/legal.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {losses} from '../E441-severe-recovery/severe.mjs';
import {report as previous,localize} from '../E448-early-feedback/feedback.mjs';
import {budget} from '../E449-deeper-feedback/deeper.mjs';
import {report} from '../E449-deeper-feedback/stability.mjs';
import {summarize} from './crossings.mjs';
const workers=1;

const self='research/experiments/E450-severity-crossings',root='research/runs/E450';
const e448='research/experiments/E448-early-feedback',e447='research/experiments/E447-missing-comparisons';
let phase='admission';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),workers);
  const {data,verifyArtifact}=await permission('train');
  const parent=await matched(e448,'train','train',data.receipt);
  const prior=await matched(e447,'train','train',data.receipt);
  assert.equal(parent.original,prior.result);
  const source='research/experiments/E449-deeper-feedback';
  const deep=await matched(source,'train','train',data.receipt);
  assert.equal(deep.original,parent.result);
  const records=await fingerprints([source,e448,e447].flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...deep.code,...await fingerprints(['study.mjs','plan.md','replay.ps1','crossings.mjs','study.test.mjs'].map(k=>self+'/'+k).concat(['tools/calibration/engine.mjs',
      'tools/calibration/engine-host.cjs','tools/calibration/io.mjs']))};
  await locked(records,revision);await locked(code,revision);
  const a=await readFile(root+'/held/main.json.gz'),b=await readFile(root+'/held/replay.json.gz');
  assert(a.equals(b)&&a.length===parent.events.bytes);
  const events=JSON.parse(verifyArtifact(a,parent.events,'E448/events.json.gz'));
  const check=previous(events,(await read(e447+'/train-results.json')).samples);
  assert.equal(hash(json(check)),parent.result);
  const ledger='research/datasets/D025-population-histories';
  const manifest=await read(ledger+'/manifest.json'),inv=await read(ledger+'/scores.json');
  assert.equal(inv.id,digest(inv.binding));assert.equal(inv.id,parent.collection);
  assert.equal(inv.binding.dataset,hash(json(manifest)));assert.equal(parent.dataset,inv.binding.dataset);
  assert.deepEqual(inv.binding.protocols,await configs());assert.equal(parent.protocols,hash(json(inv.binding.protocols)));
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {Chess}=await import(pinned('lib/chess.js'));
  const {side}=await import('../E325-population-histories/panel.mjs');
  const cases=[];
  async function get(path,entry){
    assert.equal(parent.artifacts[path],entry.sha256);
    return JSON.parse(verifyArtifact(await readFile(path),entry,path));
  }
  phase='select and verify exact prefixes';
  for(const role of ['cal','fit']){
    const path=ledger+'/'+role,packed=path+'-nodes19.json.gz';
    const games=await get(path+'.json.gz',manifest.files[role]);
    const scores=await get(packed,inv.files[packed]);
    assert.equal(hash(json(games.map(g=>hash(json(g))))),role==='cal'?parent.membership:parent.fitMembership);
    for(const v of events){
      if((role==='cal')!==(v.sample==='cal'))continue;
      const note=localize(v.trace);
      if(!note)continue;
      const {sample,band,id,pos,exceptional,limited,index}=v;
      const g=games[index],board=new Chess(),ply=v.trace[note.i].ply;
      const history=g.moves.slice(0,ply),played=g.moves[ply];
      assert.equal(indices(Chess,g)[side(g)][note.i].ply,ply);
      for(const move of history){
        const m=board._moves().find(x=>uci(x)===move);
        assert(m);board._makeMove(m);
      }
      const fen=board.fen();
      const [signature,obs]=scores[index];assert.equal(signature,digest(g));
      const rows=obs[ply].map(decode);verifyLegal(board,rows,played);
      const baseline=losses([rows]).all[0];
      assert.equal(baseline,v.trace[note.i].loss);assert(baseline>=.30-1e-12);
      cases.push({sample,band,id,pos,exceptional,limited,index,ply,baseline,confirmed:note.confirmed,
        long:v.trace.length>=20,history,played,fen});
    }
  }
  assert.equal(cases.length,1318);
  assert.equal(new Set(cases.map(c=>c.sample+':'+c.index)).size,cases.length);
  const receipt=hash(json(data.receipt)),selection=digest(cases);
  const binding=digest({revision,selection,receipt,code,records,workers});
  phase='verify both builds';
  assert.equal(deep.selection,selection);
  for(const [name,path] of [['sf19','engine/stockfish-19-lite-single.js'],['sf18','engine/stockfish-nnue.js']]){
    assert.deepEqual(deep.configs[name],await engineConfig(path,budget));
  }
  const main=await readFile(root+'/held/proof-main.json.gz'),replay=await readFile(root+'/held/proof-replay.json.gz');
  assert(main.equals(replay)&&main.length===deep.proof.bytes);
  const proof=JSON.parse(verifyArtifact(main,deep.proof,'E449/proof.json.gz'));
  assert.equal(proof.length,cases.length);
  for(const name of ['sf19','sf18']){
    const seen=new Map();
    for(const [i,{history,played,fen}] of cases.entries()){
      const pair=proof[i][name];
      for(const [j,item] of pair.entries()){
        assert.equal(item.key,digest([deep.configs[name].majorVersion,history,j?played:null,budget]));
        assert(Number.isSafeInteger(item.depth)&&item.depth>0&&item.nodes>0);
        if(seen.has(item.key))assert.deepEqual(seen.get(item.key),item);
        else seen.set(item.key,item);
      }
      verifyLegal(new Chess(fen),pair.map(x=>decode(x.packed)),played);
    }
    assert.equal(seen.size,deep.summary[name].queries);
  }
  const reference=report(cases,proof,check.samples);
  assert.equal(hash(json(reference)),deep.result);
  phase='severity decomposition';
  const output=summarize(cases,proof,reference);
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<900000);
  const record={stage,revision,task:'train',role:'June severity crossings',original:deep.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,events:parent.events,selection,binding,artifacts:parent.artifacts,proof:deep.proof,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,fitMembership:parent.fitMembership,
    workers,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    configs:deep.configs,seed:null,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  console.log(out,record.result,durationMs);
}
run().catch(error=>{
  console.error('E450 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
