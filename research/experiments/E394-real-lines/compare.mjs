import assert from 'node:assert/strict';
import {canonical,opened} from '../E382-full-reviews/policy.js';
import {extended} from '../E390-line-upgrade/policy.mjs';
import {width,blocks,checkCommands} from './engine.mjs';

const same=(a,b)=>canonical(a)===canonical(b);
const move=l=>l.pv.split(' ')[0];
const cpOrMate=s=>s.mate==null?s.cp:s.mate>0?1e6-s.mate:-1e6-s.mate;
function inversion(lines){
  return lines.some((l,j)=>j&&cpOrMate(l.score)>cpOrMate(lines[j-1].score));
}

export function evidence(left,right){
  if(!left||!right)return {paired:false,exact:false,reason:'incomplete'};
  const a=left.result,b=right.result,x=a.lines.slice(0,2),y=b.lines.slice(0,2);
  const old=x.map(move),next=y.map(move);
  const top=old[0]!==next[0],second=old[1]!==next[1];
  const swap=top&&second&&old[1]===next[0]&&old[0]===next[1];
  const changedScore=x.some((l,j)=>!same(l.score,y[j].score));
  const continuation=x.some((l,j)=>move(l)===move(y[j])&&l.pv!==y[j].pv);
  const exact=same({...a,lines:x},{...b,lines:y});
  const reason=exact?'exact':swap?'swap':top?'winner':second?'runnerUp':changedScore?'score':
    continuation?'continuation':'other';
  const gaps=x.map((l,j)=>move(l)===move(y[j])&&l.score.cp!=null&&y[j].score.cp!=null?
    Math.abs(l.score.cp-y[j].score.cp):null);
  return {paired:true,reason,top,second,swap,exact,changedScore,continuation,gaps,
    oldInverted:inversion(a.lines),nextInverted:inversion(b.lines),
    tied:[x,y].some(ls=>cpOrMate(ls[0].score)===cpOrMate(ls[1].score))};
}

function guard(before,after,identity){
  const tagged=record=>{
    if(!identity)return record;
    const clone=structuredClone(record);
    for(const root of clone.bests){
      if(root.annotationSearch)root.annotationSearch.result.verificationBuild={build:clone.engineBuild,name:identity};
    }
    return clone;
  };
  const old=tagged(before.record),next=tagged(after.record);
  const base=opened('one',old),prev={pgn:old.pgn};
  const pass=proposed=>extended(before.context,base,old,prev,'one',proposed,'flush')==='allow';
  const decisions=old.bests.slice(0,-1).map((root,i)=>{
    if(!root.annotationSearch||!next.bests[i].annotationSearch)return false;
    const bests=old.bests.slice();
    bests[i]=next.bests[i];
    return pass({...old,bests});
  });
  const all=decisions.every(Boolean)&&pass(next);
  return {decisions,all};
}

export function compare(before,after,identity,kind){
  assert.equal(after.numerical,before.numerical);
  const promotion=kind==='widen';
  const original=promotion?guard(before,after,null):null;
  const tagged=promotion?guard(before,after,identity):null;
  const moves=before.context.map((_,i)=>{
    const a=before.record.bests[i].annotationSearch,b=after.record.bests[i].annotationSearch;
    const delta=evidence(a,b);
    const category=before.classes[i]!==after.classes[i],grade=before.grades[i]!==after.grades[i];
    const changed=category||grade;
    return {i,...delta,category,grade,changed,
      ...(changed?{old:[before.classes[i],before.grades[i]],next:[after.classes[i],after.grades[i]]}:{}),
      ...(promotion?{tagged:tagged.decisions[i],original:original.decisions[i]}:{})};
  });
  const pass=field=>moves.every(m=>m[field]);
  if(promotion){
    assert(moves.every(m=>!m.tagged||m.exact));
    assert(!moves.some(m=>m.original));
    assert.equal(tagged.all,pass('tagged'));
  }
  return {kind,moves,game:{paired:pass('paired'),exact:pass('exact'),changed:moves.some(m=>m.changed),
    ...(promotion?{tagged:tagged.all,original:original.all}:{})}};
}

