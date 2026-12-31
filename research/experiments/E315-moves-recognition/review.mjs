import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {contrast} from '../E293-strength-performance/performance.mjs';
import {exceptional} from '../E314-fresh-800/metrics.mjs';
import {order,signals,flags} from './metrics.mjs';

// Last ply of each playable nonforced decision. Use public move so
// threefold detection has its full position history.
export function endpoints(Chess,{moves,side}){
  const b=new Chess(),out=[];
  for(const [i,u] of moves.entries()){
    if(i===512)break;
    const focal=b.turn()===side&&b._moves().length>1;
    const played=b.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
    assert.equal(played.lan,u);
    if(b.isGameOver())break;
    if(focal)out.push(i+1);
  }
  return out;
}
export function truncate(Chess,pair){
  const lengths=pair.map(game=>endpoints(Chess,game));
  const n=Math.min(...lengths.map(x=>x.length));
  if(n<10)return null;
  return pair.map(({side,moves},i)=>({side,moves:moves.slice(0,lengths[i][n-1])}));
}
const sort=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const describe=([a,b])=>Object.fromEntries(signals.map(k=>[k,{
  cleaner:order([a,b],k)>0?'a':order([a,b],k)<0?'b':'tie',a:flags(a,k),b:flags(b,k)}]));
export function packet(Chess,groups,excerpt){
  const quota={exceptional:24,disagreement:12,control:12},candidates=[];
  let short=0,changed=0;
  for(const group of groups){
    const original=contrast(group);
    if(!original)continue;
    const lines=truncate(Chess,original.map(r=>r.line));
    if(!lines){short++;continue}
    const rows=original.map((r,i)=>excerpt(r,lines[i]));
    assert.equal(rows[0].tactics.n,rows[1].tactics.n);
    const strong=exceptional(original)&&exceptional(rows);
    if(exceptional(original)&&!strong)changed++;
    const stratum=strong?'exceptional':order(rows,'hard')!==order(rows,'smaller')?'disagreement':'control';
    const id=hash('E315-review-'+original[0].i).slice(0,24);
    const swap=parseInt(hash('E315-flip-'+id)[0],16)%2;
    if(swap){rows.reverse();lines.reverse()}
    candidates.push({id,stratum,example:{id,a:lines[0],b:lines[1]},signals:describe(rows)});
  }
  const eligible={},chosen={},selected=[];
  for(const [k,n] of Object.entries(quota)){
    const eligibleRows=candidates.filter(r=>r.stratum===k).sort(sort);
    eligible[k]=eligibleRows.length;chosen[k]=Math.min(n,eligible[k]);
    selected.push(...eligibleRows.slice(0,n));
  }
  selected.sort(sort);
  assert(new Set(selected.map(r=>r.id)).size===selected.length&&selected.length>0);
  const batch=hash('E315-'+selected.map(r=>r.id).join('-')).slice(0,24);
  return {summary:{short,changed,eligible,chosen,total:selected.length},
    publicPacket:{version:1,batch,pairs:selected.map(r=>r.example)},
    privatePredictions:{batch,pairs:selected.map(({id,stratum,signals})=>({id,stratum,signals}))}};
}
