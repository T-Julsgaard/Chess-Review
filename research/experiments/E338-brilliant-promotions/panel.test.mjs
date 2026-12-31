// Construction assertions on generated setups. The arithmetic and runtime
// checks below use different authored boards from the registered panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {judge} from '../E323-brilliant-evasions/panel.mjs';
import {classifier} from '../E323-brilliant-evasions/runtime.mjs';
import {arms,canonical,nConfigurations,orientations,setup} from './panel.mjs';
import {runtime} from './runtime.mjs';
import {verdict,summarize} from './measure.mjs';

test('all authored boards have a legal prior, chosen evasion and distinct promotion choices',()=>{
  const fens=new Set();
  for(let id=0;id<nConfigurations;id++) for(const o of orientations) {
    const p=setup(id,o),b=new Chess(p.prior);
    assert(!b.isCheck());
    assert.equal(b.move(p.checking).after,p.fen);
    assert(b.isCheck());
    fens.add(p.fen);
    assert.equal(b.move(p.played).lan,p.played);
    const promotions=p.evasions.filter(m=>m.promotion);
    assert.equal(promotions.length,p.family==='control'?0:4);
    for(const move of promotions) {
      assert.equal(canonical(canonical(move.lan,o),o),move.lan);
      assert.equal(!!move.captured,p.family==='capture');
    }
  }
  assert.equal(fens.size,72);
  assert.throws(()=>setup(nConfigurations,'white'));
});

const quiet='r6K/3P4/6k1/3R4/8/1b6/8/8 w - - 0 2';
const capture='4b1n1/3P3p/7p/3R3K/8/1b4k1/8/8 w - - 0 2';
const models=Object.fromEntries(arms.map(k=>[k,runtime(k)]));

test('a pinned quiet promotion saves a rook locally only with sufficient credit',()=>{
  const chess=new Chess(quiet);
  assert(chess.isCheck());
  const options=chess.moves({verbose:true});
  assert.equal(options.length,4);
  for(const move of options) {
    const truth=judge(move,'d5');
    assert.equal(truth.net,{q:3,r:-1,b:-3,n:-3}[move.promotion]);
    assert.deepEqual(truth.line,['b3d5']);
    assert.equal(models.check.local(quiet,'d5',move.lan).save,false);
    assert.equal(models.credit.local(quiet,'d5',move.lan).save,truth.net>=0);
    assert(new Chess(move.after).moves({verbose:true}).some(m=>m.to==='d8'&&m.captured===move.promotion));
  }
  assert(!models.check.local(quiet,'d5').save);
  assert(models.credit.local(quiet,'d5').save);
  assert.throws(()=>models.credit.local(quiet,'d5','d7d8'));
  assert.throws(()=>models.credit.local(quiet,'d5','a1a2'));
});

test('capturing a bishop and promoting to a knight breaks even against rook loss',()=>{
  const chess=new Chess(capture);
  assert(chess.isCheck());
  const promotions=chess.moves({verbose:true}).filter(m=>m.promotion);
  assert.equal(promotions.length,4);
  for(const move of promotions) {
    const truth=judge(move,'d5');
    assert.equal(truth.net,{q:6,r:2,b:0,n:0}[move.promotion]);
    assert.equal(truth.credit,truth.net+5);
    assert.equal(models.check.local(capture,'d5',move.lan).save,false);
    assert.equal(models.credit.local(capture,'d5',move.lan).save,true);
  }
});

test('original and check-only arms agree with maintained E323 wrappers',()=>{
  const prior='4r2k/8/8/8/8/8/8/R3K3 w - - 0 1';
  const b=new Chess(prior),move=b.move('Kd1');
  for(const arm of ['current','check']) {
    const earlier=classifier(arm==='check');
    for(const [fen,square] of [[prior,'a1'],[quiet,'d5'],[capture,'d5']]) {
      assert.deepEqual(models[arm].local(fen,square),earlier.local(fen,square));
    }
    assert.deepEqual(models[arm].board(move),earlier.boardGate(move));
  }
  assert.deepEqual(models.check.local(prior,'a1'),models.credit.local(prior,'a1'));
  assert.deepEqual(models.check.board(move),models.credit.board(move));
  assert.throws(()=>runtime('unknown'));
});

test('orientation comparison preserves promotion, offer and practical risk details',()=>{
  function fake(o) {
    const map=s=>canonical(s,o);
    const arm={save:true,consistent:true,exhausted:false,
      board:{gate:true,offer:{square:map('d5d3').slice(0,2),type:'r',forcedReply:map('b3d5')}}};
    const branch={uci:map('d7d8q'),material:8,taken:null,net:3,
      mates:[],takes:[map('a8d8')],current:arm,check:arm,credit:arm};
    return {orientation:o,truth:true,options:[branch],current:arm,check:arm,credit:arm};
  }
  const base=verdict(fake('white'));
  for(const o of orientations) {
    const row=fake(o);
    assert.deepEqual(verdict(row),base);
    row.options[0].uci=canonical('d7d8r',o);
    assert.notDeepEqual(verdict(row),base);
    row.options[0].uci=canonical('d7d8q',o);
    row.options[0].takes=[];
    assert.notDeepEqual(verdict(row),base);
  }
});

test('artificial counters reject false saves, exhaustion, broken controls and missing retake contrast',()=>{
  // Deliberately artificial arithmetic for testing the report. No chess
  // positions, evaluations or outcomes from the actual panel are used.
  const rows=[];
  const arm=save=>({save,exhausted:false,consistent:true,board:{gate:false,offer:null}});
  const values=(truth,restored)=>({truth,current:arm(truth),check:arm(truth&&!restored),credit:arm(truth)});
  for(let id=0;id<nConfigurations;id++) for(const orientation of orientations) {
    const control=id>=12&&id<16;
    const family=control?'control':id<4||id>=16?'capture':'quiet';
    const map=s=>canonical(s,orientation);
    const options=control?[{uci:map('b2b3'),promotion:null,material:0,net:0,
      mates:[],takes:[],...values(true,false)}]:
      [...'qrnb'].map(p=>{
        const truth=p==='r'||p==='q';
        return {uci:map('d7d8'+p),promotion:p,material:0,net:truth?1:-1,
          mates:[],takes:id<2?[map('a8d8')]:[],...values(truth,truth)};
      });
    rows.push({id,orientation,family,fen:'test-'+rows.length,options,...values(true,!control)});
  }
  const baseline=summarize(rows);
  assert(baseline.pass);
  assert.equal(baseline.canonical.n,18);
  assert.equal(baseline.canonical.restored,14);
  assert.equal(baseline.byPromotion.n.saves,0);
  assert.equal(baseline.byPromotion.r.saves,14);
  const changed=structuredClone(rows);
  changed[0].options[2].credit.save=true;
  changed[0].options[0].takes=[];
  changed[1].credit.exhausted=true;
  changed[12*4].credit.save=false;
  const result=summarize(changed);
  assert(!result.pass);
  for(const key of ['positions','options','blocked','withinBudget','symmetry','controls']) {
    assert.equal(result.gates[key],false,key);
  }
  assert.throws(()=>summarize(rows.slice(1)));
});
