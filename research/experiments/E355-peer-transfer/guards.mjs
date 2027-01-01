import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {key} from '../E314-fresh-800/sparse.mjs';

// Compare all focal and opponent identities, not solely first-game players.
export function disjoint(games,reserve,manifest) {
  const ids=new Set(reserve.games),people=new Set(reserve.people);
  assert.equal(ids.size,manifest.games);
  assert.equal(people.size,manifest.accounts);
  for(const g of games) {
    assert(!ids.has(hash('D025:'+g.id)),'D025 game overlap');
    for(const p of g.players) assert(!people.has(hash('D025:'+p.id)),'D025 player overlap');
  }
}

// Each engine receives its own verifier. Full move history and restricted
// move both matter, even when two positions have identical current boards.
export function verifier(Chess) {
  const seen=new Map();
  const session={plies:0,decisions:0,queries:0,repeated:0};
  function inspect(g,[signature,packed]) {
    assert.equal(signature,digest(g));
    assert.equal(packed.length,g.moves.length);
    const board=new Chess(),history=[];
    for(const [j,pair] of packed.entries()) {
      const decoded=pair.map(decode),played=g.moves[j];
      verifyLegal(board,decoded,played);
      session.plies++;
      for(const [k,value] of decoded.entries()) {
        const token=key(history,k?played:null);
        session.queries++;
        if(seen.has(token)) {
          assert.deepEqual(seen.get(token),value);
          session.repeated++;
        } else seen.set(token,value);
      }
      history.push(played);
    }
    return packed;
  }
  return {session,inspect,clear:()=>seen.clear()};
}
