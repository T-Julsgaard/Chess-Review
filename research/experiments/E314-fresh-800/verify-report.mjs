// Local evidence checks. No inputs from individual games.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const raw=read('results.json'),r=JSON.parse(raw);
const meta=JSON.parse(read('test.json')),replay=JSON.parse(read('replay.json'));
for(const k of Object.keys(meta))if(!['stage','command','durationMs'].includes(k))
  assert.deepEqual(meta[k],replay[k],k);
assert.equal(createHash('sha256').update(raw).digest('hex'),meta.result);
assert.equal(r.screen.games,r.screen.players*3);
assert.equal(r.coverage.roots,r.composition.decisions);
assert.equal(r.ranks.all.n,r.strong.pairs+r.ordinary.pairs);
assert.equal(r.deciles.reduce((a,b)=>a+b),r.screen.games);
for(const k of ['shipped','ending','accuracy','smooth','five','fiveSoft']){
  assert.equal(r.frequency[k].same,r.screen[k].same);
  for(const s of Object.values(r.ranks)){
    assert.equal(s[k].wins+s[k].ties+s[k].losses,s.n);
    assert.equal(s[k].rate,s.n?(s[k].wins+.5*s[k].ties)/s.n:null);
  }
  for(const t of [r.strong,r.ordinary]){
    const a=t[k];
    assert.equal(a.either,a.cleanHigh+a.worseLow-a.both);
    assert(a.cleanHigh+a.cleanLow<=t.pairs&&a.worseHigh+a.worseLow<=t.pairs);
    assert(a.opposite<=a.cleanLow+a.worseHigh);
  }
}
const dom=new JSDOM(read('report.html'),{runScripts:'dangerously'});
const doc=dom.window.document;
const get=id=>doc.getElementById(id);
const pick=(id,v)=>{get(id).value=v;get(id).dispatchEvent(new dom.window.Event('change'))};
for(const [k,v] of Object.entries(JSON.parse(get('data').textContent)))assert.deepEqual(v,r[k],k);
for(const [key,series] of Object.entries(r.ranks))for(const mode of ['','Raw']){
  pick('mode',mode);pick('sample',key);
  assert.equal(get('ranking').children.length,series.n?8:0);
  if(series.n)assert.equal(get('ranking').querySelector('.primary b').textContent,
    (100*series['fiveSoft'+mode].rate).toFixed(2)+'%');
}
for(const k of ['ordinary','strong']){
  pick('contrast',k);assert.equal(get('tails').children.length,8);
  assert.equal(get('tailCount').textContent,r[k].pairs.toLocaleString('en-US')+' pairs');
}
assert.equal(get('frequency').children.length,7);
assert(!/undefined|NaN|@@/.test(doc.body.textContent));
dom.window.close();
console.log('Verified both runs, totals, all views and embedded aggregates');
