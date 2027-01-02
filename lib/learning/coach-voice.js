import {Chess} from '../chess.js';

// The verb phrase comes from the same board facts as Review. Keep the two
// forms intact ("attack ... and give check" / "attacks ... and gives check").
// A game can be replayed, so the wording stays tied to the move.
const voices = {
  drunk_uncle: {
    me:['I {act}. Someone write that down before I forget why.', 'If Gary asks, I meant to {act}.', 'I {act}. Your aunt taught me that one.'],
    develop:['I {act}. Look at that, a volunteer!', 'I {act}. Can’t have the whole team on the bench.'],
    castle:'I {act}. Two pieces in one go! Perfectly legal, I checked.',
    you:['Hang on, you {act}.', 'Even without my glasses I can see you {act}.', 'You {act}. Gary owes me five bucks.'],
    take:['I {act}. That one’s coming home with me.', 'I {act}. Where’s the little dish for these?'],
    check:['I {act}. Did I say check out loud or just think it?', 'I {act}. Wake up, Your Majesty!'],
    center:['We both went for the center. Who let the bishops out?', 'Two pawns in the middle and room for both bishops. I remember this bit!'],
    defend:'You’re after my pawn! Good thing I remembered how the {piece} moves.',
    counter:'You’re after my pawn? Funny, I was just looking at yours.',
    parry:'Gary, did you see that? I nearly got mated on {square}.',
    chase:'You made me spend a move saving my queen. Gary’s counting, isn’t he?',
    quiet:['From {from} to {square}. Where did I put my glasses?', 'Hang on. Who’s watching {square}? I see two of everything.'],
    win:'Quick, get a picture before we move anything.',
    lose:'Best of three. I’ve just remembered which colour I am.',
  },
  life_coach: {
    me:['I {act}. That’s going on the vision board.', 'I take a breath and {act}.', 'I’ve decided to {act}. My group will be thrilled.'],
    develop:['I {act}. The back rank was getting a little codependent.', 'I {act}. Look who finally left the comfort zone!'],
    castle:'I {act}. Even kings need boundaries.',
    you:['You {act}. How does that feel?', 'Notice what changes when you {act}.', 'You {act}. Let’s sit with that.'],
    take:['I {act}. Letting go takes practice.', 'I {act}. I find decluttering so restorative.'],
    check:['I {act}. How is your king handling the attention?', 'I {act}. Your king gets to be a priority today.'],
    center:['We both took space in the center. Notice how much more room our bishops have.', 'We’ve found common ground in the center. Our bishops can finally get out.'],
    defend:'My pawn’s under pressure, so I’m giving it some support with my {piece}.',
    counter:'We’re both putting pressure on a pawn. How does that change your plan?',
    parry:'One deep breath and I spotted your mate threat on {square}.',
    chase:'You’ve gained a tempo. My queen needs a little space.',
    quiet:['Take a breath. Which of your pieces could use more room?', 'Let’s check in with the piece on {square}. Does it have support?'],
    win:'Let’s give your king a minute to process this.',
    lose:'I’m going to need a bigger journal.',
  },
  conspiracy_theorist: {
    me:['Off the record, I {act}.', 'I {act}. That’s the cover story.', 'First I {act}. Follow the thread.'],
    develop:['I {act}. My agent is in position.', 'I {act}. Too conspicuous?'],
    castle:'I {act}. The rook is my alibi.',
    you:['You {act}. Interesting timing.', 'So you {act}. Who tipped you off?', 'You {act}. I’m pinning this to the wall.'],
    take:['I {act}. One less witness.', 'I {act}. That piece knew too much.'],
    check:['I {act}. Now the king’s involved.', 'I {act}. This goes all the way to the top.'],
    center:['Two central pawns, two open diagonals. You call that a coincidence?', 'Both bishops get a way out and the pawns meet in the center. Who arranged this?'],
    defend:'You thought my pawn was alone? My {piece} is on guard.',
    counter:'We’re both targeting a pawn. There’s a pattern here.',
    parry:'I’ve foiled your plot to mate me on {square}.',
    chase:'You’ve flushed my queen out. Who tipped you off?',
    quiet:['Who benefits now that {from} is empty?', 'Circle {square} in red. Which pieces can see it?'],
    win:'And every piece has an alibi.',
    lose:'You and my king were in on this together.',
  },
  wise_grandma: {
    me:['I’ll just {act}, dear.', 'While the kettle boils, I {act}.', 'Let me {act}. There we are.'],
    develop:['Out you come, love. I {act}.', 'I {act}. No elbows at the back of the board, please.'],
    castle:'I {act}. That’s the king tucked in.',
    you:['You {act}, dear.', 'Oh, I see it now. You {act}.', 'You {act}. Pass me my glasses, love.'],
    take:['I {act}. I’ll keep it safe, dear.', 'I {act}. Into the biscuit tin it goes.'],
    check:['I {act}. No sleeping at the table, love.', 'I {act}. Your king’s wanted at the front door.'],
    center:['We’ve both made room for a bishop, dear. It’ll get busy in the center.', 'Two pawns in the middle. Mind the bishops, love. They’ve got room now.'],
    defend:'After my pawn already, dear? My {piece} will look after it.',
    counter:'After my pawn, love? I’ve got my eye on yours too.',
    parry:'That was nearly mate on {square}, dear. You keep me on my toes.',
    chase:'You’ve sent my queen packing, love. That bought you a little time.',
    quiet:['Have a look at your pieces, love. Who’s still waiting for a turn?', 'Have a peek at {square}, dear. What can that piece reach?'],
    win:'There, dear. Now you know why Grandpa plays draughts.',
    lose:'Oh, that was lovely. Do it again so I can show the girls.',
  },
  nature_documentarian: {
    me:['The rival {does}.', 'At last, the rival {does}.', 'In a rare close-up, the rival {does}.'],
    you:['Our subject {does}.', 'Observe how the player {does}.', 'Here, our subject {does}.'],
    develop:['Emerging from the back rank, the rival {does}.', 'The rival {does}. A first excursion from the nest.'],
    castle:'Seeking shelter, the rival {does}.',
    take:['The rival {does}. We’ll spare you the slow motion.', 'The rival {does}. The local population declines.'],
    check:['The rival {does}. The king is suddenly alert.', 'The rival {does}. The king would prefer a smaller film crew.'],
    center:['Both sides claim territory in the center, opening new paths for their bishops.', 'Two pawns stake out the center. Behind them, the bishops glimpse daylight.'],
    defend:'The pawn attracts a predator. A {piece} comes to its defense.',
    counter:'Each side has spotted an unguarded pawn.',
    parry:'The king survives a close call on {square}.',
    chase:'The queen retreats under pressure, costing her side a tempo.',
    quiet:['A moment of calm. Watch the pieces at the edges of the board.', 'The camera settles on {square}. What’s within striking distance?'],
    win:'The king has run out of habitat.',
    lose:'A rare sight. The observer has become the prey.',
  },
  mentor: {
    me:['Here’s my idea. I {act}.', 'My plan is to {act}.', 'With this move I {act}.'],
    develop:['I {act}. Which pieces still need a job?', 'I {act}. Count how many of us are off the back rank.'],
    castle:'I {act}. Look where the rook ends up.',
    you:['You {act}. What changed?', 'Look at how you {act}.', 'You {act}. Now scan the whole board.'],
    take:['I {act}. Who got the better deal?', 'I {act}. What can you take back?'],
    check:['I {act}. Can you block, capture or move the king?', 'I {act}. Which replies keep your pieces working?'],
    center:['We’ve both claimed space in the center and opened a diagonal for a bishop.', 'We’ve both claimed space in the center. How far can each bishop see now?'],
    defend:'You put pressure on my pawn, so I’m bringing my {piece} over to defend it.',
    counter:'You attacked my pawn, so I’m counterattacking yours. Both are undefended.',
    parry:'I had to deal with your threat of mate on {square}.',
    chase:'You’ve gained a tempo by chasing my queen away.',
    quiet:['Which of your pieces has the least room to move?', 'What changed when {from} became vacant?', 'Who controls {square} now?'],
    win:'Let’s rewind. When did your king lose its last escape square?',
    lose:'You got me. Which piece made the escape impossible?',
  },
  hustler: {
    me:['For five bucks I’ll {act}.', 'Watch my hands. I {act}.', 'Here’s the deal. I {act}.'],
    you:['You {act}. I see your angle.', 'You {act}. Now we got a game.', 'You {act}. Seen that one in the park.'],
    take:['I {act}. Rent’s due.', 'I {act}. I’ll put it toward my retirement.'],
    develop:['I {act}. Everybody earns their keep here.', 'I {act}. First day on the job.'],
    castle:'I {act}. Two for the price of one.',
    check:['I {act}. Your king owes me a move.', 'I {act}. Let’s see your exit strategy.'],
    center:['We split the center, champ. Both bishops are open for business.', 'Half the center each and a free diagonal apiece. Deal?'],
    defend:'Nice try, champ. My {piece} says that pawn’s off the market.',
    counter:'You’re eyeing my pawn, champ, and I’m eyeing yours.',
    parry:'Almost had me with that mate on {square}, champ.',
    chase:'You made me spend a move saving my queen. Smart money.',
    quiet:['Which piece of yours is getting a free ride?', 'What’s a square like {square} worth around here?'],
    win:'First game’s on the house.',
    lose:'You were the one hustling me, weren’t you?',
  },
  professor: {
    me:['My thesis is simple. I {act}.', 'By way of illustration, I {act}.', 'Allow me to {act}.'],
    develop:['I {act}. Attendance on the back rank is falling.', 'I {act}. Kindly consider that piece enrolled.'],
    castle:'I {act}. The rook deserves half the credit.',
    you:['Observe how you {act}.', 'You {act}. A useful case study.', 'You {act}. See my footnote on page 83.'],
    take:['I {act}. Kindly amend the material balance.', 'I {act}. Subtraction, for once, is the easy part.'],
    check:['I {act}. The king requires our immediate attention.', 'I {act}. A compulsory question for your king.'],
    center:['A useful symmetry. Both central pawns have opened diagonals for bishops.', 'Two pawns claim the center. For extra credit, trace the new bishop diagonals.'],
    defend:'Your attack on the pawn gives my {piece} a new assignment as its defender.',
    counter:'A counterattack. We’re each threatening an undefended pawn.',
    parry:'Your threat of mate on {square} demanded an immediate answer.',
    chase:'A textbook gain of tempo. You’ve made me spend a move saving my queen.',
    quiet:['A small exercise. Which piece would you improve first?', 'For one mark, what can now pass through {from}?'],
    win:'That concludes the proof.',
    lose:'I owe you a footnote in the next edition.',
  },
  kid_prodigy: {
    me:['Ooh, I get to {act}!', 'I {act}. Can we play faster?', 'I’m gonna {act}. Watch!'],
    develop:['I {act}. My coach calls that doing my homework.', 'I {act}. Last one off the back rank is a rotten egg!'],
    castle:'I {act}. King first! I lost a tournament that way.',
    you:['You {act}. I tried that at recess!', 'Wait, you {act}? Let me think.', 'You {act}. My coach made me drill that.'],
    take:['I {act}. Can I keep it?', 'I {act}. I’m building a second set over here.'],
    check:['I {act}! My favourite part!', 'I {act}. Bet your king was hoping for recess.'],
    center:['We both went for the center! Now our bishops can get out.', 'Two pawns in the middle and two bishops ready to race!'],
    defend:'Hey, that’s my pawn! My {piece}’s got it covered.',
    counter:'We’re both going after a pawn! Who’s going to blink first?',
    parry:'Whoa, you almost got me with mate on {square}!',
    chase:'You chased my queen away! That cost me a whole move.',
    quiet:['Quick, which of your pieces has the most moves?', 'Race you! How many pieces can get to {square}?'],
    win:'Can you tell my dad? He missed it!',
    lose:'Wait! One more before bedtime?',
  },
  old_soviet: {
    me:['I {act}. You may raise one eyebrow.', 'I {act}. My trainer would ask me why. Twice.',
      'I {act}. Now argue with me on the board.', 'I {act}. What did I leave behind?'],
    develop:['I {act}. Spectators pay for tickets.', 'I {act}. Nobody earns a medal on the back rank.',
      'I {act}. One less piece on holiday.'],
    castle:'I {act}. The rook gets no applause.',
    kick:['I {act}. One small pawn, one large inconvenience.', 'I {act}. Rent has gone up on that square.'],
    save:['I {act}. We call this a strategic withdrawal.', 'I {act}. Yes, yes. I am moving.'],
    recapture:['I {act}. Did you count this one?', 'I {act}. We settle accounts on the spot.'],
    fork:['I {act}. Two problems for the price of one.'],
    you:['You {act}. I was hoping you would miss that.', 'You {act}. Now I have to put down my tea.',
      'You {act}. My pencil stops here. I need to think.'],
    take:['I {act}. You want a receipt?', 'I {act}. Count again. Slowly.', 'I {act}. My collection grows.'],
    check:['I {act}. Your king has the floor.', 'I {act}. Your other plans can wait.', 'I {act}. A short exam. No hints.'],
    center:['We split the center. Both bishops are free. The peace will be brief.',
      'Two pawns in the center. Look past them. The bishops have room to work.',
      'Half the center each. Very diplomatic. Now look down those bishop diagonals.'],
    defend:['You attack my pawn. I send my {piece}. Even a pawn gets a bodyguard.',
      'My {piece} defends the pawn. You were already reaching for it, yes?'],
    counter:'You attack my pawn. I attack yours. Let us see who counted further.',
    parry:'Mate on {square}? I saw it. You may have noticed the long pause.',
    chase:'My queen retreats. You earned a tempo. Spend it before I want it back.',
    quiet:['Find your worst piece. Give it work.', 'Look at {from}. The empty square is often the interesting one.',
      'Who covers {square}? Count with your eyes. Fingers give away the plan.'],
    win:'Set them up again. I want to see where you stopped counting.',
    lose:'My first loss since 1974. You will sign the scoresheet, please.',
  },
};

