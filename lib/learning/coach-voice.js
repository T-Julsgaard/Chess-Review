import {Chess} from '../chess.js';

// The verb phrase comes from the same board facts as Review. Keep the two
// forms intact ("attack ... and give check" / "attacks ... and gives check").
// A game can be replayed, so the wording stays tied to the move.
const voices = {
  drunk_uncle: {
    me:['Watch this. I {act}.', 'If Gary asks, I meant to {act}.', 'Pretty sure I {act}. Yep.'],
    develop:'I {act}. Still got it. Which colour am I?',
    castle:'I {act}. Two pieces in one go! Perfectly legal, I checked.',
    you:['Hang on, you {act}.', 'Even without my glasses I can see you {act}.', 'You {act}. Gary owes me five bucks.'],
    take:'I {act}. That one’s coming home with me.',
    check:'I {act}. Hear that, Gary?',
    center:'Gary, we’ve both gone for the center. Which bishop was I going to bring out?',
    defend:'You’re after my pawn! Good thing I remembered how the {piece} moves.',
    counter:'You’re after my pawn? Funny, I was just looking at yours.',
    parry:'Gary, did you see that? I nearly got mated on {square}.',
    chase:'You made me spend a move saving my queen. Gary’s counting, isn’t he?',
    quiet:'Hang on, let me see that board again. What changed?',
    mate:'Somebody write down which colour I was.',
  },
  life_coach: {
    me:['My intention here is to {act}.', 'I take a breath and {act}.', 'I’m giving myself permission to {act}.'],
    develop:'I {act}. Growth starts outside the comfort zone.',
    castle:'I {act}. Even kings need boundaries.',
    you:['You {act}. How does that feel?', 'Notice what changes when you {act}.', 'You {act}. Let’s sit with that.'],
    take:'I {act}. Letting go takes practice.',
    check:'I {act}. Remember to breathe.',
    center:'We both took space in the center. Notice how much more room our bishops have.',
    defend:'My pawn’s under pressure, so I’m giving it some support with my {piece}.',
    counter:'We’re both putting pressure on a pawn. How does that change your plan?',
    parry:'One deep breath and I spotted your mate threat on {square}.',
    chase:'You’ve gained a tempo. My queen needs a little space.',
    quiet:'Take a breath. Which of your pieces could use more room?',
    mate:'I’m journaling about this one.',
  },
  conspiracy_theorist: {
    me:['Off the record, I {act}.', 'I {act}. That’s the cover story.', 'First I {act}. Follow the thread.'],
    develop:'I {act}. Big Theory knew I’d do that.',
    castle:'I {act}. The rook is my alibi.',
    you:['You {act}. Interesting timing.', 'So you {act}. Who tipped you off?', 'You {act}. I’m pinning this to the wall.'],
    take:'I {act}. One less witness.',
    check:'I {act}. Now the king’s involved.',
    center:'Two central pawns, two open diagonals. You call that a coincidence?',
    defend:'You thought my pawn was alone? My {piece} is on guard.',
    counter:'We’re both targeting a pawn. There’s a pattern here.',
    parry:'I’ve foiled your plot to mate me on {square}.',
    chase:'You’ve flushed my queen out. Who tipped you off?',
    quiet:'Look for the piece nobody’s paying attention to.',
    mate:'And every piece has an alibi.',
  },
  wise_grandma: {
    me:['I’ll just {act}, dear.', 'While the kettle boils, I {act}.', 'Let me {act}. There we are.'],
    develop:'Out you come, love. I {act}.',
    castle:'I {act}. That’s the king tucked in.',
    you:['You {act}, dear.', 'Oh, I see it now. You {act}.', 'You {act}. Pass me my glasses, love.'],
    take:'I {act}. I’ll keep it safe, dear.',
    check:'I {act}. No sleeping at the table, love.',
    center:'We’ve both made room for a bishop, dear. It’ll get busy in the center.',
    defend:'After my pawn already, dear? My {piece} will look after it.',
    counter:'After my pawn, love? I’ve got my eye on yours too.',
    parry:'That was nearly mate on {square}, dear. You keep me on my toes.',
    chase:'You’ve sent my queen packing, love. That bought you a little time.',
    quiet:'Have a look at your pieces, love. Who’s still waiting for a turn?',
    mate:'There’s still time for tea.',
  },
  nature_documentarian: {
    me:['The rival {does}.', 'At last, the rival {does}.', 'In a rare close-up, the rival {does}.'],
    you:['Our subject {does}.', 'Observe how the player {does}.', 'Here, our subject {does}.'],
    develop:'Emerging from the back rank, the rival {does}.',
    castle:'Seeking shelter, the rival {does}.',
    take:'The rival {does}. The circle of life continues.',
    check:'The rival {does}. The king is suddenly alert.',
    center:'Both sides claim territory in the center, opening new paths for their bishops.',
    defend:'The pawn attracts a predator. A {piece} comes to its defense.',
    counter:'Each side has spotted an unguarded pawn.',
    parry:'The king survives a close call on {square}.',
    chase:'The queen retreats under pressure, costing her side a tempo.',
    quiet:'A moment of calm. Watch the pieces at the edges of the board.',
    mate:'The king has run out of habitat.',
  },
  mentor: {
    me:['Here’s my idea. I {act}.', 'My plan is to {act}.', 'With this move I {act}.'],
    develop:'I {act}. Which pieces still need a job?',
    castle:'I {act}. Look where the rook ends up.',
    you:['You {act}. What changed?', 'Look at how you {act}.', 'You {act}. Now scan the whole board.'],
    take:'I {act}. Count the pieces again.',
    check:'I {act}. Start with the king.',
    center:'We’ve both claimed space in the center and opened a diagonal for a bishop.',
    defend:'You put pressure on my pawn, so I’m bringing my {piece} over to defend it.',
    counter:'You attacked my pawn, so I’m counterattacking yours. Both are undefended.',
    parry:'I had to deal with your threat of mate on {square}.',
    chase:'You’ve gained a tempo by chasing my queen away.',
    quiet:'Which of your pieces has the least room to move?',
    mate:'Let’s find the last chance to get out.',
  },
  hustler: {
    me:['For five bucks I’ll {act}.', 'Watch my hands. I {act}.', 'Here’s the deal. I {act}.'],
    you:['You {act}. I see your angle.', 'You {act}. Now we got a game.', 'You {act}. Seen that one in the park.'],
    take:'I {act}. Rent’s due.',
    develop:'I {act}. Everybody earns their keep here.',
    castle:'I {act}. Two for the price of one.',
    check:'I {act}. Your turn, champ.',
    center:'We split the center, champ. Both bishops are open for business.',
    defend:'Nice try, champ. My {piece} says that pawn’s off the market.',
    counter:'You’re eyeing my pawn, champ, and I’m eyeing yours.',
    parry:'Almost had me with that mate on {square}, champ.',
    chase:'You made me spend a move saving my queen. Smart money.',
    quiet:'Which piece of yours is getting a free ride?',
    mate:'First game’s on the house.',
  },
  professor: {
    me:['My thesis is simple. I {act}.', 'By way of illustration, I {act}.', 'Allow me to {act}.'],
    develop:'Chapter one, development. I {act}.',
    castle:'I {act}. The rook deserves half the credit.',
    you:['Observe how you {act}.', 'You {act}. A useful case study.', 'You {act}. See my footnote on page 83.'],
    take:'I {act}. Kindly amend the material balance.',
    check:'I {act}. The king requires our immediate attention.',
    center:'A useful symmetry. Both central pawns have opened diagonals for bishops.',
    defend:'Your attack on the pawn gives my {piece} a new assignment as its defender.',
    counter:'A counterattack. We’re each threatening an undefended pawn.',
    parry:'Your threat of mate on {square} demanded an immediate answer.',
    chase:'A textbook gain of tempo. You’ve made me spend a move saving my queen.',
    quiet:'A small exercise. Which piece would you improve first?',
    mate:'That concludes the proof.',
  },
  kid_prodigy: {
    me:['Ooh, I get to {act}!', 'I {act}. Can we play faster?', 'I’m gonna {act}. Watch!'],
    develop:'I {act}. My coach calls that doing my homework.',
    castle:'I {act}. King first! I lost a tournament that way.',
    you:['You {act}. I tried that at recess!', 'Wait, you {act}? Let me think.', 'You {act}. My coach made me drill that.'],
    take:'I {act}. Can I keep it?',
    check:'I {act}! My favourite part!',
    center:'We both went for the center! Now our bishops can get out.',
    defend:'Hey, that’s my pawn! My {piece}’s got it covered.',
    counter:'We’re both going after a pawn! Who’s going to blink first?',
    parry:'Whoa, you almost got me with mate on {square}!',
    chase:'You chased my queen away! That cost me a whole move.',
    quiet:'Quick, which of your pieces has the most moves?',
    mate:'One more before bedtime?',
  },
  old_soviet: {
    me:['I {act}. Enough.', 'In the old hall we learned to {act}.', 'I {act}. No lecture required.'],
    develop:'I {act}. Nobody sits out training.',
    castle:'I {act}. Even a king needs a winter coat.',
    you:['You {act}. I am listening.', 'You {act}. The tea can wait.', 'You {act}. I have seen this before. In 1974.'],
    take:'I {act}. Honest work.',
    check:'I {act}. Put down telephone.',
    center:'We share the center. Both bishops have a way out.',
    defend:'You attack my pawn, so my {piece} stands guard.',
    counter:'You attack my pawn, I attack yours. Now we calculate.',
    parry:'You threatened mate on {square}. I saw it in time.',
    chase:'You chase my queen and gain a tempo. Good.',
    quiet:'Find your worst piece. Give it work.',
    mate:'We reset the pieces. Tea first.',
  },
};

