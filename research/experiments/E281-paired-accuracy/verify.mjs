import assert from 'node:assert/strict';
import {hash} from './panel.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-9,'Independent numerical check failed');
const mean=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
const logistic=x=>(1+Math.tanh(x/2))/2;
const value=(s,a)=>s.mate!=null ? Number(s.mate>0) : logistic(a*s.cp*.01);
const loss=(z,y)=>Math.log1p(Math.exp(-Math.abs(z)))+(z>0?(1-y)*z:-y*z);

// Check first-order optimality directly, independently of the bisection and
// runtime scoring. Reconstruct the mover and check all held-out predictions.
export function audit({result,selection,rows,games,Chess}) {
  assert.equal(new Set(games.flatMap(g=>g.players.map(p=>p.id.toLowerCase()))).size,3600);
  assert.equal(new Set(games.map(g=>g.id)).size,1800);
  const target=games.map((game,i)=>{
    const s=selection[i],board=new Chess();
    assert.deepEqual(s.history,game.moves.slice(0,s.ply-1));
    assert.equal(s.played,game.moves[s.ply-1]);
    for(const move of s.history) board.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
    const legal=board.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||''));
    assert.equal(s.color,board.turn());
    assert(legal.includes(s.played));
    const key=m=>hash('E281:foil:'+game.id+':'+s.ply+':'+m);
    assert.equal(s.foil,legal.filter(m=>m!==s.played).reduce((a,b)=>key(a)<key(b)?a:b));
    const points=game.result==='1/2-1/2'?.5:Number(game.result===(s.ply%2?'1-0':'0-1'));
    for(const rs of Object.values(rows)) {
      const row=rs[i];
      assert(legal.includes(row.bestmove));
      assert.equal(row.y,points);
      assert.equal(row.split,game.split);
      assert.equal(row.cp,Object.values(rows).every(r=>Number.isFinite(r[i].best.cp)));
      assert.equal(row.top,row.bestmove===s.played);
    }
    return points;
  });
  assert.equal(target.length,1800);
  for(const [name,rs] of Object.entries(rows)) {
    const report=result.protocols[name], m=report.params, fixed=result.baseline;
    for(const task of ['outcome','choice']) {
      const outcome=task==='outcome', usable=rs.filter(r=>!outcome||r.cp);
      const feature=(r,p)=>outcome?r.best.cp*.01:value(r.played,p.alpha)-value(r.foil,p.alpha);
      const label=r=>outcome?r.y:1;
      const scale=p=>outcome?p.alpha:p.beta;
      const logit=(r,p)=>scale(p)*feature(r,p);
      const derivative=mean(usable.filter(r=>r.split==='train').map(r=>
        (logistic(logit(r,m))-label(r))*feature(r,m)));
      if(!m.boundary)near(derivative,0);
      for(const split of ['validation','test']) {
        const sample=usable.filter(r=>r.split===split);
        const metrics=report[task][split];
        assert.equal(metrics.n,sample.length);
        for(const [model,field] of [[fixed,'base'],[m,'candidate']]) {
          near(metrics[field],mean(sample.map(r=>loss(logit(r,model),label(r)))));
          near(metrics[field+'Brier'],mean(sample.map(r=>(logistic(logit(r,model))-label(r))**2)));
        }
        near(metrics.gain,metrics.base-metrics.candidate);
      }
    }
    for(const [index,p] of [fixed,m].entries()) {
      const scores=rs.filter(r=>r.split==='test').map(r=>r.top?100:100*Math.min(1,
        Math.exp(p.beta*(value(r.played,p.alpha)-value(r.best,p.alpha)))));
      near(report.diagnostic.meanMoveQuality[index],mean(scores));
    }
  }
}
