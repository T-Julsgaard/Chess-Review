import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {opening} from '../E438-opening-evidence/openings.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {extract} from '../E493-step-benefit/steps.mjs';
import {first,interval} from '../E501-fixed-action/compare.mjs';
import {inputs,safe,decide} from '../E503-first-step-safety/safety.mjs';

const folds=[0,1,2,3,4],keys=['plain','pace'],names=['base','control','repeat'];
const count=(rows,f)=>sum(rows,t=>Number(f(t)));
const overlap=(a,b)=>count([...a],m=>b.has(m));

export function tokens(color,choices){
  const moves=list=>new Set(list.map(x=>x[1]));
  return {color,own:moves(choices.own),other:moves(choices.opposite),
    early:moves(choices.own.filter(t=>t[2]<8)),
    positions:new Map(choices.own.map(([key,u])=>[key,u]))};
}

export function histories(Chess,fit,data,archive){
  const seen=new Set(),people=new Set(),groups=[];
  for(let i=0;i<fit.length;i+=3){
    const games=fit.slice(i,i+3),first=games[0],links=new Set(),selected=first.sample==='general';
    const j=groups.length,items=[];
    for(const [k,g] of games.entries()){
      assert.equal(g.focal,first.focal);
      assert.equal(g.sample,first.sample);
      assert.equal(g.role,'fit');
      assert.equal(g.sourceMonth,'2026-06');
      assert.equal(g.timeControl,first.timeControl);
      assert(!k||g.at>games[k-1].at);
      assert(!seen.has(g.id));seen.add(g.id);
      for(const p of g.players)links.add(p.id);
      const p=g.players.find(x=>x.id===g.focal);
      assert(p);
      if(!selected)continue;
      if(k===2)assert.equal(p.rating,archive.held[j].y);
      items.push(tokens(p.color,opening(Chess,g.moves,p.color)));
    }
    assert.equal(links.size,4);
    for(const p of links){assert(!people.has(p));people.add(p);}
    if(!selected)continue;
    assert.equal(data[j].i,i/3);
    assert.deepEqual(first.timeControl.split('+').map(Number),data[j].x.slice(7,9));
    groups.push({fold:archive.held[j].fold,items});
  }
  assert.equal(people.size,41780);assert.equal(seen.size,31335);
  assert.equal(groups.length,10000);
  return groups;
}

export function book(groups,omit){
  const by=each(['w','b'],()=>({total:0,moves:new Map()}));
  for(const {items,fold} of groups){
    if(omit.includes(fold))continue;
    for(const color of ['w','b']){
      const game=items.find(g=>g.color===color);
      if(!game)continue;
      const b=by[color];b.total++;
      for(const u of game.own)b.moves.set(u,(b.moves.get(u)??0)+1);
    }
  }
  return by;
}

export function compare(items,books){
  assert.equal(items.length,3);
  const rows=[];
  let beyond=0,broad=0;
  for(const [j,later] of items.entries())for(const earlier of items.slice(0,j)){
    const {color,own,other,positions}=earlier;
    if(later.color!==color)continue;
    const b=books[color];
    const expected=sum([...own],u=>((b.moves.get(u)??0)+1)/(b.total+2));
    const exact=[...positions].filter(([key])=>later.positions.has(key));
    const shared=overlap(own,later.own);
    beyond+=exact.length-Number(color==='w');
    broad+=shared;
    rows.push([Number(color==='w'),own.size,later.own.size,other.size,later.other.size,
      expected,exact.length,overlap(other,later.other),shared-expected,
      count(exact,([k,u])=>later.positions.get(k)===u),overlap(earlier.early,later.early)]);
  }
  assert([1,3].includes(rows.length)&&beyond>=0);
  const x=[rows.length,...rows[0].map((_,i)=>sum(rows,r=>r[i])/rows.length)];
  assert(x.length===12&&x.every(Number.isFinite));
  return {x,beyond,broad};
}

export function signals(groups,outer){
  const books=folds.map(k=>book(groups,[outer,k]));
  return groups.map(({items,fold})=>compare(items,books[fold]));
}

