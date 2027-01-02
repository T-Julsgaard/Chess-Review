import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';

const sign=Math.sign;
const close=(a,b)=>assert(Math.abs(a-b)<1e-9);
const clamp=x=>Math.min(1,Math.max(-1,x));
const scale=(v,width)=>Math.min(width===50?5000:100,Math.max(0,v))/width;
const bands=['below','lower','midLow','midHigh'];
const subsets=['all','incomplete','exceptional'];
const main=['cal','general'];
export function timeline(pairs,base,candidate,width){
  assert(pairs.length&&[1,50].includes(width));
  let initial=0,raw=0,clipped=0,actual=0,expected=0,clamps=0,win=0,tie=0;
  let reversal=0,rawTie=0,hidden=0;
  const events=new Map();
  function add(value,amount){
    const t=1-(value-Math.floor(value));
    if(t<1)events.set(t,(events.get(t)??0)+amount);
  }
  function visit([a,b],k,s){
    const first=a[k],second=b[k];
    const x=scale(first.raw,width),y=scale(second.raw,width);
    const round=width===50?display:Math.round;
    assert.equal(round(first.raw),first.shown);assert.equal(round(second.raw),second.shown);
    const observed=sign(first.shown-second.shown);
    assert.equal(observed,sign(Math.round(x)-Math.round(y)));
    for(const g of [first,second])if(g.raw<0||g.raw>100*width)clamps++;
    raw+=s*sign(first.raw-second.raw);
    clipped+=s*sign(x-y);
    actual+=s*observed;
    expected+=s*clamp(x-y);
    initial+=s*sign(Math.floor(x)-Math.floor(y));
    if(Math.abs(x-y)<1){add(x,s);add(y,-s);}
    return observed;
  }
  for(const p of pairs){
    const left=visit(p,base,-1),right=visit(p,candidate,1);
    if(right>0)win++;
    if(!right)tie++;
    if(left>0&&right<=0){
      const diff=p[0][candidate].raw-p[1][candidate].raw;
      if(diff<0)reversal++;
      else if(diff===0)rawTie++;
      else hidden++;
    }
  }
  const changes=[...events].filter(([,delta])=>delta!==0).sort((a,b)=>a[0]-b[0]);
  let value=initial,start=0,negative=0,zero=0,positive=0,integral=0;
  for(const [t,step] of [...changes,[1,0]]){
    const h=t-start;
    if(value<0)negative+=h;
    else if(value>0)positive+=h;
    else zero+=h;
    integral+=h*value;
    start=t;value+=step;
  }
  close(integral,expected);close(negative+zero+positive,1);
  const n=pairs.length,d=2*n;
  const summary={n,win,tie,losses:n-win-tie,reversal,rawTie,hidden,clamps,
    raw:raw/d,clipped:clipped/d,actual:actual/d,mean:Math.abs(integral)<1e-10?0:integral/d,
    negative,zero,positive};
  return {initial,changes,summary};
}

export function simultaneous(requirements){
  assert(requirements.length);
  const steps=[],values=[];
  for(const [i,{series:{initial,changes}}] of requirements.entries()){
    values.push(initial);
    for(const [t,delta] of changes)steps.push({t,i,delta});
  }
  const ok=(v,i)=>requirements[i].strict?v>0:v>=0;
  const all=k=>requirements.every(({series},i)=>ok(series.summary[k],i));
  steps.sort((a,b)=>a.t-b.t);
  let share=0,start=0;
  for(const {t,i,delta} of steps){
    if(t>start&&values.every(ok))share+=t-start;
    start=t;values[i]+=delta;
  }
  if(values.every(ok))share+=1-start;
  assert(share>=0&&share<=1+1e-10);
  return {raw:all('raw'),clipped:all('clipped'),actual:all('actual'),mean:all('mean'),
    share,sufficient:all('raw')&&all('mean')&&share>=.5};
}

export function diagnose(rows,profiles,pooled){
  return each(['peers','percentile'],profile=>{
    const peer=profile==='peers';
    const base=peer?'rms':'before';
    const arms=profiles[profile].arms;
    const methods=peer?{full:'candidate',half:'peerHalf',pooled:'peerCombined'}:
      {full:'after',half:'rankHalf',pooled:'rankCombined'};
    return each(Object.keys(methods),method=>{
      const prior=method==='pooled'?pooled[profile].samples:arms[method].result;
      const conditions=each(main,()=>[]);
      const samples=each([...main,'supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>{
        const players=rows.filter(p=>p.band===b&&p.sample===s);
        const all=players.map(p=>p.pair).filter(Boolean);
        const sets={all,incomplete:all.filter(p=>p.some(g=>g.unsupported)),
          exceptional:players.filter(p=>p.exceptional).map(p=>p.pair)};
        return each(subsets,z=>{
          const series=timeline(sets[z],base,methods[method],peer?50:1);
          const r=series.summary,t=prior[s][b][z];
          for(const k of ['win','tie','losses','n'])assert.equal(r[k],t[k]);
          assert.equal(r.actual,t.delta);
          assert.equal(r.reversal+r.rawTie+r.hidden,t.loss);
          if(main.includes(s)&&(z==='all'||b.startsWith('mid')||(b==='lower'&&z==='incomplete'))){
            conditions[s].push({series,strict:b==='lower'&&z==='all'});
          }
          return r;
        });
      }));
      for(const s of main)assert.equal(conditions[s].length,9);
      return {samples,checks:each(main,s=>simultaneous(conditions[s])),
        together:simultaneous(conditions.cal.concat(conditions.general))};
    });
  });
}
