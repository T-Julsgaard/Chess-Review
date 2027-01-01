import assert from 'node:assert/strict';
import test from 'node:test';
import {alignment,timed,history} from './timing.mjs';
import {augment,proposal,coverage} from './fit.mjs';
import {project,primary} from '../E344-persistent-errors/cells.mjs';
import {observations} from '../E315-moves-recognition/model.mjs';
import {Chess} from '../../../lib/chess.js';

const move=(ply,loss=0)=>({ply,eligible:true,loss});
const d=[move(1,.8),move(3),move(5,.1)];
const white=(values,control='100+0',decisions=d)=>timed(values,values?.length??5,'w',control,decisions);
const good=white([100,null,9,null,8]);
const trio=history([good,good,good]);

test('synthetic legal E315 score pairs bind the WDL error to the correct focal ply',()=>{
  const line=['a2a3','h7h6','g1f3','a7a5','b2b4'];
  const draw=u=>[u,0,null,0,1000,0];
  const scores=[[draw('a2a3')],null,[draw('g1f3')],null,
    [draw('e2e4'),['b2b4',-100,null,0,600,400]]];
  const synthetic={outcome:{slopePerPawn:.5},choice:{temperature:4}};
  const {moves}=observations(Chess,line,scores,'w',synthetic);
  assert.deepEqual(moves.map(m=>m.ply),[1,3,5]);
  const game=white([100,null,9,null,8],'100+0',moves);
  assert.deepEqual(game.rows.map(r=>[r.error,r.pressure]),[[0,0],[1,1]]);
  assert(Math.abs(game.rows[1].loss-.2)<1e-12);
  scores[4][1][0]='a3a4';
  assert.throws(()=>observations(Chess,line,scores,'w',synthetic));
});

test('PGN tag position parity with variations in formatting and color',()=>{
  const text='[Event "Test"]\n\n1.e4 { [%clk 0:01:40] } 1... e5 { [%clk 0:01:39.5] } '+
    '2. Nf3 $1 { [%eval 0.1] [%clk 0:01:37] } *';
  assert.equal(alignment(text,[100,1,97],3,'w'),null);
  assert.equal(alignment(text,[0,99.5,NaN],3,'b'),null);
  assert.equal(alignment(text,[100,1,97],3,'b'),'clock');
  assert.equal(alignment(text,null,3,'b'),'missing');
  assert.equal(alignment(text.replace('0:01:40','0:00:100'),[100,1,97],3,'w'),'format');
  assert.equal(alignment(text.replace('1... e5','').replace('2. Nf3','e5 2. Nf3'),[100,1,97],3,'w'),'alignment');
  assert.equal(alignment(text.replace('0:01:40]','0:01:40] [%clk 0:00:00]'),[100,1,97],3,'w'),'alignment');
  assert(alignment(text.replace('1... e5','(1... e5)'),[100,1,97],3,'w'));
});

test('first readings are boundaries, not measured durations, and forced moves reset reserve',()=>{
  const m=[move(2,.9),move(6,.2)];
  const clock=[null,101,null,15,null,13];
  const a=timed(clock,6,'b','100+2',m);
  assert.equal(a.rows.length,1);
  assert.equal(a.rows[0].log,Math.log1p(4));
  assert.equal(a.rows[0].reserve,.15);
  assert.equal(a.rows[0].pressure,0);
  assert.deepEqual(timed([Infinity,101,-1,15,NaN,13],6,'b','100+2',m),a);
  assert.throws(()=>white([100,null,50,null,0],'100+0',[move(2)]));
});

test('strict pressure boundary and direction of within-game timing association',()=>{
  assert.equal(white([99,null,10,null,0]).rows[1].pressure,0);
  assert.equal(white([60,null,9,null,8],'60+0').rows[1].pressure,1);
  assert.equal(trio.pressure,3);
  assert.equal(trio.errors,3);
  assert.equal(trio.quickErrors,3);
  assert.equal(trio.pressureErrors,3);
  assert.equal(trio.n,6);
  assert.equal(trio.general.timeLate,0);
  assert.equal(trio.link.time_error_pressure,.25);
  assert.equal(trio.link.time_error_quick,.25);
  assert.equal(trio.link.time_error_long,-.25);
  assert(trio.link.time_error_log<0);
  const inverse=white([100,null,9,null,8],'100+0',[move(1),move(3,.1),move(5)]);
  assert.equal(inverse.centered.error_pressure,-.25);
  assert.deepEqual(history([inverse,inverse,inverse]).general,trio.general);
  const even=white([100,null,97,null,94]);
  assert(Object.values(even.centered).every(x=>x===0));
});

test('invalid and incomplete clock histories fail back to B without imputation',()=>{
  for(const [a,reason] of [
    [white(null),'missing'],[white([100,null,97,null,null]),'clock'],
    [white([0,null,0,null,0]),'initial'],[white([102,null,95,null,80]),'initial'],
    [white([100,null,103,null,98],'100+2'),'gain'],[white([100,null,100,null,100]),'noElapsed'],
    [white([100,null,-1,null,0]),'clock'],[white([100,null,NaN,null,1]),'clock'],
    [white([100,null,90,null,1],'100'),'control'],[white([100,null,90,null,1],'0+1'),'control'],
    [timed([],5,'w','100+0',d),'missing'],[timed([],5,'w','100+0',d,'alignment'),'alignment']
  ]){
    const time=history([good,a,good]);
    assert.deepEqual(time,{reason});
    for(const mode of ['matched','pace','full']){
      const rich=augment({refMean:1222},time,mode);
      assert.equal(rich,null);
      assert.equal(proposal(1222,{constant:115},rich),1222);
    }
  }
  assert.equal(history([good,good,white([100,null,90,null,80],'100+2')]).reason,'mixedControl');
  const zero=white([100,null,100,null,99]);
  assert.equal(zero.rows[0].zero,1);
});

test('only declared predictors enter each condition and partial calibration preserves fallback',()=>{
  const input={refMean:1510};
  assert.deepEqual(augment(input,trio,'matched'),input);
  assert.deepEqual(augment(input,trio,'pace'),{...input,...trio.general});
  const rich=augment(input,trio,'full');
  assert.equal(Object.keys(rich).length,20);
  assert(!('errors' in rich));
  assert.equal(proposal(1510,{constant:115},rich),1625);
  assert.equal(proposal(1510,null,rich),1510);
  const rules=Object.fromEntries([primary,...Array.from({length:13},(_,i)=>'other'+i)]
    .map(k=>[k,{source:'P',alpha:Array(8).fill(.7)}]));
  const row={B:1510,R:1500,H:1410,T:1490,P:proposal(1510,{constant:115},null),shipped:1480};
  assert.equal(project(row,rules)[primary],1510);
});

test('coverage denominators exclude unsupported histories and distinguish bands',()=>{
  const v=coverage([{increment:'0',y:799,time:trio},{increment:'3',y:800,time:{reason:'gain'}},
    {increment:'3',y:2000,time:trio}]);
  assert.deepEqual(v.all,{players:3,supported:2,reasons:{gain:1},n:12,pressure:6,
    errors:6,pressureErrors:6,quickErrors:6});
  assert.equal(v.increments['3'].supported,1);
  assert.equal(v.bands.lower.supported,0);
  assert.equal(v.bands.below.n,6);
  assert.equal(v.bands.high.n,6);
});
