import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {apply} from '../E452-rating-contrasts/ratings.mjs';
import {quality} from '../E454-paired-loss/fit.mjs';
import {ranks,screen} from '../E460-combined-scores/blend.mjs';
import {combine} from '../E462-pooled-ranks/pooled.mjs';
import {eligible,cohort,compare} from '../E464-player-pairs/pairs.mjs';
import {fit,prepare} from './weighted.mjs';

const count=(a,f)=>a.filter(f).length;
const main=['cal','general'];
const names=['all','incomplete','exceptional'];
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);

function predict(games,ref,b,control){
  const values=ref.map(p=>({first:p.rms,second:quality(p.segments,b)}));
  const {scores,query}=combine(values);
  const rank=ranks(values.map(v=>v.second));
  const jobs=[],single=[];
  const job=(g,squares)=>({g,y:g.y,start:g.y,n:g.n,squares});
  for(const g of games){
    const value=quality(g.segments,b);
    const x=query(g.squares,value);
    const raw=rank(value);
    if(control){
      assert.deepEqual(x,g.rankCombined);
      assert.equal(value,g.learned.shown);assert.equal(raw,g.after.raw);
    }else{
      g.rankNew=x;g.rankSingle={raw,shown:Math.round(raw)};
    }
    jobs.push(job(g,x.value));
    if(!control)single.push(job(g,value));
  }
  const peers=ref.map((p,i)=>({rating:p.rating,weight:1,quality:scores[i]}));
  const verified=apply(jobs,{bandwidth:200,peers},'rms');
  for(const j of jobs){
    assert(j.rms);
    if(control)assert.deepEqual(j.rms,j.g.peerCombined);
    else j.g.peerNew=j.rms;
  }
  if(!control){
    peers.forEach((v,i)=>{v.quality=values[i].second;});
    assert.equal(apply(single,{bandwidth:200,peers},'rms'),verified);
    for(const j of single){
      assert(j.rms);j.g.peerSingle=j.rms;
    }
  }
  return verified;
}

export function train(rows,reference,folds,models){
  const fits=[];
  for(const [f,source] of models.entries()){
    const start=Date.now();
    const ref=reference.filter((_,i)=>folds[i]!==f);
    const games=rows.filter(p=>p.pool===f).flatMap(p=>p.games);
    const control=fit(prepare(rows,f,true));
    for(const [k,v] of Object.entries(control))assert.deepEqual(v,source[k]);
    const verified=predict(games,ref,control.b,true);
    const input=prepare(rows,f,false);assert.equal(input.players,control.n);
    const result=fit(input);
    assert.equal(predict(games,ref,result.b,false),verified);
    fits.push({...result,players:input.players,queries:games.length,verified});
    console.log('verified refit',f,input.players,result.n,result.iterations,Math.round((Date.now()-start)/1000));
    if(f===0)assert(Date.now()-start<240000);
  }
  return fits;
}

export function evaluateCurves(rows,previous){
  let seed=465;
  const next=()=>seed++;
  const assess=(profile,base,old,k,single)=>{
    const peers=profile==='peers';
    const direction=([a,b],key)=>Math.sign(a[key].shown-b[key].shown);
    const group=(players,prior)=>{
      const games=players.flatMap(p=>p.games);
      const groups=players.map(p=>eligible(p.games));
      const flat=key=>count(players,p=>p.games.every(g=>g[key].shown===p.games[0][key].shown));
      const match=key=>count(games,g=>g[key].shown===display(g.y));
      const change=([a,b])=>Math.sign(a[k].shown-b[k].shown)-Math.sign(a[old].shown-b[old].shown);
      const cells=each(names,z=>{
        const sets=cohort(groups,z);
        const pairs=sets.selected.flat();
        const rms=compare(sets,base,k,next),earlier=compare(sets,old,k,next);
        for(const view of ['selected','expanded','remaining','direct']){
          assert.equal(rms[view].n,prior[z][view].n);
          assert.equal(rms[view].base,prior[z][view].base);
          assert.equal(earlier[view].base,prior[z][view].adjusted);
          if(rms[view].n)assert(Math.abs(rms[view].delta-earlier[view].delta-prior[z][view].delta)<1e-12);
        }
        return {rms,earlier,oldDelta:prior[z].selected.delta,
          lost:count(pairs,p=>direction(p,old)>0&&change(p)<0),
          reversed:count(pairs,p=>change(p)===-2),
          veto:count(pairs,p=>direction(p,base)>0&&direction(p,single)>0&&direction(p,k)<0)};
      });
      return {players:players.length,up:count(games,g=>g[k].shown>g[old].shown),
        down:count(games,g=>g[k].shown<g[old].shown),
        flat:flat(k),baseline:flat(base),
        account:peers?{base:match(base),old:match(old),next:match(k)}:null,...cells};
    };
    const bands=['below','lower','midLow','midHigh'];
    const samples=each([...main,'supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>
      group(rows.filter(p=>p.sample===s&&p.band===b),previous.methods[profile].pooled.samples[s][b])));
    assert.equal(samples.cal.midHigh.incomplete.rms.selected.n,64);
    let repaired=0;
    const checks=each(main,s=>{
      const g=samples[s];
      for(const b of bands)for(const z of names){
        if(z!=='all'&&!b.startsWith('mid')&&!(z==='incomplete'&&b==='lower'))continue;
        if(g[b][z].oldDelta<0&&g[b][z].rms.selected.delta>=0)repaired++;
      }
      const directions=view=>screen(each(bands,b=>each(names,z=>g[b][z].rms[view])));
      return {selected:directions('selected'),expanded:directions('expanded'),
        positive:(g.lower.all.rms.selected.ci?.[0]??0)>0,
        retained:['selected','expanded'].every(v=>g.lower.all.earlier[v].delta>=0)};
    });
    const cells=main.flatMap(s=>Object.values(samples[s]));
    const flat=sum(cells,t=>t.flat-t.baseline);
    const excess=peers?sum(cells,t=>t.account.next-t.account.base):null;
    const veto=sum(cells,t=>t.all.veto);
    const pass=main.every(s=>{
      const g=checks[s];
      return g.positive&&g.retained&&Object.values(g.selected).every(Boolean)&&Object.values(g.expanded).every(Boolean);
    })&&repaired>0&&flat<=0&&(!peers||excess<=0)&&!veto;
    return {samples,checks,repaired,flat,excess,veto,pass};
  };
  return {peers:assess('peers','rms','peerCombined','peerNew','peerSingle'),
    percentile:assess('percentile','before','rankCombined','rankNew','rankSingle')};
}
