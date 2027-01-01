import assert from 'node:assert/strict';
export const kinds=['contested','adverse','loose'];
const sum=(list,f)=>list.reduce((s,v)=>s+f(v),0);

export function noOrdinary(n,m,k){
  assert([n,m,k].every(Number.isSafeInteger)&&m>=0&&k>=0&&m<=n&&k<=n);
  if(k>m)return 0;
  let p=1;
  for(let i=0;i<k;i++)p*=(m-i)/(n-i);
  return p;
}
export function game(cases,kind){
  const cells=new Map();
  for(const r of cases){
    if(kind==='contested'&&!r.contestedPosition)continue;
    const k=Number(r.early)*4+Number(r.contestedPosition)*2+Number(r.choices<=20);
    if(!cells.has(k))cells.set(k,{n:0,m:0,k:0,ordinary:0});
    const v=cells.get(k);
    v.n++;v.m+=Number(r.pressure);v.k+=Number(r[kind]);
    v.ordinary+=Number(!r.pressure&&r[kind]);
  }
  const strata=[...cells.values()];
  return {n:sum(strata,r=>r.n),m:sum(strata,r=>r.m),k:sum(strata,r=>r.k),
    ordinary:sum(strata,r=>r.ordinary),
    flexible:sum(strata,r=>r.m&&r.n>r.m&&r.k&&r.n>r.k?r.n:0),
    possible:strata.some(r=>r.k>0&&r.n>r.m),certain:strata.some(r=>r.k>r.m),
    probability:1-strata.reduce((p,r)=>p*noOrdinary(r.n,r.m,r.k),1)};
}
export function triple(games){
  assert.equal(games.length,3);
  const [a,b,c]=games.map(g=>g.probability);
  const expected=a*b+a*c+b*c-2*a*b*c;
  assert(expected>=-1e-12&&expected<=1+1e-12);
  const repeated=Number(games.filter(g=>g.ordinary>0).length>=2);
  const possible=games.filter(g=>g.possible).length>=2;
  const certain=games.filter(g=>g.certain).length>=2;
  assert(!certain||repeated);
  assert(!repeated||possible);
  return {normal:sum(games,g=>g.n-g.m),pressure:sum(games,g=>g.m),
    events:sum(games,g=>g.k),ordinary:sum(games,g=>g.ordinary),
    games:games.filter(g=>g.k>0).length,expected:Math.min(1,Math.max(0,expected)),
    flexible:sum(games,g=>g.flexible),variable:Number(possible&&!certain),repeated};
}
export function cases(moves,events,timing,color){
  assert(!timing.reason&&events.length===moves.length&&['w','b'].includes(color));
  const result=[];
  for(const [i,x] of moves.entries()){
    const e=events[i];
    assert.equal(x.ply,e.ply);assert(!e.loose||e.adverse);
    assert.equal(x.ply%2,Number(color==='w'));
    if(x.ply<=2)continue;
    const t=timing.rows[result.length];
    assert(t&&t.loss===x.loss&&t.early===(x.ply<=20));
    const contestedPosition=x.bestExpected>=.10&&x.bestExpected<=.90;
    result.push({early:t.early,pressure:t.pressure,choices:x.legalChoices,
      contestedPosition,contested:contestedPosition&&x.loss>=.15,adverse:e.adverse,loose:e.loose});
  }
  assert.equal(result.length,timing.rows.length);
  return result;
}
export function summarize(parts){
  return Object.fromEntries(kinds.map(kind=>[kind,triple(parts.map(p=>game(p,kind)))]));
}
