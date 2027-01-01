import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {headers} from '../E340-peer-perfect/metrics.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {admit,assess,choose,digest,each,gap,get,insert,pick,remember,rootFor,schedule,token} from './choice.mjs';
import {compare,report,screen,soleLoss} from './metrics.mjs';
import {command,paired} from './proof.mjs';

const zero=u=>({bestmove:u,score:{cp:0,wdl:[0,1000,0]}});
const miss=u=>({bestmove:u,score:{cp:-400,wdl:[0,0,1000]}});
const outcome={slopePerPawn:.5};

test('severe evaluated against original choice, not SF18 best, on both scales',()=>{
  const best={bestmove:'a2a3',score:{mate:1}},a=zero('e2e4'),b=miss('d2d4');
  assert(gap(best,b).severe);assert(gap(a,b).severe);
  assert(!assess(best,miss('f2f4'),b,outcome).severe);
  assert(!gap(a,{score:{cp:-10,wdl:[0,0,1000]}}).severe);
  assert(!gap(a,{score:{cp:-500,wdl:[0,1000,0]}}).severe);
  assert(!assess(best,a,zero('a2a4'),outcome).near);
  assert(assess(a,a,zero('a2a4'),outcome).near);
  assert(!assess({bestmove:'e2e4',score:{mate:2}},{bestmove:'e2e4',score:{mate:2}},
    {bestmove:'d2d4',score:{mate:3}},outcome).near);
});

test('selection order is deterministic and missing control stays missing',()=>{
  const orig=zero('e2e4'),rows=[zero('g1f3'),miss('h2h4'),zero('c2c4'),miss('d2d3')];
  const chosen=pick(orig,orig,rows,outcome);
  assert.deepEqual(chosen,pick(orig,orig,[...rows].reverse(),outcome));
  assert.deepEqual(chosen,{miss:{move:'d2d3',count:2},near:{move:'c2c4',count:2}});
  assert.equal(pick(orig,orig,[miss('d2d4')],outcome).near.move,null);
  assert.throws(()=>pick(orig,orig,[orig],outcome));
});

test('focal prefix excludes the branch move and suffix, full histories cannot be conflated',()=>{
  const moves=['e2e4','e7e5','g1f3','b8c6','f1c4'];
  const line={moves,rows:moves.map(u=>[zero(u)])};
  const {root,n}=rootFor(Chess,line,'b',2);
  assert.equal(n,2);assert.equal(root.original,'b8c6');
  assert.deepEqual(root.history,moves.slice(0,3));assert.equal(root.prefix.length,3);
  assert(root.legal.includes('g8f6'));assert.equal(rootFor(Chess,line,'w').root,null);
  const map=new Map();
  insert(map,root,0);insert(map,root,1);
  assert.deepEqual(map.get(root.key).scenarios,[0,1]);
  assert.throws(()=>insert(map,{...root,color:'w'},2));
  assert.notEqual(token('nodes19',20000,root.history,null),token('nodes19',20000,root.history,'b8c6'));
});

test('schedule reuses only an exact reviewer, history and budget',()=>{
  const cache=new Map(),history=[],r={history,original:'e2e4',legal:['d2d4','e2e4','g1f3']};
  const put=(n,move,row)=>remember(cache,token(n,20000,history,move),row);
  put('nodes18',null,zero('g1f3'));put('nodes19',null,zero('e2e4'));put('nodes18','e2e4',zero('e2e4'));
  const {jobs,reused}=schedule('screen',[r],cache);
  assert.equal(jobs.length,1);assert.equal(reused,1);
  const job=jobs[0],rawInfo='info depth 9 score cp -400 wdl 0 0 1000 nodes 20000 pv d2d4';
  const hit={...miss('d2d4'),restricted:'d2d4',pv:'d2d4',elapsedMs:1,nodes:20000,depth:9,rawInfo,finalSearchInfo:rawInfo};
  assert.throws(()=>admit(job,{...hit,restricted:null},r,cache));
  admit(job,hit,r,cache);
  assert.throws(()=>admit(job,hit,r,cache));
  assert.throws(()=>put('nodes18','d2d4',zero('d2d4')));
  const selected=choose([r],cache,outcome);
  assert.equal(schedule('review',selected,cache).jobs.length,2);
  assert.equal(schedule('deep18',selected,cache).jobs.length,3);
  const deepInfo=rawInfo.replace('20000','160000');
  remember(cache,token('nodes18',160000,[],'d2d4'),
    {...hit,nodes:160000,rawInfo:deepInfo,finalSearchInfo:deepInfo});
  assert.equal(schedule('deep18',selected,cache).reused,1);
  assert.throws(()=>get(cache,r,'nodes19','d2d4',160000));
});

