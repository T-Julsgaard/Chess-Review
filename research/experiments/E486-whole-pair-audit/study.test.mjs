import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {warning} from '../E480-search-warnings/panel.mjs';
import {identify,match} from './select.mjs';
import {addGame} from './panel.mjs';
import {grade,game,duel,direction,summarize} from './measure.mjs';

const win={packed:['a1b1',null,2]},lose={packed:['a1c1',null,-2]};
const draw={packed:['a1d1',0,null,0,1000,0]};
const g=(flag,old=0)=>({risk:{n:21},type:'split',old,events:[{prediction:{both:false}}],
  switches:{moves:{combined:{chrono:flag}},peers:{combined:{chrono:flag}}}});

test('ties from either earlier or added praise are separate from reversals',()=>{
  const player=a=>{
    const pair=[a,g(1)];
    return identify({pair,games:pair,sample:'cal',band:'midLow',exceptional:true},1).labels.peers;
  };
  assert(player(g(0,1)).tie);assert(player(g(1)).tie);
  assert(!player(g(0,1)).reverse);assert(player(g(0)).reverse);
});
test('matched controls prefer sample, length and source order without reuse',()=>{
  const make=(id,n,wrong,sample='cal',band='lower')=>({id,sample,band,lengths:[n,n],
    labels:{moves:{control:!wrong,wrong}}});
  const pool=[make(0,12,true),make(1,12,true),make(2,12,false,'general'),make(3,14,false),
    make(4,14,false),make(5,12,false,'cal','below')];
  assert.deepEqual(match(pool,'moves'),{paired:2,exact:2});
  assert.deepEqual(pool.filter(c=>c.labels.moves.matched).map(c=>c.id),[3,4]);
});
test('the full history and unforced decisions match the original evaluation',()=>{
  const line=['e2e4','e7e5','d1h5','b8c6','h5e5','c6e5'];
  const packed=[[['e2e4',null,1]],null,[['d1h5',null,1]],null,[['h5f3',null,1],['h5e5',null,-2]],null];
  const a=warning({mate:1},{mate:1}),b=warning({mate:1},{mate:-2});
  const t={events:[a,a,{...b,realized:true}],risk:{realized:1,adverse:1}};
  const q=[],v=addGame(Chess,line,'w',packed,t,q);
  assert.equal(q.length,3);assert.equal(v[2].q,2);assert(v[2].drop&&v[2].adverse);
  assert.deepEqual(q[2].history,line.slice(0,4));assert.equal(q[2].played,line[4]);
  assert.throws(()=>addGame(Chess,line,'w',packed,{...t,risk:{realized:0}},[]));
});
test('a substantial drop must survive four measurements',()=>{
  const a=grade({q:0},[{sf19:[win,lose],sf18:[win]}]);
  assert(a.split&&!a.substantial&&!a.severe);
  const b=grade({q:0,adverse:true},[{sf19:[win,draw],sf18:[win,lose]}]);
  assert(b.severe&&b.substantial&&!b.split);
  const x=game([a,b]);
  assert.equal(x.material,1);assert.deepEqual(x.other,a.losses);
});
test('directions distinguish metric disagreement, ties, rates and absent subsets',()=>{
  assert.equal(direction([1,0],[0,1]),'mixed');assert.equal(direction([0,1],[0,1]),'tie');
  assert.equal(direction([1,0],[1,1]),'mixed');assert.equal(direction(null,[1]),'missing');
  const a=grade({q:0},[{sf19:[win],sf18:[win]}]);
  const b=grade({q:0,adverse:true},[{sf19:[win,draw],sf18:[win,lose]}]);
  const games=[game([a,b]),game([b])],d=duel(games);
  assert.equal(d.rate,'cleaner');assert.equal(d.worst,'tie');assert.equal(d.other,'missing');
  assert.equal(d.unanimous,'mixed');
  assert.equal(summarize([{games,duel:d}]).mean.cleaner,1);
});
