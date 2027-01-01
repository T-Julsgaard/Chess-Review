import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {opened,decide} from '../E382-full-reviews/policy.js';
import {extended} from './policy.mjs';
import {arms,program} from './source.mjs';
import {trial,verify} from './study.mjs';

test('all generated scripts parse and retain live settings, save and verification sites',()=>{
  for(const arm of arms){
    const src=program(arm);
    new Script(src);
    for(const text of ['function setEngineSetting(','function rememberAnnotationSearch(',
      "saveToLibrary('annotation')","saveToLibrary('flush')","saveToLibrary('lines')","saveToLibrary('mode')",
      'function persistReviewSnapshot(','function retryReviewSaves(','canRestoreAnalysis(saved);'])
      assert.equal(src.split(text).length,2,text);
    assert.equal(src.includes('extended(snapshot.context,'),arm==='upgrade');
  }
});

function fixture(){
  const build='sf19lite',fen=new Chess().fen(),depth=16,key='synthetic';
  const lines=['e2e4','d2d4','b1c3'].map((pv,i)=>({pv,depth,multipv:i+1,bound:'exact',score:{cp:60-i}}));
  const tag={build,name:'Stockfish 19 synthetic'};
  const extra=count=>({key,count,result:{bestmove:'e2e4',score:{cp:60},verificationBuild:tag,lines:lines.slice(0,count)}});
  const record={pgn:'1. e4',engineBuild:build,bests:[{calibration:{build},annotationSearch:extra(2)},{}],
    evals:[{cp:1},{cp:2}],settingsKey:'synthetic'};
  const proposal=structuredClone(record);
  proposal.bests[0].annotationSearch=structuredClone(extra(3));
  const args=[opened('id',record),record,{pgn:record.pgn},'id',proposal,'flush',false];
  return {args,record,proposal,context:[{key,build,fen,depth}]};
}

test('only a compatible additional third line may extend the immutable pair',()=>{
  const {args,context}=fixture();
  const before=structuredClone(args);
  assert.equal(decide(...args),'changed');
  assert.equal(extended(context,...args),'allow');
  assert.deepEqual(args,before);
  for(const change of [
    a=>a.count=2,a=>a.key='other',a=>delete a.result.verificationBuild,
    a=>a.result.verificationBuild.name='Stockfish 18',a=>a.result.verificationBuild.build='nnue',
    a=>a.result.lines[1].score.cp--,a=>a.result.lines.pop(),a=>a.result.lines[2]=null,
    a=>a.result.lines[2].bound='upper',a=>a.result.lines[2].pv='e2e4',a=>a.result.lines[2].pv='a1a8',
    a=>a.result.lines[2].depth--,a=>a.result.lines[2].multipv=2,a=>a.result.lines[2].score={mate:0},
    a=>a.result.lines[2].score={mate:2,cp:2},a=>a.result.lines[2].score={cp:Infinity}
  ]){
    const modified=structuredClone(args);
    change(modified[4].bests[0].annotationSearch);
    assert.equal(extended(context,...modified),'changed',String(change));
  }
});

test('reject stale base, contradictory context, nonverification intents and loss of evidence',()=>{
  const {args,context}=fixture();
  for(const change of [
    a=>a[0].archive=true,a=>a[1].settingsKey='other',a=>a[2].pgn='other',a=>a[3]='other',
    a=>a[4].evals[0].cp++,a=>a[4].settingsKey='other',a=>a[4].engineBuild='nnue',
    a=>delete a[4].bests[0].annotationSearch,
    ...['lines','mode','import','primary'].map(kind=>a=>a[5]=kind)
  ]){
    const modified=structuredClone(args);
    change(modified);
    assert.equal(extended(context,...modified),'changed',String(change));
  }
  for(const patch of [{key:'other'},{build:'nnue'},{depth:17},{fen:'invalid'}])
    assert.equal(extended([{...context[0],...patch}],...args),'changed');
  const [base,row,prev,id,proposal]=args;
  assert.equal(extended(context,base,row,prev,id,proposal,'annotation'),'allow');
  assert.equal(extended(context,opened(id,proposal),proposal,prev,id,row,'flush'),'changed');
});

test('positive synthetic wiring, replay and tamper controls',async()=>{
  const t=await trial('upgrade','compatible');
  assert.equal(verify(t).repeatedDecisions,0);
  for(const change of [s=>s[2].pending++,s=>s[3].searches.push(1),s=>s[2].primary='other',
    s=>s[1].actions.pop(),s=>s[2].pairs='other',s=>s.at(-1).storedMode='moves']){
    const bad=structuredClone(t);
    change(bad.steps);
    assert.throws(()=>verify(bad));
  }
});
