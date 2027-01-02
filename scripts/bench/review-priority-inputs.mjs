// Run from the repository root with the approved D001 source available.
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {permission} from '../../research/experiments/E284-high-ratings/source.mjs';
import {hash} from '../../tools/calibration/io.mjs';
import {Chess} from '../../lib/chess.js';

export const revision='77c8ffd6b3ede7bde6fee273b33e741d88b96098';
export const dir='scratch/review-priority';
export const read=file=>JSON.parse(readFileSync(file,'utf8'));
export function save(file, value) {
  writeFileSync(file+'.tmp',JSON.stringify(value));
  renameSync(file+'.tmp',file);
}
export function archive(dest, paths) {
  mkdirSync(dest,{recursive:true});
  const file=resolve(dest,'../source.tar');
  execFileSync('git',['archive','-o',file,revision,'--',...paths],{windowsHide:true});
  execFileSync('tar',['-xf',file,'-C',dest],{windowsHide:true});
}
export async function inputs() {
  const {data}=await permission('analyze',false);
  const panel=await data.readJson('tools/calibration/public/dataset.json.gz');
  const strata=Array.from({length:5},(_,band)=>panel.filter(g=>g.split==='train'&&g.band===band)
    .sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
  const games=Array.from({length:20},(_,i)=>strata.map(group=>group[i])).flat();
  const base=process.env.TWO_LINE_RUN || 'scratch/budget-source/scratch/two-line-budgets';
  const study=read('docs/benchmarks/2027-01-02-two-lines/results.json');
  const manifest=read(base+'/manifest.json');
  assert.deepEqual(manifest.receipt,data.receipt);
  assert.equal(manifest.fingerprint,study.nodes.fingerprint);
  const bytes=games.map((_,i)=>readFileSync(base+'/'+i+'.json'));
  assert.equal(hash(JSON.stringify(bytes.map(hash))),study.nodes.evidence);
  const records=bytes.map((b,i)=>{
    const row=JSON.parse(b);
    assert.equal(row.fingerprint,manifest.fingerprint);
    assert.equal(row.id,games[i].id);
    assert.equal(row.scored.length,games[i].moves.length+1);
    return row;
  });
  const control={revision,evidence:study.nodes.evidence,receipt:data.receipt};
  mkdirSync(dir,{recursive:true});
  if (existsSync(dir+'/inputs.json')) assert.deepEqual(read(dir+'/inputs.json'),control);
  else save(dir+'/inputs.json',control);
  return {games,records};
}
export function pgn(game) {
  const board=new Chess();
  for (const p of game.players) board.setHeader(p.color==='w'?'WhiteElo':'BlackElo',String(p.rating));
  for (const move of game.moves) board.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
  return board.pgn();
}
