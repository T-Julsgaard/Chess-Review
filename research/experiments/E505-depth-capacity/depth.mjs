import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {band,sum,change} from '../E415-direction-costs/direction.mjs';
import {options} from '../E499-band-cost/cost.mjs';
import {gain} from '../E501-fixed-action/compare.mjs';
import {report as reproduce,closure,project,necessary} from '../E504-monotone-safety/limits.mjs';

const scales=['grid','raw'],beginners=bands.slice(0,2);
const count=(rows,f)=>sum(rows,t=>Number(f(t)));
const modes=['pair','all','cell','ordered','orderedCell','oracle'];
const eps=1e-7;
const badStart=g=>g.further||g.tie;
const protectedStart=a=>scales.some(s=>badStart(a[s]));

export function profile(t,key,features){
  const row=project(t,key,features);
  const steps=options(t,'down').map(({value},j)=>{
    const grid=gain(t,value,true),raw=gain(t,value,false);
    assert.equal(grid.start-grid.end,50*(j+1));
    const a={grid,raw};
    return {value,grid,raw,safe:!protectedStart(a)&&grid.gain>=0&&raw.gain>=0,
      low:grid.further||raw.further};
  });
  assert.equal(steps[0].value,t.v);
  assert.equal(steps[0].safe,t.safe);
  assert.equal(steps.at(-1).value,t.H);
  assert(steps.every(a=>a.low===steps[0].low));
  assert(steps.every((a,j)=>!j||!a.safe||steps[j-1].safe));
  const ok=steps.filter(a=>a.safe);
  const best=each(scales,s=>Math.max(0,...steps.map(a=>a[s].gain)));
  const limit=each(scales,s=>Math.max(0,...ok.map(a=>a[s].gain)));
  let choice=null;
  for(const a of ok)if(!choice||a.grid.gain+a.raw.gain>choice.grid.gain+choice.raw.gain)choice=a;
  const inherited=each(scales,s=>change(t,t.R,s==='grid'));
  const added=each(scales,s=>choice&&change(t,choice.value,s==='grid'));
  return {...row,low:steps[0].low,order:[-t.B,-t.R,t.R-t.H],best,limit,
    choice:choice&&{grid:choice.grid.gain,raw:choice.raw.gain,
      extra:scales.some(s=>badStart(added[s])&&!badStart(inherited[s]))}};
}

export function tagged(rows,mode,relax){
  assert(modes.includes(mode));
  const data=rows.map(t=>{
    const x=mode.startsWith('ordered')?t.x.concat(t.order):t.x;
    const g=relax?t.best:t.limit;
    return {...t,x,safe:relax?!t.low:t.safe,grid:{gain:g.grid},raw:{gain:g.raw}};
  });
  if(mode==='oracle')return data.map(t=>({t,blocked:Number(!t.safe),
    intermediate:Number(!t.safe&&(t.b===2||t.b===3))}));
  return closure(data,mode==='ordered'?'all':mode==='orderedCell'?'cell':mode);
}

export function capacity(rows,mode,base,relax){
  const tags=tagged(rows,mode,relax);
  const selected=tags.filter(a=>!a.blocked).map(a=>a.t);
  assert(selected.every(t=>t.safe));
  const groups=each(bands.slice(0,4),b=>{
    const i=bands.indexOf(b),group=tags.filter(a=>a.t.b===i);
    const set=selected.filter(t=>t.b===i);
    const {n}=base[b];
    const byScale=each(scales,s=>{
      const {gain,required}=base[b][s];
      const best=sum(set,t=>t[s].gain);
      const target=i<2?Math.max(0,(required-gain)*n):0;
      const witness=relax?null:sum(set,t=>t.choice[s]);
      if(!relax)assert(witness<=best+eps);
      const optimistic=group.map(a=>({...a,t:{[s]:{gain:a.t.best[s]}}}));
      const bound=metric=>sum(optimistic,a=>a.t[s].gain)+eps<target?null:
        necessary(optimistic,metric,s,target);
      return {gain,required,target,ceiling:gain+best/n,possible:best+eps>=target,
        witness:relax?null:gain+witness/n,retained:relax?null:witness+eps>=target,
        minimum:bound('blocked'),intermediate:bound('intermediate')};
    });
    return {n,eligible:group.length,open:set.length,...byScale};
  });
  const pass=f=>beginners.every(b=>scales.every(s=>groups[b][s][f]));
  return {n:selected.length,groups,possible:pass('possible'),retained:relax?null:pass('retained'),
    newFromB:relax?null:count(selected,t=>t.choice.extra)};
}

export function baseline(archive,key,prior){
  return each(bands.slice(0,4),b=>{
    const people=archive.held.filter(t=>band(t.y)===b);
    const n=people.length;
    return {n,...each(scales,s=>{
      const ref=prior[s].groups[b],grid=s==='grid';
      assert.equal(ref.n,n);
      const cuts=people.map(t=>change(t,t[key],grid));
      const gain=sum(cuts,t=>t.gain)/n;
      const required=Math.max(0,sum(people,t=>change(t,t.H,grid).gain)/(2*n));
      near(gain,ref.changes[key].full.gain);
      near(required,ref.required);
      return {gain,required,further:count(cuts,t=>t.further),tie:count(cuts,t=>t.tie)};
    })};
  });
}

export function report(cases,previous,features,archive,reference,direction){
  assert.deepEqual(reproduce(cases,previous,features),reference);
  const analysis=each(['plain','pace'],key=>{
    const base=baseline(archive,key,direction);
    const rows=cases[key].map(t=>profile(t,key,features));
    const main=each(modes,m=>capacity(rows,m,base,false));
    const relaxed=each(modes,m=>capacity(rows,m,base,true));
    for(const mode of modes){
      if(reference.analysis[key].limits[mode])assert.equal(main[mode].n,reference.analysis[key].limits[mode].n);
      assert(main[mode].n<=relaxed[mode].n);
      for(const b of beginners)for(const s of scales){
        assert(main[mode].groups[b][s].ceiling<=relaxed[mode].groups[b][s].ceiling+eps);
      }
    }
    for(const arm of [main,relaxed])for(const [a,b] of [['pair','all'],['all','cell'],['all','ordered'],
      ['cell','orderedCell'],['ordered','orderedCell'],['orderedCell','oracle']]){
      assert(arm[a].n<=arm[b].n);
      for(const g of beginners)for(const s of scales)
        assert(arm[a].groups[g][s].ceiling<=arm[b].groups[g][s].ceiling+eps);
    }
    return {base,main,relaxed};
  });
  return {forecasts:reference.forecasts,analysis};
}
