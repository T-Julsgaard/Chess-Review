import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {permission} from '../E284-high-ratings/source.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';

const root='research/experiments/E344-persistent-errors';
const labels={B:'E315 · Three-game average',H:'E321 · Direct history',shipped:'Current formula on SF19',
  R:'E325 · Residual fit',T:'Tactical information',P:'Recurring mistakes'};
const groups={under2000:'Below 2000',generalBelow:'Below 800',lower:'800–999',midLow:'1000–1399',
  midHigh:'1400–1799',upper:'1800–1999',high:'2000–2499',general:'All natural',below:'Below 800 + extras'};
const file=root+'/report.html';
const payload=[];
for(const task of ['test','train']){
  const {data,verifyArtifact}=await permission(task);
  const a=await matched(root,task,task,data.receipt);
  if(task==='train')verifyArtifact(await readFile(root+'/models.json.gz'),a.model,root+'/models.json.gz');
  const r=JSON.parse(await readFile(root+'/'+task+'-results.json'));
  assert.equal(r.primary,'P_mixed_1');
  assert.equal(r.selection,'B');
  const models={};
  for(const [name,table] of Object.entries(r.tables)){
    assert(/^[a-zA-Z0-9_]+$/.test(name));
    if(!labels[name]){
      const [source,mix,penalty]=name.split('_');
      const detail=mix==='veto'?'Safety veto':(mix==='mixed'?'Balanced':'Natural')+' · penalty '+penalty;
      labels[name]=(source==='P'?'Recurring':'Residual')+' · '+detail+(name===r.primary?' (primary)':'');
    }
    models[name]=Object.keys(groups).map(k=>{
      const {n,base,next,raw,shown,gain}=table[k];
      assert(n>0&&Math.abs(base.mae-next.mae-gain.gain)<1e-6);
      const simplify=({sampled:s})=>{
        assert(s.further<=s.cuts&&s.further<=s.alreadyLow&&s.helped+s.hurt<=n);
        return [s.helped,s.hurt,s.cuts,s.further,s.crossed];
      };
      return {n,a:[next.mae,next.shownMae],b:[next.bias,next.shownBias],
        span:[gain.lower,gain.upper],impact:[simplify(raw),simplify(shown)]};
    });
  }
  payload.push(models);
}
assert.deepEqual(Object.keys(payload[0]),Object.keys(payload[1]));
assert.equal(Object.keys(labels).length,20);

