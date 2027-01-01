import test from 'node:test';
import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {horizons,paired,refit,report} from './effects.mjs';

const settings={kind:'boost',rounds:240,depth:4,clock:false};
function artificial(){
  const histories=Array.from({length:25},(_,i)=>{
    const y=700+40*i;
    const early=Array.from({length:3},(_,j)=>{
      const focal=(i+j)%2;
      const rows=[0,1].map(side=>({
        rich:{base:y+side,shipped:y-j,development:(i+j)%7},ratingTarget:y+j+12*(side-focal)
      }));
      return {rows,focal};
    });
    const late=Array.from({length:3},(_,j)=>({base:y+100,shipped:y-j+20,development:j}));
    return {early,late,ratings:Array.from({length:6},(_,j)=>y+j),general:i<15,fold:i%5};
  });
  const control=hold=>fitMoves(histories.filter(r=>r.fold!==hold).flatMap(r=>
    r.early.flatMap(g=>g.rows.map(row=>({...row,split:'train'})))),settings);
  return {histories,control};
}

test('Both sides keep their original order, every player uses one held-out direct refit',()=>{
  const {histories,control}=artificial(),frozen=control(4);
  const {scores,proof}=refit(histories,frozen);
  assert.equal(scores.length,25);
  for(const item of proof.folds){
    const tree=control(item.fold);
    assert.equal(item.train,120);assert.equal(item.held,5);assert.equal(item.general,3);
    assert.equal(item.model,digest(tree));
    for(const [i,h] of histories.entries())if(h.fold===item.fold){
      const features=[...h.early.map(g=>g.rows[g.focal].rich),...h.late];
      assert.deepEqual(scores[i].direct,features.map(rich=>estimate(tree,{rich})));
      assert.deepEqual(scores[i].base,features.map(x=>x.base));
      assert.deepEqual(scores[i].shipped,features.map(x=>x.shipped));
    }
  }
  assert.throws(()=>refit(histories,{...frozen,initial:frozen.initial+1}));
});

test('Held-out players, their opponents and late observations cannot affect their own fitted model',()=>{
  const {histories,control}=artificial(),frozen=control(4);
  const original=refit(histories,frozen);
  const changed=structuredClone(histories);
  for(const h of changed)if(h.fold===4){
    for(const g of h.early)for(const r of g.rows)r.ratingTarget+=100;
    h.ratings=h.ratings.map(y=>y+100);
  }
  const next=refit(changed,frozen);
  assert.equal(next.proof.folds[0].fold,4);
  assert.equal(next.proof.folds[0].training,original.proof.folds[0].training);
  assert.notEqual(next.proof.folds[1].training,original.proof.folds[1].training);
  assert.deepEqual(next.scores[4].direct,original.scores[4].direct);
  histories[0].late[2].base=2200;
  histories[0].ratings[4]=2300;
  const late=refit(histories,frozen);
  assert.deepEqual(late.proof.folds.map(f=>f.model),original.proof.folds.map(f=>f.model));
  assert.deepEqual(late.scores[0].direct.slice(0,3),original.scores[0].direct.slice(0,3));
  assert.notEqual(late.proof.features,original.proof.features);
});

test('Reject missing sides, leaked feature names, invalid ratings, nonfinite evidence and unequal folds',()=>{
  const {histories,control}=artificial(),tree=control(4);
  for(const change of [
    r=>r.early[1].rows.pop(),r=>{r.late[2].rating=2300;},r=>{r.early[0].rows[0].rich.base=NaN;},
    r=>{r.ratings[0]+=1;},r=>{r.ratings[4]=0;},r=>{r.fold=4;}
  ]){
    const h=structuredClone(histories);
    change(h[0]);assert.throws(()=>refit(h,tree));
  }
});

const row=(y,a,b,extra=false,fourth=y)=>({
  general:!extra,fold:0,ratings:[y,y,y,fourth,fourth,fourth],
  ...Object.fromEntries(['direct','base','shipped'].map(k=>[k,[a,a,a,b,b,b]]))
});
test('Average the raw scores first and preserve chronological prefix and late contrasts',()=>{
  const x=[824,824,828,1000,1200,1400];
  const grid=horizons(x,'shown');
  assert.equal(grid[1],800);assert.equal(grid[3],850);assert.equal(grid.late,1200);
  assert.equal(horizons(x,'raw')[4],869);
  assert.equal(horizons([-50,6000,100,100,100,100],'shown')[1],0);
  assert.throws(()=>horizons(x.slice(1),'raw'));
  const r=paired([row(1000,900,1200,false,1200)],'direct','raw');
  assert.equal(r.vsThree[6].gain,50);
  assert.equal(r.vsThree.late.gain,-100);
  assert.equal(r.fourthTarget.delta.gain,300);
  assert.equal(r.sixVsFive.gain,-30);
  assert.equal(r.vsThree[6].interval.lower,null);
});

test('Count equality, grid-only cuts, large harm and false sub-800 transitions on the correct denominator',()=>{
  const rows=[row(800,820,700),row(995,700,900),row(1500,1500,1100),row(900,1200,600),row(700,400,400)];
  const raw=paired(rows,'direct','raw'),shown=paired(rows,'direct','shown');
  const c=raw.vsThree[6];
  assert.equal(c.further,1);assert.equal(shown.vsThree[6].further,2);
  assert.equal(c.hurt100,1);assert.equal(c.help100,2);
  assert.equal(c.better,2);assert.equal(c.tied,1);assert.equal(c.worse,2);
  assert.equal(raw.estimates[3].high300,1);assert.equal(raw.estimates[3].low300,1);
  assert.equal(raw.estimates[6].falseLowRate,.25);
  assert.equal(c.falseLowRepaired,1);assert.equal(c.falseLowNew,1);
  assert.equal(c.interval.players,5);
  assert.equal(c.interval.gain,c.gain);
  assert(c.interval.lower<0&&c.interval.upper>0);
});

test('General sample is separate from enriched bands and thin support is unresolved',()=>{
  const {groups,screen,controls}=report([row(760,960,760,true),row(1900,1700,1800),row(2000,1950,1950)]);
  assert.equal(groups.general.n,2);assert.equal(groups.under2000.n,1);
  assert.equal(groups.below.n,1);assert.equal(groups.belowGeneral.n,0);
  assert.equal(groups.upper.n,1);assert.equal(groups.high.n,1);assert.equal(groups.upperCombined.n,2);
  assert.equal(groups.below.direct.raw.estimates[6].falseLowRate,null);
  assert.equal(groups.belowGeneral.direct.raw.vsThree[6].interval.gain,null);
  assert.equal(controls.base.raw[6].gain,0);
  assert.equal(screen.status,'unresolved');
});
