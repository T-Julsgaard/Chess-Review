import assert from 'node:assert/strict';
import {availableParallelism} from 'node:os';
import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {head,read,json,hash,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {decodeScores,validate} from './proof.mjs';
import {bands,cuts} from './cuts.mjs';

const [id,mode,...extra]=process.argv.slice(2);
assert.match(id,/^[a-f0-9]{32}$/);
assert(!extra.length&&['build','verify'].includes(mode));
assert.equal(availableParallelism(),1);
const folder='research/experiments/E364-history-limits',parent='research/experiments/E361-six-games';
const {data}=await permission('train');
const revision=head();
const files=['breakdown.md','cuts.mjs','cuts.test.mjs','report.mjs','view.html'].map(p=>folder+'/'+p);
const source=await fingerprints(files);
await locked(source,revision);
const a=await matched(parent,'train','train',data.receipt);
const b=await matched(folder,'train','train',data.receipt);
assert.equal(a.result,b.source);assert.equal(a.scoreCache,b.scoreCache);
assert.deepEqual(a.proof,b.proof);
const prior=await read(parent+'/train-results.json'),bounds=await read(folder+'/train-results.json');
const template=await readFile(folder+'/view.html','utf8');
const errors=[];
const round=v=>{assert(Number.isFinite(v));return Number(v.toFixed(5));};
let output;
for(const stage of ['main','replay']){
  const path='research/runs/E361/'+id+'/'+stage+'/research/runs/E361/'+stage+'/';
  const header=await read(path+'run.json');
  assert.deepEqual(header,await read(parent+(stage==='main'?'/train.json':'/train-replay.json')));
  assert.equal(hash(await readFile(path+'receipt.json')),a.receipt);
  assert.equal(hash(await readFile(path+'results.json')),a.result);
  const rows=decodeScores(await readFile(path+'scores.json.gz'),a.scoreCache,a.proof.scores);
  validate(rows,a);
  const payload={};
  for(const key of ['direct','base','shipped'])for(const scale of ['raw','shown']){
    payload[key+scale]=bands.map(band=>{
      const name=band[0],group=prior.groups[name],obs=group[key][scale];
      const check=bounds.methods[key].groups[name][scale].original;
      const delta=obs.vsThree[6],ci=delta.interval;
      const item=cuts(rows,key,scale,band);
      assert.equal(item.n,group.n);
      assert.equal(item.total,delta.cuts);assert.equal(item.total,check.counts.cut);
      assert.equal(item.further,delta.further);assert.equal(item.further,check.counts.further);
      assert(item.better<=delta.better&&item.same<=delta.tied&&item.worse<=delta.worse);
      return {...item,three:round(check.first),six:round(check.actual),gain:round(delta.gain),
        lo:round(ci.lower),hi:round(ci.upper),closer:delta.better,farther:delta.worse,tied:delta.tied,
        high:check.counts.highBoth,low:check.counts.lowBoth,minimum:round(check.minimum)};
    });
  }
  const bytes=JSON.stringify(payload);
  assert(!bytes.includes('<'));
  const html=template.replace('/*DATA*/',bytes).replace('PARENT_HASH',a.result).replace('STUDY_HASH',b.result)
    .replace('SOURCE_HASH',hash(json(source)));
  if(output)assert.equal(hash(html),hash(output));
  output=html;
}
const consoleProxy=new VirtualConsole();
consoleProxy.on('jsdomError',e=>errors.push(e.message));
const {window}=new JSDOM(output,{runScripts:'dangerously',virtualConsole:consoleProxy});
const select=s=>window.document.querySelector(s);
let count=0;
for(const key of ['direct','base','shipped'])for(const scale of ['raw','shown']){
  select('#model').value=key;select('#scale').value=scale;
  select('#model').dispatchEvent(new window.Event('change'));
  const buttons=window.document.querySelectorAll('#groups button');
  assert.equal(buttons.length,8);
  for(const [i,el] of [...buttons].entries()){
    el.click();
    assert.equal(el.getAttribute('aria-pressed'),'true');
    assert.equal(select('#detailName').textContent,bands[i][1]);
    const d=prior.groups[bands[i][0]][key][scale].vsThree[6];
    assert.equal(select('#gain').textContent,Math.abs(d.gain).toFixed(2));
    assert.equal(+select('#further').textContent,d.further);
    assert.equal(+select('#cuts').textContent,d.cuts);
    count++;
  }
}
window.close();assert.deepEqual(errors,[]);
assert.equal(head(),revision);
await locked(source,revision);
const dest=folder+'/report.html';
if(mode==='build')await writeFile(dest,output,{flag:'wx'});
assert.equal(hash(await readFile(dest)),hash(output));
console.log(revision,count,'verified views',hash(output));
