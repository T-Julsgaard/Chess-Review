import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {affine} from '../E321-sf19-histories/model.mjs';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {residualInput} from '../E322-weighted-histories/model.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {agreement,variants,frontier,eligible} from './guard.mjs';

export const weights=[0,.25,1];
const index=w=>'w'+(w*4);
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const point=(tree,rich)=>estimate(tree,{rich});
const withRef=(rich,ref)=>({...rich,ref});
const horizons=['one','three'];
const first=(r)=>r.direct[0],history=(r)=>mean(r.direct);
const ref=(k,r)=>k==='one'?first(r):history(r);

export function examples(r,w,kind){
  assert(r.role==='fit'&&r.weight===1&&weights.includes(w));
  const weight=r.sample==='general'?1:w;
  const row=(rich,ratingTarget)=>({rich,ratingTarget,split:'train',weight});
  const {single,singleRich,plain,rich}=r.x;
  switch(kind){
    case 'plain':return [row(plain,r.y)];
    case 'rich':return [row(rich,r.y)];
    case 'residual':return [row(residualInput({plain,direct:r.direct}),r.y-history(r))];
    case 'single':return single.map((x,i)=>row(x,r.gameY[i]));
    case 'singleRich':return singleRich.map((x,i)=>row(x,r.gameY[i]));
    case 'singleResidual':return single.map((x,i)=>row(withRef(x,r.direct[i]),r.gameY[i]-r.direct[i]));
    default:throw Error('Unknown target');
  }
}
function train(fit){
  const tree=(kind,w)=>fitWeighted(fit.flatMap(r=>examples(r,w,kind)));
  const pairs=each(weights,w=>{
    const a=each(['plain','residual','single','singleResidual'],kind=>tree(kind,w));
    console.log('Fitted direct and residual models at weight',w);
    return a;
  });
  return {pairs,rich:tree('rich',0),singleRich:tree('singleRich',0)};
}

// The one-game route accepts precisely one vector and one prior estimate.
// It cannot access remaining games, player identity or account ratings.
export function single(model,game,tactical,base){
  const pairs=each(weights,w=>{
    const p=model.pairs[w];
    return {direct:point(p.single,game),residual:base+point(p.singleResidual,withRef(game,base))};
  });
  return {base,shipped:game.shipped,tactical:point(model.singleRich,tactical),pairs};
}
export function forecasts(model,prior,{x,direct}){
  assert(direct.length===3&&direct.every(Number.isFinite));
  const singles=x.single.map((g,i)=>single(model,g,x.singleRich[i],direct[i]));
  const base=mean(direct),z=residualInput({plain:x.plain,direct});
  const pairs=each(weights,w=>{
    const p=model.pairs[w];
    const d=point(p.plain,x.plain),s=base+point(p.residual,z);
    const gaps=singles.map((v,i)=>direct[i]-v.pairs[w].direct);
    return {direct:d,residual:s,gaps,mean:mean(singles.map(v=>v.pairs[w].direct)),
      meanResidual:mean(singles.map(v=>v.pairs[w].residual))};
  });
  const a=prior.weighted;
  return {one:singles[0],three:{base,shipped:x.plain.shipped,pairs,
    tactical:point(model.rich,x.rich),meanTactical:mean(singles.map(v=>v.tactical)),
    e321:point(prior.plain,x.plain),e322:point(a.direct,x.plain),e322Residual:base+point(a.residual,z)}};
}
function gaps({base,pairs},w){
  const row=pairs[w];
  return agreement(base,row.direct,row.residual,row.gaps);
}
export function predict({pairs,...out},rule){
  const {base}=out;
  out.affine=rule.map.intercept+rule.map.slope*base;
  for(const w of weights){
    const {gaps:vote,...values}=pairs[w];
    const changes=agreement(base,values.direct,values.residual,vote);
    const guards=variants(base,changes,rule.thresholds[w]);
    const combined=mean(Object.values(values));
    for(const [k,v] of Object.entries({...values,combined,...guards}))out[k+'_'+index(w)]=v;
  }
  assert(Object.values(out).every(Number.isFinite));
  return out;
}

function tableFor(rows,values,k,rule){
  const scored=values.map(x=>predict(x[k],rule));
  const compare=(name,draws=0,base='base')=>audit(rows.map(({y,weight},i)=>({
    y,weight,base:scored[i][base],next:scored[i][name]
  })),draws);
  const keys=Object.keys(scored[0]);
  return {keys,compare};
}
export function choose(tables){
  const keys=Object.keys(tables).filter(k=>!['base','shipped','e321','e322','e322Residual'].includes(k));
  assert(keys.length);
  const unit=tables.e321;
  const error=(k,group)=>tables[k][group].next.mae;
  keys.sort((a,b)=>error(a,'under2000')-error(b,'under2000')||
    error(a,'general')-error(b,'general')||(a<b?-1:a>b?1:0));
  const unrestricted=keys.find(k=>/^(direct_|residual_|mean_|meanResidual_|combined_|tactical$|meanTactical$)/.test(k));
  assert(unrestricted);
  return {selected:keys.find(k=>eligible(tables[k],unit).pass)??'base',unrestricted};
}
function evaluate(rows,values,k,rule,selection){
  const {keys,compare}=tableFor(rows,values,k,rule);
  const tables=each(keys,key=>compare(key,5000));
  const confirmation=rows[0].role==='test';
  assert(rows.every(r=>r.role===(confirmation?'test':'cal')));
  const locked=confirmation?selection:choose(tables);
  assert(keys.includes(locked.selected)&&keys.includes(locked.unrestricted));
  const screens=each(keys,key=>eligible(tables[key],tables.e321,confirmation));
  const ablations={direct:compare('tactical',5000,'direct_w0')};
  if(k==='three')ablations.mean=compare('meanTactical',5000,'mean_w0');
  return {selection:locked,screens,tables,ablations};
}
export function develop(rows,prior){
  const fit=rows.filter(r=>r.role==='fit'),cal=rows.filter(r=>r.role==='cal');
  assert(fit.length&&cal.length&&fit.length+cal.length===rows.length);
  const model=train(fit);
  const values=cal.map(r=>forecasts(model,prior,r));
  const rules={},selection={};
  const results=each(horizons,k=>{
    const unit=k==='one'?null:audit(cal.map(({y,weight},i)=>({
      y,weight,base:values[i].three.base,next:values[i].three.e321})));
    const bounds=each(weights,w=>frontier(cal.map(({y,weight,role},i)=>{
      const x=values[i][k];
      return {y,weight,role,base:x.base,down:gaps(x,w).down};
    }),unit));
    const map=affine(cal.map(r=>({role:r.role,y:r.y,weight:r.weight,
      sample:r.sample,raw:ref(k,r)})));
    const rule=rules[k]={map,thresholds:each(weights,w=>bounds[w].threshold)};
    const result=evaluate(cal,values,k,rule,null);
    selection[k]=result.selection;
    return {...result,bounds};
  });
  return {results,fit:{model,rules,selection}};
}
export function confirm(rows,prior,{model,rules,selection}){
  assert(rows.length&&rows.every(r=>r.role==='test'));
  for(const k of horizons)for(const key of ['selected','unrestricted'])
    assert(typeof selection?.[k]?.[key]==='string'&&selection[k][key].length,'Missing frozen selection');
  const values=rows.map(r=>forecasts(model,prior,r));
  return each(horizons,k=>evaluate(rows,values,k,rules[k],selection[k]));
}
