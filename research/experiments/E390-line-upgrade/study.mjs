import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete} from '../../../lib/calibrated-review.js';
import {moveGrade} from '../../../move-grades.js';
import {gameStatistics,criticalReply,CLEAR_WIN_CP} from '../../../lib/game-statistics.js';
import {reviewButtonSummary} from '../../../lib/button-preview.js';
import {brilliantMoves} from '../../../lib/brilliant-moves.js';
import {trimLibrary} from '../../../lib/library-capacity.js';
import {opened,advance,scores,decide,canonical} from '../E382-full-reviews/policy.js';
import {extended} from './policy.mjs';
import {program,arms,hash} from './source.mjs';

export const cases=['compatible','untagged','drift','wrong-major','different-primary','quota'];
const copy=obj=>JSON.parse(JSON.stringify(obj));
const key='analysis:line-upgrade';

function result({i,fen,depth,count,preferred},scenario){
  const legal=new Set(new Chess(fen).moves({verbose:true}).map(m=>m.lan));
  assert(legal.delete(preferred));
  // Rank 2 gives the second sacrificed rook a winning alternative. The
  // other three are positive controls. No score here comes from an engine.
  const second=i===2?550:0;
  const lines=[preferred,...legal].slice(0,count).map((pv,j)=>({
    multipv:j+1,depth,bound:'exact',pv,score:{cp:[650,second,-100][j]}
  }));
  const r={bestmove:preferred,pv:preferred,score:lines[0].score,lines};
  if(scenario!=='untagged')r.verificationBuild={build:'sf19lite',name:'Stockfish 19 synthetic'};
  if(i===2&&count===3){
    if(scenario==='wrong-major')r.verificationBuild.name='Stockfish 18 synthetic';
    if(scenario==='drift')lines[1].score.cp--;
  }
  return r;
}

function mount(arm,scenario,store){
  const timers=new Map(),errors=[],searches=[];
  let time=5000,seq=0,stops=0,rejected=0,competitor=null,phase='',tail=Promise.resolve();
  const storage={
    async get(keys){
      const values={};
      for(const k of [keys].flat())if(Object.hasOwn(store,k))values[k]=copy(store[k]);
      return values;
    },
    async set(rows){
      if(phase==='three'&&scenario==='quota'&&rows[key]?.bests[0].annotationSearch?.count===3&&!rejected){
        rejected++;
        throw Error('Rejected before submission');
      }
      Object.assign(store,copy(rows));
    },
    async remove(){throw Error('Unexpected cleanup');}
  };
  const locks={request(name,commit){
    assert(['chess-review-library','chess-review-settings'].includes(name));
    const turn=tail.then(commit);
    tail=turn.catch(()=>{});
    return turn;
  }};
  const respond=request=>{
    try{
      const {fen,history,expected,depth,count,i,build}=request;
      assert.equal(canonical({fen,history}),canonical(expected));
      assert.equal(depth,16);
      assert.equal(build,'sf19lite');
      assert([2,3].includes(count));
      searches.push(i);
      if(phase==='three'&&scenario==='different-primary'&&!competitor){
        // A deterministic external write between line selection and the
        // first completed reply. This does not model actual lock contention.
        const b=store[key].bests[0];
        b.score.cp=b.playedScore.cp=b.lines[0].score.cp=810;
        b.ratingEvidence.best.cp=b.ratingEvidence.played.cp=810;
        store[key].evals[0].cp=810;
        store.library[0].savedAt++;
        competitor=copy(store);
      }
      return result(request,scenario);
    }catch(error){errors.push(error);throw error;}
  };
  const api=runInNewContext(program(arm),{
    browserAPI:{storage:{local:storage}},navigator:{locks},document:{hidden:false},
    window:{addEventListener(){},removeEventListener(){}},
    Date:{now:()=>time},console:{warn(){}},structuredClone,Chess,
    expectedPoints,SF19_OUTCOME,calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,
    moveGrade,gameStatistics,criticalReply,CLEAR_WIN_CP,reviewButtonSummary,brilliantMoves,trimLibrary,
    opened,advance,decide,extended,respond,closed:()=>{stops++;},
    setTimeout(fn,ms=0){timers.set(++seq,{fn,at:time+ms});return seq;},
    clearTimeout(id){timers.delete(id);}
  },{timeout:2000});
  async function step(label,act){
    phase=label;
    const start=searches.length,prior=stops;
    await act();
    for(let n=0;n<100;n++){
      await new Promise(resolve=>setImmediate(resolve));
      if(!timers.size)break;
      const [id,task]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
      timers.delete(id);
      time=task.at;
      task.fn();
    }
    assert.equal(timers.size,0);
    if(errors.length)throw errors[0];
    const state=copy(await api.settle());
    assert.equal(stops-prior,Number(searches.length>start));
    const analysis=store[key];
    assert.equal(store.library.length,1);
    const rec=store.library[0];
    assert.equal(rec.pgn,analysis.pgn);
    assert.equal(rec.id,'line-upgrade');
    return {label,...state,searches:searches.slice(start),saved:analysis.bests.map(b=>b.annotationSearch?.count??0),
      storedAwards:rec.brilliants.map(m=>m.ply-1),storedMode:JSON.parse(analysis.settingsKey)[3],
      rejected,primary:hash(scores(analysis)),annotation:hash(canonical(analysis.bests.map(b=>b.annotationSearch))),
      pairs:hash(canonical(analysis.bests.map(b=>b.annotationSearch?.result.lines.slice(0,2)))),
      competitorPreserved:competitor?canonical(competitor)===canonical(store):null};
  }
  return {api,step};
}

