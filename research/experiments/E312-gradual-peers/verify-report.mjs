// Check retained aggregates and exercise the offline report without loading any games.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {weight} from './model.mjs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const raw=read('results.json'),{performance:p,tactics}=JSON.parse(raw);
for(const name of ['train','replay']){
  const meta=JSON.parse(read(name+'.json'));
  assert.equal(createHash('sha256').update(raw).digest('hex'),meta.result);
}
for(const s of Object.values(p.screens)){
  for(const name of ['wdl','accuracy','refit','ending','smooth','reduced','guard']){
    const t=s[name];
    assert.equal(t.kept+t.resolved,s.ending.cuts);
    assert.equal(t.kept+t.newCuts,t.cuts);
    assert(t.cut300<=t.cut100&&t.cut100<=t.cuts&&t.cuts<=s.below);
  }
  assert.equal(s.guard.cuts,0);
}
for(const name of ['below','cuts','kept','newCuts','resolved']){
  const n=s=>name==='below'?s.below:s.reduced[name];
  assert.equal(['below','lower','midLow','midHigh','upper'].reduce((sum,k)=>sum+n(p.screens[k]),0),n(p.screens.all));
}
for(const t of Object.values(tactics)){
  assert.equal(t.all.n,t.capture.n+t.other.n);
  for(const s of Object.values(t)){
    assert.equal(s.n,Object.values(s.matrix).reduce((a,b)=>a+b,0));
    assert.equal(s.bothLarge,s.matrix.large_large??0);
    assert.equal(s.only19,(s.matrix.small_large??0)+(s.matrix.moderate_large??0));
    assert.equal(s.only18,(s.matrix.large_small??0)+(s.matrix.large_moderate??0));
  }
}
const {window:w}=new JSDOM(read('report.html'),{runScripts:'dangerously'});
try{
  const get=id=>w.document.getElementById(id);
  const el=get('group'),fmt=x=>x.toLocaleString('en-US');
  assert.equal(el.options.length,7);
  for(const option of el.options){
    el.value=option.value;el.dispatchEvent(new w.Event('change'));
    const s=p.screens[el.value],r=p.ranks[el.value];
    const expected=['accuracy','ending','smooth','reduced','guard'].map(k=>[
      ...['cuts','resolved','newCuts','cut100'].map(v=>fmt(s[k][v])),(r[k].rate*100).toFixed(1)+'%']);
    assert.deepEqual([...get('changes').rows].map(row=>[...row.cells].slice(1).map(c=>c.textContent)),expected);
    assert.deepEqual(['below','hard','players','both'].map(k=>get(k).textContent),
      [s.below,s.ending.cuts,s.ending.players,s.reduced.kept].map(fmt));
    assert(!/NaN|undefined/.test(w.document.querySelector('section').textContent));
  }
  for(let i=0;i<=200;i++){
    get('chance').value=i/2;get('chance').dispatchEvent(new w.Event('input'));
    assert.equal(get('weight').textContent,(i/200).toFixed(3)+' expected points → '+(100*weight(i/200)).toFixed(1)+'% of normal weight');
  }
  console.log('Both hashes, cut overlaps, tactical tables, seven cohorts and 201 slider settings match.');
}finally{w.close()}
