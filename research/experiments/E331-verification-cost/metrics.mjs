import assert from 'node:assert/strict';
const eligible=k=>['ordinary','decisive'].includes(k);
const policies={original:()=>false,current:k=>eligible(k),ordinary:k=>k==='ordinary',wide:()=>true};
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const total=(a,fn)=>a.reduce((s,r)=>s+Number(fn(r)),0);

export function transitions(rows,policy){
  const count=fn=>total(rows,fn);
  const a=rows.map(({index,from,middle,final})=>{
    const checked=policies[policy](from),choice=checked?middle:from;
    const player=Math.floor(index/3),before=eligible(from),next=eligible(choice),target=eligible(final);
    return {player,checked,before,next,target,rerouted:next&&target&&choice!==final,
      fixed:before!==target&&next===target,broke:before===target&&next!==target};
  });
  const n=fn=>total(a,fn);
  const players=fn=>new Set(a.filter(fn).map(r=>r.player));
  const helped=players(r=>r.fixed),harmed=players(r=>r.broke);
  const result={n:rows.length,games:new Set(rows.map(r=>r.index)).size,people:players(()=>true).size,
    checked:n(r=>r.checked),top:count(r=>r.top),both:n(r=>r.next&&r.target),
    neither:n(r=>!r.next&&!r.target),falsePositive:n(r=>r.next&&!r.target),
    falseNegative:n(r=>!r.next&&r.target),rerouted:n(r=>r.rerouted),
    fixed:n(r=>r.fixed),broke:n(r=>r.broke),helped:helped.size,harmed:harmed.size,
    mixed:[...helped].filter(k=>harmed.has(k)).length,
    fixedEntry:n(r=>r.fixed&&r.target),fixedExit:n(r=>r.fixed&&!r.target),
    wrongEntry:n(r=>r.broke&&!r.target),wrongExit:n(r=>r.broke&&r.target)};
  result.net=result.fixed-result.broke;
  assert.equal(result.net,n(r=>r.before!==r.target)-result.falsePositive-result.falseNegative);
  assert.equal(result.n,result.both+result.neither+result.falsePositive+result.falseNegative);
  return result;
}

export function work(rows,policy,gameCount,baseline){
  assert(Number.isSafeInteger(gameCount)&&gameCount>0&&Number.isSafeInteger(baseline)&&baseline>0);
  const jobs=rows.filter(r=>policies[policy](r.from));
  const positions=new Array(gameCount).fill(0),nodes=positions.slice(),seen=new Set();
  let queries=0,recoveries=0;
  for(const {index,proof} of jobs){
    assert(Number.isSafeInteger(index)&&index>=0&&index<gameCount);
    positions[index]++;
    for(const {key,recovered} of proof){
      assert(!seen.has(key)&&typeof recovered==='boolean');
      seen.add(key);queries++;recoveries+=Number(recovered);
      nodes[index]+=200000*(1+Number(recovered));
    }
  }
  const distribution=a=>{
    a.sort((a,b)=>a-b);
    const q=p=>a[Math.ceil(p*a.length)-1];
    return {mean:total(a,x=>x)/gameCount,median:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
  };
  const requested=(queries+recoveries)*200000;
  return {gameCount,baseline,affected:positions.filter(Boolean).length,positions:jobs.length,
    queries,recoveries,requested,share:requested/(20000*baseline),
    perGame:distribution(nodes),targets:distribution(positions)};
}

export function report(rows,gameCount,baseline){
  const summarize=a=>each(Object.keys(policies),k=>transitions(a,k));
  const all=summarize(rows),under=summarize(rows.filter(r=>r.under));
  const voluntary=rows.filter(r=>r.voluntary);
  const candidate=summarize(voluntary);
  const costs=a=>each(Object.keys(policies),k=>work(a,k,gameCount,baseline));
  const cost=costs(rows);
  const checks=each(['current','ordinary','wide'],k=>{
    const v=all[k];
    const gates={net:v.net>0,under:under[k].net>0,ratio:v.fixed>=2*v.broke,
      positive:v.falsePositive<=all.original.falsePositive,
      negative:v.falseNegative<=all.original.falseNegative,
      after:candidate[k].net>0,share:cost[k].share<=.05,tail:cost[k].targets.p99<=2};
    return {gates,pass:Object.values(gates).every(Boolean)};
  });
  return {all,under,general:summarize(rows.filter(r=>r.general)),candidate,cost,
    correctedCost:costs(voluntary),checks,
    byOriginal:each(['ordinary','decisive','near'],k=>summarize(rows.filter(r=>r.from===k)))};
}
