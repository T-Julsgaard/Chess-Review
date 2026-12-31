import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {Chess} from '../../../lib/chess.js';
import {judge,transform} from '../E323-brilliant-evasions/panel.mjs';
import {setup,orientations,canonical,arms,nConfigurations} from './panel.mjs';
import {runtime} from './runtime.mjs';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const by=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const count=(rows,fn)=>rows.filter(fn).length;
const restored=r=>r.truth&&!r.check.save&&r.credit.save;
const risk=r=>!!(r.mates.length||r.takes.length);
const failures=r=>arms.some(k=>r[k].exhausted);
const creditError=r=>r.credit.save!==r.truth;

function option(input,move,models) {
  const {source,fen}=input;
  assert.equal(move.before,fen);
  const oracle=judge(move,source);
  const takes=move.promotion?new Chess(move.after).moves({verbose:true})
    .filter(m=>m.to===move.to&&m.captured===move.promotion).map(m=>m.lan):[];
  return {uci:move.lan,promotion:move.promotion??null,taken:move.captured??null,
    truth:oracle.net>=0,material:oracle.credit,net:oracle.net,proof:oracle.line,
    mates:oracle.mates,takes,...by(arms,k=>models[k].local(fen,source,move.lan))};
}

function measure(input,models) {
  const {evasions,...details}=input;
  const {prior,fen,source,played,piece,target}=details;
  const options=evasions.map(move=>option(input,move,models));
  const chosen=evasions.find(m=>m.lan===played);
  const saves=options.filter(r=>r.truth);
  const truth=saves.length>0;
  const verdicts=by(arms,k=>{
    const local=models[k].local(fen,source),board=models[k].board(chosen,prior);
    if(board.gate) {
      assert.equal(board.offer.square,target);
      assert.equal(board.offer.type,piece);
    }
    return {...local,board,exhausted:local.exhausted||board.exhausted,
      consistent:local.save===options.some(r=>r[k].save)};
  });
  return {...details,truth,options,allRisk:truth&&saves.every(risk),
    allMate:truth&&saves.every(r=>r.mates.length>0),
    allTake:truth&&saves.every(r=>r.takes.length>0),...verdicts};
}

// Different traversal order may choose another tied witness. Require the
// same net payoff, exposure, offer identity and answer in every orientation.
export function verdict(row) {
  const uci=move=>canonical(move,row.orientation);
  const options=row.options.map(m=>[uci(m.uci),m.taken,m.material,m.net,
    m.mates.map(uci).sort(),m.takes.map(uci).sort(),...arms.map(k=>[m[k].save,m[k].exhausted])]);
  options.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
  const board=k=>{
    const {save,consistent,exhausted,board:{gate,offer}}=row[k];
    return [save,consistent,exhausted,gate,offer&&{...offer,
      square:transform(offer.square,row.orientation),forcedReply:offer.forcedReply&&uci(offer.forcedReply)}];
  };
  return [row.truth,options,...arms.map(board)];
}

function stats(rows) {
  return {n:rows.length,saves:count(rows,r=>r.truth),restored:count(rows,restored),
    exhausted:count(rows,failures),...by(arms,k=>({
      saved:count(rows,r=>r[k].save),falseSaves:count(rows,r=>r[k].save&&!r.truth),
      missedSaves:count(rows,r=>!r[k].save&&r.truth)
    }))};
}
function positions(rows) {
  return {...stats(rows),onlyRisky:count(rows,r=>r.allRisk),
    onlyMate:count(rows,r=>r.allMate),onlyTake:count(rows,r=>r.allTake),
    restoredRisky:count(rows,r=>restored(r)&&r.allRisk),
    inconsistent:count(rows,r=>arms.some(k=>!r[k].consistent)),
    board:{...by(arms,k=>({admitted:count(rows,r=>r[k].board.gate),
      admittedWithoutSave:count(rows,r=>r[k].board.gate&&!r.truth)})),
      added:count(rows,r=>!r.check.board.gate&&r.credit.board.gate),
      removed:count(rows,r=>r.check.board.gate&&!r.credit.board.gate)}};
}
function moves(rows) {
  return {...stats(rows),savedAtRisk:count(rows,r=>r.truth&&risk(r)),
    savedAllowingMate:count(rows,r=>r.truth&&r.mates.length),
    savedAllowingCapture:count(rows,r=>r.truth&&r.takes.length)};
}

