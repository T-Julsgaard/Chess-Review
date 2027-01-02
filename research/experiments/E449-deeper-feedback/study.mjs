import assert from 'node:assert/strict';
import {availableParallelism,cpus} from 'node:os';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {resolve,basename} from 'node:path';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {indices,uci} from '../E294-decisive-mistakes/legal.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {losses} from '../E441-severe-recovery/severe.mjs';
import {report as previous,localize} from '../E448-early-feedback/feedback.mjs';
import {workers,collect} from './deeper.mjs';
import {report} from './stability.mjs';

const self='research/experiments/E449-deeper-feedback',root='research/runs/E449';
const e448='research/experiments/E448-early-feedback',e447='research/experiments/E447-missing-comparisons';
let phase='admission';
async function run(){
  const start=Date.now(),[stage,revision,...rest]=process.argv.slice(2);
  assert(!rest.length&&['main','replay'].includes(stage));
  assert.equal(availableParallelism(),workers);
  const external=resolve(process.env.E449_RUN);
  assert.match(basename(external),/^[0-9a-f]{32}$/);
  assert.equal(resolve('../..'),external);
  const {data,verifyArtifact}=await permission('train');
  const parent=await matched(e448,'train','train',data.receipt);
  const prior=await matched(e447,'train','train',data.receipt);
  assert.equal(parent.original,prior.result);
  const records=await fingerprints([e448,e447].flatMap(d=>['','-replay','-results'].map(s=>d+'/train'+s+'.json')));
  const code={...parent.code,...await fingerprints(['study.mjs','plan.md','replay.ps1','deeper.mjs',
    'stability.mjs','study.test.mjs'].map(k=>self+'/'+k).concat(['tools/calibration/engine.mjs',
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
  phase='fixed-node comparisons';
  const searches=await collect(cases,Chess,binding,external,stage);
  if(!searches){process.exitCode=75;return;}
  phase='results';
  const {summary,results}=searches;
  const output=report(cases,results,check.samples);
  const raw=Buffer.from(JSON.stringify(results)),compressed=gzipSync(raw);
  assert(compressed.length<16*2**20);
  const proof={bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(raw)};
  await locked(code,revision);await locked(records,revision);
  const durationMs=Date.now()-start;
  assert(durationMs<7500000);
  const record={stage,revision,task:'train',role:'June paired depth stability',original:parent.result,
    command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    code,records,receipt,events:parent.events,selection,binding,artifacts:parent.artifacts,proof,
    dataset:parent.dataset,collection:parent.collection,membership:parent.membership,fitMembership:parent.fitMembership,
    workers,cpu:cpus()[0].model,node:process.version,platform:process.platform,
    configs:searches.configs,summary,seed:[449,549,649],bootstrap:5000,result:hash(json(output)),durationMs};
  const out=root+'/'+stage;
  await mkdir(out,{recursive:true});
  await writeFile(out+'/proof.json.gz',compressed,{flag:'wx'});
  for(const [k,v] of Object.entries({run:record,results:output,receipt:data.receipt})){
    assert(Buffer.byteLength(json(v))<4*2**20);
    await writeFile(out+'/'+k+'.json',json(v),{flag:'wx'});
  }
  console.log(out,record.result,durationMs);
}
run().catch(error=>{
  console.error('E449 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
