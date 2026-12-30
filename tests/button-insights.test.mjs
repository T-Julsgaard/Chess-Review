import test from 'node:test';
import assert from 'node:assert/strict';
import {gameInsights} from '../lib/button-insights.js';
import {reviewTactic} from '../lib/move-explanation.js';
import {buttonResponse, INSIGHT_LABELS} from '../lib/i18n/button-insights.js';
import {workspaceMessages} from '../lib/i18n/workspace-messages.js';

function game(length) {
  return Array.from({length},(_,i)=>({ply:i+1,color:i%2?'b':'w',best:{cp:0},played:{cp:0},category:'good'}));
}
function mateChance(length) {
  const rows=game(length);
  Object.assign(rows[0],{best:{mate:2},category:'miss',drop:55});
  return rows;
}
const pick=(rows,Result='1-0',opts={})=>gameInsights(rows,{headers:{Result},...opts});

test('mate in four instead of two is never a miss, even if the player subsequently loses',()=>{
  const rows=mateChance(22);
  rows[0].played={mate:4};
  for(const result of ['1-0','0-1','1/2-1/2']) {
    const facts=pick(rows,result);
    assert.notEqual(facts.w.kind,'mate');
    assert.notEqual(facts.b.kind,'escapeMate');
  }
});

test('a short finish, a resignation or a temporarily vanished mate score gets leeway',()=>{
  const rows=mateChance(7);
  rows.at(-1).san='Rd8#';
  assert.equal(pick(rows).w.kind,'finish');
  assert.notEqual(pick(mateChance(16)).w.kind,'mate');
  for(const [index,score] of [[1,-4],[10,2]]) {
    const resumed=mateChance(21);
    resumed[index].best={mate:score};
    resumed[index].played={mate:score};
    assert.notEqual(pick(resumed).w.kind,'mate');
  }
  const stillWinning=mateChance(25);
  for (const row of stillWinning.slice(1)) row.best={cp:row.color==='w'?700:-700};
  assert.notEqual(pick(stillWinning).w.kind,'mate');
});

test('a lost mate that becomes a draw, loss or sustained detour outranks a brilliant move',()=>{
  for(const [result,length] of [['1/2-1/2',6],['0-1',4],['1-0',17]]) {
    const rows=mateChance(length);
    rows[2].category='brilliant';
    const facts=pick(rows,result);
    assert.deepEqual(facts.w,{kind:'mate',move:1,n:2});
    assert.equal(facts.b.kind,'escapeMate');
    assert.deepEqual(facts.both,facts.w);
  }
  assert.notEqual(pick(mateChance(2),'*').w.kind,'mate');
});

test('a resignation prompt needs both a winning position and a stated resignation',()=>{
  const rows=game(2);
  rows[1].played={cp:-600};
  const result=Termination=>gameInsights(rows,{headers:{Result:'0-1',Termination}}).w.kind;
  assert.equal(result('Black won by resignation'),'resigned');
  assert.notEqual(result('Black won on time'),'resigned');
  rows[1].played={cp:600};
  assert.notEqual(result('Black won by resignation'),'resigned');
});

test('the tactical clue is tied to a legal move on the actual board and hides the solution',()=>{
  const fen='4k3/8/8/7q/3N4/8/8/4K3 w - - 0 23';
  assert.equal(reviewTactic(fen,'d4f5'),null);
  assert.equal(reviewTactic(fen,'d4d7'),null);
  const rows=game(2);
  Object.assign(rows[0],{fen:fen.replace('3N4','4N3'),bestmove:'e4f6',best:{cp:400},category:'mistake'});
  const insights=pick(rows);
  assert.equal(insights.w.kind,'knight');
  const {insight}=buttonResponse({ok:true,me:'w',insights});
  assert.deepEqual(insight.lines,['Can you find the knight fork on move {0}?']);
  assert.equal(insight.move,23);
  assert.ok(!JSON.stringify(insight).includes('f6'));
});

test('specific timing, missed replies and sustained comebacks beat generic suggestions',()=>{
  const rows=game(12);
  Object.assign(rows[4],{category:'blunder',drop:60,played:{cp:-400}});
  assert.equal(pick(rows).w.kind,'turn');
  rows[5].best={cp:400};
  assert.equal(pick(rows).w.kind,'escaped');
  const stats={w:{clock:{thinkMoves:6,averageThink:5,longestThink:{ply:5,seconds:20}}}};
  assert.equal(pick(rows,'1-0',{stats}).w.kind,'time');
  rows[6].best=rows[8].best={cp:-420};
  rows[10].san='Re8#';
  rows.pop();
  assert.equal(pick(rows,'1-0',{stats}).w.kind,'comeback');
});

test('strong runs exclude theory and keep the question on a single second line',()=>{
  const rows=game(12);
  for(const row of rows) row.top=true;
  rows[0].category='book';
  const insights=pick(rows);
  assert.equal(insights.w.n,5);
  assert.equal(insights.b.n,6);
  assert.equal(buttonResponse({ok:true,me:'w',insights}).insight.lines.length,2);
  assert.equal(buttonResponse({ok:true,insights:{both:{kind:'mate'}}}).insight,undefined);
  assert.equal(buttonResponse({ok:true,insights:{both:{kind:'unknown'}}}).insight,undefined);
  const messages=workspaceMessages('de');
  for(const source of INSIGHT_LABELS) assert.ok(messages[source],source);
});
