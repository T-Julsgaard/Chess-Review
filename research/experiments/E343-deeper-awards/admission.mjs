import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {read,fingerprints,hash,json} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configuration} from '../E326-brilliant-verification/engine.mjs';
import {screened} from '../E332-fresh-brilliant-offers/admission.mjs';
import {compare} from '../E333-fresh-verification/metrics.mjs';
import {select,bindTarget} from '../E334-fresh-brilliant-labels/selection.mjs';
import {summarize} from '../E334-fresh-brilliant-labels/summary.mjs';
import {bind,id,selected,rootKey} from './selection.mjs';

export const depth='research/experiments/E333-fresh-verification';
export const labels='research/experiments/E334-fresh-brilliant-labels';

// Keep E334's order to reproduce its code digest, including all app imports.
export function inheritedFiles(revision) {
  const study=labels;
  const library=execFileSync('git',['ls-tree','--full-tree','-r','--name-only',revision,'--','lib'],{encoding:'utf8'})
    .trim().split(/\r?\n/).filter(f=>f.endsWith('.js')||f.endsWith('.mjs'));
  assert(library.includes('lib/chess.js')&&library.includes('lib/calibrated-search.js'));
  const files=[
    ...['plan.md','admission.mjs','selection.mjs','review.mjs','summary.mjs','controls.test.mjs','study.mjs','run.ps1']
      .map(f=>study+'/'+f),
    ...['engine.mjs','cases.mjs','review.mjs'].map(f=>'research/experiments/E326-brilliant-verification/'+f),
    ...['review.mjs','local.mjs','summary.mjs','controls.test.mjs'].map(f=>'research/experiments/E328-real-brilliant-labels/'+f),
    ...['study.mjs','admission.mjs','plan.md','replay.ps1'].map(f=>'research/experiments/E332-fresh-brilliant-offers/'+f),
    'research/experiments/E325-population-histories/panel.mjs','research/experiments/E322-weighted-histories/inputs.mjs',
    'research/experiments/E325-population-histories/prior.mjs','research/experiments/E325-population-histories/source.mjs',
    'research/experiments/E323-brilliant-evasions/panel.mjs',
    'research/experiments/E323-brilliant-evasions/runtime.mjs',
    'research/experiments/E327-brilliant-offers/metrics.mjs',
    'research/experiments/E291-error-direction/base.mjs','research/experiments/E321-sf19-histories/panel.mjs',
    'research/experiments/E282-rating-models/compact.mjs','research/experiments/E282-rating-models/evidence.mjs',
    'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E289-beginner-validation/scores.mjs',
    'research/experiments/E284-high-ratings/source.mjs',
    'package.json','package-lock.json','analysis.js','tests/helpers/app.mjs','browser-compat.js',
    'flags.js','chesscom.js','gamecache.js','lichess.js','move-grades.js','engine/uci.js','engine/progress.js',
    'tools/calibration/engine.mjs','tools/calibration/io.mjs','tools/calibration/engine-host.cjs',...library
  ];
  return files;
}

// Same frozen application sources as E334. No network or replacement book.
const parent='15820c16cc787d541f9012a014bc7456eabdf3a5';
const bookBlob='115b43483947fced8677f973cf9b2c4da3a11f5e';
const bookFile='data/book.json';

async function approvedBook(revision) {
  const source='https://github.com/lichess-org/chess-openings';
  assert.equal(execFileSync('git',['rev-parse',revision+':'+bookFile],{encoding:'utf8'}).trim(),bookBlob);
  const binding=await fingerprints([bookFile,'ATTRIBUTIONS.md','data/calibration.json']);
  committed(binding,parent);
  committed(binding,revision);
  assert.equal(binding['data/calibration.json'],'22366593977f4f910c060050ec2c6757b74c002924f8bc33cb8ee78792b55781');
  const notice=(await readFile('ATTRIBUTIONS.md','utf8')).split('## Opening book')[1].split('## ')[0];
  assert(notice.includes(bookFile)&&notice.includes('CC0 (public domain)')&&notice.includes(source));
  const {epd}=await read(bookFile);
  assert(epd&&typeof epd==='object'&&!Array.isArray(epd)&&Object.keys(epd).length>0);
  return {epd,book:{source,license:'CC0',bookBlob,dependency:binding[bookFile],attribution:binding['ATTRIBUTIONS.md']}};
}

async function matched(folder,file,revision,receipt,verifyArtifact) {
  const bound=await fingerprints(['main.json','replay.json','results.json'].map(f=>folder+'/'+f));
  await locked(bound,revision);
  const a=await read(folder+'/main.json'),b=await read(folder+'/replay.json');
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
  assert.deepEqual(Object.keys(a).sort(),Object.keys(b).sort());
  for(const key of Object.keys(a)) if(!['stage','durationMs','command','peakKiB','projected'].includes(key)) {
    assert.deepEqual(a[key],b[key],key);
  }
  assert.equal(a.receipt,hash(json(receipt)));
  const summary=await read(folder+'/results.json');
  assert.equal(a.result,hash(json(summary)));
  const path=folder+'/'+file;
  const rows=JSON.parse(verifyArtifact(await readFile(path),a.proof,path));
  return {a,rows,summary,provenance:{revision:a.revision,bound,proof:a.proof}};
}

