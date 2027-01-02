import assert from 'node:assert/strict';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {each} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {solve,predict} from '../E413-rank-pace/ridge.mjs';
import {apply,train,models} from '../E414-single-player-rank/scale.mjs';
import {sum} from '../E415-direction-costs/direction.mjs';
import {learn,decisions} from '../E418-switch-benefit/switch.mjs';

const sides=['own','opposite'],folds=[0,1,2,3,4];
const avg=a=>sum(a,x=>x)/a.length;

export function opening(Chess,line,color){
  assert(['w','b'].includes(color)&&line.length>=20);
  const b=new Chess(),seen=new Set(),out={own:[],opposite:[]};
  for(let ply=0;ply<20;ply++){
    const legal=b._moves(),u=line[ply],m=legal.find(v=>uci(v)===u);
    assert(m);
    const key=b.fen().split(' ').slice(0,4).join(' ');
    if(!seen.has(key)&&legal.length>1){
      out[b.turn()===color?'own':'opposite'].push([key,u,ply]);
      seen.add(key);
    }
    b._makeMove(m);
  }
  return out;
}

export function extract(Chess,people,fit){
  const groups=new Map();
  for(const {i,y} of people){
    const games=fit.slice(3*i,3*i+3);
    assert.equal(games.length,3);
    groups.set(i,games.map((g,j)=>{
      assert.equal(g.sample,'general');
      const p=g.players.find(x=>x.id===g.focal);
      if(j===2)assert.equal(y,p.rating);
      return opening(Chess,g.moves,p.color);
    }));
  }
  assert.equal(groups.size,10000);
  return groups;
}

export function reference(rows,slots,side){
  const table=new Map();
  for(const {i,y} of rows){
    if(y>=1800)continue;
    const k=Number(y>=1000),seen=new Set();
    for(const g of slots.get(i))for(const [key,u] of g[side]){
      if(seen.has(key))continue;
      seen.add(key);
      if(!table.has(key))table.set(key,{n:[0,0],moves:new Map()});
      const t=table.get(key);
      t.n[k]++;
      if(!t.moves.has(u))t.moves.set(u,[0,0]);
      t.moves.get(u)[k]++;
    }
  }
  for(const [key,t] of table)if(Math.min(...t.n)<15)table.delete(key);
  return table;
}
function tables(rows,slots){
  return each(sides,s=>reference(rows,slots,s));
}
function summaryOf(table){
  const stats=[...table.values()].map(({n,moves})=>({n,options:moves.size}));
  return {count:stats.length,stats:stats.sort((a,b)=>b.n[0]-a.n[0])};
}

export function weight(t,u){
  const [a,b]=t.n,[na,nb]=t.moves.get(u)??[0,0];
  return Math.log1p(nb*(a+b)/(20*b))-Math.log1p(na*(a+b)/(20*a));
}
export function lookup(games,refs){
  return each(sides,s=>{
    const values=[];
    let slots=0,available=0,late=0,unknown=0;
    for(const game of games){
      const w=[];
      for(const [key,u,ply] of game[s]){
        available++;
        const t=refs[s].get(key);
        if(!t)continue;
        slots++;
        if(ply>=8)late++;
        if(!t.moves.has(u))unknown++;
        w.push(weight(t,u));
      }
      if(w.length)values.push(avg(w));
    }
    return {games:values.length,slots,available,late,unknown,value:values.length>=2?avg(values):null};
  });
}

function columns(r,key){
  const hinge=v=>[1000,1400,1800].map(t=>Math.max(0,v-t));
  return [r.B,r.H,r[key],...hinge(r.B),...hinge(r.H),...hinge(r[key])];
}
export function calibrate(training,features){
  return each(models,key=>each(sides,s=>{
    const train=training.map(r=>({x:columns(r,key),target:features.get(r.i)[s].value,error:r.y-r[key]}))
      .filter(v=>v.target!==null);
    assert(train.length>1);
    const center=solve(train,train[0].x.length);
    const points=train.map(v=>({a:v.target-predict(center,v.x),b:v.error}));
    const slope=sum(points,v=>v.a*v.b)/(1.05*sum(points,v=>v.a*v.a));
    assert(Number.isFinite(slope));
    return {n:points.length,center,slope};
  }));
}

