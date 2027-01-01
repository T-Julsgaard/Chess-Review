import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {posix} from 'node:path';
import os from 'node:os';
import {hash,json,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {configs} from '../E282-rating-models/evidence.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {permission,pinned} from '../E284-high-ratings/source.mjs';
import {study as prior,names} from '../E285-engine-performance/lines.mjs';
import {verify} from '../E286-deeper-review/verify.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {digest,sources,remember,token} from './choice.mjs';

export const study='research/experiments/E391-terminal-choice';
const deep='research/experiments/E286-deeper-review';
const dir=k=>'research/experiments/'+k;
const old=dir('E313-narrow-peers'),single=dir('E315-moves-recognition'),june=dir('E330-peer-quality');
const e3=dir('E283-performance-review'),e4=dir('E284-high-ratings'),six='research/datasets/D006-high-ratings';

export const environment=()=>({cpu:os.cpus()[0].model,platform:process.platform,node:process.version});
const records=dir=>['','-replay','-results'].map(k=>dir+'/train'+k+'.json');
const local=['plan.md','replay.ps1','source.mjs','choice.mjs','metrics.mjs','collect.mjs','study.mjs','study.test.mjs','proof.mjs'];
async function freeze(rev){
  const paths=new Set([...local.map(f=>study+'/'+f), ...collectorFiles,
    'data/calibration.json','lib/chess.js','research/data-policy.mjs','tools/calibration/io.mjs',
    prior+'/observations.json',prior+'/evaluate.json',deep+'/observations.json',
    six+'/scores.json',six+'/manifest.json',...records(single),...records(june),
    old+'/train.json',old+'/replay.json',e3+'/train.json',e4+'/train.json']);
  for(const path of paths)if(/\.[cm]?js$/.test(path)){
    const src=await readFile(path,'utf8');
    for(const [,file] of src.matchAll(/from\s*['"](\.[^'"]+\.[cm]?js)['"]/g))
      paths.add(posix.join(posix.dirname(path),file));
  }
  const code=await fingerprints([...paths]);
  await locked(code,rev);
  return code;
}

// E286 keys include all played moves from that history. Each synthetic
// source uses a single deterministic choice for the focal mover. Exact
// single-restriction digests alone qualify. No other rows enter scoring.
function reuseDeep(Chess,earlier,raw,roots,cache){
  const wanted=new Map();
  for(const {history,legal} of roots)for(const move of legal){
    const query={history,played:[move]};
    wanted.set(digest(query),query);
  }
  let hits=0;
  for(const n of names)for(const [i,p] of raw[n].entries()){
    const q=wanted.get(p.signature.key);
    if(!q)continue;
    verify(Chess,q,p,earlier.id,n,i);
    for(const r of p.rows.slice(1)){
      remember(cache,token(n,160000,q.history,r.restricted),r);hits++;
    }
  }
  return hits;
}

export async function loaded(revision,purpose){
  assert.match(revision,/^[0-9a-f]{40}$/);
  assert(['train','collect'].includes(purpose));
  assert.equal(os.availableParallelism(),1);
  const code=await freeze(revision);
  const {data,verifyArtifact}=await permission(purpose);
  const receipt=data.receipt,artifacts={};
  const {Chess}=await import(pinned('lib/chess.js'));
  async function artifact(file,entry){
    artifacts[file]=entry.sha256;
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
  const synthetic=await read(prior+'/observations.json'),protocols=await configs();
  const parent=await read(six+'/scores.json'),manifest=await read(six+'/manifest.json');
  for(const rec of [synthetic,parent]){
    await locked(rec.binding.code,rec.session.revision);
    assert.equal(rec.id,digest(rec.binding));assert.deepEqual(rec.binding.protocols,protocols);
  }
  assert.equal(synthetic.binding.parents.at(-1),hash(json(parent)));
  assert.equal(parent.binding.dataset,hash(json(manifest)));
  assert.equal(synthetic.binding.receipt,manifest.admission);
  const lines=await artifact(prior+'/lines.json.gz',synthetic.artifact);
  assert.equal(manifest.admission,hash(json({...receipt,purpose:'collect'})));
  const {cache,roots,missing}=sources(Chess,lines,synthetic.id);
  const earlier=await read(deep+'/observations.json'),baseline=await read(prior+'/evaluate.json');
  assert.equal(baseline.collection,hash(json(synthetic)));
  assert.equal(earlier.binding.prior,hash(json(baseline)));
  assert.equal(earlier.binding.receipt,manifest.admission);
  assert.equal(earlier.id,digest({binding:earlier.binding,code:earlier.code}));
  await locked(earlier.code,earlier.session.revision);
  committed(earlier.binding.code,earlier.session.revision);
  for(const n of names){
    const path=protocols[n].path,config=await engineConfig(path,{kind:'nodes',value:160000});
    assert.deepEqual(earlier.binding.protocols[n],{path,config,digest:digest(config)});
  }
  const raw=await artifact(deep+'/searches.json.gz',earlier.artifact);
  const inherited=reuseDeep(Chess,earlier,raw,roots,cache);
  const cal=await read('data/calibration.json');
  const binding={revision,code,protocols,deep:earlier.binding.protocols,workers:1,seed:null,
    e285:synthetic.id,e286:earlier.id,receipt:manifest.admission,artifacts:{...artifacts},
    prefixes:digest(roots),missing,inherited};
  const context={Chess,roots,cache,binding,id:digest(binding),cal,receipt,verifyArtifact,artifacts};
  if(purpose==='collect')return context;
  async function tree(folder){
    const inv=[single,june].includes(folder)?
      await matched(folder,'train','train',receipt):await read(folder+'/train.json');
    await locked(inv.code,inv.revision);assert.equal(inv.receipt,hash(json(receipt)));
    if(folder===old){
      const repeat=await read(folder+'/replay.json');
      for(const k of ['code','inputs','model','receipt','result'])assert.deepEqual(inv[k],repeat[k]);
    }
    return artifact(folder+'/models.json.gz',inv.model);
  }
  const models={cal,e3:await tree(e3),e4:await tree(e4)};
  const e315=await tree(single),e313=await tree(old),reference=await tree(june);
  assert.equal(reference.length,30000);
  return {...context,models,e315,e313,reference};
}
