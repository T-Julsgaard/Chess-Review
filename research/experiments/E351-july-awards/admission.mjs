import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {scan,aggregate} from '../E327-brilliant-offers/metrics.mjs';
import {ledger,panel,rating,side} from '../E335-peer-confirmation/panel.mjs';
import {band} from '../E334-fresh-brilliant-labels/selection.mjs';
import {inheritedFiles} from '../E343-deeper-awards/admission.mjs';
import {selected,id} from '../E343-deeper-awards/selection.mjs';
import {checkProof} from './metrics.mjs';

export const study='research/experiments/E351-july-awards';
const folder=name=>'research/experiments/'+name;
const e343=folder('E343-deeper-awards');
export async function dependencies(revision){
  const files=[...inheritedFiles(revision),
    ...['plan.md','study.mjs','admission.mjs','search.mjs','audit.mjs','metrics.mjs','controls.test.mjs','run.ps1']
      .map(k=>study+'/'+k),
    ...['admission.mjs','selection.mjs','summary.mjs','review.mjs','controls.test.mjs','plan.md']
      .map(k=>e343+'/'+k),
    ...['E329-brilliant-depth/metrics','E331-verification-cost/metrics','E333-fresh-verification/metrics',
      'E335-peer-confirmation/panel','E335-peer-confirmation/source','E335-peer-confirmation/prior',
      'E335-peer-confirmation/collect','E314-fresh-800/sparse','E008-human-quality-curves/code/queries']
      .map(k=>folder(k+'.mjs')),
    ...['manifest.json','registration-replay.json','scores.json'].map(k=>ledger+'/'+k),
    'data/calibration.json','data/book.json','ATTRIBUTIONS.md'];
  const code=await fingerprints(files);
  committed(code,revision);
  return code;
}

export async function book(revision){
  const blob='115b43483947fced8677f973cf9b2c4da3a11f5e',file='data/book.json';
  assert.equal(execFileSync('git',['rev-parse',revision+':'+file],{encoding:'utf8'}).trim(),blob);
  const binding=await fingerprints([file,'ATTRIBUTIONS.md','data/calibration.json']);
  committed(binding,'15820c16cc787d541f9012a014bc7456eabdf3a5');
  assert.equal(binding['data/calibration.json'],'22366593977f4f910c060050ec2c6757b74c002924f8bc33cb8ee78792b55781');
  const notice=(await readFile('ATTRIBUTIONS.md','utf8')).split('## Opening book')[1].split('## ')[0];
  assert(notice.includes(file)&&notice.includes('CC0 (public domain)')&&
    notice.includes('https://github.com/lichess-org/chess-openings'));
  const {epd}=await read(file);
  assert(epd&&Object.keys(epd).length);
  return epd;
}

// Reconstruct the source on both registrations. Every later use is bound to
// the two identical registrations and rechecks both compressed partitions.
export async function source(register){
  const access=register?await panel('test'):await permission('test');
  const {data,verifyArtifact}=access;
  const manifest=access.manifest??await read(ledger+'/manifest.json');
  const inv=await read(ledger+'/scores.json');
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(manifest.id,'D026');
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(inv.stage,'collection');
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,await configs());
  const file=ledger+'/test-nodes19.json.gz';
  const load=async(f,e)=>JSON.parse(verifyArtifact(await readFile(f),e,f));
  const games=access.games??await load(ledger+'/test.json.gz',manifest.files.test);
  const entries=await load(file,inv.files[file]);
  assert.equal(games.length,8015*3);assert.equal(games.length,entries.length);
  const membership=access.membership??hash(json(games.map(g=>hash(json(g)))));
  assert.equal(membership,inv.binding.membership);
  for(const [i,g] of games.entries()){
    assert.equal(g.role,'test');assert.equal(g.sourceMonth,'2026-07');
    assert.equal(entries[i][0],digest(g));
  }
  return {games,entries,receipt:data.receipt,verifyArtifact,provenance:{
    dataset:inv.binding.dataset,membership,collection:inv.id,scores:inv.files[file],
    games:manifest.files.test,protocols:digest(inv.binding.protocols),receipt:hash(json(data.receipt))}};
}

