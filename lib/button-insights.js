import {reviewTactic} from './move-explanation.js';

// Scores in each row are relative to the mover and come from the same root.
// Keep only a prompt id and its numbers, never continuations or board data.
const other = side => side === 'w' ? 'b' : 'w';
const point = score => score?.mate ? 10000 * Math.sign(score.mate) : score?.cp;
const severe = row => ['blunder','miss','mistake'].includes(row?.category);
const moveNumber = row => Number(row.fen?.split(' ')[5]) || Math.ceil(row.ply / 2);
const mating = (row, side) => row?.best?.mate * (row.color === side ? 1 : -1) > 0;

// A queen or rook actually lost on the next ply is useful when there is no
// stronger tactical lesson. Exclude trades, recaptures and paid sacrifices.
function droppedPiece(row, reply, recapture) {
  const piece = reply?.captured;
  if (row.category !== 'blunder' || !['q','r'].includes(piece) || !reply.to
      || ['q','r'].includes(row.captured) || reply.san?.endsWith('#')
      || (recapture?.to === reply.to && recapture.captured)
      || (piece === 'q' && recapture?.captured === 'q')
      || !(point(reply.played) > 0)) return null;
  return piece === 'q' ? 'lostQueen' : 'lostRook';
}
// A longer forced line is still a success. Even a vanished mate score can
// just be a horizon effect. Check the subsequent game before inviting a retry.
function missedMate(rows, i, won, drawn) {
  const row = rows[i], distance = row.best?.mate;
  if (!(distance > 0) || row.top || row.forced || !row.played || row.played.mate > 0) return false;
  const later = rows.slice(i + 1, i + 11);
  if (later.some(next => mating(next,row.color) || (next.color === row.color && (next.played?.mate > 0 || next.san?.endsWith('#'))))) return false;
  // A win needs a substantial detour beyond the original mating distance.
  // Never criticize a quick finish, resignation or a short break in the line.
  if (won) {
    const turns = Math.floor((rows.length - i - 1) / 2);
    if (turns < Math.max(8,distance + 4) || later.length < 10) return false;
    return later.some(next => next.color === row.color && point(next.best) < 300);
  }
  if (!later.length) return drawn || point(row.played) < 0;
  return later.some(next => point(next.best) * (next.color === row.color ? 1 : -1) < 300)
    || point(row.played) <= 100;
}