export function summarize(rows) {
  assert.equal(rows.length,nConfigurations*orientations.length);
  assert.equal(new Set(rows.map(r=>r.fen)).size,rows.length);
  const mismatches=[],stableRestores=[];
  for(let id=0;id<nConfigurations;id++) {
    const group=rows.filter(r=>r.id===id);
    assert.deepEqual(group.map(r=>r.orientation),orientations);
    const first=verdict(group[0]);
    if(!group.every(r=>isDeepStrictEqual(verdict(r),first))) mismatches.push(id);
    if(group.every(restored)) stableRestores.push(id);
  }
  const canonicalRows=rows.filter(r=>r.orientation==='white');
  const options=rows.flatMap(r=>r.options);
  const originals=canonicalRows.flatMap(r=>r.options);
  const under=options.filter(r=>r.promotion&&r.promotion!=='q');
  const unchanged=r=>r.check.save===r.credit.save;
  const pairs=rows.filter(r=>r.id>=16).map(blocked=>{
    const open=rows.find(r=>r.id===blocked.id-16&&r.orientation===blocked.orientation);
    const block=blocked.options.filter(m=>m.promotion);
    const match=m=>open.options.find(x=>x.uci===m.uci);
    return {id:blocked.id,orientation:blocked.orientation,
      samePayoff:block.every(m=>match(m).net===m.net),
      noRetake:block.every(m=>match(m).takes.length>0&&m.takes.length===0)};
  });
  const gates={
    capture:stableRestores.some(i=>i<4||i>=16),quiet:stableRestores.some(i=>i>=4&&i<12),
    blocked:pairs.length===8&&pairs.every(r=>r.samePayoff&&r.noRetake),
    positions:!rows.some(creditError),options:!options.some(creditError),
    controls:rows.filter(r=>r.family==='control').every(r=>unchanged(r)&&
      isDeepStrictEqual(r.check.board,r.credit.board))&&options.filter(r=>!r.promotion).every(unchanged),
    underpromotion:under.some(r=>r.truth)&&under.some(r=>!r.truth),
    symmetry:!mismatches.length,withinBudget:!rows.some(failures)&&!options.some(failures),
    consistent:rows.every(r=>arms.every(k=>r[k].consistent))};
  const inputs=rows.map(({id,orientation,prior,checking,played,source})=>
    ({id,orientation,prior,checking,played,source}));
  return {role:'synthetic local saves on legal check evasions',configurations:canonicalRows.length,
    inputDigest:digest(inputs),allRowsDigest:digest(rows),stableRestores,mismatches,gates,
    pass:Object.values(gates).every(Boolean),canonical:positions(canonicalRows),
    families:by(['capture','quiet','control'],f=>positions(canonicalRows.filter(r=>r.family===f))),
    openCapture:positions(canonicalRows.filter(r=>r.id<4)),
    blockedCapture:positions(canonicalRows.filter(r=>r.id>=16)),pairs,
    allOrientations:positions(rows),evasions:moves(originals),allEvasions:moves(options),
    byPromotion:by(['q','r','b','n','none'],p=>moves(originals.filter(r=>(r.promotion??'none')===p))),
    capturePromotions:moves(originals.filter(r=>r.promotion&&r.taken)),
    quietPromotions:moves(originals.filter(r=>r.promotion&&!r.taken))};
}

export function evaluate() {
  const models=by(arms,runtime),rows=[];
  for(let id=0;id<nConfigurations;id++) for(const o of orientations) rows.push(measure(setup(id,o),models));
  return {rows,summary:summarize(rows)};
}
