import assert from 'node:assert/strict';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {screen} from '../E336-direction-risk/model.mjs';
import {predictors,predict} from '../E344-persistent-errors/model.mjs';
import {crossfit,calibrate,primary as partial} from '../E344-persistent-errors/cells.mjs';
import {extended,protection} from '../E346-choice-habits/fit.mjs';

const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[+(y>=800)+(y>=1000)+(y>=1400)+(y>=1800)+(y>=2000)];
const supported=r=>!r.time.reason;
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));

export function coverage(rows){
  function group(items){
    const yes=items.filter(supported);
    const reasons={};
    for(const {time:{reason}} of items)if(reason)reasons[reason]=(reasons[reason]??0)+1;
    return {players:items.length,supported:yes.length,reasons,
      ...each(['n','pressure','errors','pressureErrors','quickErrors'],
        field=>yes.reduce((s,r)=>s+r.time[field],0))};
  }
  return {all:group(rows),
    bands:each(bands,b=>group(rows.filter(r=>band(r.y)===b))),
    increments:each([...new Set(rows.map(r=>r.increment))].sort(),
      inc=>group(rows.filter(r=>r.increment===inc)))};
}

export function augment(input,time,variant){
  assert(['matched','pace','full'].includes(variant));
  if(time.reason)return null;
  if(variant==='matched')return input;
  const result={...input,...time.general,...(variant==='full'?time.link:{})};
  assert(Object.keys(result).length===Object.keys(input).length+(variant==='pace'?12:19));
  assert(Object.values(result).every(Number.isFinite));
  return result;
}

export function proposal(b,tree,rich){
  if(!tree||!rich)return b;
  assert.equal(rich.refMean,b);
  return b+estimate(tree,{rich});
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
  const compare=(k,ref='B',only=false)=>{
    const list=cal.flatMap((r,i)=>only&&!supported(r)?[]:[{
      weight:r.weight,y:r.y,base:scores[i][ref],next:scores[i][k]
    }]);
    return list.length?audit(list,only?0:5000):null;
  };
  const tables=each(Object.keys(scores[0]),k=>compare(k));
  assert.deepEqual(tables,control.tables);
  const train=fit.filter(supported);
  const enough=train.length>=500;
  const support={fit:coverage(fit),cal:coverage(cal)};
  const missing=bands.slice(0,5).filter(b=>support.cal.bands[b].supported<25);
  const models={},arms={};
  for(const arm of ['P','A']){
    const base=arm==='P'?trees.P:choice.tree;
    const unrestricted=arm==='P'?'previous':'primary';
    const raw=arm==='P'?'P':'augmented';
    const input=r=>arm==='P'?predictors(r).persistent:extended(r,r.extra);
    const variants=['matched','pace','full'];
    const parts={};
    models[arm]={};
    for(const variant of variants){
      const features=r=>supported(r)?augment(input(r),r.time,variant):null;
      const reuse=variant==='matched'&&train.length===fit.length;
      const tree=!enough?null:reuse?base:fitWeighted(train.map(r=>{
        assert.equal(r.weight,1);
        const rich=features(r);
        return {rich,split:'train',weight:1,ratingTarget:r.y-rich.refMean};
      }));
      const proposed=old.map((row,i)=>({...row,P:proposal(row.B,tree,features(cal[i]))}));
      const result=crossfit(proposed);
      parts[variant]=result.parts;
      models[arm][variant]={tree,rules:calibrate(proposed)};
      for(const [i,s] of scores.entries()){
        s[variant+'Raw']=proposed[i].P;
        s[variant]=result.values[i][partial];
        if(!supported(cal[i])||!tree)assert(s[variant+'Raw']===s.B&&s[variant]===s.B);
        else if(reuse)assert(s[variant+'Raw']===s[raw]&&s[variant]===s[unrestricted]);
      }
    }
    const contrasts={matchedRaw:['matchedRaw'],matched:['matched'],paceRaw:['paceRaw'],pace:['pace'],
      fullRaw:['fullRaw'],full:['full'],paceRawVsMatched:['paceRaw','matchedRaw'],
      paceVsMatched:['pace','matched'],fullRawVsMatched:['fullRaw','matchedRaw'],
      fullVsMatched:['full','matched'],fullRawVsPace:['fullRaw','paceRaw'],
      fullVsPace:['full','pace'],fullVsOriginal:['full',unrestricted],fullVsShipped:['full','shipped']};
    const report=only=>each(Object.keys(contrasts),k=>compare(contrasts[k][0],contrasts[k][1],only));
    const all=report(false),subset=report(true);
    const guard=screen(all.full,tables.H,false),visible=protection(all.full,tables.shipped);
    const improves=['fullVsMatched','fullVsPace','fullVsOriginal'].every(k=>all[k].under2000.gain.gain>0);
    const pass=enough&&!missing.length&&guard.pass&&!visible.length&&improves;
    arms[arm]={all,subset,guard,visible,improves,pass,parts};
    console.log('Finished arm',arm);
  }
  const pass=arms.P.pass&&arms.A.pass,selection=pass?'P-full':'B';
  return {fit:{models,selection},results:{tables,support,missing,enough,arms,pass,selection}};
}