export function coachVoice(id, move, mine, ply) {
  const lines = voices[id];
  if (move.san.endsWith('#')) return {mate:lines.mate};
  const options = mine ? lines.me : lines.you;
  const turn = Math.floor(ply/2);
  return {voice:(base,third)=>{
    // Let the reason stand on its own between jokes, particularly during
    // long exchanges. Use the actual action, not just the type of piece.
    const plain = id==='nature_documentarian' ? (mine?'The rival':'Our subject')+' {does}.'
      : mine?'I {act}.':'You {act}.';
    const template = mine && base.startsWith('castle ') ? lines.castle
      : turn%2 && (!mine || !base.startsWith('develop ')) ? plain
      : mine && move.san.endsWith('+') ? lines.check
      : mine && move.captured ? lines.take
      : mine && base.startsWith('develop ') ? lines.develop
      : options[Math.floor(turn/2)%options.length];
    return template.replace('{act}',base).replace('{does}',third);
  }};
}

// Use the same priorities in every language. On a tie the latest move
// describes the position the player actually has in front of them.
function priority({move,focus={},generic}) {
  if (generic) return 0;
  if (move.promotion || focus.tactic && focus.tactic!=='attack') return 5;
  if (move.san.endsWith('+') || focus.winning) return 4;
  if (move.captured || focus.tactic || focus.strong || focus.attackedPawn) return 3;
  if (focus.quiet==='developPressure' || focus.quiet?.startsWith('castle')) return 2;
  return 1;
}

