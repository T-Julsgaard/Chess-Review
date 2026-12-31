// Rebuild the offline view from aggregate-only results. No game loader.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
export const digest=raw=>createHash('sha256').update(raw).digest('hex');
export function report(){
  const raw=read('test-results.json'),results=JSON.parse(raw);
  assert.equal(digest(raw),JSON.parse(read('test.json')).result);
  const keys=['general','below','generalBelow','lower','midLow','midHigh','upper'];
  const compact=r=>[r.mae,r.bias,r.shownMae];
  const change=r=>[r.gain.gain,r.gain.lower,r.gain.upper,r.raw.sampled.further,
    r.shown.sampled.further,r.raw.sampled.helped,r.raw.sampled.hurt,r.raw.sampled.hurt100];
  const models={
    groups:['E315 average','History','History + tactics'],
    matched:['Matched average','History','History + tactics'],
    tacticalAverage:['Matched average','Average + tactics','History + tactics'],
    shipped:['Shipped SF19 average','E315 average','History + tactics'],
    scaled:['E315 average','History','History + tactics'],
    scaledMatched:['Matched average','History','History + tactics'],
    scaledTactical:['Matched average','Average + tactics','History + tactics'],
    guarded:['E315 average','750 cap','Both caps']
  };
  const bands=keys.map(k=>{
    const main=results.groups[k]??results[k],events={};
    for(const t of [800,1000]){
      events[t]={};
      for(const cut of [.5,.2]){
        const a=main.alerts[t].cuts[cut];
        events[t][cut]=[a.truePositive.n,a.falsePositive.n,a.recall,a.fpr,a.precision,a.flags.effective];
      }
    }
    const comparisons=Object.keys(models).map(v=>{
      const g=v==='groups'?main:results[v][k];
      return [[compact(g.base),compact(g.plain),compact(g.rich)],
        [change(g.plain),change(g.rich),change(g.richVsPlain)]];
    });
    const patterns=k==='general'?null:results.evidence[k].patterns;
    return {n:main.n,e:main.effective,comparisons,events,patterns};
  });
  const payload=JSON.stringify({models:Object.values(models),bands},(_,v)=>
    typeof v==='number'?Number(v.toFixed(7)):v).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Three games · Rating research</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f3ed;color:#172e31;font:16px/1.5 system-ui,sans-serif}
main{width:min(980px,94%);margin:3rem auto}h1,h2,p{margin:0 0 .7rem}h1{font-size:clamp(2rem,4vw,3rem);line-height:1.12;letter-spacing:-.04em}
h2{font-size:1.28rem}header{padding-bottom:1rem}header span{font-size:.77rem;letter-spacing:.13em;font-weight:750;color:#28645a}
p{max-width:79ch}section{border:1px solid #d2dcd3;border-radius:16px;padding:clamp(14px,3vw,26px);background:white;margin:1rem 0}
fieldset{padding:0;border:0;margin:0 0 1rem;display:flex;flex-wrap:wrap;gap:12px}
label{flex:1;min-width:min(100%,205px);font-size:.84rem;font-weight:650}select{font:inherit;width:100%;margin-top:4px;padding:.7rem;border:1px solid #9faea8;border-radius:8px;color:#163935;background:#fff}
select:focus-visible{outline:3px solid #bf631c;outline-offset:2px}
figure{margin:1rem 0 0;overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:right;font-size:.92rem;padding:10px 8px;border-bottom:1px solid #e6ebe7;white-space:nowrap}th:first-child,td:first-child{text-align:left;padding-left:0}thead th{font-weight:550;color:#48615d}
#score td:nth-child(2){font-weight:750;background:linear-gradient(to right,#d8ede2 var(--bar),transparent var(--bar))}
small,footer{display:block;color:#475f5e;font-size:.91rem;margin-top:.85rem}b{color:#154c44}
#change{font-size:1.1rem;background:#edf5f2;padding:1rem;border-radius:10px}
#rates{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px}
#rates div{background:#edf5f2;border-radius:9px;padding:.8rem}#rates strong{display:block;font-size:1.55rem}
a{color:#1b6458}footer{margin-bottom:2rem}noscript{color:#9e3900}
</style>
<main><header><span>RESEARCH &nbsp; / &nbsp; E321 &nbsp; / &nbsp; STOCKFISH 19 LITE</span>
<h1>What can three games tell us?</h1>
<p>Compare estimates of a player’s recorded blitz rating at the start of the first game. A player can have an extraordinary game at any rating.</p>
<noscript>Enable local JavaScript to view the tables.</noscript></header>
<fieldset><label>Starting rating<select id="band">
<option>General sample</option><option>Below 800 · expanded</option><option>Below 800 · general only</option>
<option>800–999</option><option>1000–1399</option><option>1400–1799</option><option>1800–2499</option></select></label>
<label>Comparison<select id="comparison">
<option>Earlier SF19 model</option><option>Same players, plain average</option><option>Same players, tactics</option>
<option>Shipped SF19 model</option><option>Recalibrated · earlier</option><option>Recalibrated · plain</option>
<option>Recalibrated · tactics</option><option>Automatic cuts</option></select></label></fieldset>
<section><h2>Average error in rating points</h2><p id="sample"></p>
<figure><table id="score"><thead><tr><th>Model</th><th>Absolute error ↓</th><th>Bias</th><th>After rounding</th></tr></thead><tbody></tbody></table></figure>
<small>Shorter bars mean smaller errors. Positive bias means overestimation. The last column uses estimates rounded to 50 points. Matched models use the same fitting players. Recalibration adjusts each model separately on an independent group.</small></section>
<section><h2>Who benefited?</h2>
<label>Inspect a change<select id="pair"></select></label>
<p id="change" aria-live="polite"></p><p id="harm"></p>
<small>Counts refer to actual sampled people. A further cut lowers an estimate that was already at or below the recorded rating. The rounded count compares both numbers on the same 50-point grid. Intervals describe paired variation across players at this rating mix.</small></section>
<section><h2>Could we reliably identify beginners?</h2>
<fieldset><label>Alert for<select id="threshold"><option value="800">Below 800</option><option value="1000" selected>Below 1000</option></select></label>
<label>Minimum probability<select id="cut"><option value="0.5">50% · primary</option><option value="0.2">20% · diagnostic</option></select></label></fieldset>
<div id="rates"></div><small id="warning"></small>
<small>These alerts use the separate tactical classifiers. Recall is the share of actual beginners detected. Precision is the share of alerts that were correct, weighted to the general mix. A dash means unavailable. A zero observed count cannot establish safety.</small></section>
<section id="recurrence"><h2>Which mistakes recurred?</h2><p>Share with the pattern in at least two of three games. Select a rating band above for a closer look.</p><div id="mistakes"></div>
<small>These patterns use legal replies and engine losses. Some sacrifices can still be misclassified. A relationship with rating by itself does not prove a pattern helps a predictor.</small></section>
<footer>July 2026 Lichess blitz · Close matches only · Research only · No live data or extension changes · <a href="RESULT.md">Study notes</a> · <a href="rules.md">Definitions</a></footer>
</main>
<script>
'use strict';
const {bands,models}=${payload};
const $=id=>document.getElementById(id);
const fmt=x=>x==null?'—':x.toFixed(1),pct=x=>x==null?'—':fmt(100*x)+'%';
const pairings=[[0,1],[0,2],[1,2]];
function render(){
  const i=$('band').selectedIndex,j=$('comparison').selectedIndex;
  const {n,e,comparisons,events,patterns}=bands[i],names=models[j];
  const [scores,changes]=comparisons[j],which=$('pair').selectedIndex;
  $('pair').replaceChildren(...pairings.map(([a,b])=>new Option(names[a]+' → '+names[b])));
  const selected=which<0?1:which;
  $('pair').selectedIndex=selected;
  $('sample').textContent=n+' scored players. '+(i===0?'Weighted to the 8,000 eligible histories in the general test group. Effective sample size '+fmt(e)+'.':i===1?'Includes additional players selected by rating.':'Only general test players at this rating.');
  const max=Math.max(1,...scores.map(a=>a[0]));
  const tbody=$('score').tBodies[0];tbody.replaceChildren();
  scores.forEach((v,k)=>{
    const row=tbody.insertRow();
    [names[k],...v.map(fmt)].forEach(s=>row.insertCell().textContent=s);
    row.cells[1].style.setProperty('--bar',100*v[0]/max+'%');
  });
  const [gain,lo,hi,down,rounded,help,hurt,large]=changes[selected];
  $('change').textContent=gain==null?'No observations':(gain>0?'Reduced error by ':gain<0?'Increased error by ':'Changed error by ')+fmt(Math.abs(gain))+' points. '+(lo==null?'Interval unavailable.':'95% interval for improvement from '+fmt(lo)+' to '+fmt(hi)+' points.');
  $('harm').textContent='Closer for '+help+' players and farther away for '+hurt+', including '+large+' whose error increased by at least 100. Further cuts affected '+down+' players before rounding and '+rounded+' after rounding.';
  const [tp,fp,recall,fpr,precision,effective]=events[$('threshold').value][$('cut').value];
  $('rates').replaceChildren(...Object.entries({'True alerts':tp,'False alerts':fp,Recall:pct(recall),'False positive rate':pct(fpr),Precision:pct(precision)}).map(([k,v])=>{
    const d=document.createElement('div'),s=document.createElement('strong');s.textContent=v;d.append(s,k);return d;
  }));
  $('warning').textContent=i?'Select the general sample for a meaningful precision estimate.':'Effective alerts '+fmt(effective)+'. '+(effective<100?'Too few for a supported precision claim.':'Check natural beginner counts in the study notes as well.');
  const patternNames={loose:'Exposed piece',major:'Exposed ≥5 points',missed:'Missed capture',mateAllow:'Allowed mate in one',mateMiss:'Missed mate in one',adverse:'Any of the above'};
  const figure=document.createElement('figure'),table=document.createElement('table');
  const head=table.createTHead().insertRow();
  const columns=i?[i]:[2,3,4,5,6];
  for(const name of ['Pattern',...columns.map(k=>k===2?'Below 800':$('band').options[k].text.split(' ·')[0])]){
    const cell=document.createElement('th');cell.textContent=name;head.append(cell);
  }
  const body=table.createTBody();
  for(const [key,name] of Object.entries(patternNames)){
    const row=body.insertRow();row.insertCell().textContent=name;
    for(const k of columns)row.insertCell().textContent=pct((patterns||bands[k].patterns)[key].recurrent);
  }
  figure.append(table);$('mistakes').replaceChildren(figure);
}
document.querySelectorAll('select').forEach(el=>el.addEventListener('change',render));render();
</script></html>
`;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  writeFileSync(new URL('report.html',import.meta.url),report(),{flag:'wx'});
