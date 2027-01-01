import assert from 'node:assert/strict';
import {arms,id,eligible} from './selection.mjs';
import {net} from '../E333-fresh-verification/metrics.mjs';

const count=(a,fn)=>a.filter(fn).length;
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const units=a=>({decisions:a.length,games:new Set(a.map(r=>r.index)).size,
  people:new Set(a.map(r=>Math.floor(r.index/3))).size});
const change=(before,next,target)=>{
  const fixed=before!==target&&next===target,broke=before===target&&next!==target;
  return {fixed,broke,type:fixed?'fixed':broke?'broke':before===target?'agreement':'persistent',
    before,next,target};
};

function prepare(r) {
  const screened=change(...arms.map(k=>eligible(r[k])));
  const skipped=!r.status;
  assert.equal(r.routes.length,arms.length);
  assert.equal(skipped,new Set(r.routes).size===1);
  // Unknown equal outcomes on skipped cases are deliberately not awards.
  const actual=change(...arms.map(k=>r.status?.[k].award??null));
  assert(!skipped||screened.type==='agreement');
  if(!skipped) for(const k of arms) {
    const s=r.status[k];
    assert.equal(typeof s.award,'boolean');
    assert(!s.award||eligible(r[k]));
    assert.equal(s.requested,!!s.verification);
  }
  const unresolved=arms.some(k=>r.status?.[k].verification?.pending);
  return {...r,screened,actual,skipped,unresolved};
}

function totals(rows,key) {
  const subset=fn=>rows.filter(r=>fn(r[key]));
  const fixes=subset(r=>r.fixed),breaks=subset(r=>r.broke);
  const people=a=>new Set(a.map(r=>Math.floor(r.index/3)));
  const harmed=people(breaks);
  const harmedGames=new Set(breaks.map(r=>r.index));
  const errors=arm=>{
    const fp=subset(r=>r[arm]===true&&r.target===false).length;
    const fn=subset(r=>r[arm]===false&&r.target===true).length;
    return {fp,fn,total:fp+fn};
  };
  const before=errors('before'),next=errors('next');
  const gain=fixes.length-breaks.length;
  assert.equal(gain,before.total-next.total);
  return {before,next,fixed:fixes.length,broke:breaks.length,net:gain,
    fixedEntry:count(fixes,r=>r[key].target),fixedExit:count(fixes,r=>!r[key].target),
    wrongEntry:count(breaks,r=>!r[key].target),wrongExit:count(breaks,r=>r[key].target),
    helped:units(fixes),harmed:units(breaks),mixed:[...people(fixes)].filter(i=>harmed.has(i)).length,
    mixedGames:[...new Set(fixes.map(r=>r.index))].filter(i=>harmedGames.has(i)).length};
}

function group(a) {
  const actual=totals(a,'actual'),resolved=a.filter(r=>!r.unresolved);
  const unresolved=a.length-resolved.length;
  return {...units(a),replayed:count(a,r=>!r.skipped),guaranteedEqual:count(a,r=>r.skipped),
    bookMatches:count(a,r=>r.bookMatch),unresolved,
    conservativeNet:totals(resolved,'actual').net-unresolved,
    preliminary:totals(a,'screened'),actual};
}

function interval(a) {
  const keys=['before','next','target'];
  return net(a.map(r=>({index:r.index,...each(arms,k=>
    r.actual[keys[arms.indexOf(k)]]?'ordinary':'outside')})));
}

const types=['fixed','broke','agreement','persistent'];
// Compare the pre-book screen alone to E333 at every common aggregation.
export function crossCheck(groups,preliminary) {
  for(const [key,original] of Object.entries({
    all:preliminary.all,under:preliminary.under,general:preliminary.general,retained:preliminary.candidate,
    ...preliminary.byOriginal
  })) {
    const g=groups[key],a=g.preliminary,w=original.wide;
    assert.equal(g.decisions,w.n);assert.equal(g.games,w.games);assert.equal(g.people,w.people);
    for(const k of ['fixed','broke','net','mixed','fixedEntry','fixedExit','wrongEntry','wrongExit']) {
      assert.equal(a[k],w[k]);
    }
    assert.equal(a.helped.people,w.helped);assert.equal(a.harmed.people,w.harmed);
    assert.equal(a.before.fp,original.original.falsePositive);
    assert.equal(a.before.fn,original.original.falseNegative);
    assert.equal(a.next.fp,w.falsePositive);
    assert.equal(a.next.fn,w.falseNegative);
  }
}

export function summarize(rows) {
  assert.equal(new Set(rows.map(id)).size,rows.length);
  const all=rows.map(prepare);
  const filters={all:()=>true,under:r=>r.under,general:r=>r.general,
    generalUnder:r=>r.general&&r.under,supplement:r=>!r.general,retained:r=>r.voluntary,
    top:r=>r.top,nonTop:r=>!r.top,ordinary:r=>r.from==='ordinary',
    decisive:r=>r.from==='decisive',near:r=>r.from==='near'};
  const groups=each(Object.keys(filters),k=>group(all.filter(filters[k])));
  const bands=each(['below','lower','midLow','midHigh','upper','high'],
    k=>group(all.filter(r=>r.general&&r.band===k)));
  const intervals=each(['all','under'],k=>interval(all.filter(filters[k])));
  for(const k of ['all','under']) assert.equal(intervals[k].total,groups[k].actual.net);
  const transition=each(types,pre=>each(types,post=>
    count(all,r=>r.screened.type===pre&&r.actual.type===post)));
  const evaluated=all.filter(r=>!r.skipped);
  const replayedOnly=each(arms,k=>{
    const a=evaluated.map(r=>r.status[k]);
    return {book:count(a,s=>s.book),direct:count(a,s=>s.first),awards:count(a,s=>s.award),
      requested:count(a,s=>s.requested),accepted:count(a,s=>s.verification?.received),
      pending:count(a,s=>s.verification?.pending),
      topChanged:count(a,s=>s.verification?.sameTop===false),
      mateChanged:count(a,s=>s.verification?.sameMate===false)};
  });
  const a=groups.all.actual;
  const gates={gain:a.net>0,under:groups.under.actual.net>0,ratio:a.fixed>=2*a.broke,
    fp:a.next.fp<=a.before.fp,fn:a.next.fn<=a.before.fn,
    generalUnder:groups.generalUnder.actual.net>0,retained:groups.retained.actual.net>0,
    interval:intervals.all.lower>0&&intervals.under.lower>0,
    unresolved:groups.all.conservativeNet>0&&groups.under.conservativeNet>0};
  return {role:'D025 exposed E333 focal panel, binary Brilliant disagreement with 1M proxy',
    groups,bands,intervals,transition,replayedOnly,gates,pass:Object.values(gates).every(Boolean)};
}
