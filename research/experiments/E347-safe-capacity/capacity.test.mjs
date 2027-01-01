import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {grid} from '../E336-direction-risk/model.mjs';
import {calibrate,fold,project} from '../E344-persistent-errors/cells.mjs';
import {atoms,unit,cap,next,slot,change,limits,predict,certificate,bands} from './capacity.mjs';
import {heldOut,effects,compare} from './effects.mjs';

const sample=()=>[700,900,1200,1600,1900,2100].flatMap(y=>
  Array.from({length:36},()=>{
    const B=y<1000?y+200:y;
    return {B,H:y,P:y,R:y,T:y,shipped:B,role:'cal',weight:y>=1000?2.75:1,y};
  }));

test('exact dyadic arithmetic and safety including rounded-only obstacles',()=>{
  assert.equal(atoms(Number.MIN_VALUE),1n);
  assert.equal(atoms(1.5),unit*3n/2n);
  assert.equal(atoms(-2),-2n*unit);
  assert.equal(atoms(-0),0n);
  assert.equal(atoms(next(1))-atoms(1),unit>>52n);
  assert.equal(cap([]),1);
  assert.equal(cap([{b:1000,p:2000,y:500}]),1);
  assert.equal(cap([{b:25,p:0,y:24}]),1); // opposite sides of a rounding threshold
  for(const [b,p,y] of [[1200,800,1200],[1210,1110,1200],[1000,500,1100],[75.1,10,75]]){
    const limit=cap([{b,p,y}]);
    assert(limit<1);
    assert(!unsafe(b,change(b,p,limit),y));
    assert(unsafe(b,change(b,p,next(limit)),y));
    if(b<=y)assert.equal(change(b,p,limit),b);
    else assert.equal(grid(change(b,p,limit)),grid(b));
  }
  assert(Math.abs(cap([{b:1210,p:1110,y:1200}])-.35)<1e-12);
  assert.throws(()=>cap([{b:NaN,p:2,y:1}]));
});

test('both slot assignments and interpolation reproduce E344 at all boundaries',()=>{
  const rules=calibrate(sample());
  for(const rule of Object.values(rules))rule.alpha=Array.from({length:8},(_,i)=>i/7);
  for(const P of [799,1099.99,1100,1399,1400,1699,1700,2200])for(const B of [P-100,P,P+100]){
    const row={...sample()[0],P,R:P,B};
    const original=project(row,rules);
    for(const s of ['P','R']){
      const alpha=rules[s+'_mixed_1'].alpha;
      assert.equal(predict(row,s,alpha),original[s+'_mixed_1']);
      assert.equal(slot(B,P),Number(P<B)*4+[1100,1400,1700].filter(x=>x<=P).length);
    }
  }
});

test('feasible witnesses obey all gates and a single raw tie blocks retention',()=>{
  const rows=sample();
  const ok=certificate(rows,'P',calibrate(rows));
  for(const v of Object.values(ok.gates)){
    assert.equal(v.status,'feasible');
    assert.equal(v.minGainLower,200);
    assert.equal(v.minGainUpper,200);
    assert.ok(rows.every(r=>!unsafe(r.B,predict(r,'P',v.witness.alpha),r.y)));
  }
  const blocker=rows.find(r=>r.y===1200);
  blocker.P=800;
  const no=certificate(rows,'P',calibrate(rows));
  assert.equal(no.cells[4].low,1);
  assert(no.upper.below.raw<1e-9);
  for(const v of Object.values(no.gates)){
    assert.equal(v.status,'infeasible');
    assert.equal(v.witness,null);
    assert(v.obstructions.includes('below.raw.retention'));
  }
  blocker.role='test';
  assert.throws(()=>limits(rows,'P'));
  assert.throws(()=>certificate(rows,'R',{}));
});

test('visible retention and shipped protection are independent requirements',()=>{
  const rows=sample();
  for(const r of rows)if(r.y<1000)r.B=r.y+1;
  const flat=certificate(rows,'R',calibrate(rows));
  assert.equal(flat.gates.rawB.status,'feasible');
  assert.equal(flat.gates.bothB.status,'infeasible');
  assert.equal(flat.upper.lower.shown,0);
  const shipped=sample();
  for(const r of shipped)if(r.y===1200){r.B=r.P=1320;r.shipped=1200;}
  const no=certificate(shipped,'P',calibrate(shipped));
  assert.equal(no.gates.bothB.status,'feasible');
  assert.equal(no.gates.bothBShipped.status,'infeasible');
  assert(no.gates.bothBShipped.obstructions.includes('midLow.shown.shipped'));
});

