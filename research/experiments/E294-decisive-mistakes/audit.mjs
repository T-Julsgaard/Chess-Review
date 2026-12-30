import assert from 'node:assert/strict';
import {clean,gain,inspect} from '../E289-beginner-validation/tactics.mjs';
import {uci} from './legal.mjs';

// Uses only legal moves, including the actual reply, never search output,
// account, rating, or game result. A clean capture can still be a sacrifice.
export function audit(Chess,line,color){
  const b=new Chess(),events=[];
  for(const [ply,u] of line.entries()){
    const moves=b._moves(),m=moves.find(x=>uci(x)===u);
    assert(m,'Invalid tactical input');
    let event;
    if(b.turn()===color&&moves.length>1){
      event={...inspect(b,moves,m),realized:false};
      events.push(event);
    }
    b._makeMove(m);
    if(event?.drop&&line[ply+1]){
      const reply=b._moves().find(x=>uci(x)===line[ply+1]);
      assert(reply,'Invalid reply');
      event.realized=clean(b,reply,gain(m));
    }
  }
  assert(events.length);
  const count=k=>events.filter(x=>x[k]).length;
  return {events,n:events.length,rate:count('adverse')/events.length,
    adverse:count('adverse'),realized:count('realized'),offered:count('offeredMate'),
    missed:count('missedMate'),mate:count('mate')};
}
