import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';

// Show only aggregates. Do not assign August's paired intervals to RMS.
const confirmation=process.argv.includes('--july');
const folder=confirmation?'../E335-peer-confirmation/':'./';
const file=k=>new URL(folder+k,import.meta.url);
const read=k=>readFileSync(file(k),'utf8').replaceAll('\r\n','\n');
const digest=b=>createHash('sha256').update(b).digest('hex');
const a=JSON.parse(read('test.json')),b=JSON.parse(read('test-replay.json'));
assert.equal(a.stage,'main');assert.equal(b.stage,'replay');
for(const k of Object.keys(a))if(!['stage','durationMs','command'].includes(k))assert.deepEqual(a[k],b[k]);
assert.equal(digest(read('test-results.json')),a.result);
const source=JSON.parse(read('test-results.json'));
const study=confirmation?'E335 · July confirmation':'E330 · August comparison';
const main=confirmation?'rms':'blend';
const conclusion=confirmation?(source.pass?'Eligible for prototype review':'Hold for further research'):'Primary blend rejected';
if(!confirmation)assert.equal(source.primary.decision,'failed screen');
else assert.equal(source.primary.method,main);
const methods={shipped:'Current SF19',fiveSoft:'E313',fresh:'June arithmetic',rms:'RMS',worst:'Three largest',blend:'Blend',account:'Account'};
const groups={under2000:'Below 2000',general:'All natural',generalBelow:'Below 800',below:'Below 800 + extras',
  lower:'800–999',midLow:'1000–1399',midHigh:'1400–1799',upper:'1800–1999',high:'2000–2499'};
