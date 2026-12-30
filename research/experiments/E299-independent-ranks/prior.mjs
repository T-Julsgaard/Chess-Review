import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {roster as historical} from '../E297-longer-history/prior.mjs';
import {ledger as D17} from '../E297-longer-history/source.mjs';

// Only exclusion membership is exposed. Verify D017 using its signed-off
// derivative and the previous roster. Never inspect historical scores.
export async function roster(base){
  const before=await historical(base);
  const index=D17+'/manifest.json',path=D17+'/development.json.gz';
  await locked(await fingerprints([index]),head());
  const m=await read(index);
  await locked(m.code,m.revision);
  assert.equal(m.receipt,hash(json({...base.data.receipt,purpose:'collect'})));
  const games=JSON.parse(base.verifyArtifact(await readFile(path),m.file,path));
  const people=new Set(),ids=new Set();
  for(const g of games){
    assert(!before.blockedGame(g.id));ids.add(g.id);
    for(const p of g.players)people.add(p.id);
  }
  assert.equal(ids.size,m.games);assert.equal(people.size,m.accounts);
  for(const id of people)assert(!before.blockedPlayer(id));
  return {blockedGame:id=>ids.has(id)||before.blockedGame(id),
    blockedPlayer:id=>people.has(id)||before.blockedPlayer(id)};
}
