import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {explainMove} from '../lib/move-explanation.js';
import {COACHES} from '../lib/learning/coaches.js';
import {coachVoice} from '../lib/learning/coach-voice.js';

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
  assert.match(explain(take,true),/I capture your pawn on d5/);
  assert.match(explain(recapture,false),/You recapture my pawn on d5/);
});
