// The coaches a position can be played against, strongest first.
// Stockfish limits its own strength down to MIN_ENGINE_ELO. Below that, `slip` (in
// centipawns) makes a shallow search choose worse moves more often: see chooseMove().
// The slips were measured in matches against COACH_ENGINE at MIN_ENGINE_ELO. The other
// build plays the same settings at another strength, so every coach uses this one.
export const COACH_ENGINE = 'nnue';
export const MIN_ENGINE_ELO = 1320;
const SLIP_DEPTH = 4;

export const COACHES = [
  {id:'old_soviet', name:'Old Soviet', rating:2700, rig:'old_soviet_rework_rig.html', about:'Has not lost since 1974.'},
  {id:'kid_prodigy', name:'Kid Prodigy', rating:2400, rig:'animated_kid_rig.html', about:'Beats grandmasters before bedtime.'},
  {id:'professor', name:'Professor', rating:2150, rig:'animated_professor_rig.html', about:'Has written a book about your opening.'},
  {id:'hustler', name:'Hustler', rating:1950, rig:'animated_hustler_rig.html', about:'Learned chess in the park, for money.'},
  {id:'mentor', name:'Ralph', rating:1700, rig:'animated_mentor_rig.html', about:'Solid, fair and hard to surprise.'},
  {id:'nature_documentarian', name:'Nature Documentarian', rating:1450, rig:'animated_naturalist_rig.html', about:'Waits patiently for your mistake.'},
  {id:'wise_grandma', name:'Wise Grandma', rating:1200, slip:80, rig:'animated_grandma_rig.html', about:'Kind words, sharp forks.'},
  {id:'conspiracy_theorist', name:'Conspiracy Theorist', rating:900, slip:106, rig:'animated_conspiracy_rig.html', about:'Sees threats that are not there.'},
  {id:'life_coach', name:'Julie', rating:600, slip:148, rig:'animated_lifecoach_rig.html', about:'Every blunder is a chance to grow.'},
  {id:'drunk_uncle', name:'Drunk Uncle', rating:300, slip:240, rig:'animated_drunk_uncle_rig.html', about:'Forgets which colour he is playing.'},
];

export function engineOptions(coach) {
  const limited = coach.rating>=MIN_ENGINE_ELO;
  return {'Skill Level':20, UCI_LimitStrength:limited, UCI_Elo:limited?coach.rating:MIN_ENGINE_ELO};
}

// Stockfish picks a limited-strength move from the iteration one past its skill level
// (Skill in search.h), so searching deeper only costs time.
export function searchPlan(coach) {
  if (coach.slip) return {depth:SLIP_DEPTH, lines:256};
  const e = (coach.rating-MIN_ENGINE_ELO)/(3190-MIN_ENGINE_ELO);
  const level = Math.max(0,Math.min(19,((37.2473*e-40.8525)*e+22.2943)*e-0.311438));
  return {depth:Math.floor(level)+2, lines:1};
}

// Centipawns for the side to move, with mates just beyond any normal score.
export const scoreValue = score => score.mate!=null ? (score.mate>0?2000:-2000) : Math.max(-1500,Math.min(1500,score.cp));

export function chooseMove(coach,result,random=Math.random) {
  const lines = (result.lines||[]).filter(line=>line?.pv);
  if (!coach.slip || lines.length<2) return result.bestmove;
  const best = Math.max(...lines.map(line=>scoreValue(line.score)));
  const weights = lines.map(line=>Math.exp((scoreValue(line.score)-best)/coach.slip));
  let pick = random()*weights.reduce((a,b)=>a+b,0);
  const index = weights.findIndex(weight=>(pick-=weight)<0);
  return lines[Math.max(0,index)].pv.split(' ')[0];
}
