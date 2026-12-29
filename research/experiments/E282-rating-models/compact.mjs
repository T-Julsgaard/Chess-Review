import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {hash} from '../E281-paired-accuracy/panel.mjs';

export function committed(files,ref){
  for(const [file,expected] of Object.entries(files)){
    const bytes=execFileSync('git',['show',ref+':'+file],{encoding:'utf8',maxBuffer:16000000});
    assert.equal(hash(bytes.replaceAll('\r\n','\n')),expected,file);
  }
}
export function encode(row){
  const {cp,mate,wdl}=row.score;
  assert.equal(row.pv,row.rawInfo.split(' pv ')[1]);
  assert.equal(Number(/\bdepth (\d+)/.exec(row.rawInfo)?.[1]),row.depth);
  assert.equal(Number(/\bnodes (\d+)/.exec(row.rawInfo)?.[1]),row.nodes);
  return [row.bestmove,cp??null,mate??null,...(wdl||[])];
}
export function decode([bestmove,cp,mate,...wdl]){
  assert((Number.isInteger(cp)&&mate===null&&wdl.length===3)||(cp===null&&Number.isInteger(mate)&&mate!==0));
  return {bestmove,score:{...(cp===null?{mate}:{cp}),...(wdl.length?{wdl}:{})}};
}
const square=i=>'abcdefgh'[i%16]+(8-(i>>4));
export function verifyLegal(board,rows,played){
  const legal=board._moves().map(m=>square(m.from)+square(m.to)+(m.promotion||''));
  assert(legal.includes(rows[0].bestmove)&&legal.includes(played),'Illegal root');
  assert.equal(rows.at(-1).bestmove,played);
  assert.equal(rows.length,rows[0].bestmove===played?1:2);
  board.move({from:played.slice(0,2),to:played.slice(2,4),promotion:played[4]});
}
