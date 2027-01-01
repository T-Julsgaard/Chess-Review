import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {balanced,select} from '../E355-peer-transfer/contrasts.mjs';

export const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
export const criteria=['wdl','curve','legal'];
export const methods=['rms','fiveSoft','fresh','shipped'];
export const plain=['wdlMean','wdlRms','curveMean','curveRms','qualityMean','qualityRms'];
export const eps=1e-12;
const scales={wdl:engineExpectedPoints,curve:s=>expectedPoints(s,{slopePerPawn:.5})};
const alias={wdl:'main',curve:'curve',legal:'legal'};
const direction=v=>Math.abs(v)<=eps?0:Math.sign(v);

function evidence(rows,k){
  assert(rows.length===1||rows.length===2);
  const fn=scales[k],best=fn(rows[0].score),played=fn(rows.at(-1).score);
  const loss=Math.max(0,best-played),opportunity=best>=.1-eps;
  assert(loss>=0&&loss<=1);
  return {loss,opportunity,incident:opportunity&&loss>=.1-eps};
}
export function cross(pairs){
  const out={opportunity:[0,0,0,0],incident:[0,0,0,0]};
  for(const rows of pairs){
    const w=evidence(rows,'wdl'),c=evidence(rows,'curve');
    for(const k of Object.keys(out))out[k][Number(w[k])+2*Number(c[k])]++;
  }
  return out;
}

export function scores(pairs,moves){
  assert.equal(pairs.length,moves.length);
  assert(moves.length>=10);
  const x={};
  for(const k of Object.keys(scales)){
    let sum=0,squares=0;
    for(const [i,pair] of pairs.entries()){
      const {loss}=evidence(pair,k);
      if(k==='wdl')assert.equal(loss,moves[i].loss);
      sum+=loss;
      squares+=loss*loss;
    }
    x[k+'Mean']=-sum/pairs.length;
    x[k+'Rms']=-Math.sqrt(squares/pairs.length);
  }
  const q=qualities(moves);
  if(!q)return null;
  x.qualityMean=q.fresh;
  x.qualityRms=q.rms;
  assert(plain.every(k=>Number.isFinite(x[k])));
  return x;
}

// Positive always means the chronologically first game was cleaner.
export function judge(a,b,k){
  assert(criteria.includes(k));
  const engine=k!=='legal';
  const x=engine?a[k]:a.tactics,y=engine?b[k]:b.tactics;
  if(engine&&Math.min(x.opportunities,y.opportunities)<10)return {status:'thin',dir:0,loose:0};
  assert([x.rate,y.rate].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  const gap=y.rate-x.rate,loose=direction(gap);
  const status=engine&&!balanced(a,b,k)?'imbalance':!loose?'tied':Math.abs(gap)<.05-eps?'weak':'ok';
  return {status,dir:status==='ok'?loose:0,loose};
}

const modes={actual:['actual','shown'],fixed:['fixed','shown'],raw:['actual','raw'],fixedRaw:['fixed','raw']};
function prediction(a,b){
  const out={};
  for(const [key,[mode,kind]] of Object.entries(modes)){
    for(const k of methods){
      const d=a[mode][kind][k]-b[mode][kind][k];
      assert(Number.isFinite(d));
      out[key+'_'+k]=Math.sign(d);
    }
  }
  for(const k of plain){
    const d=a.simple[k]-b.simple[k];
    assert(Number.isFinite(d));
    out[k]=direction(d);
  }
  return out;
}

export function prepare({chosen,games,y,sample},id){
  assert.deepEqual(chosen,select(games));
  assert(Number.isInteger(y)&&y>0&&y<2500);
  const pairs=[],native={};
  for(const [i,j] of [[0,1],[0,2],[1,2]]){
    const a=games[i],b=games[j];
    const label=each(criteria,k=>judge(a,b,k));
    const actual=!!(a.actual&&b.actual),fixed=!!(a.fixed&&b.fixed);
    const supported=actual&&fixed;
    const pair={id,i,j,label,actual,fixed,supported,selected:{},
      transfer:each(['wdl','curve'],k=>judge(a.other,b.other,k)),
      same:a.result===b.result,quiet:!a.wdl.severe&&!b.wdl.severe,
      pred:supported?prediction(a,b):null};
    for(const k of criteria){
      const c=chosen[alias[k]];
      const yes=!!c&&c.includes(i)&&c.includes(j);
      if(yes){
        assert.equal(label[k].dir,c[0]===i?1:-1);
        assert(!native[k]);
        native[k]=pair;
      }
      pair.selected[k]=yes;
    }
    pairs.push(pair);
  }
  for(const k of criteria)assert.equal(!!native[k],pairs.some(r=>r.label[k].dir!==0));
  return {id,y,sample,pairs,native,roots:games.map(g=>{
    assert.equal(g.n,g.other.n);
    for(const [key,field] of [['opportunity','opportunities'],['incident','incidents']]){
      const [neither,w,c,both]=g.cross[key];
      assert.equal(neither+w+c+both,g.n);
      assert.equal(w+both,g.wdl[field]);assert.equal(c+both,g.curve[field]);
    }
    return g.cross;
  })};
}
