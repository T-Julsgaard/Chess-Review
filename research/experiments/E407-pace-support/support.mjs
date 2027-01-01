import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {fitFold,eligible} from '../E404-pace-risk/risk.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0);
const count=(list,f)=>sum(list,r=>Number(f(r)));

export function protect(r){
  const grid=display(r.B)<=display(r.y);
  assert.equal(grid,r.B<=r.y||display(r.B)<=r.y||display(r.B)===display(r.y));
  return grid;
}
export function admit(r,others,key,minimum){
  if(others.length<minimum)return false;
  const refs=others.filter(protect);
  return refs.length>0&&refs.every(p=>r[key]<p[key]);
}
export function choices(rows,key){
  const cells=new Map(),output=new Map();
  for(const r of rows){
    assert(eligible(r)&&Number.isFinite(r[key]));
    if(!cells.has(r.cell))cells.set(r.cell,[]);
    cells.get(r.cell).push(r);
  }
  for(const group of cells.values()){
    const refs=group.filter(protect);
    const stop=refs.reduce((v,r)=>Math.min(v,r[key]),Infinity);
    for(const r of group){
      assert(!output.has(r.i)&&r.fold===group[0].fold);
      const safe=r[key]<stop,ideal=safe?Math.max(r.y,r.H):r.B;
      if(safe){
        assert(!protect(r)&&ideal<r.B&&display(ideal)<display(r.B));
        assert.equal(display(ideal),Math.max(display(r.y),display(r.H)));
        assert(Math.abs(display(ideal)-r.y)<=Math.abs(display(r.B)-r.y));
      }
      const others=group.filter(p=>p.i!==r.i);
      const result={ideal};
      for(const size of [1,20]){
        const supported=others.length>=size;
        const held=admit(r,others,key,size);
        result['peers'+size]=supported?ideal:r.B;
        result['reference'+size]=supported&&refs.length>0?ideal:r.B;
        result['full'+size]=held?r.H:r.B;
        result['small'+size]=held?Math.max(r.H,r.B-50):r.B;
        if(!protect(r))assert.equal(held,safe&&supported&&refs.length>0);
      }
      output.set(r.i,result);
    }
  }
  const groups=[...cells.values()];
  return {output,n:cells.size,singleton:count(groups,g=>g.length===1),
    withoutProtected:count(groups,g=>!g.some(protect)),
    supported20:count(groups,g=>g.length>=21&&g.some(protect))};
}

export function evaluate(people,output,k,grid){
  const project=grid?display:x=>x;
  const before=r=>project(r.B);
  const after=r=>project(output.get(r.i)?.[k]??r.B);
  const gain=(r,v)=>Math.abs(before(r)-r.y)-Math.abs(v-r.y);
  const cut=r=>after(r)<before(r);
  function measure(rows){
    const n=rows.length;
    return {n,cuts:count(rows,cut),gain:sum(rows,r=>gain(r,after(r)))/n,
      required:Math.max(0,sum(rows,r=>gain(r,project(r.H)))/n/2),
      worse:count(rows,r=>gain(r,after(r))<0),
      further:count(rows,r=>cut(r)&&before(r)<=r.y),
      tie:grid?count(rows,r=>cut(r)&&before(r)===display(r.y)):null};
  }
  const groups={all:measure(people),under2000:measure(people.filter(r=>r.y<2000)),
    ...each(names,b=>measure(people.filter(r=>band(r.y)===b)))};
  const retained=names.slice(0,2).every(b=>groups[b].gain>0&&groups[b].gain>=groups[b].required);
  const losses=['midLow','midHigh','upper','under2000','all'].filter(b=>groups[b].gain<0);
  const unsafe=!!(groups.all.further||groups.all.tie);
  if(!/^(full|small)/.test(k))assert(!unsafe&&!groups.all.worse&&!losses.length);
  const sparse=names.slice(0,5).filter(b=>groups[b].n<75);
  return {groups,retained,losses,unsafe,sparse,pass:retained&&!losses.length&&!unsafe&&!sparse.length};
}

export function report(people,supported,prior,bounds){
  const folds=[0,1,2,3,4].map(f=>fitFold(supported,f));
  assert.deepEqual(folds.map(f=>f.proof),prior.proof);
  const held=folds.flatMap(f=>f.predictions);
  assert.equal(held.length,4207);
  return each(['control','pace'],key=>{
    const {output,...stats}=choices(held,key);
    assert.equal(stats.n,bounds[key].cell.strata);
    const methods=each(Object.keys(output.values().next().value),k=>{
      const raw=evaluate(people,output,k,false),grid=evaluate(people,output,k,true);
      for(const scale of ['raw','grid'])for(const b of names){
        const g=(scale==='raw'?raw:grid).groups[b];
        assert.equal(g.required,prior.actions[key][scale].groups[b].required);
        if(k==='ideal'&&scale==='grid'&&['below','lower'].includes(b))
          assert(g.gain*g.n<=bounds[key].cell.limits[b].safe+1e-8);
      }
      return {raw,grid};
    });
    return {stats,methods};
  });
}
