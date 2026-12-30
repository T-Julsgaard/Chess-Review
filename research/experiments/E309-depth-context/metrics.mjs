import assert from 'node:assert/strict';
import {contextualRating,ratingGameQuality,movesOnlyRating,publicGameAccuracy} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {identify} from '../E302-zero-opportunity/metrics.mjs';

export function change(moves,engine,rating,cal,main,fixed){
  assert(moves.length>=10&&moves.length===fixed.length);
  const primary=engine==='sf18',x=identify(moves),flag=identify(fixed).warn;
  const quality=main.moves.filter(m=>m.eligible);
  assert.equal(quality.length,moves.length);
  for(const [i,m] of quality.entries()){
    assert.equal(m.ply,moves[i].ply);assert.equal(m.ply,fixed[i].ply);
  }
  function context(n){
    const q=primary?publicGameAccuracy(quality.slice(0,n)):ratingGameQuality(moves.slice(0,n));
    return contextualRating(rating,q,n,primary?cal.context.model:cal.context.sf19.model);
  }
  const current=context(x.n);
  assert.equal(current.adjusted,main.ratingMethod==='context');
  if(!current.adjusted)return {supported:false};
  assert.equal(current.rating,main.rating);
  const out={supported:true,estimate:display(current.rating),warn:x.warn,flag};
  if(!x.warn)return out;
  out.early=x.cut<10;
  if(out.early)return out;
  const before=context(x.cut);
  assert(before.adjusted);
  out.rise=out.estimate-display(before.rating);
  out.crossed=display(before.rating)<=display(rating)&&out.estimate>display(rating);
  out.loss=primary?quality.slice(x.cut).some(m=>m.quality<100):moves.slice(x.cut).some(m=>m.loss>0);
  if(!primary)assert(!out.loss);
  const other=a=>display(movesOnlyRating(a,cal.movesOnly[engine].model));
  const prefix=other(fixed.slice(0,x.cut)),full=other(fixed);
  assert(Number.isFinite(prefix)&&Number.isFinite(full));
  out.moves=full-prefix;
  return out;
}
const count=(rows,p)=>rows.filter(p).length;
const games=rows=>new Set(rows.map(r=>r.game)).size;
function spread(values){
  assert(values.every(Number.isFinite));
  const a=values.slice().sort((x,y)=>x-y),n=a.length;
  return {up100:count(a,v=>v>=100),up:count(a,v=>v>0),same:count(a,v=>v===0),down:count(a,v=>v<0),
    median:n?(a[Math.floor(n/2)]+a[Math.floor((n-1)/2)])/2:null};
}
export function summary(data,e){
  const rows=data.filter(x=>x[e].supported);
  const a=rows.filter(x=>x[e].warn&&!x[e].early);
  return {sides:data.length,supported:rows.length,games:games(rows),
    sameBand:count(rows,x=>display(x.rating)===x[e].estimate),
    strict:count(rows,x=>x[e].warn),fixed:count(rows,x=>x[e].flag),
    onlyPrimary:count(rows,x=>x[e].warn&&!x[e].flag),onlyFixed:count(rows,x=>!x[e].warn&&x[e].flag),
    eligible:a.length,eligibleGames:games(a),crossed:count(a,x=>x[e].crossed),
    positiveLoss:count(a,x=>x[e].loss),wins:count(a,x=>x.result===1),draws:count(a,x=>x.result===.5),
    peer:spread(a.map(x=>x[e].rise)),moves:spread(a.map(x=>x[e].moves))};
}
export function decision(x){
  const failures=[];
  if(x.eligible<100)failures.push('sample');
  if(!x.eligible||10*x.peer.up100<9*x.eligible)failures.push('up100');
  if(!x.eligible||x.peer.median<150)failures.push('median');
  if(!x.eligible||5*x.crossed<x.eligible)failures.push('crossed');
  return {pass:failures.length===0,failures};
}
