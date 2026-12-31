import assert from 'node:assert/strict';
import {audit} from '../E322-weighted-histories/audit.mjs';

const grid=x=>50*Math.round(Math.max(0,Math.min(5000,x))/50);
const median=values=>values.slice().sort((a,b)=>a-b)[1];
const protectedBands=['general','under2000','midLow','midHigh','upper'];
const beginners=['below','lower'];
const positive=['under2000',...beginners];
const checked=[...beginners,'midLow','midHigh','upper'];
const harm=(a,b,y)=>b<a&&a<=y;

export function agreement(base,direct,residual,gaps=null){
  assert([base,direct,residual].every(Number.isFinite));
  if(gaps)assert(gaps.length===3&&gaps.every(Number.isFinite));
  const terms=[base-direct,base-residual];
  if(gaps)terms.push(median(gaps));
  return {down:Math.max(0,Math.min(...terms)),up:Math.max(0,-Math.max(...terms))};
}
export function variants(base,{down,up},threshold){
  assert([base,down,up,threshold].every(Number.isFinite));
  assert(down>=0&&up>=0&&threshold>=0&&!(up&&down));
  const safe=down>threshold?down:0;
  return {agree:base+up-down,lower:base-down,raise:base+up,gate:base+up-safe,cut:base-safe};
}
export function unsafe(base,next,y){
  return harm(base,next,y)||harm(grid(base),grid(next),grid(y));
}
export function limit(rows){
  assert(rows.length&&rows.every(r=>r.role==='cal'&&r.weight>=1&&
    [r.base,r.down,r.y].every(Number.isFinite)&&r.down>=0));
  return rows.reduce((t,{base,down,y})=>unsafe(base,base-down,y)?Math.max(down,t):t,0);
}

export function eligible(table,unit=null,confirm=false){
  const losses=protectedBands.filter(k=>table[k].gain.gain<0);
  const cuts=['general','below'].some(k=>table[k].raw.sampled.further||table[k].shown.sampled.further);
  const inactive=!table.general.raw.sampled.helped&&!table.general.raw.sampled.hurt;
  const missing=checked.filter(k=>table[k].n<(confirm?100:25));
  const beginnersMissed=beginners.filter(k=>!(table[k].gain.gain>0)||
    (unit&&table[k].gain.gain<.5*unit[k].gain.gain));
  const uncertain=confirm?positive.filter(k=>!(table[k].gain.lower>0)):[];
  return {losses,cuts,inactive,missing,beginnersMissed,uncertain,
    pass:!losses.length&&!cuts&&!inactive&&!missing.length&&!beginnersMissed.length&&!uncertain.length};
}

// Calibration diagnostic only. At a tied downward gap either include all
// players in the block or none. No labels enter prediction after locking T.
export function frontier(rows,unit=null){
  const threshold=limit(rows);
  const pool=rows.filter(r=>r.down>threshold).sort((a,b)=>b.down-a.down);
  const n=beginners.map((_,i)=>rows.filter(r=>r.y<1000&&Number(r.y>=800)===i).length);
  const oracle=[0,0];
  let prefixes=0,passed=0,best=null;
  for(let i=0;i<pool.length;i++){
    const {base,down,y}=pool[i];
    assert(!unsafe(base,base-down,y));
    if(y<1000)oracle[Number(y>=800)]+=Math.max(0,Math.abs(base-y)-Math.abs(base-down-y));
    if(pool[i+1]?.down===down)continue;
    prefixes++;
    const table=audit(rows.map(r=>({base:r.base,y:r.y,weight:r.weight,
      next:r.down>=down?r.base-r.down:r.base})));
    const check=eligible(table,unit);
    if(check.pass)passed++;
    if(check.losses.length||check.cuts||check.missing.length)continue;
    const gain=beginners.map(k=>table[k].gain.gain);
    const target=beginners.map(k=>unit?.[k].gain.gain??0);
    const retention=target.every(g=>g>0)?Math.min(...gain.map((g,j)=>g/target[j])):null;
    const score=retention??Math.min(...gain);
    if(!best||best.score<score)best={score,retention,gain,count:i+1};
  }
  return {threshold,proposed:rows.filter(r=>r.down>0).length,
    unsafe:rows.filter(r=>unsafe(r.base,r.base-r.down,r.y)).length,
    allowed:pool.length,prefixes,passed,best,
    maximum:oracle.map((v,i)=>n[i]?v/n[i]:null)};
}
