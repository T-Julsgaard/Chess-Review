import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {roster as historical} from '../E325-population-histories/prior.mjs';
import {ledger as D25} from '../E325-population-histories/source.mjs';

// Membership only. D025 blocked all its general players, including
// unsearched histories. Include the June and August supplements.
export async function roster(base){
  const before=await historical(base);
  const index=D25+'/manifest.json',repeat=D25+'/registration-replay.json';
  await locked(await fingerprints([index,repeat]),head());
  const m=await read(index),replay=await read(repeat);
  await locked(m.code,m.revision);
  assert.equal(m.receipt,hash(json({...base.data.receipt,purpose:'collect'})));
  for(const k of ['receipt','revision','code','games','accounts','excluded'])
    assert.deepEqual(m[k],replay[k]);
  const path=D25+'/roster.json.gz';
  const reserve=JSON.parse(base.verifyArtifact(await readFile(path),m.excluded,path));
  const people=new Set(reserve.people),ids=new Set(reserve.games);
  assert.equal(ids.size,m.games);assert.equal(people.size,m.accounts);
  return {blockedGame:id=>ids.has(hash('D025:'+id))||before.blockedGame(id),
    blockedPlayer:id=>people.has(hash('D025:'+id))||before.blockedPlayer(id)};
}
