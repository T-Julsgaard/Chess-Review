import {readFile, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const revision = '8be6edde5a84eddf6988c477613e068e11af0277';
export const ledger = 'research/datasets/D003-paired-prefix';
export const study = 'research/experiments/E281-paired-accuracy';
export const hash = data => createHash('sha256').update(data).digest('hex');
export const json = x => JSON.stringify(x, null, 2) + '\n';
export const head = () => execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
export const read = async file => JSON.parse(await readFile(file,'utf8'));
export async function fingerprints(files) {
  return Object.fromEntries(await Promise.all(files.map(async file =>
    [file, hash((await readFile(file,'utf8')).replaceAll('\r\n','\n'))])));
}
export const collectorFiles = [study+'/panel.mjs',study+'/collect.mjs','tools/calibration/engine.mjs',
  'tools/calibration/io.mjs','tools/calibration/engine-host.cjs'];
const root = resolve(process.env.E281_SOURCE || 'scratch/verify-d001-qJi4j5');
const frozen = file => pathToFileURL(resolve(root,file)).href;

export function choose(game, Chess) {
  const board = new Chess(), candidates = [], fallback = [];
  for (let i=0; i<Math.min(71,game.moves.length); i++) {
    const ply=i+1, move=game.moves[i];
    if (board._moves().length>1) {
      fallback.push(ply);
      if ([10,11,30,31,50,51,70,71].includes(ply)) candidates.push(ply);
    }
    board.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
  }
  const pick = (items,prefix) => items.map(v=>[hash(prefix+v),v]).sort()[0][1];
  const ply = pick(candidates.length ? candidates : fallback,'E281:ply:'+game.id+':');
  const history=game.moves.slice(0,ply-1), played=game.moves[ply-1];
  const before = new Chess();
  for (const move of history) before.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
  const legal=before.moves({verbose:true}).map(m=>m.lan);
  assert(legal.includes(played) && legal.length>1);
  const foil=pick(legal.filter(m=>m!==played),'E281:foil:'+game.id+':'+ply+':');
  return {ply,history,played,foil,legal,color:before.turn()};
}

// D003 has no separate PGN or normalized-game file. Reconstruct the
// in-memory view from guarded parents, and verify its registered digest.
export async function panel(purpose, register=false) {
  const files=['research/data-policy.mjs','research/fresh-format.mjs','research/d001-format.mjs',
    'research/datasets/D001-public-baseline/reconstruct.mjs','research/datasets/approved-sources.json',
    'research/datasets/D001-public-baseline/manifest.json','research/datasets/D002-fresh-prefix/manifest.json',
    'lib/chess.js','tools/calibration/core.mjs'];
  for (const file of files) {
    const original=execFileSync('git',['show',revision+':'+file],{encoding:'utf8',maxBuffer:8000000});
    assert.equal(hash((await readFile(resolve(root,file),'utf8')).replaceAll('\r\n','\n')),hash(original.replaceAll('\r\n','\n')),file);
  }
  const {openResearchData,verifyArtifact}=await import(frozen('research/data-policy.mjs'));
  const {selectCohort}=await import(frozen('research/fresh-format.mjs'));
  const {Chess}=await import(frozen('lib/chess.js'));
  const data=await openResearchData(['D001','D002'],{root,purpose});
  const base='research/datasets/D002-fresh-prefix/';
  const parents=['tools/calibration/public/dataset.json.gz',base+'games.json.gz',base+'sources.json'];
  const previous=[...await data.readJson(parents[0]),...await data.readJson(parents[1])];
  const excluded={gameIds:previous.map(g=>g.id),playerIds:previous.flatMap(g=>g.players.map(p=>p.id.toLowerCase()))};
  const frames=[];
  for(const s of (await data.readJson(parents[2])).sources) {
    const name=s.frames[0].artifact;
    parents.push(name);
    frames.push({month:s.month,name,decoded:await data.readFrame(name)});
  }
  const {games,exclusions}=selectCohort(frames,excluded,600);
  const ids=new Set(excluded.gameIds), players=new Set(excluded.playerIds);
  for(const game of games) {
    assert(!ids.has(game.id)); ids.add(game.id);
    for(const p of game.players) {assert(!players.has(p.id.toLowerCase()));players.add(p.id.toLowerCase());}
  }
  assert.equal(games.length,1800);
  assert.deepEqual(['train','validation','test'].map(s=>games.filter(g=>g.split===s).length),[900,300,600]);
  const normalized=Buffer.from(JSON.stringify(games));
  const manifest={id:'D003',sourceIds:['lichess-standard-2026-summer'],format:'E281-disjoint-prefix-view-v1',
    revision,code:await fingerprints([study+'/panel.mjs']),parentManifests:data.receipt.manifestHashes,
    parents:Object.fromEntries(parents.map(f=>[f,data.receipt.inputHashes[f]])),
    normalized:{bytes:normalized.length,sha256:hash(normalized)},games:games.length,players:games.length*2,
    locators:hash(JSON.stringify(games.map(g=>[g.id,g.locator,g.split]))),exclusions};
  if(register) {
    assert.equal(purpose,'collect');
    await writeFile(ledger+'/manifest.json',json(manifest),{flag:'wx'});
    await writeFile(ledger+'/admission.json',json(data.receipt),{flag:'wx'});
  } else assert.deepEqual(manifest,await read(ledger+'/manifest.json'));
  return {games,Chess,manifest,receipt:data.receipt,verifyArtifact,data};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const register=process.argv[2]==='register';
  const {manifest}=await panel(register?'collect':'inspect',register);
  console.log({games:manifest.games,players:manifest.players,sha256:manifest.normalized.sha256});
}
