import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inputs, read, save, pgn} from './review-priority-inputs.mjs';
import {hash} from '../../tools/calibration/io.mjs';

export const revision = '3a04f1af2dc42c343bd79782918d327750507cd9';
export const dir = 'scratch/open-great';
export {read, save};
export const {games, records} = await inputs();
mkdirSync(dir, {recursive:true});
const temp = mkdtempSync(dir + '/snapshot-');
execFileSync('git', ['archive','-o',temp+'/app.tar',revision,'--',':(top,glob)*.js','lib','engine','package.json',
  'tests/helpers/app.mjs','data/book.json','data/calibration.json'], {windowsHide:true});
execFileSync('tar',['-xf',temp+'/app.tar','-C',temp], {windowsHide:true});
export const fromRoot = path => import(pathToFileURL(resolve(temp,path)));
export const file = resolve(temp,'engine/stockfish-19-lite-single.js');
const {app, loadGame} = await fromRoot('tests/helpers/app.mjs');
const cleanup = [];
export const close = () => cleanup.forEach(f => f());
export const a = app({after:f => cleanup.push(f)});
a.context.__book = read(temp+'/data/book.json').epd;
a.run('BOOK=__book; CALIB=__publicCalibration');
const original = a.run('classifyMove');
const source = original.toString();
const relaxed = source.replace('!previousMiss && wasNotMateRel(0) && notMateRel', 'notMateRel')
  .replace('(previousMistake || pStd(0) === "blunder") && onlyGoodReply', 'onlyGoodReply');
assert(!relaxed.includes('!previousMiss && wasNotMateRel') && relaxed.includes('&& onlyGoodReply(i, state)'));
export const broad = a.run('('+relaxed+')');
export const normal = original;
const observe = a.run('onlyGoodReply');
let gates = [];
a.replace('onlyGoodReply', (i,s) => { gates.push(i-1); return observe(i,s); });
export const fingerprint = hash(JSON.stringify([revision,read('scratch/review-priority/inputs.json'),
  relaxed,hash(readFileSync(import.meta.filename))]));
export function setup(k) {
  const game = games[k], s = loadGame(a,pgn(game));
  s.activeEngineBuild = 'sf19lite';
  s.players = Object.fromEntries(game.players.map(p=>[p.color,p]));
  s.searchPreviews = []; s.clocks = [];
  Object.assign(s.settings,{enginePath:'sf19lite',engineDepth:16,engineSkill:20,classifyLines:2,engineLines:2});
  s.bests = structuredClone(records[k].scored.map(r=>r.result));
  s.evals = s.bests.map((r,i)=>a.call('whiteRel',r.score,s.positions[i].fen));
  s._sacCache = []; s._forcedCache = [];
  return s;
}
export function classify(fn) {
  gates = [];
  a.replace('classifyMove',fn);
  a.call('classifyLine',a.state);
  return {gates, labels:Array.from(a.state.classif.slice(1)), offers:[...a.state.offerChecks]};
}
