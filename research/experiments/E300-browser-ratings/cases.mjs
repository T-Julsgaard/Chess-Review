import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {computerGame} from '../../../lib/computer-game.js';
import {head,hash,json,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {permission} from '../E284-high-ratings/source.mjs';
import {study as prior,verifyLine} from '../E285-engine-performance/lines.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';

export const study='research/experiments/E300-browser-ratings';
export const builds={sf19lite:'nodes19',nnue:'nodes18'};
export async function admit(){
  const {data,verifyArtifact}=await permission('inspect');
  const revision=head();
  const code=await fingerprints(['plan.md','browser.mjs','cases.mjs','checks.mjs'].map(k=>study+'/'+k)
    .concat(['analysis.js','manifest.json','lib/calibrated-review.js','lib/public-scoring.js',
      'lib/computer-game.js','lib/chess.js','data/calibration.json',prior+'/lines.mjs',prior+'/observations.json',
      'research/experiments/E284-high-ratings/source.mjs','research/experiments/E289-beginner-validation/scores.mjs',
      'scripts/package-inputs.mjs','scripts/package-puzzles.mjs']));
  await locked(code,revision);
  const inv=await read(prior+'/observations.json');
  assert.equal(inv.id,digest(inv.binding));
  await locked(inv.binding.code,inv.session.revision);
  assert.deepEqual(inv.binding.protocols,await configs());
  assert.equal(hash(json({...data.receipt,purpose:'collect'})),inv.binding.receipt);
  const path=prior+'/lines.json.gz';
  const lines=JSON.parse(verifyArtifact(await readFile(path),inv.artifact,path));
  const sources={};
  for(const n of Object.values(builds)){
    for(const i of [0,12]){
      const chosen=lines.filter(({signature:s})=>s.n===n&&s.source===n&&s.i===i);
      assert.equal(chosen.length,1);
      const [line]=chosen;
      assert.equal(line.signature.id,inv.id);
      verifyLine(Chess,line,i,true);
      sources[n+(i?'w':'b')]=line.moves;
    }
  }
  return {sources,receipt:data.receipt,meta:{revision,code,input:inv.artifact.sha256,origin:inv.id}};
}

export function loss(short=false){
  const san=short?'f3 e5 g4 Qh4#':
    'e4 e5 Qh5 Nc6 Qxe5+ Nxe5 Nc3 Nf6 Nd5 Nxd5 exd5 Bc5 d4 Bxd4 c3 Bc5 a4 d6 a5 O-O h4 Re8 h5 h6';
  const board=new Chess();
  return san.split(' ').map(m=>board.move(m,{strict:true}).lan);
}
export function fixture(moves,side,header,weak=false){
  const board=new Chess();
  for(const m of moves)board.move({from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});
  const result=board.isCheckmate()?(board.turn()==='w'?'0-1':'1-0'):weak?'0-1':'1/2-1/2';
  const input={flip:side==='b',computerGame:{moves:board.history(),result,top:'Training Bot',bottom:'Player'}};
  const sheet=computerGame(input);
  const parsed=new Chess();
  parsed.loadPgn(sheet.pgn);
  assert.deepEqual(parsed.history(),board.history());
  assert.equal(parsed.getHeaders().White,side==='w'?'Player':'Training Bot');
  if(header==='sheet')return sheet.pgn;
  const [own,other]=side==='w'?['WhiteElo','BlackElo']:['BlackElo','WhiteElo'];
  if(header!==null)parsed.setHeader(own,String(header));
  parsed.setHeader(other,'3200');
  return parsed.pgn();
}
export function matrix(build,sources){
  const n=builds[build],cross=n==='nodes18'?'nodes19':'nodes18';
  const rows=[];
  function add(name,mode='context',header=1500,side='w',source=n,depth=8){
    const weak=source==='loss'||source==='mate';
    const moves=weak?loss(source==='mate'):sources[source+side];
    const pgn=fixture(moves,side,header,weak);
    rows.push({build,name,mode,header,side,source,depth,plies:moves.length,pgn});
  }
  add('rated');add('beginner','context',700);add('high','context',3200);
  add('missing','context',null);add('sheet','context','sheet');
  add('independent','moves');add('independentHigh','moves',3200);
  add('black','moves',1500,'b');add('cross','moves',1500,'w',cross);
  for(const kind of ['loss','mate'])for(const mode of ['context','moves'])add(kind+'-'+mode,mode,1500,'w',kind);
  add('defaultDepth','context',1500,'w',n,16);
  return rows;
}
