// Post-run integrity checks. Only the aggregate reports and synthetic moves are needed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {measures} from './model.mjs';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const results=read('results.json'), {performance:p}=JSON.parse(results);
const hash=createHash('sha256').update(results).digest('hex');
for(const file of ['train.json','replay.json'])assert.equal(hash,JSON.parse(read(file)).result);
const {window:w}=new JSDOM(read('report.html'),{runScripts:'dangerously'});
try{
  const d=w.document,el=d.getElementById('group');
  assert.deepEqual([...el.options].map(o=>o.value).sort(),Object.keys(p.screens).sort());
  for(const opt of el.options){
    el.value=opt.value;
    el.dispatchEvent(new w.Event('change'));
    const s=p.screens[opt.value],g=opt.value==='all'?p.all:p.subsets[opt.value];
    const keys=['shipped','wdl','accuracy','ending','moves'];
    const bars=[...d.querySelectorAll('#chart b')].map(b=>b.textContent);
    assert.deepEqual(bars,keys.map(k=>(100*g[k].rate).toFixed(1)+'%'));
    for(const [id,models,columns] of [
      ['changes',keys.slice(0,4),['up100','down100','samePrefix']],
      ['shifts',keys.slice(1,4),['up300','down300','lowerAgain']]
    ]){
      const cells=[...d.querySelectorAll('#'+id+' tr')].map(r=>[...r.cells].slice(1).map(c=>c.textContent));
      assert.deepEqual(cells,models.map(k=>columns.map(c=>String(s[k][c]))));
    }
    assert(!/NaN|undefined/.test(d.getElementById('results').textContent));
  }
  console.log('Both result hashes and all',el.options.length,'report groups match.');
}finally{w.close()}

// Post-registration illustration of the cutoff. The added decision is a best move.
const turn=(quality,bestExpected,played)=>({eligible:true,quality,bestExpected,played,loss:bestExpected-played});
const final=turn(100,0,0);
const before=[...Array(11).fill(turn(80,.6,.5)),turn(0,.5,0),final,final,final];
const a=measures(before),b=measures([...before,final]);
assert.deepEqual([a.trim,b.trim],[false,true]);
assert(a.accuracy<b.accuracy&&a.ending>b.ending);
assert.deepEqual([a.ending,b.ending,b.accuracy].map(x=>x.toFixed(2)),['78.67','73.33','80.00']);
console.log('Reproduced the synthetic cutoff discontinuity.');
