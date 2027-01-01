import assert from 'node:assert/strict';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {screen} from '../E336-direction-risk/model.mjs';
import {predict} from '../E344-persistent-errors/model.mjs';
import {crossfit,calibrate,primary as partial} from '../E344-persistent-errors/cells.mjs';
import {extended,protection} from '../E346-choice-habits/fit.mjs';
import {bands,mechanism} from './mechanism.mjs';

const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const margins=[0,1,2].flatMap(j=>[0,1].flatMap(k=>
  ['n','avg','variance','errors','pairs'].map(name=>'opp'+j+k+'_'+name)));

export function augment(input,op,arm){
  assert(['matched','joint'].includes(arm));
  assert.deepEqual(Object.keys(op.margins),margins);
  const x={...input,...op.margins};
  if(arm==='joint')x.oppAssociation=op.association;
  assert.equal(Object.keys(x).length,Object.keys(input).length+30+Number(arm==='joint'));
  assert(Object.values(x).every(Number.isFinite));
  return x;
}

export function develop(rows,prior,trees,choice,control){
  const fit=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert(fit.length===10445&&cal.length===2317&&fit.length+cal.length===rows.length);
  const old=cal.map(r=>({role:'cal',weight:r.weight,y:r.y,...predict(r,prior,trees)}));
  const aug=cal.map((r,i)=>({...old[i],P:old[i].B+estimate(choice.tree,{rich:extended(r,r.extra)})}));
  const reference=crossfit(old).values,adjusted=crossfit(aug);
  assert.deepEqual(calibrate(aug),choice.rules);
  assert.deepEqual(adjusted.parts,control.parts);
  const scores=cal.map((_,i)=>{
    const {B,H,shipped,P}=reference[i];
    return {B,H,shipped,P,previous:reference[i][partial],augmented:aug[i].P,
      primary:adjusted.values[i][partial]};
  });
  const compare=(k,ref='B',support=null)=>{
    const list=cal.flatMap((r,i)=>support!==null&&(r.op.games>0)!==support?[]:[{
      weight:r.weight,y:r.y,base:scores[i][ref],next:scores[i][k]
    }]);
    return list.length?audit(list,support===null?5000:0):null;
  };
  const tables=each(Object.keys(scores[0]),k=>compare(k));
  assert.deepEqual(tables,control.tables);
  const models={},parts={};
  for(const arm of ['matched','joint']){
    const features=r=>augment(extended(r,r.extra),r.op,arm);
    const tree=fitWeighted(fit.map(r=>{
      assert.equal(r.weight,1);
      const rich=features(r);
      return {rich,split:'train',weight:1,ratingTarget:r.y-rich.refMean};
    }));
    const proposed=old.map((row,i)=>({...row,P:row.B+estimate(tree,{rich:features(cal[i])})}));
    const result=crossfit(proposed);
    parts[arm]=result.parts;
    models[arm]={tree,rules:calibrate(proposed)};
    for(const [i,s] of scores.entries()){
      s[arm+'Raw']=proposed[i].P;
      s[arm]=result.values[i][partial];
    }
    console.log('Finished arm',arm);
  }
  const contrasts={matchedRaw:['matchedRaw'],matched:['matched'],jointRaw:['jointRaw'],joint:['joint'],
    matchedRawVsE346:['matchedRaw','augmented'],matchedVsE346:['matched','primary'],
    jointRawVsMatched:['jointRaw','matchedRaw'],jointVsMatched:['joint','matched'],
    jointRawVsE346:['jointRaw','augmented'],jointVsE346:['joint','primary'],
    jointVsE344:['joint','previous'],jointVsShipped:['joint','shipped']};
  const report=support=>each(Object.keys(contrasts),k=>compare(contrasts[k][0],contrasts[k][1],support));
  const all=report(null),supported=report(true),unsupported=report(false);
  const guard=screen(all.joint,tables.H,false),visible=protection(all.joint,tables.shipped);
  const analysis=mechanism(cal);
  const missing=bands.slice(0,5).filter(b=>analysis.groups[b].supported<25);
  const improves=all.jointVsMatched.under2000.gain.lower>0&&
    all.jointVsE346.under2000.gain.gain>0&&all.jointVsE344.under2000.gain.gain>0;
  const pass=!missing.length&&guard.pass&&!visible.length&&improves,selection=pass?'joint':'B';
  return {fit:{models,selection},results:{tables,analysis,parts,all,supported,unsupported,
    guard,visible,missing,improves,pass,selection}};
}
