import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {digest,read,report} from './report.mjs';

for(const stage of ['train','test']){
  const a=JSON.parse(read(stage+'.json')),b=JSON.parse(read(stage+'-replay.json'));
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
  for(const k of Object.keys(a))if(!['command','stage','durationMs'].includes(k))assert.deepEqual(a[k],b[k]);
  assert.equal(a.result,digest(read(stage+'-results.json')));
  if(stage==='train')assert.equal(a.model.sha256,digest(readFileSync(new URL('models.json.gz',import.meta.url))));
}
const test=JSON.parse(read('test-results.json'));
const ids=['general','below','generalBelow','lower','midLow','midHigh','upper'];
const methods=['groups','matched','tacticalAverage','shipped','scaled','scaledMatched','scaledTactical','guarded'];
const close=(a,b)=>assert(Math.abs(a-b)<1e-6);
const summary=id=>test.groups[id]??test[id];
const overall=summary('general');
close(overall.weighted,8000);assert.equal(overall.crossings,0);
const natural=ids.slice(2).map(summary);
assert.equal(natural.reduce((sum,g)=>sum+g.n,0),overall.n);
assert.equal(summary('below').n,test.generalBelow.n+test.supplementBelow.n);
for(const key of ['base','plain','rich']){
  close(overall[key].mae,natural.reduce((s,g)=>s+g[key].mae*g.weighted,0)/8000);
}
for(const t of [800,1000]){
  const a=overall.alerts[t];
  assert.equal(a.positives.n,test.generalBelow.n+(t===1000?test.groups.lower.n:0));
  close(a.prevalence,a.positives.n/8000);
  for(const c of Object.values(a.cuts)){
    close(c.truePositive.weighted+c.falsePositive.weighted,c.flags.weighted);
    if(c.flags.n)close(c.precision,c.truePositive.n/c.flags.weighted);
    else assert.equal(c.precision,null);
  }
}
const html=read('report.html');
assert.equal(html,report());
assert(!/https?:|<script[^>]+src=|fetch\(/i.test(html));
const {window}=new JSDOM(html,{runScripts:'dangerously'});
const $=id=>window.document.getElementById(id);
function choose(id,i){
  $(id).selectedIndex=i;$(id).dispatchEvent(new window.Event('change'));
}
let checks=0;
for(const [i,id] of ids.entries()){
  choose('band',i);
  const a=summary(id);
  assert($('sample').textContent.startsWith(a.n+' scored'));
  for(const [j,key] of methods.entries()){
    choose('comparison',j);
    const b=j===0?a:test[key][id];
    for(const [k,[from,to,v]] of [['base','plain','plain'],['base','rich','rich'],['plain','rich','richVsPlain']].entries()){
      if(a.n)close(b[from].mae-b[to].mae,b[v].gain.gain);
      choose('pair',k);
      assert($('harm').textContent.includes('affected '+b[v].raw.sampled.further+' players'));
      assert($('change').textContent.length>10);
      assert.equal($('score').tBodies[0].rows.length,3);
      if(a.n)assert(Math.abs(Number($('score').tBodies[0].rows[2].cells[1].textContent)-b.rich.mae)<.051);
      checks++;
    }
  }
  for(const [j,t] of [800,1000].entries())for(const [k,c] of [.5,.2].entries()){
    choose('threshold',j);choose('cut',k);
    const rates=$('rates').querySelectorAll('strong'),source=a.alerts[t].cuts[c];
    assert.equal(rates[0].textContent,String(source.truePositive.n));
    assert.equal(rates[1].textContent,String(source.falsePositive.n));
    if(i||!source.flags.n)assert.equal(rates[4].textContent,'—');
    else assert(Math.abs(parseFloat(rates[4].textContent)-source.precision*100)<.051);
    assert(!/NaN|undefined|Infinity/.test(window.document.querySelector('main').textContent));
    checks++;
  }
}
window.close();
console.log('Verified matched runs, aggregate arithmetic and',checks,'offline view checks.');
