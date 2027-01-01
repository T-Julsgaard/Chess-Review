import assert from 'node:assert/strict';
import {criteria,methods,plain,prepare,each} from './pairs.mjs';
import {credit,decompose,estimate,measures,size,components} from './accounting.mjs';

const engines=['wdl','curve'];
const comparison={wdlCurve:['wdl','curve'],wdlLegal:['wdl','legal'],curveLegal:['curve','legal']};
const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const strict=(r,k)=>r.label[k].dir;
const supported=r=>r.supported;
const statuses=['thin','imbalance','tied','weak','ok'];

function reasons(rows,f){
  const out=each(statuses,k=>size(rows.filter(r=>f(r).status===k)));
  assert.equal(Object.values(out).reduce((s,x)=>s+x.pairs,0),rows.length);
  return out;
}

function read(rows,dir,functions){
  const selected=rows.filter(dir);
  const a=selected.filter(supported);
  const eligible=size(selected),used=size(a);
  return {considered:size(rows),eligible,used,
    missing:{actual:size(selected.filter(r=>!r.actual)),fixed:size(selected.filter(r=>!r.fixed)),
      either:size(selected.filter(r=>!r.supported))},
    support:selected.length?a.length/selected.length:null,
    credit:each(Object.keys(functions),k=>estimate(a,r=>functions[k](r,dir(r))))};
}

function ranks(rows,k,functions,loose=false){
  return read(rows,r=>loose?r.label[k].loose:strict(r,k),functions);
}

function proxyAgreement(rows,a,b){
  const joint=rows.filter(r=>strict(r,a)&&strict(r,b));
  const agrees=r=>strict(r,a)===strict(r,b);
  const yes=joint.filter(agrees),no=joint.filter(r=>!agrees(r));
  const scored=joint.filter(supported);
  return {considered:size(rows),joint:size(joint),agree:size(yes),oppose:size(no),
    agreement:estimate(joint,r=>Number(agrees(r))),scored:size(scored),
    scoredAgreement:estimate(scored,r=>Number(agrees(r)))};
}

function mappedAndSimple(){
  const out=measures(['actual','fixed']);
  for(const name of plain)out[name]=(r,d)=>credit(r,d,name);
  for(const family of ['curve','wdl','quality']){
    out[family+'RmsMinusMean']=(r,d)=>credit(r,d,family+'Rms')-credit(r,d,family+'Mean');
  }
  return out;
}

const scoring=mappedAndSimple();
function matched(rows){
  const w=r=>strict(r,'wdl'),c=r=>strict(r,'curve');
  const joint=rows.filter(r=>w(r)&&c(r)),a=joint.filter(supported);
  const match=each(['Mean','Rms'],kind=>{
    const f=(r,d)=>credit(r,d,'wdl'+kind)-credit(r,d,'curve'+kind);
    const difference=r=>(f(r,w(r))-f(r,c(r)))/2;
    assert(a.every(r=>w(r)!==c(r)||difference(r)===0));
    return estimate(a,difference);
  });
  const choice=each(engines,k=>ranks(joint,k,scoring));
  return {joint:size(joint),scored:size(a),match,choice,
    components:each(engines,k=>components(joint,r=>strict(r,k)))};
}

function transfer(rows,k){
  const base=rows.filter(r=>strict(r,k));
  const eligible=base.filter(r=>r.transfer[k].dir);
  const agree=r=>Number(strict(r,k)===r.transfer[k].dir);
  return {sf18:size(base),sf19:reasons(base,r=>r.transfer[k]),both:size(eligible),
    same:size(eligible.filter(agree)),agreement:estimate(eligible,agree),
    supportedAgreement:estimate(eligible.filter(supported),agree),supported:size(eligible.filter(supported))};
}

