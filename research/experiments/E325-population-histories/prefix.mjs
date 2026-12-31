import assert from 'node:assert/strict';
export {addSparse} from '../E321-sf19-histories/prefix.mjs';

export const limit=12;
export function project({hours,bytes}){
  const adjusted=hours*12/limit;
  return {hours:adjusted,bytes,pass:adjusted<=6&&bytes<=512*2**20};
}
export function pilotIndices(n){
  assert(Number.isSafeInteger(n)&&n>=36);
  return new Set(Array.from({length:36},(_,i)=>Math.floor(n*(i+.5)/36)));
}

// Binary search complete move sequences instead of retaining millions
// of growing prefix strings. Spaces ensure exact move boundaries.
// Lookup can include irrelevant forced and opponent plies, but requests
// always retain the complete history and optional played restriction.
export function requested(games){
  const paths=games.map(g=>g.moves.join(' ')+' ').sort();
  return {
    has(key){
      const i=key.lastIndexOf('|');
      assert(i>=0);
      const history=key.slice(0,i),move=key.slice(i+1);
      const prefix=(history?history+' ':'')+(move?move+' ':'');
      let lo=0,hi=paths.length;
      while(lo<hi){
        const m=(lo+hi)>>1;
        if(paths[m]<prefix)lo=m+1;
        else hi=m;
      }
      if(lo===paths.length||!paths[lo].startsWith(prefix))return false;
      if(move||paths[lo].length>prefix.length)return true;
      // For an unrestricted request, some full game sharing the
      // prefix must have at least one further move.
      while(lo<paths.length&&paths[lo]===prefix)lo++;
      return lo<paths.length&&paths[lo].startsWith(prefix);
    },
    clear(){paths.length=0}
  };
}
