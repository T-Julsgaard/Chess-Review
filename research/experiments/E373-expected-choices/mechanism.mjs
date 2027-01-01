import assert from 'node:assert/strict';

export const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);

function interval(value,draws){
  if(!draws)return {value,lower:null,upper:null};
  const ordered=draws.slice().sort(),tail=Math.floor(draws.length*.025);
  return {value,lower:ordered[tail],upper:ordered[ordered.length-1-tail]};
}

// Use both directions of a pair from one player on the same bootstrap
// draw. Within-band resampling preserves each observed rating mix.
export function mechanism(rows,reps=5000){
  assert(Number.isSafeInteger(reps)&&reps>0);
  assert(rows.every(r=>r.role==='cal'&&r.sample==='general'&&
    Number.isFinite(r.weight)&&r.weight>=1&&Number.isInteger(r.y)&&r.y>0&&r.y<2500));
  const groups={},draws={},contrasts={};
  let state=373;
  function index(n){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor((state/4294967296)*n);
  }
  for(const key of bands){
    const part=rows.filter(r=>band(r.y)===key);
    const ok=part.filter(r=>r.op.games>0);
    const total=sum(ok,r=>r.weight);
    const mean=f=>total?sum(ok,r=>r.weight*f(r.op))/total:null;
    const value=mean(r=>r.upper-r.lower);
    if(ok.length>=2){
      const samples=draws[key]=new Float64Array(reps);
      for(let d=0;d<reps;d++){
        let s=0,w=0;
        for(let i=0;i<ok.length;i++){
          const r=ok[index(ok.length)];
          s+=r.weight*(r.op.upper-r.op.lower);w+=r.weight;
        }
        samples[d]=s/w;
      }
    }
    groups[key]={n:part.length,supported:ok.length,unsupported:part.length-ok.length,
      supportedWeight:total,weight:sum(part,r=>r.weight),
      roots:sum(part,r=>r.op.roots),ties:sum(part,r=>r.op.ties),pairs:sum(part,r=>r.op.pairs),
      games:sum(part,r=>r.op.games),higher:mean(r=>r.upper),lower:mean(r=>r.lower),
      difference:interval(value,draws[key])};
  }
  for(const a of ['below','lower'])for(const b of ['midLow','midHigh']){
    const value=groups[a].supported&&groups[b].supported?
      groups[a].difference.value-groups[b].difference.value:null;
    const samples=draws[a]&&draws[b]?draws[a].map((v,i)=>v-draws[b][i]):null;
    contrasts[a+'Minus'+b]=interval(value,samples);
  }
  return {groups,contrasts};
}
