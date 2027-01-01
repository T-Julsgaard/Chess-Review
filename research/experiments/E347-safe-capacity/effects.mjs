import assert from 'node:assert/strict';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {grid} from '../E336-direction-risk/model.mjs';
import {calibrate,fold,project} from '../E344-persistent-errors/cells.mjs';
import {bands,group,limits,predict} from './capacity.mjs';

const sources=['P','R'];
const each=(list,fn)=>Object.fromEntries(list.map((k,i)=>[k,fn(k,i)]));
const ratio=(x,n)=>n?x/n:null;

export function heldOut(rows){
  assert(rows.every(r=>r.role==='cal'));
  const assignments=rows.map((_,i)=>fold(i));
  const parts=Array.from({length:5},(_,i)=>{
    const train=rows.filter((_,j)=>assignments[j]!==i);
    assert(train.length>0&&train.length<rows.length);
    const rules=calibrate(train);
    const clipped=each(sources,s=>{
      const caps=limits(train,s);
      return rules[s+'_mixed_1'].alpha.map((v,k)=>Math.min(v,caps[k]));
    });
    return {n:rows.length-train.length,rules,clipped};
  });
  const values=rows.map((r,j)=>{
    const {rules,clipped}=parts[assignments[j]];
    const original=project(r,rules);
    const out={B:r.B,H:r.H,shipped:r.shipped};
    for(const s of sources){
      out[s]=r[s];
      for(const suffix of ['_mixed_1','_veto'])out[s+suffix]=original[s+suffix];
      out[s+'_cap']=predict(r,s,clipped[s]);
    }
    return out;
  });
  return {parts,values};
}

const gain=(a,b,y)=>Math.abs(a-y)-Math.abs(b-y);
// E322 provides MAE, signed bias, cuts, crossings, helped, harmed and 100+
// harm counts. Keep both design-weighted and sample-only severity here.
function extra(rows,weight) {
  function scale(transform) {
    let count=0,total=0,low=0,further=0,overshoots=0,harmfulOvershoots=0;
    for(const r of rows){
      const w=weight(r),a=transform(r.base),b=transform(r.next),y=transform(r.y);
      count+=w;
      if(a<=y){
        low+=w;
        if(b<a){further+=w;total+=w*(a-b);}
      }
      if(a>y&&b<y){
        overshoots+=w;
        if(gain(a,b,r.y)<0)harmfulOvershoots+=w;
      }
    }
    return {total,perPlayer:ratio(total,count),perFurtherCut:ratio(total,further),
      perLow:ratio(further,low),overshoots,harmfulOvershoots};
  }
  let rawHelpShownHarm=0,rawHarmShownHelp=0;
  for(const r of rows){
    const raw=gain(r.base,r.next,r.y),shown=gain(grid(r.base),grid(r.next),r.y);
    if(raw>0&&shown<0)rawHelpShownHarm+=weight(r);
    if(raw<0&&shown>0)rawHarmShownHelp+=weight(r);
  }
  return {raw:scale(v=>v),shown:scale(grid),rawHelpShownHarm,rawHarmShownHelp};
}

export function effects(rows,values,baseline,key,locked=null){
  assert(rows.length===values.length&&rows.every(r=>r.role==='cal'&&r.weight>=1));
  const paired=rows.map(({weight,y},i)=>({weight,y,base:values[i][baseline],next:values[i][key]}));
  const table=audit(paired);
  return each(bands,(name,i)=>{
    const part=paired.filter(r=>i===7||(i===6?r.y<2000:group(r.y)===i));
    const t=table[name];
    assert.equal(t.n,part.length);
    if(locked){
      for(const k of ['n','weighted','base','next','raw','shown'])assert.deepEqual(t[k],locked[name][k],key+'/'+name+'/'+k);
      assert.equal(t.gain.gain,locked[name].gain.gain);
    }
    const sampled=extra(part,()=>1),weighted=extra(part,r=>r.weight);
    for(const scale of ['raw','shown'])assert.equal(sampled[scale].overshoots,t[scale].sampled.crossed);
    return {n:t.n,weighted:t.weighted,base:t.base,next:t.next,raw:t.raw,shown:t.shown,
      gain:t.gain.gain,shownGain:t.n?t.base.shownMae-t.next.shownMae:null,
      severity:{sampled,weighted}};
  });
}

export function compare(rows,{parts,values},control){
  assert.deepEqual(parts.map(({n,rules})=>({n,rules})),control.parts);
  assert.deepEqual(calibrate(rows),control.rules);
  for(const key of ['B','H','shipped','R','P','R_veto','P_veto','R_mixed_1','P_mixed_1'])
    assert(control.tables[key]);
  return each(['B','shipped'],baseline=>each(Object.keys(values[0]),key=>
    effects(rows,values,baseline,key,baseline==='B'?control.tables[key]:null)));
}