export function decode(spec,app,stage,order,block){
  assert.equal(block.stage,stage);
  assert.match(block.identity,spec.build==='nnue'?/^Stockfish 18\b/:/^Stockfish 19\b/);
  assert.deepEqual(block.options,stage==='primary'?{Hash:16,'Skill Level':20}:{Threads:1,Hash:16,'Skill Level':20});
  assert.deepEqual(block.entries.map(r=>r.i),order);
  const rows=[];
  for(const {i,commands,result} of block.entries){
    checkCommands(commands,app.requests[i],spec,stage,result);
    assert(!result.verificationBuild);
    rows[i]=result;
  }
  if(width(stage)>1){
    assert.equal(block.entries.flatMap(r=>r.commands).filter(c=>c==='setoption name MultiPV value '+width(stage)).length,1);
  }else app.checkPrimary(rows);
  return rows;
}

export function project(spec,app,data){
  const root=decode(spec,app,'primary',app.requests.map((_,i)=>i),data.primary);
  const first=app.apply(root);
  const panels={};
  for(const stage of blocks(spec.name).slice(1)){
    const block=data[stage];
    assert.equal(block.identity,data.primary.identity);
    const replies=decode(spec,app,stage,first.order,block);
    const x=app.apply(root,width(stage),replies,first.order);
    assert.equal(first.numerical,x.numerical);
    panels[stage]=x;
  }
  const comparisons=[];
  function append(control,a,b,kind){
    const value=compare(panels[a],panels[b],data.primary.identity,kind);
    comparisons.push({...spec,control,...value});
  }
  append('panel','two','three','widen');
  append('panel','two','repeat','repeat');
  if(spec.name==='tactics'){
    append('cold','coldTwo','coldThree','widen');
    append('cold','coldTwo','coldRepeat','repeat');
    append('reset2','two','coldTwo','sameWidth');
    append('reset3','three','coldThree','sameWidth');
  }
  for(const promotion of comparisons.filter(c=>c.kind==='widen')){
    const control=comparisons.find(c=>c.control===promotion.control&&c.kind==='repeat');
    for(const [i,m] of promotion.moves.entries()){
      m.stableControl=control.moves[i].exact;
      m.driftWithStableControl=m.stableControl&&m.paired&&!m.exact;
    }
  }
  return comparisons;
}

export function summarize(rows){
  const groups={};
  for(const r of rows){
    const name=[r.build,r.depth,r.control,r.kind].join('/');
    (groups[name]??=[]).push(r);
  }
  return Object.fromEntries(Object.entries(groups).map(([name,group])=>{
    const decisions=group.flatMap(r=>r.moves);
    const count=(input,k)=>input.filter(m=>m[k]).length;
    const counts=(input,fields)=>Object.fromEntries(fields.map(k=>[k,count(input,k)]));
    const extra=group[0].kind==='widen'?['tagged','original']:[];
    const reasons={};
    for(const m of decisions)reasons[m.reason]=(reasons[m.reason]??0)+1;
    const cp=decisions.flatMap(m=>m.gaps||[]).filter(n=>n!==null);
    const changed=group.flatMap(r=>r.moves.filter(m=>m.changed).map(({i,old,next})=>[r.name,i,old,next]));
    return [name,{
      games:{n:group.length,...counts(group.map(r=>r.game),['paired','exact','changed',...extra])},
      decisions:{n:decisions.length,...counts(decisions,['paired','exact','top','second','swap','changedScore',
        'continuation','oldInverted','nextInverted','tied','category','grade','changed',...extra,
        ...extra.length?['stableControl','driftWithStableControl']:[]])},
      reasons,matchedRankCp:{n:cp.length,mean:cp.length?cp.reduce((a,b)=>a+b,0)/cp.length:null,
        max:cp.length?Math.max(...cp):null},changed
    }];
  }));
}
