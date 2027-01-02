import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {losses} from '../E441-severe-recovery/severe.mjs';

const eps=1e-12;
const count=(rows,f)=>rows.reduce((s,v)=>s+Number(f(v)),0);
export function verdict(v){
  const pair=v.map(r=>decode(r.packed));
  const loss=losses([pair]).all[0];
  return {loss,top:pair.length===1,severe:loss>=.3-eps,material:loss>=.2-eps,small:loss<.1-eps};
}
export function decide(a,b){
  return {severe:a.severe&&b.severe,material:a.material&&b.material,
    top:a.top||b.top,small:a.small||b.small,sf19Only:a.severe&&!b.severe,sf18Only:!a.severe&&b.severe};
}
export function group(rows,seed=null){
  const stat=f=>count(rows,f);
  const hits=stat(x=>x.severe);
  const n=rows.length;
  const byPlayer=new Map();
  for(const x of rows){
    if(!byPlayer.has(x.id))byPlayer.set(x.id,[0,0]);
    const v=byPlayer.get(x.id);v[0]+=Number(x.severe);v[1]++;
  }
  const players=[...byPlayer.values()];
  let ci=null;
  if(seed!==null&&players.length>=40){
    const draws=new Float64Array(5000);
    for(let i=0;i<5000;i++){
      let total=0,h=0;
      for(let j=0;j<players.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const p=players[Math.floor(seed/2**32*players.length)];
        total+=p[1];h+=p[0];
      }
      draws[i]=h/total;
    }
    draws.sort();if(draws[124]<draws[4874])ci=[draws[124],draws[4874]];
  }
  const fields=['severe','material','small','top'];
  const tally=fn=>each(fields,k=>stat(x=>fn(x)[k]));
  return {n,players:players.length,...tally(x=>x),rate:n?hits/n:null,ci,
    sf19:tally(x=>x.sf19),sf18:tally(x=>x.sf18),
    sf19Only:stat(x=>x.sf19Only),sf18Only:stat(x=>x.sf18Only)};
}

export function report(cases,proof,prior){
  assert.equal(cases.length,proof.length);
  const rows=cases.map(({sample,band,id,pos,confirmed,long,exceptional,limited},i)=>{
    const sf19=verdict(proof[i].sf19),sf18=verdict(proof[i].sf18);
    return {sample,band,id,pos,confirmed,long,exceptional,limited,sf19,sf18,...decide(sf19,sf18)};
  });
  const samples=each(['cal','general','supplement'],key=>{
    let seed={cal:449,general:549,supplement:649}[key];
    return each(Object.keys(prior[key]),b=>{
      const part=rows.filter(v=>v.sample===key&&v.band===b);
      const old=prior[key][b];
      assert.equal(part.length,old.total.n);
      assert.equal(count(part,v=>v.confirmed),old.total.hits);
      const labels={confirmed:v=>v.confirmed,unconfirmed:v=>!v.confirmed,
        long:v=>v.long,limited:v=>v.limited,clean:v=>v.pos===0,other:v=>v.pos===1,
        exceptional:v=>v.exceptional};
      const cell=each(Object.keys(labels),k=>group(part.filter(labels[k]),k==='unconfirmed'?seed+1:null));
      const total=group(part,seed);seed+=2;
      for(const k of ['clean','other'])assert.equal(cell[k].n,old.pairs.all[k].n);
      return {total,...cell};
    });
  });
  const checks=each(['cal','general'],k=>{
    const a=samples[k],g=a.lower;
    const precise=s=>s.players>=40&&s.ci!==null&&s.ci[0]>=.75;
    return {retention:g.total.rate>=.85&&precise(g.total),unconfirmed:precise(g.unconfirmed),
      size:g.total.material>=.95*g.total.n,top:g.total.top===0,
      intermediate:['midLow','midHigh'].every(b=>a[b].total.rate>=.8&&a[b].other.severe>=a[b].clean.severe),
      direction:g.other.severe>g.clean.severe&&a.below.other.severe>=a.below.clean.severe};
  });
  return {n:rows.length,samples,checks,advance:Object.values(checks).every(c=>Object.values(c).every(Boolean))};
}