export function gameInsights(rows, {headers = {}, accuracy = {}, stats = {}, finalScore} = {}) {
  const winner = {'1-0':'w','0-1':'b'}[headers.Result], drawn = headers.Result === '1/2-1/2';
  const last = rows.at(-1), mate = last?.san?.endsWith('#');
  const resigned = /\bresign(?:ed|ation|s)?\b/i.test(headers.Termination || '');
  const insights = {};
  let gamePick, gameRank = -1;
  for (const side of ['w','b']) {
    const won = winner === side, lost = winner === other(side), info = stats[side];
    const mine = rows.filter(r => r.color === side && !r.forced);
    let rank = -1;
    function offer(weight,kind,row,n) {
      if (weight <= rank) return;
      const pick = {kind,move:row ? moveNumber(row) : undefined,n};
      insights[side] = pick;
      rank = weight;
      if (weight > gameRank) {gameRank = weight; gamePick = pick;}
    }
    // At resignation the last played score is from the opponent's perspective.
    const final = finalScore ? point(finalScore) : -point(last?.played);
    if (lost && resigned && last?.color === other(side) && final >= 500) offer(120,'resigned',last);
    if (mate && last.color === side) {
      const offerMove = rows.at(-3), reply = rows.at(-2);
      if (offerMove?.san?.startsWith('Q') && offerMove.san.endsWith('+') && reply.captured === 'q'
          && offerMove.to === reply.to && !offerMove.captured) offer(106,'queenMate',offerMove);
      else if (last.ply > 2) offer(65,'finish',last);
    }
    let run = 0, clean = 0, lead = 0, behind = 0, previousLead = 0, switches = 0;
    let biggest = null, topRun = 0, topEnd, cleanEnd;
    const tactics = [];
    for (const row of mine) {
      const index = row.ply - 1, reply = rows[index + 1];
      const before = point(row.best), after = point(row.played);
      const lostMate = row.best?.mate > 0 && !(row.played?.mate > 0);
      if (lostMate && (won || lost || drawn) && missedMate(rows,index,won,drawn)) {
        offer(110 + 1 / row.best.mate,'mate',row,row.best.mate);
      }
      if (row.category === 'brilliant') offer(104,'brilliant',row);
      if (row.category === 'great') offer(84,'critical',row);
      if (row.san?.includes('=') && row.top && won) offer(77,'promotion',row);
      if (row.top && row.category !== 'book') {
        if (++run > topRun) {topRun = run; topEnd = row;}
      } else run = 0;
      if (['best','excellent','good','brilliant','great'].includes(row.category)) {
        if (++clean >= 10) cleanEnd = row;
      } else clean = 0;
      if (before >= 250 || before <= -250) {
        const sign = Math.sign(before);
        if (previousLead && previousLead !== sign) switches++;
        previousLead = sign;
      }
      behind = before <= -350 ? behind + 1 : 0;
      if (behind >= 2 && won && (mate || resigned)) offer(93,'comeback',row);
      lead = before >= 250 ? lead + 1 : 0;
      if (lostMate || row.top || !severe(row)) continue;
      const loss = row.drop ?? (before - after) / 50;
      // Even in a lost position a new mate in one is worth seeing. If the
      // opponent chose a different continuation, name the opportunity without
      // claiming they missed a forced mate or needed a faster finish.
      if (row.played?.mate === -1 && row.best?.mate == null && Number.isFinite(before)) {
        if (reply?.san?.endsWith('#')) offer(101,'defense',row);
        else if (reply?.best?.mate === 1 && !(reply.played?.mate > 0)) offer(102,'escapeMate',reply,1);
      }
      const piece = droppedPiece(row,reply,rows[index + 2]);
      if (piece) offer(piece === 'lostQueen' ? 98 : 97,piece,row);
      // Keep routine errors in already decided positions out of the running.
      if (!(before > -500 && after < 500)) continue;
      if (!biggest || loss > biggest.loss) biggest = {row,loss};
      if (row.category === 'blunder' && point(reply?.best) >= 200 && point(reply?.played) <= 50) offer(87,'escaped',row);
      if (lost && lead >= 2 && after <= 50 && point(reply?.best) >= -50) offer(95,'lead',row);
      if (before >= 300 && after <= 50 && row.san?.startsWith('Qx') && row.captured === 'q'
          && reply?.captured === 'q') offer(96,'trade',row);
      if (before > -300 && after < 300 && row.bestmove) tactics.push({row,loss});
    }
    // Limit legal-board probes to the most consequential missed chances.
    for (const {row} of tactics.sort((a,b) => b.loss - a.loss).slice(0,3)) {
      const motif = reviewTactic(row.fen,row.bestmove,row.san);
      if (motif) {offer(103,motif,row); break;}
    }
    if (switches >= 2) offer(81,'swings',null,switches);
    if (lost && mine.length >= 12 && accuracy[side] >= 75 && accuracy[side] > accuracy[other(side)] + 3) offer(76,'accuracy');
    if (topRun >= 3) offer(topRun >= 5 ? 78 : 45,'streak',topEnd,topRun);
    if (cleanEnd) offer(48,'clean',cleanEnd);
    if (info?.critical?.total > 1 && info.critical.found === info.critical.total) offer(85,'criticalRun',null,info.critical.total);
    const clock = info?.clock, think = clock?.longestThink;
    if (think && biggest && think.ply === biggest.row.ply && think.seconds >= 10 && clock.thinkMoves >= mine.length
        && !mine.some(row => row.drop > biggest.loss)
        && think.seconds >= clock.averageThink * 2) offer(91,'time',biggest.row);
    const pressure = info?.timing?.pressure;
    if (pressure?.count >= 5 && pressure.accuracy >= 90 && pressure.accuracy > accuracy[side] + 8) offer(74,'pressure');
    if (biggest) {
      const {row} = biggest;
      if (point(row.best) >= 150 && point(row.played) <= 50) offer(73,'edge',row);
      if (Math.abs(point(row.best)) <= 50 && point(row.played) <= -200) offer(72,'equal',row);
      offer(58,row.category,row);
    }
    if (mine.length >= 15 && !mine.some(severe) && mine.every(r=>r.category)) offer(53,'steady');
    // Quiet games still deserve a verifiable fact, never a made-up puzzle.
    const bookEnd = mine.findLast(r => r.category === 'book');
    if (bookEnd) offer(30,'book',bookEnd);
    if (topEnd) offer(20,'best',topEnd);
    if (last) offer(1,'length',last);
  }
  // Opponent's escaped mate is also worth revisiting. Never use a different
  // definition of "missed" when looking from across the board.
  for (const side of ['w','b']) {
    const opponent = insights[other(side)];
    if (opponent?.kind === 'mate' && ['length','best','book','blunder','miss','mistake','clean','steady'].includes(insights[side]?.kind))
      insights[side] = {...opponent,kind:'escapeMate'};
  }
  insights.both = gamePick;
  return insights;
}