const pairs={all:'All contrasts',same:'Same result',exceptional:'Exceptional',mate:'Mate',material:'Material'};
const modes={actual:'Pregame rating',fixed:'First rating held fixed'};
const bins={overall:'All lengths',short:'10–19',medium:'20–39',long:'40+'};
const options=o=>Object.entries(o).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
const each=(o,fn)=>Object.fromEntries(Object.keys(o).map(k=>[k,fn(k)]));
const views=each(groups,g=>each(pairs,k=>each(modes,m=>{
  const group=source.groups[g],p=group[k],{ranks,gain}=p[m],n=p.supported.n;
  assert.equal(gain.point,ranks[main].vsFiveSoft);
  const rows=each(methods,key=>{
    const v=ranks[key];
    assert.equal(v.wins+v.ties+v.losses,n);
    if(n){
      assert(Math.abs(v.agreement-ranks.fiveSoft.agreement-v.vsFiveSoft)<1e-10);
      assert(Math.abs((v.cleanHigh+v.worseLow)/2-v.combined)<1e-10);
    }else assert.equal(v.agreement,null);
    return [v.agreement,v.vsFiveSoft,v.wins,v.ties,v.losses,v.combined,v.opposite];
  });
  const swings=each(bins,b=>{
    const s=group.bins[b];
    return {n:s.supported,values:each(methods,key=>s[m].methods[key].swing)};
  });
  return {n,eligible:p.eligible.n,gain,rows,swings};
})));
const contents=JSON.stringify({views,methods,bins,main}).replaceAll('<','\\u003c');
const html=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${study} · Peers</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f5ef;color:#152e2d;font:16px/1.5 system-ui,sans-serif}
main{width:min(1040px,96%);margin:38px auto 80px}h1{font-size:clamp(28px,4vw,47px);letter-spacing:-.04em;line-height:1.15;margin:12px 0}
.lead,p{max-width:79ch}header{font-weight:700;color:#1b6658}aside{font-size:15px;margin-top:12px}
h2{font-size:22px;letter-spacing:-.02em;margin:28px 0 8px}label{display:grid;gap:4px;font-size:14px;font-weight:650}
select{font:inherit;font-weight:500;min-height:44px;background:white;border-radius:6px;border:1px solid #809691;color:inherit;padding:5px 12px}
form{display:flex;flex-wrap:wrap;gap:10px 24px;margin:26px 0}section{background:white;border:1px solid #c9d6d1;border-radius:12px;overflow:auto}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:15px}
th,td{text-align:right;border-bottom:1px solid #dfe7df;padding:11px 12px;white-space:nowrap}th:first-child{text-align:left}
thead{font-size:13px;color:#425657;background:#ebf1ec}.primary{background:#e2f5ee}
small{display:block;color:#365a53}#summary{padding:16px 18px;font-size:17px;background:#133e39;color:#fff;border-radius:10px}
td.meter{min-width:170px;background:linear-gradient(to right,#b5e3d1 var(--width),transparent var(--width))}
td.down{color:#8e3223}td.up{color:#165747}span{font-size:12px;padding:2px 6px;background:#1a6356;color:white;border-radius:4px;margin-left:8px}
a{color:#085a56}section:focus-visible{outline:3px solid #00745c}
</style>
<main><header>${study} &nbsp; / &nbsp; Research only</header>
<h1>Which game ranked higher?</h1>
<p class="lead">Compare two games from the same player. A higher estimate for the tactically cleaner game earns one point. A tie earns half. The audit can miss strategy or penalize a deliberate sacrifice. It cannot tell us a player’s true Elo.</p>
<p><strong>${conclusion}.</strong> The decision uses the full study criteria. Changing the filters only changes the breakdown.</p>
<form>
<label>First rating<select id="group">${options(groups)}</select></label>
<label>Pair type<select id="pair">${options(pairs)}</select></label>
<label>Account input<select id="mode">${options(modes)}</select></label>
</form>
<div id="summary" aria-live="polite"></div>
<h2>Tactical ordering</h2>
<section tabindex="0" aria-label="Game ordering"><table>
<thead><tr><th>Method</th><th>Agreement</th><th>vs E313</th><th>Higher</th><th>Ties</th><th>Lower</th><th>Directed</th><th>Opposite</th></tr></thead>
<tbody id="order"></tbody></table></section>
<aside>Counts show how often the cleaner game ranked higher, tied or ranked lower. Directed averages the rates of awarding the cleaner game at least +300 and the other game at most −300 relative to the rounded account. Opposite counts pairs with either extreme in the wrong direction. The two percentages use different denominators.</aside>
<h2>How often did estimates move by 300 points?</h2>
<section tabindex="0" aria-label="Swings by decision count"><table><thead id="length"></thead><tbody id="swings"></tbody></table></section>
<aside>All supported games for the selected rating band and account input, regardless of pair type. Columns count nonforced decisions by the player. A large swing is neither good nor bad by itself.</aside>
<h2>Reading the evidence</h2>
<p>${confirmation?'July uses unit weights.':'August restores the sampled rating bands to their natural proportions. Counts remain unweighted.'} Extra beginners appear only when explicitly selected. Intervals use paired resampling by player at the observed mix. A dash means insufficient support. A difference of one point means one percentage point.</p>
<p>E313 uses smaller swings. June arithmetic applies that approach with new peers. RMS gives larger mistakes more weight across the whole game. Three largest uses the worst three weighted deficits. Blend averages their score with June arithmetic. Only the marked method was the primary test.</p>
<a href="RESULT.md">Study notes</a> · <a href="plan.md">Plan</a> · <a href="test-results.json">Evidence</a>
</main>
<script type="application/json" id="data">${contents}</script>
<script>
const el=id=>document.getElementById(id);
const {views,methods,bins,main}=JSON.parse(el('data').textContent);
const pct=x=>x==null?'—':(100*x).toFixed(2)+'%';
const points=x=>x==null?'—':(x>0?'+':'')+(100*x).toFixed(2);
const tr=(k,cells)=>'<tr class="'+(k===main?'primary':'')+'"><th scope="row">'+methods[k]+(k===main?'<span>Primary</span>':'')+'</th>'+cells+'</tr>';
function draw(){
 const view=views[el('group').value][el('pair').value][el('mode').value];
 const {n,eligible,gain,rows,swings}=view;
 el('summary').textContent=n+' of '+eligible+' pairs supported · '+methods[main]+' vs E313 '+points(gain.point)+' points · 95% interval ['+points(gain.lower)+', '+points(gain.upper)+']';
 el('order').innerHTML=Object.entries(rows).map(([k,[x,d,w,t,l,c,o]])=>tr(k,
   '<td class="meter" style="--width:'+pct(x||0)+'">'+pct(x)+'</td><td class="'+(d<0?'down':'up')+'">'+points(d)+'</td>'+
   [w,t,l,pct(c),pct(o)].map(v=>'<td>'+v+'</td>').join(''))).join('');
 el('length').innerHTML='<tr><th>Method</th>'+Object.entries(bins).map(([b,title])=>'<th>'+title+'<small>'+swings[b].n+' games</small></th>').join('')+'</tr>';
 el('swings').innerHTML=Object.keys(methods).map(k=>tr(k,Object.values(swings).map(s=>'<td>'+pct(s.values[k])+'</td>').join(''))).join('');
}
document.querySelector('form').addEventListener('change',draw);
draw();
</script></html>`;
const dom=new JSDOM(html,{runScripts:'dangerously'}),doc=dom.window.document;
let count=0;
for(const g in groups)for(const p in pairs)for(const m in modes){
  for(const [id,value] of Object.entries({group:g,pair:p,mode:m}))doc.getElementById(id).value=value;
  doc.querySelector('form').dispatchEvent(new dom.window.Event('change'));
  const r=views[g][p][m];
  assert(doc.getElementById('summary').textContent.startsWith(r.n+' of '+r.eligible+' '));
  assert.equal(doc.querySelectorAll('tr.primary').length,2);
  assert.equal(doc.querySelectorAll('tbody tr').length,14);
  const percent=v=>v==null?'—':(100*v).toFixed(2)+'%';
  assert.equal(doc.querySelector('#order .primary td').textContent,percent(r.rows[main][0]));
  assert.equal(doc.querySelector('#swings .primary td').textContent,percent(r.swings.overall.values[main]));
  assert(!/NaN|undefined|Infinity/.test(doc.querySelector('main').textContent));count++;
}
dom.window.close();
if(process.argv.includes('--write'))writeFileSync(file('report.html'),html+'\n',{flag:'wx'});
assert.equal(read('report.html'),html+'\n');
console.log(study,'paired digests and',count,'views verified.');
