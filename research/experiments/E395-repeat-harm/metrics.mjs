import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

const names=['sf18','sf19','direct'];
const keyed=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const count=(rows,p)=>rows.reduce((s,r)=>s+Number(p(r)),0);
function histogram(players,condition){
  const n=[0,0,0,0];
  for(const games of players)n[count(games,condition)]++;
  return {n,repeated:n[2]+n[3]};
}
function paired(players,first,second){
  const cells={neither:0,newOnly:0,resolved:0,both:0};
  for(const games of players){
    const was=count(games,first)>=2,now=count(games,second)>=2;
    cells[was?(now?'both':'resolved'):(now?'newOnly':'neither')]++;
  }
  return cells;
}
export function summarize(players,project){
  assert(players.length);
  for(const g of players){
    assert.equal(g.length,3);
    for(const r of g)assert(Number.isInteger(r.y)&&r.y>0&&names.every(k=>Number.isFinite(r[k])));
  }
  const scores=players.map(g=>g.map(r=>({y:r.y,...keyed(names,k=>project(r[k]))})));
  const abs=(r,k)=>Math.abs(r[k]-r.y);
  const cuts=(a,b)=>r=>r[a]<=r.y&&r[b]<r[a];
  const high=k=>r=>r[k]-r.y>=300;
  function transition(a,b){
    const delta=r=>abs(r,b)-abs(r,a);
    const events={cuts:cuts(a,b),rises:r=>r[a]>=r.y&&r[b]>r[a],
      better:r=>delta(r)<0,worse:r=>delta(r)>0,harm100:r=>delta(r)>=100,
      recovered:r=>high(a)(r)&&!high(b)(r)};
    return {...keyed(Object.keys(events),k=>histogram(scores,events[k])),over300:paired(scores,high(a),high(b))};
  }
  const output={players:players.length,models:keyed(names,k=>({
    mae:avg(scores.flat().map(r=>abs(r,k))),
    history:avg(players.map(g=>Math.abs(project(avg(g.map(r=>r[k])))-g[0].y))),
    first:avg(scores.map(g=>abs(g[0],k))),over300:histogram(scores,high(k))})),
    switch:transition('sf18','sf19'),combined:transition('sf18','direct'),formula:transition('sf19','direct'),
    repeated:paired(scores,cuts('sf18','sf19'),cuts('sf18','direct'))};
  assert.equal(output.switch.cuts.repeated,output.repeated.both+output.repeated.resolved);
  assert.equal(output.combined.cuts.repeated,output.repeated.both+output.repeated.newOnly);
  return output;
}
export function report(players){
  const bands={under2000:g=>g[0].general&&g[0].y<2000,general:g=>g[0].general,
    below:g=>g[0].y<800,lower:g=>g[0].y>=800&&g[0].y<1000,
    midLow:g=>g[0].y>=1000&&g[0].y<1400,midHigh:g=>g[0].y>=1400&&g[0].y<1800,
    upper:g=>g[0].y>=1800&&g[0].y<2000,high:g=>g[0].y>=2000&&g[0].y<2500};
  const results=keyed(Object.keys(bands),k=>{
    const group=players.filter(bands[k]);
    return {display:summarize(group,display),raw:summarize(group,x=>x)};
  });
  assert.equal(results.under2000.raw.players,1070);
  assert.equal(results.upper.raw.players+results.high.raw.players,330);
  const parity={general:[1200,289.1,218.2,216.5,183.6],below:[147,463.4,464.5,388.7,391.1],
    lower:[199,435.7,396.6,280.4,276.7],midLow:[461,320.8,255.6,202.4,153.9],
    midHigh:[583,239.4,145.6,163.0,120.4]};
  for(const [k,expected] of Object.entries(parity)){
    const {players:n,models:{sf19:a,direct:b}}=results[k].raw;
    assert.deepEqual([n,...[a.first,a.history,b.first,b.history].map(x=>Number(x.toFixed(1)))],expected,k);
  }
  return results;
}
