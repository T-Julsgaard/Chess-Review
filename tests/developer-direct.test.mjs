import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Chess} from '../lib/chess.js';
import calibration from '../data/calibration.json' with {type:'json'};
import {calibratedReview} from '../lib/calibrated-review.js';
import {estimateDirect,loadDirectModel} from '../lib/developer-direct.js';
import {game,forecast} from '../research/experiments/E315-moves-recognition/model.mjs';

// Authored synthetic lines and scores. No historical games or engine jobs.
const opening='e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 Nc3 O-O Be3 Be6 a3 a6 b4 Ba7 Qd2 Qd7 Rad1 Rad8 d4 exd4 Bxd4 Nxd4 Nxd4 Bxc4';
const promotion='a4 h5 a5 h4 a6 h3 axb7 hxg2 bxa8=N gxh1=Q d3 d6 Nc3 Nc6 Bf4 Bf5 Qd2 Qd7 O-O-O Nf6 Nf3 e5 Bg5 Be7';
const root=new URL('../data/developer/',import.meta.url);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
async function load(t){
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    assert.equal(new URL('.',url).href,root.href);
    calls.push(url.href);
    return new Response(readFileSync(url));
  });
  const [a,b]=await Promise.all([loadDirectModel(),loadDirectModel()]);
  assert.equal(a,b);
  assert.equal(new Set(calls).size,calls.length);
  return a;
}

function fixture(san=opening,kind='mixed',control='180+2'){
  const b=new Chess(),positions=[{fen:b.fen()}],bests=[],packed=[],line=[];
  for(const [i,s] of san.split(' ').entries()){
    const options=b.moves({verbose:true});
    const {from,to,promotion,color,lan:u}=b.move(s);
    line.push(u);
    positions.push({fen:b.fen(),from,to,promotion,color});
    const alt=options.find(m=>m.lan!==u);
    const top=kind==='perfect'||!alt||i%5===1;
    const bestmove=top?u:alt.lan;
    const best=i%8===3?{mate:3}:{cp:10*i,wdl:[400,300,300]};
    const played=top||i%4===0?best:i%7===1?{mate:-2}:{cp:10*i-110,wdl:[50,250,700]};
    const encode=(move,s)=>[move,s.cp??null,s.mate??null,...(s.wdl||[])];
    packed.push([encode(bestmove,best),...(top?[]:[encode(u,played)])]);
    bests.push({bestmove,score:best,playedScore:played,
      calibration:{version:calibration.version,build:'sf19lite',nodes:20000,
        contextVersion:calibration.context.sf19.candidateVersion,qualityVersion:null},
      ratingEvidence:{candidateVersion:calibration.movesOnly.sf19.candidateVersion,bestmove,best,played}});
  }
  const calibrated=calibratedReview(positions,bests,calibration,{},'moves');
  return {state:{positions,bests,calibrated,headers:{TimeControl:control}},line,packed};
}

test('direct package locks the exported tree, lazily shares one load and retries on failure',async t=>{
  assert.equal(digest(readFileSync(new URL('e315.json.gz',root))),
    'd9b1fc0c71de39cd1ebf75fe369f02c2ce4fab6468e424d1f55906f7496966f0');
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:404}));
  await assert.rejects(loadDirectModel(),/Missing local/);
  mock.mock.restore();
  await load(t);
});

test('direct values exactly reproduce archived E315 for both colors, ties, mates, forced moves and promotions',async t=>{
  const model=await load(t);
  for(const [san,kind,control] of [[opening,'mixed','180+2'],[opening,'perfect','60+0'],
    [opening+' b5 g5 Qxg5+ Kh8','mixed','300+3'],[promotion,'mixed','300+0']]){
    const {state,line,packed}=fixture(san,kind,control);
    const archived=game(Chess,line,control,packed,{cal:calibration,e3:model.scores,e4:model.style},['w','b']);
    const snapshot=structuredClone(state);
    if(san.endsWith('Kh8'))assert.equal(state.calibrated.b.ratingMoves.at(-1).eligible,false);
    const result=estimateDirect(state,model,calibration);
    for(const [i,color] of ['w','b'].entries()){
      const {direct}=forecast({tree:model.tree,offset:0},archived[i].rich);
      assert.deepEqual(result[color],{value:direct,used:false,assumed:false});
    }
    assert.deepEqual(state,snapshot);
    state.headers.WhiteElo='2700';
    state.headers.Result='1-0';
    state.players={w:{rating:400},b:{rating:2400}};
    state.clocks=[null,...line.map(()=> '0:01:20')];
    state.calibrated=calibratedReview(state.positions,state.bests,calibration,state.players,'context');
    assert.deepEqual(estimateDirect(state,model,calibration),result);
  }
});

test('standard start and minimum support per player, explicit control assumption',async t=>{
  const model=await load(t);
  const {state}=fixture(opening.split(' ').slice(0,19).join(' '),'mixed','180');
  const expected=estimateDirect(state,model,calibration);
  assert.deepEqual(Object.keys(expected),['w']);
  assert.equal(expected.w.assumed,false);
  state.headers={};
  assert.deepEqual(estimateDirect(state,model,calibration),{w:{...expected.w,assumed:true}});
  state.positions[0].fen=state.positions[2].fen;
  assert.deepEqual(estimateDirect(state,model,calibration),{});
});

test('malformed, incomplete or incompatible evidence fails closed only for that player',async t=>{
  const model=await load(t),{state}=fixture();
  const {b}=estimateDirect(state,model,calibration);
  assert(Number.isFinite(b.value));
  for(const invalidate of [
    r=>r.calibration.build='nnue',r=>r.calibration.nodes=30000,r=>r.calibration.version='old',
    r=>r.ratingEvidence=null,r=>r.ratingEvidence.candidateVersion='stale',
    r=>r.ratingEvidence.played={mate:-1},r=>r.score.wdl=[10,20,30],
    r=>r.ratingEvidence.bestmove=r.bestmove='a1a1',r=>r.playedScore=null
  ]){
    const s=structuredClone(state);
    invalidate(s.bests[0]);
    assert.deepEqual(estimateDirect(s,model,calibration),{b});
  }
  state.calibrated.w.ratingMoves.shift();
  assert.deepEqual(estimateDirect(state,model,calibration),{b});
});