test('one shared coefficient cannot meet separately attainable incompatible objectives',()=>{
  const rows=sample();
  for(const r of rows)if(r.y===1200){r.y=1120;r.B=1148;r.P=650;r.shipped=r.B;}
  const bound=certificate(rows,'P',calibrate(rows));
  assert.equal(bound.gates.rawB.status,'infeasible');
  assert.equal(bound.gates.rawB.joint.emptyCell,4);
  assert.equal(bound.gates.rawB.witness,null);
  assert.deepEqual(bound.gates.rawB.obstructions,[]);
});

test('conflicts smaller than the interval relaxation can correctly remain unresolved',()=>{
  const rows=sample();
  // Beginners need a >= .5. Middle players require a <= 248/500.
  // The interval ending at .5 contains both values separately.
  for(const r of rows)if(r.y===1200){r.y=1026;r.B=1150;r.P=650;r.shipped=r.B;}
  const bound=certificate(rows,'P',calibrate(rows));
  assert.equal(bound.gates.rawB.status,'unresolved');
  assert.equal(bound.gates.rawB.witness,null);
  assert.equal(bound.gates.rawB.joint.blocked,false);
});

test('interval envelope covers sampled coefficients with signs, clips and fractional weights',()=>{
  const rows=sample();
  for(const [i,r] of rows.entries()){
    r.B=r.y+60+i%110;
    r.R=[-10,800.25,1100,1400,1650,1800,5500][i%7];
  }
  const result=certificate(rows,'R',calibrate(rows));
  const caps=limits(rows,'R');
  for(let n=0;n<65;n++){
    const a=caps.map((v,i)=>v*((n*(i+1))%65)/64);
    for(const v of [r=>r,r=>grid(r)]){
      const metric=v(15)===15?'raw':'shown';
      let mass=0,gain=0;
      for(const r of rows){
        const y=predict(r,'R',a);
        assert(!unsafe(r.B,y,r.y));
        gain+=r.weight*(Math.abs(v(r.B)-r.y)-Math.abs(v(y)-r.y));
        mass+=r.weight;
      }
      assert(gain/mass<=result.upper.general[metric]+1e-9);
    }
  }
  for(const name of bands)for(const mode of ['raw','shown'])
    assert(result.upper[name][mode]<=result.coarse[name][mode]+1e-9);
});

test('held-out actions cannot see changed labels of their own fold',()=>{
  const rows=sample(),a=heldOut(rows);
  const changed=rows.map((r,i)=>fold(i)===0?{...r,y:2200}:r);
  const b=heldOut(changed);
  assert.deepEqual(a.parts[0],b.parts[0]);
  for(let i=0;i<rows.length;i++)if(fold(i)===0)assert.deepEqual(a.values[i],b.values[i]);
  const control={rules:calibrate(rows),parts:a.parts.map(({n,rules})=>({n,rules})),tables:{}};
  for(const k of Object.keys(a.values[0]))
    control.tables[k]=audit(rows.map((r,i)=>({weight:r.weight,y:r.y,base:r.B,next:a.values[i][k]})));
  assert.equal(compare(rows,a,control).B.P_cap.below.gain,200);
  control.tables.H.lower.base.mae++;
  assert.throws(()=>compare(rows,a,control));
});

test('weighted further-cut severity and harmful overshoots distinguish display risk',()=>{
  const rows=[{role:'cal',weight:2.5,y:1223},{role:'cal',weight:1,y:800}];
  const values=[{B:1274,P:1174},{B:800,P:750}];
  const table=effects(rows,values,'B','P');
  assert.equal(table.midLow.gain,2);
  assert.equal(table.midLow.shownGain,-46);
  assert.equal(table.midLow.severity.weighted.rawHelpShownHarm,2.5);
  assert.equal(table.midLow.severity.sampled.shown.harmfulOvershoots,1);
  assert.equal(table.midLow.raw.sampled.further,0);
  assert.equal(table.lower.shown.sampled.further,1);
  assert.equal(table.general.severity.weighted.raw.total,50);
  assert.equal(table.general.severity.weighted.raw.perLow,1);
});

test('launcher requires train preflight and contains no July export or test branch',()=>{
  const script=readFileSync(new URL('./replay.ps1',import.meta.url),'utf8');
  assert.match(script,/research:preflight -- D001 D002 --purpose train/);
  assert.doesNotMatch(script,/research\/datasets\/D026|research\/experiments\/E335|--purpose test/);
  assert.match(script,/\.Count -ne 4/);
});
