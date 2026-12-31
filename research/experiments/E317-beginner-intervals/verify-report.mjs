import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
for(const stage of ['train','test','transport']){
  const a=JSON.parse(read(stage+'.json')),b=JSON.parse(read(stage+'-replay.json'));
  for(const k of Object.keys(a))if(!['command','stage','durationMs'].includes(k))assert.deepEqual(a[k],b[k]);
  assert.equal(a.result,createHash('sha256').update(read(stage+'-results.json')).digest('hex'));
}
const test=JSON.parse(read('test-results.json')),transport=JSON.parse(read('transport-results.json'));
const train=JSON.parse(read('train-results.json')),manifest=JSON.parse(read('../../datasets/D022-beginner-intervals/manifest.json'));
assert.equal(train.games+test.games,manifest.games);
assert.equal(test.games,test.one.people*3);
assert.equal(test.games,test.three.people*3);
assert.equal(transport.all.games,5160);assert.equal(transport.general.games,3600);
for(const h of ['one','three']){
  const s=test[h].scores;
  assert.equal(s.general.n,1000);
  assert.equal(Object.values(s).reduce((a,p)=>a+p.n,0)-1000,test[h].people);
  for(const [k,p] of Object.entries(s)){
    for(const a of Object.values(p.ranges)){
      assert.equal(a.raw.n,p.n);assert.equal(a.all.n,p.n);assert(a.all.hits>=a.raw.hits);
      assert(a.shown.n<=p.n);
      for(const row of [a.all,a.shown]){
        assert.equal(row.hits+row.above+row.below,row.n);
        if(row.n)assert(row.low<=row.rate+1e-8&&row.high>=row.rate-1e-8);
      }
    }
    const t=transport[h][k];
    for(const [n,base,adjusted] of [[p.n,p.plain,p.local],[t.n,t.base,t.adjusted],[t.n,t.shipped,t.vsShipped]]){
      assert(Math.abs(base.mae-adjusted.mae-adjusted.gain.gain)<1e-7);
      assert(adjusted.hurt+adjusted.helped<=n);
      assert(adjusted.further<=adjusted.cuts&&adjusted.furtherShown<=adjusted.visible);
    }
  }
}
const dom=new JSDOM(read('report.html'),{runScripts:'dangerously'});
const el=id=>dom.window.document.getElementById(id);
assert.deepEqual(JSON.parse(el('data').textContent),{test,transport});
let views=0;
for(const g of el('group').options)for(const h of el('horizon').options)for(const k of el('method').options){
  el('group').value=g.value;el('horizon').value=h.value;el('method').value=k.value;
  el('method').dispatchEvent(new dom.window.Event('change'));
  const root=el('view'),s=test[h.value].scores[g.value],t=transport[h.value][g.value];
  assert.equal(root.querySelectorAll('table').length,4);
  assert.equal(root.querySelectorAll('i').length,6);
  assert(root.textContent.includes(s.local.mae.toFixed(1)));
  assert(root.textContent.includes(t.adjusted.mae.toFixed(1)));
  assert(root.textContent.includes((s.ranges[k.value].shown.n/s.n*100).toFixed(1)+'%'));
  assert(!/undefined|NaN|@@/.test(root.textContent));views++;
}
dom.window.close();
assert.equal(views,36);
console.log('Verified three matched runs, denominators, gains and',views,'offline views');