// A redraw can ask for both halves of an exchange and a connected reply.
// Remember each choice at its ply so stepping back never rerolls the joke.
export function coachPicker(history,ply) {
  const choices = history[ply] ??= new Map();
  return (options,plain)=>{
    if (!Array.isArray(options)) return options;
    if (choices.has(options)) return choices.get(options);
    const recent = history.slice(Math.max(0,ply-16),ply).map(turn=>turn?.get(options));
    const fresh = options.filter(line=>!recent.includes(line));
    const line = fresh.length ? fresh[Math.floor(Math.random()*fresh.length)]
      : plain || options.find(option=>option!==recent.findLast(Boolean)) || options[0];
    choices.set(options,line);
    return line;
  };
}

const first = options=>Array.isArray(options)?options[0]:options;

export function coachVoice(id, move, mine, ply, pick=first) {
  const lines = voices[id];
  if (move.san.endsWith('#')) return {mate:mine?lines.win:lines.lose};
  const options = mine ? lines.me : lines.you;
  const turn = Math.floor(ply/2);
  return {voice:(base,third)=>{
    // Let the reason stand on its own between jokes, particularly during
    // long exchanges. Use the actual action, not just the type of piece.
    const plain = id==='nature_documentarian' ? (mine?'The rival':'Our subject')+' {does}.'
      : mine?'I {act}.':'You {act}.';
    const action = /^(castle|develop|kick|save|recapture|fork) /.exec(base)?.[1];
    const pool = mine && move.san.endsWith('+') ? lines.check
      : mine && lines[action] ? lines[action]
      : turn%2 ? plain
      : mine && move.captured ? lines.take : options;
    const template = pick(pool,plain);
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
export function coachReply(id,last,previous,pick=first) {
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
    if (lines && then.quiet==='centerBishop' && now.quiet==='centerBishop') return pick(lines.center);
    if (lines && then.attackedPawn && then.attackedPawn===now.defendedSquare) {
      return pick(lines.defend).replace('{piece}',now.piece);
    }
    if (lines && then.tactic==='attack' && then.target===move.from && move.piece==='q' && now.quiet==='save') {
      return lines.chase;
    }
    const answered = now.escape || previous.move.san.endsWith('+') || now.defendedSquare || now.quiet==='save' ||
      move.captured && move.to===previous.move.to || then.target===move.from;
    if (!answered && priority(previous)>priority(last)) return previous.summary;
  }
  return last.generic && lines ? pick(lines.quiet).replace('{from}',move.from).replace('{square}',move.to) : last.summary;
}
