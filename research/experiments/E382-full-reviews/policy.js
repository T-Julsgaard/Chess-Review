// Prototype used only in the guarded disposable extension. A version here
// represents the full saved value, including any earlier annotations.
export const canonical=value=>JSON.stringify(value,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
  ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export function scores(record) {
  if(!Array.isArray(record?.bests) || !Array.isArray(record.evals)) return null;
  const {pgn,engineBuild,evals}=record;
  const bests=record.bests.map(root=>{
    if(!root) return null;
    const {annotationSearch,...primary}=root;
    return primary;
  });
  return canonical({pgn,engineBuild,bests,evals});
}
export function opened(id,record,archive=false) {
  return {id,version:canonical(record??null),scores:scores(record),archive};
}
export function decide(base,record,previous,id,proposed,kind,confirmed=false) {
  if(!base || base.archive || base.id!==id || canonical(record??null)!==base.version ||
      (record&&(!previous || previous.pgn!==record.pgn || proposed.pgn!==record.pgn)))
    return 'changed';
  if(kind==='primary') return (!record&&!previous)||confirmed?'allow':'changed';
  if(!['mode','lines','annotation','flush','import'].includes(kind) ||
      !record || !base.scores || scores(proposed)!==base.scores) return 'changed';
  // A setting or late job cannot erase or replace earlier verified results.
  for(const [i,root] of record.bests.entries()) {
    if(root?.annotationSearch && canonical(root.annotationSearch)!==
        canonical(proposed.bests[i]?.annotationSearch)) return 'changed';
  }
  return 'allow';
}
export function advance(base,record) {
  base.version=canonical(record);
  base.scores=scores(record);
}
