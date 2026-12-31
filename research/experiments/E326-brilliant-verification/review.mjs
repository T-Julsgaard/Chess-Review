import assert from 'node:assert/strict';
import {app,loadGame} from '../../../tests/helpers/app.mjs';
import {makePgn} from './cases.mjs';
import {score,verify} from './engine.mjs';

const arms=['base','candidate'];
const numerical=state=>JSON.stringify({
  pairs:state.bests.slice(0,-1).map(({bestmove,score,playedScore,lines,ratingEvidence})=>
    ({bestmove,score,playedScore,lines,ratingEvidence})),calibrated:state.calibrated,accuracy:state.acc
});

function application(cleanups,candidate) {
  const a=app({after:f=>cleanups.push(f)});
  a.run('CALIB=__publicCalibration; BOOK={}');
  for(const name of ['paintBoard','renderBestArrow','renderReview','renderStats','renderGraph',
    'renderMoves','saveToLibrary']) a.replace(name,()=>{});
  if(candidate) {
    const original=a.run('couldBeSaved.toString()');
    const shortcut='if (!chess.attackers(square, _opp(color)).length && legal.some(m => m.from !== square))';
    assert.equal(original.split(shortcut).length,2);
    const code=original.replace(shortcut,shortcut.replace('if (','if (!chess.isCheck() && '));
    a.run('couldBeSaved = ('+code+')');
    assert.equal(a.run('couldBeSaved.toString()'),code);
  }
  return a;
}

function prepare(a,item) {
  const s=loadGame(a,makePgn(item));
  s.activeEngineBuild='sf19lite';
  Object.assign(s.settings,{enginePath:'sf19lite',engineDepth:16,engineHash:16,engineSkill:20,classifyLines:1});
  assert.equal(s.total,item.moves.length);
  assert.equal(s.positions[0].fen,item.initial);
  assert.equal(s.positions[s.total-1].fen,item.fen??item.initial);
  const inputs=item.moves.map((played,i)=>{
    const p=s.positions[i+1];
    assert.equal(p.from+p.to+(p.promotion||''),played);
    const history=structuredClone(a.call('searchHistory',s.positions,i));
    assert.deepEqual(history,{initialFen:item.initial,moves:item.moves.slice(0,i)});
    return {fen:s.positions[i].fen,played,history};
  });
  return {a,s,inputs};
}

export function evidence(a,s) {
  const i=s.total,root=s.bests[i-1];
  const pair=s.annotationEvidence[i];
  assert(pair.paired);
  const before=a.call('annotationPoints',pair.best,i,s),after=a.call('annotationPoints',pair.played,i,s);
  assert(Number.isFinite(before)&&Number.isFinite(after));
  const drop=Math.max(0,before-after);
  const {minAfterPawns,clearlyWinningPawns}=a.run('BRILLIANT_POLICY');
  const standard=a.call('getStandardRating',drop);
  const top=root.bestmove===s.positions[i].from+s.positions[i].to+(s.positions[i].promotion||'');
  return {top,drop,standard,
    decisive:pair.best.mate>0||pair.best.cp>=100*clearlyWinningPawns,
    belowFloor:pair.played.mate!=null?pair.played.mate<=0:pair.played.cp<100*minAfterPawns,
    mateNotKept:pair.best.mate>0&&!(pair.played.mate>0&&pair.played.mate<=pair.best.mate)};
}

function initial({a,s},primary) {
  s.bests=[...primary.map(r=>structuredClone(r.root)),null];
  s.evals=s.bests.map((r,i)=>r?a.call('whiteRel',r.score,s.positions[i].fen):null);
  a.call('computeDerived');
  for(let i=1;i<=s.total;i++) {
    assert(s.annotationEvidence[i]?.paired && s.classif[i]);
    assert.deepEqual(s.annotationEvidence[i].played,primary[i-1].root.playedScore);
  }
  return {first:s.classif[s.total],requested:[...s.brilliantChecks],verification:[]};
}

export function reviews() {
  const cleanups=[];
  const applications={base:application(cleanups,false),candidate:application(cleanups,true)};
  const calibration=applications.base.context.__publicCalibration;
  return {close(){for(const f of cleanups) f();},
    async analyze(item) {
      const current=prepare(applications.base,item),candidate=prepare(applications.candidate,item);
      assert.deepEqual(current.inputs,candidate.inputs);
      const primary=await score(current.inputs,current.s.settings,calibration);
      const contexts={base:current,candidate};
      const statuses={base:initial(current,primary.value),candidate:initial(candidate,primary.value)};
      const indicators=evidence(current.a,current.s);
      assert.deepEqual(evidence(candidate.a,candidate.s),indicators);
      const fixed=numerical(current.s);
      assert.equal(numerical(candidate.s),fixed);
      const checks=[];
      const union=new Set([...statuses.base.requested,...statuses.candidate.requested]);
      for(const root of union) {
        const observation=await verify(current.inputs[root]);
        assert.equal(observation.identity,primary.identity);
        const result=observation.value.result;
        checks.push({root,...observation.value});
        for(const arm of arms) {
          if(!statuses[arm].requested.includes(root)) continue;
          const {a,s}=contexts[arm];
          assert(s.brilliantChecks.includes(root));
          const key=a.call('panelContextKey',root);
          const accepted=a.call('rememberAnnotationSearch',root,key,2,structuredClone(result));
          const first=s.bests[root],winner=result.lines?.[0]?.score;
          statuses[arm].verification.push({root,accepted,
            sameTop:first.bestmove===result.bestmove,
            sameMate:first.score.mate==null?null:first.score.mate===winner?.mate,
            pending:s.brilliantChecks.includes(root),label:s.classif[root+1]});
          assert.equal(numerical(s),fixed);
        }
      }
      for(const arm of arms) {
        const {a,s}=contexts[arm];
        assert.equal(numerical(s),fixed);
        assert.deepEqual(evidence(a,s),indicators);
        const result=statuses[arm];
        result.final=s.classif[s.total];
        result.boardConsulted=s._sacCache[s.total]!==undefined;
        // Check the held-out board result even when an earlier quality gate
        // short-circuited it. No recomputation of the label follows this call.
        result.boardGate=a.call('_sacAt',s.total,s);
        if(item.board) assert.equal(result.boardGate,item.board[arm]);
        if(item.expected) {
          assert.deepEqual(result.requested,[0]);
          assert(result.verification[0].accepted);
          assert.equal(result.final,item.expected);
        }
        assert(result.final);
        if(result.final==='brilliant') {
          assert(!indicators.belowFloor&&!indicators.mateNotKept&&indicators.standard==='excellent');
          assert(result.boardGate&&result.boardConsulted);
        }
      }
      return {item,indicators,...statuses,identity:primary.identity,primary:primary.value,checks};
    }};
}
