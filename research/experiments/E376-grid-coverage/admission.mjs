import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {hash} from '../E281-paired-accuracy/panel.mjs';

export function external({single,plain},direct,history){
  assert.equal(single.length,3);
  const score=(tree,rich)=>{
    assert.deepEqual(Object.keys(rich),tree.names);
    assert(!tree.names.some(k=>/rating|target|label|direct|result|outcome|opponent|player|clock|weight|sample|fold/i.test(k)));
    assert(Object.values(rich).every(Number.isFinite));
    const value=estimate(tree,{rich});
    assert(Number.isFinite(value));
    return value;
  };
  const observations=single.map(x=>score(direct,x));
  return {B:observations.reduce((s,v)=>s+v,0)/3,H:score(history,plain),observations};
}

export function evidence(row,direct,history){
  assert(['fit','cal'].includes(row.role));
  const {B,H,observations}=external(row.x,direct,history);
  assert.deepEqual(observations,row.direct);
  assert.equal(row.gameY.length,3);
  assert(row.gameY.every(y=>Number.isInteger(y)&&y>0&&y<2500));
  assert.equal(row.y,row.gameY[0]);
  if(row.role==='fit'){
    assert.equal(row.weight,1);
    assert(row.sample==='general'||row.sample==='below'&&row.y<800||
      row.sample==='lower'&&row.y>=800&&row.y<1000);
  }else assert(row.sample==='general'&&Number.isFinite(row.weight)&&row.weight>=1);
  return {B,H,y:row.y,sample:row.sample};
}

export function exclusions(roster,early,supplement){
  const inventory=values=>{
    assert(values.length&&values.every(x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)));
    const set=new Set(values);
    assert.equal(set.size,values.length);
    return set;
  };
  const players=inventory(roster.people),games=inventory(roster.games);
  const allPeople=new Set(),allGames=new Set();
  const valid=x=>typeof x==='string'&&x.length>0;
  const key=id=>hash('D025:'+id);
  function check(rows,size){
    assert(rows.length>0&&rows.length%size===0);
    for(let i=0;i<rows.length;i+=size){
      const people=new Set();
      for(const row of rows.slice(i,i+size)){
        assert(valid(row.id)&&!allGames.has(row.id)&&!games.has(key(row.id)));
        allGames.add(row.id);
        assert.equal(row.players.length,2);
        assert(row.players.some(p=>p.id===row.focal)&&row.focal===rows[i].focal);
        assert(row.players[0].id!==row.players[1].id);
        for(const p of row.players){
          assert(valid(p.id)&&!allPeople.has(p.id)&&!players.has(key(p.id)));
          people.add(p.id);
        }
        if(size===6){
          assert(row.sourceMonth==='2026-06'&&row.fold===rows[i].fold&&[0,1,2,3,4].includes(row.fold));
        }else{
          assert(row.sourceMonth==='2026-08'&&row.role==='fit'&&row.weight===1);
          assert(row.sample===rows[i].sample&&['below','lower'].includes(row.sample));
        }
      }
      assert.equal(people.size,size+1);
      for(const id of people)allPeople.add(id);
    }
  }
  check(early,6);check(supplement,3);
  return {reservedAccounts:players.size,reservedGames:games.size,
    priorAccounts:allPeople.size,priorGames:allGames.size};
}
