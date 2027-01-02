import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {sum} from '../E415-direction-costs/direction.mjs';
import {dominates} from '../E504-monotone-safety/limits.mjs';
import {profile,report as reproduce} from '../E505-depth-capacity/depth.mjs';

const beginners=bands.slice(0,2);
const groups=['general',...bands.slice(0,4)];
const count=(rows,f)=>sum(rows,t=>Number(f(t)));
const identity=n=>Array.from({length:n},(_,i)=>i);
const rounds=5000;

export function probability(n,k,d){
  assert(Number.isInteger(n)&&n>0&&Number.isInteger(k)&&k>=0&&k<=n);
  assert(Number.isInteger(d)&&d>=1&&d<=n);
  if(k<d)return 0;
  let p=1;
  for(let i=1;i<d;i++)p*=(k-i)/(n-i);
  return p;
}

export function accepts(matrix,players,assignment,i){
  for(const j of matrix[i])if(!players[assignment[j]].safe)return false;
  return true;
}

export function cells(rows){
  const blocks=new Map();
  for(const t of rows){
    if(!blocks.has(t.cell))blocks.set(t.cell,[]);
    blocks.get(t.cell).push({...t,x:t.x.concat(t.order)});
  }
  return [...blocks.values()].map(players=>{
    const n=players.length,k=count(players,t=>t.safe),id=identity(n);
    const matrix=players.map((t,i)=>{
      const ids=id.filter(j=>dominates(players[j],t,'all'));
      assert(ids.includes(i));
      return ids;
    });
    const p=sum(matrix,a=>probability(n,k,a.length))/n;
    const selected=id.map(i=>accepts(matrix,players,id,i));
    const hits=count(selected,v=>v);
    assert(hits<=k);
    const fixed=k?hits/k:0;
    let favorable=0,reverse=0,tied=0;
    for(const i of id)if(players[i].safe)for(const j of id)if(!players[j].safe){
      const a=matrix[j].includes(i),b=matrix[i].includes(j);
      if(a&&b)tied++;else if(a)favorable++;else if(b)reverse++;
    }
    return {players,n,k,matrix,p,fixed,selected,favorable,reverse,tied,id};
  });
}

export function randomizer(seed){
  assert(Number.isInteger(seed)&&seed>0&&seed<=0xffffffff);
  return a=>{
    for(let i=a.length-1;i>0;i--){
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      const j=Math.floor((seed>>>0)/4294967296*(i+1));
      const v=a[i];a[i]=a[j];a[j]=v;
    }
  };
}

function groupTable(blocks,reference){
  const all=blocks.flatMap(c=>c.players.map((t,i)=>({...t,
    p:c.p,fixed:c.fixed,chosen:c.selected[i],solo:c.n===1,pure:c.k===c.n,
    alone:c.matrix[i].length===1,mixed:c.k>0&&c.k<c.n})));
  return each(groups,b=>{
    const rows=b==='general'?all:all.filter(t=>t.b===bands.indexOf(b));
    const pool=rows.filter(t=>t.safe),selected=pool.filter(t=>t.chosen);
    const n=b==='general'?10000:reference.base[b].n;
    const output={n,eligible:rows.length,safe:pool.length,chosen:selected.length,
      solo:count(selected,t=>t.solo),pure:count(selected,t=>t.pure),
      alone:count(selected,t=>t.alone),aloneMixed:count(selected,t=>t.alone&&t.mixed),
      mixedSafe:count(pool,t=>t.mixed),expected:sum(pool,t=>t.p)};
    const anchor=reference.main.orderedCell;
    assert.equal(selected.length,b==='general'?anchor.n:anchor.groups[b].open);
    if(b==='general')return output;
    const effects=each(['grid','raw'],s=>{
      const {gain,required}=reference.base[b][s];
      const actual=gain+sum(selected,t=>t.choice[s])/n;
      near(actual,anchor.groups[b][s].witness);
      const random=gain+sum(pool,t=>t.p*t.choice[s])/n;
      const fixed=gain+sum(pool,t=>t.fixed*t.choice[s])/n;
      return {gain,required,actual,random,fixed};
    });
    return {...output,...effects};
  });
}

export function samples(blocks,table,reps=rounds){
  const shuffle=randomizer(506),values=Array.from({length:4},()=>[]),sizes=[];
  let pass=0;
  const target=beginners.flatMap(b=>['grid','raw'].map(s=>table[b][s]));
  for(let r=0;r<reps;r++){
    let n=0;
    const totals=[0,0,0,0];
    for(const {players,id,matrix,k} of blocks){
      if(!k)continue;
      shuffle(id);
      for(let i=0;i<id.length;i++){
        const t=players[id[i]];
        if(!t.safe||!accepts(matrix,players,id,i))continue;
        n++;
        if(t.b<2){
          totals[2*t.b]+=t.choice.grid;
          totals[2*t.b+1]+=t.choice.raw;
        }
      }
    }
    sizes.push(n);
    let ok=true;
    for(let j=0;j<4;j++){
      const v=target[j].gain+totals[j]/table[beginners[j>>1]].n;
      values[j].push(v);
      if(v+1e-8<target[j].required)ok=false;
    }
    if(ok)pass++;
  }
  function dist(list,actual,expected){
    list.sort((a,b)=>a-b);
    const mean=sum(list,t=>t)/reps;
    const sd=Math.sqrt(sum(list,t=>(t-mean)**2)/reps);
    return {expected,mean,sd,lo:list[Math.floor(.025*reps)],hi:list[Math.ceil(.975*reps)-1],
      atLeast:count(list,v=>v+1e-8>=actual)};
  }
  const metrics=values.map((list,j)=>dist(list,target[j].actual,target[j].random));
  return {reps,pass,volume:dist(sizes,table.general.chosen,table.general.expected),metrics};
}

export function report(cases,previous,features,archive,prior,direction,reference){
  assert.deepEqual(reproduce(cases,previous,features,archive,prior,direction),reference);
  const analysis=each(['plain','pace'],key=>{
    const blocks=cells(cases[key].map(t=>profile(t,key,features)));
    const table=groupTable(blocks,reference.analysis[key]);
    const pairs={mixed:sum(blocks,c=>c.k*(c.n-c.k)),favorable:sum(blocks,c=>c.favorable),
      reverse:sum(blocks,c=>c.reverse),tied:sum(blocks,c=>c.tied)};
    const draws=samples(blocks,table);
    for(const t of [draws.volume,...draws.metrics]){
      assert(Math.abs(t.mean-t.expected)<=6*t.sd/Math.sqrt(rounds)+1e-7);
    }
    const primary=draws.metrics[2];
    const signal=table.lower.grid.actual>primary.hi&&table.lower.grid.actual>table.lower.grid.fixed&&
      table.lower.raw.actual>table.lower.raw.random;
    return {blocks:blocks.length,mixed:count(blocks,c=>c.k&&c.k<c.n),table,pairs,draws,signal};
  });
  return {forecasts:reference.forecasts,analysis};
}
