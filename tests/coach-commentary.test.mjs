import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {explainMove} from '../lib/move-explanation.js';
import {COACHES} from '../lib/learning/coaches.js';
import {coachPicker, coachReply, coachVoice} from '../lib/learning/coach-voice.js';

test('coaches vary recurring lines, then let the move speak for itself',()=>{
  const move=new Chess().move('Nf3');
  for (const {id} of COACHES) {
    const history=[];
    const speak=ply=>coachVoice(id,move,true,ply,coachPicker(history,ply)).voice('develop the knight','develops the knight');
    const lines=[0,2,4,6].map(speak);
    assert.notEqual(lines[0],lines[1],id);
    assert.match(lines[3],/^(I develop|The rival develops) the knight\.$/,id);
    assert.deepEqual([0,2,4,6].map(speak),lines,id);
    const quiet=ply=>coachReply(id,{move,generic:true},null,coachPicker(history,ply));
    const prompts=[0,2,4,6].map(quiet);
    for (const [index,prompt] of prompts.entries()) {
      assert.doesNotMatch(prompt,/[{}]|undefined/,id);
      assert.notEqual(prompt,prompts[index-1],id);
    }
  }
});

test('the Soviet coach responds to pawn chases and to the actual winner',()=>{
  const history=[];
  const chase=ply=>coachVoice('old_soviet',{san:'a6'},true,ply,coachPicker(history,ply))
    .voice('kick your bishop on b5 with a pawn');
  const first=chase(5),second=chase(11);
  assert.notEqual(first,second);
  assert.equal(chase(5),first);
  assert.match(first,/kick your bishop on b5 with a pawn/);
  assert.equal(chase(13),'I kick your bishop on b5 with a pawn.');
  const mate={san:'Qh4#'};
  assert.match(coachVoice('old_soviet',mate,false,3).mate,/first loss since 1974/);
  assert.doesNotMatch(coachVoice('old_soviet',mate,true,3).mate,/loss/);
});

test('all ten opponents voice the same board facts without grading the move',()=>{
  const move=new Chess().move('e4');
  for(const mine of [true,false]){
    const lines=new Set();
    for(const coach of COACHES){
      const input={beforeFen:move.before,afterFen:move.after,category:'played',
        viewerSide:coach.id==='nature_documentarian'?null:mine?'b':'w',
        ...coachVoice(coach.id,move,mine,0)};
      const line=explainMove(input).summary;
      assert.match(line,/center, freeing (my|your|the) bishop on f1/,coach.id);
      assert.doesNotMatch(line,/Stockfish|{|}|[Tt]hey /);
      assert.equal(explainMove(input).summary,line);
      lines.add(line);
    }
    assert.equal(lines.size,10);
  }
});

test('a coach describes the actual capture and the player’s recapture',()=>{
  const c=new Chess();
  c.move('e4');c.move('d5');
  const take=c.move('exd5'),recapture=c.move('Qxd5');
  const explain=(move,mine)=>explainMove({beforeFen:move.before,afterFen:move.after,
    earlierFens:[take.before],category:'played',viewerSide:'b',...coachVoice('wise_grandma',move,mine,2)}).summary;
  assert.match(explain(take,true),/I capture your pawn\.$/);
  assert.match(explain(recapture,false),/You recapture my pawn\.$/);
});

function exchange(pgn,id='mentor') {
  const c=new Chess();
  c.loadPgn(pgn);
  const moves=c.history({verbose:true}), viewerSide=moves.at(-2).color;
  const [player,coach]=moves.slice(-2).map((move,i)=>{
    const index=moves.length-2+i;
    return {move,...explainMove({
      beforeFen:move.before,afterFen:move.after,category:'played',
      earlierFens:moves.slice(0,index).map(m=>m.before),afterPv:i?'':moves.at(-1).lan,
      viewerSide:id==='nature_documentarian'?null:viewerSide,...coachVoice(id,move,!!i,index),
    })};
  });
  return {player,coach,reply:coachReply(id,coach,player)};
}

test('one connected reply distinguishes defense, counterattack and a queen retreat',()=>{
  const lines=COACHES.map(({id})=>exchange('1. e4 e5 2. Nf3 Nc6',id).reply);
  for (const line of lines) {
    assert.match(line,/pawn/i);
    assert.match(line,/knight/i);
    assert.doesNotMatch(line,/e5|undefined|[{}]/);
  }
  assert.equal(new Set(lines).size,COACHES.length);
  assert.match(exchange('1. e4 e5 2. Nf3 Nf6').reply,/counterattacking yours/);
  assert.match(exchange('1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5').reply,/gained a tempo.*queen/);
});

test('the most interesting move can belong to either side, with no second evaluation',()=>{
  const won=exchange('1. Nf3 e5 2. Nxe5 a6');
  assert.equal(won.reply,won.player.summary);
  assert.match(won.reply,/undefended pawn/);
  const checked=exchange('1. d4 e5 2. dxe5 Bb4+');
  assert.equal(checked.reply,checked.coach.summary);
  assert.match(checked.reply,/check/);
  const parried=exchange('1. e4 e5 2. Bc4 Nc6 3. Qh5 g6');
  assert.equal(parried.reply,'I had to deal with your threat of mate on f7.');
  assert.equal(coachReply(null,parried.coach,parried.player),parried.coach.summary);
});
