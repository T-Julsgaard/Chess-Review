import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {admit} from '../E300-browser-ratings/cases.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {check,stats} from './check.mjs';

export const study='research/experiments/E307-rating-details';
const prior='research/experiments/E305-rating-preview';
const load=f=>readFile(study+'/'+f,'utf8').then(s=>s.replaceAll('\r\n','\n'));
export async function verify(){
  const {receipt,meta}=await admit();
  const snapshots=[];
  for(const name of ['test','replay']){
    const m=await read(study+'/'+name+'.json');
    assert.equal(m.stage,name);
    assert.equal(m.receipt,hash(json(receipt)));
    assert.deepEqual(m.code,meta.code);
    assert.equal(meta.input,m.input);
    await locked(m.binding,m.revision);
    const before=(await read(prior+'/test-results.json')).rows;
    const raw=await load(name+'-results.json');
    assert.equal(m.result,hash(raw));
    const {rows,checks}=JSON.parse(raw);
    assert.deepEqual(checks,stats(rows,name));
    assert(checks.withinLimit);
    assert.equal(before.length,34);
    for(const row of rows)check(row,before);
    snapshots.push({record:m,rows:rows.map(({cost,elapsedMs,...row})=>row)});
  }
  const [a,b]=snapshots;
  for(const k of ['origin','input','revision','hook','browser','export','binding','receipt','version'])
    assert.deepEqual(a.record[k],b.record[k]);
  assert.deepEqual(a.rows,b.rows);
  const out='research/runs/E307/review-'+Date.now();
  await mkdir(out,{recursive:true});
  await writeFile(out+'/receipt.json',json(receipt),{flag:'wx'});
  const data=a.rows.map(({build,name,side,contents,t,mode,game})=>({build,name,side,contents,mode,game,
    published:{w:display(t.w.raw),b:display(t.b.raw)},
    acc:{w:t.w.accuracy,b:t.b.accuracy}}));
  const html=(await load('template.html')).replace('/*STYLE*/',()=>loadCss)
    .replace('/*CONTROLS*/',()=>buttons)
    .replace('/*CASES*/[]',()=>JSON.stringify(data).replaceAll('<','\\u003c'));
  assert(html.includes('function createButton('));
  const code=await fingerprints(['template.html','preview.css','dialog.mjs','verify.mjs'].map(k=>study+'/'+k));
  await writeFile(out+'/run.json',json({revision:head(),code,node:process.version,result:hash(html),
    role:'local preview',command:'node '+study+'/verify.mjs',input:a.record.result,repeat:b.record.result,
    receipt:a.record.receipt,observations:hash(json(a.rows))}));
  return {html,data,out,observations:hash(json(a.rows))};
}
const loadCss=await load('preview.css');
const buttons=(await load('dialog.mjs')).replaceAll('export function','function');
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {html,out,observations}=await verify();
  if(process.argv[2]==='write')await writeFile(study+'/review.html',html,{flag:'wx'});
  else assert.equal(html,await load('review.html'));
  console.log(out,hash(html),observations);
}
