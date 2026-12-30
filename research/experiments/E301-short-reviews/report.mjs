import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {admit,study as prior} from '../E300-browser-ratings/cases.mjs';
import {analyze} from './analysis.mjs';
import {read,hash,json,head,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';

export const study='research/experiments/E301-short-reviews';
export async function derive(){
  const {receipt,meta}=await admit();
  const data=await read(study+'/results.json');
  const raw=hash(json(data));
  const test=await read(study+'/test.json');
  const repeat=await read(study+'/replay.json');
  for(const record of [test,repeat]){
    assert.equal(record.receipt,hash(json(receipt)));
    assert.equal(record.result,raw);
    assert.deepEqual(record.code,meta.code);
    await locked(record.binding,record.revision);
  }
  for(const k of ['input','export','revision','hook','browser','binding'])assert.deepEqual(test[k],repeat[k]);
  assert.equal(data.rows.length,5);
  for(const row of data.rows)assert.deepEqual(row.computed,analyze(row.observed));
  const old=await read(prior+'/test-results.json');
  const snapshot={};
  for(const build of ['sf19lite','nnue']){
    const get=name=>old.rows.find(x=>x.build===build&&x.name===name).t.w;
    const prompt=kind=>data.rows.find(x=>x.build===build&&x.source===kind&&x.depth===8);
    const proof=prompt('loss');
    const each={};
    for(const [sample,left,right] of [
      ['loss','loss-context','loss-moves'],['mate','mate-context','mate-moves'],
      ['native','rated','independent'],['high','high','independentHigh'],['sheet','sheet','sheet']]){
      const group=each[sample]={};
      for(const [mode,key] of [['context',left],['moves',right]]){
        const s=get(key);
        const useFixed=s.method==='moves'||build==='sf19lite';
        const first=useFixed?s.top:s.primaryTop;
        const n=useFixed?s.eligible:s.decisions;
        assert(first<=n);
        if(sample==='loss'||sample==='mate'){
          const {computed:c}=prompt(sample);
          assert.equal(c.display[mode],s.text);
          assert.equal(c.n,s.decisions);
        }
        group[mode]={account:s.recorded,active:s.method,old:s.text,first,n,
          decisions:s.decisions,accuracy:s.accuracy,fixed:useFixed};
      }
    }
    const trace=proof.computed.prefix.map((x,i)=>{
      const m=proof.observed.moves[i].fixed;
      return {q:x.quality,raw:x.context,rank:x.percentile,best:m.bestExpected,loss:m.loss};
    });
    snapshot[build]={each,trace};
  }
  const main=snapshot.sf19lite.trace;
  assert.equal(main.length,12);
  assert.equal(main[2].best,main[2].loss);
  assert(main.slice(3).every(x=>x.best===0&&x.loss===0));
  const out='research/runs/E301/report-'+Date.now();
  await mkdir(out,{recursive:true});
  await writeFile(out+'/receipt.json',json(receipt),{flag:'wx'});
  const template=await readFile(study+'/template.html','utf8');
  const html=template.replace('/*SNAPSHOT*/null',JSON.stringify(snapshot)).replaceAll('\r\n','\n');
  assert(html.includes(JSON.stringify(snapshot)));
  await writeFile(out+'/run.json',json({revision:head(),input:raw,stage:'presentation',seed:null,
    code:await fingerprints([study+'/report.mjs',study+'/template.html']),
    receipt:hash(json(receipt)),node:process.version,result:hash(html),command:'node '+study+'/report.mjs'}));
  return {html,snapshot,out};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {html,out}=await derive();
  if(process.argv[2]==='write')await writeFile(study+'/report.html',html,{flag:'wx'});
  else assert.equal((await readFile(study+'/report.html','utf8')).replaceAll('\r\n','\n'),html);
  console.log(out,hash(html));
}
