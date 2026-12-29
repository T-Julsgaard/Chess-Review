import assert from 'node:assert/strict';
import {choice,summarize} from '../E285-engine-performance/performance.mjs';
import {cluster} from '../E285-engine-performance/metrics.mjs';
import {severe} from './sample.mjs';

export function revise(row,index,outcome){
  const fresh=row.decisions.slice(),checked=[];
  for(const {key,j,played,control} of row.targets){
    const rows=index.get(key),best=rows[0];
    const actual=rows.find(x=>x.bestmove===played);
    assert(actual&&severe(fresh[j]));
    const change=choice(best===actual?[best]:[best,actual],outcome);
    checked.push({...change,control});
    if(!control)fresh[j]=change;
  }
  return {...row,checked,before:summarize(row.decisions),card:summarize(fresh)};
}
function stats(sample,controls=false){
  const cases=sample.flatMap(r=>r.checked.filter(d=>d.control===controls));
  const count=fn=>sample.filter(fn).length;
  return {sides:sample.length,triggered:count(r=>r.checked.some(d=>d.control===controls)),
    reviewed:cases.length,stillSevere:cases.filter(severe).length,nowNear:cases.filter(d=>d.near).length,
    nowFirst:cases.filter(d=>d.first).length,firstBefore:sample.reduce((s,r)=>s+r.before.first,0),
    firstAfter:sample.reduce((s,r)=>s+r.card.first,0),
    before:count(r=>r.before.high),after:count(r=>r.card.high),
    lost:count(r=>r.before.high&&!r.card.high),gained:count(r=>!r.before.high&&r.card.high)};
}
export function audit(rows){
  const human=rows.filter(r=>r.kind==='human'),ordinary=human.filter(r=>r.stratum==='ordinary');
  const self=stats(rows.filter(r=>r.kind==='self')),cross=stats(rows.filter(r=>r.kind==='cross'));
  const all=stats(human),control=stats(ordinary.filter(r=>r.checked.some(d=>d.control)),true);
  const primary={...stats(ordinary),interval:cluster(ordinary)};
  assert.equal(ordinary.length,500);assert.equal(human.length,1120);
  assert.equal(control.sides,40);assert.equal(self.sides,24);assert.equal(cross.sides,24);
  const failures=[];
  if(self.after!==24)failures.push('self');
  if(cross.after<18)failures.push('cross coverage');
  if(cross.after-cross.before<3)failures.push('cross gain');
  if(primary.after>25)failures.push('ordinary selectivity');
  if(primary.triggered>25)failures.push('ordinary cost');
  return {failures,self,cross,ordinary:primary,control,all,
    high:stats(human.filter(r=>r.rating>=2200)),elite:stats(human.filter(r=>r.rating>=2500))};
}
