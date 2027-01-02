import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';

const n=(a,f)=>a.filter(f).length;
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);
export const clean=g=>g.corrected.n>=20&&g.corrected.adverse===0;
const any=g=>g.incidents.length>0;
const missed=g=>g.incidents.some(e=>e.missed);
const offered=g=>g.incidents.some(e=>e.offered);
const mated=g=>g.incidents.some(e=>e.reply==='mated');
const kinds={missed:['mate','winning','large','unclear'],offered:['large','lost','unclear']};
function outcomes(a){
  return {n:a.length,won:n(a,g=>g.result===1),draw:n(a,g=>g.result===.5),lost:n(a,g=>g.result===0),
    delivered:n(a,g=>g.end==='delivered'),received:n(a,g=>g.end==='received'),taken:n(a,mated)};
}
export function summary(games){
  const first=key=>{
    const a=games.filter(g=>g.incidents.some(e=>e[key]));
    const one=g=>g.incidents.find(e=>e[key]);
    const all=a.flatMap(g=>g.incidents.filter(e=>e[key]));
    const engine=key==='missed'?'bestMateOne':'playedMatedOne';
    const result={...outcomes(a),events:all.length,immediateScore:n(all,v=>v[engine]),
      multiple:n(a,g=>g.incidents.filter(e=>e[key]).length>1),
      early:outcomes(a.filter(g=>one(g).decision<=5)),later:outcomes(a.filter(g=>one(g).decision>5)),
      severity:each(kinds[key],k=>outcomes(a.filter(g=>one(g)[key]===k)))};
    assert.equal(sum(Object.values(result.severity),t=>t.n),a.length);
    if(key==='offered'){
      result.reply=each(['mated','escaped','absent'],k=>outcomes(a.filter(g=>one(g).reply===k)));
      assert.equal(sum(Object.values(result.reply),t=>t.n),a.length);
    }
    return result;
  };
  const error=games.filter(any),both=n(error,g=>missed(g)&&offered(g));
  const result={...outcomes(games),errors:outcomes(error),both,
    simultaneous:n(error,g=>g.incidents.some(e=>e.missed&&e.offered)),
    miss:first('missed'),offer:first('offered'),
    serious:n(error,g=>g.incidents.some(e=>e.large)),
    onlyWinningMiss:n(error,g=>g.incidents.every(e=>!e.offered&&['mate','winning'].includes(e.missed))),
    mateResultConflict:n(games,g=>g.end==='delivered'&&g.result!==1||g.end==='received'&&g.result!==0)};
  assert.equal(result.miss.n+result.offer.n-both,error.length);
  assert(result.taken<=result.received);
  return result;
}
const markers=['initial','added','low'];
export function report(all,prior){
  const group=(a,earlier)=>{
    const result={all:summary(a),clean:summary(a.filter(clean))};
    const byMarker=each(markers,key=>{
      const selected=a.filter(g=>g.marker===key);
      if(earlier){
        const expected=earlier[key];
        assert.equal(selected.length,expected.n);
        assert.equal(n(selected,clean),expected.clean);
        assert.equal(n(selected,any),expected.mateError);
        assert.equal(n(selected,g=>g.corrected.realized>0),expected.realized);
      }
      return {all:summary(selected),clean:summary(selected.filter(clean))};
    });
    return {...result,byMarker};
  };
  const general=all.filter(v=>v.sample!=='supplement');
  const bands=['below','lower','midLow','midHigh','upper','high'];
  return {coverage:{games:all.length,decisions:sum(all,v=>v.corrected.n),
    edits:sum(all,v=>v.flag),under1800:n(all,v=>v.yBand<4)},
    general:group(general,prior.combined),
    under1800:group(general.filter(g=>g.yBand<4),prior.combined),
    samples:each(['cal','general','supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>
      group(all.filter(g=>g.sample===s&&g.yBand===bands.indexOf(b)),prior.samples[s].byBand[b])))};
}
