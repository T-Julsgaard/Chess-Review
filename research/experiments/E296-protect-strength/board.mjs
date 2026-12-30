import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {board,predict} from '../E290-beginner-peers/board.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {avg} from '../E293-strength-performance/strength.mjs';
import {read,json,hash} from '../E281-paired-accuracy/panel.mjs';

const prior='research/experiments/E290-beginner-peers';
export const deps=[prior+'/board.mjs',prior+'/train.json',
  'research/experiments/E284-high-ratings/style.mjs','research/experiments/E282-rating-models/moves.mjs',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E293-strength-performance/strength.mjs'];

export async function predictor({data,verifyArtifact,Chess},artifacts){
  const meta=await read(prior+'/train.json');
  await locked(meta.code,meta.revision);
  assert.equal(meta.receipt,hash(json({...data.receipt,purpose:'train'})));
  const path=prior+'/model.json.gz';
  const fit=JSON.parse(verifyArtifact(await readFile(path),meta.model,path));
  artifacts[path]=meta.model.sha256;
  return games=>{
    assert.equal(games.length,3);
    return avg(games,({moves,timeControl,color})=>{
      const style=board(Chess,moves,timeControl,null)[color];
      assert(!style.complete);
      const value=predict(fit,style).plain;
      assert(Number.isFinite(value));
      return value;
    });
  };
}

export function onlyMoves(games){
  return games.map(g=>({moves:g.moves,timeControl:g.timeControl,
    color:g.players.find(p=>p.id===g.focal).color}));
}
