import {Chess} from '../../../lib/chess.js';
import {canonical,decide} from '../E382-full-reviews/policy.js';
import {reusable} from '../E372-saved-verification/policy.mjs';

// Narrowly extend E382. The third line cannot invalidate any earlier
// observation or change which two moves support the original classification.
function extendsPair(old,next,{key,build,fen,depth}){
  if(!reusable(old,key,build,fen,depth)||next?.count!==3)return false;
  const lines=next.result?.lines;
  if(!Array.isArray(lines)||lines.length!==3)return false;
  const pair={...next,count:2,result:{...next.result,lines:lines.slice(0,2)}};
  if(canonical(pair)!==canonical(old))return false;
  const line=lines[2],s=line?.score;
  if(line?.multipv!==3||line.bound!=='exact'||line.depth!==lines[0].depth||
     typeof line.pv!=='string'||!s||(s.cp!=null)===(s.mate!=null))return false;
  if(s.mate!=null?!Number.isInteger(s.mate)||s.mate===0:!Number.isFinite(s.cp))return false;
  const first=lines.map(l=>l.pv.split(' ')[0]);
  return new Set(first).size===3&&new Chess(fen).moves({verbose:true}).some(m=>m.lan===first[2]);
}

export function extended(context,base,row,prev,id,proposal,kind,confirmed){
  if(decide(base,row,prev,id,proposal,kind,confirmed)==='allow')return 'allow';
  if(!['annotation','flush'].includes(kind)||!row||!Array.isArray(row.bests)||
     !Array.isArray(proposal?.bests)||proposal.bests.length!==row.bests.length)return 'changed';
  try{
    // Permit only a change to the set of annotations. Reapply E382 to the
    // old value so no failed baseline, archive or ID check can be waived.
    if(decide(base,row,prev,id,row,kind,false)!=='allow')return 'changed';
    const copy=structuredClone(proposal);
    let promoted=0;
    for(const [i,root] of row.bests.entries()){
      const old=root.annotationSearch,next=copy.bests[i].annotationSearch;
      if(canonical(old)===canonical(next))continue;
      const ctx=context[i];
      if(!ctx||ctx.build!==row.engineBuild||ctx.build!==root.calibration?.build||
         !extendsPair(old,next,ctx))return 'changed';
      copy.bests[i].annotationSearch=old;
      promoted++;
    }
    return promoted&&canonical(copy)===canonical(row)?'allow':'changed';
  }catch{return 'changed';}
}
