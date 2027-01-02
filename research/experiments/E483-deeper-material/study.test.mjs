import assert from 'node:assert/strict';
import test from 'node:test';
import {Chess} from '../../../lib/chess.js';
import {digest} from '../E282-rating-models/evidence.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {pilot,unpack} from './deeper.mjs';
import {addCase} from './panel.mjs';
import {assess,verdict,summary} from './measure.mjs';

const win={packed:['a1b1',null,2]},lose={packed:['a1c1',null,-2]};
const draw={packed:['a1d1',0,null,0,1000,0]};
test('cached query binds revision, history, build, budget, scores and restricted move',()=>{
  const record={key:'key',packed:win.packed,pv:'a'.repeat(64),nodes:42,depth:4,recovered:false};
  const saved={record,digest:digest(['tag',record])};
  assert.deepEqual(unpack(saved,'key','a1b1','tag'),record);
  assert.throws(()=>unpack(saved,'wrong',null,'tag'));
  assert.throws(()=>unpack(saved,'key',null,'wrong'));
  assert.throws(()=>unpack(saved,'key','a1b2','tag'));
  record.depth++;assert.throws(()=>unpack(saved,'key',null,'tag'));
});
test('pilot covers each distinct selection slot at most once',()=>{
  for(const n of [8,9,1318]){
    const x=pilot(n);
    assert.equal(x.size,8);assert([...x].every(i=>i>=0&&i<n));
    assert(Math.max(...x)>=n*.87);
  }
  assert.throws(()=>pilot(7));
});

test('root and reply stay in their own perspectives and all noncaptures must be worse',()=>{
  const a=assess([win,lose],[win],[[win,draw],[win,lose]]);
  assert(a.confirmed&&a.severe&&a.critical&&a.replyTop&&!a.top);
  assert(!assess([win,lose],[win],[[win,draw],[win]]).critical);
  assert(!assess([win,lose],[win,draw],[[win]]).critical);
  assert(assess([win],[win],null).top);
  assert.equal(assess([win],[win],[]).gap,null);
});
test('a substantial drop must survive both builds and both conversions',()=>{
  const root={sf19:[win,lose],sf18:[win]},reply={sf19:[win],sf18:[win]};
  const quiet={sf19:[win,draw],sf18:[win,draw]};
  const c={root:0,actual:1,quiet:[2]};
  const a=verdict(c,[root,reply,quiet]);
  assert(!a.confirmed&&a.critical&&!a.attributed);
  const b=verdict(c,[{sf19:[win,lose],sf18:[win,lose]},reply,quiet]);
  assert(b.attributed&&b.replyTop);assert.equal(summary([a,b]).only19,1);
  const wdl={packed:['a1e1',0,null,0,0,1000]};
  assert(!assess([draw,wdl],[win],null).confirmed);
});
test('query pair shares the full prefix, all noncaptures exclude the material capture',()=>{
  const line=['e2e4','e7e5','d1h5','b8c6','h5f7','e8f7'];
  const info=warning({mate:1},{mate:-2});
  const rec={focus:true,events:[{},{},{...info,realized:true,top:false}]};
  const packed=[null,null,null,null,[['h5f3',null,1],['h5f7',null,-2]],null];
  const queries=[];
  const [a]=addCase(Chess,{moves:line},'w',packed,rec,queries);
  assert.deepEqual(queries[a.root].history,line.slice(0,4));assert.equal(queries[a.root].played,'h5f7');
  assert.deepEqual(queries[a.actual].history,line.slice(0,5));assert.equal(queries[a.actual].played,'e8f7');
  const board=new Chess(queries[a.actual].fen);
  const quiet=board._moves().filter(m=>!m.captured);
  assert.equal(a.quiet.length,quiet.length);
  assert(a.quiet.every(i=>queries[i].played!=='e8f7'));
  assert.throws(()=>addCase(Chess,{moves:line},'w',packed,{...rec,events:[{},{},{...info,top:true,realized:true}]},[]));
});
test('capture counterfactual includes every noncapturing reply when blocking replies are available',()=>{
  const line=['e2e4','e7e5','d1h5','b8c6','h5e5','c6e5'];
  const info=warning({mate:1},{mate:-2});
  const rec={focus:true,events:[{},{},{...info,realized:true,top:false}]};
  const packed=[null,null,null,null,[['h5f3',null,1],['h5e5',null,-2]],null],queries=[];
  const [a]=addCase(Chess,{moves:line},'w',packed,rec,queries);
  assert(a.quiet.length>0);
  assert(a.quiet.every(i=>queries[i].played!=='c6e5'));
});
