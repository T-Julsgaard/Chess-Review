import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {fold} from '../E380-tail-information/tails.mjs';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {bands,required,each,errors,groups,risk,hit,minimum,baseline} from './capacity.mjs';

const methods=['constant','only','full'];
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const clip=x=>Math.min(1,Math.max(0,x));
const success=({S,y})=>Number(hit(errors(S,y).displayed));
const feature=({x,B,S},full)=>full?{...x,ref:B}:{shipped:S};

export function examples(rows,f,full){
  assert(Number.isInteger(f)&&f>=0&&f<5);
  const fit=[];
  for(const [i,row] of rows.entries()){
    if(fold(i)===f)continue;
    assert.equal(row.sample,'general');
    fit.push({rich:feature(row,full),split:'train',weight:1,ratingTarget:100*success(row)});
  }
  return fit;
}

export function predict(model,row){
  const tree=(a,flag)=>{
    const rich=feature(row,flag);
    assert.deepEqual(Object.keys(rich),a.names);
    assert(Object.values(rich).every(Number.isFinite));
    return clip(estimate(a,{rich})/100);
  };
  const out={constant:model.constant,only:tree(model.only,false),full:tree(model.full,true)};
  assert(methods.every(k=>Number.isFinite(out[k])&&out[k]>=0&&out[k]<=1));
  return out;
}

// Comparator for the same number shown per held fold. Only probability
// scores and ordinals may enter this function. True bands are unavailable.
export function matchCount(scores){
  const flags=Array(scores.length).fill(false);
  const keys=scores.map((_,i)=>hash('E389:'+i));
  const held=scores.map((_,i)=>fold(i));
  for(let f=0;f<5;f++){
    const ids=scores.map((_,i)=>i).filter(i=>held[i]===f);
    const n=ids.filter(i=>scores[i].full>=.70).length;
    ids.sort((i,j)=>scores[j].only-scores[i].only||
      (keys[i]<keys[j]?-1:keys[i]>keys[j]?1:i-j));
    for(const i of ids.slice(0,n))flags[i]=true;
  }
  return flags;
}

const loss=(r,k)=>(r.scores[k]-success(r))**2;
function restricted(rows,key){
  const chosen=r=>key==='matched'?r.matched:r.scores[key]>=.7;
  const p=key==='matched'?'only':key;
  const stats=list=>{
    const d=list.map(({S,y})=>errors(S,y));
    return {n:list.length,meanScore:mean(list.map(r=>r.scores[p])),
      displayed:risk(d.map(x=>x.displayed)),raw:risk(d.map(x=>x.raw))};
  };
  const shown=stats(rows.filter(chosen)),withheld=stats(rows.filter(r=>!chosen(r)));
  assert.equal(shown.n+withheld.n,rows.length);
  return {n:rows.length,coverage:rows.length?shown.n/rows.length:null,
    brier:mean(rows.map(r=>loss(r,p))),meanScore:mean(rows.map(r=>r.scores[p])),
    observed:mean(rows.map(success)),shown,withheld};
}

export function paired(byGroup,reps=5000){
  assert(reps>=40&&Number.isInteger(reps));
  let state=389;
  const draws=each(bands,k=>{
    const cells=byGroup[k].map(r=>[loss(r,'constant')-loss(r,'full'),loss(r,'only')-loss(r,'full')]);
    assert(cells.length>=2);
    const sums=[new Float64Array(reps),new Float64Array(reps)];
    for(let i=0;i<reps;i++)for(let j=0;j<cells.length;j++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const x=cells[Math.floor(state/4294967296*cells.length)];
      sums[0][i]+=x[0];sums[1][i]+=x[1];
    }
    return sums;
  });
  return each(['general','under2000'],k=>{
    const list=k==='general'?bands:bands.slice(0,5);
    const n=byGroup[k].length;
    assert.equal(n,list.reduce((s,b)=>s+byGroup[b].length,0));
    return each(['constant','only'],control=>{
      const index=Number(control==='only'),sorted=new Float64Array(reps);
      for(const b of list)for(let i=0;i<reps;i++)sorted[i]+=draws[b][index][i];
      const tail=Math.floor(reps*.025);
      sorted.sort();
      assert(Number.isFinite(sorted[0])&&Number.isFinite(sorted[reps-1]));
      return {gain:mean(byGroup[k].map(r=>loss(r,control)-loss(r,'full'))),
        lower:sorted[tail]/n,upper:sorted[reps-1-tail]/n};
    });
  });
}

export function assess(general,extra,reps=5000){
  const grouped=groups(general);
  const main=each(Object.keys(grouped),k=>each([...methods,'matched'],m=>restricted(grouped[k],m)));
  const targeted=each(Object.keys(extra),k=>each(methods,m=>restricted(extra[k],m)));
  const effects=paired(grouped,reps);
  const failed=[];
  const gate=(ok,n)=>{if(!ok)failed.push(n);};
  for(const k of required){
    const {full,constant}=main[k];
    const {n,h}=full.shown.displayed;
    gate(n>=minimum(k,full.n),k+' insufficient shown');
    gate(n>0&&10*h>=7*n,k+' reliability');
    if(bands.includes(k))gate(full.brier-constant.brier<=.02,k+' Brier');
  }
  const {constant,only}=effects.general;
  gate(constant.gain>=.005&&constant.lower>0,'overall vs constant');
  gate(only.gain>0&&only.lower>0,'overall vs S only');
  return {main,targeted,effects,failed,developmentPass:!failed.length};
}

export function study({general,extra},done){
  assert(baseline({general,extra}).stop.open);
  const scores=Array(general.length),models=[],counts=[];
  for(let f=0;f<5;f++){
    const fit=examples(general,f,true),simple=examples(general,f,false);
    assert.deepEqual(fit.map(r=>r.ratingTarget),simple.map(r=>r.ratingTarget));
    assert(fit.length>=200);
    const model={constant:mean(fit.map(r=>r.ratingTarget/100)),
      only:fitWeighted(simple),full:fitWeighted(fit)};
    assert(model.only.names.length===1&&model.full.names.length===119);
    models.push(model);
    const saved=JSON.parse(JSON.stringify(model));
    let held=0;
    for(const [i,row] of general.entries())if(fold(i)===f){
      assert(!scores[i]);
      scores[i]=predict(model,row);
      assert.deepEqual(scores[i],predict(saved,row));
      held++;
    }
    assert(held&&held+fit.length===general.length);
    counts.push({f,fit:fit.length,held});
    done(counts.at(-1));
  }
  assert(!scores.includes(undefined));
  const matched=matchCount(scores);
  const decorate=({S,y},scores,matched)=>({S,y,scores,matched});
  const held=general.map((row,i)=>decorate(row,scores[i],matched[i]));
  const supplemental=each(Object.keys(extra),k=>extra[k].map(r=>{
    const values=models.map(model=>predict(model,r));
    return decorate(r,each(methods,m=>mean(values.map(p=>p[m]))));
  }));
  return {models,policy:{counts,...assess(held,supplemental)}};
}