function diagnostic(rows){
  const w=r=>strict(r,'wdl'),c=r=>strict(r,'curve'),l=r=>strict(r,'legal');
  const neither=r=>!r.selected.wdl&&!r.selected.curve;
  const joint=rows.filter(r=>w(r)&&c(r));
  const triad=joint.filter(l);
  const votes={unanimous:r=>w(r)===c(r)&&w(r)===l(r),onlyWdl:r=>w(r)!==c(r)&&c(r)===l(r),
    onlyCurve:r=>c(r)!==w(r)&&w(r)===l(r),onlyLegal:r=>l(r)!==w(r)&&w(r)===c(r)};
  const groups=each(Object.keys(votes),key=>{
    const a=triad.filter(votes[key]);
    const majority=r=>Math.sign(w(r)+c(r)+l(r));
    return {share:estimate(triad,r=>Number(votes[key](r))),...read(a,majority,scoring),
      components:components(a,majority)};
  });
  assert.equal(Object.values(groups).reduce((s,v)=>s+v.considered.pairs,0),triad.length);
  return {
    sf18:{all:matched(joint),agrees:matched(joint.filter(r=>w(r)===c(r))),
      opposes:matched(joint.filter(r=>w(r)!==c(r))),neither:matched(joint.filter(neither)),
      legalAbstains:matched(joint.filter(r=>!l(r))),sameResult:matched(joint.filter(r=>r.same)),
      quiet:matched(joint.filter(r=>r.quiet))},
    legalOnJoint:reasons(joint,r=>r.label.legal),
    votes:{total:size(triad),groups},
    transfer:each(engines,k=>transfer(rows,k)),
    loose:each(engines,k=>ranks(rows,k,scoring,true)),
    unused:each(engines,k=>ranks(rows.filter(neither),k,scoring)),
    neitherAny:each(criteria,k=>ranks(rows.filter(r=>neither(r)&&!r.selected.legal),k,scoring))
  };
}

function rootCounts(players){
  const out={opportunity:[0,0,0,0],incident:[0,0,0,0]};
  for(const p of players)for(const g of p.roots){
    for(const k of Object.keys(out))for(const [i,n] of g[k].entries())out[k][i]+=n;
  }
  return each(Object.keys(out),k=>{
    const [neither,wdlOnly,curveOnly,both]=out[k];
    return {neither,wdlOnly,curveOnly,both,total:neither+wdlOnly+curveOnly+both};
  });
}

function group(players,full){
  const rows=players.flatMap(p=>p.pairs);
  const effects=measures(full?['actual','fixed','raw','fixedRaw']:['actual','fixed']);
  const methodsHere=full?scoring:measures(['actual','fixed']);
  const decisions=each(criteria,k=>{
    const native=rows.filter(r=>r.selected[k]);
    const a=native.filter(supported);
    return {reasons:reasons(rows,r=>r.label[k]),native:ranks(native,k,methodsHere),
      tied:each([...methods.map(m=>'actual_'+m),...plain],m=>size(a.filter(r=>!r.pred[m]))),
      all:ranks(rows,k,methodsHere),notChosen:ranks(rows.filter(r=>!r.selected[k]),k,methodsHere),
      ...(!full?{}:{
        components:{native:components(native,r=>strict(r,k)),all:components(rows,r=>strict(r,k)),
          notChosen:components(rows.filter(r=>!r.selected[k]),r=>strict(r,k))},
        sameResult:ranks(native.filter(r=>r.same),k,scoring),
        quiet:ranks(native.filter(r=>r.quiet),k,scoring),
        cross:each(criteria.filter(j=>k!==j),j=>({
          reasons:reasons(native,r=>r.label[j]),
          original:ranks(native.filter(r=>strict(r,j)),k,scoring),other:ranks(native,j,scoring),
          agreement:proxyAgreement(native,k,j)
        }))
      })};
  });
  const differences=each(Object.keys(comparison),key=>{
    const [a,b]=comparison[key];
    return {...decompose(players,a,b,effects),allPairs:proxyAgreement(rows,a,b)};
  });
  return {players:players.length,roots:rootCounts(players),decisions,differences,
    ...(full?{diagnostic:diagnostic(rows)}:{})};
}

export function report(data){
  const players=data.map(prepare);
  const general=players.filter(p=>p.sample==='general');
  const groups={under2000:group(general.filter(p=>p.y<2000),true),
    general:group(general,false),all:group(players,false)};
  for(const k of names){
    const rows=players.filter(p=>band(p.y)===k);
    groups[k]=group(rows,false);
    groups[k+'General']=group(rows.filter(p=>p.sample==='general'),false);
  }
  return {groups};
}

export function parity(groups,prior){
  for(const [name,old] of Object.entries(prior)){
    const g=groups[name];
    assert.equal(g.players,old.counts.players);
    for(const [key,original] of [['wdl','main'],['curve','curve'],['legal','legal']]){
      if(!old[original])continue;
      const native=g.decisions[key].native;
      assert.equal(native.eligible.pairs,old[original].eligible);
      assert.equal(native.used.pairs,old[original].n);
      for(const mode of ['actual','fixed'])for(const m of methods){
        assert.equal(native.credit[mode+'_'+m].point,old[original][mode][m].credit);
      }
    }
  }
}