export async function select({games,entries}){
  const cut=(await read('data/calibration.json')).clsWp?.good??2;
  assert.equal(cut,2);
  const source=(await readFile('analysis.js','utf8')).replaceAll('\r\n','\n');
  for(const rule of ['minAfterPawns: -0.5','clearlyWinningPawns: CLEAR_WIN_CP / 100',
    'if (wp >= t.good) r = "good"','return 100 * expectedPoints(score, annotationOutcome(i, state))',
    'if (!decisive) return _sacAt(i, state) && !state._offers[i]?.mateOnly'])assert(source.includes(rule));
  const inspect=scan(cut),records=[],all=[],start=Date.now();
  let baseline=0,moves=0;
  for(let index=0;index<games.length;index+=3){
    const g=games[index],packed=entries[index][1];
    const {n,rows}=inspect(g,packed,index,side(g));
    records.push(...rows.filter(selected));
    baseline+=packed.reduce((s,p)=>s+(p?.length??0),0);
    moves+=g.decisionCounts[side(g)];
    all.push({y:rating(g),band:band(rating(g)),weight:g.weight,games:[n]});
    if(all.length===36)assert((Date.now()-start)*games.length/108<90*60000);
    if(all.length%500===0)console.log('Verified first games',all.length);
  }
  const screen=aggregate(all);
  assert.equal(screen.general.histories,8000);assert.equal(screen.supplement.histories,15);
  assert.equal(screen.general.moves+screen.supplement.moves,moves);
  assert.equal(records.length,['ordinary','near','decisive'].reduce((s,k)=>s+screen.general[k]+screen.supplement[k],0));
  assert.equal(new Set(records.map(id)).size,records.length);
  assert(records.length>=24);
  return {records,summary:{screen,baseline,moves,games:all.length,selected:records.length,
    order:digest(records.map(id))}};
}

export async function archive(revision,receipt,verifyArtifact,configs,engine){
  const legacy=new Map(),modern=new Map(),artifacts={};
  const cache={fresh:new Map(),checks:new Map(),prior:new Map()};
  let identity;
  async function evidence(name,filename){
    const dir=folder(name);
    const bound=await fingerprints(['main','replay','results'].map(k=>dir+'/'+k+'.json'));
    await locked(bound,revision);
    const a=await read(dir+'/main.json'),b=await read(dir+'/replay.json');
    assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
    for(const k of ['receipt','revision','proof','result','code','provenance'])assert.deepEqual(a[k],b[k]);
    assert.equal(a.receipt,hash(json(receipt)));
    assert.equal(a.result,hash(json(await read(dir+'/results.json'))));
    if(typeof a.code==='string'){
      const h=await read(dir+'/code.json');
      assert.equal(a.code,hash(json(h)));await locked(h,a.revision);
    }else await locked(a.code,a.revision);
    artifacts[name]={bound,proof:a.proof};
    const file=dir+'/'+filename;
    const rows=JSON.parse(verifyArtifact(await readFile(file),a.proof,file));
    return {a,b,rows};
  }
  const add=(map,p)=>{
    checkProof(p,p.key);
    if(map.has(p.key))assert.deepEqual(map.get(p.key),p);
    else map.set(p.key,p);
  };
  for(const [i,name] of ['E329-brilliant-depth','E331-verification-cost','E333-fresh-verification'].entries()){
    const {a,b,rows}=await evidence(name,i===1?'million.json.gz':'deeper.json.gz');
    identity??=a.identity;
    assert.equal(a.identity,identity);assert.equal(b.identity,identity);
    assert.match(identity,/^Stockfish 19\b/);
    if(i===2){
      assert.deepEqual(a.configs,configs);assert.deepEqual(b.configs,configs);
      for(const row of rows)for(const p of [...row.proof,...row.reference])add(modern,p);
    }else{
      assert.deepEqual(a.config,configs[i]);assert.deepEqual(b.config,configs[i]);
      const map=new Map();
      for(const row of rows)for(const p of row.proof)add(map,p);
      legacy.set(configs[i].budget.value,map);
    }
  }
  const committedIndex=execFileSync('git',['ls-tree','--name-only',revision,'--',e343+'/main.json'],
    {encoding:'utf8'}).trim();
  assert.equal(!!committedIndex,existsSync(e343+'/main.json'));
  if(committedIndex){
    const {a,b,rows}=await evidence('E343-deeper-awards','observations.json.gz');
    assert.deepEqual(a.engine,b.engine);
    assert.deepEqual(a.engine,{...engine,position:'standard start with full played history'});
    assert.equal(a.provenance.identity,identity);
    for(const [name,map] of [['primary',cache.fresh],['checks',cache.checks]]){
      for(const [root,{value}] of rows[name]){
        assert(!map.has(root));map.set(root,{source:'prior',value});
      }
    }
  }
  return {legacy,modern,identity,artifacts,cache};
}
