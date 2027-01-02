import assert from 'node:assert/strict';
import {each,flag,score,scales} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {report,band} from '../E377-broad-tails/metrics.mjs';
import {compare,asPlayers,screen} from '../E381-peer-tails/effects.mjs';

const bands=['below','lower','midLow','midHigh','upper','high'];
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);
const names=['legacy','broad','peer','transition'];
const eps=1e-12;

export function capture(x,y,ref,pools){
  const {ranks}=score(x,ref);
  return {y,base:scales.map(k=>ranks[k].unmatched),
    beginner:scales.map(k=>pools.beginner[k].percentile(x[k].point?.v??null))};
}

export function classify({base,beginner,y},old,round=false){
  assert(Number.isInteger(y)&&y>0&&y<2500);
  assert.equal(base.length,2);assert.equal(beginner.length,2);
  assert.equal(base.includes(null),old===null);
  if(old!==-1)return old;
  const w=Math.min(1,Math.max(0,(1400-y)/400));
  if(!w)return old;
  assert(!beginner.includes(null));
  const values=base.map((v,i)=>w*beginner[i]+(1-w)*v);
  const x=round?values.map(v=>Math.round(100*v)/100):values;
  return flag(x,true)===-1?-1:0;
}

// Distribution-free comparison at exactly the same number of low flags.
// Equal scores receive the same fractional credit at the cut.
export function match(values,n){
  const order=values.slice().sort((a,b)=>a-b);
  assert(Number.isInteger(n)&&n>=0&&n<=values.length&&values.every(Number.isFinite));
  if(n===0)return values.map(()=>0);
  const q=order[n-1],left=order.filter(v=>v<q-eps).length;
  const w=(n-left)/order.filter(v=>Math.abs(v-q)<=eps).length;
  const out=values.map(v=>v<q-eps?1:v>q+eps?0:w);
  assert(Math.abs(sum(out,v=>v)-n)<1e-8);
  return out;
}

export function align(games){
  const lows=games.filter(g=>g.legacy.raw===-1);
  const n=games.filter(g=>g.transition.raw===-1).length;
  const weights=match(lows.map(g=>Math.max(...g.extra.base)),n);
  for(const g of games)g.matched=0;
  lows.forEach((g,i)=>{g.matched=weights[i];});
  return {n,total:lows.length,fractional:weights.filter(w=>w>0&&w<1).length};
}

export function audit(players,kind){
  const entries=[];
  for(const p of players){
    const ids=pairIndices(p.games.map(g=>g.legacy))[kind];
    if(ids)entries.push({w:p.weight,clean:p.games[ids[0]],other:p.games[ids[1]]});
  }
  return each(['clean','other'],key=>{
    const yes=(r,k)=>k==='matched'?r[key].matched:Number(r[key][k].raw===-1);
    const total=sum(entries,r=>r.w);
    const counts=each([...names,'matched'],k=>({
      n:sum(entries,r=>yes(r,k)),mass:sum(entries,r=>r.w*yes(r,k)),
      rate:total?sum(entries,r=>r.w*yes(r,k))/total:null
    }));
    const cells=each(Array.from({length:16},(_,i)=>i.toString(2).padStart(4,'0')),()=>({n:0,mass:0}));
    for(const r of entries){
      const code=names.map(k=>yes(r,k)).join('');
      assert(!code.endsWith('1')||code.startsWith('1'));
      cells[code].n++;cells[code].mass+=r.w;
    }
    assert.equal(sum(Object.values(cells),v=>v.n),entries.length);
    return {pairs:entries.length,total,counts,cells};
  });
}

export function transition(players,details,old,support){
  assert.equal(players.length*3,details.length);
  const rows=players.map((p,i)=>({...p,games:p.games.map((g,j)=>{
    const extra=details[i*3+j],raw=classify(extra,g.legacy.raw);
    const rounded=classify(extra,g.legacy.rounded,true);
    assert.equal(raw===1,g.legacy.raw===1);
    assert.equal(raw===null,g.legacy.raw===null);
    if(extra.y<1000&&g.legacy.raw===-1)assert.equal(raw===-1,g.peer.raw===-1);
    if(extra.y>=1400)assert.equal(raw,g.legacy.raw);
    return {...g,transition:{raw,rounded,vetoed:g.legacy.vetoed},extra};
  })}));
  const volumes=each(bands,b=>align(rows.filter(p=>band(p.y)===b).flatMap(p=>p.games)));
  const selected=rows.map(p=>({...p,games:p.games.map(g=>({...g,peer:g.transition}))}));
  const base=report(asPlayers(selected,'peer'),'june');
  const paired=compare(selected,'june');
  const baseline=screen(base,paired,support,'june');
  const outcomes=each([...bands,'general','under2000','middle'],g=>{
    const part=rows.filter(p=>g==='general'||g===band(p.y)||(g==='under2000'&&p.y<2000)||
      (g==='middle'&&p.y>=1000&&p.y<1800));
    const metrics=paired[g].metrics;
    const cases=each(['all','exceptional'],k=>audit(part,k));
    for(const k of ['all','exceptional'])for(const [which,metric] of [['clean','cleanerLow'],['other','otherLow']]){
      const {pairs,counts}=cases[k][which];
      for(const name of names){
        const m=name==='transition'?metrics['peer.'+k+'.'+metric]:old[g].metrics[name+'.'+k+'.'+metric];
        assert.equal(m.d,pairs);assert.equal(m.n,counts[name].n);
        if(pairs)assert(Math.abs(m.rate-counts[name].rate)<1e-10);
      }
    }
    assert.equal(metrics['vs.legacy.supported'].n,0);
    assert.equal(metrics['vs.legacy.all.netHigh'].n,0);
    const keys=['vs.legacy.all.net','vs.legacy.exceptional.net','vs.legacy.lowTwice','kept.all.otherLow',
      'kept.all.cleanerHigh','kept.all.cleanerLow','peer.low','peer.all.net','peer.exceptional.net',
      'peer.supported','peer.lowTwice'];
    return {cases,metrics:each(keys,k=>metrics[k])};
  });
  const retained=outcomes.under2000.metrics['kept.all.otherLow'];
  const checks={baseline:baseline.pass,retained:retained.players>=40&&retained.rate>=.90-eps};
  for(const b of bands.slice(0,4)){
    const {cases,metrics}=outcomes[b];
    const c=cases.all.clean.counts,o=cases.all.other.counts;
    if(['below','lower'].includes(b)){
      checks[b+'Protection']=c.transition.n<=c.peer.n&&c.transition.n<c.legacy.n;
      checks[b+'Matched']=c.transition.n<=c.matched.n+eps&&o.transition.n>=o.matched.n-eps;
    }else{
      checks[b+'Net']=metrics['vs.legacy.all.net'].rate>=-eps;
      checks[b+'Repeat']=metrics['vs.legacy.lowTwice'].rate<=eps;
    }
  }
  return {volumes,outcomes,baseline,checks,pass:Object.values(checks).every(Boolean),
    beginnerSupport:each(bands.slice(0,2),b=>outcomes[b].cases.all.clean.pairs)};
}
