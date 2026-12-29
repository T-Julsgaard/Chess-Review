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
    mate:'That’s mate. Somebody write down which colour I was.',
  },
  life_coach: {
    me:['My intention here is to {act}.', 'I take a breath and {act}.', 'I’m giving myself permission to {act}.'],
    develop:'I {act}. Growth starts outside the comfort zone.',
    castle:'I {act}. Even kings need boundaries.',
    you:['You {act}. How does that feel?', 'Notice what changes when you {act}.', 'You {act}. Let’s sit with that.'],
    take:'I {act}. Letting go takes practice.',
    check:'I {act}. Remember to breathe.',
    mate:'Checkmate. I’m journaling about this one.',
  },
  conspiracy_theorist: {
    me:['Off the record, I {act}.', 'I {act}. That’s the cover story.', 'First I {act}. Follow the thread.'],
    develop:'I {act}. Big Theory knew I’d do that.',
    castle:'I {act}. The rook is my alibi.',
    you:['You {act}. Interesting timing.', 'So you {act}. Who tipped you off?', 'You {act}. I’m pinning this to the wall.'],
    take:'I {act}. One less witness.',
    check:'I {act}. Now the king’s involved.',
    mate:'Checkmate. And every piece has an alibi.',
  },
  wise_grandma: {
    me:['I’ll just {act}, dear.', 'While the kettle boils, I {act}.', 'Let me {act}. There we are.'],
    develop:'Out you come, love. I {act}.',
    castle:'I {act}. That’s the king tucked in.',
    you:['You {act}, dear.', 'Oh, I see it now. You {act}.', 'You {act}. Pass me my glasses, love.'],
    take:'I {act}. I’ll keep it safe, dear.',
    check:'I {act}. No sleeping at the table, love.',
    mate:'Checkmate, dear. There’s still time for tea.',
  },
  nature_documentarian: {
    me:['The rival {does}.', 'At last, the rival {does}.', 'In a rare close-up, the rival {does}.'],
    you:['Our subject {does}.', 'Observe how the player {does}.', 'Here, our subject {does}.'],
    develop:'Emerging from the back rank, the rival {does}.',
    castle:'Seeking shelter, the rival {does}.',
    take:'The rival {does}. The circle of life continues.',
    check:'The rival {does}. The king is suddenly alert.',
    mate:'Checkmate. The king has run out of habitat.',
  },
  mentor: {
    me:['Here’s my idea. I {act}.', 'My plan is to {act}.', 'With this move I {act}.'],
    develop:'I {act}. Which pieces still need a job?',
    castle:'I {act}. Look where the rook ends up.',
    you:['You {act}. What changed?', 'Look at how you {act}.', 'You {act}. Now scan the whole board.'],
    take:'I {act}. Count the pieces again.',
    check:'I {act}. Start with the king.',
    mate:'Checkmate. Let’s find the last chance to get out.',
  },
  hustler: {
    me:['For five bucks I’ll {act}.', 'Watch my hands. I {act}.', 'Here’s the deal. I {act}.'],
    you:['You {act}. I see your angle.', 'You {act}. Now we got a game.', 'You {act}. Seen that one in the park.'],
    take:'I {act}. Rent’s due.',
    develop:'I {act}. Everybody earns their keep here.',
    castle:'I {act}. Two for the price of one.',
    check:'I {act}. Your turn, champ.',
    mate:'Checkmate. First game’s on the house.',
  },
  professor: {
    me:['My thesis is simple. I {act}.', 'By way of illustration, I {act}.', 'Allow me to {act}.'],
    develop:'Chapter one, development. I {act}.',
    castle:'I {act}. The rook deserves half the credit.',
    you:['Observe how you {act}.', 'You {act}. A useful case study.', 'You {act}. See my footnote on page 83.'],
    take:'I {act}. Kindly amend the material balance.',
    check:'I {act}. The king requires our immediate attention.',
    mate:'Checkmate. That concludes the proof.',
  },
  kid_prodigy: {
    me:['Ooh, I get to {act}!', 'I {act}. Can we play faster?', 'I’m gonna {act}. Watch!'],
    develop:'I {act}. My coach calls that doing my homework.',
    castle:'I {act}. King first! I lost a tournament that way.',
    you:['You {act}. I tried that at recess!', 'Wait, you {act}? Let me think.', 'You {act}. My coach made me drill that.'],
    take:'I {act}. Can I keep it?',
    check:'I {act}! My favourite part!',
    mate:'Checkmate! One more before bedtime?',
  },
  old_soviet: {
    me:['I {act}. Enough.', 'In the old hall we learned to {act}.', 'I {act}. No lecture required.'],
    develop:'I {act}. Nobody sits out training.',
    castle:'I {act}. Even a king needs a winter coat.',
    you:['You {act}. I am listening.', 'You {act}. The tea can wait.', 'You {act}. I have seen this before. In 1974.'],
    take:'I {act}. Honest work.',
    check:'I {act}. Put down telephone.',
    mate:'Checkmate. We reset the pieces. Tea first.',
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