// The previous move is only supplied when it's the player's half of this
// exchange. Never narrate a threat as current once the coach has answered it.
export function coachReply(id,last,previous) {
  const lines = voices[id], {move,focus:now={}} = last;
  if (previous) {
    const then = previous.focus || {};
    if (then.mateSquare && !new Chess(move.after).moves().some(san=>san.endsWith('#'))) {
      return lines && priority(last)<4 ? lines.parry.replace('{square}',then.mateSquare) : last.summary;
    }
    if (lines && then.attackedPawn && now.attackedPawn) {
      const board = new Chess(move.after);
      if (!board.isAttacked(then.attackedPawn,move.color) &&
          board.attackers(then.attackedPawn,previous.move.color).includes(previous.move.to)) return lines.counter;
    }
    if (lines && then.quiet==='centerBishop' && now.quiet==='centerBishop') return lines.center;
    if (lines && then.attackedPawn && then.attackedPawn===now.defendedSquare) {
      return lines.defend.replace('{piece}',now.piece);
    }
    if (lines && then.tactic==='attack' && then.target===move.from && move.piece==='q' && now.quiet==='save') {
      return lines.chase;
    }
    const answered = now.escape || previous.move.san.endsWith('+') || now.defendedSquare || now.quiet==='save' ||
      move.captured && move.to===previous.move.to || then.target===move.from;
    if (!answered && priority(previous)>priority(last)) return previous.summary;
  }
  return last.generic && lines ? lines.quiet : last.summary;
}
