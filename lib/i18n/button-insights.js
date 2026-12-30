// The first statement addresses the player. A second version, where needed,
// describes the same fact to a spectator. Only one goes to the button.
// {0} is the full move number and {1} a distance or count.
const statements = {
  resigned: ['You resigned with a winning position.', 'The player who resigned was winning.'],
  mate: ['You had mate in {1} on move {0}.', 'There was mate in {1} on move {0}.'],
  escapeMate: ['Your opponent had mate in {1} on move {0}.', 'There was mate in {1} on move {0}.'],
  queenMate: ['Your queen sacrifice led to mate.', 'A queen sacrifice led to mate.'],
  brilliant: ['Move {0} was brilliant.'],
  promotion: ['Your pawn promoted on move {0}.', 'A pawn promoted on move {0}.'],
  comeback: ['You won after trailing on move {0}.', 'The winner was losing on move {0}.'],
  lead: ['You lost a winning advantage on move {0}.', 'A winning advantage slipped away on move {0}.'],
  trade: ['The queen trade cost you the lead.', 'The queen trade erased the advantage.'],
  defense: ['Move {0} allowed mate in one.'],
  finish: ['The game ended in checkmate on move {0}.'],
  queen: ['You could have taken the queen on move {0}.', 'The queen could be taken on move {0}.'],
  rook: ['You could have taken the rook on move {0}.', 'The rook could be taken on move {0}.'],
  knight: ['You missed a knight fork on move {0}.', 'A knight fork was missed on move {0}.'],
  fork: ['You missed a fork on move {0}.', 'A fork was missed on move {0}.'],
  pin: ['You missed a pin on move {0}.', 'A pin was missed on move {0}.'],
  skewer: ['You missed a skewer on move {0}.', 'A skewer was missed on move {0}.'],
  trap: ['You could have trapped a piece on move {0}.', 'A piece could be trapped on move {0}.'],
  lostQueen: ['You blundered your queen on move {0}.', 'A queen was lost on move {0}.'],
  lostRook: ['You blundered a rook on move {0}.', 'A rook was lost on move {0}.'],
  critical: ['Your reply on move {0} was critical.', 'Move {0} was a critical reply.'],
  criticalRun: ['You found all {1} critical replies.', 'All {1} critical replies were found.'],
  swings: ['The advantage changed sides {1} times.'],
  escaped: ['Your blunder on move {0} went unpunished.', 'A blunder on move {0} went unpunished.'],
  accuracy: ['You lost despite higher accuracy.', 'The more accurate player lost.'],
  streak: ['You found {1} top moves in a row.', 'One player found {1} top moves in a row.'],
  clean: ['You played ten moves without a slip.', 'One player made ten moves without a slip.'],
  time: ['Your longest think led to your biggest slip.', 'A long think led to a mistake on move {0}.'],
  pressure: ['You played better under time pressure.', 'One player was more accurate under time pressure.'],
  blunder: ['You blundered on move {0}.', 'Move {0} was a blunder.'],
  mistake: ['You made a mistake on move {0}.', 'Move {0} was a mistake.'],
  miss: ['You missed an opportunity on move {0}.', 'An opportunity slipped away on move {0}.'],
  edge: ['You gave up the advantage on move {0}.', 'The advantage slipped away on move {0}.'],
  equal: ['You could have kept the game level on move {0}.', 'The game could have stayed level on move {0}.'],
  steady: ['You avoided every major mistake.', 'One player avoided every major mistake.'],
  book: ['Move {0} followed opening theory.'],
  best: ['Move {0} was the engine’s top choice.'],
  length: ['The game ended on move {0}.'],
};
export const INSIGHT_LABELS = [...new Set(Object.values(statements).flat())];

export function buttonResponse(result) {
  if (!result?.ok || !result.insights) return result;
  const {insights,...response} = result;
  const me = result.me === 'w' || result.me === 'b' ? result.me : null;
  const fact = insights[me || 'both'];
  if (!fact || !Object.hasOwn(statements,fact.kind)) return response;
  const [player,spectator = player] = statements[fact.kind];
  const sentence = me ? player : spectator;
  if ((sentence.includes('{0}') && !Number.isSafeInteger(fact.move))
    || (sentence.includes('{1}') && !Number.isSafeInteger(fact.n))) return response;
  return {...response,insight:{sentence,move:fact.move,n:fact.n}};
}
