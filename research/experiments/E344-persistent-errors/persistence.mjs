import assert from 'node:assert/strict';

// E315 and E321 store rates using known, different denominators. Recover
// the counts before pooling so that short games do not get equal influence.
function count(value,max){
  const k=Math.round(value);
  assert(Number.isSafeInteger(k)&&k>=0&&k<=max&&Math.abs(value-k)<1e-8,
    'Invalid reconstructed count');
  return k===0?0:k;
}

function decode(s,t,q){
  const n=q.n;
  assert(Number.isSafeInteger(n)&&n>=10&&n<=200);
  for(const key of ['eligibleCount','errorRate','repeatErrors']){
    assert(Number.isFinite(s[key])&&s[key]>=0&&s[key]===t[key]);
  }
  for(const key of ['tactic_adverse','tactic_loose'])assert(Number.isFinite(t[key])&&t[key]>=0);
  const contested=count(Math.expm1(s.eligibleCount),n);
  const errors=count(s.errorRate*(contested+8)-1,contested);
  const repeats=count(s.repeatErrors*(contested+5),Math.max(0,errors-1));
  const adverse=count(t.tactic_adverse*(n+5),n);
  const loose=count(t.tactic_loose*(n+5),adverse);
  return {n,contested,errors,repeats,adverse,loose};
}

export function persistence(x,q){
  for(const v of [x.single,x.singleRich,q])assert(Array.isArray(v)&&v.length===3);
  const games=[0,1,2].map(i=>decode(x.single[i],x.singleRich[i],q[i]));
  const sum=k=>games.reduce((total,g)=>total+g[k],0);
  const out={
    persist_choices:sum('n'),
    persist_contested:sum('contested'),
    persist_supported:games.filter(g=>g.contested>0).length,
    persist_errorGames:games.filter(g=>g.errors>0).length,
    persist_repeatGames:games.filter(g=>g.repeats>0).length
  };
  // The weakest pair removes the most incriminating game for that rate.
  // Keep the original smoothing once per pool, including empty support.
  function pool(k,den,add,pad){
    const total=sum(k),n=sum(den),prefix='persist_'+k;
    out[prefix+'Rate']=(total+add)/(n+pad);
    out[prefix+'PairMin']=Math.min(...games.map(g=>(total-g[k]+add)/(n-g[den]+pad)));
    out[prefix+'Multi']=games.filter(g=>g[k]>=2).length;
  }
  pool('errors','contested',1,8);
  pool('repeats','contested',0,5);
  pool('adverse','n',0,5);
  pool('loose','n',0,5);
  assert(Object.values(out).every(Number.isFinite));
  return out;
}