export async function trial(arm,scenario){
  assert(arms.includes(arm)&&cases.includes(scenario));
  const store={},steps=[];
  let {api,step}=mount(arm,scenario,store);
  steps.push(await step('seed',async()=>assert.equal(await api.open(),false)));
  steps.push(await step('two',()=>api.lines(2)));
  steps.push(await step('three',()=>api.lines(3)));
  if(scenario==='quota')steps.push(await step('retry',()=>api.retry()));
  if(scenario!=='different-primary'){
    ({api,step}=mount(arm,scenario,store));
    steps.push(await step('reopen',async()=>{
      assert.equal(await api.open(),true);
      api.warm();
    }));
    steps.push(await step('one',()=>api.lines(1)));
    steps.push(await step('mode',()=>api.mode()));
  }
  return {arm,scenario,steps};
}

export function verify({arm,scenario,steps}){
  assert(arms.includes(arm)&&cases.includes(scenario));
  const quota=scenario==='quota',collision=scenario==='different-primary';
  const permits=arm==='stock'||arm==='upgrade'&&['compatible','quota'].includes(scenario);
  const fail=quota&&permits;
  const expected=['seed','two','three',...quota?['retry']:[],...collision?[]:['reopen','one','mode']];
  assert.deepEqual(steps.map(s=>s.label),expected);
  const {seed,two,three,retry,reopen,one,mode}=Object.fromEntries(steps.map(s=>[s.label,s]));
  const widths=n=>[...Array(8).fill(n),0],all=[0,1,2,3,4,5,6,7,8],awards=[0,4,6];
  const saved=['lines','saved'],immediate=['annotation','saved'],flush=['flush','saved'];
  const verdict=permits?'saved':'changed';
  const compare=(x,n,local,changed=false)=>{
    assert.deepEqual(x.saved,widths(n));
    assert.deepEqual(x.local,widths(local));
    assert.equal(x.changed,changed);
    assert.equal(x.pending,Number(x===three&&fail));
    assert.equal(x.warning,!!x.pending);
    assert.deepEqual(x.awards,x===seed?[]:awards);
    assert.deepEqual(x.storedAwards,x.awards);
    if(collision&&x===three&&arm!=='stock')assert.notEqual(x.primary,seed.primary);
    else assert.equal(x.primary,seed.primary);
    if(x!==seed){
      if(n===2)assert.equal(x.annotation,two.annotation);
      if(arm!=='stock'||scenario!=='drift')assert.equal(x.pairs,two.pairs);
    }
    assert.equal(x.storedMode,x===mode&&permits?'context':'moves');
    assert.equal(x.mode,x===mode?'context':'moves');
    assert.equal(x.lines,x===two?2:[seed,one,mode].includes(x)?1:3);
  };
  compare(seed,0,0);
  assert.deepEqual(seed.actions,[['primary','saved']]);
  assert.deepEqual(seed.searches,[]);
  compare(two,2,2);
  assert.deepEqual(two.searches,[0,2,4,6,1,3,5,7,8]);
  assert.deepEqual(two.actions,[saved,immediate,immediate,immediate,flush]);
  compare(three,permits&&!fail?3:2,3,!permits);
  assert.deepEqual(three.searches,all);
  assert.deepEqual(three.actions,[saved,['flush',fail?'failed':verdict]]);
  assert.equal(three.rejected,Number(fail));
  if(collision)assert.equal(three.competitorPreserved,arm!=='stock');
  if(quota){
    compare(retry,permits?3:2,3,!permits);
    assert.deepEqual(retry.actions,fail?[flush]:[]);
    assert.deepEqual(retry.searches,[]);
    assert.equal(retry.rejected,Number(fail));
  }
  if(!collision){
    const committed=retry??three;
    for(const x of [reopen,one,mode]){
      compare(x,permits?3:2,3,!permits);
      assert.equal(x.annotation,committed.annotation);
      assert.deepEqual(x.searches,x===reopen?permits?[8]:all:[]);
    }
    assert.deepEqual(reopen.actions,permits?[]:[['flush','changed']]);
    assert.deepEqual(one.actions,[['lines',verdict]]);
    assert.deepEqual(mode.actions,[['mode',verdict]]);
  }
  return {scenario,arm,afterThree:three.actions.at(-1)[1],retry:retry?.actions[0]?.[1]??null,
    storedWidth:(retry??three).saved[0],primaryPreserved:collision?three.competitorPreserved:three.primary===seed.primary,
    repeatedDecisions:reopen?.searches.filter(i=>i<8).length??null,
    modeSaved:mode?mode.storedMode===mode.mode:null};
}
