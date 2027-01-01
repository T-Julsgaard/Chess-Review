import assert from 'node:assert/strict';
import {report} from '../E357-strength-ranges/audit.mjs';
import {bands,learn,predict,oracle} from './grid.mjs';

export function capacity(rows){
  const cells=Object.fromEntries(bands.map(b=>[b,[]]));
  for(const {B,y} of rows){
    const k=[800,1000,1400,1800,2000].filter(c=>y>=c).length;
    cells[bands[k]].push(oracle(B,y));
  }
  return Object.fromEntries(bands.map(k=>{
    const a=cells[k],n=a.length;
    assert(n);
    const below=a.filter(r=>!r.possible&&r.below).length;
    const above=a.filter(r=>!r.possible&&!r.below).length;
    const hits=n-below-above;
    const minShown=Math.max(100,Math.ceil(n/2));
    return [k,{n,hits,below,above,allCeiling:hits/n,
      allViable:100*hits>=85*n,selectiveCeiling:n>=minShown?Math.min(1,hits/minShown):null}];
  }));
}

export function asGrid(range){
  const {B,lower,upper,shown}=range;
  assert(Number.isFinite(B)&&Number.isFinite(lower)&&Number.isFinite(upper));
  assert(lower%50===0&&upper%50===0&&lower<=B&&B<=upper&&shown===(upper-lower<=800));
  return {B,lo:lower,hi:upper,lower,upper,shown};
}

export function study(fit,cal,old,inverted){
  assert(fit.length===10445&&cal.length===2317&&old.length===cal.length&&inverted.length===cal.length);
  const {model,training}=learn(fit);
  assert.equal(training.general,10000);
  assert.deepEqual(training.counts.slice(0,4),[139,727,2903,4159]);
  assert.equal(training.counts[4]+training.counts[5],2517);
  const saved=JSON.parse(JSON.stringify(model));
  const scored=cal.map(({B,H},i)=>{
    const x={B,H};
    const candidate=predict(x,model.candidate),control=predict(x,model.control);
    assert.deepEqual(candidate,predict(x,saved.candidate));
    assert.deepEqual(control,predict(x,saved.control));
    return {candidate,control,prior:asGrid(old[i].candidate),
      pooled:asGrid(inverted[i].control),inverse:asGrid(inverted[i].candidate)};
  });
  const bounds=capacity(cal);
  const names=['control','prior','pooled','inverse'];
  const comparisons=Object.fromEntries(names.map(k=>[k,report(cal,
    scored.map(row=>({control:row[k],candidate:row.candidate})))]));
  const reference=comparisons.control;
  for(const k of names){
    const current=comparisons[k];
    for(const [b,r] of Object.entries(current.tables)){
      assert.deepEqual(r.candidate,reference.tables[b].candidate);
      assert.equal(r.candidate.weighted.availability,1);
      if(bands.includes(b))assert(r.candidate.sampled.raw.hits<=bounds[b].hits);
    }
  }
  const screen={coverage:reference.gates.candidate,
    utility:names.filter(k=>!comparisons[k].utility)};
  screen.pass=screen.coverage.pass&&!screen.utility.length;
  assert(!screen.pass&&bounds.below.n===45);
  return {model,results:{training,bounds,comparisons,screen}};
}
