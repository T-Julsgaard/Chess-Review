// Render only aggregate development statistics. Never read test scores.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,read} from '../E281-paired-accuracy/panel.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {study} from './panel.mjs';

const {data,verifyArtifact}=await permission('train');
const meta=await read(study+'/develop.json');
await locked(meta.code,meta.revision);
assert.equal(hash(json(data.receipt)),meta.receipt);
const path=study+'/alternatives.json.gz';
const results=JSON.parse(verifyArtifact(await readFile(path),meta.alternatives,path));
const sets=Object.values(results).map(({chosen,base,alternatives})=>{
  const points=alternatives.map(v=>({
    x:base.middle.abs-v.stats.middle.abs,y:v.gain,safe:v.safe&&v.gain>0,
    picked:JSON.stringify(v.setting)===JSON.stringify(chosen)
  }));
  assert.equal(points.filter(p=>p.picked).length,1);
  assert.equal(points.length,240);
  return points;
});
function scale(key,d,from,to){
  const values=sets.flat().map(p=>p[key]);
  const lo=d*Math.floor((Math.min(...values)-1)/d),hi=d*Math.ceil((Math.max(...values)+1)/d);
  const ticks=Array.from({length:1+(hi-lo)/d},(_,i)=>lo+i*d);
  const stride=Math.ceil(ticks.length/9);
  return {ticks:ticks.filter(v=>v%(stride*d)===0),pos:v=>+(from+(to-from)*(v-lo)/(hi-lo)).toFixed(2)};
}
const x=scale('x',5,0,410),y=scale('y',25,440,108);
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1060" height="552" viewBox="0 0 1060 552" role="img" aria-labelledby="title desc">',
  '<title id="title">Beginner and intermediate error reductions on development games</title>',
  '<desc id="desc">The upper right is better for both groups. The diamond marks the selected setting including a possible fallback to no change.</desc>',
  '<rect width="1060" height="552" fill="#fafbfc"/><g font-family="Segoe UI, sans-serif" fill="#163249" font-size="14">'];
const label=(a,b,s,style='')=>svg.push(`<text x="${a}" y="${b}" ${style}>${s}</text>`);
const line=(a,b,c,d,zero)=>svg.push(`<path d="M${a} ${b}L${c} ${d}" stroke="${zero?'#455b69':'#d6dfe6'}"/>`);
const mid='text-anchor="middle"';
label(36,35,'How much error can we remove in each group?', 'font-size="24" font-weight="700"');
label(36,60,'Development only · 240 settings per engine · Positive numbers mean lower mean absolute error than E284.');
label(0,0,'Below 800 · points saved',mid+' transform="translate(22 274) rotate(-90)"');
label(530,495,'1000–1799 · points saved',mid);
for(const [i,points] of sets.entries()){
  const left=87+i*515;
  label(left,92,['Stockfish 19','Stockfish 18'][i],'font-size="17" font-weight="700"');
  svg.push(`<g transform="translate(${left} 0)">`);
  for(const t of y.ticks){
    line(0,y.pos(t),410,y.pos(t),!t);
    label(-10,y.pos(t)+5,t,'text-anchor="end"');
  }
  for(const t of x.ticks){
    line(x.pos(t),108,x.pos(t),440,!t);
    label(x.pos(t),462,t,mid);
  }
  for(const p of points.sort((a,b)=>a.safe-b.safe)){
    svg.push(`<circle cx="${x.pos(p.x)}" cy="${y.pos(p.y)}" r="3.3" fill="${p.safe?'#008477':'#6d83a0'}" opacity="${p.safe?1:.53}"/>`);
  }
  const picked=points.find(p=>p.picked);
  svg.push(`<path transform="translate(${x.pos(picked.x)} ${y.pos(picked.y)})" d="M0 -9L9 0L0 9L-9 0Z" fill="#b84806" stroke="white" stroke-width="2"/></g>`);
  const best=a=>a.sort((a,b)=>b.y-a.y)[0];
  console.log({picked,eligible:points.filter(p=>p.safe).length,largest:best(points),noMiddleLoss:best(points.filter(p=>p.x>=0))});
  const {base,alternatives}=Object.values(results)[i];
  const gain=(v,k)=>base[k].abs-v.stats[k].abs;
  const improve=alternatives.filter(v=>v.gain>0).sort((a,b)=>b.gain-a.gain);
  const neutral=improve.filter(v=>gain(v,'middle')>=0);
  const qualify=neutral.filter(v=>gain(v,'middle')>=4);
  const at30=improve.filter(v=>v.gain>=30);
  const safest=a=>a.slice().sort((a,b)=>gain(b,'middle')-gain(a,'middle'))[0];
  const describe=v=>v&&[v.setting,...['beginner','lower','middle','midLow','midHigh','upper','ordinary']
    .map(k=>Number(gain(v,k).toFixed(2)))];
  console.log(JSON.stringify({gains:improve.length,neutral:neutral.length,margin:qualify.length,
    at30:at30.length,best:describe(improve[0]),leastCost:describe(safest(at30)),
    bestNeutral:describe(neutral[0]),bestMargin:describe(qualify[0])}));
}
for(const [i,name] of ['Other settings','Eligible','Selected or fallback'].entries()){
  const left=267+i*200;
  svg.push(i===2?`<path transform="translate(${left} 523)" d="M0 -7L7 0L0 7L-7 0Z" fill="#b84806"/>`:
    `<circle cx="${left}" cy="523" r="5" fill="${i?'#008477':'#6d83a0'}"/>`);
  label(left+12,528,name);
}
svg.push('</g></svg>');
const bytes=svg.join('\n')+'\n';
const dest=study+'/tradeoffs.svg';
if(process.argv[2]==='verify')assert.equal((await readFile(dest,'utf8')).replaceAll('\r\n','\n'),bytes);
else await writeFile(dest,bytes,{flag:'wx'});
console.log(hash(bytes));
