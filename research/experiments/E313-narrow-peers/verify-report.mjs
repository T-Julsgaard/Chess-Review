// Aggregate checks only. No games or fitted peers required.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {candidates,methods,weight} from './model.mjs';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const raw=read('results.json'),{performance:p,feedback}=JSON.parse(raw);
for(const name of ['train','replay']){
  const meta=JSON.parse(read(name+'.json'));
  assert.equal(createHash('sha256').update(raw).digest('hex'),meta.result);
}
assert(feedback.decisions===62530&&feedback.nonTop===62530-23548);
assert((feedback.exposedHeavy??0)<=(feedback.quietHeavy??0)&&(feedback.quietHeavy??0)<=feedback.potential);
assert(feedback.potential<=feedback.broad&&feedback.potential<=feedback.trigger);
for(const s of Object.values(p.screens)){
  for(const name of methods){
    const t=s[name];
    assert.equal(t.kept+t.resolved,s.ending.cuts);
    assert.equal(t.kept+t.newCuts,t.cuts);
    assert(t.cut300<=t.cut100&&t.cut100<=t.cuts&&t.cuts<=s.below);
    assert(t.otherUp+t.otherDown<=t.other);
  }
  for(const k of ['after','five']){
    assert.equal(s[k].same,s[k+'Soft'].same);
    assert(s[k].cuts>=s[k+'Soft'].cuts);
  }
}
for(const k of candidates){
  const a=p.screens.all[k],g=p.screens.general[k];
  assert.equal(p.prefix[k],0);
  assert.equal(a.changed,0);
  assert.equal(p.decision[k].pass.fewer,a.cuts<=639);
  assert.equal(p.decision[k].pass.responsive,g.same<=437);
  assert.equal(p.decision[k].pass.severe,a.cut100<=666&&a.up300+a.down300<=1968);
  assert.equal(p.decision[k].pass.beginners,p.screens.below[k].cuts<=33);
  for(const name of ['cuts','kept','newCuts','resolved','tails','other','otherUp','otherDown']){
    assert.equal(['below','lower','midLow','midHigh','upper'].reduce((sum,i)=>sum+p.screens[i][k][name],0),a[name]);
  }
}
const {window:w}=new JSDOM(read('report.html'),{runScripts:'dangerously'});
try{
  const get=id=>w.document.getElementById(id);
  const el=get('group'),model=get('model'),fmt=x=>x.toLocaleString('en-US'),pct=x=>(100*x).toFixed(2)+'%';
  assert.equal(el.options.length,7);
  assert.deepEqual([...model.options].map(opt=>opt.value),candidates);
  for(const opt of el.options){
    el.value=opt.value;el.dispatchEvent(new w.Event('change'));
    const s=p.screens[el.value],r=p.ranks[el.value];
    const expected=['shipped','moves','accuracy','ending','smooth','reduced',...candidates].map(k=>[
      pct(r[k].rate),...(!s[k]||k==='shipped'?['—','—']:[fmt(s[k].cuts),fmt(s[k].cut100)]),s[k]?pct(s[k].same/s.games):'—']);
    assert.deepEqual([...get('results').rows].map(row=>[...row.cells].slice(1).map(c=>c.textContent)),expected);
    for(const k of candidates){
      model.value=k;model.dispatchEvent(new w.Event('change'));
      assert.equal(get('rate').textContent,pct(r[k].rate));
      assert.equal(get('cuts').textContent,fmt(s[k].cuts)+' / '+fmt(s.below));
      assert.equal(get('verdict').textContent.includes('cleared'),p.decision[k].qualifies);
      assert.equal(get('results').querySelectorAll('[aria-current=true]').length,1);
      assert(!/NaN|undefined/.test(w.document.querySelector('main').textContent));
    }
  }
  for(let i=0;i<=80;i++){
    get('chance').value=i/2;get('chance').dispatchEvent(new w.Event('input'));
    assert.deepEqual([...get('weights').querySelectorAll('span:last-child')].map(e=>e.textContent),
      [.35,.10,.05].map(t=>pct(weight(i/200,t))));
  }
  console.log('Both hashes, cut overlaps, seven cohorts, 35 model selections and 81 slider settings match.');
}finally{w.close()}
