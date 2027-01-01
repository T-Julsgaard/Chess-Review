// Compare the entire recorded scoring context, excluding only optional
// annotations. Equality includes settings, PGN, ratings evidence and scores.
export function canonical(value) {
  return JSON.stringify(value,(_key,v)=>v && typeof v==='object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
export function primary(value) {
  if(!Array.isArray(value?.bests)) return null;
  const copy=structuredClone(value);
  for(const root of copy.bests) if(root) delete root.annotationSearch;
  return canonical(copy);
}
export function merged(current,proposed,{base,index},valid) {
  if(!base || primary(current)!==base || primary(proposed)!==base) throw Error('E375 stale primary');
  if(!Number.isSafeInteger(index)||index<0||index>=current.bests.length-1)
    throw Error('E375 bad index');
  for(const [i,root] of current.bests.entries()) {
    if(root.annotationSearch&&!valid(i,root.annotationSearch)) throw Error('E375 untrusted history');
  }
  const next=proposed.bests[index]?.annotationSearch;
  if(!next || !valid(index,next)) throw Error('E375 invalid delta');
  const existing=current.bests[index]?.annotationSearch;
  if(existing && canonical(existing)!==canonical(next)) throw Error('E375 conflicting result');
  const result=structuredClone(current);
  result.bests[index].annotationSearch=structuredClone(next);
  return result;
}
