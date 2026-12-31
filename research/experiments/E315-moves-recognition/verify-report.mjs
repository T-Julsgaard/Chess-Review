// Aggregate verification only. No game inputs or trained parameters.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const digest=raw=>createHash('sha256').update(raw).digest('hex');
const results={};
for(const name of ['train','D019','D020','D021']){
  const a=JSON.parse(read(name+'.json')),b=JSON.parse(read(name+'-replay.json'));
  for(const k of Object.keys(a))if(!['command','stage','durationMs'].includes(k))assert.deepEqual(a[k],b[k],k);
  const bytes=read(name+'-results.json');
  assert.equal(digest(bytes),a.result);
  if(name==='train')continue;
  const r=results[name]=JSON.parse(bytes);
  for(const s of Object.values(r.scores)){
    for(const k of ['direct','guard','base']){
      const m=s[k];
      assert(Math.abs(m.gain.gain-(s.shipped.mae-m.mae))<1e-7);
      assert(m.visibleCuts<=m.visible&&m.visible100<=m.visibleCuts&&m.lowCuts<=m.already);
      assert(m.over+m.under<=s.n&&m.helped+m.hurt<=s.n);
    }
    assert(s.guard.over<=s.shipped.over&&s.guard.under>=s.shipped.under);
  }
}
const {performance:p,review:q}=results.D021;
assert.equal(p.all.n,529);assert.equal(p.exceptional.n,95);
assert.equal(q.short+Object.values(q.eligible).reduce((a,b)=>a+b),529);
assert.equal(q.total,Object.values(q.chosen).reduce((a,b)=>a+b));
assert.equal(p.games,2160);
for(const k of ['all','exceptional','mate','mateSame','missedOnly','material']){
  const s=p[k];
  for(const x of Object.values(s).filter(a=>typeof a==='object')){
    assert(x.wins+x.ties<=s.n&&x.opposite<=s.n);
    assert.equal(x.rate,s.n?(x.wins+.5*x.ties)/s.n:null);
    assert(x.both<=Math.min(x.high,x.low));
  }
}
const dom=new JSDOM(read('report.html'),{runScripts:'dangerously'});
const el=id=>dom.window.document.getElementById(id);
assert.deepEqual(JSON.parse(el('data').textContent),results);
for(const key of ['panel','evidence']){
  for(const option of el(key).options){
    el(key).value=option.value;el(key).dispatchEvent(new dom.window.Event('change'));
    if(key==='panel'){
      assert.equal(el('errors').children.length,4);
      const [d,b]=option.value.split('.');
      assert.equal(el('chart').querySelector('.candidate strong').textContent,results[d].scores[b].direct.mae.toFixed(1));
    }else{
      assert.equal(el('compare').children.length,8);
      assert.equal(el('pairs').textContent.split(' ')[0],String(p[option.value].n));
    }
    assert(!/undefined|NaN|@@/.test(dom.window.document.body.textContent));
  }
}
dom.window.close();
console.log('Verified four pairs of hashes, counts and all 14 offline views');
