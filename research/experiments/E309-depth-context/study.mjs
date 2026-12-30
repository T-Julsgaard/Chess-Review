import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed,decode} from '../E282-rating-models/compact.mjs';
import {begin} from '../E282-rating-models/sample.mjs';
import {queue,digest} from '../E282-rating-models/evidence.mjs';
import {ledger,study as prior} from '../E282-rating-models/panel.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {observe} from '../E302-zero-opportunity/metrics.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {calibratedReview,ratingSearchPlan,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {change,summary,decision} from './metrics.mjs';

const stage=process.argv[2],study='research/experiments/E309-depth-context';
assert(['train','replay'].includes(stage));
const {base,meta,calibration:cal}=await begin('train');
const {Chess,receipt}=base;
const code=await fingerprints([study+'/metrics.mjs',study+'/study.mjs',study+'/plan.md',
  prior+'/display.json','lib/variant.js','lib/chess.js','lib/calibrated-search.js',
  'research/experiments/E294-decisive-mistakes/legal.mjs','research/experiments/E302-zero-opportunity/metrics.mjs',
  'research/experiments/E285-engine-performance/performance.mjs',
  'research/experiments/E283-performance-review/candidate.mjs']);
committed(code,meta.revision);
const parent=await read(prior+'/display.json');
assert.equal(parent.receipt,meta.receipt);
assert.equal(parent.observations,meta.observations);
const inventory=await read(ledger+'/observations.json');
assert.equal(hash(json(inventory)),meta.observations);

async function load(kind,role){
  assert(['validation','train'].includes(role));
  const path=ledger+'/'+kind+'-'+role+'.json.gz';
  const file=inventory.files[path];
  assert.equal(parent.inputs[path],file.sha256);
  const a=JSON.parse(base.verifyArtifact(await readFile(path),file,path));
  meta.inputs[path]=file.sha256;
  const games=queue(base.games,kind).filter(g=>g.split===role);
  assert.equal(a.length,games.length);
  const map=new Map();
  for(const [i,g] of games.entries()){
    assert.equal(a[i][0],digest(g));
    assert.equal(a[i][1].length,g.moves.length);
    if(g.depth)map.set(g.id,a[i][1]);
  }
  return map;
}

function rebuild(g,packed){
  const board=new Chess(),positions=[{fen:board.fen()}],indices={w:[],b:[]};
  const players=Object.fromEntries(g.players.map(p=>[p.color,{rating:p.rating}]));
  const scores={depth18:[],nodes19:[],nodes18:[]};
  for(const [i,move] of g.moves.entries()){
    const color=board.turn(),moves=board._moves(),legal=moves.map(uci),j=legal.indexOf(move);
    assert(j>=0);
    if(legal.length>1)indices[color].push({ply:i,legal:legal.length});
    for(const k of Object.keys(scores)){
      const a=packed[k][i].map(decode);
      assert(legal.includes(a[0].bestmove)&&a.at(-1).bestmove===move);
      assert.equal(a.length,a[0].bestmove===move?1:2);
      scores[k].push({bestmove:a[0].bestmove,score:a[0].score,playedScore:a.at(-1).score});
    }
    board._makeMove(moves[j]);
    positions.push({color,fen:board.fen(),from:move.slice(0,2),to:move.slice(2,4),promotion:move.slice(4)});
  }
  const main={};
  for(const e of ['sf18','sf19']){
    const sf19=e==='sf19',build=sf19?'sf19lite':'nnue';
    const plan=ratingSearchPlan(positions,players,'context',cal,build);
    const roots=(sf19?scores.nodes19:scores.depth18).map((root,i)=>{
      const x={...root,calibration:{version:cal.version,build,nodes:sf19?20000:null,
        contextVersion:sf19?cal.context.sf19.candidateVersion:null,qualityVersion:sf19?null:cal.quality.candidateVersion}};
      if(plan[positions[i+1].color]){
        const fixed=sf19?root:scores.nodes18[i];
        x.ratingEvidence={candidateVersion:cal.movesOnly[e].candidateVersion,best:fixed.score,
          played:fixed.playedScore,bestmove:fixed.bestmove};
      }
      return x;
    });
    assert(scoringEvidenceComplete(roots,g.moves.length,cal));
    assert(ratingEvidenceComplete(positions,roots,players,'context',cal));
    main[e]=calibratedReview(positions,roots,cal,players,'context');
  }
  return g.players.map(({color,rating})=>{
    const row={game:g.id,role:g.split,rating,result:g.result==='1/2-1/2'?.5:Number(g.result===(color==='w'?'1-0':'0-1'))};
    const moves=k=>observe(packed[k],indices[color],g.moves);
    assert.equal(indices[color].length,g.decisionCounts[color]);
    assert(Number.isFinite(main.sf18[color].rating));
    row.current=display(main.sf18[color].rating);
    row.sf18=change(moves('depth18'),'sf18',rating,cal,main.sf18[color],moves('nodes18'));
    const sf19=moves('nodes19');
    row.sf19=change(sf19,'sf19',rating,cal,main.sf19[color],sf19);
    return row;
  });
}
const rows=[];
for(const role of ['train','validation']){
  const maps={};
  for(const kind of ['depth18','nodes18','nodes19'])maps[kind]=await load(kind,role);
  for(const g of base.games.filter(g=>g.depth&&g.split===role)){
    const packed=Object.fromEntries(Object.entries(maps).map(([k,map])=>[k,map.get(g.id)]));
    rows.push(...rebuild(g,packed));
  }
  console.log('Verified',role,rows.length);
}
const validation=rows.filter(x=>x.role==='validation');
const anchor=parent.results.sf18.all.current;
assert.equal(validation.length,anchor.sides);assert.equal(validation.length,676);
assert.equal(validation.filter(r=>r.current===display(r.rating)).length,anchor.sameBand);
assert.equal(anchor.sameBand,38);
assert.equal(validation.filter(r=>r.current===r.rating).length,anchor.exactHeader);
assert.equal(validation.filter(r=>r.current<display(r.rating)).length,anchor.below);
assert.equal(validation.filter(r=>r.current>display(r.rating)).length,anchor.above);
const a=rows.filter(r=>r.rating<2500);
const samples={all:a,train:a.filter(r=>r.role==='train'),validation:a.filter(r=>r.role==='validation'),
  beginner:a.filter(r=>r.rating<1000),intermediate:a.filter(r=>r.rating>=1000&&r.rating<1800),high:a.filter(r=>r.rating>=1800)};
const results={depthGames:rows.length/2,validation:anchor,groups:{}};
for(const [k,s] of Object.entries(samples))results.groups[k]={sf18:summary(s,'sf18'),sf19:summary(s,'sf19')};
results.decision=decision(results.groups.all.sf18);
const binding={...meta.code,...code};
assert.deepEqual(binding,await fingerprints(Object.keys(binding)));
const run={...meta,stage,seed:null,command:'node '+study+'/study.mjs '+stage,role:'development depth audit',
  code:binding,durationMs:Date.now()-meta.start,result:hash(json(results))};
const out='research/runs/E309/'+stage+'-'+meta.start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run,results,receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,run.result,run.durationMs);
