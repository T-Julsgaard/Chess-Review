import assert from 'node:assert/strict';
import {contextualRating} from '../../../lib/public-scoring.js';

export function display(x) {
  assert(Number.isFinite(x));
  return Math.round(Math.max(0, Math.min(5000, x)) / 50) * 50;
}
const count = (rows, f) => rows.filter(f).length;
const mean = a => a.length ? a.reduce((x,y) => x+y, 0) / a.length : null;
const quantile = (sorted,q) => sorted.length ? sorted[Math.ceil(sorted.length*q)-1] : null;
const sample = rows => ({sides:rows.length, games:new Set(rows.map(r => r.id)).size});
export function pair(left, right) {
  const key = r => r.id + '/' + r.color;
  const bySide = new Map(right.map(r => [key(r), r]));
  assert.equal(bySide.size,right.length);
  assert.equal(new Set(left.map(key)).size,left.length);
  return left.map(a => {
    const b = bySide.get(key(a));
    assert(b);
    for (const field of ['n','split','rating']) assert.equal(a[field],b[field]);
    assert(a.n>=10);
    return [a,b];
  });
}
export function line([a,b], cal = null) {
  const row = {id:a.id,role:a.split,rating:a.rating,m18:display(a.shipped),m19:display(b.shipped)};
  if (!cal) return row;
  const first = contextualRating(a.rating,a.quality,a.n,cal.context.model);
  const second = contextualRating(a.rating,b.quality,b.n,cal.context.sf19.model);
  const bridge = contextualRating(a.rating,b.sf18Quality,b.n,cal.context.model);
  assert.equal(bridge.adjusted,first.adjusted);
  return {...row,a18:a.sf18Quality,a19:b.sf18Quality,p18:first.adjusted,p19:second.adjusted,
    c18:first.adjusted ? display(first.rating) : row.m18,
    c19:second.adjusted ? display(second.rating) : row.m19,
    bridge:bridge.adjusted ? display(bridge.rating) : null};
}
export function shifts(rows, left, right) {
  const changes = rows.map(r => r[right]-r[left]);
  assert(changes.every(Number.isFinite));
  const abs = changes.map(Math.abs).sort((a,b)=>a-b);
  return {...sample(rows),mean:mean(changes),meanAbs:mean(abs),medianAbs:quantile(abs,.5),p90Abs:quantile(abs,.9),
    up:count(changes,x=>x>0),same:count(changes,x=>x===0),down:count(changes,x=>x<0),
    ge100:count(abs,x=>x>=100),ge300:count(abs,x=>x>=300),ge500:count(abs,x=>x>=500),
    reversed:count(rows,r=>(r[left]-display(r.rating))*(r[right]-display(r.rating))<0)};
}
function moves(rows) {
  const error = (r,k) => Math.abs(r[k]-r.rating);
  return {...shifts(rows,'m18','m19'),mae18:mean(rows.map(r=>error(r,'m18'))),mae19:mean(rows.map(r=>error(r,'m19'))),
    better:count(rows,r=>error(r,'m19')<error(r,'m18')),worse:count(rows,r=>error(r,'m19')>error(r,'m18')),
    alreadyLow:count(rows,r=>r.m18<r.rating),loweredAgain:count(rows,r=>r.m18<r.rating&&r.m19<r.m18)};
}
export function summary(depth, fixed) {
  const peers = depth.filter(r=>r.p18&&r.p19);
  const gap = depth.map(r=>Math.abs(r.a19-r.a18));
  assert(gap.every(Number.isFinite));
  return {accuracy:{meanAbs:mean(gap),ge5:count(gap,x=>x>=5)},
    current:shifts(depth,'c18','c19'),peerBoth:shifts(peers,'c18','c19'),
    engineScoresOnly:shifts(peers,'c18','bridge'),peerMapping:shifts(peers,'bridge','c19'),
    sameAccount18:count(depth,r=>r.c18===display(r.rating)),sameAccount19:count(depth,r=>r.c19===display(r.rating)),
    toPeer:count(depth,r=>!r.p18&&r.p19),toMoves:count(depth,r=>r.p18&&!r.p19),
    bothFallback:count(depth,r=>!r.p18&&!r.p19),movesDepth:moves(depth),movesAll:moves(fixed)};
}