export function forecasts(data,archive,groups){
  const proof=[],out=each(keys,()=>[]);
  for(const k of folds){
    const features=signals(groups,k);
    const examples=each(keys,key=>data.map((_,i)=>{
      const t=extract(archive,i,key,k);
      return {t,v:first(t,'down')};
    }).filter(e=>e.v!==null));
    const cols=(name,key,t,v)=>[...inputs(data,t,v,key==='plain'?'summary':'clock'),
      ...features[t.i].x.slice(0,name==='base'?0:name==='control'?9:12)];
    const models=each(keys,key=>each(names,name=>{
      const train=examples[key].filter(({t})=>t.fold!==k&&t.clock)
        .map(({t,v})=>({x:cols(name,key,t,v),weight:1,target:Number(safe(t,v))}));
      return {input:digest(train),n:train.length,fit:solve(train,train[0].x.length)};
    }));
    proof.push({fold:k,features:digest(features),models:each(keys,key=>each(names,name=>{
      const {fit,...a}=models[key][name];return {...a,sha:digest(fit)};
    }))});
    const copy=JSON.parse(JSON.stringify(models));
    for(const key of keys){
      const held=examples[key].filter(({t})=>t.fold===k);
      for(const [j,{t,v}] of held.entries()){
        const use=t.clock?key:'plain';
        const scores=(set,r)=>each(names,name=>Math.max(0,Math.min(1,
          predict(set[use][name].fit,cols(name,use,r,v)))));
        const p=scores(models,t);
        assert.deepEqual(p,scores(copy,{...t,y:held[held.length-1-j].t.y}));
        const {beyond,broad}=features[t.i];
        out[key].push({i:t.i,p,beyond,broad});
      }
    }
  }
  for(const key of keys)out[key].sort((a,b)=>a.i-b.i);
  return {out,proof};
}

export function match(rows){
  const keep=new Set();
  for(const fold of folds)for(const clock of [true,false]){
    const cell=rows.filter(t=>t.fold===fold&&t.clock===clock);
    const n=count(cell,t=>decide(t.scores.base));
    cell.sort((a,b)=>b.scores.repeat-a.scores.repeat||a.i-b.i);
    for(const t of cell.slice(0,n))keep.add(t.i);
  }
  assert.equal(keep.size,count(rows,t=>decide(t.scores.base)));
  return keep;
}

const loss=(r,name)=>(r.scores[name]-Number(r.safe))**2;
const diff=name=>r=>loss(r,name)-loss(r,'repeat');
function metrics(rows){
  const n=rows.length;
  if(!n)return {n};
  const policy=each([...names,'matched'],name=>{
    const chosen=rows.filter(t=>name==='matched'?t.matched:decide(t.scores[name]));
    return {selected:chosen.length,unsafe:count(chosen,t=>!t.safe),...each(['raw','grid'],s=>({
      gain:sum(chosen,t=>t[s].gain)/n,further:count(chosen,t=>t[s].further),
      tie:count(chosen,t=>t[s].tie),worse:count(chosen,t=>t[s].gain<0),
      better:count(chosen,t=>t[s].gain>0)
    }))};
  });
  return {n,beyond:count(rows,t=>t.beyond>0),broad:count(rows,t=>t.broad>0),
    safe:count(rows,t=>t.safe),brier:each(names,k=>sum(rows,t=>loss(t,k))/n),
    paired:each(['base','control'],k=>interval(rows,diff(k))),policy};
}

export function report(cases,previous,data,archive,groups){
  const {out,proof}=forecasts(data,archive,groups);
  const analysis=each(keys,key=>{
    assert.equal(out[key].length,cases[key].length);
    const sample=cases[key].map((t,j)=>{
      const {i,p,beyond,broad}=out[key][j];
      assert.equal(i,t.i);
      assert.equal(p.base,t.p);
      return {...t,scores:p,beyond,broad};
    });
    const kept=match(sample);
    const rows=sample.map(t=>({...t,matched:kept.has(t.i)}));
    const prior=previous.analysis[key].groups;
    const groupsByBand=each(['general',...bands],b=>{
      const g=metrics(b==='general'?rows:rows.filter(t=>band(t.y)===b));
      assert.equal(g.n,prior[b].n);
      if(g.n){
        near(g.brier.base,prior[b].brier);
        assert.equal(g.policy.base.selected,prior[b].policies.strict.cuts);
        for(const s of ['raw','grid'])near(g.policy.base[s].gain,prior[b].policies.strict[s].gain);
      }
      return g;
    });
    const foldsByKey=folds.map(fold=>{
      const r=rows.filter(t=>t.fold===fold);
      return {fold,n:r.length,...each(['base','control'],name=>sum(r,diff(name))/r.length)};
    });
    const all=groupsByBand.general;
    const signal=['base','control'].every(name=>all.paired[name].lo>0&&foldsByKey.every(f=>f[name]>0));
    const decisions=each(['repeat','matched'],name=>{
      const protect=all.policy[name].unsafe===0;
      const beginners=['raw','grid'].every(s=>['below','lower'].every(b=>
        groupsByBand[b].policy[name][s].gain>=prior[b].policies.original[s].gain));
      const intermediate=['raw','grid'].every(s=>['midLow','midHigh'].every(b=>
        groupsByBand[b].policy[name][s].gain>=0));
      return {protect,beginners,intermediate,pass:signal&&protect&&beginners&&intermediate};
    });
    return {groups:groupsByBand,folds:foldsByKey,signal,decisions};
  });
  return {proof,forecasts:digest(out),analysis};
}
