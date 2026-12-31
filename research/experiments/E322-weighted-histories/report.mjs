import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';

const file=k=>new URL(k,import.meta.url);
const read=k=>readFileSync(file(k),'utf8').replaceAll('\r\n','\n');
const digest=b=>createHash('sha256').update(b).digest('hex');
const stages=['features','train','holdout','test'];
for(const stage of stages){
  const a=JSON.parse(read(stage+'.json')),b=JSON.parse(read(stage+'-replay.json'));
  assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
  for(const k of Object.keys(a))if(!['stage','durationMs','command'].includes(k))assert.deepEqual(a[k],b[k]);
  assert.equal(digest(read(stage+'-results.json')),a.result);
  if(a.features)assert.equal(digest(readFileSync(file(stage+'.json.gz'))),a.features.sha256);
  if(a.model)assert.equal(digest(readFileSync(file('models.json.gz'))),a.model.sha256);
}
const groups=['under2000','general','below','generalBelow','lower','midLow','midHigh','upper','high'];
const data=['test','train'].map(stage=>{
  const {summary,details,finalists}=JSON.parse(read(stage+'-results.json'));
  assert.equal(finalists.selected,'base');
  assert.equal(Object.keys(summary).length,68);
  for(const [k,v] of Object.entries(details))for(const g of groups){
    assert.equal(v[g].next.mae,summary[k].mae[g]);
    assert(Math.abs(v[g].gain.gain-(v[g].base.mae-v[g].next.mae))<1e-6);
  }
  for(const [key,r] of Object.entries(summary)){
    assert(!r.screen.pass,key);
    assert.equal(r.screen.harm,!!(r.raw.further+r.shown.further+r.extra+r.extraShown));
  }
  const compact=r=>[...groups.map(g=>Number(r.mae[g].toFixed(4))),r.raw.further,r.shown.further,
    r.shown.helped,r.shown.hurt];
  return {n:groups.map(g=>details.base[g].n),byKey:Object.fromEntries(
    Object.entries(summary).map(([k,v])=>[k,compact(v)]))};
});
const html=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>How much should extra beginner games count?</title>
<style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#f4f4ef;color:#143538}
main{width:min(920px,94%);margin:2rem auto}h1{font-size:clamp(1.7rem,5vw,2.7rem);line-height:1.04;letter-spacing:-.04em;margin:.4rem 0 1rem}
h2{font-size:1.2rem}p{max-width:75ch}header b{font-size:.77rem;letter-spacing:.13em;color:#1c675c}
section{padding:clamp(.8rem,3vw,1.5rem);border-radius:16px;background:#fff;margin-top:1rem}
form{display:flex;flex-wrap:wrap;gap:14px}label{flex:1;min-width:min(100%,184px);font-size:.9rem;font-weight:650}
select{font:inherit;margin-top:5px;width:100%;padding:.68rem;color:inherit;background:white;border:1px solid #6c8686;border-radius:8px}
figure{margin:0;overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td,th{white-space:nowrap;padding:.6rem;text-align:right;border-bottom:1px solid #e1ece9}td:first-child,th:first-child{text-align:left}
tbody tr:first-child{font-weight:bold;background:#e8f3f0}.good{color:#00634c}.bad{color:#a53615}
small{display:block;color:#385955;font-size:.92rem;margin:1rem 0}#effect{padding:.85rem 1rem;background:#edf5f2;border-radius:12px}
a{color:#205d54}* :focus-visible{outline:3px solid #ac5a20;outline-offset:3px}
</style>
<main><header><b>E322 &nbsp; / &nbsp; STOCKFISH 19 LITE &nbsp; / &nbsp; RESEARCH</b>
<h1>How much should extra beginner games count?</h1>
<p>Compare three-game estimates against the average of three E315 scores. All six weights keep the same 1,772 original histories. Only the influence of the 412 additional beginners changes.</p>
<p><strong>No rule passed all protections while retaining half the beginner gains.</strong> The charts describe prior data. The extension stays unchanged.</p></header>
<section><form>
<label>Sample<select id="stage"><option>Exposed test</option><option>Calibration</option></select></label>
<label>Method<select id="kind">
<option value="direct">Direct estimate</option><option value="residual" selected>Residual correction</option>
<option value="agree">Agreement</option>
${[1000,1100,1200].flatMap(c=>[0,100].map(m=>'<option value="low'+c+'m'+m+'">Below '+c+' · margin '+m+'</option>')).join('')}
<option value="tail90">90% margin</option><option value="tail95">95% margin</option></select></label>
<label>Extra training weight<select id="weight"><option value="0">Zero</option><option value="1" selected>1/16</option><option value="2">1/8</option><option value="4">1/4</option><option value="8">1/2</option><option value="16">Full</option></select></label>
</form>
<p id="effect" aria-live="polite"></p>
<h2>Mean absolute error in rating points</h2>
<figure><table><thead><tr><th>Starting rating</th><th>Players</th><th>E315</th><th>Trial</th><th>Change in error</th></tr></thead><tbody id="errors"></tbody></table></figure>
<small>Negative changes mean fewer points of error. General and under-2000 results use sampling weights. Rows overlap. The expanded below-800 group includes 83 extra players only in the exposed test.</small>
</section>
<section><h2>Did the estimate fall when it was already too low?</h2>
<p id="harm"></p><small>Counts cover actual sampled general players. Further cuts include ties. Displayed comparisons round both estimates and recorded ratings to 50 points. These counts do not measure performance in any single game.</small>
<p>Direct models predict the recorded rating. Residual models learn the error left by E315. Agreement requires both predictions to point the same way. The other rules restrict downward corrections.</p>
<a href="RESULT.md">Study notes</a> · <a href="rules.md">Calculation details</a></section></main>
<script>
const data=${JSON.stringify(data)};
const $=id=>document.getElementById(id);
function render(){
  const {n,byKey} = data[$('stage').selectedIndex];
  const r=byKey[$('kind').value+'_w'+$('weight').value],b=byKey.base;
  const delta=(i)=>{const d=r[i]-b[i];return Math.abs(d)<.05?'0.0':(d>0?'+':'')+d.toFixed(1)};
  $('effect').textContent='Error change below 800 was '+delta(2)+' points. At 1000–1399 it was '+delta(5)+' and at 1400–1799 it was '+delta(6)+'.';
  $('errors').replaceChildren();
  ['Under 2000','All general','Below 800 · expanded','Below 800 · general','800–999','1000–1399','1400–1799','1800–1999','2000–2499'].forEach((band,i)=>{
    const row=$('errors').insertRow();
    [band,n[i],b[i].toFixed(1),r[i].toFixed(1),delta(i)].forEach(v=>row.insertCell().textContent=v);
    row.cells[4].className=Number(delta(i))<0?'good':Number(delta(i))>0?'bad':'';
  });
  $('harm').textContent=r[9]+' further cuts before rounding and '+r[10]+' after rounding. Displayed error fell for '+r[11]+' players and rose for '+r[12]+'.';
}
document.querySelectorAll('select').forEach(el=>el.addEventListener('change',render));render();
</script></html>
`;
if(process.argv[2]==='write')writeFileSync(file('report.html'),html,{flag:'wx'});
assert.equal(html,read('report.html'));
const {window}=new JSDOM(html,{runScripts:'dangerously'});
const el=id=>window.document.getElementById(id);
let checks=0;
for(const i of [0,1])for(const kind of el('kind').options)for(const weight of el('weight').options){
  el('stage').selectedIndex=i;el('kind').value=kind.value;el('weight').value=weight.value;
  el('weight').dispatchEvent(new window.Event('change'));
  const r=data[i].byKey[kind.value+'_w'+weight.value];
  assert.equal(el('errors').rows.length,groups.length);
  for(const [j,row] of [...el('errors').rows].entries())assert.equal(row.cells[3].textContent,r[j].toFixed(1));
  assert(el('harm').textContent.startsWith(r[9]+' further cuts before rounding and '+r[10]+' after'));
  checks++;
}
window.close();assert.equal(checks,132);
console.log('Verified frozen outputs and',checks,'offline comparisons.');
