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
const horizons=['one','three'];
const data=['test','train'].map(stage=>{
  const result=JSON.parse(read(stage+'-results.json'));
  return Object.fromEntries(horizons.map(k=>{
    const {tables,screens,selection}=result[k];
    const byKey={};
    for(const [name,table] of Object.entries(tables)){
      const screen=screens[name];
      assert.equal(screen.cuts,['general','below'].some(g=>table[g].raw.sampled.further+table[g].shown.sampled.further>0));
      const rows=groups.map(g=>{
        const {n,base,next,raw,shown,gain}=table[g];
        if(n)assert(Math.abs(gain.gain-(base.mae-next.mae))<1e-6);
        for(const a of [raw,shown]){
          assert(a.sampled.further<=a.sampled.alreadyLow&&a.sampled.further<=a.sampled.cuts);
          assert(a.sampled.helped+a.sampled.hurt<=n);
        }
        const counts=a=>[a.sampled.cuts,a.sampled.further,a.sampled.helped,a.sampled.hurt,a.sampled.hurt100];
        return [n,next.mae,next.bias,next.shownMae,next.shownBias,gain.lower,gain.upper,counts(raw),counts(shown)];
      });
      byKey[name]={rows,screen};
    }
    const names=Object.keys(byKey);
    for(const v of Object.values(selection))assert(names.includes(v));
    return [k,{selection,byKey}];
  }));
});
for(const k of horizons){
  const [test,train]=data.map(s=>s[k]);
  assert.deepEqual(test.selection,train.selection);
  assert.deepEqual(Object.keys(test.byKey),Object.keys(train.byKey));
  assert(test.selection.selected==='base'||train.byKey[test.selection.selected].screen.pass);
  for(const g of groups.keys())for(const [i,expected] of [[0,4090],[1,2317]]){
    const row=name=>data[i][k].byKey.base.rows[groups.indexOf(name)];
    assert.equal(row('general')[0]+row('below')[0]-row('generalBelow')[0],expected);
    assert.equal(data[i][k].byKey.base.rows[g][0],data[i].one.byKey.base.rows[g][0]);
  }
}
const labels={
  base:'E315 reference',shipped:'Shipped SF19 Moves only',affine:'Recalibrated E315',
  tactical:'Direct with tactical features',meanTactical:'Mean of tactical single games',
  e321:'Earlier history model · E321',e322:'Earlier history fit · E322',
  e322Residual:'Earlier correction · E322',direct:'Direct fit',residual:'Correction to E315',
  mean:'Mean of single games',meanResidual:'Mean of single-game corrections',combined:'Combined fit',
  agree:'Agreement both ways',lower:'Agreement, only lower',raise:'Agreement, only raise',
  gate:'Threshold for cuts, allow raises',cut:'Threshold for cuts, no raises'
};
const names={};
for(const k of horizons)for(const key of Object.keys(data[0][k].byKey)){
  const [type,weight]=key.split('_');
  assert(labels[type]);names[key]=labels[type]+(weight?' · '+({w0:'0%',w1:'25%',w4:'100%'})[weight]+' extra weight':'');
}
const payload=JSON.stringify({data,names,groups},(_,v)=>typeof v==='number'?Number(v.toFixed(5)):v);
assert(!payload.includes('<'));
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>Which rating estimates improved?</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f5ef;color:#192f2c;font:16px/1.5 system-ui,sans-serif}
main{width:min(1120px,94%);margin:32px auto 72px}header{padding:26px 30px;background:#11372f;color:#f4faee;border-radius:20px}
h1{font-size:clamp(28px,5vw,47px);letter-spacing:-.04em;margin:10px 0;line-height:1.13}
p{margin:10px 0}header p{max-width:76ch;color:#ddede4}.tag{letter-spacing:.13em;text-transform:uppercase;font-size:12px;font-weight:750;color:#c1ed94}
form,.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:17px 0}
label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:600;min-width:0}
select{appearance:auto;width:100%;font:inherit;background:white;border:1px solid #aebfb4;padding:11px 9px;border-radius:8px;color:#18362e}
select:focus-visible,a:focus-visible{outline:3px solid #268364;outline-offset:3px}
.wide{grid-column:span 2}article,section{background:white;border:1px solid #d6dfd5;padding:20px;border-radius:14px}
article b{display:block;font:700 33px/1.3 system-ui;letter-spacing:-.03em}article span,small{font-size:14px;color:#46605b}
article strong{font-size:15px}h2{font-size:21px;margin:0 0 8px;letter-spacing:-.02em}
#decision{background:#e2ebdb;padding:14px 18px;border-radius:12px}a{color:#095e4b;text-decoration-thickness:1px;text-underline-offset:3px}
.table{overflow:auto}table{border-collapse:collapse;min-width:770px;width:100%;font-size:14px;font-variant-numeric:tabular-nums}
th{text-align:right;font-size:13px;color:#42605a}td,th{padding:10px 7px;border-bottom:1px solid #e6ebe3;text-align:right}
td:first-child,th:first-child{text-align:left;font-weight:650}tbody tr:first-child{background:#eff6ed}
.pos{color:#136443}.neg{color:#a73527}.bar{position:relative;width:132px;height:12px;display:inline-block;background:linear-gradient(to right,#eef3ed 49.5%,#8c9f96 49.5% 50.5%,#eef3ed 50.5%);border-radius:4px}
.bar i{position:absolute;height:100%;border-radius:3px;background:currentColor}section+section{margin-top:16px}
footer{padding:16px 3px;color:#46605b}#explanation{font-size:15px}
@media(max-width:720px){main{margin-top:12px}form,.cards{grid-template-columns:1fr 1fr}.cards article:last-child,form label:last-child{grid-column:span 2}article,section,header{padding:14px}.cards{gap:7px}article b{font-size:26px}small{font-size:13px}}
</style></head>
<body><main>
<header><div class="tag">Stockfish 19 Lite &nbsp; / &nbsp; E325 &nbsp; / &nbsp; Research</div>
<h1>Which rating estimates improved?</h1>
<p>Compare estimates with the player's recorded blitz rating before game one. The reference is the earlier E315 research model. Choose the shipped SF19 model to see that comparison too.</p></header>
<form>
<label>Sample<select id="stage"><option>August · independent test</option><option>June · calibration</option></select></label>
<label>Games per player<select id="horizon"><option value="three">Three games</option><option value="one">First game alone</option></select></label>
<label>Points<select id="scale"><option>Raw model scores</option><option>Displayed in steps of 50</option></select></label>
<label class="wide">Model and weight for extra beginner examples<select id="model"></select></label>
<label>Focus group<select id="focus"></select></label>
</form>
<div id="decision" role="status"></div>
<div class="cards">
<article><strong>Mean error</strong><b id="error"></b><span id="before"></span></article>
<article><strong>Points saved</strong><b id="gain"></b><span id="interval"></span></article>
<article><strong>Further cuts</strong><b id="harm"></b><span id="cuts"></span></article>
</div>
<section>
<h2>How the change varies by rating</h2>
<p id="explanation">Smaller errors are better. Bars to the right show points saved. Positive bias means the model overestimates the player on average.</p>
<div class="table" tabindex="0" role="region" aria-label="Errors by starting rating"><table><thead>
<tr><th>Starting rating</th><th>Players</th><th>E315 error</th><th>New error</th><th>Bias</th><th>Points saved</th><th>Worse / better</th><th>Further cuts</th></tr></thead><tbody id="errors"></tbody></table></div>
<p><small>Players and cuts are sample counts. General averages restore sampling weights. Additional beginners enter only the expanded group. Groups overlap. The bars share one scale within each view.</small></p>
</section>
<section>
<h2 id="who"></h2><p id="effects"></p>
<p>A further cut lowers an estimate that was already at or below the player's rating. The display check compares both on the same 50-point grid. Error always uses the exact recorded rating.</p>
<p>June sets the threshold and selects a model. The August test checks that frozen choice. The exploratory fit with the lowest June error below 2000 can still fail safeguards. Raw score intervals use 5,000 paired player samples at the observed mix.</p>
</section>
<footer>These are selected Lichess blitz games. This study measures strength estimation, not exceptional play. <a href="RESULT.md">Study notes</a> · <a href="rules.md">Decision rules</a> · <a href="../E330-peer-quality/RESULT.md">Peers results</a></footer>
</main><script>
const {data,names,groups}=${payload};
const $=id=>document.getElementById(id);
const bands=['Below 2000','General · below 2500','Below 800 · expanded','Below 800 · natural','800–999','1000–1399','1400–1799','1800–1999','2000–2499'];
const format=v=>v==null?'—':v.toFixed(1),signed=v=>v==null?'—':(v>=.05?'+':'')+format(Math.abs(v)<.05?0:v);
const tone=x=>x>=.05?'pos':x<=-.05?'neg':'';
const txt=(id,value)=>$(id).textContent=value;
bands.forEach((v,i)=>$('focus').add(new Option(v,i)));
function render(){
  const stage=$('stage').selectedIndex,scale=$('scale').selectedIndex,k=$('horizon').value;
  const {byKey,selection}=data[stage][k],focus=$('focus').selectedIndex;
  if($('model').dataset.games!==k){
    const select=$('model');select.replaceChildren();select.dataset.games=k;
    const keys=[selection.unrestricted,selection.selected,...Object.keys(byKey)];
    for(const key of new Set(keys))select.add(new Option(names[key],key));
  }
  const key=$('model').value,entry=byKey[key],a=entry.rows,b=byKey.base.rows;
  const idx=1+2*scale,gain=i=>a[i][0]?b[i][idx]-a[i][idx]:null;
  const ok=selection.selected!=='base'&&byKey[selection.selected].screen.pass;
  const outcome=selection.selected==='base'?'No candidate cleared June selection. E315 stayed the reference.':
    (stage?'June chose ':ok?'Confirmed in August · ':'Failed confirmation · ')+names[selection.selected]+'.';
  txt('decision',outcome+' Lowest June error below 2000 among unrestricted fits was '+names[selection.unrestricted]+'.');
  const r=a[focus],effects=r[7+scale],g=gain(focus);
  txt('error',format(r[idx]));txt('before',format(b[focus][idx])+' with E315 · '+r[0]+' players');
  txt('gain',signed(g));$('gain').className=tone(g);
  txt('interval',scale?'Descriptive displayed difference':r[5]==null?'Interval unavailable':'95% interval '+signed(r[5])+' to '+signed(r[6]));
  txt('harm',effects[1]);txt('cuts','Out of '+effects[0]+' downward changes');
  txt('who',bands[focus]+' · individual changes');
  txt('effects','Absolute error fell for '+effects[2]+' players and rose for '+effects[3]+'. For '+effects[4]+' players it rose by at least 100 points.');
  const max=Math.max(1,...a.map((_,i)=>Math.abs(gain(i))));
  $('errors').replaceChildren();
  a.forEach((v,i)=>{
    const row=$('errors').insertRow(),x=gain(i);
    for(const t of [bands[i],v[0],format(b[i][idx]),format(v[idx]),signed(v[idx+1]),signed(x)])row.insertCell().textContent=t;
    row.cells[5].className=tone(x);
    const bar=document.createElement('span'),size=document.createElement('i');
    bar.className='bar '+tone(x);bar.setAttribute('aria-hidden','true');
    size.style.width=(50*Math.abs(x)/max)+'%';size.style[x>=0?'left':'right']='50%';
    bar.append(size);row.insertCell().append(bar);row.insertCell().textContent=v[7+scale][1];
  });
}
document.querySelectorAll('select').forEach(el=>el.addEventListener('change',render));render();
</script></body></html>
`;
if(process.argv[2]==='write')writeFileSync(file('report.html'),html,{flag:'wx'});
assert.equal(html,read('report.html'));
const {window}=new JSDOM(html,{runScripts:'dangerously'});
const el=id=>window.document.getElementById(id);
const change=id=>el(id).dispatchEvent(new window.Event('change'));
let checks=0;
for(const k of horizons)for(const i of [0,1])for(const mode of [0,1]){
  el('stage').selectedIndex=i;el('horizon').value=k;el('scale').selectedIndex=mode;change('horizon');
  const {byKey,selection}=data[i][k];
  assert.equal(el('model').options.length,Object.keys(byKey).length);
  assert(el('decision').textContent.includes(names[selection.unrestricted]));
  for(const key of Object.keys(byKey)){
    el('model').value=key;
    el('focus').selectedIndex=checks%groups.length;
    change('model');
    const {rows}=byKey[key],f=rows[el('focus').selectedIndex];
    assert.equal(el('errors').rows.length,groups.length);
    for(const [j,row] of [...el('errors').rows].entries()){
      assert.equal(Number(row.cells[1].textContent),rows[j][0]);
      assert.equal(Number(row.cells[7].textContent),rows[j][7+mode][1]);
      if(rows[j][0]){
        const idx=1+2*mode;
        assert(Math.abs(Number(row.cells[3].textContent)-rows[j][idx])<=.05001);
        assert(Math.abs(Number(row.cells[5].textContent)-(byKey.base.rows[j][idx]-rows[j][idx]))<=.05002);
      }
    }
    assert.equal(Number(el('harm').textContent),f[7+mode][1]);
    checks++;
  }
}
window.close();
console.log('Verified all role digests and',checks,'one-game and history views.');
