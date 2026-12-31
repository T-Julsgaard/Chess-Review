import assert from 'node:assert/strict';
import {app,loadGame} from '../../../tests/helpers/app.mjs';
import {setup} from '../E323-brilliant-evasions/panel.mjs';
import {makePgn} from '../E326-brilliant-verification/cases.mjs';
import {score,verify} from '../E326-brilliant-verification/engine.mjs';
import {proveLocal} from './local.mjs';

const arms=['base','candidate'];
function application(cleanups,book,candidate=false) {
  const a=app({after:f=>cleanups.push(f)});
  a.context.__epd=book;
  a.run('CALIB=__publicCalibration; BOOK=__epd');
  assert.equal(a.run('CALIB.clsWp.good'),2);
  assert.equal(a.run('S.settings.classifyLines'),1);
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
  s.bests=s.positions.map(()=>null);
  s.evals=s.positions.map(()=>null);
  const i=s.total,root=i-1,move=s.positions[i];
  assert.equal(i,item.moves.length);
  assert.equal(s.positions[root].fen,item.before);
  assert.equal(move.fen,item.after);
  assert.equal(move.from+move.to+(move.promotion||''),item.played);
  const full=structuredClone(a.call('searchHistory',s.positions,i));
  assert.deepEqual(full,{initialFen:item.initial,moves:item.moves});
  const history=structuredClone(a.call('searchHistory',s.positions,root));
  assert.deepEqual(history,{initialFen:item.initial,moves:item.moves.slice(0,-1)});
  const input={fen:item.before,history,played:item.played};
  return {a,s,i,move,root,input,bookMatch:a.call('bookLookup',item.after)!==undefined};
}

const observation=root=>({bestmove:root.bestmove,score:root.score,playedScore:root.playedScore});
const locked=root=>JSON.stringify([observation(root),root.lines,root.ratingEvidence]);

function classify(context,primary) {
  const {a,s,i,root}=context;
  s.bests[root]=structuredClone(primary);
  a.call('classifyLine',s);
  assert(s.annotationEvidence[i]?.paired && s.classif[i]);
  assert.deepEqual(s.annotationEvidence[i].best,primary.score);
  assert.deepEqual(s.annotationEvidence[i].played,primary.playedScore);
  return {first:s.classif[i]==='brilliant',book:s.classif[i]==='book',
    requested:s.brilliantChecks.includes(root),verification:null};
}

function deliver({a,s,i,root},state,result) {
  assert(state.requested);
  const received=a.call('rememberAnnotationSearch',root,a.call('panelContextKey',root),2,structuredClone(result));
  const top=s.bests[root];
  state.verification={received,sameTop:top.bestmove===result.bestmove,
    sameMate:top.score.mate==null?null:top.score.mate===result.lines?.[0]?.score?.mate,
    pending:s.brilliantChecks.includes(root)};
  assert(s.classif[i]);
}

// These synthetic checks run only after the application dependencies have
// been admitted. Actual D024 histories never receive synthetic evaluations.
export function priorControls() {
  const cleanups=[];
  try {
    const p=setup(14,'white');
    const item={initial:p.prior,moves:[p.checking,p.played],before:p.fen,
      after:p.evasions.find(m=>m.lan===p.played).after,played:p.played};
    const base=application(cleanups,{}),test=application(cleanups,{},true);
    const booked=application(cleanups,{[item.after.split(' ').slice(0,4).join(' ')]:true});
    let checks=0;
    for(const a of [base,test,booked]) for(const cp of [0,-100]) {
      for(const previous of [null,{cp:410},{cp:-510},{mate:2},{mate:-2}]) {
        const c=prepare(a,item);
        if(previous) c.s.bests[0]={bestmove:p.checking,score:previous,playedScore:previous,lines:[]};
        const output=classify(c,{bestmove:item.played,score:{cp},playedScore:{cp},lines:[]});
        assert.equal(output.first,a===base&&cp===0);
        assert.equal(output.book,a===booked);
        checks++;
      }
    }
    return checks;
  } finally {for(const f of cleanups) f();}
}

export function reviewers(book) {
  const cleanups=[];
  const apps={base:application(cleanups,book),candidate:application(cleanups,book,true)};
  return {close(){for(const f of cleanups) f();},
    async analyze(item) {
      const r=item.record,ctx={base:prepare(apps.base,item),candidate:prepare(apps.candidate,item)};
      const {input,move,s,bookMatch}=ctx.base;
      assert.deepEqual(input,ctx.candidate.input);
      assert.equal(bookMatch,ctx.candidate.bookMatch);
      const local=proveLocal({...move,before:item.before},r.offer,r.exhausted);
      const needsTop=r.key==='decisive'&&!bookMatch;
      let primary=item.compact,fresh=null,check=null;
      if(needsTop) {
        const result=await score([input],s.settings,apps.base.context.__publicCalibration);
        primary=result.value[0].root;
        assert.deepEqual(observation(primary),observation(item.compact));
        fresh={identity:result.identity,lines:primary.lines,recovered:!!primary.exactRecovery};
      }
      const state={base:classify(ctx.base,primary),candidate:classify(ctx.candidate,primary)};
      assert.equal(state.base.book,state.candidate.book);
      assert.equal(state.base.first,r.key==='ordinary'&&!bookMatch);
      if(r.key==='ordinary'||r.key==='decisive') assert.equal(state.base.book,bookMatch);
      assert.equal(state.base.requested,needsTop);
      if(state.base.requested||state.candidate.requested) {
        assert(fresh);
        const verification=await verify(input);
        assert.equal(verification.identity,fresh.identity);
        check=verification.value.result;
        for(const arm of arms) if(state[arm].requested) deliver(ctx[arm],state[arm],check);
      }
      for(const arm of arms) {
        const {a,s,i,root}=ctx[arm];
        assert.equal(locked(s.bests[root]),locked(primary));
        state[arm].final=s.classif[i]==='brilliant';
        state[arm].consulted=s._sacCache[i]!==undefined;
        // The post-label board check validates the screen without changing the label.
        const expected=arm==='base'?r.offer:r.other;
        assert.equal(a.call('_sacAt',i,s),!!expected);
        assert.deepEqual(structuredClone(s._offers[i]),expected);
      }
      return {index:r.index,ply:r.ply,screen:r.key,under2000:item.under2000,top:r.top,
        stationary:r.offer.square!==move.to,bookMatch,local,...state,fresh,check};
    }};
}
