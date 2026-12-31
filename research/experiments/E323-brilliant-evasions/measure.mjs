import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setup,orientations,transform,judge} from './panel.mjs';
import {classifier} from './runtime.mjs';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const count=(rows,predicate)=>rows.filter(predicate).length;
const arms=['base','candidate'];

function measure(input,models) {
  const {evasions,...details}=input;
  const {source,played,prior,fen}=details;
  const options=evasions.map(move=>judge(move,source));
  const alternative=options.filter(m=>m.move!==played);
  const saves=options.filter(m=>m.net>=0);
  const safeOthers=alternative.filter(m=>m.net>=0);
  const canSave=saves.length>0;
  const mateRisk=canSave && saves.every(m=>m.mates.length);
  const move=evasions.find(m=>m.lan===played);
  const methods={};
  for(const key of arms) {
    const local=models[key].local(fen,source);
    const gate=models[key].boardGate(move,prior);
    if(gate.gate) {
      // Only the studied rook or queen can be a piece offer.
      assert.equal(gate.offer.square,details.target);
      assert.equal(gate.offer.type,details.piece);
    }
    methods[key]={...local,...gate,exhausted:local.exhausted||gate.exhausted};
  }
  return {...details,options,canSave,mateRisk,savedByOther:safeOthers.length>0,
    othersAllowMate:safeOthers.length>0&&safeOthers.every(m=>m.mates.length),
    playedLoses:options.find(m=>m.move===played).net<0,...methods};
}

function report(rows) {
  const n=fn=>count(rows,fn);
  const report={n:rows.length,evasions:rows.reduce((s,r)=>s+r.options.length,0),
    canSave:n(r=>r.canSave),cannotSave:n(r=>!r.canSave),playedLoses:n(r=>r.playedLoses),
    savedByOther:n(r=>r.savedByOther),otherSavesAllAllowMate:n(r=>r.othersAllowMate),
    allSavesAllowMate:n(r=>r.mateRisk),
    removed:n(r=>r.base.gate&&!r.candidate.gate),added:n(r=>!r.base.gate&&r.candidate.gate)};
  for(const k of arms) {
    report[k]={saves:n(r=>r[k].save),falseSaves:n(r=>r[k].save&&!r.canSave),
      missedSaves:n(r=>!r[k].save&&r.canSave),gates:n(r=>r[k].gate),
      unavoidableGates:n(r=>r[k].gate&&!r.canSave),mateRiskGates:n(r=>r[k].gate&&r.mateRisk),
      exhausted:n(r=>r[k].exhausted),maxSaveNodes:Math.max(...rows.map(r=>r[k].nodes)),
      maxLocalNodes:Math.max(...rows.map(r=>r[k].localNodes)),
      maxRecoveryNodes:Math.max(...rows.map(r=>r[k].recoveryNodes))};
  }
  return report;
}

// Mirror square identities back to the authored orientation. Choices among
// tied proofs and visitation order can vary without changing adjudication.
function verdict(row) {
  const invert=m=>transform(m.slice(0,2),row.orientation)+transform(m.slice(2,4),row.orientation);
  const options=row.options.map(m=>[invert(m.move),m.net,m.mates.map(invert).sort()])
    .sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
  return [options,...arms.map(k=>[row[k].save,row[k].gate,row[k].exhausted])];
}

function pairs(canonical) {
  const rook=canonical.filter(r=>r.slider==='r');
  const queen=r=>canonical[r.id+2];
  assert.equal(rook.length,32);
  for(const r of rook) assert.equal(queen(r).slider,'q');
  const counts=selector=>({
    neither:count(rook,r=>!selector(r)&&!selector(queen(r))),
    rookOnly:count(rook,r=>selector(r)&&!selector(queen(r))),
    queenOnly:count(rook,r=>!selector(r)&&selector(queen(r))),
    both:count(rook,r=>selector(r)&&selector(queen(r)))
  });
  return {n:rook.length,canSave:counts(r=>r.canSave),baseSave:counts(r=>r.base.save),
    candidateSave:counts(r=>r.candidate.save),baseGate:counts(r=>r.base.gate),
    candidateGate:counts(r=>r.candidate.gate)};
}

export function evaluate() {
  const models={base:classifier(),candidate:classifier(true)};
  const groups=[];
  for(let id=0;id<64;id++) groups.push(orientations.map(o=>measure(setup(id,o),models)));
  const rows=groups.flat();
  assert.equal(new Set(rows.map(r=>r.fen)).size,256);
  const canonical=groups.map(g=>g[0]);
  const mismatches=groups.filter(g=>g.some(r=>hash(verdict(r))!==hash(verdict(g[0])))).map(g=>g[0].id);
  const consistent=count(groups,g=>g.every(r=>r.base.save&&!r.canSave&&!r.candidate.save));
  const metrics=report(rows);
  const example=fn=>canonical.find(fn)||null;
  const admitted=example(r=>!r.canSave&&r.base.gate);
  const localFault=example(r=>!r.canSave&&r.base.save&&!r.base.gate);
  const fault=admitted||localFault;
  const otherSlider=fault?canonical[fault.id^2]:null;
  const mateRisk=example(r=>r.mateRisk&&r.candidate.gate)||example(r=>r.mateRisk);
  const safe=example(r=>r.savedByOther&&!r.mateRisk&&r.candidate.gate)||example(r=>r.savedByOther&&!r.mateRisk);
  const c=metrics.candidate;
  const summary={schema:'E323-v1',role:'synthetic local board mechanics only',seed:null,
    pass:consistent>0&&!c.falseSaves&&!c.missedSaves&&!c.exhausted&&!mismatches.length,
    consistentCorrections:consistent,orientationDisagreements:mismatches,
    configurations:report(canonical),allOrientations:metrics,
    byMoverPiece:Object.fromEntries(['r','q'].map(p=>[p,report(canonical.filter(r=>r.piece===p))])),
    bySlider:Object.fromEntries(['r','q'].map(p=>[p,report(canonical.filter(r=>r.slider===p))])),
    byOrientation:Object.fromEntries(orientations.map(o=>[o,report(rows.filter(r=>r.orientation===o))])),
    matchedSlider:pairs(canonical),examples:{admitted,localFault,otherSlider,mateRisk,safe},
    inputDigest:hash(rows.map(({id,orientation,prior,checking,fen,played})=>({id,orientation,prior,checking,fen,played}))),
    allRowsDigest:hash(rows)};
  return {summary,rows};
}
