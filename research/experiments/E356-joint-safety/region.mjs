import assert from 'node:assert/strict';
import {grid,screen} from '../E336-direction-risk/model.mjs';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {fold} from '../E344-persistent-errors/cells.mjs';

const each=(list,fn)=>Object.fromEntries(list.map(k=>[k,fn(k)]));
// The two forecasts have distinct training inputs. Each forecast's own
// fitted archive is checked against its own record by the study loader.
export function verifyParents(artifacts,history,risk,features,prior,residual){
  const subset=paths=>Object.fromEntries(paths.map(path=>{
    assert.match(artifacts[path],/^[a-f0-9]{64}$/);
    return [path,artifacts[path]];
  }));
  assert.deepEqual(history,subset([features,prior,residual]));
  assert.deepEqual(risk,subset([features,prior]));
}

const arms=['none','danger','agreement','joint'];
const bands=['below','lower'];

export function candidate({B,P,H,danger,gain}){
  assert([B,P,H,danger,gain].every(Number.isFinite));
  const next=Math.max(P,H);
  if(grid(next)>=grid(B)||gain<=0)return null;
  assert(next<B);
  return {next,axes:[-danger,B-next,gain]};
}

export function dominates(a,b,dimension){
  assert([1,2,3].includes(dimension));
  for(let k=0;k<dimension;k++)if(a.axes[k]<b.axes[k])return false;
  return true;
}

export function regions(rows,dimension){
  const pool=rows.map(candidate);
  const blockers=[];
  for(const [i,p] of pool.entries())if(p&&unsafe(rows[i].B,p.next,rows[i].y))blockers.push(i);
  const apparent=[],held=[];
  const parts=Array.from({length:5},()=>({n:0,eligible:0,accept:0,unsafe:0,alone:0,multiple:0}));
  let added=0;
  for(const [i,r] of rows.entries()){
    const p=pool[i],id=fold(i),part=parts[id];
    part.n++;
    let count=0,outside=0;
    if(p){
      part.eligible++;
      for(const j of blockers)if(dominates(pool[j],p,dimension)){
        count++;
        if(fold(j)!==id)outside++;
      }
    }
    const a=p&&!count?p.next:r.B,b=p&&!outside?p.next:r.B;
    assert(!unsafe(r.B,a,r.y)&&b<=a);
    if(b<a)added++;
    if(b<r.B)part.accept++;
    if(unsafe(r.B,b,r.y)){
      assert(count>0&&!outside);
      part.unsafe++;
      if(count===1)part.alone++;
      else part.multiple++;
    }
    apparent.push(a);
    held.push(b);
  }
  return {apparent,held,parts,added,unsafeFolds:parts.filter(p=>p.unsafe>0).length};
}

export function bound(rows,values){
  assert.equal(rows.length,values.length);
  return each(bands,key=>{
    let n=0,fixed=0,flexible=0,reference=0,accepted=0;
    for(const [i,{y,weight,B,H}] of rows.entries()){
      if(y>=1000||key!==(y<800?'below':'lower'))continue;
      assert.equal(weight,1);
      const next=values[i];
      assert(next<=B);
      n++;
      if(next<B)accepted++;
      fixed+=Math.max(0,Math.abs(B-y)-Math.abs(next-y));
      flexible+=Math.max(0,B-Math.max(next,y));
      reference+=Math.abs(B-y)-Math.abs(H-y);
    }
    assert(n&&flexible+1e-8>=fixed);
    const target=.5*reference/n;
    return {n,accepted,target,fixed:fixed/n,flexible:flexible/n,
      fixedMiss:fixed/n<target,flexibleMiss:flexible/n<target};
  });
}

export function pairs(rows,values){
  assert.equal(values.length,rows.length);
  return rows.map(({B:base,y,weight},i)=>({base,y,weight,next:values[i]}));
}

export function evaluate(rows,reps=5000){
  const unit=audit(pairs(rows,rows.map(r=>r.H)));
  const current=audit(pairs(rows,rows.map(r=>r.shipped)));
  function measure(values,n){
    const table=audit(pairs(rows,values),n),baseline=screen(table,unit,false);
    const middle=each(['midLow','midHigh'],k=>each(['mae','shownMae'],m=>{
      const t=table[k];
      return t.next[m]<=Math.min(t.base[m],current[k].next[m]);
    }));
    const retained=each(bands,k=>unit[k].gain.gain>0?table[k].gain.gain/unit[k].gain.gain:null);
    const pass=baseline.pass&&Object.values(middle).every(x=>x.mae&&x.shownMae);
    return {pass,baseline,middle,retained,table};
  }
  const eligible=rows.map(r=>candidate(r)?.next??r.B);
  let previous=null;
  const rules=each(arms.slice(1),key=>{
    const {held,apparent,...stats}=regions(rows,arms.indexOf(key));
    if(previous)for(const [i,a] of apparent.entries()){
      assert(a<=previous.apparent[i]&&held[i]<=previous.held[i]);
    }
    previous={held,apparent};
    const train=measure(apparent,0),transfer=measure(held,reps);
    assert.equal(stats.parts.reduce((n,p)=>n+p.unsafe,0),transfer.table.general.shown.sampled.further);
    return {...stats,pass:train.pass&&transfer.pass,bound:bound(rows,apparent),train,transfer};
  });
  return {decision:rules.joint.pass?'seek confirmation':'retain B',unit,current,
    B:measure(rows.map(r=>r.B),0),eligible:measure(eligible,reps),ceiling:bound(rows,eligible),rules};
}
