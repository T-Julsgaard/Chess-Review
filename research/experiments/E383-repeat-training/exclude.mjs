import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';

// Compare with every D025 reservation. The earlier cohort includes
// opposite sides and later games never used by the direct model.
export function exclude(games,reserve){
  assert(games.length&&games.length%6===0);
  const roster=values=>{
    assert(values.length&&values.every(x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)));
    const set=new Set(values);
    assert.equal(set.size,values.length);
    return set;
  };
  const names=roster(reserve.people),ids=roster(reserve.games);
  const players=new Set(),seen=new Set(),first=[];
  const key=id=>{
    assert(typeof id==='string'&&id.length>0);
    return hash('D025:'+id);
  };
  for(let i=0;i<games.length;i+=6){
    const people=new Set();
    for(let j=0;j<6;j++){
      const g=games[i+j];
      assert(!seen.has(g.id)&&!ids.has(key(g.id)));
      assert(g.sourceMonth==='2026-06'&&g.focal===games[i].focal);
      assert(g.fold===games[i].fold&&[0,1,2,3,4].includes(g.fold));
      assert(g.players.length===2&&g.players.some(p=>p.id===g.focal));
      assert(g.players[0].id!==g.players[1].id);
      seen.add(g.id);
      for(const p of g.players){
        assert(!players.has(p.id)&&!names.has(key(p.id)));
        people.add(p.id);
      }
      if(j<3)first.push(hash(json(g)));
    }
    assert.equal(people.size,7);
    for(const id of people)players.add(id);
  }
  return {games:seen.size,accounts:players.size,first:hash(json(first)),
    reservedGames:ids.size,reservedAccounts:names.size};
}
