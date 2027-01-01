import assert from 'node:assert/strict';
import {project,quantile} from '../E357-strength-ranges/ranges.mjs';
import {fold} from '../E344-persistent-errors/cells.mjs';

const boundaries=[-Infinity,800,1000,1400,1800,2000,Infinity];
const band=y=>boundaries.findIndex(v=>y<v)-1;

export function calibrate(rows){
  const cells=Array.from({length:6},()=>[]);
  for(const {H,y,weight} of rows){
    assert([H,y,weight].every(Number.isFinite)&&y>0&&y<2500&&weight>=1);
    cells[band(y)].push({value:Math.abs(H-y),w:weight});
  }
  for(const cell of cells){
    assert(cell.length>=9&&cell.every(v=>v.w===cell[0].w));
  }
  // With constant sampling weights within a band use integer ranks
  // to avoid a floating point mass comparison at a whole rank.
  const radii=cells.map(a=>a.map(v=>v.value).sort((a,b)=>a-b)[Math.ceil(9*(a.length+1)/10)-1]);
  return {counts:cells.map(a=>a.length),radii,pooled:quantile(cells.flat(),.9,true)};
}

export function invert({H,B},radii){
  assert(Number.isFinite(H)&&Number.isFinite(B));
  assert(radii.length===6&&radii.every(v=>Number.isFinite(v)&&v>=0));
  const pieces=[];
  for(const [j,q] of radii.entries()){
    const l=Math.max(boundaries[j],H-q),u=Math.min(boundaries[j+1],H+q);
    // The upper end of a rating band is open. Retain the closure
    // of every nonempty intersection before filling holes.
    if(l<=u&&l<boundaries[j+1])pieces.push([l,u]);
  }
  const first=pieces[0][0],last=pieces.at(-1)[1];
  assert(first<=H&&H<=last);
  const gap=pieces.reduce((s,[l],i)=>s+(i?l-pieces[i-1][1]:0),0);
  const interval=project(B,first,last);
  const extra=Math.max(0,first-B)+Math.max(0,B-last);
  return {interval,gap,extra};
}

export function rotation(rows,f){
  assert(Number.isInteger(f)&&f>=0&&f<5);
  const settings=calibrate(rows.filter((_,i)=>fold(i)!==f));
  const output=[];
  for(const [i,row] of rows.entries()){
    if(fold(i)!==f)continue;
    const {B,H}=row;
    const {interval,gap,extra}=invert({B,H},settings.radii);
    const {pooled}=settings;
    output.push({i,candidate:interval,control:project(B,H-pooled,H+pooled),gap,extra});
  }
  return {settings:{f,...settings},output};
}

export function compute(rows){
  const predictions=Array(rows.length),parts=[];
  for(let f=0;f<5;f++){
    const {settings,output}=rotation(rows,f);
    parts.push(settings);
    for(const {i,...r} of output){
      assert(!predictions[i]);
      predictions[i]=r;
    }
  }
  assert(!predictions.includes(undefined));
  const tally=field=>({
    count:predictions.filter(r=>r[field]>0).length,
    mean:predictions.reduce((s,r)=>s+r[field],0)/rows.length
  });
  return {parts,geometry:{gaps:tally('gap'),extensions:tally('extra')},
    values:predictions.map(({control,candidate})=>({control,candidate}))};
}
