import {Chess} from '../../../lib/chess.js';

// The only supported consumer here is a targeted two-line verification.
// A legal different winner or a winning second move can be a valid negative.
export function reusable(extra,key,build,fen,depth) {
  if(!['nnue','sf19lite'].includes(build) || !extra || extra.key!==key || extra.count!==2) return false;
  const result=extra.result, tag=result?.verificationBuild;
  const major=build==='sf19lite'?/^Stockfish 19\b/:/^Stockfish 18\b/;
  if(tag?.build!==build || typeof tag.name!=='string' || !major.test(tag.name)) return false;
  const lines=result.lines;
  if(!Array.isArray(lines)||lines.length!==2) return false;
  const top=lines[0];
  if (!Number.isInteger(depth) || !Number.isInteger(top?.depth) || top.depth<depth) return false;
  const legal=new Set(new Chess(fen).moves({verbose:true}).map(m=>m.lan));
  for (const [j,line] of lines.entries()) {
    if(line?.multipv!==j+1 || line.depth!==top.depth || line.bound!=='exact' || typeof line.pv!=='string') return false;
    const move=line.pv.split(' ')[0];
    if(!legal.delete(move) || (j===0 && result.bestmove!==move)) return false;
    const score=line.score;
    if(!score || (score.cp!=null)===(score.mate!=null)) return false;
    if(score.mate!=null ? !Number.isInteger(score.mate)||score.mate===0 : !Number.isFinite(score.cp)) return false;
  }
  return result.score?.cp===top.score.cp && result.score?.mate===top.score.mate;
}

// Keep scores and untrusted archived annotations immutable. Only validated
// verification objects may enter a detached overlay. Never trust a stored
// pending list or a previous award on reopen.
export function overlay(binding,analysis,pending,valid) {
  const entries=[];
  for(const [index,root] of analysis.bests.entries()) {
    if(root.annotationSearch && valid(index,root.annotationSearch))
      entries.push({index,value:structuredClone(root.annotationSearch)});
  }
  return {binding,pending:[...pending],entries};
}
export function attach(binding,analysis,delta) {
  const clone=structuredClone(analysis);
  if(!delta || delta.binding!==binding || !Array.isArray(delta.entries)) return clone;
  const seen=new Set();
  for(const entry of delta.entries) {
    if(!entry || typeof entry!=='object') return structuredClone(analysis);
    const {index,value}=entry;
    if(!Number.isSafeInteger(index)||index<0||index>=clone.bests.length-1||seen.has(index)||!value)
      return structuredClone(analysis);
    seen.add(index);
    // Downstream classification and the scheduler revalidate independently.
    clone.bests[index].annotationSearch=structuredClone(value);
  }
  return clone;
}

// Scope the status to the one-line automatic verification queue. An empty
// award list by itself cannot distinguish pending checks from none awarded.
export function catalog(awards,pending) {
  return {awards:[...awards],pending:[...pending],status:pending.length?'pending':'complete'};
}
