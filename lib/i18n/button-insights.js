// The button gives a clue, never the move that solves it. A second entry
// starts a new line. {0} is the full move number and {1} a distance or count.
const find = 'Can you find it?';
const why = 'Why did it work?';
const prompts = {
  resigned: ['You resigned with a winning position.', 'Can you find the win?'],
  mate: ['You had mate in {1} on move {0}.', find],
  escapeMate: ['Your opponent missed mate in {1}.', 'Can you spot it on move {0}?'],
  queenMate: ['How did your queen sacrifice lead to mate?'],
  brilliant: ['Move {0} was brilliant.', why],
  promotion: ['Your pawn promoted on move {0}.', 'Where did the race turn?'],
  comeback: ['You were losing on move {0}.', 'How did you turn it around?'],
  lead: ['You were winning before move {0}.', 'What changed?'],
  trade: ['Why did the queen trade cost you the lead?'],
  defense: ['Move {0} allowed mate in one.', 'Could you have stopped it?'],
  finish: ['Can you spot the mate on move {0}?'],
  queen: ['How could you take the queen on move {0}?'],
  rook: ['How could you take the rook on move {0}?'],
  knight: ['Can you find the knight fork on move {0}?'],
  fork: ['Can you spot the fork on move {0}?'],
  pin: ['Can you spot the pin on move {0}?'],
  skewer: ['Can you spot the skewer on move {0}?'],
  trap: ['A piece could be trapped on move {0}.', find],
  critical: ['Your reply on move {0} was critical.', why],
  criticalRun: ['You found all {1} critical replies.', 'Which was hardest to spot?'],
  swings: ['The advantage changed sides {1} times.', 'Where did the game turn?'],
  escaped: ['Your blunder on move {0} went unpunished.', 'What did your opponent miss?'],
  accuracy: ['You lost despite higher accuracy.', 'Where did the game turn?'],
  streak: ['You found {1} top moves in a row.', 'Which was hardest to spot?'],
  clean: ['You played ten moves without a slip.', 'Where did the game turn?'],
  time: ['Your longest think led to your biggest slip.', 'What did you miss on move {0}?'],
  pressure: ['You played better under time pressure.', 'What changed?'],
  turn: ['What did you miss on move {0}?'],
  alternative: ['Can you improve on move {0}?'],
  steady: ['You avoided every major mistake.', 'Where did the game turn?'],
  opening: ['What was the idea behind move {0}?'],
};
export const INSIGHT_LABELS = [...new Set(Object.values(prompts).flat())];

export function buttonResponse(result) {
  if (!result?.ok || !result.insights) return result;
  const {insights,...response} = result;
  const fact = insights[result.me || 'both'];
  if (!fact || !Object.hasOwn(prompts,fact.kind)) return response;
  // Never address a spectator as one of the players.
  const neutral = ['finish','fork','knight','pin','skewer','trap','brilliant','swings','opening'];
  let lines = prompts[fact.kind];
  if (!result.me && !neutral.includes(fact.kind)) {
    if (fact.kind === 'mate') lines = ['Can you spot mate in {1} on move {0}?'];
    else if (fact.kind === 'queenMate') lines = ['How did the queen sacrifice lead to mate?'];
    else lines = fact.move ? ['What made move {0} stand out?'] : ['Where did the game turn?'];
  }
  if (lines.some(line => (line.includes('{0}') && !Number.isSafeInteger(fact.move))
    || (line.includes('{1}') && !Number.isSafeInteger(fact.n)))) return response;
  return {...response,insight:{lines,move:fact.move,n:fact.n}};
}
INSIGHT_LABELS.push('Can you spot mate in {1} on move {0}?','How did the queen sacrifice lead to mate?','What made move {0} stand out?');
