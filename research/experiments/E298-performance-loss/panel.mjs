import assert from 'node:assert/strict';
import {panel as history,band,targets,ledger} from '../E297-longer-history/panel.mjs';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

export const study='research/experiments/E298-performance-loss';
export {band,targets,ledger};
export function firstThree(games){
  assert(games.length%6===0);
  return games.filter((_,i)=>i%6<3);
}
export async function panel(purpose){
  const base=await history(purpose),games=firstThree(base.games);
  assert.equal(games.length,6645);
  assert.equal(base.manifest.role,'development');
  const membership=hash(json(games.map(g=>hash(json(g)))));
  return {...base,games,membership};
}
