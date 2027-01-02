import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {consequence,replayGame} from './mate.mjs';
import {summary,clean} from './outcomes.mjs';
import {marker} from './panel.mjs';

const opening=['f2f3','e7e5','g2g4'];
const score=(u,cp)=>[u,cp,null,0,1000,0];
function play(reply,side='w',stored){
  const line=opening.concat(reply??[]);
  const packed=line.map((v,i)=>{
    if((i%2===0)!==(side==='w'))return null;
    if(i===2)return [[...score('e2e4',0)],[v,null,-1]];
    if(i===3&&reply!=='d8h4')return [['d8h4',null,1],score(v,0)];
    return [score(v,0)];
  });
  return replayGame(Chess,line,side,packed,stored);
}
test('the first avoidable offer can end immediately, go unplayed or have no reply',()=>{
  const a=play('d8h4');
  assert.equal(a.end,'received');assert.equal(a.incidents[0].reply,'mated');
  assert.equal(a.incidents[0].decision,2);assert.equal(a.incidents[0].ply,2);
  assert.equal(a.incidents[0].offered,'large');
  assert.equal(play('d7d5').incidents[0].reply,'escaped');
  assert.equal(play().incidents[0].reply,'absent');
  assert.throws(()=>play('d8h4','w',{...a.corrected,offered:0}));
});
test('switch sides to identify a missed immediate win on the reply',()=>{
  const a=play('d7d5','b');
  assert.equal(a.incidents[0].missed,'large');
  assert.equal(a.incidents[0].bestMateOne,true);
  assert.equal(a.corrected.missed,1);assert.equal(a.end,'other');
  const b=play('d8h4','b');
  assert.equal(b.incidents.length,0);assert.equal(b.end,'delivered');
});
test('exact legal endpoints override search scores at a double error',()=>{
  const draw={cp:0,wdl:[0,1000,0]};
  const a=consequence(true,true,draw,draw);
  assert.deepEqual(a.best,[1,1]);assert.deepEqual(a.played,[0,0]);
  assert.equal(a.missed,'large');assert.equal(a.offered,'large');
  assert.equal(consequence(true,false,draw,{mate:2}).missed,'mate');
  assert.equal(consequence(true,false,draw,{cp:700,wdl:[1000,0,0]}).missed,'winning');
  assert.equal(consequence(true,false,draw,{cp:700,wdl:[0,1000,0]}).missed,'unclear');
  assert.equal(consequence(false,true,{mate:-3},draw).offered,'lost');
});
test('first reply and later mate are separate, overlap counts a game only once',()=>{
  const first=play('d7d5'),last=play('d8h4'),miss=play('d7d5','b');
  const a=summary([{incidents:[...first.incidents,...miss.incidents,...last.incidents],
    result:0,end:'received'}]);
  assert.equal(a.errors.n,1);assert.equal(a.both,1);assert.equal(a.simultaneous,0);
  assert.equal(a.offer.reply.escaped.n,1);assert.equal(a.offer.reply.escaped.taken,1);
  assert.equal(a.offer.multiple,1);assert.equal(a.offer.events,2);
  assert.equal(a.mateResultConflict,0);
});
test('clean material is independent of mate flags and marker identity',()=>{
  assert.equal(clean({corrected:{adverse:0,n:20,missed:1}}),true);
  assert.equal(clean({corrected:{adverse:0,n:19}}),false);
  assert.equal(marker({initial:1,added:false}),'initial');
  assert.equal(marker({initial:0,added:true}),'added');
  assert.equal(marker({initial:-1,added:false}),'low');
  assert.equal(marker({initial:0,added:false}),null);
});