const html=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Three games · Strength estimates</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f3ef;color:#172e2a;font:16px/1.5 system-ui,sans-serif}
main{max-width:1120px;padding:32px 22px 60px;margin:auto}h1{font-size:clamp(28px,5vw,47px);line-height:1.12;letter-spacing:-.04em;margin:12px 0}
p{max-width:78ch;margin:12px 0}header{padding-bottom:10px}small,label{font-weight:680;letter-spacing:.03em;color:#3d6155}
section{padding:20px;border:1px solid #d5dcd5;border-radius:16px;background:white;margin:16px 0}
.controls,.stats{display:flex;flex-wrap:wrap;gap:14px}label,.stats div{flex:1;min-width:170px}label:nth-child(2){flex:2}
select{display:block;width:100%;margin-top:5px;border:1px solid #99afa6;border-radius:7px;background:white;padding:10px;color:inherit;font:inherit;font-size:15px}
h2{font-size:21px;margin:0 0 4px;line-height:1.3}.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;white-space:nowrap;margin:10px 0}
th,td{text-align:right;padding:10px 8px;border-bottom:1px solid #e4e9e4}th:first-child{text-align:left}
thead th{font-size:13px;font-weight:650;color:#436055}tr.chosen{background:#edf4ec}
strong{font-variant-numeric:tabular-nums}strong.big{font-size:28px;display:block}
small{font-size:13px}p.note{font-size:14px;color:#425650}
.pos{color:#006753}.neg{color:#a53622}.bar{position:relative;display:block;width:130px;height:12px;background:linear-gradient(to right,#edf0ec 49.6%,#6b837c 49.6%,#6b837c 50.4%,#edf0ec 50.4%)}
.bar i{position:absolute;height:100%;background:currentColor}td:has(.bar){width:146px}
@media(max-width:600px){main{padding:16px 8px}section{padding:14px}header{padding:5px}label{min-width:100%}td,th{font-size:14px}}
</style>
<main><header><small>RATING RESEARCH &nbsp; / &nbsp; E344 &nbsp; / &nbsp; STOCKFISH 19 LITE</small>
<h1>What do three games tell us?</h1>
<p>Compare estimates with the first recorded Lichess blitz rating. Lower average error is better. A great single game can come from a player of any strength.</p>
<p><strong>The June selection kept E315.</strong> The primary adjustment failed to protect intermediate players. July tests the locked settings independently of training.</p></header>
<section class="controls">
<label>Players<select id="stage"><option>July · Independent</option><option>June · Calibration</option></select></label>
<label>Estimate<select id="model"></select></label>
<label>Scale<select id="mode"><option>Raw points</option><option>50-point display</option></select></label>
</section>
<section><h2>Average error by starting rating</h2>
<p class="note">Gain is the reduction in error against E315. Green extends right for an improvement. Rust extends left when error grows. The current formula uses the same SF19 observations.</p>
<div class="scroll"><table><thead><tr><th>Rating</th><th>Players</th><th>Current</th><th>E315</th><th>Estimate</th><th>Gain</th><th>Change vs E315</th><th>Bias</th></tr></thead><tbody id="rows"></tbody></table></div>
<p class="note" id="sample"></p></section>
<section><div class="controls"><div style="flex:3"><h2>Who did the change help?</h2>
<p class="note">Counts compare the chosen estimate with E315 for the same people. A further cut lowers an estimate that was already at or below the recorded rating on this scale.</p></div><label>Focus<select id="focus"></select></label></div>
<div class="stats" id="stats" aria-live="polite"></div><p id="interval" class="note"></p></section>
<p class="note">Bias is the average estimate minus the recorded rating. Positive means too high. Displayed error still uses the exact recorded rating. For counting further cuts and crossings on the display, both sides of the comparison are rounded. A crossing goes from above to below the target.</p>
<p class="note">The balanced loss combines population and rating-band weights. A larger penalty discourages cuts to low estimates. The safety veto blocks a group of downward adjustments after any such failure on its training rows. These research variants are exploratory.</p>
</main><script>
const data=${JSON.stringify(payload)},labels=${JSON.stringify(labels)},groups=${JSON.stringify(Object.values(groups))};
const el=id=>document.getElementById(id);
const fmt=x=>x.toFixed(1),signed=x=>(x>=.05?'+':'')+fmt(Math.abs(x)<.05?0:x);
for(const [k,v] of Object.entries(labels))el('model').add(new Option(v,k));
for(const [i,v] of groups.entries())el('focus').add(new Option(v,String(i)));
el('model').value='P_mixed_1';
function update(){
 const s=el('stage').selectedIndex,m=el('mode').selectedIndex,f=el('focus').selectedIndex;
 const d=data[s],chosen=d[el('model').value];
 const max=Math.max(1,...chosen.map((r,i)=>Math.abs(d.B[i].a[m]-r.a[m])));
 el('rows').innerHTML=chosen.map((r,i)=>{
   const b=d.B[i].a[m],next=r.a[m],gain=b-next;
   const tone=gain>=.05?'pos':gain<=-.05?'neg':'';
   const length=50*Math.abs(gain)/max;
   return '<tr class="'+(i===f?'chosen':'')+'"><th scope="row">'+groups[i]+'</th><td>'+r.n+
    '</td><td>'+fmt(d.shipped[i].a[m])+'</td><td>'+fmt(b)+'</td><td><strong>'+fmt(next)+
    '</strong></td><td class="'+tone+'">'+signed(gain)+'</td><td><span class="bar '+tone+
    '" aria-hidden="true"><i style="left:'+(gain<0?50-length:50)+'%;width:'+length+
    '%"></i></span></td><td>'+signed(r.b[m])+'</td></tr>';
 }).join('');
 el('sample').textContent=(s?'June errors are weighted to the sampling frame. Each adjustment uses four other calibration folds.':'July uses one vote per player. The final row adds 15 beginners excluded from all natural totals.')+
   ' Counts are sampled people. Rows overlap. Bar lengths rescale within this view.';
 const names=['Helped','Harmed','Lowered','Further cuts','Crossings'];
 el('stats').innerHTML=chosen[f].impact[m].map((v,i)=>'<div><small>'+names[i]+'</small><strong class="big">'+v+'</strong></div>').join('');
 const span=chosen[f].span;
 el('interval').textContent=m?'Paired intervals were calculated only for raw errors.':'95% paired interval for gain vs E315, '+signed(span[0])+' to '+signed(span[1])+' points. The 5,000 draws keep the rating mix fixed and omit refitting uncertainty.';
}
for(const id of ['stage','mode','model','focus'])el(id).addEventListener('change',update);
update();
</script></html>
`;
const {window}=new JSDOM(html,{runScripts:'dangerously'});
const el=id=>window.document.getElementById(id);
assert.equal(el('model').value,'P_mixed_1');
let checks=0;
for(const [s,d] of payload.entries())for(const [key,rows] of Object.entries(d))for(const m of [0,1]){
  el('stage').selectedIndex=s;el('mode').selectedIndex=m;el('model').value=key;
  const i=checks%rows.length;
  el('focus').selectedIndex=i;
  el('focus').dispatchEvent(new window.Event('change'));
  assert.equal(el('rows').rows.length,rows.length);
  for(const [j,row] of rows.entries()){
    const cells=el('rows').rows[j].cells;
    assert.equal(cells[4].textContent,row.a[m].toFixed(1));
    assert.equal(cells[3].textContent,d.B[j].a[m].toFixed(1));
    assert.equal(cells[2].textContent,d.shipped[j].a[m].toFixed(1));
    assert.equal(cells[1].textContent,String(row.n));
    assert(Math.abs(Number(cells[5].textContent)-(d.B[j].a[m]-row.a[m]))<.050001);
  }
  assert.deepEqual(Array.from(el('stats').querySelectorAll('strong'),e=>Number(e.textContent)),rows[i].impact[m]);
  assert.equal(el('interval').textContent.includes('95%'),!m);
  assert(!/undefined|NaN|Infinity/.test(window.document.querySelector('main').textContent));
  checks++;
}
window.close();
assert.equal(checks,80);
if(process.argv.includes('--write'))await writeFile(file,html,{flag:'wx'});
assert.equal((await readFile(file,'utf8')).replaceAll('\r\n','\n'),html);
console.log('Verified',checks,'views, each with',Object.keys(groups).length,'groups');
