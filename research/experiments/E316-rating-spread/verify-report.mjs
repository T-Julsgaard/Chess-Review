import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
for(const stage of ['train','test']){
  const a=JSON.parse(read(stage+'.json')),b=JSON.parse(read(stage+'-replay.json'));
  for(const k of Object.keys(a))if(!['command','stage','durationMs'].includes(k))assert.deepEqual(a[k],b[k]);
  assert.equal(a.result,createHash('sha256').update(read(stage+'-results.json')).digest('hex'));
}
const r=JSON.parse(read('test-results.json'));
assert.equal(r.all.games,5160);assert.equal(r.general.games,3600);
for(const s of [r.one.scores,r.three.scores]){
  assert.equal(s.general.n,1200);
  assert.equal(Object.values(s).reduce((a,p)=>a+p.n,0)-1200,1720);
  for(const p of Object.values(s)){
    assert(Math.abs(p.direct.mae-p.spread.mae-p.spread.vsDirect.gain)<1e-7);
    for(const k of ['direct','spread','base','shipped']){
      assert(p[k].over+p[k].under<=p.n);
      assert(Math.abs(p[k].bias)<=p[k].mae+1e-8);
    }
  }
}
const dom=new JSDOM(read('report.html'),{runScripts:'dangerously'});
const el=id=>dom.window.document.getElementById(id);
assert.deepEqual(JSON.parse(el('data').textContent),r);
for(const id of ['sample','group']){
  for(const option of el(id).options){
    el(id).value=option.value;el(id).dispatchEvent(new dom.window.Event('change'));
    if(id==='group'){
      assert.equal(el('counts').children.length,8);
      assert.equal(el('chart').querySelectorAll('i').length,8);
      assert(el('chart').textContent.includes(r.three.scores[option.value].spread.mae.toFixed(1)));
    }else{
      assert.equal(el('ranking').children.length,7);
      assert(el('head').textContent.includes(r[option.value].mate.n+' pairs'));
    }
    assert(!/undefined|NaN|@@/.test(dom.window.document.body.textContent));
  }
}
dom.window.close();
console.log('Verified both runs, totals and eight offline views');