export function cacheControls(prior,targets,games,entries,identity) {
  assert.equal(prior.length,targets.length);
  const cache={fresh:new Map(),checks:new Map(),prior:new Map()};
  function insert(map,key,value) {
    if(map.has(key)) assert.deepEqual(map.get(key),value);
    else map.set(key,value);
  }
  for(const [j,t] of targets.entries()) {
    const {index}=t.record,r=prior[j];
    assert.equal(id(r),id(t.record));
    assert.equal(r.kind,t.kind);
    const item=bindTarget(t,games[index],entries[index][1],games[index-index%3]);
    const key=rootKey(item.initial,item.moves.slice(0,-1));
    assert.equal(r.base.screen,t.record.key);
    assert.equal(r.candidate.screen,t.record.comparison);
    assert.equal(r.top,t.record.top);
    assert.equal(r.band,item.band);
    assert.equal(r.supplement,item.supplement);
    assert.equal(!!r.fresh,!!r.check);
    assert.equal(!!r.check,r.base.requested||r.candidate.requested);
    if(r.check) {
      assert.equal(r.fresh.identity,identity);
      const line=r.fresh.lines[0];
      assert.equal(line.pv.split(' ')[0],item.played);
      assert.equal(item.compact.bestmove,item.played);
      assert.deepEqual(line.score,item.compact.score);
      assert.equal(line.bound,'exact');
      assert.equal(line.multipv,1);
      assert(Number.isInteger(line.depth)&&line.depth>0);
      insert(cache.fresh,key,{source:'E334',value:r.fresh});
      insert(cache.checks,key,{source:'E334',value:r.check});
    }
    insert(cache.prior,id(r),r);
  }
  return cache;
}

export async function admit(revision) {
  const {games,entries,records,receipt,provenance}=await screened(revision);
  assert.equal(receipt.purpose,'test');
  const {data,verifyArtifact}=await permission('test');
  assert.deepEqual(receipt,data.receipt);
  const d=await matched(depth,'deeper.json.gz',revision,receipt,verifyArtifact);
  assert.equal(d.a.role,'independent August sacrifice verification');
  assert.deepEqual(d.a.provenance,provenance);
  await locked(d.a.code,d.a.revision);
  assert.match(d.a.identity,/^Stockfish 19\b/);
  const path='engine/stockfish-19-lite-single.js';
  const configurations=await Promise.all([200000,1000000].map(value=>engineConfig(path,{kind:'nodes',value})));
  assert.deepEqual(d.a.configs,configurations);
  const choices=records.filter(selected),seen=new Map();
  assert.equal(choices.length,d.rows.length);
  const items=choices.map((r,j)=>{
    assert(!j||r.index>choices[j-1].index||r.index===choices[j-1].index&&r.ply>choices[j-1].ply);
    return bind(r,d.rows[j],games[r.index],entries[r.index],games[r.index-r.index%3],seen);
  });
  assert.equal(seen.size,d.a.queries);
  assert.equal([...seen.values()].reduce((s,p)=>s+1+Number(p.recovered),0),d.a.calls);
  const baseline=entries.reduce((s,[,packed])=>s+packed.reduce((n,p)=>n+(p?.length??0),0),0);
  assert.deepEqual(compare(d.rows,games.length,baseline),d.summary);

  const v=await matched(labels,'observations.json.gz',revision,receipt,verifyArtifact);
  const application=await approvedBook(revision);
  const targets=select(records);
  const selection=hash(json(targets.map(({record:r,kind})=>[r.index,r.ply,kind])));
  assert.deepEqual(v.a.provenance,{screen:provenance,book:application.book,
    games:games.length,records:records.length,selection});
  const code=await fingerprints([...inheritedFiles(v.a.revision),'data/calibration.json','data/book.json','ATTRIBUTIONS.md']);
  const manifest=labels+'/code.json';
  await locked(await fingerprints([manifest]),revision);
  assert.deepEqual(await read(manifest),code);
  assert.equal(hash(json(code)),v.a.code);
  await locked(code,v.a.revision);
  assert.deepEqual(v.a.engine,{...await configuration(),position:'standard start with full played history'});
  assert.deepEqual(summarize(v.rows),v.summary);
  assert.equal(v.a.role,v.summary.role);
  const cache=cacheControls(v.rows,targets,games,entries,d.a.identity);
  return {items,cache,receipt,book:application.epd,preliminary:d.summary,
    provenance:{screen:provenance,book:application.book,depth:d.provenance,labels:v.provenance,
      selection:digest(choices.map(id)),identity:d.a.identity}};
}