test('single final loss has the exact RMS and arithmetic responses, including zero weight',()=>{
  const rows=Array.from({length:19},()=>({quality:100,eligible:true,bestExpected:.5,top:true}));
  for(const bestExpected of [0,.025,.5]){
    const all=[...rows,{quality:40,eligible:true,bestExpected,top:false}];
    const x=soleLoss(all),y=qualities(all);
    assert.equal(x.fresh,y.fresh);
    assert(Math.abs(x.rms-y.rms)<1e-10);
    if(bestExpected)assert(x.rms<x.fresh);else assert.equal(x.rms,100);
  }
  assert.throws(()=>soleLoss([{...rows[0],quality:90},rows[0]]));
});

test('direction is original minus alternative, with explicit rounding and percentile ties',()=>{
  const a={quality:100,percentile:.99,before:2300,raw:1900,shown:1900};
  const x=compare([[a,{...a,quality:98}],[a,{...a,raw:1899}],[a,{...a,raw:1700,shown:1700}],
    [a,{...a,raw:1950,shown:1950}]]);
  assert.equal(x.grid.decrease,1);assert.equal(x.grid.increase,1);
  assert.equal(x.ties.grid,1);assert.equal(x.ties.percentile,1);
});

function line(i){
  function values(shown){
    return {top:shown===1900?20:19,shipped:shown,direct:shown,algebra:{d:1900-shown},
      results:each(headers,()=>({fallback:null,...each(['current','fresh','rms'],
        ()=>({quality:100,percentile:.99,before:shown,raw:shown,shown}))}))};
  }
  const scores={original:values(1900),near:values(1850),miss:values(1500)};
  const flags=each(['miss','near'],()=>({common:true,deep18:true,deep19:true,
    ...each(['a','b','u','v'],()=>({wdl:.3,curve:.3}))}));
  return {key:digest(i),scenarios:i?[i]:[0,23],counts:{miss:1,near:1},scores,flags};
}

test('repeated roots are reported apart, unsupported and sparse evidence cannot pass',()=>{
  const rows=Array.from({length:23},(_,i)=>line(i));
  const result=report(rows,[]);
  assert.equal(result.distinct.rows,23);assert.equal(result.scenarios.rows,24);
  assert.equal(result.screen.decision,'pass');
  assert.equal(screen(result.distinct,1).decision,'unresolved');
  for(const r of rows.slice(0,6))r.scores.miss.results[1500].rms.shown=1900;
  assert.equal(report(rows,[]).screen.decision,'failed');
  rows[1].scores.miss.results[600].current=null;
  assert.equal(report(rows,[]).screen.decision,'unresolved');
  for(const r of rows.slice(5))r.flags.near.common=false;
  assert.equal(report(rows,[]).screen.checks.nearSeparation,null);
});

test('paired proof binds the selected branches and collection to the revision',()=>{
  const revision='b'.repeat(40);
  function output(stage,changes={}){
    const receipt=Buffer.from(json({purpose:'train'})),results=Buffer.from(json({synthetic:true}));
    const run=Buffer.from(json({revision,stage,binding:{revision},command:command(stage,revision),
      evidence:hash('rows'),selection:hash('moves'),inventory:hash('archive'),
      receipt:hash(receipt),result:hash(results),...changes}));
    return {run,receipt,results};
  }
  const a=output('main'),b=output('replay');
  assert.equal(paired(a,b,revision).result,hash(b.results));
  assert.throws(()=>paired(a,output('replay',{selection:hash('later')}),revision));
  assert.throws(()=>paired(a,{...b,results:Buffer.from('{}')},revision));
});
