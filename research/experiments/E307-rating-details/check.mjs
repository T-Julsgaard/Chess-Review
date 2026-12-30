import assert from 'node:assert/strict';
import {headline} from './dialog.mjs';

export const matrix=(build,sources,original)=>{
  const items=original(build,sources);
  const own=items.filter(x=>['rated','high','independentHigh','sheet','loss-context','loss-moves','mate-context','mate-moves'].includes(x.name));
  const other=build==='nnue'?'sf19lite':'nnue';
  const cross=original(other,sources).filter(x=>['high','independentHigh'].includes(x.name))
    .map(x=>({...x,build,name:x.mode==='context'?'crossHigh':'crossMoves'}));
  return [...own,...cross];
};
export function check(row,before){
  const cross=['crossHigh','crossMoves'].includes(row.name);
  const baseline=before.find(x=>x.build===row.build&&x.name===(cross?'cross':row.name));
  const high=['high','independentHigh'].includes(row.name)||cross;
  for(const key of ['side','build','plies','depth','source'])assert.equal(row[key],baseline[key],key);
  if(!cross)for(const key of ['name','mode','game','header'])assert.equal(row[key],baseline[key],key);
  const a=row.t,b=baseline.t;
  for(const k of ['visible','visibility','engine','depth','workers','total','batch'])assert.deepEqual(a[k],b[k],k);
  if(!cross)assert.deepEqual(a.plan,b.plan);
  if(cross){
    const same=before.find(x=>x.build!==row.build&&x.name==='high');
    assert.equal(row.game,same.game);
    const plan=before.find(x=>x.build===row.build&&x.name===(row.mode==='context'?'high':'independentHigh'));
    assert.deepEqual(a.plan,plan.t.plan);
  }
  for(const c of ['w','b']){
    const s=a[c],old=b[c],d=row.contents[c],h=headline(d);
    for(const k of ['raw','method','accuracy','decisions','eligible','short','top','primaryTop','tag','described'])
      assert.equal(s[k],old[k],k);
    assert.equal(s.text,h.value+h.method);
    assert.equal(s.recorded,d.account);
    if(high){
      assert.equal(row.header,3200);assert.equal(d.account,3200);
      assert.equal(d.method,'moves');
      assert.equal(!!d.fallback,row.mode==='context');
    }
    if(!cross)assert.deepEqual(d,baseline.contents[c]);
    else for(const k of ['first','total','estimate','source','note','state'])assert.equal(d[k],baseline.contents[c][k]);
  }
  assert.equal(row.cost.length,7);
  assert(row.cost.every(v=>Number.isFinite(v)&&v>=0));
}
export function stats(rows,stage){
  assert.equal(rows.length,stage==='pilot'?4:26);
  assert.equal(new Set(rows.map(r=>r.build+'-'+r.name)).size,rows.length);
  for(const build of ['sf19lite','nnue']){
    const a=rows.filter(x=>x.build===build);
    for(const [context,moves] of [['crossHigh','crossMoves'],['high','independentHigh']]){
      if(stage==='pilot'&&context==='high')continue;
      const x=a.find(r=>r.name===context),y=a.find(r=>r.name===moves);
      assert.equal(x.game,y.game);
      assert.equal(x.mode,'context');assert.equal(y.mode,'moves');
      for(const color of ['w','b'])for(const k of ['raw','eligible','top','accuracy'])assert.equal(x.t[color][k],y.t[color][k]);
    }
  }
  const values=rows.flatMap(r=>r.cost).sort((a,b)=>a-b);
  const median=values[Math.floor(values.length/2)],p95=values[Math.ceil(.95*values.length)-1];
  return {median,p95,withinLimit:p95<=2};
}
