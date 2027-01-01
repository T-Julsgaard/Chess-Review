import assert from 'node:assert/strict';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {each,objectives} from '../E345-action-values/actions.mjs';
import {calibrate as oldRules,crossfit as oldCrossfit} from '../E345-action-values/thresholds.mjs';
import {calibrate,crossfit,gates,issue,paired,zero} from './policy.mjs';
import {diagnostics,evidence} from './effects.mjs';

export function verifyControls(rows,control,fit) {
  const {parts,values}=oldCrossfit(rows);
  assert.deepEqual(parts,control.parts);
  assert.deepEqual(oldRules(rows),control.rules);
  assert.deepEqual(fit.rules,control.rules);
  assert.equal(fit.selection,control.selection);
  for(const key of Object.keys(values[0])) {
    const table=audit(paired(rows,(_,i)=>values[i][key]));
    const earlier=control.held.tables[key];
    for(const [name,current] of Object.entries(table)) {
      for(const field of ['n','weighted','base','next','raw','shown']) {
        assert.deepEqual(current[field],earlier[name][field],key+'/'+name+'/'+field);
      }
      assert.equal(current.gain.gain,earlier[name].gain.gain);
    }
  }
  return values;
}

function estimates(r,key,rules) {
  const p=r.paths[key],{marginal,winner}=rules[key];
  const apply=(mode,rule,partial)=>r.B+issue(p,mode,rule,partial);
  return {
    strict:apply('marginal',marginal.strict.rule),
    groups:apply('marginal',marginal.groups.rule),
    winnerStrict:apply('winner',winner.strict.rule),
    winnerGroups:apply('winner',winner.groups.rule),
    sameStrict:apply('winner',marginal.strict.rule),
    sameGroups:apply('winner',marginal.groups.rule),
    noFallbackStrict:apply('marginal',marginal.strict.rule,false),
    noFallbackGroups:apply('marginal',marginal.groups.rule,false),
    zero:apply('marginal',zero),winnerZero:apply('winner',zero),
    noFallbackZero:apply('marginal',zero,false)
  };
}

function evaluate(rows,key,rules,H,shipped,old,reps) {
  const values=rows.map((r,i)=>estimates(r,key,rules[i]));
  const methods=each(Object.keys(values[0]),name=>{
    const report=evidence(paired(rows,(_,i)=>values[i][name]),reps);
    return {...report,checks:gates(report.table,H,shipped)};
  });
  const result={methods};
  if(old) {
    const delta=(to,from)=>audit(paired(rows,(_,i)=>values[i][to],
      (_,i)=>typeof from==='function'?from(old[i]):values[i][from]),reps);
    result.paired={
      strictVsE345:delta('strict',v=>key==='protected'?v.primary:v.plainStrict),
      groupsVsE345:delta('groups',v=>key==='protected'?v.groups:v.plainGroups),
      strictVsWinner:delta('strict','winnerStrict'),
      groupsVsWinner:delta('groups','winnerGroups'),
      strictSameHurdles:delta('strict','sameStrict'),
      groupsSameHurdles:delta('groups','sameGroups'),
      strictFallback:delta('strict','noFallbackStrict'),
      groupsFallback:delta('groups','noFallbackGroups'),
      zeroVsWinner:delta('zero','winnerZero'),
      zeroFallback:delta('zero','noFallbackZero'),
      zeroVsOriginal:delta('zero',v=>v[key])
    };
  }
  return result;
}

export function evaluateCalibration(rows,old,reps=5000) {
  assert.equal(rows.length,old.length);
  const H=audit(paired(rows,r=>r.H)),shipped=audit(paired(rows,r=>r.shipped));
  const controls=each(Object.keys(old[0]),key=>audit(paired(rows,(_,i)=>old[i][key]),reps));
  const {parts,rules}=crossfit(rows),full=calibrate(rows);
  const held=each(objectives,key=>evaluate(rows,key,rules,H,shipped,old,reps));
  const apparent=each(objectives,key=>evaluate(rows,key,rows.map(()=>full),H,shipped,null,0));
  const attribution=each(objectives,key=>diagnostics(rows,key));
  const pass=!!full.protected.marginal.strict.rule&&held.protected.methods.strict.checks.pass&&
    apparent.protected.methods.strict.checks.pass;
  return {selection:pass?'independent follow-up':'B',parts,full,controls,held,apparent,attribution};
}
