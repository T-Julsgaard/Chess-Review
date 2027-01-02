import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {threat,cleanCapture,defense} from './defense.mjs';
import {order,link,supported,combine} from './compare.mjs';

const pinned='k3r3/8/8/8/3p4/2B5/P3N3/4K3 w - - 0 1';
const black='4k3/p3n3/2b5/3P4/8/8/8/K3R3 b - - 0 1';
test('the static test agrees with FEN turn reversal and restores all legal moves',()=>{
  for(const [fen,expected] of [[pinned,true],[black,true],[pinned.replace('k3r3','k7'),false],
    ['r3k2r/p6p/8/3pP3/8/8/8/R3K2R w KQkq d6 0 8',false],
    ['7k/8/8/8/8/8/1p5P/R6K w - - 0 1',true]]){
    const b=new Chess(fen),before=b.fen(),moves=b.moves(),parts=before.split(' ');
    parts[1]=parts[1]==='w'?'b':'w';
    parts[3]='-';
    const reference=cleanCapture(new Chess(parts.join(' ')));
    assert.equal(reference,expected);
    assert.equal(threat(b),reference);
    assert.equal(b.fen(),before);
    assert.deepEqual(b.moves(),moves);
  }
});

test('exclude a player in check even when material is threatened',()=>{
  const b=new Chess(pinned.replace('P3N3','P7'));
  assert(b.isCheck());
  assert.equal(threat(b),false);
});

test('safe defense and low loss are separate, and first choice must avoid exposure',()=>{
  class Setup extends Chess {constructor(){super(pinned);}}
  const run=(played,best,loss)=>defense(Setup,[played],'w',
    [{eligible:true,ply:1,legalChoices:new Setup()._moves().length,loss}],[[[best]]]);
  assert.deepEqual(run('c3d2','c3d2',0),{tested:1,threats:1,afterCapture:0,
    opportunities:1,material:1,low:1,effective:1});
  assert.equal(run('a2a3','c3d2',.04).effective,0);
  assert.equal(run('a2a3','c3d2',.04).low,1);
  assert.equal(run('c3b2','c3d2',.1).low,0);
  assert.equal(run('c3b2','c3d2',.1).material,1);
  assert.equal(run('a2a3','a2a4',.1).opportunities,0);
});

test('support requires separate games for the main test',()=>{
  const one={defense:{tested:20,threats:4,afterCapture:1,opportunities:3,material:2,low:2,effective:1}};
  const none={defense:{tested:10,threats:0,afterCapture:0,opportunities:0,material:0,low:0,effective:0}};
  const def=combine([one,none,none]);
  assert.equal(supported({def},1),true);
  assert.equal(supported({def},3),false);
  assert.equal(supported({def:combine([one,none,one])},5),true);
});

test('rate ordering is symmetric, uses exact fractions and scores ties halfway',()=>{
  const a={pace:1150,H:850,y:850,def:{opportunities:3,material:1,low:2,effective:1}};
  const b={pace:1150,H:850,y:1300,def:{opportunities:6,material:4,low:4,effective:3}};
  const expected={opposite:true,material:1,effective:1,low:.5,opportunities:0,difference:.5};
  assert.deepEqual(order(a,b,'pace'),expected);
  assert.deepEqual(order(b,a,'pace'),expected);
  assert.equal(order(a,{...b,y:a.y},'pace').effective,.5);
});

test('match without responses or labels including zero-error controls',()=>{
  const rows=Array.from({length:6},(_,j)=>({j,pace:1150,H:900,B:1230,
    stats:{other:j>=4?1:0,strict:j===5?1:0,costly:1,loss:3,n:100}}));
  assert.deepEqual(link(rows,'pace'),[[0,1],[2,3]]);
  assert.deepEqual(link(rows.slice().reverse(),'pace'),[[0,1],[2,3]]);
  rows[1].stats.n=131;
  assert.deepEqual(link(rows,'pace'),[[0,2]]);
});
