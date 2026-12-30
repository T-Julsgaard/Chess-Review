import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {pinned,ledger as D6} from '../E284-high-ratings/source.mjs';
import {panel as previous,ledger as D16,study as E296} from '../E296-protect-strength/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {study,ledger} from './source.mjs';

const {metadata,recordsIn}=await import(pinned('research/fresh-format.mjs'));
const name=ledger+'/prior.json';
const dest='research/runs/E297/prior.json.gz';
const mask=x=>hash('D017:'+x);
const sorted=s=>[...s].map(mask).sort();
export async function roster({data,verifyArtifact}){
  const inv=await read(name);
  committed(await fingerprints([name]),head());
  assert.deepEqual(inv.code,await fingerprints(Object.keys(inv.code)));
  committed(inv.code,inv.revision);
  assert.equal(inv.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const x=JSON.parse(verifyArtifact(await readFile(dest),inv.file,dest));
  const people=new Set(x.people),ids=new Set(x.ids);
  assert.equal(people.size,inv.accounts);assert.equal(ids.size,inv.games);
  return {blockedGame:id=>ids.has(mask(id)),blockedPlayer:id=>people.has(mask(id))};
}

async function register(replay){
  const revision=head(),start=Date.now();
  const code=await fingerprints([study+'/prior.mjs',E296+'/panel.mjs',D16+'/manifest.json',
    D6+'/manifest.json','research/experiments/E291-error-direction/base.mjs']);
  committed(code,revision);
  const june=await previous('collect'),july=june.prior,recent=july.prior,last=recent.prior,prior=last.prior;
  const {data,roster}=prior.prior,people=new Set(),ids=new Set();
  const manifest=await read(D6+'/manifest.json');
  assert.equal(hash(json(manifest)),prior.manifest.parentD006);
  function ban(g){ids.add(g.id);for(const p of g.players)people.add(p.id.toLowerCase())}
  for(const g of [...prior.games,...prior.prior.games,...prior.prior.fit,...prior.prior.prior.games,...prior.prior.prior.prior.prior.games,
    ...prior.prior.prior.prior.games,...Object.values(roster).flat()])ban(g);
  for(const g of await data.readJson('tools/calibration/public/dataset.json.gz'))ban(g);
  for(const s of (await data.readJson('research/datasets/D002-fresh-prefix/sources.json')).sources){
    const frame=await data.readFrame(s.frames[0].artifact);
    for(const {start,end} of recordsIn(frame)){
      let g;
      try{g=metadata(frame.subarray(start,end),s.month)}catch{continue}
      ban(g);
    }
  }
  assert.equal(people.size,prior.manifest.counts.priorPlayers+prior.manifest.accounts);
  assert.equal(ids.size,prior.manifest.counts.priorGames+prior.manifest.games);
  last.games.forEach(ban);
  assert.equal(people.size,last.manifest.counts.priorPlayers+last.manifest.accounts);
  assert.equal(ids.size,last.manifest.counts.priorGames+last.manifest.games);
  recent.games.forEach(ban);
  assert.equal(people.size,recent.manifest.counts.priorPlayers+recent.manifest.accounts);
  assert.equal(ids.size,recent.manifest.counts.priorGames+recent.manifest.games);
  july.games.forEach(ban);
  assert.equal(people.size,july.manifest.counts.priorPlayers+july.manifest.accounts);
  assert.equal(ids.size,july.manifest.counts.priorGames+july.manifest.games);
  [...june.calibration,...june.games].forEach(ban);
  assert.equal(people.size,june.manifest.counts.priorPlayers+june.manifest.accounts);
  assert.equal(ids.size,june.manifest.counts.priorGames+june.manifest.games);
  const [bytes,file]=pack({people:sorted(people),ids:sorted(ids)});
  const entry={revision,code,receipt:hash(json(data.receipt)),accounts:people.size,games:ids.size,file,
    command:'node '+study+'/prior.mjs '+(replay?'replay':'register'),node:process.version,
    platform:process.platform,durationMs:Date.now()-start};
  await mkdir('research/runs/E297',{recursive:true});
  if(replay)assert.deepEqual((await read(name)).file,file);
  await writeFile(dest,bytes,{flag:'wx'});
  await writeFile('research/runs/E297/prior-receipt.json',json(data.receipt),{flag:'wx'});
  await writeFile('research/runs/E297/prior.json',json(entry),{flag:'wx'});
  console.log('Excluded',entry.accounts,'accounts and',entry.games,'games',entry.file.sha256);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert(['register','replay'].includes(process.argv[2]));await register(process.argv[2]==='replay');
}
