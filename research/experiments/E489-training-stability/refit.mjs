import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models,train,apply} from '../E414-single-player-rank/scale.mjs';
import {learn,decisions} from '../E418-switch-benefit/switch.mjs';

const folds=[0,1,2,3,4];
export function partitions(){
  return folds.flatMap(a=>folds.filter(b=>b>a).map(b=>({
    held:[a,b],used:folds.filter(f=>f!==a&&f!==b)
  })));
}
function predict(bundle,fits,pool){
  const values=apply(bundle,pool);
  return pool.map((r,j)=>{
    assert.equal(r.i,values[j].i);
    const t={...r,plain:values[j].plain.score,pace:values[j].pace.score};
    const decision=decisions(t,fits);
    return each(models,k=>{
      const rank=t[k],fraction=decision[k].protected;
      const gap=display(rank)-display(t.H);
      assert(fraction===null||Number.isFinite(fraction)&&gap>0);
      return {rank,fraction,gain:fraction===null?0:fraction*gap};
    });
  });
}

export function refit(data,proof){
  const start=Date.now(),out=data.map(()=>[]),records=[];
  const id=new Map(data.map(({i},j)=>[i,j]));
  assert.equal(id.size,data.length);
  const cells=new Map();
  for(const r of data){
    assert(folds.includes(r.fold));
    if(cells.has(r.cell))assert.equal(cells.get(r.cell),r.fold);
    cells.set(r.cell,r.fold);
  }
  const bundles=new Map();
  function get(used){
    const key=used.join('/');
    if(!bundles.has(key)){
      const members=data.filter(r=>used.includes(r.fold));
      const v=train(members);
      assert.deepEqual(v.proof.inner.map(x=>x.k),used);
      assert.equal(v.proof.n,members.length);
      bundles.set(key,v);
    }
    return bundles.get(key);
  }
  for(const {held,used} of partitions()){
    const rank=get(used),training=[],inner=[];
    for(const k of held){
      const other=held.find(f=>k!==f);
      const ref=proof.find(t=>t.k===k).inner.find(t=>t.j===other);
      assert.deepEqual(ref.used,used);
      assert.equal(rank.proof.hash,ref.fit);
    }
    for(const j of used){
      const fit=used.filter(f=>f!==j),sub=get(fit);
      const test=data.filter(t=>t.fold===j);
      const scores=apply(sub.bundle,test);
      inner.push({j,fit,model:sub.proof.hash,scores:digest(scores)});
      for(const [i,t] of test.entries()){
        assert.equal(scores[i].i,t.i);
        training.push({...t,plain:scores[i].plain.score,pace:scores[i].pace.score});
      }
    }
    const test=data.filter(r=>held.includes(r.fold));
    assert.equal(training.length+test.length,data.length);
    assert(training.every(r=>used.includes(r.fold)&&!held.includes(r.fold)));
    const learned=learn(training);
    const predicted=predict(rank.bundle,learned.fits,test);
    const reversed=test.map((r,i)=>({...r,y:test[test.length-i-1].y}));
    assert(reversed.some((r,i)=>r.y!==test[i].y));
    assert.deepEqual(predict(rank.bundle,JSON.parse(JSON.stringify(learned.fits)),reversed),predicted);
    for(const [i,r] of test.entries()){
      const omitted=held.find(k=>k!==r.fold);
      out[id.get(r.i)].push({omitted,...predicted[i]});
    }
    records.push({held,used,rank:rank.proof.hash,inner,fit:learned.summary,forecast:digest(predicted)});
    if(records.length===1){
      const ms=Date.now()-start;
      assert(ms<120000);
      console.log('verified first refit',ms);
    }
  }
  assert.equal(bundles.size,20);
  for(const [j,t] of out.entries()){
    t.sort((a,b)=>a.omitted-b.omitted);
    assert.deepEqual(t.map(x=>x.omitted),folds.filter(k=>k!==data[j].fold));
    if(!data[j].timing)for(const r of t)assert.deepEqual(r.plain,r.pace);
  }
  return {out,records};
}
