import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Chess} from '../../../lib/chess.js';
import {hash,head,read,modules} from '../E366-browser-queue/source.mjs';
import {game} from '../E385-live-peers/games.mjs';

export {hash,read};
export const dir='research/experiments/E394-real-lines';
export const baseline='454deb0dc7f2e2e2b9a70a4b3501cfa52cdd3ae7';
const prior=['analysis.js',...modules,'data/book.json','data/calibration.json',
  'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/io.mjs',
  'lib/calibrated-search.js','research/experiments/E366-browser-queue/source.mjs',
  'research/experiments/E385-live-peers/games.mjs','research/experiments/E390-line-upgrade/policy.mjs',
  'research/experiments/E372-saved-verification/policy.mjs','research/experiments/E382-full-reviews/policy.js'];
const files=['plan.md','source.mjs','engine.mjs','review.mjs','compare.mjs','run.mjs','study.test.mjs'];
export function lock(ref){
  assert.match(ref,/^[a-f0-9]{40}$/);
  assert.equal(head(),ref);
  const hashes={};
  for(const name of [...prior,...files.map(f=>dir+'/'+f)]){
    const value=hash(read(name));
    for(const commit of prior.includes(name)?[baseline,ref]:[ref]){
      const raw=execFileSync('git',['show',commit+':'+name],{maxBuffer:4*1024*1024,windowsHide:true});
      assert.equal(hash(raw),value,name);
    }
    hashes[name]=value;
  }
  return hashes;
}

export const fixtures={
  first:game('first').pgn,
  second:game('second').pgn,
  tactics:'1. e4 c5 2. Nf3 Nc6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 e5 6. Ndb5 d6 7. Nd5 Nxd5 8. exd5 Nb8 9. Bg5 Qxg5 *',
  rooks:'[SetUp "1"]\n[FEN "3k4/8/1p1pp1p1/8/8/8/8/R1R1KR1R w - - 0 1"]\n\n1. Ra5 bxa5 2. Rc5 dxc5 3. Rf5 exf5 4. Rh5 gxh5 *'
};
export const builds={nnue:'engine/stockfish-nnue.js',sf19lite:'engine/stockfish-19-lite-single.js'};
export const trials=[...Object.keys(fixtures).map(name=>[name,10]),['rooks',16]]
  .flatMap(([name,depth])=>Object.keys(builds).map(build=>({id:name+'-'+depth+'-'+build,name,depth,build})));
export function validate(){
  for(const [name,pgn] of Object.entries(fixtures)){
    const c=new Chess();
    c.loadPgn(pgn);
    const moves=c.history({verbose:true});
    assert.equal(moves.length,{first:20,second:20,tactics:18,rooks:8}[name]);
    for(const m of moves)assert(new Chess(m.before).moves().length>=3,name+' '+m.san);
    assert(!c.isGameOver());
  }
}
