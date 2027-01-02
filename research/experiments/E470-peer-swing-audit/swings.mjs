import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {classify} from '../E467-mating-decision/mate.mjs';

const modes=['actual','fixed'],stages=['peers','raw','soft','wide','shown'];
const edges={reference:['peers','wide'],scale:['wide','shown'],soften:['raw','soft'],
  rounding:['soft','shown'],rawGrid:['raw','wide']};
const tail=d=>d>=300?1:d<=-300?-1:0;
const count=(rows,fn)=>rows.filter(fn).length;
function recover(anchor,score,rms){
  const p=score.percentile;
  assert(!score.fallback&&p>0&&p<1);
  const x=anchor+400/Math.log(10)*(Math.log(p)-Math.log1p(-p));
  const raw=rms?soften(anchor,x):x;
  assert.equal(raw,score.raw);
  assert.equal(display(raw),score.shown);
  assert(Math.abs(raw-anchor)<=Math.abs(x-anchor)+1e-10);
  return x;
}
export function recoverGame(g,mode){
  assert(modes.includes(mode));
  const fixed=mode==='fixed',anchor=fixed?g.start:g.y;
  const peers=fixed?g.peersFixed:g.peers,rms=fixed?g.rmsFixed:g.rms;
  recover(anchor,peers,false);
  const raw=recover(anchor,rms,true);
  const score=(shown,account=display(anchor))=>({shown,flag:tail(shown-account)});
  return {peers:score(peers.shown),raw:score(raw,anchor),soft:score(rms.raw,anchor),
    wide:score(display(raw)),shown:score(rms.shown)};
}
export function changes(games){
  return each(Object.keys(edges),k=>{
    const [a,b]=edges[k];
    return each(['high','low'],side=>{
      const dir=side==='high'?1:-1;
      const before=count(games,g=>g[a].flag===dir),after=count(games,g=>g[b].flag===dir);
      const kept=count(games,g=>g[a].flag===dir&&g[b].flag===dir);
      if(k==='soften'||k==='scale')assert.equal(kept,after);
      return {before,after,kept,lost:before-kept,new:after-kept};
    });
  });
}
export function pairsReport(pairs){
  const stagesReport=each(stages,k=>{
    const cells=Array(9).fill(0);
    let win=0,tie=0;
    for(const [a,b] of pairs){
      const x=a[k],y=b[k];
      cells[(x.flag+1)*3+y.flag+1]++;
      if(x.shown>y.shown)win++;
      if(x.shown===y.shown)tie++;
    }
    const n=pairs.length;
    return {win,tie,losses:n-win-tie,agreement:n?(win+tie*.5)/n:null,cells,
      cleanHigh:cells[6]+cells[7]+cells[8],otherHigh:cells[2]+cells[5]+cells[8],
      cleanLow:cells[0]+cells[1]+cells[2],otherLow:cells[0]+cells[3]+cells[6],
      opposite:cells[0]+cells[1]+cells[2]+cells[5]+cells[8]};
  });
  return {n:pairs.length,stages:stagesReport,
    cleaner:changes(pairs.map(p=>p[0])),other:changes(pairs.map(p=>p[1]))};
}

export function evaluate(rows,edits,baseline){
  assert.equal(edits.length,rows.length*3);
  const players=rows.map((p,i)=>{
    const choice=classify(p,edits.slice(i*3,i*3+3));
    const games=each(modes,m=>p.games.map(g=>recoverGame(g,m)));
    const pair=each(modes,m=>choice.after?.map(g=>games[m][p.games.indexOf(g)]));
    return {sample:p.sample,band:p.band,games,pair,
      incomplete:choice.after?.some(g=>g.unsupported),exceptional:choice.now};
  });
  let seed=470;
  const group=(set,ref,aggregate=false)=>{
    assert.equal(set.length,ref.players);
    return each(modes,m=>{
      const allGames=set.flatMap(p=>p.games[m]);
      const cohorts=each(['all','incomplete','exceptional'],k=>{
        const pairs=set.filter(p=>p.pair[m]&&(k==='all'||p[k])).map(p=>p.pair[m]);
        const out=pairsReport(pairs),prior=ref.after[k];
        assert.equal(out.n,prior.n);
        if(m==='actual'){
          for(const [name,stage] of [['peers','peers'],['rms','shown']]){
            const {win,tie,losses,agreement}=out.stages[stage];
            assert.deepEqual({win,tie,losses,agreement},prior.stats[name]);
          }
          if(aggregate)out.paired=each(Object.keys(edges),key=>compare(pairs,...edges[key],seed++));
        }
        return out;
      });
      return {n:allGames.length,allGames:changes(allGames),...cohorts};
    });
  };
  return {combined:group(players.filter(p=>p.sample!=='supplement'),baseline.combined,true),
    samples:each(Object.keys(baseline.samples),s=>each(Object.keys(baseline.samples[s]),b=>
      group(players.filter(p=>p.sample===s&&p.band===b),baseline.samples[s][b])))};
}
