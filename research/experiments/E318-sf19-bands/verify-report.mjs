import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
for(const stage of ['train','test','history']){
  const a=JSON.parse(read(stage+'.json')),b=JSON.parse(read(stage+'-replay.json'));
  for(const k of Object.keys(a))if(!['command','stage','durationMs'].includes(k))assert.deepEqual(a[k],b[k]);
  assert.equal(a.result,createHash('sha256').update(read(stage+'-results.json')).digest('hex'));
}
const test=JSON.parse(read('test-results.json')),history=JSON.parse(read('history-results.json'));
assert.equal(test.n,1756);assert.equal(history.one.n,1720);assert.equal(history.three.n,1720);
const names=['below','lower','midLow','midHigh','upper'];
const sum=a=>a.reduce((s,v)=>s+v,0);
for(const data of [test,history.one,history.three]){
  const {classification,estimates}=data;
  assert.equal(estimates.general.n,1200);
  assert.equal(sum(names.map(k=>estimates[k].n)),data.n);
  for(const s of Object.values(estimates))for(const x of [s.rawCap,s.adjusted]){
    assert(Math.abs(s.sequence.mae-x.mae-x.gain.gain)<1e-8);
    assert(x.helped+x.hurt<=x.cuts&&x.cuts<=s.n);
    assert(x.further<=x.hurt&&x.furtherShown<=x.visible);
  }
  for(const m of Object.values(classification)){
    const n=estimates.general.n;
    assert.equal(m.general.full.n,n);
    for(const [i,k] of names.entries()){
      const a=estimates[k].n;
      assert.equal(sum(m.matrix[i]),a);assert.equal(sum(m.selective[i]),a);
      assert.equal(m.matrix[i][i],m.byBand[k].full.hits);
      assert.equal(m.selective[i][i],m.byBand[k].shown.hits);
      assert.equal(a-m.selective[i][5],m.byBand[k].shown.n);
    }
    for(const e of Object.values(m.events)){
      const {recall,precision,falsePositive}=e.general;
      assert.equal(recall.n+falsePositive.n,n);
      assert.equal(recall.hits,precision.hits);
      assert.equal(precision.n,recall.hits+falsePositive.hits);
      if(!e.curve)continue;
      assert.equal(sum(e.reliability.map(r=>r.n)),n);
      assert.equal(sum(e.reliability.map(r=>r.hits)),recall.n);
      assert.equal(e.curve.length,6);
      assert.deepEqual(e.curve[4].precision,precision);
      assert.deepEqual(e.curve[4].recall,recall);
      for(let j=1;j<e.curve.length;j++){
        const a=e.curve[j-1],b=e.curve[j];
        assert(a.precision.n>=b.precision.n&&a.recall.hits>=b.recall.hits);
      }
    }
  }
}
const dom=new JSDOM(read('report.html'),{runScripts:'dangerously'});
const el=id=>dom.window.document.getElementById(id);
assert.deepEqual(JSON.parse(el('data').textContent),{test,history});
let views=0;
for(const d of el('dataset').options)for(const m of el('model').options)for(const t of el('event').options){
  el('dataset').value=d.value;el('model').value=m.value;el('event').value=t.value;
  el('event').dispatchEvent(new dom.window.Event('change'));
  const r=d.value==='test'?test:history[d.value];
  const e=r.classification[m.value].events[t.value];
  for(const [i,c] of e.curve.entries()){
    el('slider').value=String(i);el('slider').dispatchEvent(new dom.window.Event('input'));
    const root=el('view'),cards=root.querySelectorAll('article strong');
    assert.equal(root.querySelectorAll('table').length,6);
    assert.equal(cards[0].textContent,String(c.precision.n));assert.equal(cards[1].textContent,String(c.precision.hits));
    assert.equal(el('cut').textContent,(100*c.cut).toFixed(1)+'%');
    assert(!/undefined|NaN|@@|Infinity/.test(root.textContent));views++;
  }
}
dom.window.close();
assert.equal(views,144);
console.log('Verified three paired runs, denominators, thresholds and',views,'offline views');