export function correct(r,features,fits){
  return each(models,key=>each(sides,s=>{
    const {center,slope}=fits[key][s],v=features[s].value;
    return v===null?r[key]:r[key]+slope*(v-predict(center,columns(r,key)));
  }));
}

// Reproduce the E418 nested forecasts and decisions alongside the opening fits.
// Each training feature excludes both the outer and inner held folds.
export function nested(data,prior,slots,d=190){
  const extra=new Map(),reports=[];
  const bundles=new Map(),proof=[],out=new Map();
  const members=folds.map(k=>data.filter(r=>r.fold===k));
  assert.equal(new Set(data.map(r=>r.i)).size,data.length);
  assert(members.every(m=>m.length)&&members.flat().length===data.length);
  const membership=new Map();
  for(const r of data){
    if(membership.has(r.cell))assert.equal(membership.get(r.cell),r.fold);
    membership.set(r.cell,r.fold);
  }
  for(const k of folds){
    const training=[],inner=[],trainingFeatures=new Map();
    for(const j of folds){
      if(j===k)continue;
      const used=folds.filter(f=>f!==k&&f!==j),id=used.join('/');
      if(!bundles.has(id)){
        const pool=data.filter(r=>used.includes(r.fold));
        const learned=train(pool,d);
        assert(learned.proof.inner.every(f=>used.includes(f.k)));
        bundles.set(id,learned);
      }
      const {bundle,proof:priorFit}=bundles.get(id);
      const scores=apply(bundle,members[j]);
      const innerTable=tables(data.filter(r=>used.includes(r.fold)),slots);
      for(const r of members[j])trainingFeatures.set(r.i,lookup(slots.get(r.i),innerTable));
      inner.push({j,used,fit:priorFit.hash,held:digest(scores)});
      for(const [t,r] of members[j].entries()){
        const v=scores[t];
        assert.equal(v.i,r.i);
        training.push({...r,plain:v.plain.score,pace:v.pace.score});
      }
    }
    const test=members[k];
    assert.equal(training.length+test.length,data.length);
    assert(training.every(r=>r.fold!==k));
    const estimate=calibrate(training,trainingFeatures);
    const table=tables(training,slots);
    const snap=JSON.parse(JSON.stringify(estimate));
    for(const r of test){
      const features=lookup(slots.get(r.i),table);
      const scores=correct(r,features,estimate);
      assert.deepEqual(scores,correct({...r,y:NaN},features,snap));
      extra.set(r.i,{features,scores});
    }
    reports.push({k,model:digest(estimate),training:digest([...trainingFeatures]),
      tables:each(sides,s=>summaryOf(table[s])),slopes:each(models,key=>each(sides,s=>estimate[key][s].slope))});
    const {fits,summary}=learn(training);
    const held=test.map(r=>decisions(r,fits));
    const reverse=test.slice().reverse().map(r=>r.y);
    assert(reverse.some((y,i)=>test[i].y!==y));
    const replay=JSON.parse(JSON.stringify(fits));
    assert.deepEqual(test.map((r,i)=>decisions({...r,y:reverse[i]},replay)),held);
    for(const [i,r] of test.entries())out.set(r.i,held[i]);
    proof.push({k,inner,...summary,held:digest(held)});
  }
  assert.equal(bundles.size,10);
  const compact=data.map(({i,B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace,
    decision:out.get(i)}));
  if(prior)assert.equal(digest(compact.map(({B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace}))),prior);
  const scores=data.map(({i,B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace,...extra.get(i)}));
  return {compact,proof,scores,fits:reports};
}
