import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {hash,json,head,read,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {committed,decode} from '../E282-rating-models/compact.mjs';
import {evidence} from '../E282-rating-models/features.mjs';
import {ledger,pinned} from '../E284-high-ratings/source.mjs';
import {openPanel} from '../E284-high-ratings/panel.mjs';
import {study as prior,names,cases,verifyLine} from '../E285-engine-performance/lines.mjs';
import {card,summarize} from '../E285-engine-performance/performance.mjs';

export const study='research/experiments/E286-deeper-review';
export const severe=x=>x.loss>.10+1e-12;
export function select(decisions){
  const {supported,n,near}=summarize(decisions);
  const items=decisions.map((_,i)=>i).filter(i=>severe(decisions[i]));
  return supported&&5*near>=4*n&&items.length<=3?items:[];
}
export async function sample(purpose){
  const revision=head(),files=[study+'/plan.md',study+'/sample.mjs',prior+'/evaluate.json',
    prior+'/observations.json',ledger+'/scores.json',...collectorFiles,
    'research/experiments/E282-rating-models/runner.mjs'];
  const run=await read(prior+'/evaluate.json');
  const code=await fingerprints([...new Set([...files,...Object.keys(run.code)])]);committed(code,revision);
  assert.deepEqual(run.code,await fingerprints(Object.keys(run.code)));
  committed(run.code,run.revision);
  const inv=await read(prior+'/observations.json'),six=await read(ledger+'/scores.json');
  const fixed=await configs();
  for(const obs of [inv,six]){
    assert.equal(digest(obs.binding),obs.id);
    assert.deepEqual(fixed,obs.binding.protocols);
    assert.deepEqual(obs.binding.code,await fingerprints(Object.keys(obs.binding.code)));
    committed(obs.binding.code,obs.session.revision);
  }
  assert.equal(hash(json(inv)),run.collection);
  assert.equal(inv.binding.parents.at(-1),hash(json(six)));
  const {data,roster,manifest,verifyArtifact}=await openPanel(purpose,['test']);
  assert.equal(hash(json(manifest)),run.dataset);
  assert.equal(six.binding.dataset,run.dataset);
  assert.equal(hash(json({...data.receipt,purpose:'train'})),run.receipt);
  const {Chess}=await import(pinned('lib/chess.js'));
  const prev=await read('research/experiments/E283-performance-review/train.json');
  const calibration=await read('data/calibration.json');
  assert.deepEqual(prev.code,await fingerprints(Object.keys(prev.code)));
  committed(prev.code,prev.revision);
  const outcome=calibration.quality.outcome;
  async function load(file,entry){
    assert.equal(run.artifacts[file],entry.sha256);
    return JSON.parse(verifyArtifact(await readFile(file),entry,file));
  }
  const lines=await load(prior+'/lines.json.gz',inv.artifact);
  const protocols={},groups={},queries={},jobs={};
  for(const n of names){
    const path=fixed[n].path,config=await engineConfig(path,{kind:'nodes',value:160000});
    protocols[n]={path,config,digest:digest(config)};
    const list=groups[n]=[],map=new Map();
    let controls=0;
    function add(kind,color,id,moves,rows,pairs,stratum,rating){
      const {decisions,result}=card(rows,pairs,outcome);
      const picks=select(decisions);
      const targets=[];
      function include(j,control){
        const ply=rows[j].ply-1,history=moves.slice(0,ply),played=moves[ply];
        // Deduplicate unrestricted roots, retaining all required played moves.
        const key=digest(history);
        if(!map.has(key))map.set(key,{history,played:[]});
        const query=map.get(key);
        assert.deepEqual(query.history,history);
        if(!query.played.includes(played))query.played.push(played);
        targets.push({key,played,j,control});
      }
      for(const j of picks)include(j,false);
      if(kind==='human'&&stratum==='ordinary'&&controls<40&&5*result.near<4*result.n){
        const j=decisions.findIndex(d=>d.loss===result.worst);
        if(severe(decisions[j])){include(j,true);controls++}
      }
      list.push({kind,color,id,stratum,rating,decisions,targets});
    }
    for(const {signature,moves,rows} of lines.filter(l=>l.signature.n===n)){
      const {i,source}=signature,color=cases[i].color;
      assert.equal(signature.id,inv.id);verifyLine(Chess,{moves,rows},i,n===source);
      const sides=evidence(Chess,moves,null,'180+0',rows,calibration.quality);
      add(n===source?'self':'cross',color,i,moves,sides[color],rows);
    }
    assert.equal(list.length,48);
    const file=ledger+'/'+n+'.json.gz',scores=await load(file,six.files[file]);
    assert.equal(scores.length,roster.test.length);
    for(const [i,g] of roster.test.entries()){
      assert.equal(scores[i][0],digest(g));
      const pairs=scores[i][1].map(p=>p.map(decode));
      const sides=evidence(Chess,g.moves,g.clock,g.timeControl,pairs,calibration.quality);
      for(const {color,rating} of g.players)add('human',color,i,g.moves,sides[color],pairs,g.stratum,rating);
    }
    assert.equal(controls,40);
    queries[n]=[...map.values()];
    jobs[n]=digest(queries[n]);
  }
  return {code,revision,Chess,outcome,groups,queries,receipt:data.receipt,verifyArtifact,
    binding:{code,protocols,jobs,prior:hash(json(run)),seed:285,receipt:manifest.admission,workers:12}};
}
